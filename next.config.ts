import type { NextConfig } from "next";

// `standalone` dibutuhkan saat self-host di VPS (start: .next/standalone/server.js),
// tapi Vercel mengelola output build-nya sendiri — aktifkan hanya di luar Vercel.
const isVercel = Boolean(process.env.VERCEL)

const nextConfig: NextConfig = {
  ...(isVercel ? {} : { output: "standalone" as const }),
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: ['*.space-z.ai', '*.chatglm.cn'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'peredammobiljakarta.com' },
      { protocol: 'http', hostname: 'peredammobiljakarta.com' },
      { protocol: 'https', hostname: 'www.peredammobiljakarta.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'via.placeholder.com' },
      // Supabase Storage — featured/inline/site-asset images live here
      { protocol: 'https', hostname: 'dxtxpobdnskdfqmlskyv.supabase.co' },
      { protocol: 'https', hostname: '*.supabase.co' },
      // Z-AI in-house image-search results are re-hosted on this CDN
      { protocol: 'https', hostname: 'z-cdn.chatglm.cn' },
    ],
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
