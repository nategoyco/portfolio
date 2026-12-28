/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { '/api/client-page': ['./public/client/index.html'], '/og/portal': ['./lib/og/**'] },
  // the client portal and /admin are their own small apps in public/
  async rewrites() {
    // people without a portal yet see what it is. Anyone signed in, or following a link into it, goes straight there
    const newHere = [{ type: 'cookie', key: 'np' }, ...['signin', 'invite', 'open', 'people', 'confirm'].map(key => ({ type: 'query', key }))];
    return {
      // these run before Vercel looks for files, or it would answer /client with public/client/index.html
      beforeFiles: [
        { source: '/client/about', destination: '/portal/index.html' }, // always the public page, even for someone signed in
        { source: '/client', missing: newHere, destination: '/portal/index.html' },
        { source: '/client', destination: '/api/client-page' }
      ],
      afterFiles: [
        { source: '/admin', destination: '/admin/index.html' },
        { source: '/onboard', destination: '/onboard/index.html' },
        { source: '/p/:code', destination: '/onboard/page.html' },
        { source: '/client/:slug', destination: '/api/client-page?slug=:slug' },
        { source: '/i/:code', destination: '/api/short?code=:code' }
      ]
    };
  },
  async headers() {
    const safe = [['X-Content-Type-Options', 'nosniff'], ['X-Frame-Options', 'SAMEORIGIN'], ['Referrer-Policy', 'strict-origin-when-cross-origin'], ['Permissions-Policy', 'geolocation=(), payment=(), usb=()'], ['Strict-Transport-Security', 'max-age=63072000']].map(([key, value]) => ({ key, value }));
    return [{ source: '/:path*', headers: safe }, { source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] }, { source: '/portal/:file(.*mp4|.*webp|.*jpg)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }, { source: '/i/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Referrer-Policy', value: 'no-referrer' }] }, ...['/onboard/:path*', '/p/:path*'].map(source => ({ source, headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Referrer-Policy', value: 'same-origin' }] })), { source: '/client/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Referrer-Policy', value: 'same-origin' }] }];
  }
};
export default nextConfig;
