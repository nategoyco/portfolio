// nategoyco.com/i/abc123 opens the invite it stands for
import portal from '../../lib/api/portal';
import guard from '../../lib/api/_guard';

export default async function handler(req, res) {
  let to; try { to = await portal.openShort(String(req.query.code || ''), guard.ipOf(req)) } catch (e) { await guard.report({ where: 'short link', msg: e.message, stack: e.stack }).catch(() => {}); return res.status(503).send('That didn’t open. Wait a few seconds and try again.') }
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Location', to); res.status(302).end();
}
