import type { Source } from '@/lib/sources';
import { UPDATED } from '@/lib/site';

export const Updated = ({ date = UPDATED }: { date?: string }) => <p className="dim">Last updated <time dateTime={date}>{new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })}</time></p>;
export default function Sources({ list }: { list: Source[] }) {
  return <section className="wrap" id="sources"><h2>Sources</h2><ul className="points">{list.map(s => <li key={s.url}><a href={s.url} rel="noopener">{s.label}</a>. {s.note}.</li>)}</ul></section>;
}
