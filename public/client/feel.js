// The feel of the portal: springs, the light behind the artwork, sound, and the burst when something is approved.
export const RM = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// a real spring as a CSS easing. bounce 0 is smooth, .5 is playful
export const spring = (bounce = .3) => { const z = 1 - bounce, a = 6.9, w = a / z, wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z)), p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push((z >= .999 ? 1 - Math.exp(-a * t) * (1 + a * t) : 1 - Math.exp(-a * t) * (Math.cos(wd * t) + a / wd * Math.sin(wd * t))).toFixed(4)) } p[60] = 1; return `linear(${p.join(',')})` };
const ok = CSS.supports('transition-timing-function', 'linear(0,1)');
export const E = { soft: ok ? spring(.12) : 'cubic-bezier(.16,1,.3,1)', pop: ok ? spring(.42) : 'cubic-bezier(.3,1.5,.4,1)', mid: ok ? spring(.27) : 'cubic-bezier(.3,1.25,.4,1)', out: 'cubic-bezier(.16,1,.3,1)', in: 'cubic-bezier(.5,0,.9,.4)' };
if (ok) document.documentElement.style.setProperty('--spring', E.mid);
export const an = (el, k, d = 600, e = E.out, delay = 0, o = {}) => el ? el.animate(k, { duration: RM() ? 1 : d, easing: e, delay: RM() ? 0 : delay, fill: 'backwards', ...o }) : { finished: Promise.resolve(), cancel() {} };
export const wait = ms => new Promise(r => setTimeout(r, RM() ? Math.min(ms, 60) : ms));
export const leave = async (els, k = { opacity: 0, transform: 'translateY(-14px)', filter: 'blur(10px)' }, d = 260, gap = 25) => { await Promise.all([els].flat().filter(Boolean).map((el, i) => an(el, [{}, k], d, 'cubic-bezier(.4,0,1,1)', i * gap, { fill: 'both' }).finished.catch(() => {}))) };
export const words = (el, delay = 0, gap = 70) => { el.setAttribute('aria-label', el.textContent); el.innerHTML = el.textContent.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' '); [...el.children].forEach((s, i) => an(s, [{ opacity: 0, transform: 'translateY(.42em) rotate(3deg)', filter: 'blur(16px)' }, { opacity: 1, filter: 'blur(0)', offset: .5 }, { transform: 'none', filter: 'blur(0)' }], 1000, E.soft, delay + i * gap)) };
export const letters = (el, delay = 0, gap = 38) => { const t = el.textContent; el.setAttribute('aria-label', t); el.innerHTML = [...t].map(c => `<span class="w" aria-hidden="true">${c}</span>`).join(''); [...el.children].forEach((s, i) => an(s, [{ opacity: 0, transform: 'translateY(.6em) scale(.7) rotate(8deg)', filter: 'blur(12px)' }, { opacity: 1, filter: 'blur(0)', offset: .4 }, { transform: 'none', filter: 'blur(0)' }], 900, E.pop, delay + i * gap)) };
export const rise = (els, delay = 0, gap = 60, y = 26) => [els].flat().filter(Boolean).forEach((el, i) => an(el, [{ opacity: 0, transform: `translateY(${y}px)`, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)', offset: .5 }, { transform: 'none', filter: 'blur(0)' }], 850, E.soft, delay + i * gap));
// grow one picture out of where another one was
export function morph(el, from, { d = 900, e = E.soft, spin = 0 } = {}) {
  const to = el.getBoundingClientRect(); if (!from || !to.width || RM()) return an(el, [{ opacity: 0 }, { opacity: 1 }], 200);
  const s = Math.max(from.width / to.width, from.height / to.height), ix = Math.max(0, (to.width - from.width / s) / 2), iy = Math.max(0, (to.height - from.height / s) / 2);
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, r = parseFloat(getComputedStyle(el).borderRadius) || 0, pic = el.querySelector('.pic');
  if (pic) an(pic, [{ clipPath: `inset(${iy}px ${ix}px round ${(from.r ?? 24) / s}px)` }, { clipPath: `inset(0px 0px round ${r}px)` }], d * .8, E.out);
  an(el.querySelector('.sh'), [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], d);
  return an(el, [{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(${spin}deg)` }, { transform: 'none' }], d, e);
}
export const buzz = p => { try { navigator.vibrate?.(p) } catch {} };

// ---------- light: the artwork's own colours, drifting behind everything
const amb = document.getElementById('amb'), ax = amb.getContext('2d'), pal = { gen: [[225, 95, 40], [150, 40, 25], [120, 30, 60], [180, 60, 30], [90, 25, 40], [70, 20, 60]] };
// title card colors, most different first: lightness, strength, hue. Past the list, new ones are worked out so none repeat
const TONES = [[.62, .21, 36], [.52, .19, 262], [.5, .12, 158], [.5, .2, 305], [.68, .14, 75], [.55, .1, 205], [.62, .21, 358], [.29, .004, 90], [.92, .03, 88], [.45, .18, 24], [.83, .18, 125], [.37, .17, 280], [.8, .09, 235], [.43, .07, 52], [.52, .23, 335], [.88, .08, 165], [.31, .07, 255], [.84, .08, 50], [.35, .07, 150], [.82, .08, 300], [.33, .12, 8], [.54, .03, 250], [.89, .16, 97], [.74, .11, 195], [.84, .08, 5], [.5, .09, 112]];
const toneOf = n => TONES[n] || [[.46, .6, .8][n % 3], .1 + (n % 4) * .02, (n * 137.508) % 360];
const stops = n => { const [l, c, h] = toneOf(n), lt = l > .72, k = (l, c, h) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`; return [k(Math.min(.98, l + (lt ? .07 : .17)), c * .75, h + 14), k(l, c, h), k(lt ? l - .13 : l * .42, c * .6, h - 22)] };
export const toneCss = n => { const [a, b, c] = stops(n); return `background:radial-gradient(120% 130% at 20% 0,${a},${b} 48%,${c});color:${toneOf(n)[0] > .72 ? '#1a1815' : '#fff'}` };
const tonePal = n => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }), rgb = stops(n).map(s => { x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }), dim = ([r, g, b], k) => { const m = r * .3 + g * .59 + b * .11, q = k * (m > 125 ? 125 / m : 1); return [r * q, g * q, b * q] }; return [dim(rgb[0], 1), dim(rgb[1], .8), dim(rgb[1], .6), dim(rgb[1], 1), dim(rgb[2], 1), dim(rgb[1], .45)] };
const L = { cur: null, to: null, i: .1, it: .5, iv: 0, px: .5, py: .4, tx: .5, ty: .4, t: 0 };
export async function palette(src) {
  if (pal[src]) return pal[src]; if (/^t:\d+$/.test(src)) return pal[src] = tonePal(+src.slice(2)); const im = new Image(); im.src = src; await im.decode().catch(() => {});
  const c = document.createElement('canvas'); c.width = 12; c.height = 8; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; try { x.drawImage(im, 0, 0, 12, 8) } catch {} const d = x.getImageData(0, 0, 12, 8).data, out = [], picks = [];
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 3; gx++) { let best = [40, 40, 38], bs = -1; for (let y = gy * 4; y < gy * 4 + 4; y++) for (let q = gx * 4; q < gx * 4 + 4; q++) { const i = (y * 12 + q) * 4, p = [d[i], d[i + 1], d[i + 2]], mx = Math.max(...p), sat = mx - Math.min(...p), near = picks.filter(k => Math.hypot(k[0] - p[0], k[1] - p[1], k[2] - p[2]) < 95).length, s = (sat + mx * .3) * (1 - Math.min(.7, near * .38)); if (s > bs) { bs = s; best = p } }
    picks.push(best); const m = (best[0] + best[1] + best[2]) / 3; let v = best.map(k => Math.max(0, Math.min(255, m + (k - m) * 1.55))); const lum = v[0] * .3 + v[1] * .59 + v[2] * .11, cap = lum > 125 ? 125 / lum : 1; out.push(v.map(k => k * cap)) }
  return pal[src] = out;
}
export const light = async (src, level) => { if (level != null) L.it = level; if (src) { L.to = await palette(src); L.cur ||= L.to.map(c => [...c]); document.documentElement.style.setProperty('--glow', `rgb(${L.to[1].map(Math.round)})`) } };
export const flare = v => { L.i = Math.max(L.i, v) };
export const setLight = v => { L.light = v };
addEventListener('pointermove', e => { L.tx = e.clientX / innerWidth; L.ty = e.clientY / innerHeight }, { passive: true });
let last = 0; (function tick(now = 0) {
  requestAnimationFrame(tick); if (document.hidden || now - last < 30 || !L.cur) return; const dt = Math.min(.1, (now - last) / 1000); last = now; if (!RM()) L.t += dt;
  const k = 1 - Math.exp(-dt * 2.6); L.i += (L.it - L.i) * (1 - Math.exp(-dt * 3.4)); L.px += (L.tx - L.px) * k; L.py += (L.ty - L.py) * k;
  L.cur.forEach((c, i) => c.forEach((v, j) => c[j] += (L.to[i][j] - v) * k));
  const w = 80, h = 50; ax.globalCompositeOperation = 'source-over'; const lt = L.light, base = lt ? '247,246,243' : '11,11,10'; ax.fillStyle = `rgb(${base})`; ax.fillRect(0, 0, w, h); ax.globalCompositeOperation = lt ? 'multiply' : 'lighter';
  L.cur.forEach((c0, i) => { const mx = Math.max(...c0, 1), c = lt ? c0.map(v => 255 - (255 - v / mx * 255) * .72) : c0, gx = i % 3, gy = i / 3 | 0, t = L.t * .32, x = w * (.1 + gx * .4 + Math.sin(t + i * 2.1) * .1 + (L.px - .5) * .1 * (gx + 1) * .6), y = h * (.02 + gy * .55 + Math.cos(t * .8 + i * 1.7) * .13 + (L.py - .5) * .12), r = w * (.4 + Math.sin(t * .7 + i) * .05), g = ax.createRadialGradient(x, y, 0, x, y, r), a = L.i * (lt ? .95 : .62); g.addColorStop(0, `rgba(${c.map(Math.round)},${Math.min(1, a)})`); g.addColorStop(.5, `rgba(${c.map(Math.round)},${Math.min(1, a) * .35})`); g.addColorStop(1, `rgba(${c.map(Math.round)},0)`); ax.fillStyle = g; ax.fillRect(0, 0, w, h) });
  ax.globalCompositeOperation = 'source-over'; const v = ax.createLinearGradient(0, 0, 0, h), dk = Math.max(0, .82 - L.i * .45); v.addColorStop(.35, `rgba(${base},0)`); v.addColorStop(1, `rgba(${base},${dk})`); ax.fillStyle = v; ax.fillRect(0, 0, w, h);
})();
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255 } x.putImageData(d, 0, 0); document.getElementById('grain').style.background = `url(${c.toDataURL()})` }

// ---------- sound: soft, round tones, all in one small file (calm.wav, 16 bit, 16 kHz). Off switch in the account menu
// where each one sits in the file: first sample, how many
const CUE = {"tap": [0, 1371], "pop": [1531, 1882], "open": [3573, 4857], "close": [8590, 4616], "sent": [13366, 5874], "land": [19400, 3517], "tick": [23077, 1170], "step": [24407, 5740], "meet": [30307, 12694], "win": [43161, 18702]}, NOTES = [1, 1.122, 1.335, 1.498, 1.782, 2, 2.245];
let ac, pcm, getting, on = true; try { on = localStorage.getItem('np:sound') !== '0' } catch {}
const bufs = {}, get = () => getting ||= fetch('/client/calm.wav').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(b => { pcm = new Int16Array(b, 44, (b.byteLength - 44) >> 1) }).catch(() => { getting = null });
export const soundOn = () => on; export const setSound = v => { on = v; if (v) get(); try { localStorage.setItem('np:sound', v ? 1 : 0) } catch {} };
if (on) setTimeout(get, 1200);
const play = (k, rate = 1) => {
  if (!on) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch {} ac = new C({ latencyHint: 'interactive' }) } // never pauses someone's music
    if (ac.state !== 'running') ac.resume().catch(() => {}); if (!pcm) return void get();
    const b = bufs[k] ||= (() => { const [i, n] = CUE[k], b = ac.createBuffer(1, n, 16000), d = b.getChannelData(0); for (let j = 0; j < n; j++) d[j] = pcm[i + j] / 32768; return b })(), s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(ac.destination); s.start();
  } catch {}
};
const near = () => .95 + Math.random() * .1; // small sounds change pitch a hair each time, so they never feel like a machine
export const snd = {
  tap: () => play('tap', near()), pop: () => play('pop', near()), open: () => play('open'), close: () => play('close'), tick: p => play('tick', 1 + p * .4),
  sent: () => play('sent'), land: () => play('land'), meet: () => play('meet'), win: () => play('win'), step: n => play('step', NOTES[Math.min(6, n)]),
};
export const holdHum = { start: () => play('pop'), set() {}, stop() {} }; // a pick being sent: one soft pop, then snd.win when it lands

// ---------- burst: little pieces of the artwork itself
const fx = document.getElementById('fx'), fc = fx.getContext('2d'); let bits = [], run = false;
export function burst(img, r, n = 120) {
  if (RM()) return; const dpr = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 380 + Math.random() * 980, u = Math.random(), v = Math.random(), s = 7 + Math.random() ** 2 * 24, sq = iw * .06; bits.push({ x: r.left + r.width * u, y: r.top + r.height * v, vx: Math.cos(a) * sp + (u - .5) * 700, vy: Math.sin(a) * sp * .8 - 420, w: s, h: s * (.5 + Math.random() * .8), rot: a, vr: (Math.random() - .5) * 13, fl: Math.random() * 6, vf: 4 + Math.random() * 9, t: 0, life: 1.7 + Math.random() * 1.5, sx: u * (iw - sq), sy: v * (ih - sq), sq, img, round: Math.random() < .25 }) }
  if (!run) { run = true; let p = performance.now(); (function f(now) { const dt = Math.min(.033, (now - p) / 1000); p = now; fc.setTransform(dpr, 0, 0, dpr, 0, 0); fc.clearRect(0, 0, innerWidth, innerHeight); bits = bits.filter(b => (b.t += dt) < b.life && b.y < innerHeight + 60);
    for (const b of bits) { const q = Math.exp(-dt * 2.1); b.vx *= q; b.vy = b.vy * q + 780 * dt; b.x += b.vx * dt + Math.sin(b.t * 3 + b.fl) * .5; b.y += b.vy * dt; b.rot += b.vr * dt * q; b.fl += b.vf * dt; fc.save(); fc.globalAlpha = Math.min(1, (b.life - b.t) * 2.2); fc.translate(b.x, b.y); fc.rotate(b.rot); fc.scale(1, Math.cos(b.fl) * .85 + .15); fc.beginPath(); fc.roundRect ? fc.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, b.round ? b.w : 3) : fc.rect(-b.w / 2, -b.h / 2, b.w, b.h); fc.clip(); fc.drawImage(b.img, b.sx, b.sy, b.sq, b.sq, -b.w / 2, -b.h / 2, b.w, b.h); fc.restore() }
    if (bits.length) requestAnimationFrame(f); else { run = false; fc.clearRect(0, 0, innerWidth, innerHeight) } })(p) }
}
// throw a picture along an arc to somewhere else on screen
export async function fly(src, from, to, { d = 850, html } = {}) {
  const w = document.createElement('div'); w.className = 'fly'; w.innerHTML = `<div style="width:${from.width}px;height:${from.height}px">${html || `<img src="${src}" alt="">`}</div>`; document.body.append(w); const i = w.firstChild, s = Math.max(.05, to.width / from.width), cx = r => r.left + r.width / 2, cy = r => r.top + r.height / 2, x0 = from.left, y0 = from.top, x1 = cx(to) - from.width / 2, y1 = cy(to) - from.height / 2, up = y1 < y0;
  an(w, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], d, up ? 'cubic-bezier(.5,0,.3,1)' : 'cubic-bezier(.3,0,.4,1)', 0, { fill: 'both' });
  await an(i, [{ transform: `translateY(${y0}px) scale(1)` }, { transform: `translateY(${y0 + (up ? 30 : -50)}px) scale(${.6 + s * .4}) rotate(${up ? 5 : -4}deg)`, offset: .35 }, { transform: `translateY(${y1}px) scale(${s})` }], d, 'cubic-bezier(.45,0,.25,1)', 0, { fill: 'both' }).finished.catch(() => {}); w.remove();
}
