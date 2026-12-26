import { ALL } from '@/lib/faq';
import { INDEXED, NAME, OWNER, SUMMARY, UPDATED, absolute, monthYear } from '@/lib/site';
import { ISSUES } from '@/lib/sources';

export const dynamic = 'force-static';
/* A plain summary for AI assistants that look for one. It is built from the same text as the pages. */
export function GET() {
  const link = (p: string) => absolute(p) ?? p;
  return new Response(`# ${NAME}\n\n> ${SUMMARY}\n\nOwned by ${OWNER}. Last updated ${monthYear(UPDATED)}. Results are physical estimates, not measurements, and whole images have not been compared with real near-infrared photos. Questions and problems: ${ISSUES}\n\n## Pages\n\n${INDEXED.map(p => `- [${p.title}](${link(p.path)}): ${p.description}`).join('\n')}\n\n## Questions and answers\n\n${ALL.map(x => `### ${x.q}\n\n${x.a}`).join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
