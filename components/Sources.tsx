import type { Source } from '@/lib/sources';
import { UPDATED, monthYear } from '@/lib/site';

export const Updated = ({ date = UPDATED }: { date?: string }) => <p className="dim">Last updated <time dateTime={date.slice(0, 7)}>{monthYear(date)}</time></p>;
export default function Sources({ list }: { list: Source[] }) {
  return <section className="wrap" id="sources"><h2>Sources</h2><ul className="points">{list.map(s => <li key={s.url}><a href={s.url} rel="noopener">{s.label}</a>. {s.note}.</li>)}</ul></section>;
}
