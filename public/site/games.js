// The games shelf: cases you can browse, open and turn over, drawn by components/shelf3d.js. Also the few that peek up from "games" on the home page.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), el = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // sizes of the real boxes, in millimetres, and the colour of the plastic
  const BOX = { Xbox: { w: 135, h: 190, d: 14, c: '#2f7a35' }, PS2: { w: 135, h: 190, d: 14, c: '#1d1f24' }, 'Xbox 360': { w: 135, h: 190, d: 14, c: '#8cc63f', band: '#f2f4ef', ink: '#4f7d1c' }, 'Xbox One': { w: 135, h: 171, d: 14, c: '#107c10', band: '#107c10', ink: '#fff' }, PS4: { w: 135, h: 171, d: 14, c: '#1f4fa3', band: '#1f4fa3', ink: '#fff' }, PS5: { w: 135, h: 171, d: 14, c: '#2a5cc0', band: '#f3f4f6', ink: '#111' }, Switch: { w: 105, h: 170, d: 11, c: '#e9e9ea', band: '#d8232a', ink: '#fff', card: 1 } };
  const spine = (g, b) => `<i style="background:${b.band};color:${b.ink}"><u>${g.on}</u></i><b>${esc(g.title)}</b>`;

  // ---- the shelf page
  const shelf = document.getElementById('shelf'); if (!shelf) return peek();
  const G = JSON.parse(document.getElementById('games').textContent), $ = s => document.querySelector(s), N = G.length;
  const card = i => G[i].on === 'Switch';
  // springs: where the shelf is, how open the case is, and which side is facing
  const sp = v => ({ v, s: 0, to: v }), pos = sp(3), open = sp(0), turn = sp(0), tx = sp(0), ty = sp(0), spin = sp(0), yaw = sp(0), pitch = sp(0);
  const move = (o, k, c, dt) => { const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) { o.s += ((o.to - o.v) * k - o.s * c) * dt / n; o.v += o.s * dt / n } if (still) { o.v = o.to; o.s = 0 } return Math.abs(o.to - o.v) > .0004 || Math.abs(o.s) > .004 };
  let now = 3, raf = 0, last = 0;
  let view = null; const paint = () => view && view.paint({ pos: pos.v, open: open.v, turn: turn.v, tx: tx.v, ty: ty.v, flip: flip.v, spin: spin.v, yaw: yaw.v, pitch: pitch.v });
  const flip = sp(0);
  function frame(t) { raf = 0; const dt = Math.min(.04, (t - last) / 1000 || .016); last = t; let on = false; for (const [o, k, c] of [[pos, 95, 17], [open, 80, 15], [turn, 70, 14], [tx, 60, 14], [ty, 60, 14], [flip, 42, 11], [spin, 9, 4.6], [yaw, 90, 15], [pitch, 90, 15]]) on = move(o, k, c, dt) || on;
    paint(dt); if (on) wake() }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame) }, kick = () => { if (!raf) last = performance.now(); wake() };
  function tell() { const g = G[now]; $('#g-name').textContent = g.title; $('#g-on').textContent = g.on + ', ' + g.year; $('#g-say').textContent = g.say || 'Nate’s note about this one goes here.'; $('#g-say').classList.toggle('dim', !g.say); $('#g-open').textContent = open.to ? 'Close the case' : 'Open the case'; $('#g-turn').textContent = open.to ? card(now) ? flip.to ? 'Put it back' : 'Take it out' : 'Flip the disc' : turn.to % 2 ? 'Show the front' : 'Turn it over'; $('#g-prev').disabled = !now; $('#g-next').disabled = now == N - 1 }
  function go(i, quiet) { i = clamp(i, 0, N - 1); if (i !== now) { const w = i > now ? 'right' : 'left'; now = i; open.to = 0; turn.to = 0; flip.to = 0; level(); if (!quiet) sfx(w, i) } pos.to = i; tell(); kick() }
  const level = () => { yaw.to = pitch.to = 0; yaw.v %= 360 };
  function toggle() { if (turn.to) { turn.to = 0; } open.to = open.to ? 0 : 1; level(); if (!open.to) flip.to = 0; else spin.to += 720; sfx(open.to ? 'open' : 'shut'); tell(); kick() }
  $('#g-open').onclick = toggle; $('#g-turn').onclick = () => { if (open.to) flip.to = flip.to ? 0 : 1; else turn.to = turn.to ? 0 : 1; sfx('turn'); tell(); kick() }; $('#g-prev').onclick = () => go(now - 1); $('#g-next').onclick = () => go(now + 1);
  shelf.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); go(now + k) } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() } });
  // drag to browse. A press without a drag picks a case, or opens the one in front
  let drag = null, over = -1;
  shelf.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, from: pos.v, t: e.timeStamp, m: 0, v: 0, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, hit: view ? view.pick(e.clientX, e.clientY) : -1 } });
  addEventListener('pointermove', e => { const r = shelf.getBoundingClientRect(); if (e.pointerType === 'mouse') { tx.to = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); ty.to = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); kick() }
    if (!drag) { if (e.pointerType !== 'mouse' || !view) return; const k = e.target.closest?.('#shelf') ? view.pick(e.clientX, e.clientY) : -1; if (k !== over) { over = k; shelf.classList.toggle('over', k >= 0); if (k >= 0) sfx('hover', k) } return } const d = e.clientX - drag.x; if (!drag.m && (Math.abs(d) > 7 || (open.to && Math.abs(e.clientY - drag.y) > 7))) { drag.m = 1; try { shelf.setPointerCapture(e.pointerId) } catch {} shelf.classList.add('held'); drag.spin = !!open.to; if (!drag.spin) { turn.to = 0; tell() } } if (!drag.m) return;
    if (drag.spin) { yaw.to += (e.clientX - drag.lx) * .5; pitch.to = clamp(pitch.to + (e.clientY - drag.ly) * .4, -75, 75); drag.lx = e.clientX; drag.ly = e.clientY; kick(); return }
    drag.v = (e.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.lt); drag.lx = e.clientX; drag.lt = e.timeStamp; pos.to = clamp(drag.from - d / (innerWidth > 700 ? 210 : 120), -.4, N - .6); const n = clamp(Math.round(pos.to), 0, N - 1); if (n !== now) { sfx(n > now ? 'right' : 'left', n); now = n; tell() } kick() });
  const drop = e => { if (!drag) return; const D = drag; drag = null; shelf.classList.remove('held'); if (D.spin) return; if (D.m) go(Math.round(pos.to - D.v * .9)); else if (e.type === 'pointerup' && D.hit >= 0) { const i = D.hit; i === now ? toggle() : (go(i, true), sfx('select')) } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  let acc = 0, at = 0; shelf.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp - at > 260) acc = 0; at = e.timeStamp; acc += e.deltaX; if (Math.abs(acc) > 70) { go(now + Math.sign(acc)); acc = 0 } }, { passive: false });

  // ---- sound. An original tune and a few small noises, made here. It waits for a press, because browsers insist
  let ac, bus, room, playing = false, timer; const muted = () => { try { return localStorage.getItem('ng-sound') === 'off' } catch { return false } }, tune = $('#tune');
  function wire(x) { ac = x; const c = x.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; c.connect(x.destination); bus = x.createGain(); bus.connect(c); const n = x.sampleRate * 1.6 | 0, b = x.createBuffer(2, n, x.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .35; d[i] = l * Math.pow(1 - i / n, 3) * .6 } } const v = x.createConvolver(); v.buffer = b; room = x.createGain(); room.gain.value = .22; room.connect(v); v.connect(bus) }
  const setup = () => { if (!ac) wire(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== 'running') ac.resume() }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const osc = (type, f, t, g, a, d, to = bus, wet) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + a + d); o.connect(v); v.connect(to); if (wet) v.connect(room); o.start(t); o.stop(t + a + d + .05); return o };
  const noise = (t, g, d, f, q) => { if (!noise.b || noise.b.sampleRate !== ac.sampleRate) { const n = ac.sampleRate, b = noise.b = ac.createBuffer(1, n, n), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1 } const s = ac.createBufferSource(), k = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise.b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(k); k.connect(v); v.connect(bus); s.start(t, Math.random() * .5, d + .02) };
  // small bright console noises, one for each thing you do. Put your own in public/games/sounds with the same name (hover, select, left, right, open, shut, turn) to use those instead
  const own = {}; for (const f of JSON.parse(shelf.dataset.sounds || '[]')) own[f.replace(/\.\w+$/, '')] = f;
  const slide = (type, a, b, t, d, g, wet) => { const o = osc(type, a, t, g, .006, d, bus, wet); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d * .7); return o };
  function sfx(what, i = 0) { if (muted() || (what === 'hover' && !ac)) return; try { setup() } catch { return } const t = ac.currentTime + .004;
    if (own[what]) { const play = b => { const n = ac.createBufferSource(); n.buffer = b; n.connect(bus); n.start() }; const c = own[what]; if (typeof c === 'string') own[what] = fetch('/games/sounds/' + encodeURIComponent(c)).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)); own[what].then(play).catch(() => { delete own[what] }); return }
    if (what === 'hover') { osc('sine', 1568, t, .045, .002, .05); osc('sine', 2349, t + .018, .03, .002, .06, bus, 1) }
    if (what === 'left' || what === 'right') { const u = what === 'right', n = hz(72 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8]); slide('sine', n * (u ? .8 : 1.26), n, t, .13, .1, 1); osc('triangle', n * 2, t + .03, .025, .003, .1, bus, 1); noise(t, .035, .09, u ? 3600 : 2600, .8) }
    if (what === 'select') { osc('sine', 1047, t, .1, .003, .1, bus, 1); osc('sine', 1568, t + .07, .11, .003, .24, bus, 1); osc('triangle', 3136, t + .07, .02, .002, .12, bus, 1) }
    if (what === 'open') { noise(t, .32, .03, 2400, 1.4); noise(t + .045, .2, .05, 1300, 1.2); [784, 988, 1175, 1568].forEach((f, k) => osc('sine', f, t + .1 + k * .055, .075, .004, .3, bus, 1)) }
    if (what === 'shut') { slide('sine', 988, 523, t, .16, .09, 1); noise(t + .18, .38, .035, 1700, 1.2); osc('sine', 130, t + .18, .16, .002, .09) }
    if (what === 'turn') { slide('sine', 660, 1320, t, .12, .07, 1); noise(t, .06, .12, 1500, .7) } }
  // the music streams from public/games/sounds/music.mp3 and goes round and round
  let song, vol; function music(on) { playing = on; tune.setAttribute('aria-pressed', on); tune.textContent = on ? 'Stop music' : 'Play music'; if (on) { setup(); if (!song) { song = new Audio('/games/sounds/' + encodeURIComponent(own.music)); song.loop = true; vol = ac.createGain(); vol.gain.value = 0; ac.createMediaElementSource(song).connect(vol); vol.connect(ac.destination) } clearTimeout(timer); vol.gain.cancelScheduledValues(0); vol.gain.setTargetAtTime(.8, ac.currentTime, .08); song.play().catch(() => {}) } else if (song) { vol.gain.cancelScheduledValues(0); vol.gain.setTargetAtTime(0, ac.currentTime, .06); timer = setTimeout(() => song.pause(), 400) } try { localStorage.setItem('ng-music', on ? 'on' : 'off') } catch {} }
  if (!own.music) tune.hidden = true;
  tune.onclick = e => { e.stopPropagation(); first = false; music(!playing) };
  // the first press anywhere starts it, unless it was turned off last time
  let first = true; addEventListener('pointerup', e => { if (!first || !own.music || e.target.closest?.('a,#tune')) return; first = false; let off = muted(); try { off ||= localStorage.getItem('ng-music') === 'off' } catch {} if (!off) try { music(true) } catch {} });
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume() });
  addEventListener('resize', kick); window.__shelf3d.then(m => m.make(document.getElementById('cases'), G, { start: now, dirty: kick, done: () => shelf.classList.add('full') })).then(v => { view = v; window.__shelf.view = v; if (!still) pos.v = now - 1.2; kick(); shelf.classList.add('up') }).catch(e => { console.error(e); shelf.classList.add('flat') }); document.documentElement.classList.add('shelved'); tell(); window.__shelf = { settle() { for (const o of [pos, open, turn, tx, ty, flip, spin, yaw, pitch]) { o.v = o.to; o.s = 0 } if (raf) cancelAnimationFrame(raf); raf = 0; paint() }, go, toggle, get now() { return now }, get playing() { return playing } };

  // ---- the home page: spines that rise from the bottom while the word is under the cursor
  function peek() {
    const a = document.querySelector('a.play'); if (!a) return; let tray, root = document.documentElement, t;
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(t); if (!tray) { tray = el('peek'); tray.setAttribute('aria-hidden', 'true'); const L = JSON.parse(a.dataset.games); tray.innerHTML = L.map((g, i) => { const b = BOX[g.on] || BOX.PS4; return `<div style="--h:${b.h};--d:${b.d};--n:${i};--c:${b.c};${g.art ? `--a:${g.art[0]}">${spine(g, b)}` : `background:url(/games/${g.key}-spine.webp) 0 0/100% 100%">`}</div>` }).join(''); document.body.append(tray); tray.offsetWidth }
      const r = a.getBoundingClientRect(), w = tray.offsetWidth; tray.style.left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + 'px'; root.classList.add('playing') });
    const out = () => { clearTimeout(t); t = setTimeout(() => root.classList.remove('playing'), 60) }; a.addEventListener('pointerleave', out); addEventListener('pagehide', () => root.classList.remove('playing')) }
})();
