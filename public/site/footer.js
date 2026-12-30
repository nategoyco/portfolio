// The footer: real pieces of work drop in and pile up on the name. Grab one and throw it.
// The physics is matter-js (site/matter.js, MIT), fetched only when someone gets near the end of the page.
(() => {
  const foot = document.getElementById('footer'); if (!foot) return;
  const page = foot.querySelector('.page'), pile = foot.querySelector('.pile'), name = foot.querySelector('.name'), still = matchMedia('(prefers-reduced-motion: reduce)');
  // each piece: shape (width over height), and for shirts the outline, as parts of the picture measured from its middle
  const SHAPE = {"jesus_live":[1.0],"t_firm":[1.2144,[[-0.477,-0.276],[-0.292,-0.38],[-0.052,-0.472],[0.05,-0.47],[0.262,-0.398],[0.475,-0.282],[0.275,0.47],[-0.258,0.46]]],"next":[1.7778],"igaf":[1.0],"t_nona":[1.2261,[[-0.477,-0.272],[-0.27,-0.391],[-0.069,-0.467],[0.034,-0.471],[0.262,-0.397],[0.473,-0.278],[0.277,0.456],[0.006,0.469],[-0.263,0.456]]],"rts":[1.7778],"mav":[1.0],"t_ptlf":[0.8938,[[-0.465,-0.331],[-0.346,-0.395],[-0.094,-0.472],[0.096,-0.466],[0.453,-0.37],[0.46,-0.033],[0.329,0.452],[-0.163,0.47],[-0.278,0.455],[-0.451,-0.023]]],"swn":[1.0],"hosting":[1.7778],"t_beautiful":[1.2308,[[-0.472,-0.265],[-0.25,-0.398],[-0.058,-0.469],[0.047,-0.473],[0.286,-0.388],[0.475,-0.285],[0.278,0.458],[0.244,0.469],[-0.259,0.471]]],"summer":[1.7778],"bl_bf":[0.8]};
  // what falls, how wide, and where from (0 is the left edge, 1 the right). In the order they fall. Files are in /img
  const WIDE = [['jesus_live', 150, .2], ['t_firm', 215, .62], ['next', 210, .42], ['igaf', 140, .8], ['t_nona', 205, .1], ['rts', 200, .7], ['mav', 140, .33], ['t_ptlf', 185, .9], ['swn', 140, .52], ['hosting', 190, .25], ['t_beautiful', 210, .47], ['summer', 180, .78], ['bl_bf', 115, .6]];
  const SLIM = [['jesus_live', 84, .25], ['next', 116, .6], ['t_firm', 118, .8], ['igaf', 80, .4], ['rts', 112, .2], ['t_nona', 114, .7], ['mav', 78, .5], ['t_ptlf', 104, .3], ['summer', 100, .75]];
  let M, world, things = [], raf = 0, last = 0, left = 0, seen = false, dropped = false, held = null, age = 0, size = [0, 0];
  const load = () => load.p ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/site/matter.js'; s.onload = () => ok(M = window.Matter); s.onerror = () => { load.p = null; no() }; document.head.append(s) });

  function build() {
    cancelAnimationFrame(raf); raf = 0; held = null; age = 0; left = 0; pile.textContent = '';
    const { Engine, Bodies, Body, Composite, Vertices } = M, P = page.getBoundingClientRect(), k = P.width / page.offsetWidth || 1, W = page.offsetWidth, H = page.offsetHeight, r = name.getBoundingClientRect(), nw = r.width / k, nx = (r.left - P.left) / k, ny = (r.top - P.top) / k, nh = r.height / k;
    size = [W, H]; world = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 }); world.gravity.scale = .0016;
    // the letters, as narrow columns from the top of the ink to the bottom
    const path = name.querySelector('path'), vb = name.viewBox.baseVal, ctx = document.createElement('canvas').getContext('2d'), shape = new Path2D(path.getAttribute('d')), s = nw / vb.width, still0 = { isStatic: true, friction: .8, restitution: .05 }, col = 12, solid = [];
    for (let x = vb.x + col / 2; x < vb.x + vb.width; x += col) { let a = 0, b = 0; for (let y = vb.y + 1; y < vb.y + vb.height; y += 3) if (ctx.isPointInPath(shape, x, y)) { a ||= y; b = y } if (a) solid.push(Bodies.rectangle(nx + (x - vb.x) * s, ny + ((a + b) / 2 - vb.y) * s, (col + 1) * s, Math.max(6, (b - a) * s), still0)) }
    const wall = (x, y, w, h) => solid.push(Bodies.rectangle(x, y, w, h, still0)); wall(-50, H / 2 - 3000, 100, H + 6000); wall(W + 50, H / 2 - 3000, 100, H + 6000); wall(W / 2, ny + nh + 60, W * 2, 100);
    const slim = nw < 700, z = slim ? Math.min(1.5, nw / 362) : nw / 1336 * (nw < 1000 ? 1.25 : 1);
    things = (slim ? SLIM : WIDE).map(([id, w0, at], i) => {
      const [ar, out] = SHAPE[id], w = w0 * z, h = w / ar, x = Math.min(W - w * .6, Math.max(w * .6, W * at)), y = -h - i * (slim ? 90 : 105), o = { friction: .7, frictionStatic: .9, restitution: .12, density: .001, sleepThreshold: 45 };
      let body, off = { x: 0, y: 0 }; if (out) { const v = out.map(([a, b]) => ({ x: a * w, y: b * h })); off = Vertices.centre(v); body = Bodies.fromVertices(x, y, [v], o) } else body = Bodies.rectangle(x, y, w, h, o);
      Body.setAngle(body, (i * 37 % 11 / 11 - .5) * .7);
      const el = document.createElement('img'); el.src = `/img/${id}.webp`; el.alt = ''; el.draggable = false; el.className = out ? 'tee' : ''; el.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`; pile.append(el); return { el, body, off, w, h };
    });
    Composite.add(world.world, [...solid, ...things.map(t => t.body)]); draw();
  }
  function step() {
    age += 1 / 60; const { Body } = M;
    for (const t of things) { const b = t.body; if (b.isSleeping) continue; if (age < 3.2 && b !== held?.body) Body.setAngularVelocity(b, b.angularVelocity * .94 - b.angle * .006); // they land the right way up
      const v = Math.hypot(b.velocity.x, b.velocity.y); if (v > 42) Body.setVelocity(b, { x: b.velocity.x / v * 42, y: b.velocity.y / v * 42 }) }
    M.Engine.update(world, 1000 / 60);
  }
  const draw = () => { for (const { el, body: b, off, w, h } of things) { const c = Math.cos(b.angle), s = Math.sin(b.angle), x = b.position.x - (off.x * c - off.y * s), y = b.position.y - (off.x * s + off.y * c); el.style.transform = `translate(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px) rotate(${b.angle.toFixed(4)}rad)` } };
  const calm = () => !held && things.every(t => t.body.isSleeping);
  function loop(n) { raf = 0; if (!seen) return; left = Math.min(.05, left + (n - last) / 1000); last = n; while (left >= 1 / 60) { step(); left -= 1 / 60 } draw(); if (calm() || (age > 20 && !held && things.every(t => t.body.speed < .05))) { pile.classList.add('calm'); return } raf = requestAnimationFrame(loop) }
  const wake = () => { pile.classList.remove('calm'); if (!raf && seen && dropped) { last = performance.now(); raf = requestAnimationFrame(loop) } };
  const drop = async () => { if (dropped || !seen) return; try { await load() } catch { return } if (dropped || !seen) return; build(); dropped = true; if (still.matches) { for (let i = 0; i < 700; i++) step(); draw(); pile.classList.add('calm') } else wake() };

  // the scripts and pictures are fetched one screen early, and nothing falls until the footer is really on screen
  new IntersectionObserver(l => { if (l.at(-1).isIntersecting) { load().catch(() => {}); for (const [k] of innerWidth < 700 ? SLIM : WIDE) new Image().src = `/img/${k}.webp` } }, { rootMargin: '60% 0px' }).observe(foot);
  new IntersectionObserver(l => { seen = l.at(-1).intersectionRatio >= .55; if (seen) dropped ? wake() : drop() }, { threshold: [0, .55, .7] }).observe(foot);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (!dropped || (Math.abs(page.offsetWidth - size[0]) < 2 && Math.abs(page.offsetHeight - size[1]) < 140)) return; build(); for (let i = 0; i < 700; i++) step(); draw() }, 250) });

  // pick one up and throw it
  const at = e => { const r = page.getBoundingClientRect(), k = r.width / page.offsetWidth || 1; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k } };
  pile.addEventListener('pointerdown', e => {
    const t = things.find(t => t.el === e.target); if (!t || held || e.button) return; if (e.pointerType === 'mouse') e.preventDefault(); const p = at(e), b = t.body, d = { x: p.x - b.position.x, y: p.y - b.position.y };
    for (const o of things) M.Sleeping.set(o.body, false); age = Math.max(age, 4);
    held = { id: e.pointerId, el: t.el, body: b, tie: M.Constraint.create({ pointA: p, bodyB: b, pointB: d, length: 0, stiffness: .16, damping: .12 }) }; M.Composite.add(world.world, held.tie); try { t.el.setPointerCapture(e.pointerId) } catch {} t.el.classList.add('held'); wake();
  });
  pile.addEventListener('pointermove', e => { if (held?.id === e.pointerId) { held.tie.pointA = at(e); M.Sleeping.set(held.body, false) } });
  const let_go = e => { if (held?.id !== e.pointerId) return; M.Composite.remove(world.world, held.tie); held.el.classList.remove('held'); held = null; wake() };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pile.addEventListener(n, let_go);
})();
