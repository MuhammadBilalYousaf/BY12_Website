const live = process.env.NODE_ENV === 'production'

// What a page may load. Anything not listed here is refused by the browser, even if it gets injected.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://www.googletagmanager.com${live ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  "media-src 'self' https: blob:",
  "connect-src 'self' data: blob: https://*.googleapis.com https://*.uploadthing.com https://*.ufs.sh https://utfs.io https://files.catbox.moe https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com" + (live && process.env.NEXT_PUBLIC_USE_EMULATORS !== '1' ? '' : ' ws: http://127.0.0.1:* http://localhost:*'),
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      // UploadThing: all new photos
      { protocol: 'https', hostname: '*.ufs.sh', pathname: '/f/**' },
      { protocol: 'https', hostname: 'utfs.io', pathname: '/f/**' },
      // Older photos already saved in the database
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'plus.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'media.istockphoto.com', pathname: '/**' },
    ],
    // Few sizes, one format and a one-year cache keep image work far inside Vercel's free plan.
    formats: ['image/webp'],
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [128, 256, 384],
    minimumCacheTTL: 31536000,
  },
  redirects: async () => [
    { source: '/:path*', has: [{ type: 'host', value: 'bilalyousaf12.store' }], destination: 'https://www.bilalyousaf12.store/:path*', permanent: true },
    ...['men', 'women', 'unisex'].map(c => ({ source: '/shop', has: [{ type: 'query', key: 'category', value: `[${c[0].toUpperCase()}${c[0]}]${c.slice(1)}` }], destination: `/shop/${c}`, permanent: true })),
    { source: '/opengraph-image', destination: '/brand/share-home.jpg', permanent: true },
    { source: '/orders', destination: '/profile', permanent: true },
    { source: '/admin/sign-up', destination: '/admin/sign-in', permanent: false },
  ],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
    // Search result pages are for shoppers, not for search engines.
    { source: '/shop', has: [{ type: 'query', key: 'search' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
    { source: '/brand/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ],
}

export default nextConfig
