import type { MetadataRoute } from 'next';
import { DEFAULT_THEME } from '@/lib/themes';

// Browsers fetch the manifest without the login cookie, so it can only name the default theme's icons.
// On iPhone the per-theme apple-touch-icon from app/layout.tsx wins.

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
      { src: `/icons/${DEFAULT_THEME}-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `/icons/${DEFAULT_THEME}-512.png`, sizes: '512x512', type: 'image/png' },
    ],
  };
}
