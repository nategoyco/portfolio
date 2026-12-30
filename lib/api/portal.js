// The client portal's server. Everything lives in the private Blob store "client-portal":
//   portal/clients.json            every client, their colour and logo, and who can sign in
//   portal/c/<client>/board.json   that client's requests, files and comments
//   portal/c/<client>/...          uploaded files (only that client and Nate can open them)
// Nate signs in with PORTAL_ADMIN_PASSWORD, or the /admin password when that isn't set.
// Sessions and invite links are signed with PORTAL_SECRET, or a key made from the storage token when that isn't set.
const crypto = require('crypto');
const { get, put, list, del } = require('@vercel/blob');
const { handleUpload } = require('@vercel/blob/client');
const webpush = require('web-push');
const dbx = require('./dropbox');
const fin = require('./finals');
const guard = require('./_guard');

// On a preview link every change goes to a separate copy (portal-preview/) that starts out from the live data.
// The live data is only ever read there, and clients never get an email or a notification from it.
const TRY = process.env.VERCEL_ENV === 'preview' || process.env.PORTAL_SANDBOX === '1';
const ROOT = 'portal/', DOC = TRY ? 'portal-preview/' : ROOT, CLIENTS = DOC + 'clients.json', SETTINGS = DOC + 'settings.json', DROPBOX = ROOT + 'dropbox.json', board = c => `${DOC}c/${c}/board.json`;
const DAY = 864e5, SESSION = 60 * DAY, INVITE = 14 * DAY, MAX_FILE = 500 * 1024 * 1024;
const STATUS = ['req', 'doing', 'review', 'done'], TYPES = ['social', 'slides', 'print', 'video', 'brand', 'web', 'merch', 'other'], PRI = ['low', 'normal', 'high'];
const items = (list) => (Array.isArray(list) ? list : []).slice(0, 40).map(i => ({ id: clean(i.id, 12) || id(6), text: clean(i.text, 200), done: !!i.done })).filter(i => i.text);
const secret = () => process.env.PORTAL_SECRET || crypto.createHash('sha256').update('portal:' + (process.env.BLOB_READ_WRITE_TOKEN || process.env.CMS_PASSWORD || '')).digest('base64url');
const adminPw = () => process.env.PORTAL_ADMIN_PASSWORD || process.env.CMS_PASSWORD || '';

// ---- small helpers
const hash = (a) => crypto.createHash('sha256').update(String(a)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
const sign = data => { const b = Buffer.from(JSON.stringify(data)).toString('base64url'); return b + '.' + crypto.createHmac('sha256', secret()).update(b).digest('base64url') };
const unsign = tok => { const [b, s] = String(tok || '').split('.'); if (!b || !s) return null; const want = crypto.createHmac('sha256', secret()).update(b).digest('base64url'); if (!same(s, want)) return null; try { const d = JSON.parse(Buffer.from(b, 'base64url').toString()); return d.x > Date.now() ? d : null } catch { return null } };
const scrypt = (pw, salt) => new Promise((y, n) => crypto.scrypt(String(pw), salt, 32, (e, k) => e ? n(e) : y(k.toString('base64url'))));
const id = (n = 10) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').slice(0, n);
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 40) || id(6).toLowerCase();
const clean = (s, n) => String(s ?? '').replace(/\u0000/g, '').trim().slice(0, n);
const email = s => clean(s, 200).toLowerCase();
const cookie = (req, k) => (req.headers.cookie || '').split(/;\s*/).map(x => x.split('=')).find(([a]) => a === k)?.[1];
const setSession = (res, data) => res.setHeader('Set-Cookie', `np=${data ? sign({ ...data, x: Date.now() + SESSION }) : ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${data ? SESSION / 1000 : 0}`);
const wait = ms => new Promise(r => setTimeout(r, ms));
class Oops extends Error { constructor(code, msg) { super(msg); this.code = code } }

// ---- storage. Reads are fresh (private store); writes use the ETag so two people saving at once never lose each other's change
async function read(path, fallback) {
  const grab = p => get(p, { access: 'private', useCache: false }).catch(e => { if (/not.?found/i.test(e.message)) return null; throw e });
  let r = await grab(path);
  if (TRY && (!r || r.statusCode !== 200) && path.startsWith(DOC)) { r = await grab(ROOT + path.slice(DOC.length)); if (r && r.statusCode === 200) return { data: JSON.parse(await new Response(r.stream).text()), etag: null } } // first look at the live data; saving makes the copy
  if (!r || r.statusCode !== 200) return { data: fallback, etag: null };
  return { data: JSON.parse(await new Response(r.stream).text()), etag: String(r.blob.etag || '').replace(/^W\//, '') }; // fresh reads come back with a weak tag; writes want the plain one
}
async function change(path, fallback, fn) {
  for (let i = 0; i < 5; i++) {
    const { data, etag } = await read(path, structuredClone(fallback));
    const out = await fn(data); if (out === false) return data;
    try { await put(path, JSON.stringify(data), { access: 'private', contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : {}) }); return data }
    catch (e) { console.error('portal write retry', path, etag, e.name, e.message); if (!/precondition|etag|412|already exists/i.test(e.message + e.name)) throw e; await wait(80 + Math.random() * 200) }
  }
  throw new Oops(409, 'Someone else just saved. Try again.');
}
// every project gets a color no other project has. Kept in its own file so the projects themselves aren't touched
const TONES = DOC + 'tones.json';
async function tint(cards) {
  try {
    let { data: t } = await read(TONES, {}); if (cards.some(k => !(k.id in t))) t = await change(TONES, {}, d => { const used = new Set(Object.values(d)); let n = 0; [...cards].sort((a, b) => a.created - b.created).forEach(k => { if (k.id in d) return; while (used.has(n)) n++; d[k.id] = n; used.add(n) }) });
    return cards.map(k => ({ ...k, tone: t[k.id] }));
  } catch (e) { console.error('portal colors', e.message); return cards }
}
const clientsOf = () => read(CLIENTS, { clients: [] }).then(r => r.data);

// what each kind of person may see of a client
const brand = c => c && ({ id: c.id, slug: c.slug, name: c.name, color: c.color, logo: c.logo || null, ...(typeof c.named === 'boolean' ? { named: c.named } : {}) });
const people = c => (c.users || []).map(u => ({ email: u.email, name: u.name, ready: !!u.hash, onboarded: !!u.onboarded, invited: u.invited || null }));
const live = c => (c.invites || []).filter(i => i.x > Date.now());
const pending = c => live(c).map(i => ({ id: i.id, name: i.name || '', invited: i.invited }));
const fileOk = (p, s) => typeof p === 'string' && p.startsWith(ROOT + 'c/') && !p.includes('..') && (s.r === 'a' || p.startsWith(`${ROOT}c/${s.c}/`));
const files = (list, s) => (Array.isArray(list) ? list : []).slice(0, 100).filter(f => f && fileOk(f.p, s)).map(f => ({ p: f.p, name: clean(f.name, 160) || 'file', type: clean(f.type, 100), size: +f.size || 0, ...(f.pv && fileOk(f.pv, s) ? { pv: f.pv } : {}) }));

async function who(req) {
  const s = unsign(cookie(req, 'np')); if (!s) return null;
  if (s.r === 'a') return s;
  const { clients } = await clientsOf(), c = clients.find(c => c.id === s.c), u = c?.users?.find(u => u.email === s.e);
  return u && u.hash && u.hash.slice(0, 10) === s.h ? { ...s, name: u.name, client: c, onboarded: !!u.onboarded, look: !!u.look, unverified: !!u.unverified } : null; // a new password signs old sessions out
}
const need = (s, admin) => { if (!s) throw new Oops(401, 'Please sign in again.'); if (admin && s.r !== 'a') throw new Oops(403, 'Only Nate can do that.') };
const whichClient = (s, c) => s.r === 'a' ? clean(c, 40) : s.c;

// ---- notifications, like Asana: everyone on a client hears about new requests, messages, new versions,
// approvals and status changes; @mentions and reactions go to the person; Nate hears when someone joins.
// Each person has a feed at portal/n/<hash>.json with their notifications, push subscriptions and settings.
const NATE_EMAIL = () => guard.NATE();
const feedPath = key => `${DOC}n/${crypto.createHash('sha256').update('n:' + key).digest('hex').slice(0, 24)}.json`;
const meKey = s => s.r === 'a' ? 'nate' : s.e;
const team = c => [{ key: 'nate', name: 'Nate', email: NATE_EMAIL() }, ...(c.users || []).filter(u => u.hash).map(u => ({ key: u.email, name: u.name || u.email, email: u.unverified ? null : u.email }))];
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// who a message @mentions: their full name, or their first name when only one person on the client has it
function mentions(text, list) {
  const t = ' ' + String(text || '').toLowerCase();
  return list.filter(p => { const n = (p.name || '').toLowerCase().trim(); if (!n) return false; const f = n.split(/\s+/)[0];
    return new RegExp('[\\s(]@' + esc(n) + '(?![\\w])').test(t) || (list.filter(q => (q.name || '').toLowerCase().split(/\s+/)[0] === f).length === 1 && new RegExp('[\\s(]@' + esc(f) + '(?![\\w])').test(t)) });
}
// push keys made from the portal secret, so there is nothing extra to set up
let VAPID; const vapid = () => { if (VAPID) return VAPID; const priv = crypto.createHmac('sha256', secret()).update('vapid').digest(); const e = crypto.createECDH('prime256v1'); e.setPrivateKey(priv); return VAPID = { pub: e.getPublicKey().toString('base64url'), priv: priv.toString('base64url') } };
const origin = req => 'https://' + (req?.headers?.['x-forwarded-host'] || req?.headers?.host || 'nategoyco.com');
async function push(feed, key, item, req) {
  const subs = feed.subs || []; if (!subs.length || feed.prefs?.push === false) return;
  const v = vapid(), payload = JSON.stringify({ title: item.head, body: item.text || item.cname, url: item.url, tag: item.card || item.id, icon: '/img/icon.png' }), dead = [];
  await Promise.all(subs.map(sub => webpush.sendNotification(sub, payload, { TTL: 86400, urgency: item.type === 'mention' ? 'high' : 'normal', vapidDetails: { subject: NATE_EMAIL() ? 'mailto:' + NATE_EMAIL() : 'https://nategoyco.com', publicKey: v.pub, privateKey: v.priv } })
    .catch(e => { if (e.statusCode === 404 || e.statusCode === 410) dead.push(sub.endpoint); else console.error('push', e.statusCode, e.body || e.message) })));
  if (dead.length) await change(feedPath(key), {}, d => { d.subs = (d.subs || []).filter(x => !dead.includes(x.endpoint)) }).catch(() => {});
}
const htmlEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function mail(feed, p, item) {
  if (!process.env.RESEND_API_KEY || !p.email || feed.prefs?.email === false) return;
  const html = `<div style="font:16px/1.5 -apple-system,Segoe UI,Inter,sans-serif;color:#0d0d0c;max-width:520px;margin:0 auto;padding:24px">
    <p style="margin:0 0 6px;color:#ff4a14;font-size:12px;letter-spacing:.08em;text-transform:uppercase">${htmlEsc(item.cname)} portal</p>
    <p style="margin:0 0 14px;font-size:20px;font-weight:600">${htmlEsc(item.head)}</p>
    ${item.text ? `<p style="margin:0 0 20px;padding:14px 16px;background:#f6f5f2;border-radius:14px;white-space:pre-wrap">${htmlEsc(item.text)}</p>` : ''}
    <a href="${htmlEsc(item.link)}" style="display:inline-block;background:#0d0d0c;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">Open in the portal</a>
    <p style="margin:24px 0 0;color:#6b6b66;font-size:13px">You can turn these emails off in the portal under Settings.</p></div>`;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.PORTAL_FROM || 'Nate Goyco <portal@nategoyco.com>', to: [p.email], ...(p.key === 'nate' || !NATE_EMAIL() ? {} : { reply_to: NATE_EMAIL() }), subject: item.head, html, text: `${item.head}\n\n${item.text ? item.text + '\n\n' : ''}${item.link}` }) });
  if (!r.ok) { const t = await r.text().catch(() => ''); console.error('email', r.status, t); return { ok: false, status: r.status, error: t } }
  return { ok: true };
}
// a short link that stands in for a long invite: nategoyco.com/i/ plus 12 random characters, far too many to guess. If saving it fails, the long one still works
const shortPath = c => `${DOC}links/${c}.json`;
async function shorten(req, slug, tok, x) {
  try { const code = id(18).slice(0, 12); if (code.length < 12) throw new Error('short code'); await put(shortPath(code), JSON.stringify({ slug, tok, x }), { access: 'private', contentType: 'application/json', allowOverwrite: false, addRandomSuffix: false, cacheControlMaxAge: 60 }); return `${home(req)}/i/${code}` }
  catch (e) { console.error('short link', e.message); return `${home(req)}/client/${slug}?invite=${tok}` }
}
// an invite as an email: the picture, Nate's words with a button where the link was. Everything typed is escaped
const lines = t => htmlEsc(t.trim()).replace(/\r?\n/g, '<br>');
function inviteHtml(c, before, after, link, button, pic) {
  const P = t => t.trim() ? `<p style="margin:0 0 24px;font-size:17px;line-height:1.55">${lines(t)}</p>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#fff"><div style="font-family:Helvetica Neue,Helvetica,Arial,sans-serif;color:#0d0d0c;max-width:560px;margin:0 auto;padding:24px">
    <a href="${htmlEsc(link)}" style="color:#0d0d0c;text-decoration:none"><img src="${htmlEsc(pic)}" width="560" alt="${htmlEsc(c.name)} portal" style="display:block;width:100%;height:auto;border:0;border-radius:20px;margin:0 0 28px"></a>
    ${P(before)}<p style="margin:0 0 28px"><a href="${htmlEsc(link)}" style="display:inline-block;background:#0d0d0c;color:#fff;text-decoration:none;padding:16px 26px;border-radius:14px;font-size:17px;font-weight:700">${htmlEsc(button)}</a></p>${P(after)}
    <p style="margin:0;font-size:17px;line-height:1.55">${NATE_EMAIL() ? 'Questions? Just reply to this email.<br>' : ''}Nate Goyco</p></div></body></html>`;
}
// a plain letter from the portal, for passwords and confirming an email
const home = req => process.env.VERCEL_ENV === 'production' ? 'https://nategoyco.com' : origin(req);
async function letter(to, head, text, button, link) {
  if (!process.env.RESEND_API_KEY) return false;
  const html = `<div style="font:16px/1.5 -apple-system,Segoe UI,Inter,sans-serif;color:#0d0d0c;max-width:520px;margin:0 auto;padding:24px"><p style="margin:0 0 14px;font-size:20px;font-weight:600">${htmlEsc(head)}</p><p style="margin:0 0 20px">${htmlEsc(text)}</p><a href="${htmlEsc(link)}" style="display:inline-block;background:#0d0d0c;color:#fff;text-decoration:none;padding:12px 20px;border-radius:14px;font-weight:600">${htmlEsc(button)}</a></div>`;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.PORTAL_FROM || 'Nate Goyco <portal@nategoyco.com>', to: [to], ...(NATE_EMAIL() ? { reply_to: NATE_EMAIL() } : {}), subject: head, html, text: `${text}\n\n${link}` }) });
  if (!r.ok) throw new Error('letter ' + r.status); return true;
}
const askConfirm = (c, e, name, req) => letter(e, 'Confirm your email', `Hey ${name.split(' ')[0]}, tap below to confirm this is your email. After that, updates about your ${c.name} projects will come here.`, 'Confirm my email', `${home(req)}/client/${c.slug}?confirm=${sign({ t: 'vfy', c: c.id, e, x: Date.now() + 7 * DAY })}`);
// send one event to a list of people. make(p) returns { type, head, text, card } for that person
async function notify(c, people, make, req) {
  const at = Date.now();
  await Promise.all(people.map(async p => {
    const n = make(p); if (!n) return;
    const url = `/client/${c.slug}${n.card ? '?open=' + n.card : n.type === 'join' ? '?people=1' : ''}`;
    const item = { id: id(10), at, read: false, cid: c.id, cname: c.name, slug: c.slug, url, ...n, text: clean(n.text, 280) }; let feed;
    try { feed = await change(feedPath(p.key), {}, d => { d.items = [item, ...(d.items || [])].slice(0, 300) }) } catch (e) { console.error('notify', e.message); return }
    item.link = origin(req) + url; if (TRY && p.key !== 'nate') return;
    await Promise.all([push(feed, p.key, item, req), mail(feed, p, item)]).catch(e => console.error('deliver', e.message));
  }));
}
const others = (c, s) => team(c).filter(p => p.key !== meKey(s));
const clientById = async cid => (await clientsOf()).clients.find(c => c.id === cid);

// ---- the actions
const A = {
  // anyone
  async brand({ slug }) { const { clients } = await clientsOf(); return { client: brand(clients.find(c => c.slug === clean(slug, 40))), sandbox: TRY } },
  async login({ email: e, password }, s, req, res) {
    e = email(e); password = String(password || '').slice(0, 200); const ip = 'login:' + guard.ipOf(req), slow = () => { throw new Oops(429, 'Too many tries. Wait 15 minutes, or reset your password.') };
    if (!guard.fast(ip, 20, 9e5) || await guard.blocked(ip, 10)) slow(); const ok = () => guard.forgive(ip);
    if (adminPw() && (!e || e === 'nate') && same(password, adminPw())) { setSession(res, { r: 'a', e: 'nate' }); await ok(); return { ok: true } }
    const { clients } = await clientsOf();
    for (const c of clients) { const u = (c.users || []).find(u => u.email === e && u.hash); if (u && same(await scrypt(password, u.salt), u.hash)) { setSession(res, { r: 'c', c: c.id, e, h: u.hash.slice(0, 10) }); await ok(); return { ok: true, slug: c.slug } } }
    if (adminPw() && same(password, adminPw())) { setSession(res, { r: 'a', e: 'nate' }); await ok(); return { ok: true } }
    await Promise.all([wait(600), guard.strike(ip, 9e5)]); throw new Oops(401, 'That email and password don’t match.');
  },
  // a reset link goes to the email on file. The answer is the same either way, so nobody can use this to find out who has a login
  async forgot({ email: e }, s, req) {
    e = email(e); if (!/.+@.+\..+/.test(e)) throw new Oops(400, 'Add your email.'); const ip = 'forgot:' + guard.ipOf(req), me1 = 'forgot:' + e;
    if (!guard.fast(ip, 10, 36e5) || await guard.blocked(ip, 6)) throw new Oops(429, 'Too many tries. Wait an hour and try again.');
    const again = await guard.blocked(me1, 3); await Promise.all([guard.strike(ip, 36e5), guard.strike(me1, 36e5)]); if (again) return { ok: true };
    const { clients } = await clientsOf(), c = clients.find(c => (c.users || []).some(u => u.email === e && u.hash)) || clients.find(c => (c.users || []).some(u => u.email === e)), u = c?.users.find(u => u.email === e);
    if (u && !TRY) await letter(e, 'Set a new password', `Hey ${(u.name || '').split(' ')[0] || 'there'}, here’s your link to set a new password for the ${c.name} portal. It works once and lasts an hour. If you didn’t ask for this, you can ignore it.`, 'Set a new password', `${home(req)}/client/${c.slug}?invite=${sign({ t: 'inv', c: c.id, e, h: (u.hash || '').slice(0, 10), x: Date.now() + 36e5 })}`);
    return { ok: true };
  },
  async confirm({ token }) {
    const t = unsign(token); if (!t || t.t !== 'vfy') throw new Oops(400, 'That link has expired. Send a new one from Settings.');
    await change(CLIENTS, { clients: [] }, d => { const u = d.clients.find(c => c.id === t.c)?.users?.find(u => u.email === t.e); if (!u?.unverified) return false; delete u.unverified }); return { ok: true };
  },
  async logout(b, s, req, res) { setSession(res, null); return { ok: true } },
  async invite({ token }) { const t = unsign(token);
    if (t && t.t === 'join') { const { clients } = await clientsOf(), c = clients.find(c => c.id === t.c), j = c && live(c).find(i => i.id === t.j); if (!j) throw new Oops(400, 'This invite link was already used or has expired. Ask Nate for a new one.'); return { client: brand(c), email: '', name: j.name || '', open: true } }
    if (!t || t.t !== 'inv') throw new Oops(400, 'This invite link has expired. Ask Nate for a new one.'); const { clients } = await clientsOf(), c = clients.find(c => c.id === t.c), u = c?.users?.find(u => u.email === t.e); if (!u || (u.hash || '').slice(0, 10) !== (t.h || '')) throw new Oops(400, 'This invite link was already used. Sign in, or ask Nate for a new one.'); return { client: brand(c), email: u.email, name: u.name, reset: !!u.hash } },
  async setPassword({ token, password, name, email: e }, s, req, res) {
    const t = unsign(token); if (!t || (t.t !== 'inv' && t.t !== 'join')) throw new Oops(400, 'This invite link has expired. Ask Nate for a new one.');
    password = String(password || ''); if (password.length < 8) throw new Oops(400, 'Use at least 8 characters.');
    name = clean(name, 60); const salt = id(16), h = await scrypt(password, salt); let slug, who = t.e, joined = null;
    if (t.t === 'join') {
      e = email(e); if (!/.+@.+\..+/.test(e)) throw new Oops(400, 'Add your email.'); who = e;
      await change(CLIENTS, { clients: [] }, d => {
        const c = d.clients.find(c => c.id === t.c), j = c && live(c).find(i => i.id === t.j);
        if (!j) throw new Oops(400, 'This invite link was already used or has expired. Ask Nate for a new one.');
        name = name || j.name; if (!name) throw new Oops(400, 'Add your name.');
        if (d.clients.some(k => (k.users || []).some(u => u.email === e && u.hash))) throw new Oops(400, 'That email already has a portal login. Sign in with it, or use a different email.');
        c.users = c.users || []; let u = c.users.find(u => u.email === e);
        if (!u) { u = { email: e }; c.users.push(u) }
        Object.assign(u, { name, salt, hash: h, invited: u.invited || j.invited }); if (!TRY && process.env.RESEND_API_KEY) u.unverified = true;
        c.invites = (c.invites || []).filter(i => i.id !== j.id); slug = c.slug; joined = c;
      });
    } else {
      await change(CLIENTS, { clients: [] }, d => { const c = d.clients.find(c => c.id === t.c), u = c?.users?.find(u => u.email === t.e); if (!u || (u.hash || '').slice(0, 10) !== (t.h || '')) throw new Oops(400, 'This invite link was already used.'); if (!u.name && !name) throw new Oops(400, 'Add your name.'); if (name && !u.name) u.name = name; if (!u.hash) joined = c; u.salt = salt; u.hash = h; slug = c.slug; name = u.name });
    }
    if (joined) await notify(joined, [team(joined)[0]], () => ({ type: 'join', head: `${name} joined the ${joined.name} portal`, text: who }), req);
    if (t.t === 'join' && joined) await askConfirm(joined, who, name, req).catch(e => console.error('confirm email', e.message));
    setSession(res, { r: 'c', c: t.c, e: who, h: h.slice(0, 10) }); return { ok: true, slug };
  },

  // signed in
  async me(b, s) {
    need(s);
    if (s.r === 'a') { const [{ clients }, st] = await Promise.all([clientsOf(), read(SETTINGS, {}).then(r => r.data)]); return { role: 'admin', name: 'Nate', settings: st, sandbox: TRY, dropbox: dbx.ready() && !!(await read(DROPBOX, {})).data.t, clients: clients.map(c => ({ ...brand(c), people: people(c), invites: pending(c) })) } }
    return { role: 'client', name: s.name, email: s.e, client: brand(s.client), onboarded: s.onboarded, look: s.look, unverified: s.unverified, sandbox: TRY };
  },
  // account settings
  async profile({ name }, s) { need(s); if (s.r !== 'c') return { ok: true }; name = clean(name, 60); if (!name) throw new Oops(400, 'Add your name.'); await change(CLIENTS, { clients: [] }, d => { const u = d.clients.find(c => c.id === s.c)?.users?.find(u => u.email === s.e); if (u) u.name = name }); return { name } },
  async changePassword({ current, next }, s, req, res) {
    need(s); if (s.r !== 'c') throw new Oops(400, 'Your sign in is your /admin password. Change it in Vercel.');
    next = String(next || ''); if (next.length < 8) throw new Oops(400, 'Use at least 8 characters.');
    const salt = id(16), h = await scrypt(next, salt);
    await change(CLIENTS, { clients: [] }, async d => { const u = d.clients.find(c => c.id === s.c)?.users?.find(u => u.email === s.e); if (!u || !same(await scrypt(String(current || ''), u.salt), u.hash)) throw new Oops(400, 'Your current password isn’t right.'); u.salt = salt; u.hash = h });
    setSession(res, { r: 'c', c: s.c, e: s.e, h: h.slice(0, 10) }); return { ok: true }; // other devices are signed out
  },
  async saveSettings({ settings: st = {} }, s) { need(s, true); let out; await change(SETTINGS, {}, d => { if ('inviteMsg' in st) d.inviteMsg = clean(st.inviteMsg, 1200); if ('resetMsg' in st) d.resetMsg = clean(st.resetMsg, 1200); out = d }); return { settings: out } },
  // Nate's Dropbox
  async dropbox(b, s) {
    need(s, true); if (!dbx.ready()) return { state: 'keys' };
    const { data } = await read(DROPBOX, {}), rt = data.t && dbx.unseal(data.t); if (!rt) return { state: 'off', url: dbx.authUrl() };
    try { return { state: 'on', ...await dbx.check(rt), at: data.at } } catch (e) { return { state: 'off', url: dbx.authUrl(), error: e.message } }
  },
  async dropboxConnect({ code }, s) {
    need(s, true); if (!dbx.ready()) throw new Oops(400, 'Add the Dropbox keys in Vercel first.'); if (!clean(code, 300)) throw new Oops(400, 'Paste the code from Dropbox.');
    try { const rt = await dbx.exchange(clean(code, 300)), info = await dbx.check(rt), at = Date.now(); await change(DROPBOX, {}, d => { d.t = dbx.seal(rt); d.at = at; d.email = info.email }); return { state: 'on', ...info, at } }
    catch (e) { if (e instanceof dbx.DbxError) throw new Oops(400, e.message); throw e }
  },
  async dropboxOff(b, s) { need(s, true); const { data } = await read(DROPBOX, {}), rt = data.t && dbx.unseal(data.t); if (rt) await dbx.revoke(rt); await change(DROPBOX, {}, d => { delete d.t; delete d.email; delete d.at }); return dbx.ready() ? { state: 'off', url: dbx.authUrl() } : { state: 'keys' } },
  async resendConfirm(b, s, req) { need(s); if (s.r !== 'c' || !s.unverified) return { ok: true }; const k = 'confirm:' + s.e; if (await guard.blocked(k, 3)) throw new Oops(429, 'We just sent a few. Check your inbox and spam.'); await guard.strike(k, 36e5); await askConfirm(s.client, s.e, s.name || 'there', req).catch(() => { throw new Oops(502, 'That didn’t send. Try again in a minute.') }); return { ok: true } },
  // everything the portal keeps about the person who's signed in
  async myData(b, s) {
    need(s); if (s.r !== 'c') throw new Oops(400, 'Use Download backup instead.'); const u = s.client?.users?.find(u => u.email === s.e) || {}, [bd, fd] = await Promise.all([read(board(s.c), { cards: [] }), read(feedPath(s.e), {})]);
    return { at: new Date().toISOString(), you: { name: u.name || '', email: s.e, invited: u.invited || null }, client: s.client?.name, settings: fd.data.prefs || {}, notifications: fd.data.items || [], devices: (fd.data.subs || []).length, messages: bd.data.cards.flatMap(c => (c.comments || []).filter(m => m.e === s.e || (!m.e && !m.sys && m.by === s.name)).map(m => ({ project: c.title, text: m.text, at: m.at }))), requests: bd.data.cards.filter(c => c.by === s.name).map(c => ({ title: c.title, details: c.body, at: c.created })) };
  },
  // removes the login, notifications and devices, and takes the person's name and email off what they wrote. The team's projects stay
  async deleteAccount({ password }, s, req, res) {
    need(s); if (s.r !== 'c') throw new Oops(400, 'Only client logins can be deleted here.'); const k = 'delete:' + s.e; if (await guard.blocked(k, 6)) throw new Oops(429, 'Too many tries. Wait 15 minutes.');
    const u = s.client?.users?.find(u => u.email === s.e); if (!u?.hash || !same(await scrypt(String(password || '').slice(0, 200), u.salt), u.hash)) { await guard.strike(k, 9e5); throw new Oops(400, 'That password isn’t right.') }
    const gone = 'Former member', twin = (s.client.users || []).some(x => x.email !== s.e && x.name === s.name) || s.name === 'Nate', mine = o => o.e ? o.e === s.e : !twin && o.by === s.name;
    await change(board(s.c), { cards: [] }, d => { if (!d.cards.length) return false; d.cards.forEach(c => { if (mine(c)) c.by = gone; (c.files || []).forEach(f => { if (mine(f)) f.by = gone }); (c.comments || []).forEach(m => { if (mine(m)) { m.by = gone; delete m.e } if (m.re && !twin) Object.keys(m.re).forEach(x => { m.re[x] = m.re[x].map(n => n === s.name ? gone : n) }) }) }) });
    await change(CLIENTS, { clients: [] }, d => { const c = d.clients.find(c => c.id === s.c); if (c) c.users = (c.users || []).filter(x => x.email !== s.e) });
    await del(feedPath(s.e)).catch(() => {}); setSession(res, null);
    await notify(s.client, [team(s.client)[0]], () => ({ type: 'join', head: `${s.name || s.e} deleted their ${s.client.name} login`, text: '' }), req).catch(() => {}); return { ok: true };
  },
  // Nate's view of how the site is doing
  async health(b, s) { need(s, true); const [e, k] = await Promise.all([guard.errors(), guard.backups()]); return { errors: e.map(({ where, msg, n, first, last }) => ({ where, msg, n, first, last })), backups: k, mail: !!process.env.RESEND_API_KEY } },
  async clearErrors(b, s) { need(s, true); await guard.clearErrors(); return { ok: true } },
  async restore({ day }, s) { need(s, true); try { return await guard.restore(String(day || '')) } catch (e) { throw new Oops(400, e.message) } },
  async backup(b, s) {
    need(s, true); const { clients } = await clientsOf();
    const boards = await Promise.all(clients.map(c => read(board(c.id), { cards: [] }).then(r => r.data)));
    return { at: new Date().toISOString(), clients: clients.map((c, i) => ({ ...brand(c), people: people(c), board: boards[i] })) };
  },
  async onboarded(b, s) { need(s); if (s.r !== 'c') return { ok: true }; await change(CLIENTS, { clients: [] }, d => { const u = d.clients.find(c => c.id === s.c)?.users?.find(u => u.email === s.e); if (!u || u.onboarded) return false; u.onboarded = Date.now() }); return { ok: true } },
  // they've seen what's new, so don't show it again
  async seenLook(b, s) { need(s); if (s.r !== 'c') return { ok: true }; await change(CLIENTS, { clients: [] }, d => { const u = d.clients.find(c => c.id === s.c)?.users?.find(u => u.email === s.e); if (!u || u.look) return false; u.look = Date.now() }); return { ok: true } },
  // every client's projects at once, for Nate
  async boards(b, s) {
    need(s, true); const { clients } = await clientsOf(), all = await Promise.all(clients.map(c => read(board(c.id), { cards: [] }).then(r => r.data)));
    return { clients: clients.map((c, i) => ({ ...brand(c), people: people(c), invites: pending(c), team: team(c).map(p => ({ name: p.name, me: p.key === 'nate' })), cards: all[i].cards || [], kit: all[i].kit || {} })) };
  },
  async board({ client }, s) {
    need(s); const cid = whichClient(s, client); const { clients } = await clientsOf(), c = clients.find(c => c.id === cid);
    if (!c) throw new Oops(404, 'No such client.');
    const { data } = await read(board(cid), { cards: [] });
    return { client: brand(c), people: s.r === 'a' ? people(c) : undefined, team: team(c).map(p => ({ name: p.name, me: p.key === meKey(s) })), cards: data.cards, kit: data.kit || {}, at: Date.now() };
  },
  async create(b0, s, req) { let { client, title, body, due, files: f } = b0;
    need(s); const cid = whichClient(s, client); title = clean(title, 140); if (!title) throw new Oops(400, 'Give it a title.');
    const now = Date.now(), card = { id: id(8), title, body: clean(body, 8000), due: clean(due, 10) || null, status: 'req', type: TYPES.includes(b0.type) ? b0.type : 'other', priority: PRI.includes(b0.priority) ? b0.priority : 'normal', items: items(b0.items), round: 0, ver: 0, created: now, updated: now, by: s.r === 'a' ? 'Nate' : s.name || s.e, files: files(f, s).map(x => ({ ...x, by: s.r === 'a' ? 'Nate' : s.name, at: now, work: s.r === 'a' })), comments: [] };
    await change(board(cid), { cards: [] }, d => { d.cards.unshift(card) });
    const c = await clientById(cid); if (c) { const at = mentions(card.body, team(c)).map(p => p.key);
      await notify(c, others(c, s), p => at.includes(p.key) ? { type: 'mention', head: `${card.by} mentioned you in a new request: ${title}`, text: card.body, card: card.id } : { type: 'request', head: `${card.by} requested ${title}`, text: card.body, card: card.id }, req) }
    return { card };
  },
  async update({ client, id: cardId, patch = {} }, s, req) {
    need(s); const cid = whichClient(s, client); let out, moved = null;
    await change(board(cid), { cards: [] }, d => {
      const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.');
      const admin = s.r === 'a', mine = c.status === 'req' && c.by !== 'Nate'; // clients can change their own requests until they start, never a project Nate set up
      if ('title' in patch && (admin || mine)) c.title = clean(patch.title, 140) || c.title;
      if ('body' in patch && (admin || mine)) c.body = clean(patch.body, 8000);
      if ('due' in patch && (admin || mine)) c.due = clean(patch.due, 10) || null;
      if ('type' in patch && (admin || mine) && TYPES.includes(patch.type)) c.type = patch.type;
      if ('priority' in patch && (admin || mine) && PRI.includes(patch.priority)) c.priority = patch.priority;
      if ('items' in patch) { const next = items(patch.items); if (admin || mine) c.items = next } // only Nate checks things off once it's started
      if ('status' in patch && STATUS.includes(patch.status) && patch.status !== c.status) {
        // clients can approve work that's ready for review, or send it back
        const ok = admin || (c.status === 'review' && (patch.status === 'done' || patch.status === 'doing'));
        if (!ok) throw new Oops(403, 'Only Nate can move this.');
        if (!admin && patch.status === 'done' && c.opt && c.opt === c.ver) throw new Oops(409, 'These are options now. Refresh and pick the one you like.');
        if (c.status === 'review' && patch.status === 'doing') c.round = (c.round || 0) + 1; // another round of changes
        c.comments.push({ id: id(8), sys: true, by: admin ? 'Nate' : s.name, text: { req: 'moved this back to Requests', doing: admin ? 'started working on this' : 'asked for changes', review: 'marked this ready for review', done: admin ? 'marked this complete' : 'approved this' }[patch.status], at: Date.now() });
        moved = patch.status; c.status = patch.status;
      }
      if ('order' in patch && admin) c.order = +patch.order || 0;
      if ('cover' in patch && admin) c.cover = c.files.some(f => f.p === patch.cover) ? patch.cover : null;
      // the picture shown in lists: a title card in one of these colors, a picture from this client's files, or nothing for the default
      if ('thumb' in patch && admin) { const t = clean(patch.thumb, 300); c.thumb = t === 't:title' || (fileOk(t, s) && t.startsWith(`${ROOT}c/${cid}/f/`)) ? t : null }
      if (Object.keys(patch).some(k => k !== 'thumb' && k !== 'tone')) c.updated = Date.now(); out = c;
    });
    if (s.r === 'a' && Number.isInteger(patch.tone) && patch.tone >= 0 && patch.tone < 1e4) await change(TONES, {}, d => { if (Object.entries(d).some(([k, n]) => n === patch.tone && k !== cardId)) throw new Oops(409, 'Another project already has that color.'); d[cardId] = patch.tone });
    if (moved) { const c = await clientById(cid), admin = s.r === 'a', by = admin ? 'Nate' : s.name || s.e, t = out.title;
      const head = { req: `${by} moved ${t} back to Requests`, doing: admin ? `${by} started working on ${t}` : `${by} asked for changes on ${t}`, review: `${t} is ready for your review`, done: admin ? `${by} marked ${t} complete` : `${by} approved ${t}` }[moved];
      if (c) await notify(c, others(c, s), () => ({ type: moved === 'done' && !admin ? 'approved' : moved === 'review' ? 'review' : 'status', head, card: out.id }), req) }
    return { card: out };
  },
  async comment({ client, id: cardId, text, files: f, work, pin, review, opt }, s, req) {
    need(s); const cid = whichClient(s, client); text = clean(text, 8000); const fl = files(f, s); if (!text && !fl.length) throw new Oops(400, 'Write something first.'); let out;
    const by = s.r === 'a' ? 'Nate' : s.name || s.e, now = Date.now(); let ver = 0;
    await change(board(cid), { cards: [] }, d => {
      const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.');
      const isWork = s.r === 'a' && work !== false; if (isWork && fl.length) c.ver = (c.ver || 0) + 1;
      const at0 = pin && text && c.files.some(x => x.p === pin.p) && [pin.x, pin.y].every(n => n >= 0 && n <= 1) ? { p: pin.p, x: +(+pin.x).toFixed(4), y: +(+pin.y).toFixed(4) } : null; // a note on a spot in the artwork
      if (isWork && review && fl.length) { c.comments.push({ id: id(8), sys: true, by, text: opt ? `shared options to pick from in version ${c.ver}` : `shared version ${c.ver}`, at: now }); c.status = 'review'; c.opt = opt ? c.ver : 0 }
      const added = fl.map(x => ({ ...x, by, at: now, work: isWork, v: isWork ? c.ver : undefined }));
      c.files.push(...added); c.comments.push({ id: id(8), by, e: meKey(s), admin: s.r === 'a', text, files: added.map(x => x.p), at: now, ...(at0 ? { pin: at0 } : {}) }); c.updated = now; out = c; ver = isWork && fl.length ? c.ver : 0;
    });
    const c = await clientById(cid); if (c) { const at = mentions(text, team(c)).map(p => p.key), t = out.title;
      await notify(c, others(c, s), p => at.includes(p.key) ? { type: 'mention', head: `${by} mentioned you on ${t}`, text, card: out.id }
        : ver ? { type: 'version', head: opt && review ? `${by} shared options for ${t}. Pick the one you like` : `${by} shared version ${ver} of ${t}`, text, card: out.id }
        : { type: 'comment', head: pin && text ? `${by} left a note on ${t}` : text ? `${by} commented on ${t}` : `${by} added files to ${t}`, text, card: out.id }, req) }
    return { card: out };
  },
  // options: the client picks a direction and the project stays open, where a version gets approved and closes it
  async setOptions({ client, id: cardId, on }, s) {
    need(s, true); const cid = clean(client, 40); let out;
    await change(board(cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.'); if (on && !c.ver) throw new Oops(400, 'Share something first.'); c.opt = on ? c.ver : 0; c.updated = Date.now(); out = c });
    return { card: out };
  },
  async pick({ client, id: cardId, p }, s, req) {
    need(s); const cid = whichClient(s, client), by = s.r === 'a' ? 'Nate' : s.name || s.e; let out, what;
    await change(board(cid), { cards: [] }, d => {
      const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.');
      if (c.status !== 'review' || !c.opt || c.opt !== c.ver) throw new Oops(409, 'There’s nothing to pick right now. Refresh to see what changed.');
      const f = c.files.find(f => f.p === p && f.work && f.v); if (!f) throw new Oops(404, 'That option is gone.');
      what = c.files.filter(x => x.work && x.v === f.v).length > 1 ? f.name.replace(/\.[^.]+$/, '') : `version ${f.v}`;
      c.pick = { p: f.p, v: f.v, what, by, at: Date.now() }; c.status = 'doing'; c.round = 0; c.updated = Date.now(); c.comments.push({ id: id(8), sys: true, by, text: `picked ${what}`, at: Date.now() }); out = c;
    });
    const c = await clientById(cid); if (c) await notify(c, others(c, s), () => ({ type: 'status', head: `${by} picked ${what} for ${out.title}`, card: out.id }), req);
    return { card: out };
  },
  async react({ client, id: cardId, comment, emoji }, s, req) {
    need(s); const cid = whichClient(s, client); if (!['🔥', '❤️', '👍', '🙏', '😂', '👀'].includes(emoji)) throw new Oops(400, 'Unknown reaction.'); let out;
    const me = s.r === 'a' ? 'Nate' : s.name || s.e; let added = null;
    await change(board(cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId), m = c?.comments.find(m => m.id === comment); if (!m) throw new Oops(404, 'That message is gone.'); m.re = m.re || {}; const list = m.re[emoji] || []; added = !list.includes(me) ? m : null; m.re[emoji] = list.includes(me) ? list.filter(x => x !== me) : [...list, me]; if (!m.re[emoji].length) delete m.re[emoji]; out = c });
    if (added) { const c = await clientById(cid); if (c) { const author = team(c).find(p => p.key === added.e) || team(c).find(p => p.name === added.by); if (author && author.key !== meKey(s)) await notify(c, [author], () => ({ type: 'reaction', head: `${me} reacted ${emoji} to your message on ${out.title}`, text: added.text, card: out.id }), req) } } return { card: out };
  },
  // a file that didn't make it, noted in the logs so Nate can see why
  async uploadTrouble({ type, size, message, tries }, s, req) { need(s); console.error('upload failed', JSON.stringify({ role: s.r, type: clean(type, 60), mb: Math.round((+size || 0) / 1048576), message: clean(message, 200), tries: +tries || 0, device: clean(req.headers['user-agent'], 160) })); return { ok: true } },
  // Nate takes a message down for everyone, along with the updates that quoted it. Designs and anything a client sent stay on the project
  async deleteComment({ client, id: cardId, comment }, s) {
    need(s, true); const cid = clean(client, 40); let out, m;
    await change(board(cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.'); out = c; m = c.comments.find(m => m.id === comment && !m.sys); if (!m) return false; c.comments = c.comments.filter(x => x !== m); if (m.admin) c.files = c.files.filter(f => f.work || !(m.files || []).includes(f.p)) });
    const c = m && await clientById(cid), quote = m && clean(m.text, 280);
    if (c && quote) await Promise.all(team(c).map(p => change(feedPath(p.key), {}, d => { const L = d.items || [], near = i => i.card === cardId && i.text === quote && (i.type === 'reaction' || Math.abs(i.at - m.at) < 12e4); if (!L.some(near)) return false; d.items = L.filter(i => !near(i) || i.type === 'version'); d.items.forEach(i => { if (near(i)) i.text = '' }) }).catch(e => console.error('unquote', e.message))));
    return { card: out };
  },
  // a picture made from a PDF, Photoshop file, video or font, saved once so everyone sees it quickly after
  async setPreview({ client, id: cardId, p, pv }, s) {
    need(s); const cid = whichClient(s, client); if (!fileOk(pv, s) || !fileOk(p, s)) throw new Oops(400, 'Not allowed.'); let out;
    await change(board(cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId), f = c?.files.find(f => f.p === p); if (!f || f.pv) return false; f.pv = pv; out = c });
    if (!out) await change(board(cid), { cards: [] }, d => { const f = (d.kit?.files || []).find(f => f.p === p); if (!f || f.pv) return false; f.pv = pv });
    return { card: out || null };
  },
  async removeFile({ client, id: cardId, p }, s) {
    need(s); const cid = whichClient(s, client); let out;
    await change(board(cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.'); const f = c.files.find(f => f.p === p); if (!f) return false; if (s.r !== 'a' && (f.work || f.by !== s.name)) throw new Oops(403, 'Only Nate can remove that.'); c.files = c.files.filter(x => x !== f); c.updated = Date.now(); out = c }); return { card: out };
  },
  async remove({ client, id: cardId }, s) { need(s, true); await change(board(clean(client, 40)), { cards: [] }, d => { d.cards = d.cards.filter(c => c.id !== cardId) }); await change(TONES, {}, d => cardId in d ? void delete d[cardId] : false).catch(() => {}); return { ok: true } },

  async kit({ client, kit }, s) {
    need(s, true); const cid = clean(client, 40); let out;
    await change(board(cid), { cards: [] }, d => {
      const k = d.kit || {};
      if (Array.isArray(kit.colors)) k.colors = kit.colors.slice(0, 16).map(c => ({ name: clean(c.name, 40), hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000000' }));
      if (Array.isArray(kit.fonts)) k.fonts = kit.fonts.slice(0, 8).map(f => ({ name: clean(f.name, 60), use: clean(f.use, 60) })).filter(f => f.name);
      if ('notes' in kit) k.notes = clean(kit.notes, 4000);
      if (Array.isArray(kit.files)) k.files = files(kit.files, s).map(f => ({ ...f, at: f.at || Date.now() }));
      d.kit = k; out = k;
    }); return { kit: out };
  },
  // ---- final folders. A client can open them once the project is approved
  async finals({ client, id: cardId }, s) { const x = await finCard(client, cardId, s); return { files: await finFiles(x), kind: x.k.fin?.kind || null, dir: s.r === 'a' ? x.k.fin?.dir || null : undefined } },
  async finalsStart({ client, id: cardId }, s) {
    need(s, true); const x = await finCard(client, cardId, s); if (!x.rt) return { kind: 'blob' };
    return { kind: 'dropbox', dir: x.k.fin?.kind === 'dropbox' ? x.k.fin.dir : finDir(x), token: await dbx.access(x.rt) }; // a pass that lasts a few hours, only for Nate, only for the portal's folder
  },
  async finalsSave({ client, id: cardId, dir, files: f }, s, req) {
    need(s, true); const x = await finCard(client, cardId, s); let next;
    if (x.rt && dir) { const want = x.k.fin?.kind === 'dropbox' ? x.k.fin.dir : finDir(x); if (dir !== want) throw new Oops(400, 'That folder isn’t this project’s.'); const L = await fin.listDir(x.rt, dir) || []; next = { kind: 'dropbox', dir, ...fin.sum(L) } }
    else { const L = (Array.isArray(f) ? f : []).slice(0, 500).filter(y => y && fin.okPath(y.path) && fileOk(y.p, s)).map(y => ({ path: clean(y.path, 400), p: y.p, size: +y.size || 0, ...(y.pv && fileOk(y.pv, s) ? { pv: y.pv } : {}) })); next = { kind: 'blob', files: L, ...fin.sum(L) } }
    let out, had; await change(board(x.cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === cardId); if (!c) throw new Oops(404, 'That request is gone.'); had = !!c.fin?.n; if (next.n) c.fin = { ...next, at: Date.now() }; else delete c.fin; if (next.n) c.comments.push({ id: id(8), sys: true, by: 'Nate', text: `${had ? 'updated' : 'added'} the final files`, at: Date.now() }); c.updated = Date.now(); out = c });
    if (next.n && out.status === 'done') await notify(x.c, others(x.c, s), () => ({ type: 'version', head: `Nate ${had ? 'updated' : 'added'} the final files for ${out.title}`, card: out.id }), req);
    return { card: out };
  },
  async finalsRemove({ client, id: cardId, path }, s) { need(s, true); const x = await finCard(client, cardId, s); if (x.k.fin?.kind !== 'dropbox' || !fin.okPath(path)) throw new Oops(400, 'That file isn’t there.'); await dbx.rpc(x.rt, 'files/delete_v2', { path: x.k.fin.dir + '/' + path }).catch(e => { if (!e.missing) throw e }); return { ok: true } }, // Dropbox keeps it in Deleted files
  async finalsThumbs({ client, id: cardId, paths }, s) { const x = await finCard(client, cardId, s); if (x.k.fin?.kind !== 'dropbox') return { thumbs: [] }; return { thumbs: await dbx.thumbs(x.rt, (paths || []).filter(fin.okPath).slice(0, 25).map(p => x.k.fin.dir + '/' + p)) } },
  async finalsLink({ client, id: cardId, path }, s) { const x = await finCard(client, cardId, s); if (x.k.fin?.kind !== 'dropbox' || !fin.okPath(path)) throw new Oops(400, 'That file isn’t there.'); return { link: (await dbx.rpc(x.rt, 'files/get_temporary_link', { path: x.k.fin.dir + '/' + path })).link } },
  async overview(b, s) {
    need(s, true); const { clients } = await clientsOf();
    const boards = await Promise.all(clients.map(c => read(board(c.id), { cards: [] }).then(r => r.data).catch(() => ({ cards: [] }))));
    return { clients: clients.map((c, i) => ({ ...brand(c), cards: boards[i].cards.map(k => ({ id: k.id, title: k.title, status: k.status, due: k.due, type: k.type, priority: k.priority, updated: k.updated, created: k.created, last: k.comments.at(-1) || null, files: k.files.length })) })) };
  },

  // Nate's client list
  async saveClient({ client: c }, s) {
    need(s, true); let out;
    await change(CLIENTS, { clients: [] }, d => {
      let x = d.clients.find(k => k.id === c.id);
      if (!x) { x = { id: id(8), created: Date.now(), users: [] }; d.clients.push(x) }
      x.name = clean(c.name, 80) || x.name || 'New client';
      let slug = slugify(c.slug || x.slug || x.name); while (d.clients.some(k => k !== x && k.slug === slug)) slug += '-' + id(3).toLowerCase(); x.slug = slug;
      if (typeof c.named === 'boolean') x.named = c.named; x.color = /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : x.color || '#ff4a14';
      if ('logo' in c) x.logo = c.logo && fileOk(c.logo, s) && c.logo.startsWith(`${ROOT}c/${x.id}/brand/`) ? c.logo : null;
      if (Array.isArray(c.people)) { const keep = new Map(x.users.map(u => [u.email, u])); x.users = c.people.slice(0, 30).map(p => ({ email: email(p.email), name: clean(p.name, 60) })).filter(p => /.+@.+\..+/.test(p.email)).map(p => ({ ...(keep.get(p.email) || {}), ...p }));
        // someone who joined while Nate had this open isn't on his list yet, so they stay
        if (Array.isArray(c.knew)) x.users.push(...[...keep.values()].filter(u => !c.knew.includes(u.email) && !x.users.some(o => o.email === u.email))) }
      out = x;
    }); return { client: { ...brand(out), people: people(out), invites: pending(out) } };
  },
  // deletes a client for good: their sign-ins, requests, files, brand kit and notifications
  async deleteClient({ client }, s) {
    need(s, true); const cidx = clean(client, 40); const { clients } = await clientsOf(); const c = clients.find(k => k.id === cidx); if (!c) throw new Oops(404, 'That client is already gone.');
    await change(CLIENTS, { clients: [] }, d => { d.clients = d.clients.filter(k => k.id !== c.id) });
    let removed = 0, cursor; if (TRY) return { ok: true, removed }; // never touch the real files from a preview
    try { do { const r = await list({ prefix: `${ROOT}c/${c.id}/`, cursor, limit: 1000 }); if (r.blobs.length) { await del(r.blobs.map(b => b.url)); removed += r.blobs.length } cursor = r.hasMore ? r.cursor : null } while (cursor) } catch (e) { console.error('deleteClient files', e.message) }
    await Promise.all((c.users || []).map(u => del(feedPath(u.email)).catch(() => {})));
    await change(feedPath('nate'), {}, d => { d.items = (d.items || []).filter(i => i.cid !== c.id) }).catch(() => {});
    return { ok: true, removed };
  },
  // add one person to a client that already exists, leaving everyone else as they are
  async addPerson({ client, name, email: e }, s) {
    need(s, true); e = email(e); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Oops(400, 'Check their email.'); let out;
    await change(CLIENTS, { clients: [] }, d => {
      const c = d.clients.find(k => k.id === client); if (!c) throw new Oops(404, 'No such client.'); c.users ||= [];
      if (c.users.some(u => u.email === e)) throw new Oops(409, 'They’re already on this client.'); const o = d.clients.find(k => (k.users || []).some(u => u.email === e)); if (o) throw new Oops(409, `That email is already used for ${o.name}.`);
      if (c.users.length >= 30) throw new Oops(400, 'That’s 30 people already. Remove someone first.'); c.users.push({ email: e, name: clean(name, 60) }); out = c;
    }); return { people: people(out), invites: pending(out) };
  },
  async inviteLink({ client, email: e }, s, req) {
    need(s, true); const { clients } = await clientsOf(), c = clients.find(c => c.id === client), u = c?.users?.find(u => u.email === email(e)); if (!u) throw new Oops(404, 'Add them to the client first.');
    const tok = sign({ t: 'inv', c: c.id, e: u.email, h: (u.hash || '').slice(0, 10), x: Date.now() + INVITE });
    await change(CLIENTS, { clients: [] }, d => { const x = d.clients.find(k => k.id === c.id)?.users?.find(k => k.email === u.email); if (x) x.invited = Date.now() }).catch(() => {});
    return { link: await shorten(req, c.slug, tok, Date.now() + INVITE) };
  },
  // the inbox
  async notes({ since }, s) { need(s); const { data } = await read(feedPath(meKey(s)), {}); const items = data.items || [];
    return { items: items.slice(0, 150), unread: items.filter(i => !i.read).length, prefs: { email: data.prefs?.email !== false, push: data.prefs?.push !== false }, devices: (data.subs || []).length, emailReady: !!process.env.RESEND_API_KEY, mailTo: meKey(s) === 'nate' ? NATE_EMAIL() : meKey(s), key: vapid().pub } },
  async readNotes({ ids, all, unread: back }, s) { need(s); let out; await change(feedPath(meKey(s)), {}, d => { (d.items || []).forEach(i => { if (all || (ids || []).includes(i.id)) i.read = !back }); out = d.items || [] }); return { unread: out.filter(i => !i.read).length } },
  async notePrefs({ email: em, push: pu }, s) { need(s); let out; await change(feedPath(meKey(s)), {}, d => { d.prefs = { ...(d.prefs || {}), ...(typeof em === 'boolean' ? { email: em } : {}), ...(typeof pu === 'boolean' ? { push: pu } : {}) }; out = d.prefs }); return { prefs: out } },
  async subscribe({ sub }, s) { need(s); if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) throw new Oops(400, 'That device can’t get notifications.');
    const clean2 = { endpoint: sub.endpoint.slice(0, 1000), keys: { p256dh: clean(sub.keys.p256dh, 200), auth: clean(sub.keys.auth, 100) } };
    await change(feedPath(meKey(s)), {}, d => { d.subs = [...(d.subs || []).filter(x => x.endpoint !== clean2.endpoint), clean2].slice(-10); d.prefs = { ...(d.prefs || {}), push: true } }); return { ok: true } },
  async unsubscribe({ endpoint }, s) { need(s); await change(feedPath(meKey(s)), {}, d => { d.subs = (d.subs || []).filter(x => x.endpoint !== endpoint) }); return { ok: true } },
  async testPush(b, s, req) { need(s); const { data } = await read(feedPath(meKey(s)), {}); if (!(data.subs || []).length) throw new Oops(400, 'Turn on notifications on this device first.');
    await push(data, meKey(s), { id: id(8), head: 'Notifications are on', text: 'You’ll hear about new requests, messages and approvals here.', url: '/client/' + (s.client?.slug || ''), type: 'test' }, req); return { ok: true } },
  async testMail(b, s, req) { need(s); if (!process.env.RESEND_API_KEY) throw new Oops(400, 'Email isn’t set up yet.');
    const k = meKey(s), to = k === 'nate' ? NATE_EMAIL() : k, slug = s.client?.slug || '';
    const r = await mail({}, { key: k, email: to }, { cname: s.client?.name || 'Client', head: 'Email notifications are on', text: 'You’ll get an email like this for new requests, messages and approvals.', link: origin(req) + '/client/' + slug });
    if (!r?.ok) { let m = ''; try { m = JSON.parse(r?.error || '{}').message || '' } catch {} throw new Oops(502, /verif|domain/i.test(m) ? 'The email domain isn’t verified in Resend yet. Try again in a few minutes.' : 'The email didn’t send' + (m ? ': ' + m : '.')) }
    return { ok: true, to } },
  async openInvite({ client, name }, s, req) {
    need(s, true); const j = { id: id(10), name: clean(name, 60), invited: Date.now(), x: Date.now() + INVITE }; let slug;
    await change(CLIENTS, { clients: [] }, d => { const c = d.clients.find(k => k.id === client); if (!c) throw new Oops(404, 'No such client.'); c.invites = [...live(c), j].slice(-30); slug = c.slug });
    const tok = sign({ t: 'join', c: client, j: j.id, x: j.x });
    return { link: await shorten(req, slug, tok, j.x), invite: { id: j.id, name: j.name, invited: j.invited } };
  },
  // emails an invite to someone, from the portal. A test goes only to Nate, and its button is not a real invite
  async sendInvite({ client, email: e, text, link, reset, test }, s, req) {
    need(s, true); if (!process.env.RESEND_API_KEY) throw new Oops(400, 'Email isn’t set up yet.');
    const { clients } = await clientsOf(), c = clients.find(k => k.id === client); if (!c) throw new Oops(404, 'No such client.');
    const to = test ? NATE_EMAIL() : email(e), base = home(req); if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(to)) throw new Oops(400, test ? 'Your own email isn’t set up yet.' : 'Check their email address.');
    let url = `${base}/client/${c.slug}`;
    if (!test) { // only a live invite for this client, and only to the person it was made for
      const l = String(link || ''), code = l.startsWith(base + '/i/') ? l.slice(base.length + 3) : '', tok = /^[A-Za-z0-9]{12}$/.test(code) ? (await read(shortPath(code), null)).data?.tok : l.startsWith(url + '?invite=') ? l.slice(url.length + 8) : '', t = unsign(tok);
      if (!t || t.c !== c.id || !(t.t === 'join' ? live(c).some(i => i.id === t.j) : t.t === 'inv' && t.e === to)) throw new Oops(400, 'That link isn’t good anymore. Close this and make a new one.'); url = l;
    }
    const k = 'invmail:' + to; if (await guard.blocked(k, 6)) throw new Oops(429, 'That’s a lot of emails to one person. Try again in an hour.');
    if (TRY && !test) return { ok: true, preview: true }; await guard.strike(k, 36e5);
    const [a, ...b] = clean(text, 2000).split(test ? '{link}' : url), after = b.join(''), subject = (test ? 'Test: ' : '') + (reset ? `Your new ${c.name} portal link` : `Your ${c.name} portal is ready`);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.PORTAL_FROM || 'Nate Goyco <portal@nategoyco.com>', to: [to], ...(NATE_EMAIL() ? { reply_to: NATE_EMAIL() } : {}), subject, html: inviteHtml(c, a, after, url, reset ? 'Pick a new password' : 'Open your portal', `${base}/og/portal?c=${encodeURIComponent(c.slug)}&i=1`), text: `${a.trim()}\n\n${url}${after.trim() ? '\n\n' + after.trim() : ''}` }) }).catch(() => null);
    if (!r?.ok) { console.error('invite email', r?.status, r ? await r.text().catch(() => '') : 'no answer'); throw new Oops(502, 'The email didn’t send. Try again, or copy the link instead.') }
    return { ok: true };
  },
  async cancelInvite({ client, id: jid }, s) { need(s, true); let out; await change(CLIENTS, { clients: [] }, d => { const c = d.clients.find(k => k.id === client); if (!c) throw new Oops(404, 'No such client.'); c.invites = live(c).filter(i => i.id !== jid); out = c }); return { invites: pending(out) } },
  async newBrandPath({ client }, s) { need(s, true); return { prefix: `${ROOT}c/${clean(client, 40)}/brand/` } },
};

// the project behind a final folder, and Dropbox when it's connected
async function finCard(client, cardId, s) {
  need(s); const cid = whichClient(s, client), { clients } = await clientsOf(), c = clients.find(c => c.id === cid); if (!c) throw new Oops(404, 'No such client.');
  const { data } = await read(board(cid), { cards: [] }), k = data.cards.find(k => k.id === cardId); if (!k) throw new Oops(404, 'That request is gone.');
  if (s.r !== 'a' && k.status !== 'done') throw new Oops(403, 'The final files open up once you approve this.');
  const d = dbx.ready() ? (await read(DROPBOX, {})).data : {}, rt = d.t ? dbx.unseal(d.t) : null; if (k.fin?.kind === 'dropbox' && !rt) throw new Oops(503, 'The files are in Nate’s Dropbox, and it isn’t connected right now. Let him know.');
  return { cid, c, k, rt, cards: data.cards };
}
const finDir = x => { const root = (TRY ? '/Preview tests' : '') + '/' + fin.safe(x.c.name), t = fin.safe(x.k.title), taken = x.cards.some(o => o !== x.k && (o.fin?.dir === `${root}/${t}` || (fin.safe(o.title).toLowerCase() === t.toLowerCase() && o.created < x.k.created))); return `${root}/${taken ? `${t} ${x.k.id.slice(0, 4)}` : t}` };
async function finFiles(x) {
  if (x.k.fin?.kind === 'blob') return x.k.fin.files; if (!x.rt) return [];
  const dir = x.k.fin?.dir || finDir(x), L = await fin.listDir(x.rt, dir) || [], now = fin.sum(L), was = x.k.fin; // files dropped straight into the Dropbox folder count too
  if (L.length ? !was || was.n !== now.n || was.size !== now.size : was) await change(board(x.cid), { cards: [] }, d => { const c = d.cards.find(c => c.id === x.k.id); if (!c) return false; if (L.length) c.fin = { at: Date.now(), ...(c.fin || {}), kind: 'dropbox', dir, ...now }; else delete c.fin }).catch(() => {});
  x.k.fin = L.length ? { kind: 'dropbox', dir, ...now } : null; return L;
}
async function sendZip(req, res, s) {
  const b = req.body || {}, x = await finCard(b.client, b.id, s), all = await finFiles(x); let want = null; try { want = b.paths ? new Set(JSON.parse(b.paths)) : null } catch {}
  const L = want ? all.filter(f => want.has(f.path)) : all; if (!L.length) throw new Oops(400, 'Pick at least one file.');
  await fin.streamZip(res, fin.safe(x.k.title) + ' final files', L, async f => f.p ? (await get(f.p, { access: 'private' })).stream : (await dbx.open(x.rt, x.k.fin.dir + '/' + f.path)).body);
}
// what a client may see of a final folder before they approve: that it's there, and how big
const mask = (k, s) => k && s && s.r !== 'a' && k.fin && k.status !== 'done' ? { ...k, fin: { n: k.fin.n, size: k.fin.size, dirs: k.fin.dirs, locked: true } } : k;
async function sendFile(req, res, s) {
  const p = String(req.query.f || '');
  const isBrand = /^portal\/c\/[\w]+\/brand\//.test(p) && !p.includes('..'); // logos show on the sign in page
  if (!isBrand && (!s || !fileOk(p, s))) { res.statusCode = s ? 403 : 401; return res.end() }
  const range = req.headers.range && /^bytes=\d*-\d*$/.test(req.headers.range) ? req.headers.range : null;
  const r = await get(p, { access: 'private', ifNoneMatch: range ? undefined : req.headers['if-none-match'] || undefined, ...(range ? { headers: { Range: range } } : {}) }).catch(() => null);
  if (!r) { res.statusCode = 404; return res.end() }
  res.setHeader('ETag', r.blob.etag); res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate'); res.setHeader('X-Content-Type-Options', 'nosniff');
  if (r.statusCode === 304) { res.statusCode = 304; return res.end() }
  const type = r.blob.contentType || 'application/octet-stream', name = String(req.query.n || p.split('/').pop()).replace(/["\r\n]/g, '');
  res.setHeader('Content-Type', type);
  if (req.query.dl || !/^(image|video|audio)\/|^application\/pdf$/.test(type) || /svg/.test(type)) res.setHeader('Content-Disposition', `${req.query.dl ? 'attachment' : 'inline'}; filename="${name}"`);
  if (/svg|html|xml/.test(type)) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  res.setHeader('Accept-Ranges', 'bytes'); const cr = r.headers?.get?.('content-range');
  if (range && cr) { res.statusCode = 206; res.setHeader('Content-Range', cr); const cl = r.headers.get('content-length'); if (cl) res.setHeader('Content-Length', cl) }
  else if (r.blob.size) res.setHeader('Content-Length', r.blob.size);
  const reader = r.stream.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; if (!res.write(value)) await new Promise(y => res.once('drain', y)) } res.end();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) throw new Oops(500, 'The portal’s storage isn’t connected.');
    if (!guard.fast('portal:' + guard.ipOf(req), 900, 3e5)) throw new Oops(429, 'That’s a lot at once. Give it a minute.');
    let s = await who(req);
    if (req.method === 'GET' && req.query.f) return await sendFile(req, res, s);
    if (req.method !== 'POST') throw new Oops(405, 'Not here.');
    if (req.query.zip) return await sendZip(req, res, s);
    if (req.query.upload) { // the browser uploads files straight to storage; this only hands it a short-lived pass for one path
      need(s);
      const out = await handleUpload({ request: req, body: req.body, onBeforeGenerateToken: async (pathname) => {
        if (!fileOk(pathname, s) || !/^portal\/c\/\w+\/(f|brand)\//.test(pathname) || (pathname.includes('/brand/') && s.r !== 'a')) throw new Oops(403, 'Not allowed.');
        return { addRandomSuffix: true, maximumSizeInBytes: MAX_FILE, allowOverwrite: false };
      } });
      return res.status(200).json(out);
    }
    const b = req.body || {}, fn = Object.hasOwn(A, b.a) && A[b.a]; if (!fn) throw new Oops(400, 'Unknown action.');
    if (TRY && b.as && s?.r === 'a') { const c = (await clientsOf()).clients.find(c => c.id === b.as), u = c && ((c.users || []).find(u => u.hash) || (c.users || [])[0] || { email: 'preview@client', name: c.name }); if (c) s = { r: 'c', c: c.id, e: u.email, name: u.name, client: c, onboarded: !!u.onboarded, look: !!u.look } } // on a preview, Nate can use the copy as that client
    if (!['brand', 'login', 'logout', 'invite', 'setPassword', 'forgot', 'confirm'].includes(b.a) && req.headers['x-portal'] !== '1') throw new Oops(400, 'Bad request.'); // blocks form posts from other sites
    const out = await fn(b, s, req, res); if (out?.card) [out.card] = await tint([out.card]); if (out?.cards) out.cards = await tint(out.cards); if (out?.clients?.some(c => c.cards)) { const all = new Map((await tint(out.clients.flatMap(c => c.cards || []))).map(k => [k.id, k])); out.clients.forEach(c => { if (c.cards) c.cards = c.cards.map(k => all.get(k.id)) }) }
    if (out?.card) out.card = mask(out.card, s); if (out?.cards) out.cards = out.cards.map(k => mask(k, s));
    res.status(200).json(out);
  } catch (e) {
    if (e instanceof dbx.DbxError) e.code = 502;
    const code = e.code > 99 && e.code < 600 ? e.code : 500; if (code === 500) await guard.report({ where: `portal ${req.body?.a || (req.query?.f ? 'file' : req.method)}`, msg: e.message, stack: e.stack }).catch(() => {});
    if (!res.headersSent) res.status(code).json({ error: code === 500 ? 'Something went wrong. Try again.' : e.message });
  }
};

// for link previews: a client's public name, colour and logo (the same things the sign in page shows)
// where a short link goes. Old or made up ones land on the sign in page, which says the link has expired
module.exports.openShort = async (code, ip) => {
  const lost = '/client?invite=expired'; if (!/^[A-Za-z0-9]{12}$/.test(code) || !guard.fast('short:' + ip, 60, 6e5)) return lost;
  const { data } = await read(shortPath(code), null); return data?.x > Date.now() && /^[a-z0-9-]+$/.test(data.slug) ? `/client/${data.slug}?invite=${encodeURIComponent(data.tok)}` : lost;
};
module.exports.shareInfo = async slug => { if (!slug) return null; try { const c = (await clientsOf()).clients.find(c => c.slug === slug); return c ? brand(c) : null } catch { return null } };
module.exports.logoBytes = async p => {
  if (!p || !/^portal\/c\/[\w]+\/brand\//.test(p) || p.includes('..')) return null;
  try { const r = await get(p, { access: 'private' }); if (!r || r.statusCode !== 200) return null; const buf = Buffer.from(await new Response(r.stream).arrayBuffer()); return { buf, type: r.blob?.contentType || '' } } catch { return null }
};
