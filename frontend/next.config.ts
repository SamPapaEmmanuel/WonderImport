import type { NextConfig } from 'next';
import { hostname, networkInterfaces } from 'node:os';
import { apiRouting } from './src/lib/api-routing';

const isDev = process.env.NODE_ENV !== 'production';
const origin = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : '';
  } catch {
    return '';
  }
};
const api = origin(process.env.NEXT_PUBLIC_API_URL);
const supabase = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
const { proxyTarget } = apiRouting(process.env.NEXT_PUBLIC_API_URL ?? '', isDev);
const developmentHosts = Array.from(new Set([
  'localhost',
  '127.0.0.1',
  hostname(),
  ...Object.values(networkInterfaces()).flatMap((addresses) =>
    (addresses ?? []).filter((address) => address.family === 'IPv4' && !address.internal).map((address) => address.address),
  ),
]));

/**
 * The browser may only talk to this site, the WonderImport API and the Supabase project.
 * Next.js needs inline scripts and styles (no nonce setup), and eval in development only.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${api} ${supabase} ${supabase.replace(/^https/, 'wss')}`.trim(),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: developmentHosts,
  experimental: {
    agentUpgrade: 'security',
  },
  async rewrites() {
    return proxyTarget ? [{ source: '/api/:path*', destination: `${proxyTarget}/:path*` }] : [];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
