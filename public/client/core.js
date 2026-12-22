// Talks to the server, and turns what's saved into what the screens draw. Nothing here changes how projects are stored.
export const S = { me: null, as: null, out: () => {} };
const READ = new Set(['me', 'board', 'boards', 'notes', 'finals', 'finalsThumbs', 'finalsLink', 'brand', 'invite', 'login', 'logout', 'dropbox', 'backup', 'keyAsk', 'keyLogin', 'keyList']);
export async function api(a, body = {}) {
  if (S.as && !S.me?.sandbox && !READ.has(a)) throw new Error('You’re only looking, so nothing was sent');
  const r = await fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Portal': '1' }, credentials: 'same-origin', body: JSON.stringify({ a, ...body, ...(S.as && S.me?.sandbox ? { as: S.as } : {}) }) }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null; if (!j) throw new Error('Couldn’t reach the portal. Check your connection.');
  if (r.status === 401 && !['login', 'setPassword', 'invite', 'me', 'keyLogin', 'keyAsk'].includes(a)) { S.out(); throw new Error(j.error) } if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j;
}
export const TYPES = { social: 'Social', slides: 'Slides', print: 'Print', video: 'Video', brand: 'Branding', web: 'Web', merch: 'Merch', other: 'Other' }, typeKey = l => Object.keys(TYPES).find(k => TYPES[k] === l) || 'other';
export const PRESETS = { Social: ['Instagram post 4:5', 'Story 9:16', 'Square 1:1', 'Carousel', 'Facebook cover', 'YouTube thumbnail'], Slides: ['Main slide 16:9', 'Sermon title slide', 'Lower third', 'Countdown', 'Announcement slides', 'Lyric slides'], Print: ['Flyer', 'Poster 18x24', 'Banner', 'Postcard', 'Booklet', 'Connect card'], Video: ['Bumper', 'Countdown video', 'Reel 9:16', 'Motion title', 'Lyric video'], Branding: ['Logo', 'Logo variations', 'Brand guide', 'Color palette', 'Type system'], Web: ['Website banner', 'Email header', 'Event page', 'App graphics'], Merch: ['Tee', 'Hoodie', 'Hat', 'Sticker', 'Tote'], Other: [] };
export const types = [['Social', 'next'], ['Slides', 'hs'], ['Print', 'increase'], ['Video', 'stories'], ['Branding', 't_crew'], ['Web', 'hosting'], ['Merch', 't_beautiful'], ['Other', 'journal']].map(([n, i]) => [n, `/img/${i}.webp`]);

// ---------- files
export const fileUrl = (p, o = {}) => '/api/portal?f=' + encodeURIComponent(p) + (o.n ? '&n=' + encodeURIComponent(o.n) : '') + (o.dl ? '&dl=1' : '');
export const isImg = f => /^image\/(png|jpe?g|gif|webp|avif)/.test(f.type || '') || /\.(png|jpe?g|gif|webp|avif)$/i.test(f.name || ''), isSvg = f => /svg/.test(f.type || '') || /\.svg$/i.test(f.name || '');
export const thumbOf = f => f?.pv ? fileUrl(f.pv) : f && (isImg(f) || isSvg(f)) ? fileUrl(f.p) : null;
export const kindOf = f => { const n = (f.name || '').toLowerCase(), t = f.type || '', e = n.split('.').pop();
  if (isSvg(f)) return 'svg'; if (isImg(f) || e === 'bmp') return 'image'; if (/^(heic|heif)$/.test(e)) return 'heic'; if (e === 'pdf' || t === 'application/pdf') return 'pdf'; if (e === 'ai') return 'ai';
  if (/^(psd|psb)$/.test(e)) return 'psd'; if (/^video\//.test(t) || /^(mp4|mov|m4v|webm)$/.test(e)) return 'video'; if (/^audio\//.test(t) || /^(mp3|wav|m4a|aac|ogg|flac)$/.test(e)) return 'audio';
  if (/^(otf|ttf|woff2?)$/.test(e)) return 'font'; if (/^text\//.test(t) || /^(txt|md|csv|json|srt|vtt)$/.test(e)) return 'text'; return 'file' };
let PV, BL; export const pvLib = () => PV ||= import('/client/preview.js'); const lib = () => BL ||= import('/client/blob.js');
// straight from this device to private storage
export async function send(file, folder, client, onP) {
  if (S.as && !S.me?.sandbox) throw new Error('You’re only looking, so nothing was sent');
  const { upload } = await lib(), safe = file.name.replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-80) || 'file';
  const ab = new AbortController(); let t, seen = 0; const alive = () => { clearTimeout(t); t = setTimeout(() => ab.abort(), S.stall || 60000) }; alive(); // a minute with nothing getting through means it's stuck
  const go = upload(`portal/c/${client}/${folder}/${safe}`, file, { access: 'private', handleUploadUrl: '/api/portal?upload=1', contentType: file.type || undefined, multipart: file.size > 20e6, abortSignal: ab.signal, onUploadProgress: p => { if (p.loaded > seen) { seen = p.loaded; alive() } onP?.(p.percentage / 100) } });
  const r = await Promise.race([go, new Promise((_, n) => ab.signal.addEventListener('abort', () => n(new Error('stalled'))))]).finally(() => clearTimeout(t)); go.catch(() => {});
  return { p: r.pathname, name: file.name, type: file.type, size: file.size };
}
const NEEDS = new Set(['pdf', 'ai', 'psd', 'video', 'heic', 'font', 'svg']);
export async function previewFor(file, client) {
  const k = kindOf(file); if (!NEEDS.has(k) && !(k === 'image' && file.size > 4e6)) return null;
  try { const { makePreview } = await pvLib(), blob = await makePreview(file); if (!blob) return null; return (await send(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.preview.webp', { type: 'image/webp' }), 'f', client)).p } catch { return null }
}
// start sending right away, and show it from this device while it goes. Phone videos are big and phone signal isn't great, so a dropped upload tries again by itself
const MAX = 500 * 1048576, live = new Set(); let ids = 0, awake = null;
const busyNow = async () => { if (live.size && !awake) { try { awake = await navigator.wakeLock?.request('screen') } catch {} } if (!live.size && awake) { awake.release().catch(() => {}); awake = null } }; // keep the phone from sleeping halfway through
addEventListener('beforeunload', e => { if (live.size) { e.preventDefault(); e.returnValue = '' } }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake = null; busyNow() } });
const mbs = n => Math.round(n / 1048576) + ' MB', nap = ms => new Promise(y => setTimeout(y, ms));
export function upload(file, client, onP) {
  const u = { id: ++ids, file, name: file.name, url: isImg(file) ? URL.createObjectURL(file) : null, pct: 0, state: 'go' }, show = () => document.querySelectorAll(`[data-u="${u.id}"]`).forEach(e => { e.hidden = u.state === 'ok'; e.textContent = u.state === 'bad' ? 'Failed' : Math.floor(u.pct * 100) + '%' });
  const go = async () => {
    if (S.as && !S.me?.sandbox) throw new Error('You’re only looking, so nothing was sent'); if (file.size > MAX) throw new Error(`${file.name} is ${mbs(file.size)}. The limit is ${mbs(MAX)}, so trim it or send a link.`); if (!file.size) throw new Error(`${file.name} came through empty. Pick it again.`);
    for (let n = 0; ; n++) { try { return await send(file, 'f', client, p => { u.pct = Math.max(u.pct, p * .99); show(); onP?.(p) }) } catch (e) { const no = /not allowed|sign in|access denied/i.test(e.message); if (no || n >= 1) { api('uploadTrouble', { client, type: file.type, size: file.size, message: String(e.message || e), tries: n + 1 }).catch(() => {}); throw new Error(no ? e.message : `${file.name} didn’t upload. Check your connection and try again.`) } u.pct = 0; show(); if (!navigator.onLine) await Promise.race([new Promise(y => addEventListener('online', y, { once: true })), nap(60000)]); await nap(1500 * (n + 1)) } }
  };
  live.add(u); busyNow(); u.done = Promise.all([go(), file.size > MAX ? null : previewFor(file, client)]).then(([r, pv]) => { u.state = 'ok'; u.pct = 1; return pv ? { ...r, pv } : r }, e => { u.state = 'bad'; throw e }).finally(() => { live.delete(u); busyNow(); show() }); u.done.catch(() => {}); return u;
}
export const again = (L, client) => L.map(u => u.state === 'bad' ? upload(u.file, client) : u); // only the ones that failed
// the picker stays on the page until it answers: an iPhone can take a while to get a video ready, and drops the pick otherwise
export const pick = (accept = '', multiple = true) => new Promise(y => { document.querySelectorAll('.pickf').forEach(e => e.remove()); const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.className = 'pickf'; i.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; i.tabIndex = -1; const end = L => { i.remove(); y(L) }; i.onchange = () => end([...i.files]); i.oncancel = () => end([]); document.body.append(i); i.click() });

// ---------- dates
export const ago = t => { const s = (Date.now() - t) / 1e3, n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'} ago`; if (s < 60) return 'Just now'; if (s < 3600) return n(Math.floor(s / 60), 'minute'); if (s < 86400 && new Date(t).getDate() === new Date().getDate()) return n(Math.floor(s / 3600), 'hour'); const d = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(t).setHours(12, 0, 0, 0)) / 864e5); return d <= 1 ? 'Yesterday' : d < 7 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, short = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), fromIso = t => t ? new Date(t + 'T00:00') : null;

// ---------- a saved project, ready to draw
const DIM = new Map();
export async function dims(L) { await Promise.all(L.filter(f => f.src && !DIM.has(f.src)).map(async f => { const i = new Image(); i.src = f.src; await i.decode().catch(() => {}); if (i.naturalWidth) DIM.set(f.src, [i.naturalWidth, i.naturalHeight]) })) }
export const art = f => ({ p: f.p, raw: f, name: f.name, label: f.name.replace(/\.[^.]+$/, ''), src: thumbOf(f), size: f.size, get w() { return DIM.get(this.src)?.[0] || 1600 }, get h() { return DIM.get(this.src)?.[1] || 900 } });
export function toCard(k, cl) {
  const versions = {}, F = k.files || []; F.filter(f => f.work && f.v).forEach(f => (versions[f.v] ||= []).push(art(f))); Object.values(versions).forEach(L => L.sort((a, b) => !!b.src - !!a.src));
  const said = new Set((k.comments || []).flatMap(m => m.files || [])), refs = F.filter(f => !(f.work && f.v) && !said.has(f.p)), ver = Math.max(0, ...Object.keys(versions).map(Number)); if (k.cover && versions[ver]) versions[ver].sort((a, b) => (b.p === k.cover) - (a.p === k.cover));
  const look = F.filter(f => !(f.work && f.v) && thumbOf(f)); if (!ver && look.length) versions[1] = look.slice(0, 1).map(art); const at = {}; Object.entries(versions).forEach(([v, L]) => L.forEach((f, i) => at[f.p] = [+v, i]));
  const msgs = (k.comments || []).map(m => ({ id: m.id, sys: m.sys, by: m.by || '', text: m.text, t: m.at, get at() { return ago(m.at) }, re: m.re || {}, files: (m.files || []).map(p => F.find(f => f.p === p)).filter(Boolean), pin: m.pin && at[m.pin.p] ? { v: at[m.pin.p][0], file: at[m.pin.p][1], x: m.pin.x, y: m.pin.y } : null }));
  const lastN = [...msgs].reverse().find(m => !m.sys && m.by === 'Nate' && m.text);
  return { cl, id: k.id, title: k.title, body: k.body || '', type: TYPES[k.type] || 'Other', status: k.status, round: k.status === 'doing' ? k.round || 0 : 0, ver, versions, refs, msgs, due: k.due ? short(fromIso(k.due)) : null, dueI: k.due || null, priority: { low: 'Low', high: 'High' }[k.priority] || 'Normal', by: k.by || '', created: short(new Date(k.created)), fresh: Date.now() - k.created < 864e5, up: k.updated || k.created, blurb: k.status === 'review' ? lastN?.text || (ver ? `Version ${ver} is ready for you.` : 'Ready for you to look at.') : '', items: (k.items || []).map(i => ({ id: i.id, t: i.text, done: !!i.done })), fin: k.fin || null, sig: `${k.updated}|${k.status}|${ver}|${(k.comments || []).length}|${JSON.stringify(k.fin || 0)}|${(k.items || []).map(i => +!!i.done)}|${(k.comments || []).map(m => Object.values(m.re || {}).flat().length)}` };
}

// ---------- notifications on this device
const b64 = s => Uint8Array.from(atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const ios = /iP(hone|ad|od)/.test(navigator.userAgent), installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const Push = { state: 'off',
  async check(n) { if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return Push.state = ios && !installed() ? 'ios' : 'none'; try { const g = await navigator.serviceWorker.register('/client/sw.js', { scope: '/client/' }), sub = await g.pushManager.getSubscription(); Push.state = Notification.permission === 'denied' ? 'denied' : sub && n.prefs?.push !== false ? 'on' : 'off'; if (sub && Push.state === 'on' && !S.me.sandbox) api('subscribe', { sub: sub.toJSON() }).catch(() => {}) } catch { Push.state = 'none' } },
  async on(n) { const g = await navigator.serviceWorker.register('/client/sw.js', { scope: '/client/' }); await navigator.serviceWorker.ready; if (await Notification.requestPermission() !== 'granted') { Push.state = 'denied'; throw new Error('Notifications are blocked. Allow them for this site in your settings.') } const sub = await g.pushManager.getSubscription() || await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(n.key) }); await api('subscribe', { sub: sub.toJSON() }); Push.state = 'on' },
  async off() { const g = await navigator.serviceWorker.getRegistration('/client/'), sub = await g?.pushManager.getSubscription(); if (sub) { await api('unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe() } Push.state = 'off' },
};

// ---------- final folders go straight to Nate's Dropbox, or to the portal's storage when it isn't connected
const arg = o => JSON.stringify(o).replace(/[\u007f-\uffff]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
async function toDropbox(token, path, file, onP) {
  const call = async (ep, a, body) => { for (let n = 0; ; n++) { const r = await fetch('https://content.dropboxapi.com/2/files/' + ep, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Dropbox-API-Arg': arg(a), 'Content-Type': 'application/octet-stream' }, body }).catch(() => null); if (r?.ok) return r.json(); const t = r ? await r.text() : ''; if (/insufficient_space/.test(t)) throw new Error('Your Dropbox is full.'); if (n > 3 || (r && r.status !== 429 && r.status < 500)) throw new Error('Dropbox didn’t take ' + file.name + '.'); await new Promise(y => setTimeout(y, (+r?.headers.get('Retry-After') || 1 + n) * 1000)) } }, commit = { path, mode: 'overwrite', mute: true };
  const Q = 24 * 1048576; if (file.size <= Q) { await call('upload', commit, file); return onP(file.size) } const { session_id } = await call('upload_session/start', {}, file.slice(0, Q)); let o = Q; onP(Q);
  while (file.size - o > Q) { await call('upload_session/append_v2', { cursor: { session_id, offset: o } }, file.slice(o, o + Q)); o += Q; onP(Q) } await call('upload_session/finish', { cursor: { session_id, offset: o }, commit }, file.slice(o)); onP(file.size - o);
}
export async function saveFinals(c, keep, gone, onP) {
  const who = { client: c.cl, id: c.id }, st = await api('finalsStart', who), add = keep.filter(f => f.blob), all = add.reduce((a, f) => a + f.size, 0) || 1; let n = 0; const Q = [...add], out = []; if (S.as) throw new Error('Go back to your own view first');
  const one = async f => { if (st.kind === 'dropbox') await toDropbox(st.token, `${st.dir}/${f.path}`, f.blob, b => onP((n += b) / all)); else { const [r, pv] = await Promise.all([send(f.blob, 'f', c.cl), previewFor(f.blob, c.cl)]); out.push({ path: f.path, p: r.p, size: f.size, ...(pv ? { pv } : {}) }); onP((n += f.size) / all) } };
  await Promise.all([0, 1, 2].map(async () => { while (Q.length) await one(Q.shift()) })); if (st.kind === 'dropbox') for (const f of gone) await api('finalsRemove', { ...who, path: f.path });
  return (await api('finalsSave', { ...who, ...(st.kind === 'dropbox' ? { dir: st.dir } : { files: [...keep.filter(f => !f.blob), ...out].map(({ path, p, size, pv }) => ({ path, p, size, pv })) }) })).card;
}

// ---------- Face ID and friends. The browser does the face part; the site only ever sees a signature
const toB = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), frB = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const UA = navigator.userAgent, pad = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const Face = { can: false, name: /iPhone/.test(UA) ? 'Face ID' : pad ? 'Face ID or Touch ID' : /Macintosh/.test(UA) ? 'Touch ID' : /Windows/.test(UA) ? 'Windows Hello' : 'your face or fingerprint',
  ready: (async () => { try { return Face.can = !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable() } catch { return false } }),
  get here() { try { return localStorage.getItem('np:face') === '1' } catch { return false } }, mark(v) { try { v ? localStorage.setItem('np:face', '1') : localStorage.removeItem('np:face') } catch {} },
  async add() {
    const { options: o } = await api('keyStart'); let c; try { c = await navigator.credentials.create({ publicKey: { ...o, challenge: toB(o.challenge), user: { ...o.user, id: toB(o.user.id) }, excludeCredentials: (o.excludeCredentials || []).map(k => ({ ...k, id: toB(k.id) })) } }) } catch (e) { if (e.name === 'InvalidStateError') { Face.mark(true); return (await api('keyList')).keys } throw e.name === 'NotAllowedError' || e.name === 'AbortError' ? Object.assign(new Error(''), { quiet: true }) : new Error('This device couldn’t set that up.') }
    const r = await api('keySave', { response: { id: c.id, rawId: frB(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults(), authenticatorAttachment: c.authenticatorAttachment, response: { clientDataJSON: frB(c.response.clientDataJSON), attestationObject: frB(c.response.attestationObject), transports: c.response.getTransports?.() || [] } } }); Face.mark(true); return r.keys;
  },
  async login() {
    const { options: o } = await api('keyAsk'); let c; try { c = await navigator.credentials.get({ publicKey: { ...o, challenge: toB(o.challenge), allowCredentials: [] } }) } catch (e) { throw Object.assign(new Error(''), { quiet: true }) }
    const x = c.response; try { const r = await api('keyLogin', { response: { id: c.id, rawId: frB(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults(), authenticatorAttachment: c.authenticatorAttachment, response: { clientDataJSON: frB(x.clientDataJSON), authenticatorData: frB(x.authenticatorData), signature: frB(x.signature), userHandle: x.userHandle ? frB(x.userHandle) : undefined } } }); Face.mark(true); return r } catch (e) { if (/anymore/.test(e.message)) Face.mark(false); throw e }
  },
};
