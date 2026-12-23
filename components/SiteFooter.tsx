import Link from 'next/link';
import { Mark, PAGES } from './site';

export default function SiteFooter() {
  return (
    <footer className="foot"><div className="wrap">
      <div><Link href="/" className="brand"><Mark />NIR camera</Link><p>Colour photos to simulated near-infrared, worked out on your own device.</p></div>
      <nav aria-label="Footer">{PAGES.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      <p className="fine">Results are physical estimates, not measurements. Photos are never uploaded.</p>
    </div></footer>
  );
}
