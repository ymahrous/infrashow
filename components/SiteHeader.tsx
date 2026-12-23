'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Mark, PAGES } from './site';

export default function SiteHeader() {
  const path = usePathname(), [open, setOpen] = useState(false), box = useRef<HTMLElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } }, out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', out); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out); };
  }, [open]);
  return (
    <header className="site" ref={box}>
      <a className="skip" href="#content">Skip to content</a>
      <div className="wrap bar">
        <Link href="/" className="brand"><Mark />NIR camera</Link>
        <button ref={button} type="button" className="burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><i /><i /><i /></button>
        <nav id="menu" aria-label="Main" className={open ? 'open' : ''}>{PAGES.map(([h, t]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined} onClick={() => setOpen(false)}>{t}</Link>)}</nav>
      </div>
    </header>
  );
}
