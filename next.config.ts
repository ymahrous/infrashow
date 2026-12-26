import type { NextConfig } from 'next';
import { HEADERS } from './lib/csp';

const config: NextConfig = {
  poweredByHeader: false,
  /* The pages use finished pictures, so the address that resizes pictures on demand stays closed. Vercel always keeps its own version
     open for pictures of this site. One size, one quality and a year in the cache leave nothing worth abusing. */
  images: { unoptimized: true, localPatterns: [{ pathname: '/no-picture-may-be-resized', search: '' }], remotePatterns: [], deviceSizes: [640], imageSizes: [], qualities: [75], minimumCacheTTL: 31536000 },
  // keep the dev server from writing its own notes into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return process.env.NODE_ENV === 'production' ? [{ source: '/:path*', headers: HEADERS }] : [];
  }
};
export default config;
