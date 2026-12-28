// Runs the portal on this computer with the pretend storage. `node test/server.js` then open http://127.0.0.1:4100/client
const http = require('http'), fs = require('fs'), path = require('path'), store = require('./store'), portal = require('../lib/api/portal'), onboard = require('../lib/api/onboard');
const pub = path.join(__dirname, '../public'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
module.exports = port => new Promise(y => { store.reset(); const s = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); q.query = Object.fromEntries(u.searchParams); r.status = c => (r.statusCode = c, r); r.json = o => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(o)) };
  if (u.pathname === '/api/portal' || u.pathname === '/api/onboard') { const a = []; for await (const c of q) a.push(c); q.body = JSON.parse(Buffer.concat(a).toString() || '{}'); const set = r.setHeader.bind(r); r.setHeader = (k, v) => set(k, k === 'Set-Cookie' ? String(v).replace('; Secure', '') : v); return (u.pathname === '/api/portal' ? portal : onboard)(q, r) }
  if (u.pathname.startsWith('/i/')) { r.setHeader('Location', await portal.openShort(u.pathname.slice(3), '1')); return r.status(302).end() }
  if (/^\/(api|_vercel)\//.test(u.pathname)) return r.status(204).end();
  const f = path.join(pub, /^\/client(\/[^.]*)?$/.test(u.pathname) ? 'client/index.html' : u.pathname === '/onboard' ? 'onboard/index.html' : /^\/p\/\w+$/.test(u.pathname) ? 'onboard/page.html' : path.normalize(decodeURIComponent(u.pathname))); if (!f.startsWith(pub) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.status(404).end();
  r.setHeader('Content-Type', T[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r) }).listen(port, '127.0.0.1', () => y(s)) });
if (require.main === module) module.exports(4100).then(() => console.log('http://127.0.0.1:4100/client'));
