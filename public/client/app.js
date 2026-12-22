// Client portal. One page: sign in, then a home, projects, files, inbox and brand kit for each client.
// Talks to /api/portal. Files go straight from the browser to private storage (see /client/blob.js).

// ---------- helpers
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', pluscirc: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/>', folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H10l2 2h6.5a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  inbox: '<path d="M4 13.5 6.5 5.5h11l2.5 8M4 13.5V18a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 18v-4.5M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20"/>', palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.4 1.8-2.4H18a2.5 2.5 0 0 0 2.5-2.5c0-5.5-3.8-10-8.5-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.5" r="1.2"/><circle cx="15" cy="8" r="1.2"/>',
  layout: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M9.5 4v16M9.5 10h11"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
  clip: '<path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.3-2.3l7.9-8"/>', send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12z"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h11"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>', moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  minus: '<path d="M5 12h14"/>', audio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', type: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="2.8"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', flag: '<path d="M5 21V4.5M5 4.5h11l-2 4 2 4H5"/>', star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.2"/>', user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  round: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>', cols: '<rect x="3.5" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="16.5" y="4" width="4" height="7" rx="1.5"/>',
  // project types
  social: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.5 7.5h.01"/>', slides: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8M12 16.5V20"/>',
  print: '<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/>', video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  brand: '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 18.5 12 15.6 7 18.5l1.4-5.7L4 9l5.8-.7z"/>', web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>',
  merch: '<path d="M8.5 4 4 6.5l1.5 4L7 10v10h10V10l1.5.5 1.5-4L15.5 4a3.5 3.5 0 0 1-7 0z"/>', other: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.other}</svg>`;
const ORDER = ['req', 'doing', 'review', 'done'];
const S = { req: 'Requested', doing: 'In progress', review: 'Needs feedback', done: 'Complete' };
const SA = { req: 'New request', doing: 'In progress', review: 'With client', done: 'Complete' }; // how Nate sees them
const label = s => (me?.role === 'admin' ? SA : S)[s];
const TYPES = { social: 'Social', slides: 'Slides', print: 'Print', video: 'Video', brand: 'Branding', web: 'Web', merch: 'Merch', other: 'Other' };
const PRESETS = {
  social: ['Instagram post 4:5', 'Instagram story 9:16', 'Square 1:1', 'Carousel', 'Facebook cover', 'YouTube thumbnail'],
  slides: ['Main slide 16:9', 'Sermon title slide', 'Lower third', 'Countdown', 'Announcement slides', 'Lyric slides'],
  print: ['Flyer', 'Poster 18x24', 'Banner', 'Postcard', 'Booklet', 'Connect card'],
  video: ['Bumper', 'Countdown video', 'Reel 9:16', 'Motion title', 'Lyric video'],
  brand: ['Logo', 'Logo variations', 'Brand guide', 'Colour palette', 'Type system'],
  web: ['Website banner', 'Email header', 'Event page', 'App graphics'],
  merch: ['Tee', 'Hoodie', 'Hat', 'Sticker', 'Tote'],
  other: [],
};
const fileUrl = (p, o = {}) => '/api/portal?f=' + encodeURIComponent(p) + (o.n ? '&n=' + encodeURIComponent(o.n) : '') + (o.dl ? '&dl=1' : '');
const isImg = f => /^image\/(png|jpe?g|gif|webp|avif)/.test(f.type || '') || /\.(png|jpe?g|gif|webp|avif)$/i.test(f.name || '');
const isSvg = f => /svg/.test(f.type || '') || /\.svg$/i.test(f.name || '');
// the picture to show for a file: its own image, or the preview made when it was uploaded
const thumb = f => f?.pv ? fileUrl(f.pv) : f && (isImg(f) || isSvg(f)) ? fileUrl(f.p) : null;
const hasThumb = f => !!thumb(f);
let PV; const pvLib = () => PV ||= import('/client/preview.js');
const kindOf = f => { const n = (f.name || '').toLowerCase(), t = f.type || '', e = n.split('.').pop();
  if (isSvg(f)) return 'svg'; if (isImg(f) || /^(bmp)$/.test(e)) return 'image'; if (/^(heic|heif)$/.test(e)) return 'heic'; if (e === 'pdf' || t === 'application/pdf') return 'pdf'; if (e === 'ai') return 'ai';
  if (/^(psd|psb)$/.test(e)) return 'psd'; if (/^video\//.test(t) || /^(mp4|mov|m4v|webm)$/.test(e)) return 'video'; if (/^audio\//.test(t) || /^(mp3|wav|m4a|aac|ogg|flac)$/.test(e)) return 'audio';
  if (/^(otf|ttf|woff2?)$/.test(e)) return 'font'; if (/^text\//.test(t) || /^(txt|md|csv|json|srt|vtt)$/.test(e)) return 'text'; if (/^(zip|rar|7z)$/.test(e)) return 'zip'; return 'file' };
const fileIcon = f => ({ pdf: 'file', ai: 'brand', psd: 'palette', video: 'video', audio: 'audio', font: 'type', text: 'file', zip: 'folder', heic: 'social' })[kindOf(f)] || 'file';
const NEEDS_PV = new Set(['pdf', 'ai', 'psd', 'video', 'heic', 'font', 'svg']);
// make a preview picture from a file on this device and store it next to the file
async function previewFor(file, client = cid) {
  const k = kindOf(file); if (!NEEDS_PV.has(k) && !(k === 'image' && file.size > 4e6)) return null;
  try { const { makePreview } = await pvLib(); const blob = await makePreview(file); if (!blob) return null;
    const r = await send(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.preview.webp', { type: 'image/webp' }), 'f', null, client); return r.p } catch { return null }
}
// a file uploaded before previews existed gets one the first time someone opens it
async function backfill(f, canvasOrBlob) {
  try { const blob = canvasOrBlob instanceof Blob ? canvasOrBlob : await new Promise(y => canvasOrBlob.toBlob(y, 'image/webp', .86)); if (!blob) return;
    const card = B.cards.find(c => c.files.some(x => x.p === f.p)); const r = await send(new File([blob], (f.name || 'file').replace(/\.[^.]+$/, '') + '.preview.webp', { type: 'image/webp' }), 'f');
    const res = await api('setPreview', { client: cid, id: card?.id || '', p: f.p, pv: r.p }); f.pv = r.p;
    if (res.card) { const i = B.cards.findIndex(c => c.id === res.card.id); B.cards[i] = res.card } } catch {}
}
const ext = n => (String(n).split('.').pop() || 'file').slice(0, 4).toUpperCase();
const size = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const ago = t => { const s = (Date.now() - t) / 1e3; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 604800) return Math.floor(s / 86400) + 'd ago'; return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) };
const day0 = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x };
const dueIn = d => d ? Math.round((new Date(d + 'T12:00') - day0(Date.now())) / 864e5) : null;
const dueText = d => { if (!d) return ''; const n = dueIn(d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 && n < 7 ? new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'long' }) : new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) };
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const initials = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const first = n => String(n || '').trim().split(/\s+/)[0];
// this device's preferences: light or dark, calm motion, little vibrations
const PREF_D = { theme: 'light', motion: 'full', haptics: true };
const prefs = () => ({ ...PREF_D, ...(JSON.parse(localStorage.getItem('np:prefs') || 'null') || {}) });
const setPref = (k, v) => { const p = prefs(); p[k] = v; try { localStorage.setItem('np:prefs', JSON.stringify(p)) } catch {} applyPrefs() };
const darkMq = matchMedia('(prefers-color-scheme: dark)');
function applyPrefs() { const p = prefs(), dark = p.theme === 'dark' || (p.theme === 'auto' && darkMq.matches); const d = document.documentElement; d.dataset.theme = dark ? 'dark' : 'light'; d.classList.toggle('calm', p.motion === 'calm'); const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = dark ? '#000000' : '#ffffff' }
darkMq.addEventListener?.('change', applyPrefs); applyPrefs();
const buzz = ms => { if (!prefs().haptics) return; try { navigator.vibrate?.(ms) } catch {} };
const motion = () => !matchMedia('(prefers-reduced-motion:reduce)').matches && prefs().motion !== 'calm';
let toastT; const toast = m => { const t = $('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600) };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('np:' + k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem('np:' + k, JSON.stringify(v)) } catch {} } };
const avatar = (name, cls = 'av') => name === 'Nate' ? `<span class="${cls}"><img src="/img/face.webp" alt="Nate"></span>` : `<span class="${cls}" title="${h(name)}">${h(initials(name))}</span>`;

async function api(a, body = {}) {
  const r = await fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Portal': '1' }, credentials: 'same-origin', body: JSON.stringify({ a, ...body }) });
  const j = await r.json().catch(() => ({ error: 'Couldn’t reach the portal. Check your connection.' }));
  if (r.status === 401 && !['login', 'setPassword', 'invite', 'me'].includes(a)) { showGate(); throw new Error(j.error) }
  if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j;
}

// each client's colour runs through the whole portal
function setBrand(c) {
  const col = c?.color || '#0d0d0c', n = parseInt(col.slice(1), 16), [r, g, b] = [n >> 16, n >> 8 & 255, n & 255], lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  // the client's colour only shows on their logo tile and on project covers; the rest of the portal matches nategoyco.com
  const root = document.documentElement.style; root.setProperty('--client', col); root.setProperty('--on-client', lum > .62 ? '#0d0d0c' : '#fff');
}
const logoHtml = (c) => c?.logo ? `<img src="${fileUrl(c.logo)}" alt="">` : h(initials(c?.name));

// ---------- state
const slug = decodeURIComponent(location.pathname.split('/client/')[1] || '').replace(/\/.*/, '');
const params = new URLSearchParams(location.search);
let me = null, cid = null, B = { cards: [], client: null, kit: {} }, OV = null, openId = null, polling;
let NOTES = { items: [], unread: 0, prefs: { email: true, push: true }, key: '' }, pushState = 'off';
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent), standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let view = (location.hash.slice(1) || 'home'), F = { q: '', s: 'all', t: 'all', layout: store.get('layout', 'tiles'), files: 'all' };
const seen = () => store.get('seen:' + cid, {});
const markSeen = k => { const s = seen(); s[k.id] = Date.now(); store.set('seen:' + cid, s) };
const myName = () => me.role === 'admin' ? 'Nate' : me.name || me.email;
const activity = k => [...k.comments].reverse().find(c => c.by !== myName());
const unread = k => { const s = seen()[k.id], last = activity(k); if (!last && k.by === myName()) return false; const t = last ? last.at : k.created; return s ? t > s : (last ? true : k.by !== myName()) && Date.now() - t < 14 * 864e5 };
const inboxSeen = () => { let v = store.get('inbox:' + cid, 0); if (!v) { v = Date.now() - 3 * 864e5; store.set('inbox:' + cid, v) } return v };
const inboxCount = () => { const t = inboxSeen(); return events().filter(e => e.at > t && e.by !== myName()).length };

// ---------- sign in
async function showGate() {
  clearInterval(polling); $('#app').hidden = true; const g = $('#gate'); g.hidden = false;
  let client = null; if (slug) client = (await api('brand', { slug }).catch(() => ({}))).client; setBrand(client);
  const mark = client ? `<div class="mark">${client.logo ? `<img src="${fileUrl(client.logo)}" alt="${h(client.name)}">` : `<b style="font-size:28px;color:var(--client)">${h(initials(client.name))}</b>`}</div>` : `<div class="mark"><img class="face" src="/img/face.webp" alt="Nate Goyco"></div>`;
  const inv = params.get('invite');
  if (inv) {
    const info = await api('invite', { token: inv }).catch(e => ({ error: e.message }));
    if (!info.error) return welcome(g, info, inv);
    params.delete('invite'); history.replaceState(null, '', location.pathname); setTimeout(() => { const e = $('.err', g); if (e) e.textContent = info.error }, 0);
  }
  g.innerHTML = `<div class="gbox">${mark}${client ? `<p class="eyebrow">Client portal</p>` : ''}<h1>${client ? h(client.name) : 'Client portal'}</h1><p class="sub">${client ? 'Your projects, files and conversations with Nate Goyco.' : 'Sign in to see your projects with Nate.'}</p>
  <form><input class="f" type="email" name="email" placeholder="Email" autocomplete="username" inputmode="email" aria-label="Email"><input class="f" type="password" name="pw" placeholder="Password" autocomplete="current-password" required aria-label="Password"><button class="btn brand">Sign in</button><p class="err" aria-live="polite"></p></form>
  <p class="help">Forgot your password? <a href="mailto:hello@nategoyco.com?subject=Portal%20password">Ask Nate</a> for a new link.</p></div>`;
  $('form', g).onsubmit = async e => { e.preventDefault(); const b = $('button', g); b.disabled = true; $('.err', g).textContent = ''; try { const r = await api('login', { email: e.target.email.value, password: e.target.pw.value }); if (r.slug && r.slug !== slug) history.replaceState(null, '', '/client/' + r.slug); boot() } catch (err) { $('.err', g).textContent = err.message; b.disabled = false; buzz(30) } };
}

// ---------- start
async function boot() {
  try { me = await api('me') } catch { return showGate() }
  $('#gate').hidden = true; $('#app').hidden = false;
  if (me.role === 'admin') { const pick = me.clients.find(c => c.slug === slug) || me.clients.find(c => c.id === store.get('last')) || me.clients[0]; cid = pick?.id || null; if (!cid) view = 'overview' }
  else { cid = me.client.id; if (slug !== me.client.slug) history.replaceState(null, '', '/client/' + me.client.slug + location.hash) }
  if (me.role !== 'admin' && view === 'overview') view = 'home';
  await loadNotes(); await checkPush();
  shell(); if (cid) await load(true); else render(true);
  if (me.role === 'client' && !me.onboarded) tour();
  if (params.get('open') || params.get('people')) { const u = location.href; params.delete('open'); params.delete('people'); history.replaceState(null, '', location.pathname + location.hash); setTimeout(() => openFromLink(u), 350) }
  clearInterval(polling); polling = setInterval(() => { if (document.hidden) return; loadNotes(); if (cid && !$('.sheet')) load() }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && me) loadNotes() });
}
addEventListener('visibilitychange', () => { if (!document.hidden && cid && me) load() });
addEventListener('hashchange', () => { const v = location.hash.slice(1) || 'home'; if (v !== view) { view = v; render(true); scrollTo(0, 0) } });
function goView(v) { if (v === view) { scrollTo({ top: 0, behavior: motion() ? 'smooth' : 'auto' }); return } location.hash = v === 'home' ? '' : v; if (v === 'home') { view = 'home'; history.replaceState(null, '', location.pathname); render(true); scrollTo(0, 0) } buzz(5) }

async function load(first) {
  try {
    const r = await api('board', { client: cid }); if (r.client.id !== cid) return;
    B = r; store.set('last', cid);
    if (first && me.role === 'admin' && slug !== r.client.slug) history.replaceState(null, '', '/client/' + r.client.slug + location.hash);
    setBrand(r.client); document.title = `${r.client.name} · Client portal`;
    if (first) render(true); else if (!$('main').contains(document.activeElement)) render(); else badges();
    if (openId) refreshDetail();
  } catch (e) { if (first) toast(e.message) }
}

// ---------- the frame: sidebar, phone header, dock
function shell() {
  const admin = me.role === 'admin';
  $('#app').innerHTML = `<div class="shell"><aside class="side"><div class="sidein">
    <button class="brandrow ${admin ? 'switch' : ''}" data-switch><span class="logo"></span><span><b></b><small></small></span>${admin ? ic('chev', 'chev') : ''}</button>
    <button class="newbig" data-new>${ic('plus')}New request<kbd>N</kbd></button>
    ${[['home', 'home', 'Home'], ['projects', 'grid', 'Projects']].map(([v, i, l]) => `<button class="navi" data-v="${v}">${ic(i)}${l}</button>`).join('')}
    ${[['files', 'folder', 'Files'], ['inbox', 'inbox', 'Inbox'], ['brand', 'palette', 'Brand kit']].map(([v, i, l]) => `<button class="navi" data-v="${v}">${ic(i)}${l}</button>`).join('')}
    ${admin ? `<hr><button class="navi" data-v="overview">${ic('layout')}All clients</button><button class="navi" data-clients>${ic('users')}Manage clients</button>` : ''}
    <div class="grow"></div><button class="navi" data-v="settings">${ic('gear')}Settings</button><button class="meb" data-me>${avatar(myName())}<span><b>${h(admin ? 'Nate Goyco' : me.name || me.email)}</b><small>${admin ? 'Studio' : h(me.email)}</small></span></button>
  </div></aside>
  <div class="mainwrap"><header class="mtop"><button class="brandrow ${admin ? 'switch' : ''}" data-switch><span class="logo"></span><span><b></b><small></small></span>${admin ? ic('chev', 'chev') : ''}</button>
    <button class="ic" data-v="brand" aria-label="Brand kit">${ic('palette')}</button>${admin ? `<button class="ic" data-v="overview" aria-label="All clients">${ic('layout')}</button>` : ''}<button class="ic" data-me aria-label="Account">${avatar(myName())}</button></header>
  <main></main></div>
  <nav class="dock" aria-label="Sections"><button data-v="home">${ic('home')}Home</button><button data-v="projects">${ic('grid')}Projects</button><button class="plusb" data-new aria-label="New request"><span>${ic('plus')}</span></button><button data-v="files">${ic('folder')}Files</button><button data-v="inbox">${ic('inbox')}Inbox</button></nav></div>`;
  $$('[data-v]').forEach(b => b.onclick = () => goView(b.dataset.v));
  $$('[data-new]').forEach(b => b.onclick = e => cid ? newRequest(e.currentTarget) : editClient());
  $$('[data-me]').forEach(b => b.onclick = e => menu(e.currentTarget, [
    `<div class="info"><b>${h(admin ? 'Nate Goyco' : me.name || me.email)}</b><br><small>${h(admin ? 'Signed in as the studio' : me.email)}</small></div><hr>`,
    ['gear', 'Settings', () => goView('settings')],
    admin ? ['users', 'Manage clients', () => openClients()] : null,
    ['out', 'Sign out', async () => { await api('logout').catch(() => {}); me = null; showGate() }],
  ]));
  $$('[data-switch]').forEach(b => b.onclick = e => admin && switcher(e.currentTarget));
  $$('[data-clients]').forEach(b => b.onclick = () => openClients());
}
function badges() {
  const n = NOTES.unread || 0;
  $$('[data-v=inbox]').forEach(b => { b.querySelector('em')?.remove(); if (n) b.insertAdjacentHTML('beforeend', `<em>${n > 9 ? '9+' : n}</em>`) });
  $$('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  const c = B.client; $$('.brandrow').forEach(r => { $('.logo', r).innerHTML = c ? logoHtml(c) : ic('layout'); $('b', r).textContent = c ? c.name : 'All clients'; $('small', r).textContent = me.role === 'admin' ? 'Switch client' : 'with Nate Goyco' });
}
// pages animate in only when you open them; saving, ticking boxes and refreshes swap things in place
function render(animate) {
  const m = $('main'); if (!m) return; m.classList.toggle('anim', !!animate);
  if (!cid && view !== 'overview' && view !== 'settings' && view !== 'inbox') view = 'overview';
  ({ home, projects, files: filesView, inbox, brand: brandView, overview, settings: settingsView }[view] || home)(m);
  if (view === 'home' && pushState !== 'on' && pushState !== 'none' && pushState !== 'denied' && !store.get('pushNo')) { m.insertAdjacentHTML('afterbegin', pushCard(true)); $('[data-pushon]', m) && ($('[data-pushon]', m).onclick = enablePush); $('[data-pushno]', m).onclick = () => { store.set('pushNo', 1); $('.notice', m)?.remove() } }
  badges();
}

// ---------- home
function home(m) {
  const c = B.client, admin = me.role === 'admin', cards = B.cards, count = s => cards.filter(k => k.status === s).length;
  const review = cards.filter(k => k.status === 'review').sort((a, b) => b.updated - a.updated), doing = cards.filter(k => k.status === 'doing'), reqs = cards.filter(k => k.status === 'req');
  const done30 = cards.filter(k => k.status === 'done' && Date.now() - k.updated < 30 * 864e5).length;
  const turn = (() => { const d = cards.filter(k => k.status === 'done'); if (!d.length) return null; return Math.max(1, Math.round(d.reduce((s, k) => s + (k.updated - k.created), 0) / d.length / 864e5)) })();
  const msgs = cards.flatMap(k => k.comments.filter(x => !x.sys && x.text).map(x => ({ ...x, k }))).sort((a, b) => b.at - a.at).slice(0, 4);
  const hour = new Date().getHours(), hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  m.innerHTML = `${admin ? `<button class="btn sm invtop" data-people>${ic('users')}People and invites</button>` : ''}<p class="eyebrow">${h(c.name)} portal</p>
  <h1 class="big">${admin ? `${h(c.name)}, <span class="bl">at a glance</span>` : `${hi}, ${h(first(me.name) || 'friend')}. <br>Here’s <span class="bl">what’s new</span>`}</h1>
  <p class="lead">${admin ? (review.length ? `${review.length} waiting on ${h(c.name)}. ` : '') + (reqs.length ? `${reqs.length} new request${reqs.length > 1 ? 's' : ''} to start.` : 'You’re caught up on new requests.') : doing.length ? `Nate is working on ${doing.length} project${doing.length > 1 ? 's' : ''} for you right now.` : 'Need something designed? Send a request and Nate will take it from there.'}</p>
  ${review.length ? `<h2 class="sec">${admin ? 'Waiting on the client' : 'Needs your feedback'} <small>${review.length}</small></h2><div class="asks">${review.map(askHtml).join('')}</div>` : ''}
  <div class="stats">${[
    ['doing', doing.length, 'In progress'], ['review', review.length, admin ? 'With client' : 'Needs feedback'], ['req', reqs.length, admin ? 'New requests' : 'Requested'],
    ['done', done30, 'Delivered this month'], turn ? ['', turn + (turn === 1 ? ' day' : ' days'), 'Avg turnaround'] : null].filter(Boolean).map(([s, n, l]) => `<button class="stat" data-s="${s}" ${s ? `data-go="${s}"` : ''}><b>${n}</b><span>${s ? '<i></i>' : ''}${l}</span></button>`).join('')}</div>
  <h2 class="sec">${admin ? 'In progress' : 'Your <span class="bl">projects</span>'} <button class="more" data-v2="projects">See all</button></h2>
  ${(() => { const list = [...doing, ...reqs, ...review].sort((a, b) => b.updated - a.updated).slice(0, 8); return list.length ? `<div class="tiles row">${list.map(tileHtml).join('')}</div>` : `<div class="empty">No projects yet.${!admin ? `<br><button class="btn brand" data-new2>${ic('plus')}Start your first request</button>` : ''}</div>` })()}
  ${msgs.length ? `<h2 class="sec">Latest messages <button class="more" data-v2="inbox">Inbox</button></h2><div class="feed">${msgs.map(x => `<button class="ev" data-open="${x.k.id}">${avatar(x.by)}<span class="tx"><p><b>${h(x.by === myName() ? 'You' : x.by)}</b> on ${h(x.k.title)}</p><q>${h(x.text)}</q><small>${ago(x.at)}</small></span></button>`).join('')}</div>` : ''}
  ${!admin ? `<h2 class="sec">Your brand kit <button class="more" data-v2="brand">Open</button></h2>${kitTeaser()}` : ''}`;
  wireCommon(m);
  $$('[data-go]', m).forEach(b => b.onclick = () => { F.s = b.dataset.go; goView('projects') });
  $('[data-people]', m) && ($('[data-people]', m).onclick = peopleSheet);
}
function askHtml(k) {
  const img = coverOf(k), ver = k.ver || 0;
  return `<div class="ask"><button class="th" data-open="${k.id}" style="${img ? `background-image:url('${thumb(img)}')` : ''}" aria-label="Open ${h(k.title)}">${img ? '' : ic(k.type || 'other')}</button><div class="tx"><b>${ic('check')}${ver ? `Version ${ver} is ready` : 'Ready for your review'}</b><small>${h(k.title)} · ${TYPES[k.type] || 'Project'}</small>
  <div class="acts">${me.role === 'admin' ? `<button class="btn sm" data-open="${k.id}">Open</button>` : `<button class="btn brand sm" data-approve="${k.id}">Approve</button><button class="btn sm" data-changes="${k.id}">Request changes</button>`}</div></div></div>`;
}
function kitTeaser() {
  const k = B.kit || {}; const cols = (k.colors || []).slice(0, 6);
  return `<button class="panel" data-v2="brand" style="display:flex;align-items:center;gap:16px;width:100%;text-align:left"><span class="kitlogo" style="width:88px;aspect-ratio:1;flex:none">${B.client.logo ? `<img src="${fileUrl(B.client.logo)}" alt="">` : `<b style="font-size:28px">${h(initials(B.client.name))}</b>`}</span><span style="flex:1"><b style="display:block">Logos, colours and fonts</b><small style="color:var(--dim)">${(k.files || []).length} file${(k.files || []).length === 1 ? '' : 's'} · ${cols.length ? '' : 'Nate will add your colours'}</small><span style="display:flex;gap:4px;margin-top:8px">${cols.map(c => `<i style="width:22px;height:22px;border-radius:50%;background:${c.hex};box-shadow:inset 0 0 0 1px #0000001a"></i>`).join('')}</span></span>${ic('right')}</button>`;
}

// ---------- project tiles
const coverOf = k => k.files.find(f => f.p === k.cover) || [...k.files].reverse().find(f => f.work && hasThumb(f)) || (k.files.find(hasThumb) || null);
function tileHtml(k) {
  const img = coverOf(k), its = k.items || [], dn = its.filter(i => i.done).length, d = k.status !== 'done' && k.due ? dueText(k.due) : '', late = k.status !== 'done' && k.due && dueIn(k.due) < 2;
  const people = [...new Set(['Nate', k.by, ...k.comments.filter(c => !c.sys).map(c => c.by)])].slice(0, 3);
  return `<button class="tile" data-open="${k.id}" data-id="${k.id}" draggable="${me.role === 'admin'}">
  <div class="cover ${img ? '' : 'gen'}" ${img ? `style="background-image:url('${thumb(img)}')"` : ''}>${img ? '' : `${ic(k.type || 'other')}<span>${h(k.title)}</span>`}</div>
  ${unread(k) ? '<span class="dot">New</span>' : ''}
  <div class="body"><h3>${h(k.title)}</h3><span class="sub">${TYPES[k.type] || 'Project'}${d ? ` · <span style="${late ? 'color:#c2310c;font-weight:600' : ''}">Due ${d.toLowerCase() === 'today' || d.toLowerCase() === 'tomorrow' ? d.toLowerCase() : d}</span>` : ''}${k.priority === 'high' ? ' · <b style="color:#c2310c">Rush</b>' : ''}</span>
  ${its.length ? `<div class="prog"><span class="track" style="--w:${Math.round(dn / its.length * 100)}%"><i></i></span>${dn}/${its.length}</div>` : ''}
  <div class="foot"><span class="pill" data-s="${k.status}"><i></i>${label(k.status)}</span><span class="avs">${people.map(p => avatar(p)).join('')}</span></div></div></button>`;
}

// ---------- projects
function projects(m) {
  const admin = me.role === 'admin', cards = B.cards;
  const types = [...new Set(cards.map(k => k.type || 'other'))];
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${h(B.client.name)}</p><h1 class="big">${admin ? 'All' : 'Your'} <span class="bl">projects</span></h1></div><button class="btn brand" data-new2>${ic('plus')}New request</button></div>
  <div class="tools"><label class="search">${ic('search')}<input type="search" placeholder="Search projects" value="${h(F.q)}" aria-label="Search projects"></label>
  <div class="viewtog" role="group" aria-label="Layout"><button data-l="tiles" aria-label="Grid">${ic('grid')}</button><button data-l="board" aria-label="Board">${ic('cols')}</button></div>
  <div class="chips st">${[['all', 'All', cards.filter(k => k.status !== 'done').length], ...['review', 'doing', 'req', 'done'].map(s => [s, label(s), cards.filter(k => k.status === s).length])].map(([s, l, n]) => `<button class="chip ${F.s === s ? 'on' : ''}" data-s="${s}" data-f="${s}">${s !== 'all' ? '<i></i>' : ''}${l} <em>${n}</em></button>`).join('')}
  ${types.length > 1 ? `<span style="width:1px;background:var(--line);margin:4px 2px;flex:none"></span>` + types.map(t => `<button class="chip ty ${F.t === t ? 'on' : ''}" data-t="${t}">${ic(t)}${TYPES[t]}</button>`).join('') : ''}</div></div><div class="pbody"></div>`;
  const draw = () => {
    const q = F.q.toLowerCase(), list = cards.filter(k => (F.s === 'all' ? k.status !== 'done' : k.status === F.s) && (F.t === 'all' || (k.type || 'other') === F.t) && (!q || (k.title + ' ' + k.body + ' ' + (k.items || []).map(i => i.text).join(' ')).toLowerCase().includes(q)))
      .sort((a, b) => ORDER.indexOf(a.status) === ORDER.indexOf(b.status) ? b.updated - a.updated : (a.status === 'review' ? -1 : b.status === 'review' ? 1 : b.updated - a.updated));
    const pb = $('.pbody', m), board = F.layout === 'board' && innerWidth >= 900;
    if (board) {
      const all = cards.filter(k => (F.t === 'all' || (k.type || 'other') === F.t) && (!q || (k.title + ' ' + k.body).toLowerCase().includes(q)));
      pb.innerHTML = `<div class="kan">${ORDER.map(s => { const l = all.filter(k => k.status === s).sort((a, b) => b.updated - a.updated).slice(0, s === 'done' ? 12 : 99); return `<section class="col" data-s="${s}"><h4><i></i>${label(s)} <em>${all.filter(k => k.status === s).length}</em></h4>${l.map(k => { const img = coverOf(k); return `<button class="kcard" data-open="${k.id}" data-id="${k.id}" draggable="${admin}">${img ? `<span class="th" style="background-image:url('${thumb(img)}')"></span>` : ''}<b>${h(k.title)}</b><small>${TYPES[k.type] || 'Project'}${k.due && s !== 'done' ? ' · ' + dueText(k.due) : ''}${k.comments.filter(c => !c.sys).length ? ' · ' + k.comments.filter(c => !c.sys).length + ' messages' : ''}</small></button>` }).join('') || '<div class="empty" style="padding:20px">Nothing here</div>'}</section>` }).join('')}</div>`;
      if (admin) { $$('[draggable=true]', pb).forEach(dragOn); $$('.col', pb).forEach(dropOn) }
    } else pb.innerHTML = list.length ? `<div class="tiles">${list.map(tileHtml).join('')}</div>` : `<div class="empty">${q || F.t !== 'all' ? 'Nothing matches that.' : F.s === 'review' ? (admin ? 'Nothing out for review.' : 'Nothing waiting on you. Nice.') : F.s === 'done' ? 'Finished projects show up here.' : 'No projects here yet.'}${!q && F.s === 'all' ? `<br><button class="btn brand" data-new2>${ic('plus')}New request</button>` : ''}</div>`;
    wireCommon(pb); $$('.viewtog button', m).forEach(b => b.classList.toggle('on', b.dataset.l === F.layout)); $('.chips.st', m).style.display = board ? 'none' : '';
  };
  const inp = $('.search input', m); let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { F.q = inp.value.trim(); draw() }, 120) };
  $$('[data-f]', m).forEach(b => b.onclick = () => { F.s = b.dataset.f; $$('[data-f]', m).forEach(x => x.classList.toggle('on', x === b)); draw() });
  $$('.chip.ty', m).forEach(b => b.onclick = () => { F.t = F.t === b.dataset.t ? 'all' : b.dataset.t; $$('.chip.ty', m).forEach(x => x.classList.toggle('on', x.dataset.t === F.t)); draw() });
  $$('.viewtog button', m).forEach(b => b.onclick = () => { F.layout = b.dataset.l; store.set('layout', F.layout); draw() });
  wireCommon(m); draw();
}

// drag between columns on the board (Nate, on a computer)
let dragging = null;
function dragOn(el) { el.addEventListener('dragstart', e => { dragging = el.dataset.id; el.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragging) }); el.addEventListener('dragend', () => { el.classList.remove('drag'); $$('.col').forEach(c => c.classList.remove('drop')); dragging = null }) }
function dropOn(col) {
  col.addEventListener('dragover', e => { if (!dragging) return; e.preventDefault(); col.classList.add('drop') });
  col.addEventListener('dragleave', e => { if (!col.contains(e.relatedTarget)) col.classList.remove('drop') });
  col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('drop'); const k = B.cards.find(x => x.id === (e.dataTransfer.getData('text/plain') || dragging)); if (k && k.status !== col.dataset.s) move(k, col.dataset.s) });
}
async function move(k, s) {
  const was = k.status; k.status = s; k.updated = Date.now(); render(); if (openId === k.id) refreshDetail(); buzz(8);
  try { const r = await api('update', { client: cid, id: k.id, patch: { status: s } }); swap(r.card); toast(me.role === 'admin' ? `Moved to ${label(s)}` : s === 'done' ? 'Approved. Thank you!' : 'Sent back to Nate') } catch (e) { k.status = was; render(); toast(e.message) }
}
const swap = card => { const i = B.cards.findIndex(c => c.id === card.id); if (i >= 0) B.cards[i] = card; else B.cards.unshift(card); render(); if (openId === card.id) refreshDetail() };

// shared buttons inside any view
function wireCommon(root) {
  $$('[data-open]', root).forEach(b => b.onclick = e => { e.stopPropagation(); openCard(b.dataset.open) });
  $$('[data-v2]', root).forEach(b => b.onclick = () => goView(b.dataset.v2));
  $$('[data-new2]', root).forEach(b => b.onclick = e => newRequest(e.currentTarget));
  $$('[data-approve]', root).forEach(b => b.onclick = () => { const k = B.cards.find(x => x.id === b.dataset.approve); if (k) { move(k, 'done'); buzz([10, 40, 10]) } });
  $$('[data-changes]', root).forEach(b => b.onclick = () => { openCard(b.dataset.changes, { changes: true }) });
}

// ---------- files
function filesView(m) {
  const admin = me.role === 'admin', all = B.cards.flatMap(k => k.files.map(f => ({ ...f, k })));
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${h(B.client.name)}</p><h1 class="big">Every <span class="bl">file</span></h1></div></div>
  <div class="tools"><label class="search">${ic('search')}<input type="search" placeholder="Search files" aria-label="Search files"></label><div class="chips">${[['all', 'All'], ['work', 'From Nate'], ['refs', admin ? 'From client' : 'Your uploads'], ['img', 'Images']].map(([v, l]) => `<button class="chip ${F.files === v ? 'on' : ''}" data-ff="${v}">${l}</button>`).join('')}</div></div><div class="fb"></div>`;
  const draw = () => {
    const q = ($('.search input', m).value || '').toLowerCase();
    const list = all.filter(f => (F.files === 'all' || (F.files === 'work' ? f.work : F.files === 'refs' ? !f.work : hasThumb(f))) && (!q || (f.name + ' ' + f.k.title).toLowerCase().includes(q)));
    const groups = new Map(); list.sort((a, b) => b.at - a.at).forEach(f => { if (!groups.has(f.k.id)) groups.set(f.k.id, []); groups.get(f.k.id).push(f) });
    $('.fb', m).innerHTML = groups.size ? [...groups.values()].map(g => `<section class="fgroup"><h3><button data-open="${g[0].k.id}">${h(g[0].k.title)}</button><small>${g.length} file${g.length > 1 ? 's' : ''}</small></h3><div class="files bigfiles">${g.map(f => fileHtml(f, { badge: f.work && f.v ? 'V' + f.v : '' })).join('')}</div></section>`).join('') : `<div class="empty">${all.length ? 'Nothing matches that.' : 'Files from your projects collect here.'}</div>`;
    wireCommon($('.fb', m)); $$('.fgroup', m).forEach(g => wireFiles(g, null, list));
  };
  $('.search input', m).oninput = draw; $$('[data-ff]', m).forEach(b => b.onclick = () => { F.files = b.dataset.ff; $$('[data-ff]', m).forEach(x => x.classList.toggle('on', x === b)); draw() });
  draw();
}

// ---------- notifications, like Asana: an inbox on the server, plus push to this phone or computer
async function loadNotes() { try { const r = await api('notes'); NOTES = r; badges(); if (navigator.setAppBadge) navigator.setAppBadge(r.unread).catch(() => {}); if (view === 'inbox' && !$('main')?.contains(document.activeElement)) render() } catch {} }
const b64u = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)) };
async function checkPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { pushState = isIOS && !standalone() ? 'ios' : 'none'; return }
  try { const reg = await navigator.serviceWorker.register('/client/sw.js', { scope: '/client/' }); const sub = await reg.pushManager.getSubscription();
    pushState = Notification.permission === 'denied' ? 'denied' : sub && NOTES.prefs?.push !== false ? 'on' : 'off';
    if (sub && pushState === 'on') api('subscribe', { sub: sub.toJSON() }).catch(() => {}); // keeps this device on file
  } catch { pushState = 'none' }
}
async function enablePush() {
  if (pushState === 'ios') return toast('On iPhone, add the portal to your Home Screen first, then open it from there.');
  if (pushState === 'none') return toast('This browser can’t show notifications.');
  try {
    const reg = await navigator.serviceWorker.register('/client/sw.js', { scope: '/client/' }); await navigator.serviceWorker.ready;
    if (await Notification.requestPermission() !== 'granted') { pushState = 'denied'; render(); return toast('Notifications are blocked. Allow them for this site in your settings.') }
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(NOTES.key) });
    await api('subscribe', { sub: sub.toJSON() }); NOTES.prefs.push = true; pushState = 'on'; toast('Notifications are on'); buzz(10); render(); api('testPush').catch(() => {});
  } catch (e) { toast('Couldn’t turn on notifications. ' + (e.message || '')) }
}
async function disablePush() {
  try { const reg = await navigator.serviceWorker.getRegistration('/client/'), sub = await reg?.pushManager.getSubscription(); if (sub) { await api('unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe() } } catch {}
  pushState = 'off'; render(); toast('Notifications off on this device');
}
const pushCard = (dismiss) => pushState === 'on' || pushState === 'none' ? '' : `<div class="notice">${ic('chat')}<span><b>${pushState === 'denied' ? 'Notifications are blocked' : 'Get notified on this device'}</b><small>${pushState === 'ios' ? 'On iPhone, tap Share in Safari, then Add to Home Screen. Open the portal from there to turn on notifications.' : pushState === 'denied' ? 'Allow notifications for this site in your browser or phone settings, then come back.' : 'New requests, messages, mentions and approvals, even when the portal is closed.'}</small></span>${pushState === 'off' ? `<button class="btn sm brand" data-pushon>Turn on</button>` : ''}${dismiss ? `<button class="ic" data-pushno aria-label="Not now">${ic('x')}</button>` : ''}</div>`;
const NOTE_IC = { mention: 'user', request: 'pluscirc', comment: 'chat', version: 'clip', review: 'star', approved: 'check', status: 'round', reaction: 'smile', join: 'users', test: 'check' };
const NOTE_S = { request: 'req', review: 'review', approved: 'done', status: 'doing', version: 'doing', join: 'done' };
async function openNote(n) {
  if (!n.read) { n.read = true; NOTES.unread = Math.max(0, NOTES.unread - 1); badges(); if (navigator.setAppBadge) navigator.setAppBadge(NOTES.unread).catch(() => {}); api('readNotes', { ids: [n.id] }).catch(() => {}) }
  if (me.role === 'admin' && n.cid !== cid) { cid = n.cid; history.replaceState(null, '', '/client/' + n.slug + location.hash); await load(false) }
  if (n.type === 'join') return me.role === 'admin' && peopleSheet();
  if (n.card) { if (!B.cards.some(k => k.id === n.card)) return toast('That project was removed.'); openCard(n.card) }
}
// open a project (or the people list) straight from a notification link
function openFromLink(url) {
  const u = new URL(url, location.href), op = u.searchParams.get('open'), pe = u.searchParams.get('people'), sl = decodeURIComponent(u.pathname.split('/client/')[1] || '').replace(/\/.*/, '');
  const go = async () => { if (me.role === 'admin' && sl && B.client?.slug !== sl) { const c = me.clients.find(c => c.slug === sl); if (c) { cid = c.id; history.replaceState(null, '', '/client/' + sl + location.hash); await load(false) } } if (op && B.cards.some(k => k.id === op)) openCard(op); else if (pe && me.role === 'admin') peopleSheet() };
  if (op || pe) go();
}
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.open && me) { openFromLink(e.data.open); loadNotes() } });

// ---------- inbox
function events() {
  return B.cards.flatMap(k => [{ k, by: k.by, at: k.created, kind: 'new' }, ...k.comments.map(c => ({ k, by: c.by, at: c.at, kind: c.sys ? 'sys' : 'msg', c }))]).sort((a, b) => b.at - a.at).slice(0, 120);
}
function inbox(m) {
  const admin = me.role === 'admin', f = store.get('nf', 'all'); let day = '';
  const list = NOTES.items.filter(n => f === 'unread' ? !n.read : f === 'mentions' ? n.type === 'mention' : true);
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${admin ? 'All clients' : h(B.client?.name || '')}</p><h1 class="big"><span class="bl">Inbox</span></h1><p class="lead">New requests, messages, mentions and approvals.</p></div>${NOTES.unread ? `<button class="btn sm" data-readall>${ic('check')}Mark all read</button>` : ''}</div>
  ${pushCard()}<div class="seg nf">${[['all', 'All'], ['unread', `Unread${NOTES.unread ? ' ' + NOTES.unread : ''}`], ['mentions', 'Mentions']].map(([v, l]) => `<button data-nf="${v}" class="${f === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="feed">${list.map(n => {
    const d = new Date(n.at), dk = d.toDateString(), lbl = dk === new Date().toDateString() ? 'Today' : dk === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const head = dk !== day ? (day = dk, `<div class="day">${lbl}</div>`) : '';
    return head + `<button class="ev ${n.read ? '' : 'new'} ${n.type === 'mention' ? 'men' : ''}" data-note="${n.id}"><span class="av sys" data-s="${NOTE_S[n.type] || 'req'}">${ic(NOTE_IC[n.type] || 'chat')}</span><span class="tx"><p>${h(n.head)}</p>${n.text ? `<q>${atify(h(n.text))}</q>` : ''}<small>${admin ? h(n.cname) + ' · ' : ''}${ago(n.at)}</small></span></button>`;
  }).join('') || `<div class="empty">${f === 'unread' ? 'You’re all caught up.' : f === 'mentions' ? 'When someone @mentions you, it shows up here.' : 'Nothing yet. New requests, messages and approvals land here.'}</div>`}</div>`;
  $$('[data-note]', m).forEach(b => b.onclick = () => openNote(NOTES.items.find(n => n.id === b.dataset.note)));
  $$('[data-nf]', m).forEach(b => b.onclick = () => { store.set('nf', b.dataset.nf); render() });
  $('[data-readall]', m) && ($('[data-readall]', m).onclick = async () => { NOTES.items.forEach(n => n.read = true); NOTES.unread = 0; render(); if (navigator.setAppBadge) navigator.setAppBadge(0).catch(() => {}); api('readNotes', { all: true }).catch(() => {}) });
  $('[data-pushon]', m) && ($('[data-pushon]', m).onclick = enablePush);
  setTimeout(badges, 50);
}
function oldInbox(m) {
  const evs = events(), last = inboxSeen(); let day = '';
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${h(B.client.name)}</p><h1 class="big"><span class="bl">Inbox</span></h1><p class="lead">Every message, upload and status change, newest first.</p></div></div>
  <div class="feed">${evs.map(e => {
    const d = new Date(e.at), dk = d.toDateString(), lbl = dk === new Date().toDateString() ? 'Today' : dk === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const head = dk !== day ? (day = dk, `<div class="day">${lbl}</div>`) : '';
    const who = e.by === myName() ? 'You' : h(e.by), fs = e.c?.files?.map(p => e.k.files.find(f => f.p === p)).filter(f => f && hasThumb(f)) || [];
    const text = e.kind === 'new' ? `<p><b>${who}</b> requested <b>${h(e.k.title)}</b></p>` : e.kind === 'sys' ? `<p><b>${who}</b> ${h(e.c.text)} · <b>${h(e.k.title)}</b></p>` : `<p><b>${who}</b> ${e.c.files?.length && !e.c.text ? 'shared files on' : 'on'} <b>${h(e.k.title)}</b></p>${e.c.text ? `<q>${h(e.c.text)}</q>` : ''}`;
    const st = e.kind === 'sys' ? e.c.text.match(/review|approved|complete|started|changes|back/) : null;
    return head + `<button class="ev ${e.at > last && e.by !== myName() ? 'new' : ''}" data-open="${e.k.id}">${e.kind === 'sys' ? `<span class="av sys" data-s="${e.k.status}">${ic(/approved|complete/.test(e.c.text) ? 'check' : /review/.test(e.c.text) ? 'star' : 'round')}</span>` : avatar(e.by)}<span class="tx">${text}${fs.length ? `<span class="th">${fs.slice(0, 4).map(f => `<span style="background-image:url('${thumb(f)}')"></span>`).join('')}</span>` : ''}<small>${ago(e.at)}</small></span></button>`;
  }).join('') || '<div class="empty">Nothing yet. Messages and updates land here.</div>'}</div>`;
  wireCommon(m); store.set('inbox:' + cid, Date.now()); setTimeout(badges, 50);
}

// ---------- brand kit
function brandView(m) {
  const k = B.kit || {}, admin = me.role === 'admin', c = B.client;
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${h(c.name)}</p><h1 class="big">Brand <span class="bl">kit</span></h1><p class="lead">${admin ? 'What you keep on file for this client. They can see and download all of it.' : 'Your logos, colours and fonts in one place. Tap a colour to copy it.'}</p></div>${admin ? `<button class="btn" data-editkit style="display:inline-flex">${ic('edit')}Edit kit</button>` : ''}</div>
  <div class="kit">
    <section class="panel"><h3>Logo</h3><div class="kitlogo">${c.logo ? `<img src="${fileUrl(c.logo)}" alt="${h(c.name)} logo">` : `<b>${h(initials(c.name))}</b>`}</div>${c.logo ? `<a class="btn sm" style="margin-top:12px" href="${fileUrl(c.logo, { n: c.name + ' logo', dl: 1 })}">${ic('dl')}Download</a>` : ''}</section>
    <section class="panel"><h3>Colours</h3>${(k.colors || []).length ? `<div class="swatch">${k.colors.map(x => `<button class="sw" data-hex="${x.hex}" style="--h:${x.hex}"><i></i><span><b>${h(x.name || 'Colour')}</b>${x.hex.toUpperCase()}</span></button>`).join('')}</div>` : `<p class="muted">${admin ? 'Add the brand colours with Edit kit.' : 'Nate will add your colours here.'}</p>`}</section>
    <section class="panel"><h3>Fonts</h3>${(k.fonts || []).length ? k.fonts.map(f => `<div class="fontrow"><b>${h(f.name)}</b><span>${h(f.use || '')}</span></div>`).join('') : `<p class="muted">${admin ? 'List the fonts with Edit kit.' : 'Nate will list your fonts here.'}</p>`}</section>
    <section class="panel"><h3>Notes</h3>${k.notes ? `<p class="notes">${h(k.notes)}</p>` : `<p class="muted">${admin ? 'Voice, do’s and don’ts, anything worth remembering.' : 'Nothing yet.'}</p>`}</section>
    <section class="panel wide"><h3>Brand files <small style="color:var(--faint);font-weight:500">${(k.files || []).length}</small></h3>${(k.files || []).length ? `<div class="files bigfiles">${k.files.map(f => fileHtml(f, { noX: !admin })).join('')}</div>` : `<p class="muted">${admin ? 'Upload logo packs, fonts and guides with Edit kit.' : 'Logo packs and guides from Nate will show up here.'}</p>`}</section>
  </div>`;
  $$('[data-hex]', m).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.hex.toUpperCase()); toast(`Copied ${b.dataset.hex.toUpperCase()}`); buzz(6) } catch {} });
  $('[data-editkit]', m) && ($('[data-editkit]', m).onclick = editKit);
  wireFiles(m, null, (k.files || []).map(f => ({ ...f })), { kit: true });
}
function editKit() {
  const k = structuredClone(B.kit || {}); k.colors ||= []; k.fonts ||= []; k.files ||= [];
  if (!k.colors.length) k.colors.push({ name: 'Primary', hex: B.client.color || '#000000' });
  const s = sheet({ title: 'Edit brand kit', full: true, body: `<div class="kitedit"><label class="l">Colours</label><div class="cl"></div><button class="btn sm ghost addc">${ic('plus')}Add a colour</button>
  <label class="l">Fonts</label><div class="fl"></div><button class="btn sm ghost addf">${ic('plus')}Add a font</button>
  <label class="l" for="kn">Notes</label><textarea class="f" id="kn" placeholder="Voice, do’s and don’ts, where things live">${h(k.notes || '')}</textarea>
  <label class="l">Brand files</label><div class="drop kd" tabindex="0" role="button">${ic('clip')}<span>Add logo packs, fonts or guides</span></div><div class="files kq" style="margin-top:8px" hidden></div><div class="files kf" style="margin-top:8px"></div></div>`, foot: `<button class="btn brand" style="width:100%">Save kit</button>` });
  const cl = $('.cl', s.el), fl = $('.fl', s.el), q = queue($('.kq', s.el), 'kit');
  const drawC = () => { cl.innerHTML = k.colors.map((c, i) => `<div class="row2" data-i="${i}"><input class="f" value="${h(c.name)}" placeholder="Name" data-k="name"><input type="color" value="${c.hex}" data-k="hex"><input class="f" value="${c.hex.toUpperCase()}" data-k="hex2" maxlength="7"><button class="ic del" aria-label="Remove">${ic('trash')}</button></div>`).join(''); $$('.row2', cl).forEach(r => { const i = +r.dataset.i; $('[data-k=name]', r).oninput = e => k.colors[i].name = e.target.value; $('[data-k=hex]', r).oninput = e => { k.colors[i].hex = e.target.value; $('[data-k=hex2]', r).value = e.target.value.toUpperCase() }; $('[data-k=hex2]', r).oninput = e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { k.colors[i].hex = e.target.value; $('[data-k=hex]', r).value = e.target.value } }; $('.del', r).onclick = () => { k.colors.splice(i, 1); drawC() } }) };
  const drawF = () => { fl.innerHTML = k.fonts.map((f, i) => `<div class="row3" data-i="${i}"><input class="f" value="${h(f.name)}" placeholder="Font name" data-k="name"><input class="f" value="${h(f.use || '')}" placeholder="Used for" data-k="use"><button class="ic del" aria-label="Remove">${ic('trash')}</button></div>`).join(''); $$('.row3', fl).forEach(r => { const i = +r.dataset.i; $$('input', r).forEach(x => x.oninput = () => k.fonts[i][x.dataset.k] = x.value); $('.del', r).onclick = () => { k.fonts.splice(i, 1); drawF() } }) };
  const drawK = () => { $('.kf', s.el).innerHTML = k.files.map(f => fileHtml(f)).join(''); $$('.kf .x', s.el).forEach(x => x.onclick = e => { e.stopPropagation(); const p = x.closest('.file').dataset.p; k.files = k.files.filter(f => f.p !== p); drawK() }) };
  drawC(); drawF(); drawK();
  $('.addc', s.el).onclick = () => { k.colors.push({ name: '', hex: '#888888' }); drawC() }; $('.addf', s.el).onclick = () => { k.fonts.push({ name: '', use: '' }); drawF(); $$('.row3 input', fl).at(-2).focus() };
  const kd = $('.kd', s.el); kd.onclick = async () => q.add(await picker()); dropFiles(kd, fs => q.add(fs));
  $('.sh-foot .btn', s.el).onclick = async () => {
    const b = $('.sh-foot .btn', s.el); b.disabled = true; b.textContent = q.busy() ? 'Uploading…' : 'Saving…';
    try { const added = await q.all(); const r = await api('kit', { client: cid, kit: { colors: k.colors, fonts: k.fonts, notes: $('#kn', s.el).value, files: [...k.files, ...added] } }); B.kit = r.kit; s.close(); render(); toast('Brand kit saved') } catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Save kit' }
  };
}

// ---------- Nate: every client at once
async function overview(m) {
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">Nate Goyco studio</p><h1 class="big">All <span class="bl">clients</span></h1><p class="lead">Everything in motion, across every portal.</p></div><button class="btn brand" data-addc style="display:inline-flex">${ic('plus')}Add a client</button></div><div class="ovb"><div class="ov">${'<div class="skel"></div>'.repeat(3)}</div></div>`;
  $('[data-addc]', m).onclick = () => editClient();
  try { OV = await api('overview') } catch (e) { toast(e.message); return }
  if (view !== 'overview') return;
  const all = OV.clients.flatMap(c => c.cards.map(k => ({ ...k, c }))), live = all.filter(k => k.status !== 'done');
  const soon = live.filter(k => k.due && dueIn(k.due) <= 7).sort((a, b) => a.due.localeCompare(b.due));
  const fresh = live.filter(k => k.status === 'req').sort((a, b) => b.created - a.created);
  const row = (k, own) => `<button class="ovr" data-s="${k.status}" data-c="${k.c.id}" data-k="${k.id}"><i></i><b>${h(k.title)}</b>${own ? '' : `<span>${h(k.c.name)}</span>`}${k.due ? `<span class="${dueIn(k.due) < 2 ? 'soon' : ''}">${dueText(k.due)}</span>` : ''}</button>`;
  $('.ovb', m).innerHTML = `<div class="stats" style="margin-top:0">${[['doing', live.filter(k => k.status === 'doing').length, 'In progress'], ['review', live.filter(k => k.status === 'review').length, 'With clients'], ['req', fresh.length, 'New requests'], ['', OV.clients.length, 'Clients']].map(([s, n, l]) => `<div class="stat" data-s="${s}"><b>${n}</b><span>${s ? '<i></i>' : ''}${l}</span></div>`).join('')}</div>
  ${soon.length ? `<h2 class="sec">Due this week <small>${soon.length}</small></h2><div class="panel" style="padding:8px">${soon.map(row).join('')}</div>` : ''}
  ${fresh.length ? `<h2 class="sec">New requests <small>${fresh.length}</small></h2><div class="panel" style="padding:8px">${fresh.slice(0, 8).map(row).join('')}</div>` : ''}
  <h2 class="sec">Clients</h2><div class="ov">${OV.clients.map(c => { const n = s => c.cards.filter(k => k.status === s).length, tot = c.cards.length || 1, act = c.cards.filter(k => k.status !== 'done').sort((a, b) => b.updated - a.updated).slice(0, 4);
    return `<article class="ovc" style="--b:${c.color}"><header><span class="lg">${logoHtml(c)}</span><span><b>${h(c.name)}</b><small>${c.cards.filter(k => k.status !== 'done').length} active · ${n('done')} done</small></span><button class="btn sm" data-c="${c.id}">Open</button></header>
    <div class="bar4">${ORDER.map(s => n(s) ? `<i data-s="${s}" style="flex:${n(s) / tot}"></i>` : '').join('')}</div>
    <div>${act.map(k => row({ ...k, c }, true)).join('') || '<p class="muted" style="padding:8px">Nothing active.</p>'}</div></article>` }).join('') || '<div class="empty">Add your first client to get started.</div>'}</div>`;
  $$('[data-c]', m).forEach(b => b.onclick = async () => { await go(b.dataset.c, b.dataset.k ? 'projects' : 'home'); if (b.dataset.k) openCard(b.dataset.k) });
}

// ---------- sheets
let sheetStack = [];
function sheet({ title, body, foot, full, onClose, cls = '', from }) {
  const grow = from && innerWidth >= 900 && motion() && from.getBoundingClientRect().width > 0; if (from && innerWidth >= 900) cls += ' center';
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const el = document.createElement('section'); el.className = 'sheet ' + (full ? 'full ' : '') + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title || 'Details');
  el.innerHTML = `<div class="grab"></div><div class="sh-head"><h2>${h(title || '')}</h2><button class="ic close" aria-label="Close">${ic('x')}</button></div><div class="sh-body">${body || ''}</div>${foot ? `<div class="sh-foot">${foot}</div>` : ''}`;
  document.body.append(scrim, el); const prev = document.activeElement;
  el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 1400);
  // a centred window on a computer opens the same way as the Start a project window on nategoyco.com
  if (grow) { el.classList.add('on'); requestAnimationFrame(() => scrim.classList.add('on')) }
  else requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('on'); el.classList.add('on') }));
  const S0 = { el };
  const close = () => { if (!el.classList.contains('on') || el.dataset.closing) return; el.dataset.closing = 1; scrim.classList.remove('on'); sheetStack = sheetStack.filter(x => x !== S0);
    if (grow) { el.classList.add('shut'); setTimeout(() => { scrim.remove(); el.remove() }, 260) } else { el.classList.remove('on'); el.style.transform = ''; setTimeout(() => { scrim.remove(); el.remove() }, 450) } onClose?.(); prev?.focus?.({ preventScroll: true }); if (!sheetStack.length) document.documentElement.style.overflow = '' };
  S0.close = close; S0.hardClose = close;
  scrim.onclick = () => S0.close(); $('.close', el).onclick = () => S0.close(); document.documentElement.style.overflow = 'hidden';
  // pull down to close on phones
  let y0 = null, dy = 0; const start = e => { y0 = e.touches[0].clientY; dy = 0; el.style.transition = 'none' };
  $('.grab', el).addEventListener('touchstart', start, { passive: true }); $('.sh-head', el).addEventListener('touchstart', e => { if (!e.target.closest('button')) start(e) }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); el.style.transform = `translateY(${dy}px)` }, { passive: true });
  el.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; el.style.transition = ''; if (dy > 110) S0.close(); else el.style.transform = '' });
  sheetStack.push(S0); return S0;
}
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('.viewer')) $('.viewer').remove(); else if ($('.menu')) $('.menu').remove(); else sheetStack.at(-1)?.close() });

function menu(anchor, items, cls = '') {
  $('.menu')?.remove(); const m = document.createElement('div'); m.className = 'menu ' + cls; m.setAttribute('role', 'menu');
  items.filter(Boolean).forEach(it => { if (typeof it === 'string') { m.insertAdjacentHTML('beforeend', it); return } const [icon, lbl, fn, c2] = it; const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); b.className = c2 || ''; b.innerHTML = (icon && icon.startsWith('<') ? icon : icon ? ic(icon) : '') + `<span>${lbl}</span>`; b.onclick = () => { m.remove(); fn() }; m.append(b) });
  document.body.append(m); const r = anchor.getBoundingClientRect(), w = m.offsetWidth, hh = m.offsetHeight;
  const top = r.bottom + 6 + hh > innerHeight - 10 ? Math.max(10, r.top - hh - 6) : r.bottom + 6; m.style.top = top + 'px'; m.style.left = Math.max(10, Math.min(r.left, innerWidth - w - 10)) + 'px';
  setTimeout(() => addEventListener('pointerdown', function off(e) { if (!m.contains(e.target)) { m.remove(); removeEventListener('pointerdown', off) } }), 0);
  m.querySelector('button')?.focus({ preventScroll: true });
}
function switcher(anchor) {
  menu(anchor, [['layout', 'All clients', () => goView('overview')], '<hr>', ...me.clients.map(c => [`<span class="lg">${logoHtml(c)}</span>`, h(c.name), () => go(c.id), c.id === cid ? 'on' : '']), '<hr>', ['plus', 'Add a client', () => editClient()], ['users', 'Manage clients', () => openClients()]]);
}
async function go(id, v = 'home') {
  cid = id; openId = null; F = { ...F, q: '', s: 'all', t: 'all' }; view = v; const c = me.clients.find(c => c.id === id);
  if (c) { history.replaceState(null, '', '/client/' + c.slug + (v === 'home' ? '' : '#' + v)); setBrand(c); B = { cards: [], client: c, kit: {} } }
  $('main').innerHTML = `<div class="tiles">${'<div class="skel"></div>'.repeat(4)}</div>`; badges(); await load(true);
}

// ---------- uploads go straight from the browser to private storage
let blobLib; const lib = () => blobLib ||= import('/client/blob.js');
async function send(file, folder, onProgress, client = cid) {
  const { upload } = await lib(); const safe = file.name.replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-80) || 'file';
  const r = await upload(`portal/c/${client}/${folder}/${safe}`, file, { access: 'private', handleUploadUrl: '/api/portal?upload=1', contentType: file.type || undefined, multipart: file.size > 20e6, onUploadProgress: p => onProgress?.(p.percentage) });
  return { p: r.pathname, name: file.name, type: file.type, size: file.size };
}
function picker(multiple = true, accept = '') { return new Promise(y => { const i = document.createElement('input'); i.type = 'file'; i.multiple = multiple; if (accept) i.accept = accept; i.onchange = () => y([...i.files]); i.click() }) }
function queue(box) {
  const items = [];
  const add = files => files.forEach(file => {
    const it = { file, el: document.createElement('div') }; it.el.className = 'file up';
    const url = isImg({ type: file.type, name: file.name }) ? URL.createObjectURL(file) : null;
    it.el.innerHTML = `<div class="pv" ${url ? `style="background-image:url('${url}')"` : ''}>${url ? '' : ext(file.name)}</div><div class="bar"><i></i></div><div class="nm">${h(file.name)}</div><button class="x" aria-label="Remove">${ic('x')}</button>`;
    $('.x', it.el).onclick = () => { items.splice(items.indexOf(it), 1); it.el.remove(); box.hidden = !items.length; box.dispatchEvent(new Event('change')) };
    box.append(it.el); box.hidden = false; items.push(it);
    const pvP = previewFor(file); if (!url) pvP.then(pv => { if (pv) { const pe = $('.pv', it.el); pe.style.backgroundImage = `url('${fileUrl(pv)}')`; pe.textContent = '' } });
    it.done = Promise.all([send(file, 'f', p => it.el.style.setProperty('--p', p + '%')), pvP]).then(([r, pv]) => { $('.bar', it.el)?.remove(); return pv ? { ...r, pv } : r }).catch(e => { it.el.style.opacity = .4; toast('Couldn’t upload ' + file.name); throw e });
    box.dispatchEvent(new Event('change'));
  });
  return { add, items, all: async () => (await Promise.allSettled(items.map(i => i.done))).filter(r => r.status === 'fulfilled').map(r => r.value), clear: () => { items.length = 0; box.innerHTML = ''; box.hidden = true }, busy: () => items.length };
}
function dropFiles(el, fn) {
  el.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('over') } });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); el.classList.remove('over'); fn([...e.dataTransfer.files]) });
}

// ---------- new request
function newRequest(from) {
  if (!cid) return; const st = { type: null, items: [], priority: 'normal', due: '' };
  const friday = (() => { const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7)); return d })(), plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d };
  const s = sheet({ from: from || $('.newbig'), title: 'New request', full: true, body: `<form class="nr" autocomplete="off">
  <label class="l" style="margin-top:4px">What kind of project?</label><div class="types">${Object.entries(TYPES).map(([k, l]) => `<button type="button" data-type="${k}">${ic(k)}${l}</button>`).join('')}</div>
  <label class="l" for="nt">Give it a name</label><input class="f" id="nt" name="title" placeholder="Easter sermon series" maxlength="140" required enterkeyhint="next">
  <div class="deliv" hidden><label class="l">What do you need? <small>(tap all that apply)</small></label><div class="presets"></div></div>
  <div class="customs"><div class="checks" hidden style="margin-top:8px"></div><div class="addcheck" style="padding:8px 0 0"><input placeholder="Add something else you need" aria-label="Add a deliverable" enterkeyhint="done"><button type="button" class="btn sm">Add</button></div></div>
  <label class="l" for="nb">Details</label><textarea class="f" id="nb" name="body" placeholder="Wording, dates, sizes, the vibe you’re after" rows="4"></textarea>
  <label class="l">When do you need it?</label><div class="quick">${[['Friday', iso(friday)], ['Next week', iso(plus(7))], ['In 2 weeks', iso(plus(14))], ['No rush', '']].map(([l, v]) => `<button type="button" class="chip" data-due="${v}">${l}</button>`).join('')}<input type="date" class="f" name="due" style="width:auto;height:36px;padding:0 10px;border-radius:11px;font-size:14px" aria-label="Pick a date"></div>
  <label class="l">Priority</label><div class="seg pri">${[['low', 'Low'], ['normal', 'Normal'], ['high', 'Rush']].map(([v, l]) => `<button type="button" data-p="${v}" class="${v === 'normal' ? 'on' : ''}">${l}</button>`).join('')}</div>
  <label class="l">References <small>(optional)</small></label><div class="drop" tabindex="0" role="button">${ic('clip')}<span><b>Add photos or files</b><br>Examples, old designs, anything that helps</span></div><div class="files rq" style="margin-top:8px" hidden></div></form>`,
    foot: `<button class="btn brand" style="width:100%;height:52px">Send to Nate</button>` });
  const f = $('form', s.el), q = queue($('.rq', s.el)), btn = $('.sh-foot .btn', s.el), checks = $('.customs .checks', s.el);
  const drawItems = () => { checks.hidden = !st.items.length; checks.innerHTML = st.items.map((t, i) => `<label class="check"><input type="checkbox" checked disabled><span>${h(t)}</span><button type="button" class="ic rm" data-i="${i}" aria-label="Remove">${ic('x')}</button></label>`).join(''); $$('.rm', checks).forEach(b => b.onclick = e => { e.preventDefault(); const t = st.items[+b.dataset.i]; st.items.splice(+b.dataset.i, 1); drawItems(); $$('.presets button', s.el).forEach(x => x.dataset.t === t && x.classList.remove('on')) }) };
  $$('[data-type]', s.el).forEach(b => b.onclick = () => {
    st.type = b.dataset.type; $$('[data-type]', s.el).forEach(x => x.classList.toggle('on', x === b)); buzz(5);
    const ps = PRESETS[st.type] || []; $('.deliv', s.el).hidden = !ps.length;
    $('.presets', s.el).innerHTML = ps.map(p => `<button type="button" data-t="${h(p)}" class="${st.items.includes(p) ? 'on' : ''}">${ic('plus')}${h(p)}</button>`).join('');
    $$('.presets button', s.el).forEach(x => x.onclick = () => { const t = x.dataset.t, i = st.items.indexOf(t); if (i >= 0) st.items.splice(i, 1); else st.items.push(t); x.classList.toggle('on', i < 0); x.innerHTML = ic(i < 0 ? 'check' : 'plus') + h(t); drawItems(); buzz(4) });
    if (innerWidth >= 900) f.title.focus();
  });
  const addIn = $('.addcheck input', s.el), addIt = () => { const v = addIn.value.trim(); if (!v) return; st.items.push(v); addIn.value = ''; drawItems() };
  $('.addcheck .btn', s.el).onclick = addIt; addIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addIt() } };
  $$('[data-due]', s.el).forEach(b => b.onclick = () => { st.due = b.dataset.due; f.due.value = st.due; $$('[data-due]', s.el).forEach(x => x.classList.toggle('on', x === b)) });
  f.due.onchange = () => { st.due = f.due.value; $$('[data-due]', s.el).forEach(x => x.classList.remove('on')) };
  $$('[data-p]', s.el).forEach(b => b.onclick = () => { st.priority = b.dataset.p; $$('[data-p]', s.el).forEach(x => x.classList.toggle('on', x === b)) });
  const drop = $('.drop', s.el); drop.onclick = async () => q.add(await picker()); drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop.click() } }; dropFiles(drop, fs => q.add(fs));
  const submit = async () => {
    const title = f.title.value.trim(); if (!title) { f.title.focus(); toast('Give it a name first'); return }
    btn.disabled = true; btn.textContent = q.busy() ? 'Uploading files…' : 'Sending…';
    try { const files = await q.all(); const r = await api('create', { client: cid, title, body: f.body.value, due: st.due, type: st.type || 'other', priority: st.priority, items: st.items.map(t => ({ text: t })), files }); markSeen(r.card); swap(r.card); s.close(); toast(me.role === 'admin' ? 'Request added' : 'Sent! Nate will take it from here.'); buzz(14); if (view !== 'projects' && view !== 'home') goView('projects') }
    catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Send to Nate' }
  };
  btn.onclick = submit; f.onsubmit = e => { e.preventDefault(); submit() };
}

// ---------- one project
let detail = null;
function openCard(id, opt = {}) {
  const k = B.cards.find(c => c.id === id); if (!k) return; if (detail) detail.hardClose(); openId = id; markSeen(k);
  const admin = me.role === 'admin';
  const s = sheet({ title: (TYPES[k.type] || 'Project') + (k.type && k.type !== 'other' ? ' project' : ''), full: true, body: '<div class="dt"></div>', foot: `<div class="attach-row files" hidden></div>${admin ? '<label class="work-toggle"><input type="checkbox" checked> Files I attach here are finished work</label>' : ''}<form class="composer"><button type="button" class="ic att" aria-label="Attach files">${ic('clip')}</button><textarea rows="1" placeholder="${admin ? 'Reply, or attach work' : 'Message Nate'}" aria-label="Message" enterkeyhint="send"></textarea><button class="ic send" aria-label="Send" disabled>${ic('send')}</button></form>`, onClose: () => { openId = null; detail = null; render() } });
  detail = s; const box = $('.attach-row', s.el), q = queue(box), ta = $('textarea', s.el), sendB = $('.send', s.el);
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; sendB.disabled = !ta.value.trim() && !q.busy() };
  ta.oninput = () => { fit(); mentionPop(ta, s.el) }; box.addEventListener('change', fit); $('.att', s.el).onclick = async () => q.add(await picker()); dropFiles(s.el, fs => q.add(fs));
  ta.onkeydown = e => { const pop = $('.mpop', s.el); if (pop && !pop.hidden && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); $('button', pop)?.click(); return } if (pop && e.key === 'Escape') { pop.hidden = true; return } if (e.key === 'Enter' && !e.shiftKey && innerWidth >= 900) { e.preventDefault(); $('form', s.el).requestSubmit() } };
  $('form', s.el).onsubmit = async e => {
    e.preventDefault(); const text = ta.value.trim(); if (!text && !q.busy()) return; sendB.disabled = true;
    try { const files = await q.all(); const work = $('.work-toggle input', s.el)?.checked; const r = await api('comment', { client: cid, id, text, files, work }); ta.value = ''; q.clear(); fit(); markSeen(r.card); swap(r.card); buzz(8); const b = $('.sh-body', s.el); b.scrollTo({ top: b.scrollHeight, behavior: motion() ? 'smooth' : 'auto' }) }
    catch (err) { toast(err.message); sendB.disabled = false }
  };
  // the phone's back gesture closes the sheet
  history.pushState({ sheet: 1 }, ''); const close0 = s.close;
  const pop = () => close0(); addEventListener('popstate', pop, { once: true });
  s.close = () => { removeEventListener('popstate', pop); if (history.state?.sheet) history.back(); close0() };
  s.hardClose = () => { removeEventListener('popstate', pop); if (history.state?.sheet) history.replaceState(null, ''); close0() };
  refreshDetail(true);
  if (opt.changes) setTimeout(() => { ta.placeholder = 'What should Nate change?'; ta.focus(); requestChanges(k) }, 450);
}
async function requestChanges(k) { if (k.status === 'review') await move(k, 'doing') }
function refreshDetail(firstTime) {
  if (!detail) return; const k = B.cards.find(c => c.id === openId); if (!k) { detail.close(); return }
  const el = $('.dt', detail.el), admin = me.role === 'admin', editable = admin || k.status === 'req', body = $('.sh-body', detail.el), atEnd = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
  if (!firstTime && el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { drawThread(k); return } // don't wipe what they're typing
  const work = k.files.filter(f => f.work), refs = k.files.filter(f => !f.work), cover = coverOf(k), its = k.items || [];
  const vers = [...new Set(work.map(f => f.v || 1))].sort((a, b) => b - a);
  const verHtml = v => { const fs = work.filter(f => (f.v || 1) === v), at = Math.max(...fs.map(f => f.at || 0)); return `<div class="ver"><header>Version ${v} ${v === vers[0] ? '<span class="latest">Latest</span>' : ''}<small>${at ? new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''} · ${fs.length} file${fs.length > 1 ? 's' : ''}</small></header><div class="files">${fs.map(f => fileHtml(f, { star: admin && isImg(f) })).join('')}</div></div>` };
  el.innerHTML = `${cover && k.status !== 'req' ? `<div class="dcover" style="background-image:url('${thumb(cover)}')" data-view="${h(cover.p)}" role="img" aria-label="${h(cover.name)}"></div>` : ''}
  <div class="status ${admin ? 'can' : ''}" role="radiogroup" aria-label="Status">${ORDER.map(s => `<button data-s="${s}" class="${s === k.status ? 'on' : ''}" role="radio" aria-checked="${s === k.status}" ${admin ? '' : 'disabled'}><i></i>${label(s)}</button>`).join('')}</div>
  ${editable ? `<textarea class="d-title" rows="1" maxlength="140" aria-label="Title">${h(k.title)}</textarea>` : `<h2 class="d-title">${h(k.title)}</h2>`}
  ${k.status === 'review' && !admin ? `<div class="review"><b>${ic('star')}${k.ver ? `Version ${k.ver} is ready for you` : 'Ready for your review'}</b><p>Take a look at the files below. Approve it, or tell Nate what to change.</p><div><button class="btn brand ok">${ic('check')}Approve</button><button class="btn ch">Request changes</button></div></div>` : ''}
  <dl class="props">
    <dt>${ic('tag')}Type</dt><dd>${editable ? `<select data-p="type" aria-label="Type">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}" ${v === (k.type || 'other') ? 'selected' : ''}>${l}</option>`).join('')}</select>` : TYPES[k.type] || 'Other'}</dd>
    <dt>${ic('flag')}Priority</dt><dd>${editable ? `<select data-p="priority" aria-label="Priority">${[['low', 'Low'], ['normal', 'Normal'], ['high', 'Rush']].map(([v, l]) => `<option value="${v}" ${v === (k.priority || 'normal') ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ({ low: 'Low', normal: 'Normal', high: 'Rush' })[k.priority || 'normal']}</dd>
    <dt>${ic('cal')}Needed by</dt><dd>${editable ? `<input type="date" data-p="due" value="${k.due || ''}" aria-label="Needed by">` : k.due ? dueText(k.due) : 'No date'}</dd>
    <dt>${ic('user')}Requested by</dt><dd>${avatar(k.by, 'av" style="width:24px;height:24px;font-size:10px')}${h(k.by)} · ${new Date(k.created).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</dd>
    ${k.round ? `<dt>${ic('round')}Revisions</dt><dd>Round ${k.round + 1}</dd>` : ''}
  </dl>
  <h4 class="h">Details</h4>${editable ? `<textarea class="d-body" placeholder="Add details" aria-label="Details">${h(k.body)}</textarea>` : `<div class="d-body">${h(k.body)}</div>`}
  <h4 class="h">Deliverables ${its.length ? `<em>${its.filter(i => i.done).length} of ${its.length} done</em>` : ''}</h4>
  <div class="checks">${its.map(i => `<label class="check"><input type="checkbox" data-item="${i.id}" ${i.done ? 'checked' : ''}><span>${h(i.text)}</span>${editable ? `<button type="button" class="ic rm" data-rm="${i.id}" aria-label="Remove">${ic('x')}</button>` : ''}</label>`).join('')}${editable ? `<div class="addcheck"><input placeholder="Add a deliverable" aria-label="Add a deliverable" enterkeyhint="done"><button type="button" class="btn sm">Add</button></div>` : its.length ? '' : '<p class="muted" style="padding:10px 12px">No checklist for this one.</p>'}</div>
  ${work.length ? `<h4 class="h">From Nate <em>${work.length} file${work.length > 1 ? 's' : ''}</em></h4>${verHtml(vers[0])}${vers.length > 1 ? `<details class="olds"><summary>Earlier versions (${vers.length - 1})</summary>${vers.slice(1).map(verHtml).join('')}</details>` : ''}` : ''}
  ${refs.length ? `<h4 class="h">References <em>${refs.length}</em></h4><div class="files">${refs.map(f => fileHtml(f)).join('')}</div>` : ''}
  <h4 class="h">Conversation</h4><div class="thread"></div>
  ${admin ? `<div style="margin-top:30px"><button class="btn sm ghost del" style="color:#c2310c">${ic('trash')}Delete project</button></div>` : ''}`;
  drawThread(k); wireFiles(el, k);
  const save = async patch => { try { const r = await api('update', { client: cid, id: k.id, patch }); const i = B.cards.findIndex(c => c.id === r.card.id); B.cards[i] = r.card; render() } catch (e) { toast(e.message) } };
  $$('.status button', el).forEach(b => b.onclick = () => admin && b.dataset.s !== k.status && move(k, b.dataset.s));
  $('.status .on', el)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  const grow = x => { x.style.height = 'auto'; x.style.height = x.scrollHeight + 'px' };
  const t = $('textarea.d-title', el), d = $('textarea.d-body', el);
  [t, d].forEach(x => x && (requestAnimationFrame(() => grow(x)), x.addEventListener('input', () => grow(x))));
  t?.addEventListener('change', () => { const v = t.value.trim(); if (v && v !== k.title) { k.title = v; save({ title: v }) } });
  t?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); t.blur() } });
  d?.addEventListener('change', () => { if (d.value !== k.body) { k.body = d.value; save({ body: d.value }) } });
  $$('[data-p]', el).forEach(x => x.onchange = () => { k[x.dataset.p] = x.value; save({ [x.dataset.p]: x.value }) });
  $$('[data-item]', el).forEach(x => x.onchange = () => { const it = k.items.find(i => i.id === x.dataset.item); it.done = x.checked; buzz(5); save({ items: k.items }) });
  $$('[data-rm]', el).forEach(x => x.onclick = e => { e.preventDefault(); k.items = k.items.filter(i => i.id !== x.dataset.rm); refreshDetail(true); save({ items: k.items }) });
  const ai = $('.addcheck input', el); if (ai) { const add = () => { const v = ai.value.trim(); if (!v) return; k.items = [...(k.items || []), { id: Math.random().toString(36).slice(2, 8), text: v, done: false }]; save({ items: k.items }); refreshDetail(true); $('.addcheck input', el)?.focus() }; $('.addcheck .btn', el).onclick = add; ai.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add() } } }
  $('[data-view]', el) && ($('[data-view]', el).onclick = () => view1(k.files, cover.p));
  $('.ok', el) && ($('.ok', el).onclick = () => { move(k, 'done'); buzz([10, 40, 10]) });
  $('.ch', el) && ($('.ch', el).onclick = () => { requestChanges(k); const ta = $('.composer textarea', detail.el); ta.placeholder = 'What should Nate change?'; ta.focus() });
  $('.del', el) && ($('.del', el).onclick = async () => { if (!confirm('Delete this project, its files list and conversation? This can’t be undone.')) return; try { await api('remove', { client: cid, id: k.id }); B.cards = B.cards.filter(c => c.id !== k.id); detail.close(); render(); toast('Deleted') } catch (e) { toast(e.message) } });
  if (firstTime) body.scrollTop = 0; else if (atEnd) body.scrollTop = body.scrollHeight;
}
const EMO = ['🔥', '❤️', '👍', '🙏', '😂', '👀'];
function drawThread(k) {
  const t = $('.thread', detail?.el); if (!t) return; const mine = myName();
  t.innerHTML = k.comments.length ? k.comments.map(c => c.sys ? `<div class="sys"><b>${h(c.by === mine ? 'You' : c.by)}</b> ${h(c.text)} · ${ago(c.at)}</div>`
    : `<div class="msg ${c.by === mine ? 'me' : ''}">${avatar(c.by)}<div class="who2"><div class="bub"><small>${c.by === mine ? 'You' : h(c.by)} · ${ago(c.at)}</small>${c.text ? `<p>${atify(linkify(h(c.text)))}</p>` : ''}${c.files?.length ? `<div class="files">${c.files.map(p => k.files.find(f => f.p === p)).filter(Boolean).map(f => fileHtml(f, { small: true })).join('')}</div>` : ''}</div>
      <div class="res">${Object.entries(c.re || {}).map(([e, who]) => `<button data-re="${e}" data-cm="${c.id}" class="${who.includes(mine) ? 'mine' : ''}" title="${h(who.join(', '))}">${e} ${who.length}</button>`).join('')}<button class="addr" data-addr="${c.id}" aria-label="React">${ic('smile')}</button></div></div></div>`).join('')
    : `<p class="sys">No messages yet. Questions and updates go here.</p>`;
  wireFiles(t, k);
  const react = async (cm, e) => { try { const r = await api('react', { client: cid, id: k.id, comment: cm, emoji: e }); const i = B.cards.findIndex(c => c.id === k.id); B.cards[i] = r.card; drawThread(r.card); buzz(5) } catch (err) { toast(err.message) } };
  $$('[data-re]', t).forEach(b => b.onclick = () => react(b.dataset.cm, b.dataset.re));
  $$('[data-addr]', t).forEach(b => b.onclick = e => menu(e.currentTarget, EMO.map(x => ['', x, () => react(b.dataset.addr, x)]), 'emoji'));
}
// @names: suggest people on this client while typing, and highlight them in messages
const teamNames = () => (B.team || []).map(p => p.name).filter(Boolean).sort((a, b) => b.length - a.length);
const atify = s => { const names = teamNames(); if (!names.length) return s; const firsts = names.map(n => n.split(' ')[0]); const all = [...new Set([...names, ...firsts])].map(n => h(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return s.replace(new RegExp('(^|[\\s(])@(' + all.join('|') + ')(?![\\w])', 'gi'), (m, a, n) => `${a}<b class="at">@${n}</b>`) };
function mentionPop(ta, root) {
  let pop = $('.mpop', root); const before = ta.value.slice(0, ta.selectionStart), m = before.match(/(?:^|\s)@([\w’'-]*)$/);
  if (!m) { if (pop) pop.hidden = true; return }
  const q = m[1].toLowerCase(), list = (B.team || []).filter(p => !p.me && p.name && p.name.toLowerCase().split(/\s+/).some(w => w.startsWith(q)) || (!p.me && p.name?.toLowerCase().startsWith(q))).slice(0, 6);
  if (!pop) { pop = document.createElement('div'); pop.className = 'mpop'; pop.setAttribute('role', 'listbox'); $('.composer', root).before(pop) }
  if (!list.length) { pop.hidden = true; return }
  pop.hidden = false; pop.innerHTML = list.map(p => `<button type="button" role="option">${avatar(p.name)}<span>${h(p.name)}</span></button>`).join('');
  $$('button', pop).forEach((b, i) => b.onmousedown = b.onclick = e => { e.preventDefault(); const name = list[i].name, start = before.length - m[1].length - 1; ta.value = ta.value.slice(0, start) + '@' + name + ' ' + ta.value.slice(ta.selectionStart); const pos = start + name.length + 2; ta.setSelectionRange(pos, pos); ta.focus(); pop.hidden = true; ta.dispatchEvent(new Event('input')) });
}
const linkify = s => s.replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
function fileHtml(f, o = {}) {
  const canX = !o.small && !o.noX && (me.role === 'admin' || (!f.work && f.by === me.name));
  return `<div class="file" data-p="${h(f.p)}"><button class="open" type="button"><div class="pv" ${hasThumb(f) ? `style="background-image:url('${thumb(f)}')"` : ''}>${hasThumb(f) ? '' : `<span class="ext">${ic(fileIcon(f))}${ext(f.name)}</span>`}</div>${hasThumb(f) && !isImg(f) && !isSvg(f) ? `<span class="kindb">${ext(f.name)}</span>` : ''}<div class="nm">${h(f.name)}${o.small ? '' : `<small>${size(f.size)}${f.at ? ' · ' + ago(f.at) : ''}</small>`}</div></button>${o.badge ? `<span class="badge">${o.badge}</span>` : ''}${o.star ? `<button class="x" style="right:38px" data-star aria-label="Use as cover" title="Use as cover">${ic('star')}</button>` : ''}${canX ? `<button class="x" data-x aria-label="Remove ${h(f.name)}">${ic('x')}</button>` : ''}</div>`;
}
function wireFiles(root, k, list, o = {}) {
  $$('.file[data-p]', root).forEach(el => {
    const p = el.dataset.p, kk = k || B.cards.find(c => c.files.some(f => f.p === p)), f = (kk?.files || list || []).find(x => x.p === p) || (list || []).find(x => x.p === p); if (!f) return;
    $('.open', el).onclick = () => view1(list || kk?.files || [f], p);
    const x = $('[data-x]', el); if (x && kk && !o.kit) x.onclick = async e => { e.stopPropagation(); if (!confirm(`Remove ${f.name}?`)) return; try { swap((await api('removeFile', { client: cid, id: kk.id, p })).card) } catch (err) { toast(err.message) } };
    const st = $('[data-star]', el); if (st && kk) st.onclick = async e => { e.stopPropagation(); try { swap((await api('update', { client: cid, id: kk.id, patch: { cover: p } })).card); toast('Cover updated') } catch (err) { toast(err.message) } };
  });
}
// full screen images: the whole picture fits the screen. Double tap, pinch, scroll or use + to zoom, drag to look around, swipe for the next one
function view1(list, p) {
  let i = Math.max(0, list.findIndex(f => f.p === p)); if (!list.length) return;
  const v = document.createElement('div'); v.className = 'viewer'; v.setAttribute('role', 'dialog');
  v.innerHTML = `<div class="bar"><span></span><button class="ic zo" aria-label="Zoom out">${ic('minus')}</button><button class="ic zi" aria-label="Zoom in">${ic('plus')}</button><a class="ic dlb" aria-label="Download">${ic('dl')}</a><button class="ic cl" aria-label="Close">${ic('x')}</button></div><div class="stagev"><img alt="" draggable="false"><div class="alt" hidden></div></div>${list.length > 1 ? `<button class="nav2 p" aria-label="Previous">${ic('left')}</button><button class="nav2 n" aria-label="Next">${ic('right')}</button>` : ''}<p class="vhint">Double tap to zoom</p>`;
  const img = $('img', v), stage = $('.stagev', v); let z = 1, x = 0, y = 0;
  const clampXY = () => { const r = stage.getBoundingClientRect(), w = img.offsetWidth * z, h0 = img.offsetHeight * z, mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h0 - r.height) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)) };
  const apply = (anim) => { clampXY(); img.style.transition = anim ? 'transform .45s cubic-bezier(.16,1,.3,1)' : 'none'; img.style.transform = `translate(${x}px,${y}px) scale(${z})`; v.classList.toggle('zoomed', z > 1.01); img.style.cursor = z > 1.01 ? 'grab' : 'zoom-in' };
  // zoom toward a point on screen
  const zoomAt = (nz, cx, cy, anim) => { nz = Math.max(1, Math.min(6, nz)); const r = stage.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2); x = ox - (ox - x) * nz / z; y = oy - (oy - y) * nz / z; z = nz; if (z === 1) { x = 0; y = 0 } apply(anim) };
  const center = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] };
  const alt = $('.alt', stage); let mode = 'img', token = 0;
  // each kind of file gets the best view the browser can give it
  const draw = async () => {
    const f = list[i], k = kindOf(f), my = ++token; z = 1; x = 0; y = 0; apply(); v.setAttribute('aria-label', f.name);
    $('.bar span', v).innerHTML = `${h(f.name)}<small>${list.length > 1 ? `${i + 1} of ${list.length}` : ''}${f.size ? ' · ' + size(f.size) : ''}</small>`; $('.dlb', v).href = fileUrl(f.p, { n: f.name, dl: 1 });
    const showImg = src => { mode = 'img'; alt.hidden = true; alt.innerHTML = ''; img.hidden = false; img.alt = f.name; img.src = src; v.classList.remove('doc'); $('.vhint', v).hidden = false };
    const showAlt = html => { mode = 'alt'; img.hidden = true; img.removeAttribute('src'); alt.hidden = false; alt.innerHTML = html; v.classList.add('doc'); $('.vhint', v).hidden = true };
    const card = (msg = '') => showAlt(`<div class="vcard">${f.pv ? `<img src="${fileUrl(f.pv)}" alt="">` : `<span class="vic">${ic(fileIcon(f))}</span>`}<b>${h(f.name)}</b><small>${ext(f.name)} file${f.size ? ' · ' + size(f.size) : ''}${msg ? ' · ' + msg : ''}</small><a class="btn" href="${fileUrl(f.p, { n: f.name, dl: 1 })}">${ic('dl')}Download</a></div>`);
    const loading = () => showAlt(`<div class="vload"><i></i><span>Opening ${h(ext(f.name))}…</span></div>`);
    if (k === 'image' || k === 'svg') return showImg(fileUrl(f.p));
    if (k === 'heic') { showImg(fileUrl(f.p)); img.onerror = () => { img.onerror = null; f.pv ? showImg(fileUrl(f.pv)) : card('open it in Photos to see it') }; return }
    if (k === 'video') { showAlt(`<video src="${fileUrl(f.p)}" controls playsinline autoplay preload="auto" ${f.pv ? `poster="${fileUrl(f.pv)}"` : ''}></video>`); const vid = $('video', alt);
      // starts playing as soon as it opens; if the browser won't allow sound yet, it plays muted and you can unmute
      vid.play()?.catch(() => { vid.muted = true; vid.play()?.catch(() => {}) }); return }
    if (k === 'audio') return showAlt(`<div class="vcard"><span class="vic">${ic('audio')}</span><b>${h(f.name)}</b><audio src="${fileUrl(f.p)}" controls preload="metadata"></audio></div>`);
    if (k === 'text') { loading(); try { const t = await fetch(fileUrl(f.p)).then(r => r.text()); if (my !== token) return; showAlt(`<pre class="vtext">${h(t.slice(0, 200000))}${t.length > 200000 ? '\n…' : ''}</pre>`) } catch { card() } return }
    if (k === 'pdf' || k === 'ai') {
      loading();
      try { const lib = await pvLib(), doc = await lib.pdfDoc(fileUrl(f.p)); if (my !== token) return;
        showAlt(`<div class="vpages" tabindex="0"></div>`); const box = $('.vpages', alt), n = Math.min(doc.numPages, 60);
        $('.bar small', v).insertAdjacentText('beforeend', ` · ${doc.numPages} page${doc.numPages > 1 ? 's' : ''}`);
        const vp1 = (await doc.getPage(1)).getViewport({ scale: 1 }), fitW = Math.min(box.clientWidth - 24, (box.clientHeight - 30) * vp1.width / vp1.height); // the first page fits the screen
        let width = 1; const renderAll = async () => { const w = fitW * width, dpr = Math.min(2, devicePixelRatio || 1); box.innerHTML = ''; for (let p = 1; p <= n; p++) { const c = await lib.pdfPage(doc, p, w * dpr); if (my !== token) return; c.style.width = w + 'px'; box.append(c); if (p === 1 && !f.pv) backfill(f, c) } };
        pdfZoom = d => { width = Math.max(.5, Math.min(3, width * d)); renderAll() }; await renderAll();
      } catch { if (my === token) f.pv ? showImg(fileUrl(f.pv)) : card(k === 'ai' ? 'saved without PDF content, so it opens in Illustrator' : '') }
      return;
    }
    if (k === 'psd' || k === 'font') {
      if (f.pv) return showImg(fileUrl(f.pv));
      loading();
      try { const buf = await fetch(fileUrl(f.p)).then(r => r.arrayBuffer()); if (my !== token) return; const lib = await pvLib(), blob = await lib.makePreview(new File([buf], f.name, { type: f.type || '' })); if (my !== token) return;
        if (!blob) throw 0; backfill(f, blob); showImg(URL.createObjectURL(blob)) } catch { if (my === token) card(k === 'psd' ? 'save it with Maximize Compatibility on to see a preview' : '') }
      return;
    }
    if (f.pv) return showImg(fileUrl(f.pv));
    card();
  };
  let pdfZoom = null;
  const step = d => { i = (i + d + list.length) % list.length; draw(); buzz(4) };
  $('.cl', v).onclick = () => close(); $('.zi', v).onclick = () => mode === 'img' ? zoomAt(z * 1.6, ...center(), true) : pdfZoom?.(1.35); $('.zo', v).onclick = () => mode === 'img' ? zoomAt(z / 1.6, ...center(), true) : pdfZoom?.(1 / 1.35);
  $('.p', v) && ($('.p', v).onclick = e => { e.stopPropagation(); step(-1) }); $('.n', v) && ($('.n', v).onclick = e => { e.stopPropagation(); step(1) });
  stage.addEventListener('dblclick', e => mode === 'img' && zoomAt(z > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true));
  stage.addEventListener('wheel', e => { if (mode !== 'img') return; e.preventDefault(); zoomAt(z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025)), e.clientX, e.clientY) }, { passive: false });
  // fingers and mouse: one to drag (or swipe), two to pinch
  const pts = new Map(); let start = null, lastTap = 0, moved = false;
  stage.addEventListener('pointerdown', e => { if (mode !== 'img') return; stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false; const ps = [...pts.values()];
    start = ps.length === 2 ? { d: Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]), z, mid: [(ps[0][0] + ps[1][0]) / 2, (ps[0][1] + ps[1][1]) / 2] } : { px: e.clientX, py: e.clientY, x, y }; if (z > 1.01) img.style.cursor = 'grabbing' });
  stage.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const ps = [...pts.values()];
    if (ps.length === 2 && start?.d) { const d = Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]); moved = true; zoomAt(start.z * d / start.d, ...start.mid) }
    else if (ps.length === 1 && start && 'px' in start) { const dx = e.clientX - start.px, dy = e.clientY - start.py; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (z > 1.01) { x = start.x + dx; y = start.y + dy; apply() } else { img.style.transition = 'none'; img.style.transform = `translateX(${dx}px)`; img.style.opacity = 1 - Math.min(.5, Math.abs(dx) / 600) } } });
  const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); img.style.opacity = '';
    if (start && 'px' in start && z <= 1.01) { const dx = e.clientX - start.px; if (Math.abs(dx) > 70 && list.length > 1) step(dx < 0 ? 1 : -1); else apply(true) }
    if (!moved && e.pointerType === 'touch') { const n = Date.now(); if (n - lastTap < 300) { zoomAt(z > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true); lastTap = 0 } else lastTap = n }
    if (!pts.size) start = null; else { const [k, val] = [...pts.entries()][0]; start = { px: val[0], py: val[1], x, y } } if (z > 1.01) img.style.cursor = 'grab' };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  v.addEventListener('click', e => { if (e.target === v) close() });
  const key = e => { if (e.key === 'Escape') return close(); if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === '+' || e.key === '=') zoomAt(z * 1.6, ...center(), true); else if (e.key === '-') zoomAt(z / 1.6, ...center(), true); else if (e.key === '0') zoomAt(1, ...center(), true) };
  const close = () => { removeEventListener('keydown', key); v.classList.add('out'); setTimeout(() => v.remove(), 250) };
  addEventListener('keydown', key); document.body.append(v); draw();
}

// ---------- Nate: clients
function openClients() {
  const s = sheet({ title: 'Clients', body: `<div class="clients">${me.clients.map(c => `<button class="crow" data-id="${c.id}"><span class="lg" style="color:${c.color}">${logoHtml(c)}</span><span style="flex:1"><b>${h(c.name)}</b><small>nategoyco.com/client/${h(c.slug)} · ${c.people.length} ${c.people.length === 1 ? 'person' : 'people'}</small></span>${ic('right')}</button>`).join('') || '<p class="sys">No clients yet.</p>'}</div>`, foot: `<button class="btn brand" style="width:100%">${ic('plus')}Add a client</button>` });
  $$('.crow', s.el).forEach(b => b.onclick = () => { s.close(); editClient(me.clients.find(c => c.id === b.dataset.id)) });
  $('.sh-foot .btn', s.el).onclick = () => { s.close(); editClient() };
}
const SW = ['#0d0d0c', '#ff4a14', '#1e6fff', '#1f9d55', '#e8a317', '#d43f8d', '#6b4ce6', '#8a6a4a'];
function editClient(c) {
  c = c ? structuredClone(c) : { name: '', color: '#0d0d0c', people: [{ name: '', email: '' }] };
  const s = sheet({ title: c.id ? 'Client settings' : 'New client', full: true, body: `<form class="ec" autocomplete="off">
  <label class="l" style="margin-top:4px">Logo</label><div class="logo-pick"><span class="lg">${logoHtml(c)}</span><button type="button" class="btn sm up">${c.logo ? 'Change' : 'Upload'} logo</button>${c.logo ? '<button type="button" class="btn sm ghost rm">Remove</button>' : ''}</div>
  <label class="l" for="cn">Name</label><input class="f" id="cn" name="name" value="${h(c.name)}" placeholder="Brave Church" required>
  <label class="l" for="cs">Portal link</label><div style="display:flex;align-items:center;gap:6px"><span style="color:var(--dim);white-space:nowrap;font-size:14px">nategoyco.com/client/</span><input class="f" id="cs" name="slug" value="${h(c.slug || '')}" placeholder="brave" autocapitalize="off"></div>
  <label class="l">Brand colour <small>(the whole portal takes this on)</small></label><div class="swatches">${SW.map(x => `<button type="button" data-c="${x}" style="background:${x}" aria-label="${x}" class="${x === c.color ? 'on' : ''}"></button>`).join('')}<input type="color" value="${c.color}" aria-label="Custom colour"></div>
  <label class="l">People who can sign in</label><div class="people"></div><button type="button" class="btn sm ghost addp" style="margin-top:6px">${ic('plus')}Add a person</button>
  <p class="muted" style="margin-top:14px">When you save, you can text or email each new person their invite right away.</p>${c.id ? `<label class="l" style="margin-top:28px">Delete client</label><p class="muted">Removes their portal, sign-ins, requests, files and brand kit for good.</p><button type="button" class="btn sm ghost delc" style="margin-top:8px;color:#d0302a">Delete ${h(c.name)}</button>` : ''}</form>`, foot: `<button class="btn brand" style="width:100%">${c.id ? 'Save' : 'Save and invite'}</button>` });
  const f = $('form', s.el), pp = $('.people', s.el);
  const drawPeople = () => { pp.innerHTML = c.people.map((p, i) => `<div class="person" data-i="${i}"><input class="f" placeholder="Name" value="${h(p.name)}" data-k="name"><input class="f" type="email" placeholder="Email" value="${h(p.email)}" data-k="email" inputmode="email"><span class="row">${c.id && p.email && c.people0?.some(x => x.email === p.email) ? (p.ready ? `<button type="button" class="btn sm ghost inv" title="Send a new sign in link">${ic('check')}Joined</button>` : `<button type="button" class="btn sm inv" aria-label="Invite ${h(p.name || p.email)}">Invite</button>`) : ''}<button type="button" class="ic del" aria-label="Remove">${ic('trash')}</button></span></div>`).join('');
    $$('.person', pp).forEach(row => { const i = +row.dataset.i; $$('input', row).forEach(inp => inp.oninput = () => c.people[i][inp.dataset.k] = inp.value); $('.del', row).onclick = () => { c.people.splice(i, 1); drawPeople() }; const inv = $('.inv', row); if (inv) inv.onclick = () => inviteSheet(c, c.people[i]) }) };
  c.people0 = (c.people || []).map(p => ({ ...p })); drawPeople();
  $('.addp', s.el).onclick = () => { c.people.push({ name: '', email: '' }); drawPeople(); $$('.person input', pp).at(-2).focus() };
  $$('.swatches button', s.el).forEach(b => b.onclick = () => { c.color = b.dataset.c; $$('.swatches button', s.el).forEach(x => x.classList.toggle('on', x === b)); $('.swatches input', s.el).value = c.color });
  $('.swatches input', s.el).oninput = e => { c.color = e.target.value; $$('.swatches button', s.el).forEach(x => x.classList.remove('on')) };
  $('.up', s.el).onclick = async () => {
    const [file] = await picker(false, 'image/*'); if (!file) return;
    if (!c.id && !(await saveClient(c, f, true))) return;
    const b = $('.up', s.el); b.disabled = true; b.textContent = 'Uploading…';
    try { const r = await send(file, 'brand', null, c.id); c.logo = r.p; $('.logo-pick .lg', s.el).innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; b.textContent = 'Change logo' } catch { toast('Couldn’t upload the logo'); b.textContent = 'Upload logo' } b.disabled = false;
  };
  $('.delc', s.el) && ($('.delc', s.el).onclick = async e => {
    const typed = prompt(`This deletes ${c.name}'s portal, sign-ins, requests, files and brand kit. It can't be undone.\n\nType the client's name to confirm:`); if (typed == null) return;
    if (typed.trim().toLowerCase() !== c.name.trim().toLowerCase()) { toast('The name didn’t match, so nothing was deleted'); return }
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Deleting…';
    try { await api('deleteClient', { client: c.id }); me.clients = me.clients.filter(x => x.id !== c.id); s.close(); toast(c.name + ' deleted');
      if (cid === c.id) { const nx = me.clients[0]; if (nx) await go(nx.id); else { cid = null; view = 'overview'; history.replaceState(null, '', '/client'); render(true) } } else render() }
    catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Delete ' + c.name } });
  $('.rm', s.el) && ($('.rm', s.el).onclick = () => { c.logo = null; $('.logo-pick .lg', s.el).textContent = initials(f.name.value) });
  // saving straight away offers to text or email everyone new on the list, one after another
  $('.sh-foot .btn', s.el).onclick = async () => {
    const before = new Set((c.id ? c.people0 || [] : []).map(p => p.email.toLowerCase()));
    if (!(await saveClient(c, f))) return; s.close(); await go(c.id);
    const fresh = c.people.filter(p => p.email && !p.ready && !before.has(p.email.toLowerCase()));
    const next = i => { if (fresh[i]) inviteSheet(c, fresh[i], { after: () => setTimeout(() => next(i + 1), 350), of: fresh.length > 1 ? [i + 1, fresh.length] : null }) };
    if (fresh.length) setTimeout(() => next(0), 450); else if (!c.people.length) toast('Saved. Add people any time from People and invites.');
  };
}
async function saveClient(c, f, quiet) {
  if (!f.name.value.trim()) { f.name.focus(); toast('Give the client a name'); return false }
  try {
    const r = await api('saveClient', { client: { id: c.id, name: f.name.value, slug: f.slug.value, color: c.color, logo: c.logo ?? null, people: c.people.filter(p => p.email.trim()) } });
    Object.assign(c, r.client); c.people0 = r.client.people.map(p => ({ ...p }));
    const i = me.clients.findIndex(x => x.id === r.client.id); if (i >= 0) me.clients[i] = r.client; else me.clients.push(r.client);
    if (!quiet) toast('Saved'); if (c.id === cid) { B.client = r.client; setBrand(r.client); render() } return true;
  } catch (e) { toast(e.message); return false }
}
boot();

// ---------- labels that roll letter by letter on hover, the same as the buttons on nategoyco.com
const ROLL = '.btn,.chip,.navi,.newbig,.more,h2.sec .more';
function roll(el) {
  if (el.rolls || el.closest('.menu')) return; el.rolls = 1;
  const tn = [...el.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
  const t = tn.textContent.trim(), cut = x => [...x].map((c, i) => `<s style="--i:${i}">${h(c)}</s>`).join('');
  const w = document.createElement('span'); w.className = 'roll'; w.innerHTML = `<l-t>${h(t)}</l-t><l-a aria-hidden="true">${cut(t)}</l-a><l-b aria-hidden="true">${cut(el.dataset.next || t)}</l-b>`;
  tn.replaceWith(w);
  const set = v => el.classList.toggle('on-roll', v);
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') set(true) }); el.addEventListener('pointerleave', () => set(el.matches(':focus-visible')));
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) set(true) }); el.addEventListener('blur', () => set(false));
}
const rollAll = root => { if (!motion()) return; (root.matches?.(ROLL) ? [root] : []).concat($$(ROLL, root)).forEach(roll) };
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && rollAll(n)))).observe(document.body, { childList: true, subtree: true });
rollAll(document.body);

// ---------- the invite link: a short welcome, then a password
// the dark welcome and tour run edge to edge: the page behind Safari's bars and the bar tint go dark too
function darkStage(on) {
  document.documentElement.classList.toggle('stage-on', on);
  let m = document.querySelector('meta[name=theme-color]'); if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m) }
  if (on) { m.dataset.was ??= m.content; m.content = '#000000' } else if (m.dataset.was) { m.content = m.dataset.was; delete m.dataset.was }
}
function welcome(g, info, inv) {
  const c = info.client, name = first(info.name), ask = !info.name || !info.email;
  const logo = c.logo ? `<img src="${fileUrl(c.logo)}" alt="${h(c.name)}">` : `<b style="color:var(--client)">${h(initials(c.name))}</b>`;
  g.classList.add('stage'); darkStage(true); if (!$('.glow', document.body)) document.body.insertAdjacentHTML('afterbegin', '<div class="glow" aria-hidden="true"><i></i><i></i><i></i></div><div class="grain" aria-hidden="true"></div>');
  const step = n => {
    g.innerHTML = n === 0 ? `<div class="gbox wel">
      <div class="pair"><span class="mark">${logo}</span><span class="x">${ic('plus')}</span><span class="mark"><img class="face" src="/img/face.webp" alt="Nate Goyco"></span></div>
      <p class="eyebrow">${h(c.name)} × Nate Goyco</p>
      <h1>${name ? `Hey ${h(name)},<br>` : ''}welcome to your <span class="bl">portal</span></h1>
      <p class="sub">One place for every project, file and conversation with Nate. No more digging through texts and email threads.</p>
      <ul class="perks"><li>${ic('pluscirc')}<span><b>Send requests</b> in a minute, from your phone</span></li><li>${ic('eye')}<span><b>See what’s being worked on</b> right now</span></li><li>${ic('check')}<span><b>Approve designs</b> or ask for changes in one tap</span></li></ul>
      <button class="btn brand go">Get started</button><p class="help">Takes about 30 seconds.</p></div>`
      : `<div class="gbox wel"><div class="pair"><span class="mark">${logo}</span></div><p class="eyebrow">Step 1 of 2</p><h1>${ask ? 'Set up your <span class="bl">login</span>' : 'Pick a <span class="bl">password</span>'}</h1><p class="sub">${ask ? 'Tell Nate who you are, then pick a password. You’ll sign in with your email and this password.' : 'You’ll sign in with your email and this password.'}</p>
      <form>${!info.name ? `<input class="f" name="nm" placeholder="Your name" autocomplete="name" required aria-label="Your name">` : ''}<input class="f" type="email" name="em" value="${h(info.email)}" placeholder="Your email" autocomplete="username" inputmode="email" ${info.email ? 'readonly' : 'required'} aria-label="Email"><input class="f" type="password" name="pw" placeholder="Password, 8 characters or more" autocomplete="new-password" minlength="8" required aria-label="New password">
      <label class="show"><input type="checkbox"> Show password</label><button class="btn brand">Continue</button><p class="err" aria-live="polite"></p></form>
      <button class="btn ghost sm back">${ic('left')}Back</button></div>`;
    words($('h1', g)); g.querySelector('.gbox').classList.add(n ? 'two' : 'one');
    if (n === 0) { $('.go', g).onclick = () => { g.querySelector('.gbox').classList.add('leave'); setTimeout(() => step(1), 420) }; return }
    $('.back', g).onclick = () => step(0);
    $('.show input', g).onchange = e => $('[name=pw]', g).type = e.target.checked ? 'text' : 'password';
    $('form', g).onsubmit = async e => { e.preventDefault(); const b = $('form .btn', g); b.disabled = true; try { await api('setPassword', { token: inv, password: e.target.pw.value, name: e.target.nm?.value || '', email: e.target.em?.value || '' }); params.delete('invite'); history.replaceState(null, '', location.pathname); g.querySelector('.gbox').classList.add('leave'); await new Promise(y => setTimeout(y, 450)); g.classList.remove('stage'); boot() } catch (err) { $('.err', g).textContent = err.message; b.disabled = false; buzz(30) } };
    setTimeout(() => $(ask ? '.gbox form .f:not([readonly])' : '[name=pw]', g)?.focus(), 400);
  };
  step(0);
}

// ---------- first time in: a quick tour, then home
function tour() {
  const c = B.client || me.client, ios = /iP(hone|ad|od)/.test(navigator.userAgent), android = /Android/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const slides = [
    { t: 'Send a <span class="bl">request</span>', p: 'Tap the + button any time. Pick what you need, add a date and drop in examples. Nate gets it right away.', v: `<div class="mock"><div class="mrow">${['social', 'slides', 'print', 'video'].map((t, i) => `<span class="mtype ${i === 1 ? 'on' : ''}">${ic(t)}${TYPES[t]}</span>`).join('')}</div><div class="mbar">Easter sermon series</div><div class="mrow">${['Main slide 16:9', 'Lower third', 'Story 9:16'].map((x, i) => `<span class="mchip ${i < 2 ? 'on' : ''}">${i < 2 ? ic('check') : ic('plus')}${x}</span>`).join('')}</div><span class="mbtn">Send to Nate</span></div>` },
    { t: 'Watch it come <span class="bl">to life</span>', p: 'Every project shows where it’s at. When Nate shares a new version, it lands here with the files.', v: `<div class="mock"><div class="mtile"><span class="mcov"><span>Easter</span></span><b>Easter sermon series</b><small>Slides · Due Friday</small><span class="pill" data-s="doing"><i></i>In progress</span></div><div class="mmsg">${avatar('Nate')}<span>First pass is up. Went bold on the type.</span></div></div>` },
    { t: 'Approve or ask for <span class="bl">changes</span>', p: 'When something needs your eyes, it shows up first on your home screen. One tap to approve, or tell Nate what to tweak.', v: `<div class="mock"><div class="mask"><span class="mth"></span><span><b>${ic('check')}Version 2 is ready</b><small>Easter sermon series</small><span class="mrow"><span class="mbtn sm">Approve</span><span class="mbtn sm ghost">Request changes</span></span></span></div></div>` },
  ];
  if (!standalone && (ios || android)) slides.push({ t: 'Keep it <span class="bl">one tap</span> away', p: ios ? 'Tap the Share button in Safari, then Add to Home Screen. Your portal opens like an app.' : 'Tap the ⋮ menu in Chrome, then Add to Home screen. Your portal opens like an app.', v: `<div class="mock home"><div class="hs">${['', '', '', '', '', ''].map(() => '<i></i>').join('')}<span class="app">${c?.logo ? `<img src="${fileUrl(c.logo)}" alt="">` : `<b>${h(initials(c?.name))}</b>`}</span></div><div class="steps"><span>${ios ? ic('dl').replace('M12 4v11M7 10l5 5 5-5M5 20h14', 'M12 15V4M7 9l5-5 5 5M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5') : ic('more')} ${ios ? 'Share' : 'Menu'}</span>${ic('right')}<span>${ic('plus')} Add to Home Screen</span></div></div>` });
  slides.push({ t: `You’re all <span class="bl">set</span>`, p: `This is your ${h(c?.name || '')} portal. Anything you send, Nate sees. Anything he shares, you’ll find here.`, v: `<div class="mock done"><span class="big">${c?.logo ? `<img src="${fileUrl(c.logo)}" alt="">` : `<b>${h(initials(c?.name))}</b>`}</span></div>`, last: true });
  const o = document.createElement('div'); o.className = 'tour'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Welcome tour');
  o.innerHTML = `<div class="glow" aria-hidden="true"><i></i><i></i><i></i></div><div class="grain" aria-hidden="true"></div><div class="tbar">${slides.map(() => '<i><b></b></i>').join('')}</div><button class="skip">Skip</button><div class="track">${slides.map((x, i) => `<section class="ts" aria-hidden="${i ? 'true' : 'false'}"><div class="vis">${x.v}</div><div class="txt"><h2>${x.t}</h2><p>${x.p}</p></div></section>`).join('')}</div>
  <div class="tfoot"><button class="btn ghost prev">${ic('left')}</button><button class="btn brand next">Next</button></div>`;
  document.body.append(o); document.documentElement.style.overflow = 'hidden';
  let i = 0; const tr = $('.track', o), go = n => {
    i = Math.max(0, Math.min(slides.length - 1, n)); tr.style.transform = `translateX(${-i * 100}%)`;
    $$('.ts', o).forEach((x, k) => { x.setAttribute('aria-hidden', k !== i); x.classList.toggle('on', k === i) });
    $$('.tbar i', o).forEach((x, k) => x.classList.toggle('done', k <= i));
    $('.prev', o).hidden = !i; $('.skip', o).style.visibility = slides[i].last ? 'hidden' : 'visible';
    words($$('.ts h2', o)[i]);
    const nb = $('.next', o); nb.innerHTML = slides[i].last ? `${ic('plus')}Send my first request` : 'Next'; buzz(5);
    $('.tfoot .look')?.remove(); if (slides[i].last) $('.tfoot', o).insertAdjacentHTML('afterbegin', '<button class="btn look">Look around</button>'), $('.tfoot .look', o).onclick = () => finish(false);
  };
  const finish = req => { api('onboarded').catch(() => {}); me.onboarded = true; o.classList.add('out'); document.documentElement.style.overflow = ''; $$('body > .glow, body > .grain').forEach(x => x.remove()); darkStage(false); setTimeout(() => o.remove(), 900); render(true); if (req) setTimeout(newRequest, 450) };
  $('.next', o).onclick = () => slides[i].last ? finish(true) : go(i + 1); $('.prev', o).onclick = () => go(i - 1); $('.skip', o).onclick = () => go(slides.length - 1);
  let x0 = null; tr.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  tr.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)) });
  o.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) });
  requestAnimationFrame(() => { o.classList.add('in'); go(0); $('.next', o).focus() });
}

// ---------- Nate: send someone their way in
function inviteSheet(c, p, o = {}) {
  const open = !!o.open, name = first(p.name) || 'there', reset = p.ready;
  const s = sheet({ onClose: o.after, title: open ? 'Invite with a link' : reset ? 'Send a new sign in link' : o.of ? `Invite ${o.of[0]} of ${o.of[1]}` : `Send ${first(p.name) || 'them'} their invite`, body: `<div class="inv-card">
    <div class="pair sm"><span class="mark">${logoHtml(c)}</span></div>
    <b>${h(p.name || (open ? 'Anyone you send it to' : p.email))}</b><small>${open ? 'They’ll add their name and email when they open it' : `${h(p.email)} · ${reset ? 'Already joined. This link lets them set a new password.' : p.invited ? 'Invited ' + ago(p.invited) + ', not joined yet' : 'Not invited yet'}`}</small></div>
    <label class="l" for="im">Message</label><textarea class="f" id="im" rows="5"></textarea>
    <div class="sendrow"><a class="btn brand" data-sms>${ic('chat')}Text it</a><a class="btn" data-mail>${ic('inbox')}Email it</a><button class="btn" data-share hidden>${ic('right')}Share</button></div>
    <div class="linkrow"><input class="f" readonly value="Making a link…" aria-label="Invite link"><button class="btn sm" data-copy disabled>Copy link</button></div>
    <p class="muted">The link works once and lasts 14 days. They land on a welcome page with your logo${open ? ', add their name and email,' : ','} pick a password and get a quick tour.</p>` });
  const ta = $('#im', s.el); let link = '';
  const msg = () => ta.value;
  const tpl = reset ? me.settings?.resetMsg : me.settings?.inviteMsg;
  ta.value = tpl ? tpl.replaceAll('{name}', name).replaceAll('{client}', c.name) + (tpl.includes('{link}') ? '' : '\n\n{link}') : reset ? `Hi ${name}, here’s a fresh link to get back into the ${c.name} portal. Pick a new password and you’re in:\n\n{link}` : `Hi ${name}! I set up a portal for ${c.name}. It’s where you can send me requests, see what I’m working on and approve designs, all in one place. Tap here to get in:\n\n{link}`;
  const wire = () => {
    $('[data-sms]', s.el).href = `sms:${/iP(hone|ad)/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(msg())}`;
    $('[data-mail]', s.el).href = `mailto:${encodeURIComponent(p.email || '')}?subject=${encodeURIComponent(`Your ${c.name} portal`)}&body=${encodeURIComponent(msg())}`;
  };
  ta.oninput = wire;
  (open ? api('openInvite', { client: c.id, name: p.name || '' }) : api('inviteLink', { client: c.id, email: p.email })).then(r => {
    if (open) { c.invites = [...(c.invites || []), r.invite]; o.made?.() }
    link = r.link; ta.value = ta.value.replace('{link}', link); $('.linkrow input', s.el).value = link; $('[data-copy]', s.el).disabled = false; wire();
    if (navigator.share) { const sh = $('[data-share]', s.el); sh.hidden = false; sh.onclick = () => navigator.share({ text: msg() }).catch(() => {}) }
    const pp = !open && c.people.find(x => x.email === p.email); if (pp) pp.invited = Date.now();
  }).catch(e => { toast(e.message); s.close() });
  $('[data-copy]', s.el).onclick = async () => { try { await navigator.clipboard.writeText(link) } catch { $('.linkrow input', s.el).select() } toast('Link copied'); buzz(6) };
  $$('[data-sms],[data-mail]', s.el).forEach(a => a.addEventListener('click', () => toast('Opening…')));
}
// a quick way in from a client's home: everyone who can sign in, and who hasn't yet
function peopleSheet() {
  const c = me.clients.find(x => x.id === cid); if (!c) return;
  const s = sheet({ title: 'People', body: `<p class="muted" style="margin:0 0 14px">Everyone here can sign in to the ${h(c.name)} portal.</p><div class="plist">${c.people.map(p => `<div class="prow">${avatar(p.name || p.email)}<span><b>${h(p.name || p.email)}</b><small>${h(p.email)}</small></span>${p.ready ? `<span class="pill" data-s="done"><i></i>Joined</span>` : `<button class="btn sm brand" data-e="${h(p.email)}">Invite</button>`}</div>`).join('')}${(c.invites || []).map(j => `<div class="prow">${avatar(j.name || '?')}<span><b>${h(j.name || 'Invite link')}</b><small>Link sent ${ago(j.invited)}, not joined yet</small></span><button class="btn sm ghost" data-cancel="${h(j.id)}">Cancel</button></div>`).join('')}${!c.people.length && !(c.invites || []).length ? '<p class="muted">Nobody yet.</p>' : ''}</div>
  <form class="openinv"><label class="l">Invite with a link</label><p class="muted" style="margin:0 0 8px">No email needed. They fill in their name and email when they open it.</p><div class="row2x"><input class="f" name="n" placeholder="Name (optional)" autocomplete="off"><button class="btn brand" style="width:100%">${ic('link')}Make invite link</button></div></form>
  <form class="addp2"><label class="l">Add someone</label><div class="row2x"><input class="f" name="n" placeholder="Name" autocomplete="off"><input class="f" name="e" type="email" placeholder="Email" inputmode="email" autocomplete="off"></div><button class="btn solid" style="width:100%;margin-top:8px">${ic('plus')}Add and invite</button></form>` });
  $$('[data-e]', s.el).forEach(b => b.onclick = () => inviteSheet(c, c.people.find(p => p.email === b.dataset.e)));
  $$('[data-cancel]', s.el).forEach(b => b.onclick = async () => { if (!confirm('Cancel this invite link? It will stop working.')) return; b.disabled = true; try { const r = await api('cancelInvite', { client: c.id, id: b.dataset.cancel }); c.invites = r.invites; s.close(); peopleSheet(); toast('Invite cancelled') } catch (err) { toast(err.message); b.disabled = false } });
  $('.openinv', s.el).onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); s.close(); inviteSheet(c, { name: n }, { open: true }) };
  $('.addp2', s.el).onsubmit = async e => {
    e.preventDefault(); const n = e.target.n.value.trim(), em = e.target.e.value.trim().toLowerCase(); if (!/.+@.+\..+/.test(em)) { toast('Add their email'); return }
    try { const r = await api('saveClient', { client: { id: c.id, people: [...c.people.map(p => ({ name: p.name, email: p.email })), { name: n, email: em }] } }); Object.assign(c, r.client); const i = me.clients.findIndex(x => x.id === c.id); me.clients[i] = r.client; s.close(); inviteSheet(r.client, r.client.people.find(p => p.email === em)) } catch (err) { toast(err.message) }
  };
}

// split a heading into words that blur into focus one after another (Respira words stay whole)
function words(el) {
  if (!el || el.dataset.split) return; el.dataset.split = 1; let i = 0;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(w); else { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = w; f.append(s) } }); c.replaceWith(f) }
    else if (c.classList?.contains('bl')) { c.classList.add('w'); c.style.setProperty('--i', i++ + 1) }
    else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(el);
}

// ---------- settings
const DEF_INVITE = 'Hi {name}! I set up a portal for {client}. It’s where you can send me requests, see what I’m working on and approve designs, all in one place. Tap here to get in:\n\n{link}';
const DEF_RESET = 'Hi {name}, here’s a fresh link to get back into the {client} portal. Pick a new password and you’re in:\n\n{link}';
function settingsView(m) {
  const admin = me.role === 'admin', p = prefs();
  const seg = (k, opts) => `<div class="seg" data-pref="${k}">${opts.map(([v, l, i]) => `<button data-val="${v}" class="${String(p[k]) === String(v) ? 'on' : ''}">${i ? ic(i) : ''}${l}</button>`).join('')}</div>`;
  m.innerHTML = `<div class="pagehead"><div><p class="eyebrow">${admin ? 'Nate Goyco studio' : h(B.client?.name || '')}</p><h1 class="big"><span class="bl">Settings</span></h1></div></div>
  <div class="setgrid">
  <section class="panel"><h3>${ic('chat')}Notifications</h3><p class="muted">${admin ? 'You hear about everything on every client: new requests, messages, mentions, new versions, approvals, reactions and people joining.' : 'New requests, messages, mentions, new versions and approvals.'}</p>
    <div class="srow"><span><b>On this device</b><small>${pushState === 'ios' ? 'Add the portal to your Home Screen first, then turn this on from there.' : pushState === 'denied' ? 'Blocked. Allow notifications for this site in your settings.' : pushState === 'none' ? 'This browser can’t show notifications.' : 'Pop-up alerts on this phone or computer.'}</small></span>${pushState === 'on' || pushState === 'off' ? `<button class="tog" data-push aria-pressed="${pushState === 'on'}"><i></i></button>` : ''}</div>
    ${NOTES.emailReady || admin ? `<div class="srow"><span><b>Email</b><small>${NOTES.emailReady ? `A short email for each one, to ${h(NOTES.mailTo || me.email)}.` : 'Needs an email sending key in Vercel. Ask Claude to set it up.'}</small></span>${NOTES.emailReady ? `<button class="tog" data-mailn aria-pressed="${NOTES.prefs.email}"><i></i></button>` : ''}</div>` : ''}
    ${NOTES.emailReady || pushState === 'on' ? `<div class="sact">${pushState === 'on' ? `<button class="btn sm ghost" data-testpush>Send a test notification</button>` : ''}${NOTES.emailReady ? `<button class="btn sm ghost" data-testmail>Send a test email</button>` : ''}</div>` : ''}</section>
  <section class="panel"><h3>${ic('sun')}Appearance</h3><p class="muted">Saved on this device.</p>${seg('theme', [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['auto', 'Match device', '']])}
    <div class="srow"><span><b>Motion</b><small>Calm turns off the blur and slide animations.</small></span>${seg('motion', [['full', 'Full'], ['calm', 'Calm']])}</div>
    <div class="srow"><span><b>Vibration</b><small>Little taps on your phone when things happen.</small></span><button class="tog" data-tog="haptics" aria-pressed="${p.haptics}"><i></i></button></div></section>
  ${admin ? `<section class="panel"><h3>${ic('chat')}Invite messages</h3><p class="muted">What’s filled in when you text or email someone their link. Use {name}, {client} and {link}.</p>
    <label class="l" for="sim">New invite</label><textarea class="f" id="sim" rows="5">${h(me.settings?.inviteMsg || DEF_INVITE)}</textarea>
    <label class="l" for="srm">New sign in link</label><textarea class="f" id="srm" rows="4">${h(me.settings?.resetMsg || DEF_RESET)}</textarea>
    <div class="sact"><button class="btn sm ghost" data-defaults>Use the defaults</button><button class="btn brand sm" data-savemsg>Save messages</button></div></section>
  <section class="panel"><h3>${ic('lock')}Sign in</h3><p class="muted">You sign in to the portal with your /admin password. Changing that password in Vercel signs every device out.</p></section>
  <section class="panel" data-dbx><h3>${ic('folder')}Dropbox</h3><p class="muted">Checking…</p></section>
  <section class="panel"><h3>${ic('dl')}Backup</h3><p class="muted">Download everything in the portal (clients, people, projects, messages and the file list) as one file. Files themselves stay in your storage.</p><button class="btn sm" data-backup>${ic('dl')}Download backup</button></section>
  <section class="panel"><h3>${ic('users')}Clients</h3><p class="muted">Names, links, colours, logos and who can sign in.</p><button class="btn sm" data-clients2>Manage clients</button></section>`
  : `<section class="panel"><h3>${ic('user')}Your profile</h3><label class="l" for="sn" style="margin-top:0">Name</label><input class="f" id="sn" value="${h(me.name || '')}" autocomplete="name"><label class="l">Email</label><input class="f" value="${h(me.email)}" readonly><p class="muted" style="margin-top:8px">To change your email, ask Nate.</p><div class="sact"><button class="btn brand sm" data-saveme>Save</button></div></section>
  <section class="panel"><h3>${ic('lock')}Password</h3><form class="pwf"><input type="email" value="${h(me.email)}" autocomplete="username" hidden><input class="f" type="password" name="cur" placeholder="Current password" autocomplete="current-password" required><input class="f" type="password" name="nw" placeholder="New password, 8 characters or more" autocomplete="new-password" minlength="8" required><div class="sact"><button class="btn brand sm">Change password</button></div></form><p class="muted">This signs you out on your other devices.</p></section>`}
  <section class="panel"><h3>${ic('out')}Account</h3><p class="muted">${admin ? 'Signed in as the studio.' : `Signed in as ${h(me.email)}.`}</p><button class="btn sm" data-signout>${ic('out')}Sign out</button></section></div>`;
  $$('[data-pref]', m).forEach(g => $$('button', g).forEach(b => b.onclick = () => { setPref(g.dataset.pref, b.dataset.val); $$('button', g).forEach(x => x.classList.toggle('on', x === b)); buzz(5) }));
  $$('[data-tog]', m).forEach(b => b.onclick = () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); setPref(b.dataset.tog, v); buzz(8) });
  $('[data-push]', m) && ($('[data-push]', m).onclick = () => pushState === 'on' ? disablePush() : enablePush());
  $('[data-mailn]', m) && ($('[data-mailn]', m).onclick = async e => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); try { const r = await api('notePrefs', { email: v }); NOTES.prefs = { ...NOTES.prefs, ...r.prefs }; toast(v ? 'Emails on' : 'Emails off') } catch (err) { toast(err.message); b.setAttribute('aria-pressed', !v) } });
  $('[data-testpush]', m) && ($('[data-testpush]', m).onclick = async () => { try { await api('testPush'); toast('Sent. It should pop up in a moment.') } catch (err) { toast(err.message) } });
  $('[data-testmail]', m) && ($('[data-testmail]', m).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const r = await api('testMail'); toast('Sent to ' + r.to + '. Check your inbox.') } catch (err) { toast(err.message) } b.disabled = false });
  $('[data-signout]', m).onclick = async () => { await api('logout').catch(() => {}); me = null; location.hash = ''; showGate() };
  if (admin) {
    $('[data-defaults]', m).onclick = () => { $('#sim', m).value = DEF_INVITE; $('#srm', m).value = DEF_RESET };
    $('[data-savemsg]', m).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const r = await api('saveSettings', { settings: { inviteMsg: $('#sim', m).value === DEF_INVITE ? '' : $('#sim', m).value, resetMsg: $('#srm', m).value === DEF_RESET ? '' : $('#srm', m).value } }); me.settings = r.settings; toast('Messages saved') } catch (err) { toast(err.message) } b.disabled = false };
    $('[data-backup]', m).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const r = await api('backup'); const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `client-portal-backup-${r.at.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Backup downloaded') } catch (err) { toast(err.message) } b.disabled = false };
    $('[data-clients2]', m).onclick = () => openClients();
    api('dropbox').then(d => drawDropbox(m, d)).catch(e => drawDropbox(m, { state: 'err', error: e.message }));
  } else {
    $('[data-saveme]', m).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const r = await api('profile', { name: $('#sn', m).value }); me.name = r.name; shell(); render(); toast('Saved') } catch (err) { toast(err.message) } b.disabled = false };
    $('.pwf', m).onsubmit = async e => { e.preventDefault(); const f = e.target, b = $('button', f); b.disabled = true; try { await api('changePassword', { current: f.cur.value, next: f.nw.value }); f.reset(); toast('Password changed') } catch (err) { toast(err.message); buzz(30) } b.disabled = false };
  }
}

// Nate's Dropbox: open it, allow the portal, paste the code back
const gb = n => n > 1e12 ? (n / 1e12).toFixed(1) + ' TB' : n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.round(n / 1e6) + ' MB';
function drawDropbox(m, d) {
  const p = $('[data-dbx]', m); if (!p) return; const top = `<h3>${ic('folder')}Dropbox</h3>`;
  if (d.state === 'on') { p.innerHTML = `${top}<p class="muted">Connected${d.name ? ` as ${h(d.name)}` : ''}${d.email ? `, ${h(d.email)}` : ''}. The portal can save and read files in its own folder, and nothing else in your Dropbox.${d.total ? ` You’re using ${gb(d.used)} of ${gb(d.total)}.` : ''}</p><button class="btn sm ghost" data-doff>Disconnect</button>`;
    $('[data-doff]', p).onclick = async e => { if (!confirm('Disconnect Dropbox? The portal won’t be able to reach the files there until you connect it again. Nothing gets deleted.')) return; e.currentTarget.disabled = true; try { drawDropbox(m, await api('dropboxOff')) } catch (err) { toast(err.message); drawDropbox(m, d) } }; return }
  if (d.state === 'keys') { p.innerHTML = `${top}<p class="muted">Add DROPBOX_APP_KEY and DROPBOX_APP_SECRET in Vercel, then redeploy. The connect button shows up here.</p>`; return }
  if (d.state !== 'off') { p.innerHTML = `${top}<p class="muted">${h(d.error || 'Couldn’t check Dropbox.')}</p>`; return }
  p.innerHTML = `${top}<p class="muted">${d.error ? h(d.error) : 'Open Dropbox, press Allow, then paste the code it gives you here.'}</p><a class="btn sm brand" href="${h(d.url)}" target="_blank" rel="noopener">${ic('link')}Open Dropbox</a><form class="dbf"><label class="l" for="dbc">Code from Dropbox</label><input class="f" id="dbc" name="code" autocomplete="off" autocapitalize="off" spellcheck="false" required><div class="sact"><button class="btn brand sm">Connect</button></div></form>`;
  $('.dbf', p).onsubmit = async e => { e.preventDefault(); const b = $('.dbf .btn', p); b.disabled = true; b.textContent = 'Connecting…'; try { drawDropbox(m, await api('dropboxConnect', { code: e.target.code.value })); toast('Dropbox is connected'); buzz(12) } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Connect' } };
}

// press N anywhere (outside a text box) to start a new request
addEventListener('keydown', e => { if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || !me || !cid || $('.sheet') || $('.viewer') || $('.tour') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return; e.preventDefault(); newRequest() });
