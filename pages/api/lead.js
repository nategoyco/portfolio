// Tally sends each filled in project form here, so it shows up in /onboard by itself.
import onboard from '../../lib/api/onboard';
import guard from '../../lib/api/_guard';

export const config = { api: { bodyParser: false } }; // the signature is made from the exact bytes Tally sent
export default async function handler(req, res) {
  if (req.method !== 'POST' || !guard.fast('lead:' + guard.ipOf(req), 60, 6e5)) return res.status(405).end();
  try { const a = []; let n = 0; for await (const c of req) { n += c.length; if (n > 3e5) return res.status(413).end(); a.push(c) } res.status(await onboard.lead(Buffer.concat(a).toString('utf8'), req.headers['tally-signature'])).end() }
  catch (e) { await guard.report({ where: 'project form', msg: e.message, stack: e.stack }).catch(() => {}); res.status(500).end() }
}
