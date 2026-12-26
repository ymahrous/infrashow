import type { Metadata, Viewport } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Workspace from '@/components/Workspace';
import { CSP } from '@/lib/csp';
import { NAME, OWNER, absolute } from '@/lib/site';
import { fontClasses } from './fonts';
import './globals.css';

const home = absolute('/');
export const metadata: Metadata = {
  metadataBase: home ? new URL(home) : null, title: { default: NAME, template: `%s | ${NAME}` }, applicationName: NAME, authors: [{ name: OWNER }], creator: OWNER, publisher: OWNER,
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 }, formatDetection: { telephone: false, email: false, address: false }
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#161015' }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GB" className={fontClasses}>{process.env.SITE_EXPORT === '1' && <head><meta httpEquiv="Content-Security-Policy" content={CSP} /></head>}<body><Workspace><SiteHeader /><main id="content" tabIndex={-1}>{children}</main><SiteFooter /></Workspace></body></html>;
}
