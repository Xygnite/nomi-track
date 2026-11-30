import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Nomi Track',
    short_name: 'Nomi Track',
    description: 'A cute calorie, macro, water and weight tracker',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff6ef',
    theme_color: '#fff6ef',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
