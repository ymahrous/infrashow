import { absolute } from '@/lib/site';
import { SECURITY } from '@/lib/sources';

export const dynamic = 'force-static';
/* Tells security researchers where to report (RFC 9116). Every deployment renews the end date. */
export function GET() {
  const url = absolute('/.well-known/security.txt'), end = new Date(Date.now() + 364 * 864e5).toISOString().slice(0, 10);
  return new Response(`Contact: ${SECURITY}\nExpires: ${end}T00:00:00Z\nPreferred-Languages: en\n${url ? `Canonical: ${url}\n` : ''}`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
