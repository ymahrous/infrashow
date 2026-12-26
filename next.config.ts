import type { NextConfig } from 'next';
import { HEADERS } from './lib/csp';

const config: NextConfig = {
  poweredByHeader: false,
  // the pages use finished pictures, so the address that resizes pictures on demand stays closed
  images: { unoptimized: true },
  // keep the dev server from writing its own notes into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return process.env.NODE_ENV === 'production' ? [{ source: '/:path*', headers: HEADERS }] : [];
  }
};
export default config;
