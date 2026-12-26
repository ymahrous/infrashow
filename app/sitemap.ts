import type { MetadataRoute } from 'next';
import { INDEXED, UPDATED, absolute } from '@/lib/site';

export const dynamic = 'force-static';
/* A sitemap needs full addresses, so it stays empty until the address is known. */
export default function sitemap(): MetadataRoute.Sitemap { return INDEXED.flatMap(p => { const url = absolute(p.path); return url ? [{ url, lastModified: UPDATED, priority: p.priority }] : []; }); }
