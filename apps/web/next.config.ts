import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@stylehub/shared'],
  async rewrites() {
    const upstream = process.env.API_PROXY_ORIGIN;
    if (!upstream) return [];

    const origin = new URL(upstream).origin;
    return [
      { source: '/api/:path*', destination: `${origin}/api/:path*` },
      { source: '/socket.io', destination: `${origin}/socket.io/` },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
