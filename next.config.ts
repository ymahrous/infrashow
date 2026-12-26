import type { NextConfig } from 'next';
import { CSP } from './lib/csp';

const config: NextConfig = {
  poweredByHeader: false,
  // keep the dev server from writing its own notes into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return process.env.NODE_ENV === 'production' ? [{ source: '/:path*', headers: [
      { key: 'Content-Security-Policy', value: `${CSP}; frame-ancestors 'self'` },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Content-Type-Options', value: 'nosniff' }
    ] }] : [];
  }
};
export default config;
