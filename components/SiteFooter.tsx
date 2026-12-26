import Link from 'next/link';
import { OWNER, PUBLISHED, UPDATED } from '@/lib/site';
import { MORE, Mark, PAGES } from './site';

const from = PUBLISHED.slice(0, 4), to = UPDATED.slice(0, 4);
export default function SiteFooter() {
  return (
    <footer className="foot"><div className="wrap">
      <div><Link href="/" className="brand"><Mark />InfraShow</Link><p>See your photos past visible red. Everything happens on your own device.</p></div>
      <nav aria-label="Footer">{[...PAGES, ...MORE].map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      <p className="fine">© {from === to ? from : `${from}–${to}`} {OWNER}. All rights reserved. Results are estimates, not measurements.</p>
    </div></footer>
  );
}
