export default function robots() {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/onboard', '/p/'] }, sitemap: 'https://nategoyco.com/sitemap.xml' };
}
