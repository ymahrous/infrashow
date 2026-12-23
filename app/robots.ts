import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/site';

export const dynamic = 'force-static';
/* Every crawler is welcome, search and AI alike. History is kept out of results by its own noindex tag. */
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/' }, sitemap: absolute('/sitemap.xml') }; }
