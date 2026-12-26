import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata, Viewport } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Workspace from '@/components/Workspace';
import { NAME, OWNER, absolute } from '@/lib/site';
import { fontClasses } from './fonts';
import './globals.css';

const home = absolute('/');
export const metadata: Metadata = {
  metadataBase: home ? new URL(home) : null, title: { default: NAME, template: `%s | ${NAME}` }, applicationName: NAME, authors: [{ name: OWNER }], creator: OWNER, publisher: OWNER,
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 }, formatDetection: { telephone: false, email: false, address: false }
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#161015' }] };

/* Visit counts and loading times, described in the privacy policy. Both scripts come from the site's own address, and only exist on Vercel. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GB" className={fontClasses}><body><Workspace><SiteHeader /><main id="content" tabIndex={-1}>{children}</main><SiteFooter /></Workspace>{home && <><Analytics /><SpeedInsights /></>}</body></html>;
}
