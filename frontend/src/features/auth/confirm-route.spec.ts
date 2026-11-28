// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/(auth)/auth/confirm/route';

const auth = vi.hoisted(() => ({ verifyOtp: vi.fn(), exchangeCodeForSession: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => ({ auth }) }));
beforeEach(() => {
  vi.resetAllMocks();
  auth.verifyOtp.mockResolvedValue({ error: null });
  auth.exchangeCodeForSession.mockResolvedValue({ error: null });
});

describe('Email confirmation routing', () => {
  it('sends a signup code to the dashboard after verification', async () => {
    const response = await GET(new NextRequest('http://localhost:3000/auth/confirm?code=test-code&flow=signup'));
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('test-code');
    expect(response.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it.each(['signup', 'email'])('supports %s token-hash confirmation', async (type) => {
    const response = await GET(new NextRequest(`http://localhost:3000/auth/confirm?token_hash=test-hash&type=${type}`));
    expect(auth.verifyOtp).toHaveBeenCalledWith({ type, token_hash: 'test-hash' });
    expect(response.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it.each(['invite', 'recovery'])('keeps %s links on the set-password flow', async (type) => {
    const response = await GET(new NextRequest(`http://localhost:3000/auth/confirm?token_hash=test-hash&type=${type}&flow=signup`));
    expect(response.headers.get('location')).toBe('http://localhost:3000/auth/set-password');
  });

  it('preserves the existing unmarked invitation/recovery code flow', async () => {
    const response = await GET(new NextRequest('http://localhost:3000/auth/confirm?code=test-code'));
    expect(response.headers.get('location')).toBe('http://localhost:3000/auth/set-password');
  });

  it('never uses an external destination supplied in the link', async () => {
    const response = await GET(new NextRequest('http://localhost:3000/auth/confirm?code=test-code&flow=signup&next=https://other.example'));
    expect(response.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it('rejects unsuccessful confirmation', async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: { message: 'Expired code' } });
    const response = await GET(new NextRequest('http://localhost:3000/auth/confirm?code=test-code&flow=signup'));
    expect(response.headers.get('location')).toBe('http://localhost:3000/login?expired=1');
  });
});
