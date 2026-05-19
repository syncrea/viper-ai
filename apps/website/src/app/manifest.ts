import type { MetadataRoute } from 'next';
import { getSite } from '../lib/content';

// Required so this route is emitted as a static file by `output: 'export'`.
export const dynamic = 'force-static';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function manifest(): MetadataRoute.Manifest {
  const site = getSite();
  return {
    name: site.title,
    short_name: 'VIPER',
    description: site.description,
    start_url: `${basePath}/`,
    display: 'standalone',
    background_color: '#08090a',
    theme_color: '#08090a',
    icons: [
      {
        src: `${basePath}/android-chrome-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: `${basePath}/android-chrome-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
