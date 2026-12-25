// For uptime checks: is the site up, and can it read its storage?
import guard from '../../lib/api/_guard';

let last = { at: 0, ok: false };
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (Date.now() - last.at > 30000) { let ok = true; try { await guard.readJson('portal/settings.json', {}) } catch { ok = false } last = { at: Date.now(), ok } }
  res.status(last.ok ? 200 : 503).json({ ok: last.ok, version: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) });
}
