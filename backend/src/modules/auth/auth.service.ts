import { Injectable } from '@nestjs/common';
import { AuditAction, Role } from '../../generated/prisma/enums';
import { AppException } from '../../common/errors/app-exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser, VerifiedToken } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Maps a verified Supabase identity to a WonderImport user.
   * Invited people keep their assigned role. New verified accounts start as viewers.
   */
  async resolveUser(token: VerifiedToken, requestId?: string): Promise<AuthUser> {
    let user = await this.prisma.user.findUnique({ where: { authId: token.sub } });

    const email = token.email?.trim().toLowerCase();
    if (!user && email) {
      const invited = await this.prisma.user.findUnique({ where: { email } });
      if (invited && !invited.authId) {
        if (!invited.active) {
          user = invited;
        } else {
          user = await this.prisma.$transaction(async (tx) => {
            const linked = await tx.user.update({ where: { id: invited.id }, data: { authId: token.sub } });
            await this.audit.record(
              { entity: 'User', entityId: linked.id, action: AuditAction.ACCOUNT_LINK, actorId: linked.id, before: { authId: null }, after: { authId: token.sub }, requestId },
              tx,
            );
            return linked;
          });
        }
      } else if (!invited) {
        try {
          user = await this.prisma.$transaction(async (tx) => {
            const created = await tx.user.create({
              data: { authId: token.sub, email, name: token.name?.trim().slice(0, 120) || email, role: Role.VIEWER },
            });
            await this.audit.record(
              { entity: 'User', entityId: created.id, action: AuditAction.CREATE, actorId: created.id, after: { authId: token.sub, email, name: created.name, role: Role.VIEWER }, note: 'Self-registration', requestId },
              tx,
            );
            return created;
          });
        } catch (error) {
          // Concurrent first requests may both try to create the same profile.
          // Only reuse a row linked to this verified subject, never another account's email.
          if ((error as { code?: string })?.code !== 'P2002') throw error;
          user = await this.prisma.user.findUnique({ where: { authId: token.sub } });
        }
      }
    }

    if (!user) {
      throw new AppException(ErrorCode.ACCOUNT_NOT_PROVISIONED, 'This account could not be linked to WonderImport. Contact an administrator.');
    }
    if (!user.active) {
      throw new AppException(ErrorCode.ACCOUNT_DISABLED, 'This account has been deactivated. Ask an administrator to restore access.');
    }
    return { id: user.id, authId: user.authId as string, email: user.email, name: user.name, role: user.role };
  }
}
