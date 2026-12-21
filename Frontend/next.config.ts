import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  experimental: {
    agentUpgrade: 'security',
  } as any,
};

export default nextConfig;
