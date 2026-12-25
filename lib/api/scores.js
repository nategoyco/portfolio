// The game's leaderboard. Scores live in scores.json on a separate "scores" branch of the repo,
// so saving one never rebuilds the site (vercel.json turns off deploys for that branch).
// GET            top times
// GET ?start=1   a signed ticket when a run starts, so a time can't be faster than the run really took
// POST           { ticket, name, ms, got, total } adds a time. One row per name: it keeps the best time and updates the latest
// DELETE         { at } removes one, with the /admin password in x-cms-key
const crypto = require('crypto');
const REPO = 'https://api.github.com/repos/nategoyco/portfolio', BRANCH = 'scores', FILE = 'scores.json', KEEP = 100, SHOW = 25;
const H = () => ({ Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'nategoyco-scores', 'Content-Type': 'application/json' });
async function gh(path, opt = {}) { const r = await fetch(REPO + path, { ...opt, headers: H() }); const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, j } }
const sign = s => crypto.createHmac('sha256', 'scores:' + process.env.CMS_PASSWORD).update(String(s)).digest('base64url').slice(0, 24);
const same = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y) };

async function read() {
  const r = await gh('/contents/' + FILE + '?ref=' + BRANCH);
  if (r.status == 404) return { list: [], sha: null };
  if (!r.ok) throw new Error('Could not read the leaderboard');
  return { list: JSON.parse(Buffer.from(r.j.content, 'base64').toString('utf8') || '[]'), sha: r.j.sha };
}
async function branch() { // make the scores branch the first time, from main
  const b = await gh('/git/ref/heads/' + BRANCH); if (b.ok) return;
  const m = await gh('/git/ref/heads/main'); if (!m.ok) throw new Error('Could not set up the leaderboard');
  const c = await gh('/git/refs', { method: 'POST', body: JSON.stringify({ ref: 'refs/heads/' + BRANCH, sha: m.j.object.sha }) });
  if (!c.ok && c.status != 422) throw new Error('Could not set up the leaderboard');
}
async function write(change, msg) { // change the list, retrying if two people save at once
  for (let i = 0; i < 4; i++) {
    const { list, sha } = await read(), next = change(list);
    if (!next) return list;
    if (!sha) await branch();
    const r = await gh('/contents/' + FILE, { method: 'PUT', body: JSON.stringify({ message: msg, branch: BRANCH, content: Buffer.from(JSON.stringify(next, null, 1)).toString('base64'), ...(sha ? { sha } : {}) }) });
    if (r.ok) return next;
    if (r.status != 409 && r.status != 422) throw new Error('Could not save your time');
    await new Promise(r => setTimeout(r, 150 + Math.random() * 300));
  }
  throw new Error('Busy right now, try again');
}
const order = (a, b) => a.ms - b.ms || b.got - a.got || a.at - b.at;
const BAD = /n[i1]gg|f[a@]g|cunt|wh[o0]re|sl[u*]t|r[e3]tard|k[i1]ke|sp[i1]c|ch[i1]nk|fuck|shit|b[i1]tch|d[i1]ck|c[o0]ck|pussy|porn|nazi|hitler|rape/i;
// one row per name: the best run stays on the board, and the latest run rides along with it
const key = n => String(n).toLowerCase();
const merge = l => { const m = new Map(); for (const s of l) { const k = key(s.name), was = m.get(k), last = { lastMs: s.lastMs ?? s.ms, lastAt: s.lastAt ?? s.at, lastRun: s.lastRun ?? s.run };
    if (!was) { m.set(k, { ...s, ...last }); continue } const best = order(s, was) < 0 ? { ...s } : { ...was }, newer = last.lastAt > was.lastAt ? last : { lastMs: was.lastMs, lastAt: was.lastAt, lastRun: was.lastRun }; m.set(k, { ...best, ...newer }) }
  return [...m.values()].sort(order) };
const top = l => merge(l).slice(0, SHOW).map(({ name, ms, got, total, at, lastMs, lastAt }) => ({ name, ms, got, total, at, lastMs, lastAt }));

module.exports = async (req, res) => {
  const send = (s, o, cache) => { res.setHeader('Cache-Control', cache || 'no-store'); res.status(s).json(o) };
  if (!process.env.GITHUB_TOKEN || !process.env.CMS_PASSWORD) return send(503, { error: 'Leaderboard is not set up' });
  const guard = require('./_guard'); if (req.method != 'GET' && !guard.fast('scores:' + guard.ipOf(req), 20, 6e5)) return send(429, { error: 'Slow down a little, then try again' });
  try {
    if (req.method == 'GET') {
      if (req.query && req.query.start) { const t = Date.now(); return send(200, { ticket: t + '.' + sign(t) }) }
      const { list } = await read(); return send(200, { top: top(list) }, 'public, s-maxage=10, stale-while-revalidate=60');
    }
    const b = typeof req.body == 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (req.method == 'DELETE') {
      if (!require('./_auth').allowed(req.headers['x-cms-key'])) { await guard.strike('admin:' + guard.ipOf(req), 9e5); return send(401, { error: 'Wrong password' }) }
      const at = Number(b.at); const l = await write(list => { const hit = list.find(s => s.at == at || s.lastAt == at); return hit && list.filter(s => key(s.name) != key(hit.name)) }, 'Remove a time');
      return send(200, { top: top(l) });
    }
    if (req.method != 'POST') return send(405, { error: 'Not allowed' });
    const [t, sig] = String(b.ticket || '').split('.'), started = Number(t), ms = Math.round(Number(b.ms)), now = Date.now();
    if (!started || !sig || !same(sig, sign(started))) return send(400, { error: 'Play a full run to post a time' });
    if (!(ms >= 5000 && ms < 36e5) || ms > now - started + 2000 || now - started > 6 * 36e5) return send(400, { error: 'That time could not be checked' });
    const name = String(b.name || '').normalize('NFKC').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (name.length < 2) return send(400, { error: 'Add a name, at least 2 letters' });
    if (BAD.test(name.replace(/[\s._'-]/g, ''))) return send(400, { error: 'Pick a different name' });
    const got = Math.max(0, Math.min(999, Number(b.got) | 0)), total = Math.max(0, Math.min(999, Number(b.total) | 0));
    const run = { name, ms, got, total, at: now, run: started, lastMs: ms, lastAt: now, lastRun: started }; let prev = null;
    const l = await write(list => { list = merge(list); if (list.some(s => s.run == started || s.lastRun == started)) return null; const i = list.findIndex(s => key(s.name) == key(name));
      if (i < 0) return [...list, run].sort(order).slice(0, KEEP); const was = list[i]; prev = was.ms;
      list[i] = order(run, was) < 0 ? run : { ...was, name, lastMs: ms, lastAt: now, lastRun: started }; return list.sort(order).slice(0, KEEP) }, 'New time: ' + name);
    const all = merge(l), mine = all.find(s => key(s.name) == key(name)), rank = all.indexOf(mine) + 1;
    return send(200, { top: top(l), rank, at: mine?.at, best: mine?.ms, ms, prev, improved: prev == null || ms < prev });
  } catch (e) { await guard.report({ where: 'leaderboard', msg: e.message, stack: e.stack }).catch(() => {}); return send(500, { error: e.message }) }
};
