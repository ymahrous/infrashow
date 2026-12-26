import { ABOUT, FAQ, GUIDE, HOME, HOWTO, PRIVACY, SCIENCE, TERMS } from '@/lib/site';

const link = (p: { path: string; label: string }) => [p.path, p.label] as const;
export const PAGES = [link(HOME), link(HOWTO), link(GUIDE), link(FAQ), ['/history', 'History'] as const];
export const MORE = [link(SCIENCE), link(ABOUT), link(PRIVACY), link(TERMS)];
export const Mark = () => <svg className="mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" /><path d="M16 6a10 10 0 0 1 0 20z" fill="var(--accent)" /></svg>;
