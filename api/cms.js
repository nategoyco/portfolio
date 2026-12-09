// Saves the work list from /admin. Needs two settings in Vercel:
// CMS_PASSWORD, the password for /admin
// GITHUB_TOKEN, a GitHub token that can write to this repo. Saving commits to GitHub, and Vercel publishes it.
const crypto = require('crypto');
const CDN = 'https://images.squarespace-cdn.com/content/v1/696816039acee237ff084624/';
const REPO = 'nategoyco/portfolio', BRANCH = 'main', GH = 'https://api.github.com/repos/' + REPO;

const same = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y) };
async function gh(path, opt = {}) {
  const r = await fetch(GH + path, { ...opt, headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'nategoyco-cms', 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || 'GitHub said no (' + r.status + ')'), { status: r.status });
  return j;
}
// keep the list tidy and safe to put on the page
const KEY = /^[a-z0-9_]{1,40}$/, SRC = /^(here|[\w\-.\/+%()]{1,300})$/;
const text = (v, n) => String(v ?? '').replace(/[<>]/g, '').replace(/"/g, '”').replace(/\s+/g, ' ').trim().slice(0, n);
function clean(w) {
  if (!w || !Array.isArray(w.groups) || w.groups.length > 20) throw new Error('The work list looks wrong');
  const keys = new Set(), groups = w.groups.map(g => ({
    name: text(g.name, 40), tab: text(g.tab, 40), color: /^#[0-9a-f]{3,8}$/i.test(g.color) ? g.color : '#888888', heading: text(g.heading, 80),
    items: (g.items || []).slice(0, 300).map(q => {
      if (!KEY.test(q.key) || keys.has(q.key)) throw new Error('A piece has a bad or repeated name: ' + q.key); keys.add(q.key);
      const r = Number(q.ratio); if (!(r > .2 && r < 5)) throw new Error('A piece has a bad shape: ' + q.key);
      if (!SRC.test(q.src)) throw new Error('A piece has a bad image: ' + q.key);
      const o = { key: q.key, title: text(q.title, 120), caption: text(q.caption, 160), ratio: Math.round(r * 1e5) / 1e5, src: q.src }; if (Number(q.lw) > 0) o.lw = Math.round(Number(q.lw)); return o
    })
  }));
  const pick = l => (Array.isArray(l) ? l : []).filter(k => keys.has(k)).slice(0, 40);
  return { groups, fan: pick(w.fan), featured: pick(w.featured) };
}
const file = w => '// Your work. Edited by the admin page at /admin. Order here is the order on the site.\nwindow.WORK=' + JSON.stringify(w, null, 1) + ';\n';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (s, o) => res.status(s).json(o);
  // temporary check: can the server reach a Squarespace image? Returns only the status and size, never the image
  if (req.method == 'GET' && req.query && req.query.check && SRC.test(req.query.check)) {
    const out = [];
    for (const h of [{}, { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', Accept: 'image/avif,image/webp,image/*,*/*' }]) {
      try { const r = await fetch(CDN + req.query.check + '?format=2500w', { headers: h }); const b = await r.arrayBuffer(); out.push({ ua: !!h['User-Agent'], status: r.status, type: r.headers.get('content-type'), bytes: b.byteLength }) } catch (e) { out.push({ error: String(e) }) }
    }
    return send(200, out);
  }
  if (req.method != 'POST') return send(405, { error: 'Use POST' });
  if (!process.env.CMS_PASSWORD || !process.env.GITHUB_TOKEN) return send(503, { error: 'Saving is not set up yet. Add CMS_PASSWORD and GITHUB_TOKEN in Vercel, then redeploy.' });
  if (!same(req.headers['x-cms-key'] || '', process.env.CMS_PASSWORD)) { await new Promise(r => setTimeout(r, 700)); return send(401, { error: 'Wrong password' }) }
  const b = typeof req.body == 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  try {
    if (b.action == 'login') return send(200, { ok: true });
    if (b.action == 'load') {
      const f = await gh('/contents/work.js?ref=' + BRANCH), t = Buffer.from(f.content, 'base64').toString('utf8');
      return send(200, { work: JSON.parse(t.slice(t.indexOf('=') + 1).trim().replace(/;$/, '')) });
    }
    // copy a full-size image off the old Squarespace site, at the largest size that fits in one reply
    if (b.action == 'pull') {
      const src = String(b.src || '');
      if (src == 'here' || !SRC.test(src) || src.includes('..')) throw new Error('That image is not on Squarespace');
      for (const w of [2500, 2000, 1500, 1000]) {
        const r = await fetch(CDN + src + '?format=' + w + 'w');
        if (!r.ok) throw new Error('Squarespace did not send ' + src.split('/').pop());
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 3.3e6) { res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg'); return res.status(200).send(buf) }
      }
      throw new Error('That image is too big to copy');
    }
    // one image at a time, so nothing is too big to send. It is stored now and becomes part of the site on publish
    if (b.action == 'image') {
      if (!/^img\/[a-z0-9_]{1,40}(-l)?\.webp$/.test(b.path || '') || typeof b.data != 'string' || b.data.length > 4e6) throw new Error('That image could not be stored');
      const blob = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: b.data, encoding: 'base64' }) });
      return send(200, { path: b.path, sha: blob.sha });
    }
    if (b.action == 'save') {
      const w = clean(b.work), files = (b.files || []).filter(f => /^img\/[a-z0-9_]{1,40}(-l)?\.webp$/.test(f.path) && /^[0-9a-f]{40}$/.test(f.sha)).slice(0, 200);
      const ref = await gh('/git/ref/heads/' + BRANCH), head = await gh('/git/commits/' + ref.object.sha);
      const list = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: file(w), encoding: 'utf-8' }) });
      const tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree: [{ path: 'work.js', mode: '100644', type: 'blob', sha: list.sha }, ...files.map(f => ({ path: f.path, mode: '100644', type: 'blob', sha: f.sha }))] }) });
      const c = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message: text(b.message, 100) || 'Update work', tree: tree.sha, parents: [ref.object.sha] }) });
      await gh('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) });
      return send(200, { ok: true, work: w, commit: c.sha.slice(0, 7) });
    }
    return send(400, { error: 'Unknown action' });
  } catch (e) { return send(e.status == 401 || e.status == 403 ? 502 : 400, { error: e.status == 401 || e.status == 403 ? 'GitHub would not let the site save. Check the GITHUB_TOKEN in Vercel.' : e.message }) }
};
