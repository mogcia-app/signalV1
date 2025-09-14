import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    scrollRestoration: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ]
  },
  async rewrites() {
    // 環境変数に基づいてリライトを制御
    const isAdminProject = process.env.VERCEL_PROJECT_NAME === 'signal-admin';
    const isToolProject = process.env.VERCEL_PROJECT_NAME === 'signal-tool';
    
    if (isAdminProject) {
      // Admin プロジェクト: /admin/* と /api/admin/* のみを許可
      return [
        {
          source: '/admin/:path*',
          destination: '/admin/:path*'
        },
        {
          source: '/api/admin/:path*',
          destination: '/api/admin/:path*'
        },
        {
          source: '/',
          destination: '/admin/dashboard'
        }
      ];
    }
    
    if (isToolProject) {
      // Tool プロジェクト: /tool/* と /api/tool/* のみを許可
      return [
        {
          source: '/tool/:path*',
          destination: '/tool/:path*'
        },
        {
          source: '/api/tool/:path*',
          destination: '/api/tool/:path*'
        },
        {
          source: '/api/auth/:path*',
          destination: '/api/auth/:path*'
        },
        {
          source: '/',
          destination: '/tool'
        }
      ];
    }
    
    // デフォルト（開発環境など）
    return [];
  }
};

export default nextConfig;
