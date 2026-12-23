import type { MetadataRoute } from 'next';
import { BASE, HOME, NAME } from '@/lib/site';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return { name: `${NAME}: near-infrared photo simulator`, short_name: NAME, description: HOME.description, lang: 'en-GB', start_url: `${BASE}/`, scope: `${BASE}/`, display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', categories: ['photo', 'education', 'utilities'],
    icons: [{ src: `${BASE}/icon-192.png`, sizes: '192x192', type: 'image/png' }, { src: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png' }, { src: `${BASE}/icon-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
