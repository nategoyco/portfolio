// Vercel calls this once a day (vercel.json). It makes the day's backup and clears out old ones.
// Calling it again the same day does nothing, and it never returns any data. Set CRON_SECRET in Vercel to lock it to Vercel only.
import guard from '../../lib/api/_guard';
import onboard from '../../lib/api/onboard';

export const config = { maxDuration: 120 };
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.CRON_SECRET && req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) return res.status(401).end();
  if (!guard.fast('daily', 4, 36e5)) return res.status(429).end();
  try { const r = await guard.daily(); await onboard.daily(req); res.status(200).json({ ok: r.ok }) } catch (e) { await guard.report({ where: 'daily backup', msg: e.message, stack: e.stack }).catch(() => {}); res.status(500).json({ ok: false }) }
}
