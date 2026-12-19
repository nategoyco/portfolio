// Who may change things: the /admin password, or a "stay signed in" pass made from it.
// A pass lasts 90 days on one device. Changing CMS_PASSWORD in Vercel signs every device out.
const crypto = require('crypto');
const DAYS = 90;
const same = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y) };
const sig = exp => crypto.createHmac('sha256', 'admin:' + process.env.CMS_PASSWORD).update(String(exp)).digest('base64url');
const pass = () => { const exp = Date.now() + DAYS * 864e5; return 'p.' + exp + '.' + sig(exp) };
function allowed(key) {
  key = String(key || ''); if (!process.env.CMS_PASSWORD) return false;
  if (key.startsWith('p.')) { const [, exp, s] = key.split('.'); return Number(exp) > Date.now() && !!s && same(s, sig(exp)) }
  return same(key, process.env.CMS_PASSWORD);
}
module.exports = { allowed, pass, same };
