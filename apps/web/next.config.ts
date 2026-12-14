import path from 'node:path';
import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Self-contained server bundle for the Docker image.
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  experimental: {
    // Detects lost connectivity and retries Server Actions when it comes back.
    useOffline: true,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // The browser only knows this origin: Better Auth (and its cookies) live
  // behind /auth, proxied to the API. No CORS needed.
  async rewrites() {
    return [{ source: '/auth/:path*', destination: `${apiUrl}/auth/:path*` }];
  },
};

export default nextConfig;
