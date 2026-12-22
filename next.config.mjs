/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: { '/api/client-page': ['./public/client/index.html'], '/og/portal': ['./lib/og/**'] },
  // the client portal and /admin are their own small apps in public/
  async rewrites() {
    return [
      { source: '/admin', destination: '/admin/index.html' },
      { source: '/client', destination: '/api/client-page' },
      { source: '/client/demo', destination: '/client/demo/index.html' }, // the playable Spotlight version, with a made-up client
      { source: '/client/:slug', destination: '/api/client-page?slug=:slug' }
    ];
  },
  async headers() {
    return [{ source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] }, { source: '/client/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Referrer-Policy', value: 'same-origin' }] }];
  }
};
export default nextConfig;
