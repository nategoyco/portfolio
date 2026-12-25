// Errors that happen in someone's browser. Only a short, cleaned up message is kept, with nothing about who it was.
import guard from '../../lib/api/_guard';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const from = String(req.headers.origin || '').replace(/^https?:\/\//, ''), host = req.headers['x-forwarded-host'] || req.headers.host;
  if (from !== host || !guard.fast('oops:' + guard.ipOf(req), 10, 36e5) || !guard.fast('oops', 60, 36e5)) return res.status(204).end();
  let b = req.body; try { if (typeof b === 'string') b = JSON.parse(b) } catch { b = null }
  if (b?.msg) await guard.report({ where: 'browser ' + String(b.path || '').split(/[?#]/)[0].replace(/^\/client\/[\w-]+/, '/client/…'), msg: b.msg, stack: b.stack }).catch(() => {});
  res.status(204).end();
}
