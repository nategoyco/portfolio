export default function sitemap() {
  return ['/', '/privacy', '/terms'].map(p => ({ url: 'https://nategoyco.com' + p, priority: p === '/' ? 1 : .2 }));
}
