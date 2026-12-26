import type { MetadataRoute } from 'next';
import { HOME, NAME } from '@/lib/site';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return { name: `${NAME}: near-infrared photo simulator`, short_name: NAME, description: HOME.description, lang: 'en-GB', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', categories: ['photo', 'education', 'utilities'],
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
