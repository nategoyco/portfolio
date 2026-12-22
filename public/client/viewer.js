// Full size viewer for pictures, PDFs, video, Photoshop files and the rest
import { fileUrl, kindOf, pvLib } from './core.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const X = { minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', x: 'M6 6l12 12M18 6 6 18', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6', audio: 'M9 18V5l11-2v13M6 15a3 3 0 1 0 0 6 3 3 0 1 0 0-6M17 13a3 3 0 1 0 0 6 3 3 0 1 0 0-6', file: 'M7 3.5h7l4 4v13H7zM14 3.5v4h4' }, ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${X[n] || X.file}"/></svg>`;
const ext = n => (String(n).split('.').pop() || 'file').slice(0, 4).toUpperCase(), size = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB', fileIcon = () => 'file', buzz = n => { try { navigator.vibrate?.(n) } catch {} };
let backfill = () => {};
export function view1(list, p, save) { backfill = save || (() => {});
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
    $('.bar span', v).innerHTML = `${h(f.name)}<small>${list.length > 1 ? `${i + 1} of ${list.length}` : ''}${f.size ? ', ' + size(f.size) : ''}</small>`; $('.dlb', v).href = fileUrl(f.p, { n: f.name, dl: 1 });
    const showImg = src => { mode = 'img'; alt.hidden = true; alt.innerHTML = ''; img.hidden = false; img.alt = f.name; img.src = src; v.classList.remove('doc'); $('.vhint', v).hidden = false };
    const showAlt = html => { mode = 'alt'; img.hidden = true; img.removeAttribute('src'); alt.hidden = false; alt.innerHTML = html; v.classList.add('doc'); $('.vhint', v).hidden = true };
    const card = (msg = '') => showAlt(`<div class="vcard">${f.pv ? `<img src="${fileUrl(f.pv)}" alt="">` : `<span class="vic">${ic(fileIcon(f))}</span>`}<b>${h(f.name)}</b><small>${ext(f.name)} file${f.size ? ', ' + size(f.size) : ''}${msg ? ', ' + msg : ''}</small><a class="btn" href="${fileUrl(f.p, { n: f.name, dl: 1 })}">${ic('dl')}Download</a></div>`);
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
        $('.bar small', v).insertAdjacentText('beforeend', `, ${doc.numPages} page${doc.numPages > 1 ? 's' : ''}`);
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
