import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Tailwind CSS v4를 Turbopack(개발 서버·빌드)에서 처리한다
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
