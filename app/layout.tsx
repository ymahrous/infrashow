import type { Metadata, Viewport } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Workspace from '@/components/Workspace';
import { CSP } from '@/lib/csp';
import { fontClasses } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Infrashow | Near-infrared camera simulator', template: '%s | Infrashow' },
  description: 'Turn ordinary colour photos into physically simulated near-infrared photos, one at a time or in batches, entirely in your browser.'
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#111012' }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={fontClasses}>{process.env.SITE_EXPORT === '1' && <head><meta httpEquiv="Content-Security-Policy" content={CSP} /></head>}<body><Workspace><SiteHeader /><main id="content" tabIndex={-1}>{children}</main><SiteFooter /></Workspace></body></html>;
}
