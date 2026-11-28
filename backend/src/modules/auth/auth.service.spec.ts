import { Role } from '../../generated/prisma/enums';
import { AppException } from '../../common/errors/app-exception';
import { AuthService } from './auth.service';

function setup(users: Array<{ id: string; authId: string | null; email: string; active?: boolean; name?: string; role?: Role }>) {
  const rows = users.map((u) => ({ name: 'N', role: Role.STAFF, active: true, ...u }));
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  const user = {
    findUnique: jest.fn(async ({ where }: { where: { authId?: string; email?: string } }) =>
      rows.find((r) => (where.authId ? r.authId === where.authId : r.email === where.email)) ?? null,
    ),
    update: jest.fn(async ({ where, data }: { where: { id: string }; data: { authId: string } }) => {
      const r = rows.find((x) => x.id === where.id)!;
      r.authId = data.authId;
      return r;
    }),
    create: jest.fn(async ({ data }: { data: { authId: string; email: string; name: string; role: Role } }) => {
      const created = { id: `created-${rows.length}`, active: true, ...data };
      rows.push(created);
      return created;
    }),
  };
  const prisma = { user, $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn({ user })) };
  return { service: new AuthService(prisma as never, audit as never), audit, rows, user };
}

describe('AuthService.resolveUser', () => {
  it('returns a linked user', async () => {
    const { service } = setup([{ id: 'u1', authId: 'auth-1', email: 'ama@example.com' }]);
    await expect(service.resolveUser({ sub: 'auth-1' })).resolves.toMatchObject({ id: 'u1', role: Role.STAFF });
  });

  it('links an invited user by email on first sign-in and audits it', async () => {
    const { service, audit, rows } = setup([{ id: 'u2', authId: null, email: 'kofi@example.com' }]);
    const user = await service.resolveUser({ sub: 'auth-2', email: 'Kofi@Example.com' }, 'req-1');
    expect(user.authId).toBe('auth-2');
    expect(rows[0].authId).toBe('auth-2');
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ entity: 'User', entityId: 'u2', action: 'ACCOUNT_LINK', actorId: 'u2', requestId: 'req-1' }),
      expect.anything(),
    );
  });

  it('creates an audited viewer profile for a new verified email account', async () => {
    const { service, audit, rows } = setup([]);
    const token = { sub: 'new-auth', email: ' New@Example.com ', name: '  New Person  ', role: Role.ADMIN };
    await expect(service.resolveUser(token, 'signup-request')).resolves.toMatchObject({ authId: 'new-auth', email: 'new@example.com', name: 'New Person', role: Role.VIEWER });
    expect(rows).toHaveLength(1);
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'CREATE', after: expect.objectContaining({ role: Role.VIEWER }), note: 'Self-registration', requestId: 'signup-request' }), expect.anything());
  });

  it('never makes the first signup an administrator', async () => {
    const { service } = setup([]);
    await expect(service.resolveUser({ sub: 'first', email: 'first@example.com' })).resolves.toMatchObject({ role: Role.VIEWER });
  });

  it('does not create a profile without a verified email', async () => {
    const { service, user } = setup([]);
    await expect(service.resolveUser({ sub: 'x' })).rejects.toMatchObject({ code: 'ACCOUNT_NOT_PROVISIONED' });
    expect(user.create).not.toHaveBeenCalled();
  });

  it('preserves an invited administrator role', async () => {
    const { service } = setup([{ id: 'admin', authId: null, email: 'admin@example.com', role: Role.ADMIN }]);
    await expect(service.resolveUser({ sub: 'admin-auth', email: 'admin@example.com' })).resolves.toMatchObject({ role: Role.ADMIN });
  });

  it('does not hijack an email already linked to another Supabase account', async () => {
    const { service } = setup([{ id: 'u3', authId: 'auth-3', email: 'yaa@example.com' }]);
    await expect(service.resolveUser({ sub: 'other', email: 'yaa@example.com' })).rejects.toBeInstanceOf(AppException);
  });

  it('rejects deactivated accounts', async () => {
    const { service } = setup([{ id: 'u4', authId: 'auth-4', email: 'old@example.com', active: false }]);
    await expect(service.resolveUser({ sub: 'auth-4' })).rejects.toMatchObject({ code: 'ACCOUNT_DISABLED' });
  });

  it('does not link or reactivate a disabled invitation during signup', async () => {
    const { service, user } = setup([{ id: 'disabled', authId: null, email: 'disabled@example.com', active: false }]);
    await expect(service.resolveUser({ sub: 'new', email: 'disabled@example.com' })).rejects.toMatchObject({ code: 'ACCOUNT_DISABLED' });
    expect(user.create).not.toHaveBeenCalled();
    expect(user.update).not.toHaveBeenCalled();
  });

  it('reuses the same account after concurrent profile creation', async () => {
    const { service, user, rows } = setup([]);
    user.create.mockImplementationOnce(async ({ data }) => {
      rows.push({ id: 'concurrent', active: true, ...data });
      throw { code: 'P2002' };
    });
    await expect(service.resolveUser({ sub: 'new', email: 'new@example.com' })).resolves.toMatchObject({ id: 'concurrent', role: Role.VIEWER });
  });

  it('does not hide database failures as a successful signup', async () => {
    const { service, user } = setup([]);
    user.create.mockRejectedValueOnce(new Error('Database unavailable'));
    await expect(service.resolveUser({ sub: 'new', email: 'new@example.com' })).rejects.toThrow('Database unavailable');
  });
});
