/** @type {import('next').NextConfig} */
const nextConfig = {
  // the client portal and /admin are their own small apps in public/
  async rewrites() {
    return [
      { source: '/admin', destination: '/admin/index.html' },
      { source: '/client', destination: '/client/index.html' },
      { source: '/client/:slug', destination: '/client/index.html' }
    ];
  },
  async headers() {
    return [{ source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] }, { source: '/client/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Referrer-Policy', value: 'same-origin' }] }];
  }
};
export default nextConfig;
