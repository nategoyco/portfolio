// Shared safety for the server: limits on repeated tries, error tracking with an email alert, and the daily backup.
const crypto = require('crypto');
const { get, put, list, del } = require('@vercel/blob');
const PREVIEW = process.env.VERCEL_ENV === 'preview' || process.env.PORTAL_SANDBOX === '1';
const LIVE = 'portal/', DOC = PREVIEW ? 'portal-preview/' : LIVE, ERRORS = DOC + 'errors.json', BACKUPS = LIVE + 'backups/daily/', KEEP = 30, DAY = 864e5;
const NATE = () => process.env.NATE_EMAIL || '';
const key = s => crypto.createHash('sha256').update('g:' + s).digest('hex').slice(0, 24);
const ipOf = req => String(req?.headers?.['x-real-ip'] || req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'; // Vercel sets these itself, so a visitor can't fake them

const readJson = async (path, fallback) => {
  const r = await get(path, { access: 'private', useCache: false }).catch(e => { if (/not.?found/i.test(e.message)) return null; throw e });
  return !r || r.statusCode !== 200 ? { data: fallback, etag: null } : { data: JSON.parse(await new Response(r.stream).text()), etag: String(r.blob.etag || '').replace(/^W\//, '') };
};
const writeJson = (path, data, o = {}) => put(path, JSON.stringify(data), { access: 'private', contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60, ...o });

// ---- limits. fast() is per running copy of the server and costs nothing. The other three are remembered in storage, for sign ins and emails
const seen = new Map();
function fast(name, max, ms) {
  const now = Date.now(); if (seen.size > 5000) for (const [k, v] of seen) if (v.x < now) seen.delete(k);
  const v = seen.get(name); if (!v || v.x < now) { seen.set(name, { n: 1, x: now + ms }); return true } return ++v.n <= max;
}
const slot = name => `${DOC}limits/${key(name)}.json`;
// if storage has a hiccup, people can still sign in; the fast limit above still holds
async function blocked(name, max) { try { const { data } = await readJson(slot(name), null); return !!data && data.x > Date.now() && data.n >= max } catch { return false } }
async function strike(name, ms) {
  for (let i = 0; i < 4; i++) try { const { data, etag } = await readJson(slot(name), null), now = Date.now(), d = data && data.x > now ? { n: data.n + 1, x: data.x } : { n: 1, x: now + ms }; await writeJson(slot(name), d, etag ? { ifMatch: etag } : {}); return d.n }
  catch (e) { if (!/precondition|etag|412|already exists/i.test(e.message + e.name)) return 0; await new Promise(r => setTimeout(r, 40 + Math.random() * 120)) }
  return 0;
}
const forgive = name => del(slot(name)).catch(() => {});

// ---- errors: grouped, kept for 30 days, and Nate gets one email a day at most for each one
const tidy = s => String(s ?? '').replace(/([?&](?:invite|confirm|token|_vercel_share)=)[^&\s"')]+/gi, '$1hidden').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, 'someone@email').replace(/\u0000/g, '');
async function email(to, subject, text) {
  if (!process.env.RESEND_API_KEY || !to) return false;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.PORTAL_FROM || 'Nate Goyco <portal@nategoyco.com>', to: [to], subject, text }) }).catch(() => null);
  return !!r?.ok;
}
async function report({ where, msg, stack }) {
  const e = { where: tidy(where).slice(0, 80), msg: tidy(msg).slice(0, 300), stack: tidy(stack).slice(0, 1200) }, k = key(e.where + e.msg), now = Date.now();
  console.error(JSON.stringify({ level: 'error', at: new Date(now).toISOString(), ...e }));
  if (!fast('err:' + k, 5, 6e5)) return; let tell = false;
  try {
    for (let i = 0; i < 4; i++) try {
      const { data, etag } = await readJson(ERRORS, { list: [], mailed: [] }); data.list = (data.list || []).filter(x => now - x.last < 30 * DAY); data.mailed = (data.mailed || []).filter(t => now - t < DAY);
      let x = data.list.find(x => x.k === k); if (!x) data.list.unshift(x = { k, ...e, n: 0, first: now }); x.n++; x.last = now; x.stack = e.stack;
      tell = !PREVIEW && !(x.told > now - DAY) && data.mailed.length < 5; if (tell) { x.told = now; data.mailed.push(now) }
      data.list = data.list.sort((a, b) => b.last - a.last).slice(0, 50); await writeJson(ERRORS, data, etag ? { ifMatch: etag } : {}); break;
    } catch (er) { tell = false; if (!/precondition|etag|412|already exists/i.test(er.message + er.name)) throw er }
  } catch (er) { tell = !PREVIEW && fast('storage-down', 1, 6 * 36e5); e.msg += ` (storage also failed: ${tidy(er.message).slice(0, 120)})` } // storage itself is down: still say so
  if (tell) await email(NATE(), `Something broke on nategoyco.com: ${e.msg.slice(0, 80)}`, `${e.msg}\n\nWhere: ${e.where}\n\n${e.stack}\n\nYou'll get one email a day at most about this one. Everything is listed in the portal under Settings, Site health.`);
}
const errors = async () => (await readJson(ERRORS, { list: [] })).data.list || [];
const clearErrors = () => writeJson(ERRORS, { list: [], mailed: [] });

// ---- backups: every client, project, message and setting, once a day, kept 30 days. Artwork stays where it is
const feed = k => `n/${crypto.createHash('sha256').update('n:' + k).digest('hex').slice(0, 24)}.json`;
async function gather(root = LIVE) {
  const one = async p => (await readJson(root + p, null)).data, c = await one('clients.json'); if (!c) return null;
  const names = ['clients.json', 'settings.json', 'tones.json', 'deals.json', ...c.clients.map(k => `c/${k.id}/board.json`), ...['nate', ...c.clients.flatMap(k => (k.users || []).map(u => u.email))].map(feed)], docs = {};
  await Promise.all(names.map(async n => { const d = n === 'clients.json' ? c : await one(n); if (d) docs[n] = d })); return { at: new Date().toISOString(), docs };
}
const backups = async () => (await list({ prefix: BACKUPS, limit: 1000 })).blobs.map(b => (b.pathname || b.url).split('/').pop().replace('.json', '')).filter(n => /^\d{4}-\d\d-\d\d$/.test(n)).sort().reverse();
async function daily() {
  if (PREVIEW) return { ok: true, skipped: 'preview' };
  const day = new Date().toISOString().slice(0, 10), have = await backups(); let made = false;
  if (!have.includes(day)) { const b = await gather(); if (b) { await writeJson(`${BACKUPS}${day}.json`, b, { allowOverwrite: false }).then(() => made = true, e => { if (!/already exists/i.test(e.message)) throw e }) } }
  const old = have.filter(n => Date.now() - Date.parse(n) > KEEP * DAY); if (old.length) await del(old.map(n => `${BACKUPS}${n}.json`));
  const stale = (await list({ prefix: DOC + 'limits/', limit: 1000 })).blobs.filter(b => b.uploadedAt && Date.now() - new Date(b.uploadedAt) > 2 * DAY).map(b => b.pathname || b.url); if (stale.length) await del(stale);
  const gone = (await list({ prefix: LIVE + 'links/', limit: 1000 })).blobs.filter(b => b.uploadedAt && Date.now() - new Date(b.uploadedAt) > 15 * DAY).map(b => b.pathname || b.url); if (gone.length) await del(gone); // short invite links stop working after 14 days
  const undo = (await list({ prefix: LIVE + 'backups/', limit: 1000 })).blobs.filter(b => /before-/.test(b.pathname || b.url) && b.uploadedAt && Date.now() - new Date(b.uploadedAt) > KEEP * DAY).map(b => b.pathname || b.url); if (undo.length) await del(undo);
  return { ok: true, made, day };
}
// put a day back. What's there now is saved first, so this can be undone. On a preview it only changes the preview's copy
async function restore(day) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('Pick a backup'); const { data } = await readJson(`${BACKUPS}${day}.json`, null); if (!data?.docs?.['clients.json']) throw new Error('That backup is missing');
  const now = await gather(DOC); if (now) await writeJson(`${DOC}backups/before-restore-${Date.now()}.json`, now);
  const order = Object.keys(data.docs).sort((a, b) => (a === 'clients.json') - (b === 'clients.json')); // the client list goes last, so nobody shows up before their projects do
  for (const n of order) await writeJson(DOC + n, data.docs[n]);
  return { ok: true, docs: order.length };
}
module.exports = { PREVIEW, NATE, ipOf, fast, blocked, strike, forgive, tidy, report, errors, clearErrors, gather, backups, daily, restore, readJson, email };
