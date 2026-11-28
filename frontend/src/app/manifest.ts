import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'WonderImport',
    short_name: 'WonderImport',
    description: 'Manage your goods, shipments, clients and profitability.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#101014',
    theme_color: '#101014',
    icons: [
      { src: '/wonderimport-logo-transparent.png', sizes: '1254x1254', type: 'image/png', purpose: 'any' },
    ],
  };
}
