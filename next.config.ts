import type { NextConfig } from 'next';
import { CSP } from './lib/csp';

// SITE_EXPORT=1 builds plain files for a static host; otherwise this is a normal Next.js server.
const site = process.env.SITE_EXPORT === '1', production = process.env.NODE_ENV === 'production';

const config: NextConfig = {
  poweredByHeader: false,
  // keep the dev server from writing its own notes into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  ...(site ? { output: 'export' as const, basePath: process.env.SITE_BASE_PATH || undefined } : {
    async headers() {
      return production ? [{ source: '/:path*', headers: [
        { key: 'Content-Security-Policy', value: `${CSP}; frame-ancestors 'self'` },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' }
      ] }] : [];
    }
  })
};
export default config;
