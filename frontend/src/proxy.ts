import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/session-proxy';

// Next.js 16 "proxy" (formerly middleware): keeps the Supabase session fresh and guards app routes.
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // The NestJS API verifies API tokens; it must return JSON errors rather than a login-page redirect.
  matcher: ['/((?!api(?:/|$)|_next/static|_next/image|manifest\\.webmanifest$|favicon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
