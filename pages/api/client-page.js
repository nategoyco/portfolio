// Serves the client portal page with link-preview tags for the client in the URL, so a shared
// portal or invite link shows a picture with the client's name instead of a bare title.
import fs from 'node:fs';
import path from 'node:path';
import portal from '../../lib/api/portal';

const PAGE = path.join(process.cwd(), 'public/client/index.html');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default async function handler(req, res) {
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  const invite = 'invite' in req.query, host = req.headers['x-forwarded-host'] || req.headers.host || 'nategoyco.com', base = 'https://' + host;
  const c = await portal.shareInfo(slug);
  const name = c?.name;
  const title = invite ? (name ? `You’re invited to the ${name} portal` : 'You’re invited to a client portal') : name ? `${name} client portal` : 'Client portal, Nate Goyco';
  const desc = invite ? 'Set up your login to see your projects, send requests and approve work with Nate Goyco.' : 'Projects, files, requests and approvals with Nate Goyco, all in one place.';
  const img = `${base}/og/portal?${new URLSearchParams({ ...(slug && c ? { c: slug } : {}), ...(invite ? { i: '1' } : {}), v: 's2' + String(c?.logo || '').slice(-12) })}`;
  const tags = `<meta property="og:site_name" content="Nate Goyco">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(base + '/client/' + (c ? slug : ''))}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(img)}">`;
  let html = fs.readFileSync(PAGE, 'utf8').replace('</title>', '</title>\n' + tags);
  if (name) html = html.replace('<title>Client portal, Nate Goyco</title>', `<title>${esc(name)} · Client portal</title>`);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400');
  res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('Referrer-Policy', 'same-origin');
  res.status(200).send(html);
}
