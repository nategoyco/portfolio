export default function sitemap() {
  return ['/', '/games', '/privacy', '/terms'].map(p => ({ url: 'https://nategoyco.com' + p, priority: p === '/' ? 1 : .2 }));
}
