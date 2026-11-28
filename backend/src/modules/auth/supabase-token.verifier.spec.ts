import { createLocalJWKSet, createRemoteJWKSet, exportJWK, generateKeyPair, SignJWT, type KeyLike } from 'jose';
import { env } from '../../config/env';
import { SupabaseTokenVerifier } from './supabase-token.verifier';

jest.mock('jose', () => ({ ...jest.requireActual('jose'), createRemoteJWKSet: jest.fn() }));
jest.mock('../../config/env', () => ({ env: jest.fn() }));

const issuer = 'https://project.example/auth/v1';
let privateKey: KeyLike;
let otherKey: KeyLike;
let keySet: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair('ES256');
  privateKey = pair.privateKey;
  otherKey = (await generateKeyPair('ES256')).privateKey;
  keySet = createLocalJWKSet({ keys: [{ ...await exportJWK(pair.publicKey), kid: 'test-key', alg: 'ES256' }] });
});

beforeEach(() => {
  jest.mocked(env).mockReturnValue({ SUPABASE_URL: 'https://project.example' } as ReturnType<typeof env>);
  jest.mocked(createRemoteJWKSet).mockReturnValue(keySet as ReturnType<typeof createRemoteJWKSet>);
});

function token(overrides: Record<string, unknown> = {}, key = privateKey) {
  return new SignJWT({ email: 'person@example.com', role: 'authenticated', user_metadata: { name: 'Person', role: 'ADMIN' }, ...overrides })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-key' }).setSubject('user-id').setIssuer(issuer).setAudience('authenticated').setExpirationTime('5m').sign(key);
}

describe('SupabaseTokenVerifier', () => {
  it('accepts a valid signed account identity without trusting a metadata role', async () => {
    await expect(new SupabaseTokenVerifier().verify(await token())).resolves.toEqual({ sub: 'user-id', email: 'person@example.com', name: 'Person' });
  });

  it('rejects a forged signature even when the issuer, email and expiry look valid', async () => {
    await expect(new SupabaseTokenVerifier().verify(await token({}, otherKey))).resolves.toBeNull();
  });

  it('rejects tokens when the signing keys cannot be fetched', async () => {
    jest.mocked(createRemoteJWKSet).mockReturnValue((async () => { throw new Error('Signing keys unavailable'); }) as unknown as ReturnType<typeof createRemoteJWKSet>);
    await expect(new SupabaseTokenVerifier().verify(await token())).resolves.toBeNull();
  });

  it.each([{ role: 'service_role' }, { is_anonymous: true }])('rejects non-user identities: %j', async (claims) => {
    await expect(new SupabaseTokenVerifier().verify(await token(claims))).resolves.toBeNull();
  });

  it('requires an expiry and validates it', async () => {
    const base = () => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'ES256', kid: 'test-key' }).setSubject('user-id').setIssuer(issuer).setAudience('authenticated');
    const verifier = new SupabaseTokenVerifier();
    await expect(verifier.verify(await base().sign(privateKey))).resolves.toBeNull();
    await expect(verifier.verify(await base().setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(privateKey))).resolves.toBeNull();
  });

  it('rejects a token from another project', async () => {
    const wrongProject = await new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'ES256', kid: 'test-key' }).setSubject('user-id').setIssuer('https://other.example/auth/v1').setAudience('authenticated').setExpirationTime('5m').sign(privateKey);
    await expect(new SupabaseTokenVerifier().verify(wrongProject)).resolves.toBeNull();
  });

  it('continues to support correctly signed legacy HS256 user tokens', async () => {
    const secret = 'test-only-legacy-signing-secret-for-unit-tests';
    jest.mocked(env).mockReturnValue({ SUPABASE_URL: 'https://project.example', SUPABASE_JWT_SECRET: secret } as ReturnType<typeof env>);
    const legacy = await new SignJWT({ email: 'person@example.com', role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' }).setSubject('user-id').setIssuer(issuer).setAudience('authenticated').setExpirationTime('5m').sign(new TextEncoder().encode(secret));
    await expect(new SupabaseTokenVerifier().verify(legacy)).resolves.toMatchObject({ sub: 'user-id', email: 'person@example.com' });
  });
});
