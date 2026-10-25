/** Keep local development API requests on the same origin as the open app. */
export function apiRouting(apiUrl: string, development: boolean) {
  const direct = { browserBaseUrl: apiUrl, proxyTarget: null as string | null };
  if (!development) return direct;

  try {
    const url = new URL(apiUrl);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (!loopback || !['http:', 'https:'].includes(url.protocol)) return direct;
    return {
      browserBaseUrl: '/api',
      proxyTarget: `${url.origin}${url.pathname.replace(/\/+$/, '')}`,
    };
  } catch {
    // Relative URLs and configuration validation keep their existing behavior.
    return direct;
  }
}
