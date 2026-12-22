// Nate's Dropbox, for the portal's files. The app only has access to its own folder (Dropbox > Apps > the app's name).
// DROPBOX_APP_KEY and DROPBOX_APP_SECRET live in Vercel. Connecting once saves a long-lived pass in the portal's
// private storage, locked with the app secret, so it is useless on its own.
const crypto = require('crypto');
const key = () => (process.env.DROPBOX_APP_KEY || '').trim(), sec = () => (process.env.DROPBOX_APP_SECRET || '').trim();
const ready = () => !!(key() && sec());
const lockKey = () => crypto.createHash('sha256').update('dropbox:' + sec()).digest();
const seal = t => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', lockKey(), iv), b = Buffer.concat([c.update(t, 'utf8'), c.final()]); return [iv, c.getAuthTag(), b].map(x => x.toString('base64url')).join('.') };
const unseal = s => { try { const [iv, tag, b] = String(s).split('.').map(x => Buffer.from(x, 'base64url')), d = crypto.createDecipheriv('aes-256-gcm', lockKey(), iv); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]).toString('utf8') } catch { return null } };
class DbxError extends Error {}

// no redirect address: Dropbox shows a code, Nate pastes it in the portal. Works on any preview link too
const authUrl = () => 'https://www.dropbox.com/oauth2/authorize?' + new URLSearchParams({ client_id: key(), response_type: 'code', token_access_type: 'offline' });
async function token(body) {
  const r = await fetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...body, client_id: key(), client_secret: sec() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error('dropbox token', r.status, j.error); throw new DbxError(/invalid_client/.test(j.error) ? 'Dropbox doesn’t recognize the app key or secret. Check them in Vercel.' : 'That code didn’t work. Codes only work once and expire quickly, so get a fresh one.') }
  return j;
}
const exchange = async code => { const j = await token({ grant_type: 'authorization_code', code: String(code || '').trim() }); if (!j.refresh_token) throw new DbxError('Dropbox didn’t give lasting access. Try connecting again.'); remember(j, j.refresh_token); return j.refresh_token };
let cache = null; const remember = (j, rt) => { cache = { t: j.access_token, x: Date.now() + ((j.expires_in || 14400) - 300) * 1000, rt }; return cache.t };
const access = async rt => cache && cache.rt === rt && cache.x > Date.now() ? cache.t : remember(await token({ grant_type: 'refresh_token', refresh_token: rt }), rt);

async function fail(r) {
  const t = await r.text().catch(() => ''); let j = {}; try { j = JSON.parse(t) } catch {}
  const scope = j.error?.required_scope; console.error('dropbox', r.status, j.error_summary || t.slice(0, 200));
  if (scope) throw new DbxError(`Dropbox is missing the ${scope} permission. Turn it on in the app’s Permissions tab, press Submit, then connect again.`);
  if (r.status === 401) throw new DbxError('Dropbox signed the portal out. Connect it again.');
  if (/not_found/.test(j.error_summary)) { const e = new DbxError('That file isn’t in Dropbox anymore.'); e.missing = true; throw e }
  if (/insufficient_space/.test(j.error_summary)) throw new DbxError('Your Dropbox is full.');
  throw new DbxError('Dropbox had a problem. Try again in a minute.');
}
// ordinary calls send and get JSON
async function rpc(rt, path, arg = null) { const r = await fetch('https://api.dropboxapi.com/2/' + path, { method: 'POST', headers: { Authorization: 'Bearer ' + await access(rt), 'Content-Type': 'application/json' }, body: JSON.stringify(arg) }); return r.ok ? r.json().catch(() => null) : fail(r) }
const header = o => JSON.stringify(o).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); // file names with accents have to be escaped here
async function put(rt, path, data) { const r = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + await access(rt), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': header({ path, mode: 'overwrite', mute: true }) }, body: data }); return r.ok ? r.json() : fail(r) }

async function open(rt, path) { const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + await access(rt), 'Dropbox-API-Arg': header({ path }) } }); return r.ok ? r : fail(r) }
async function thumbs(rt, paths) { const r = await fetch('https://content.dropboxapi.com/2/files/get_thumbnail_batch', { method: 'POST', headers: { Authorization: 'Bearer ' + await access(rt), 'Content-Type': 'application/json' }, body: JSON.stringify({ entries: paths.slice(0, 25).map(path => ({ path, format: 'jpeg', size: 'w256h256', mode: 'fitone_bestfit' })) }) }); return r.ok ? (await r.json()).entries.map(e => e['.tag'] === 'success' ? 'data:image/jpeg;base64,' + e.thumbnail : null) : fail(r) }

// who is connected, and proof that reading and writing both work
async function check(rt) {
  const [a, s] = await Promise.all([rpc(rt, 'users/get_current_account'), rpc(rt, 'users/get_space_usage')]);
  const p = '/portal-check-' + crypto.randomBytes(4).toString('hex') + '.txt'; await put(rt, p, 'The portal can save here.'); let link;
  try { link = await rpc(rt, 'files/get_temporary_link', { path: p }) } finally { await rpc(rt, 'files/delete_v2', { path: p }).catch(() => {}) }
  await rpc(rt, 'files/list_folder', { path: '', limit: 1 });
  const al = s.allocation || {}; return { name: a.name?.display_name || '', email: a.email || '', used: s.used || 0, total: (al['.tag'] === 'team' ? al.user_within_team_space_allocated || al.allocated : al.allocated) || 0, ok: !!link?.link };
}
const revoke = rt => rpc(rt, 'auth/token/revoke').catch(() => {});
module.exports = { ready, seal, unseal, authUrl, exchange, check, revoke, rpc, put, open, thumbs, access, DbxError };
