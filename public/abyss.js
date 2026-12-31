// What happens when you scroll past the end of the site.
// 1. The page tears off and you fall down a shaft lined with the work (WebGL)
// 2. A small side scroller: Nate climbs back up through every section of the site
// 3. The way out is the way in, backwards: scroll up and a rope comes down
// Loaded only when someone reaches the last section. Start it with Abyss.start({main, still, onDone})
(() => {
'use strict';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t), TAU = Math.PI * 2;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
let seed = 11; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;

const ART = ['hfh', 'mav', 'igaf', 'raine', 'bl_bf', 'welcome', 'ptlf', 'rts', 'stories', 'next', 'worthy', 'noche', 'jesus2', 'nueva'];
const pics = {};
const load = () => load.p ||= Promise.all([...ART, 'portrait', 'family'].map(k => new Promise(done => { const i = new Image(); i.onload = () => { pics[k] = i; done() }; i.onerror = done; i.src = `img/${k}.webp` })).concat(document.fonts?.load('60px Goth', 'abyss').catch(() => {})));
function cover(x, img, dx, dy, w, h) { const r = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / r, sh = h / r; x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, dx, dy, w, h) }

const CSS = `
#abyss{position:fixed;inset:0;z-index:60;color:#fff;font-family:ABC Areal,sans-serif;overflow:hidden;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline:0}
#abyss canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#abyss .game{image-rendering:pixelated;background:#050303}
#abyss .hud{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s}#abyss.play .hud{opacity:1}#abyss.won .hud,#abyss.out .hud{opacity:0}
#abyss .hud button{pointer-events:auto;font:inherit;color:inherit;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#abyss button:focus-visible{outline:2px solid #ff4a14;outline-offset:3px}
#abyss .alt{position:absolute;left:20px;top:50%;translate:0 -50%;height:min(260px,44svh);font-size:13px}#abyss .alt i{position:absolute;left:0;width:5px;height:5px;margin-top:-2.5px;border-radius:9px;background:currentColor;box-shadow:0 0 0 4px #ff4a14}
#abyss .alt span{position:absolute;left:16px;translate:0 -50%;opacity:.45;transition:opacity .3s}#abyss .alt .on{opacity:1}
#abyss .info{position:absolute;right:18px;top:16px;display:flex;align-items:center;gap:14px;font-size:15px;font-variant-numeric:tabular-nums}#abyss .info b{font-weight:500;display:flex;gap:7px;align-items:center}#abyss .info b::before{content:"";width:8px;height:8px;border:2px solid #ff4a14;background:#fff}
#abyss .info{right:70px;height:44px}
#abyss .song{position:absolute;right:20px;top:62px;margin:0;font-size:14px;opacity:.7;transition:opacity .8s}
#abyss .mute{position:absolute;z-index:3;right:16px;top:16px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#ffffff26;color:inherit;display:grid;place-items:center;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);-webkit-tap-highlight-color:transparent}#abyss.lit .mute,#abyss.won .mute{background:#0000000f;color:#14110f}#abyss .mute svg{width:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#abyss .mute[aria-pressed=true] .wv,#abyss .mute[aria-pressed=false] .cr{display:none}
#abyss .rope{position:absolute;left:50%;top:0;width:0;height:0;transform-origin:0 -40px}
#abyss .rope::before{content:"";position:absolute;left:-2px;bottom:-34px;width:4px;height:130vh;background:repeating-linear-gradient(160deg,#e9d9b8 0 4px,#a98a5a 4px 7px);box-shadow:0 0 0 1px #0006}
#abyss .rope button{position:absolute;left:-39px;top:32px;width:78px;height:44px;border-radius:8px;background:#f4efe2;color:#14110f;font-weight:500;font-size:15px;letter-spacing:.02em;box-shadow:0 6px 18px #0006;touch-action:none;cursor:grab}#abyss .rope button::before{content:"";position:absolute;left:50%;top:-7px;width:12px;height:12px;margin-left:-6px;border:3px solid #e9d9b8;border-radius:50%}
#abyss .rope p{position:absolute;left:-120px;top:86px;width:240px;margin:0;text-align:center;font-size:14px;text-shadow:0 1px 8px #0009;transition:opacity .4s}#abyss.lit .rope p{text-shadow:none}
#abyss .say{position:absolute;left:0;right:0;top:19%;text-align:center;font:clamp(34px,7vw,74px)/1 Goth,ABC Areal,sans-serif;font-feature-settings:"ss01";opacity:0;pointer-events:none}
#abyss .help{position:absolute;left:50%;bottom:26px;translate:-50% 0;white-space:nowrap;font-size:15px;opacity:.75;transition:opacity .6s}
#abyss .pad{position:absolute;bottom:max(22px,env(safe-area-inset-bottom));display:none;gap:10px}#abyss .pad.l{left:18px}#abyss .pad.r{right:18px}#abyss.touch .pad{display:flex}#abyss.touch .help{display:none}
#abyss .pad button{width:68px;height:68px;border-radius:50%;background:#ffffff26;box-shadow:inset 0 0 0 1.5px #ffffff59;display:grid;place-items:center;touch-action:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}#abyss.lit .pad button{background:#0000001a;box-shadow:inset 0 0 0 1.5px #00000040}#abyss .pad .down{background:#ff4a14;transform:scale(.9);box-shadow:0 0 0 7px #ff4a1430}#abyss .pad.r button{width:84px;height:84px}
#abyss .pad svg{width:26px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#abyss.lit{color:#14110f}
#abyss .fam{position:absolute;object-fit:cover;pointer-events:none;image-rendering:auto}
#abyss .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#abyss .egg{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(400px,86vw);padding:18px 22px;border-radius:10px;background:#f4efe2;color:#14110f;font-size:17px;line-height:1.45;text-align:center;box-shadow:0 12px 40px #0008;opacity:0;scale:.96;transition:opacity .45s,scale .45s;pointer-events:none}#abyss .egg.on{opacity:1;scale:1}#abyss .egg img{display:block;width:100%;aspect-ratio:1000/773;object-fit:cover;border-radius:6px;margin:0 0 14px}#abyss .egg b{display:block;margin-bottom:6px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#a3201c}
#abyss .end{position:absolute;inset:0;display:none;place-content:center;justify-items:center;text-align:center;padding:24px;background:#fff;color:#0d0d0c;gap:0}#abyss.won .end{display:grid;animation:abin 1.1s cubic-bezier(.16,1,.3,1)}@keyframes abin{from{opacity:0;filter:blur(18px)}}
#abyss .end h2{font-weight:500;font-size:clamp(40px,7.2vw,96px);line-height:1.04;letter-spacing:-.045em;margin:0}#abyss .end h2 span{font-family:Goth,ABC Areal;font-weight:400;letter-spacing:0;font-feature-settings:"ss01"}#abyss .end p{margin:20px 0 26px;color:#6b6b66;font-size:17px;line-height:1.5}
#abyss .end{overflow-y:auto}#abyss .end p{margin-bottom:18px}#abyss .lb{display:flex;gap:8px;justify-content:center;width:min(420px,100%);margin:0 auto}#abyss .lb[hidden]{display:none}#abyss .lb input{flex:1;min-width:0;height:50px;border:0;border-radius:99px;background:#efefec;padding:0 20px;font:400 16px ABC Areal,sans-serif;color:#0d0d0c;-webkit-user-select:text;user-select:text;outline-offset:2px}#abyss .lb button{flex:none}#abyss .lbmsg{display:block;min-height:22px;margin:10px 0 4px;color:#6b6b66;font-size:15px}#abyss .board{list-style:none;margin:0 auto 22px;padding:0;width:min(420px,100%);text-align:left}#abyss .board li{display:flex;align-items:center;gap:14px;height:38px;padding:0 14px;border-radius:12px;font-size:16px}#abyss .board li:nth-child(odd){background:#f6f6f4}#abyss .board i{font-style:normal;width:20px;color:#6b6b66;font-size:14px}#abyss .board span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#abyss .board b{font-weight:500;font-variant-numeric:tabular-nums}#abyss .board em{font-style:normal;font-size:13px;color:#6b6b66;font-variant-numeric:tabular-nums}#abyss .board li.me em{color:#ffffffa0}#abyss .board li.me{background:#0d0d0c;color:#fff}#abyss .board li.me i{color:#ffffffa0}
#abyss .end div{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}#abyss .end button{height:50px;padding:0 24px;border:0;border-radius:99px;font:500 16px ABC Areal,sans-serif;background:#efefec;color:#0d0d0c;cursor:pointer}#abyss .end button:first-child{background:#0d0d0c;color:#fff}
#abyss,#abyss *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}#abyss svg{pointer-events:none}#abyss .pad{touch-action:none}#abyss .pad button{transition:transform .07s ease-out,background .07s,box-shadow .12s;outline:0}#abyss .pad.l{gap:14px}#abyss .pad.l button{width:74px;height:74px}#abyss .pad.r button{width:92px;height:92px}
@media(max-width:639px){#abyss .alt{left:14px;top:40%;height:150px;font-size:0}#abyss .alt .on{font-size:12px}#abyss .info{right:auto;left:14px;top:10px;gap:10px;font-size:14px}#abyss .mute{right:10px;top:10px}#abyss .song{right:14px;top:auto;bottom:calc(max(22px,env(safe-area-inset-bottom)) + 98px);font-size:13px}}`;

// ------------------------------------------------------------------ the fall
const SHADER_V = `attribute vec2 p;uniform mat4 m;varying vec2 u;varying float z;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=m*vec4(p,0.,1.);z=gl_Position.w;}`;
const SHADER_F = `precision mediump float;varying vec2 u;varying float z;uniform sampler2D t;uniform float a,warm;void main(){vec4 c=texture2D(t,u);float f=clamp(1.15-z*.028,0.,1.)*smoothstep(.15,1.2,z);vec3 k=mix(vec3(.8,.16,.03)*c.a*.55,c.rgb,clamp(1.25-z*.03,0.,1.));gl_FragColor=vec4(k*f,c.a*f)*a;}`;
const WALL_V = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
// the walls of the shaft. Every pixel works out how far down it is looking
const WALL_F = `precision highp float;uniform vec2 R,C;uniform float Z,T,S,O,A;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y-C;float r=length(u)+1e-4,d=3.6/r,w=Z+d,g=atan(u.y,u.x)+O;
float seg=g/6.28318*12.,ring=abs(fract(w*.25)-.5),line=abs(fract(seg)-.5);
float e=smoothstep(.5-.02*(1.+d*.12),.5,ring)+smoothstep(.5-.035,.5,line)*.45;
float cell=h(vec2(floor(w*.25),floor(mod(seg,12.))));
float rock=n(vec2(seg*2.2,w*.9))*.6+n(vec2(seg*7.,w*3.))*.4;
float fog=exp(-d*.055);vec3 c=mix(vec3(.045,.016,.01),vec3(.36,.085,.025),rock*rock)*fog;
c+=vec3(1.,.27,.06)*e*fog*.8;c+=vec3(1.,.36,.1)*step(.93,cell)*fog*.42*(.6+.4*sin(T*7.+cell*60.));
float s=n(vec2(g*46.,w*.12-T*1.5));c+=vec3(1.,.62,.36)*smoothstep(.83,1.,s)*S*smoothstep(.12,.9,r);
c+=vec3(1.,.3,.06)*exp(-r*5.5)*.32*(1.+S);c*=.86+.3*h(gl_FragCoord.xy+floor(T*18.)*3.7);gl_FragColor=vec4(c,1.)*A;}`;

const mat = {
  mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return o },
  persp(f, asp) { const n = .1, F = 200; return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]) },
  // x, y, z, turn around each axis, half width, half height
  place(x, y, z, a, b, c, w, h) { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return new Float32Array([(cc * cb) * w, (sc * cb) * w, -sb * w, 0, (cc * sb * sa - sc * ca) * h, (sc * sb * sa + cc * ca) * h, cb * sa * h, 0, cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca, 0, x, y, z, 1]) },
};
// smooth curve through [time, value] points
const curve = k => t => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const s = j => { const a = k[Math.max(0, j - 1)], b = k[Math.min(k.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]) }, a = k[i], b = k[i + 1], d = b[0] - a[0], u = clamp((t - a[0]) / d, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * d * s(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * d * s(i + 1) };
const NET = 47, DEPTH = curve([[0, 0], [.5, 2], [1.15, 15], [1.75, 41], [2.0, 45.2], [2.25, 43], [2.75, 35], [3.05, 36], [3.5, 52], [4.1, 92], [4.7, 160]]), LAST = 4.5;

let RIG = null;
function rig() {
    const c = el('canvas');
    const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!g) return false
    const d = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * d; c.height = innerHeight * d; g.viewport(0, 0, c.width, c.height);
    const prog = (v, f) => { const p = g.createProgram(); for (const [k, q] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const s = g.createShader(k); g.shaderSource(s, q); g.compileShader(s); g.attachShader(p, s) } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return p };
    const P = prog(SHADER_V, SHADER_F), Q = prog(WALL_V, WALL_F), U = (p, k) => g.getUniformLocation(p, k);
    if (!g.getProgramParameter(P, g.LINK_STATUS) || !g.getProgramParameter(Q, g.LINK_STATUS)) return false
    const um = U(P, 'm'), ua = U(P, 'a'), q = Object.fromEntries(['R', 'C', 'Z', 'T', 'S', 'O', 'A'].map(k => [k, U(Q, k)]));
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const tex = src => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t };
    const keys = ART.filter(k => pics[k]), sheets = keys.map(k => { const s = canvas(256, 256), x = s.getContext('2d'); x.beginPath(); x.roundRect ? x.roundRect(2, 2, 252, 252, 14) : x.rect(2, 2, 252, 252); x.clip(); x.drawImage(pics[k], 0, 0, 256, 256); return { t: tex(s), r: pics[k].naturalWidth / pics[k].naturalHeight } });
    // a net across the shaft. It holds for a second
    const nc = canvas(1024, 1024), nx = nc.getContext('2d'); nx.strokeStyle = '#ff6a35'; nx.lineWidth = 5; nx.beginPath(); for (let i = 0; i <= 16; i++) { nx.moveTo(i * 64, 0); nx.lineTo(i * 64, 1024); nx.moveTo(0, i * 64); nx.lineTo(1024, i * 64) } nx.stroke();
    nx.clearRect(96, 396, 832, 232); nx.fillStyle = '#fff'; nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.font = '132px Goth,ABC Areal,sans-serif'; nx.fillText('I warned you', 512, 512, 800); const net = tex(nc);
    const cards = sheets.length ? [...Array(96)].map((_, i) => { const a = i * 2.4 + rnd(), s = sheets[i % sheets.length], h = .62 + rnd() * .5; return { s, a, r: 2.15 + rnd() * .8, z: 7 + i * 1.62, w: h * Math.min(1.5, s.r), h, x: rnd() * 6, y: rnd() * 6, sx: rnd() * 3 - 1.5, sy: rnd() * 3 - 1.5 } }) : [];
    // draw once so the shaders are compiled before they are needed
    g.useProgram(Q); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.useProgram(P); g.bindTexture(g.TEXTURE_2D, net); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.clear(g.COLOR_BUFFER_BIT);
    return { c, g, P, Q, um, ua, q, cards, net }
}
const warm = () => { if (!RIG) try { RIG = rig() } catch { RIG = false } };
function fall(host, main, scroll) {
  return new Promise(done => {
    warm(); const R_ = RIG; RIG = null; if (!R_) return done(); const { c, g, P, Q, um, ua, q, cards, net } = R_; host.prepend(c); const d = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * d; c.height = innerHeight * d; g.viewport(0, 0, c.width, c.height);
    const t0 = performance.now(); let oz = 0, spd = 0, ot = 0;
    const step = n => {
      const t = (n - t0) / 1000, z = DEPTH(t), dt = Math.max(.001, t - ot); spd = lerp(spd, Math.abs(z - oz) / dt, .3); oz = z; ot = t;
      // the page tears off, bounces once on nothing, and tumbles into the dark
      const k = sm(t / .95); if (t < 1.1) { const hop = t < .34 ? Math.sin(t / .34 * Math.PI) * -12 : 0; main.style.transformOrigin = `50% ${scroll + innerHeight * .5}px`; main.style.transform = `perspective(900px) translate3d(${k * k * 12}vw,${hop - 38 + 38 * sm(t / .3) + k * k * 60}vh,${-k * k * 5200}px) rotateX(${k * 190}deg) rotateZ(${k * k * 70}deg)`; main.style.opacity = 1 - sm((t - .55) / .5) }
      const show = sm((t - .12) / .6), shake = Math.exp(-Math.abs(t - 2) * 5) * .05 + Math.min(.03, spd * .0003), cx = Math.sin(t * 2.1) * .16 + Math.sin(t * 31) * shake * .45, cy = Math.cos(t * 1.7) * .12 + Math.cos(t * 27) * shake * .45, roll = t * .35 + sm((t - 3) / 1.6) * 3.4;
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      g.useProgram(Q); g.uniform2f(q.R, c.width, c.height); g.uniform2f(q.C, cx, cy); g.uniform1f(q.Z, z); g.uniform1f(q.T, t); g.uniform1f(q.S, clamp(spd / 70, 0, 1)); g.uniform1f(q.O, -roll); g.uniform1f(q.A, show); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      g.useProgram(P); const wide = 1.3 - clamp(spd / 70, 0, 1) * .42, cam = mat.mul(mat.persp(wide, c.width / c.height), mat.place(cx * 2, cy * 2, 0, 0, 0, roll, 1, 1));
      const draw = (T, m, a) => { g.bindTexture(g.TEXTURE_2D, T); g.uniformMatrix4fv(um, false, mat.mul(cam, m)); g.uniform1f(ua, a * show); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) };
      let netDone = false; const drawNet = () => { netDone = true; if (t > 3.55) return; const give = t < 2.6 ? Math.max(0, z - 43.4) * 1.15 : 0, snap = sm((t - 3.12) / .35); draw(net, mat.place(0, 0, -(NET - z + give * .6), snap * .7, 0, -roll + snap * .5, 3.5 * (1 + snap), 3.5 * (1 + snap)), (1 - snap) * sm((t - .9) / .5)) };
      for (let i = cards.length; i--;) { const o = cards[i], far = o.z - z; if (!netDone && o.z < NET) drawNet(); if (far < .2 || far > 42) continue; draw(o.s.t, mat.place(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, -far, Math.sin(o.x + t * o.sx) * .7, Math.sin(o.y + t * o.sy) * .8, Math.sin(o.x * 2 + t) * .4, o.w, o.h), 1) }
      if (!netDone) drawNet();
      if (t < LAST) requestAnimationFrame(step); else { g.getExtension('WEBGL_lose_context')?.loseContext(); c.remove(); done(); setTimeout(() => (window.requestIdleCallback || setTimeout)(warm), 3000) }
    };
    requestAnimationFrame(step);
  })
}

// ------------------------------------------------------------------ drawing
const PAL = { C: '#f2ead8', c: '#c9bea6', m: '#9c927d', y: '#f2b21b', r: '#a3201c', S: '#c98a63', s: '#a8693f', B: '#1d1310', k: '#120b09', w: '#fff3e4', K: '#17161a', h: '#2c2a31', o: '#e8531c', P: '#5c6a86', p: '#46516a', W: '#f6f1e7' };
const TOP = ['....CCCCCC......', '...CCyyyCCC.....', '..mCCryrCCCC....', '..mmCCCCCCCCcc..', '..mmcccccccCCCCC', '..BBSSSSSSSs....', '..BSSSSkSSkS....', '..BSSSSkSSkSS...', '..SSBSSSSSSSs...', '..SBBBBSSSBB....', '...BBBBBwwBB....', '...BBBBBBBBB....', '....BBBBBBB.....', '...hKKKsKKKK....', '..hKKKKKKKKKK...', '..hKKKoyoKKKK...', '..SKKKyryKKKS...', '..SKKKoyoKKKS...', '...KKKKKKKKK....'];
const LEGS = { stand: ['...PPPPPPPPP....', '...PPPP.pppp....', '...PPP...ppp....', '...PPP...ppp....', '...WWWW..WWWW...'], a: ['...PPPPPPPPP....', '..PPPP..pppp....', '.PPP......ppp...', '.WP........pW...', '.W..........WW..'], b: ['...PPPPPPPPP....', '....PPPPppp.....', '....PPPPpp......', '.....PPPp.......', '.....WWWWW......'], air: ['...PPPPPPPPP....', '..PPPPP.ppppp...', '.PPP.....pppW...', '.WW.......WW....', '................'] };
const UP = TOP.slice(); UP[12] = 'S...BBBBBBB...S.'; UP[13] = 'SK.hKKKsKKKK.KS.'; UP[14] = '.KKKKKKKKKKKKK..'; UP[15] = '...KKKoyoKKK....'; UP[16] = '...KKKyryKKK....'; UP[17] = '...KKKoyoKKK....';
// draws the pixels, then a one pixel rim so a black tee still reads in the dark
function sprite(rows, rim) { const W = 18, H = rows.length + 2, c = canvas(W, H), x = c.getContext('2d'); const on = (i, j) => rows[j]?.[i] && rows[j][i] != '.'; for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= 16; i++) { if (on(i, j)) { x.fillStyle = PAL[rows[j][i]]; x.fillRect(i + 1, j + 1, 1, 1) } else if (rim && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) { x.fillStyle = rim; x.fillRect(i + 1, j + 1, 1, 1) } } return c }
const FONT = { A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, I: 72227, J: 11152, K: 55655, L: 44447, M: 57755, N: 65555, O: 25552, P: 65644, Q: 25563, R: 65655, S: 34216, T: 72222, U: 55557, V: 55522, W: 55775, X: 55255, Y: 55222, Z: 71247, 0: 75557, 1: 26227, 2: 71747, 3: 71717, 4: 55711, 5: 74717, 6: 74757, 7: 71122, 8: 75757, 9: 75717, $: 36236, '+': 2720, '?': 71202, '!': 22202, "'": 22000, ',': 24, '.': 2, '/': 11244 };
// letters that need more than three pixels
const BIG = { $: [5, 15, 20, 14, 5, 30], N: [4, 9, 13, 11, 9, 9], M: [5, 17, 27, 21, 17, 17], W: [5, 17, 17, 21, 27, 17] };
const wide = t => [...String(t)].reduce((n, ch) => n + (BIG[ch] ? BIG[ch][0] + 1 : 4), -1);
function type(x, t, px, py, col) { x.fillStyle = col; px |= 0; py |= 0; for (const ch of String(t).toUpperCase()) { const b = BIG[ch]; if (b) { for (let j = 0; j < 5; j++) for (let i = 0; i < b[0]; i++) if (b[j + 1] >> (b[0] - 1 - i) & 1) x.fillRect(px + i, py + j, 1, 1); px += b[0] + 1; continue } const g = FONT[ch]; if (g != null) { const s = String(g).padStart(5, '0'); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (s[j] >> (2 - i) & 1) x.fillRect(px + i, py + j, 1, 1) } px += 4 } }
// a word in Respira, cut to hard pixels
function word(t, size) { const c = canvas(10, 10), x = c.getContext('2d', { willReadFrequently: true }), f = `${size}px Goth,ABC Areal,sans-serif`; x.font = f; const w = Math.ceil(x.measureText(t).width + size * .4); c.width = w; c.height = Math.ceil(size * 1.5); x.font = f; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(t, size * .2, size * .75); const d = x.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; x.putImageData(d, 0, 0); return c }
function tint(c, col) { const o = canvas(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, o.width, o.height); return o }

// ------------------------------------------------------------------ the climb
// Sections of the site, from the bottom up. sky is the colour at that height, ink is what platforms are drawn in
const ZONES = [
  { name: 'Abyss', word: 'abyss', sky: [7, 4, 4], ink: '#3b1a10' }, { name: 'Contact', word: 'coming up?', sky: [34, 11, 7], ink: '#f4efe6' }, { name: 'About', word: 'Nate', sky: [84, 24, 11], ink: '#f4efe6' }, { name: 'Pricing', word: 'pricing', sky: [158, 47, 18], ink: '#f4efe6' },
  { name: 'Services', word: 'help', sky: [226, 88, 38], ink: '#f4efe6' }, { name: 'Work', word: 'work', sky: [246, 170, 118], ink: '#14110f' }, { name: 'Home', word: 'artists', sky: [253, 246, 239], ink: '#14110f' }];
// y goes up as it gets smaller. Everything can be jumped through from below
function build() {
  const P = [], S = [], F = [], E = [], D = [], G = []; let x = 0, y = 0;
  const add = (gap, rise, w, o = {}) => { x += gap; y -= rise; const p = { x, y, w, h: 10, x0: x, y0: y, ox: x, oy: y, kind: 'bar', ...o }; P.push(p); x += w; return p };
  const dots = (p, n = 3, up = 16) => { for (let i = 0; i < n; i++) S.push({ p, dx: p.w * (i + 1) / (n + 1), dy: -up - Math.sin((i + 1) / (n + 1) * Math.PI) * 8, t: i }) };
  const arc = (a, b, c, n = 4) => { for (let i = 0; i < n; i++) { const k = (i + .5) / n; S.push({ x: lerp(a, b, k), y: c - Math.sin(k * Math.PI) * 22, t: i }) } };
  const flag = (p, z) => F.push({ x: p.x + 14, y: p.y, z, p }), foe = (p, kind) => E.push({ kind, p, x: p.x + p.w * .7, y: p.y, d: -1, t: rnd() * 9 }), fly = (dx, dy, r) => E.push({ kind: 'spin', x: x + dx, y: y - dy, x0: x + dx, y0: y - dy, r, t: rnd() * 9 }), spring = p => { G.push({ p, dx: p.w / 2, t: 0 }) };
  let p;
  // Abyss: rock, and files nobody ever found again
  p = add(-190, 0, 470, { kind: 'rock', h: 90 }); flag({ x: -60, y: 0 }, 0); D.push({ k: 'sign', x: 52, y: 0, t: ['TOLD YOU'] }, { k: 'file', x: 120, y: 0, t: 'FINAL' }, { k: 'file', x: 138, y: 0, t: 'FINAL2' }, { k: 'sign', x: 214, y: 0, t: ['THE WAY OUT', 'IS UP'] }); arc(150, 260, -18, 4);
  p = add(34, 26, 66, { kind: 'rock', h: 70 }); p = add(38, 28, 60, { kind: 'rock', h: 50 }); dots(p); p = add(42, 30, 92, { kind: 'rock', h: 60 }); foe(p, 'font'); p = add(40, 34, 56, { kind: 'rock', h: 34 }); dots(p, 2); p = add(44, 32, 60, { kind: 'rock', h: 26 });
  // Contact: the buttons on the page
  p = add(46, 34, 124, { kind: 'pill', t: 'START A PROJECT', solid: 1, h: 18 }); flag(p, 1); dots(p, 4); p = add(44, 30, 66, { kind: 'pill', t: 'INSTAGRAM', h: 18 }); p = add(42, 32, 84, { kind: 'pill', t: 'KEEP ME POSTED', h: 18, ax: 26, sp: 1.2 }); dots(p); p = add(58, 24, 74, { kind: 'mail', h: 44 }); spring(p); p = add(34, 92, 92, { kind: 'pill', t: 'HELLO', solid: 1, h: 18 }); arc(p.x - 34, p.x + 20, p.y - 2, 4); fly(16, 40, 18);
  // About: the questions. They give way
  p = add(48, 30, 128, { kind: 'bar' }); flag(p, 2); D.push({ k: 'photo', x: p.x + 58, y: p.y }); for (const t of ['HOW LONG DOES IT TAKE?', 'WORK WITH OUR BRAND?', 'CAN WE CANCEL?', 'OUR DESIGNER TOO?']) { p = add(36, 30, wide(t) + 26, { kind: 'faq', t, h: 14, open: 0 }); dots(p, 2) } p = add(40, 28, 84, { kind: 'bar' }); foe(p, 'font');
  // Pricing: three lifts
  p = add(44, 28, 92, { kind: 'bar' }); flag(p, 3); p = add(34, 10, 58, { kind: 'card', t: '$350', u: 'ONE PROJECT', h: 46, ay: 34, sp: 1 }); dots(p, 2); p = add(30, 52, 62, { kind: 'card', t: '$1,500', u: 'MONTHLY', solid: 1, h: 52, ay: 38, sp: .9, ph: 2 }); dots(p, 2); p = add(30, 54, 62, { kind: 'card', t: '$2,500', u: 'MONTHLY PLUS', h: 46, ay: 38, sp: 1.05, ph: 4 }); dots(p, 2); p = add(32, 50, 90, { kind: 'bar' }); fly(10, 46, 20);
  // Services: cards, a spring, things that slide
  p = add(44, 28, 100, { kind: 'bar' }); flag(p, 4); p = add(38, 32, 62, { kind: 'card', t: 'SERMONS', h: 40, pic: 'rts' }); dots(p, 2); p = add(46, 28, 62, { kind: 'card', t: 'EVENTS', h: 40, pic: 'noche', ax: 24, sp: 1.3 }); p = add(56, 22, 62, { kind: 'card', t: 'SCREENS', h: 40, pic: 'worthy' }); spring(p); p = add(34, 96, 62, { kind: 'card', t: 'PRINT', h: 40, pic: 'next' }); arc(p.x - 34, p.x + 10, p.y, 4); p = add(44, 30, 96, { kind: 'bar' }); foe(p, 'font');
  // Work: climbing the actual work
  p = add(44, 28, 96, { kind: 'bar' }); flag(p, 5); for (const [k, w, g, r, o] of [['hfh', 84, 36, 30], ['mav', 50, 40, 34], ['igaf', 50, 42, 34, { ay: 18, sp: 1.4 }], ['welcome', 80, 42, 30], ['raine', 50, 40, 36], ['ptlf', 50, 52, 26, { ax: 24, sp: 1.2 }], ['stories', 86, 56, 28], ['nueva', 50, 42, 34]]) { p = add(g, r, w, { kind: 'art', pic: k, h: w > 60 ? w * .56 | 0 : w, ...o }); dots(p, w > 60 ? 3 : 2); if (k == 'welcome') foe(p, 'font') } fly(20, 44, 22);
  // Home: the row of logos, then up the covers and out
  p = add(46, 32, 100, { kind: 'bar' }); flag(p, 6); for (const [t, a] of [['BRANDON LAKE', 0], ['MAVERICK CITY', 22], ['THE WORD', 0], ['PAT BARRETT', 22], ['TITHELY', 0]]) { p = add(44, 24, wide(t) + 18, { kind: 'logo', t, h: 15, ax: a, sp: 1.1 }); dots(p, 2) }
  for (const k of ['rts', 'igaf', 'hfh']) { p = add(28, 36, 52, { kind: 'art', pic: k, h: 52 }); dots(p, 2) }
  p = add(40, 34, 320, { kind: 'bar' }); const door = { x: p.x + 188, y: p.y }; D.push({ k: 'door', ...door });
  return { P, S, F, E, D, G, door, top: p.y, right: x }
}

// ------------------------------------------------------------------ sound
// One mixer for the effects, one player for the song. Sound is on unless you mute it.
// Browsers stay silent until the visitor has clicked, tapped or pressed a key, so every one of those tries again
const snd = (() => {
  let a = null, out = null, song = null, want = false, off = false, fallAt = 0, portal = null, fade = 0;
  const AC = window.AudioContext || window.webkitAudioContext, VOL = .62;
  const mix = () => { if (a || !AC) return; a = window.__ac || new AC(); out = a.createGain(); out.gain.value = off ? 0 : 1; const c = a.createDynamicsCompressor(); out.connect(c).connect(a.destination) };
  const ramp = (to, ms, then) => { clearInterval(fade); const from = song.volume, t0 = performance.now(); fade = setInterval(() => { const k = clamp((performance.now() - t0) / ms, 0, 1); song.volume = lerp(from, to, k); if (k == 1) { clearInterval(fade); then?.() } }, 40) };
  const begin = () => { if (!song || !want || off || document.hidden || !song.paused) return; song.play().then(() => { if (!want) song.pause() }).catch(() => {}) };
  function wake() { mix(); if (a && a.state != 'running') a.resume().then(drone).catch(() => {}); else drone(); if (!song) return; if (want) begin(); else if (fallAt && song.paused) { song.play().catch(() => {}); song.pause() } }
  // the portal. A rush of air with a swirl on it, a tone that never stops dropping, a boing off the net, then the plunge
  function drone() {
    if (!fallAt || portal || !a || a.state != 'running') return; const late = (performance.now() - fallAt) / 1000; if (late > LAST - .6) return; const t0 = a.currentTime - late, at = t => Math.max(a.currentTime + .005, t0 + t), end = t0 + LAST + .5, bus = portal = a.createGain(); bus.gain.setValueAtTime(.0001, a.currentTime); bus.gain.exponentialRampToValueAtTime(.8, a.currentTime + .12); bus.connect(out);
    const keys = (p, l) => { let last = l[0][1]; for (const [t, v] of l) if (t <= late) last = v; p.setValueAtTime(last, a.currentTime + .004); for (const [t, v] of l) if (t > late) p.exponentialRampToValueAtTime(v, at(t)) };
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const air = a.createBufferSource(), bp = a.createBiquadFilter(), ag = a.createGain(), dl = a.createDelay(.05), fb = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), pan = a.createStereoPanner?.(); air.buffer = buf; air.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.6; keys(bp.frequency, [[0, 160], [.5, 420], [1.75, 2600], [2.1, 480], [2.7, 300], [3.1, 360], [4.45, 5200]]); keys(ag.gain, [[0, .02], [.4, .25], [1.75, .8], [2.1, .22], [3.05, .12], [4.4, 1.1], [4.6, .001]]);
    dl.delayTime.value = .008; fb.gain.value = .72; lfo.frequency.setValueAtTime(.7, a.currentTime); lfo.frequency.linearRampToValueAtTime(7, end); lg.gain.value = .006; lfo.connect(lg).connect(dl.delayTime); air.connect(bp).connect(ag); ag.connect(bus); ag.connect(dl); dl.connect(fb).connect(dl); const swirl = a.createGain(); swirl.gain.value = .6; dl.connect(swirl); if (pan) { const pg = a.createGain(); pg.gain.value = .85; lfo.connect(pg).connect(pan.pan); swirl.connect(pan).connect(bus) } else swirl.connect(bus);
    const stops = [air, lfo], tone = (type, f, g, l) => { const o = a.createOscillator(), v = a.createGain(); o.type = type; keys(o.frequency, f); keys(v.gain, g); o.connect(v).connect(l || bus); stops.push(o) };
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6; keys(lp.frequency, [[0, 300], [1.75, 1800], [2.2, 350], [3.1, 300], [4.4, 3200]]); lp.connect(bus);
    for (const m of [1, 1.007, 1.5]) tone('sawtooth', [[0, 330 * m], [1.9, 62 * m], [2.7, 150 * m], [3.1, 140 * m], [4.5, 34 * m]], [[0, .05], [.4, .09], [1.9, .12], [2.4, .05], [3.1, .06], [4.3, .16], [4.6, .001]], lp);
    tone('sine', [[0, 120], [.35, 34], [LAST, 34]], [[0, .9], [.8, .06], [2, .06], [LAST, .001]]); // the tear
    tone('triangle', [[0, 70], [1.95, 70], [2.02, 60], [2.3, 330], [2.45, 190], [2.6, 290], [2.8, 220], [3, 240]], [[0, .0001], [1.93, .0001], [1.98, .55], [2.6, .16], [3, .0001]]); // the net
    tone('square', [[0, 900], [3.1, 900], [3.22, 90]], [[0, .0001], [3.09, .0001], [3.11, .16], [3.24, .0001]]); // and it goes
    for (const s of stops) { s.start(); s.stop(end) }
  }
  const go = (f, to, d, kind = 'square', v = .05) => { if (off || !a || a.state != 'running') return; const o = a.createOscillator(), g = a.createGain(), n = a.currentTime; o.type = kind; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0005, n + d); o.connect(g).connect(out); o.start(n); o.stop(n + d) };
  const hide = () => { if (!song) return; document.hidden ? song.pause() : begin() }, tries = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'];
  return {
    get off() { return off }, get song() { return song }, get ctx() { return a }, get swirl() { return portal },
    open(fall) { if (!song) { song = window.__song || new Audio('breathless.mp3'); song.__want = 1; song.loop = true; song.preload = 'auto' } song.volume = 0; song.currentTime = 0; song.muted = off; fallAt = fall ? performance.now() : 0; portal = null; tries.forEach(n => addEventListener(n, wake, true)); document.addEventListener('visibilitychange', hide); mix(); a?.resume().then(drone).catch(() => {}); drone() },
    music() { want = true; begin(); ramp(VOL, 900) },
    close() { want = false; fallAt = 0; tries.forEach(n => removeEventListener(n, wake, true)); document.removeEventListener('visibilitychange', hide); if (portal) portal.gain.setTargetAtTime(0, a.currentTime, .08); if (song) ramp(0, 900, () => { song.pause(); a?.suspend().catch(() => {}) }) },
    mute(v) { off = v; if (song) song.muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 1, a.currentTime, .02); if (!v) wake() },
    jump: () => go(300, 620, .13, 'square', .035), twice: () => go(420, 880, .14, 'square', .035), spark: () => go(980, 1480, .09, 'square', .025), land: () => go(120, 60, .07, 'triangle', .12), boing: () => go(170, 900, .28, 'sawtooth', .04), pop: () => go(520, 90, .18), hurt: () => go(240, 70, .3, 'sawtooth', .045), flag: () => { go(520, 524, .1, 'square', .035); setTimeout(() => go(780, 784, .18, 'square', .035), 100) }, win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => go(f, f, .24), i * 120))
  }
})();

function play(host, opts) {
  const L = build(), c = el('canvas', 'game'); host.prepend(c); const fam = el('img', 'fam'); fam.src = 'img/family.webp'; fam.alt = ''; fam.style.display = 'none'; c.after(fam); const x = c.getContext('2d', { alpha: false }), au = snd, $ = s => host.querySelector(s);
  let W = 0, H = 0, sky, noise;
  const size = () => { const w = innerWidth, h = innerHeight; if (w >= h) { H = clamp(Math.round(h / 3.4), 190, 270); W = Math.round(H * w / h) } else { W = 208; H = Math.round(W * h / w) } c.width = W; c.height = H; x.imageSmoothingEnabled = false };
  size(); addEventListener('resize', size);
  noise = canvas(128, 128); { const n = noise.getContext('2d'); for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) { const v = rnd(); if (v > .8) { n.fillStyle = v > .9 ? '#fff' : '#000'; n.globalAlpha = .03 + rnd() * .04; n.fillRect(i, j, 1, 1) } } }
  const pose = (rows, l, rim) => sprite([...rows, ...LEGS[l]], rim), skins = {}, look = (k, rim) => skins[k + rim] ||= pose(k == 'hang' || k == 'win' ? UP : TOP, k == 'hang' ? 'air' : k == 'win' ? 'stand' : k, rim);
  const words = ZONES.map(z => word(z.word, 92)), tinted = {}, art = {};
  const thumb = (k, w, h) => art[k + w + h] ||= (() => { const o = canvas(w, h), q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.fillStyle = '#ddd'; q.fillRect(0, 0, w, h); if (pics[k]) cover(q, pics[k], 0, 0, w, h); return o })();

  const me = { x: 0, y: -210, vx: 0, vy: 0, w: 10, h: 22, face: 1, on: null, coyote: 0, buf: 0, jumps: 1, hurt: 0, sq: 0, run: 0, idle: 0 };
  const key = { l: 0, r: 0, j: 0 }, cam = { x: -100, y: -120, sh: 0 }, bits = [], embers = [...Array(46)].map(() => ({ x: rnd(), y: rnd(), s: .3 + rnd() * .9, p: rnd() * 9 }));
  let back = 0, eggT = 0, zone = 0, save = { x: 0, y: 0 }, got = 0, time = 0, clock = 0, state = 'drop', drops = 0, iris = 0, last = 0, left = 0, alive = true, moved = false, rope = 0, ropeV = 0, pull = 0, pullAt = 0, held = false, winch = 0, won = 0, sway = 0;
  const total = L.S.length;

  // heads up display
  const hud = el('div', 'hud', `<div class="alt"><i></i>${ZONES.map((z, i) => `<span style="top:${100 - i / (ZONES.length - 1) * 100}%">${z.name}</span>`).join('')}</div><div class="info"><b aria-hidden="true">0</b><span class="clock">0:00</span></div><p class="song">Breathless by Josh Conway</p><div class="say" aria-live="polite"></div><div class="help">Arrow keys to run, space to jump. Press it again in the air to jump twice.</div><div class="pad l"><button aria-label="Left"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button aria-label="Right"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="pad r"><button aria-label="Jump"><svg viewBox="0 0 24 24"><path d="M12 20V5m-7 7l7-7 7 7"/></svg></button></div><div class="rope"><button aria-label="Exit the game">Exit</button><p>Scroll up to get out</p></div>`);
  let ticket = null, runMs = 0; const getTicket = () => { ticket = null; fetch('/api/scores?start=1').then(r => r.json()).then(j => ticket = j.ticket || null).catch(() => {}) }; getTicket();
  const flash = el('div', 'flash'), end = el('div', 'end', `<h2>You made it<br><span>back up</span></h2><p></p><form class="lb" autocomplete="off"><input maxlength="16" placeholder="Your name" aria-label="Your name for the leaderboard" enterkeyhint="send"><button type="submit">Add my time</button></form><small class="lbmsg" aria-live="polite"></small><ol class="board" aria-label="Fastest climbs"></ol><div><button class="back">Back to the site</button><button class="start">Start a project</button><button class="again">Play again</button></div>`); const egg = el('div', 'egg', '<img src="img/family.webp" alt=""><b>Secret shortcut</b>I added this cause Anakin, Eliza &amp; my wife struggled so bad trying to get the high score, so I added this shortcut'); host.append(hud, egg, flash, end);
  const lb = end.querySelector('.lb'), lbIn = lb.querySelector('input'), lbMsg = end.querySelector('.lbmsg'), board = end.querySelector('.board'), fmt = ms => { const t = ms / 1000; return `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}` };
  const drawBoard = (top, mine) => { board.innerHTML = ''; top.slice(0, 10).forEach((s, i) => { const li = el('li', s.at == mine ? 'me' : ''), n = el('span'), b = el('b'), k = el('i'); k.textContent = i + 1; n.textContent = s.name; b.textContent = fmt(s.ms); li.append(k, n); if (s.lastMs && s.lastMs != s.ms) { const l = el('em'); l.textContent = 'last ' + fmt(s.lastMs); li.append(l) } li.append(b); board.append(li) }) };
  const loadBoard = () => fetch('/api/scores').then(r => r.json()).then(j => j.top && drawBoard(j.top)).catch(() => {});
  try { lbIn.value = localStorage.getItem('climber') || '' } catch {}
  lb.onsubmit = async e => { e.preventDefault(); const name = lbIn.value.trim(); if (name.length < 2) { lbMsg.textContent = 'Add a name, at least 2 letters'; lbIn.focus(); return } if (!ticket) { lbMsg.textContent = 'Couldn’t check this run. Play again to post a time.'; return }
    lb.querySelector('button').disabled = true; lbMsg.textContent = 'Adding…';
    try { const r = await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket, name, ms: runMs, got, total }) }), j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not add your time');
      try { localStorage.setItem('climber', name) } catch {} lb.hidden = true; ticket = null; lbMsg.textContent = (j.prev != null ? (j.improved ? `New best, ${fmt(j.ms)}. ` : `This run ${fmt(j.ms)}. Your best stays ${fmt(j.best)}. `) : '') + (j.rank == 1 ? 'You’re the fastest climber.' : `You’re #${j.rank}.`); drawBoard(j.top, j.at) }
    catch (err) { lbMsg.textContent = err.message } lb.querySelector('button').disabled = false };
  const ropeEl = $('.rope'), ropeT = $('.rope p'), say = $('.say'), dot = $('.alt i'), labels = [...host.querySelectorAll('.alt span')], help = $('.help');
  const shout = (t, ms = 1500) => { say.textContent = t; say.animate([{ opacity: 0, filter: 'blur(14px)', transform: 'translateY(16px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none', offset: .18 }, { opacity: 1, filter: 'blur(0)', offset: .72 }, { opacity: 0, filter: 'blur(14px)', transform: 'translateY(-16px)' }], { duration: ms, easing: 'ease-out' }) };
  const puff = (px, py, n, col, v = 40, up = 0) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; bits.push({ x: px, y: py, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random() - up, t: .3 + Math.random() * .4, c: col }) } };

  // ---- the way out. Scroll up (or pull the rope) and it comes down. Let go and it springs back
  const LINES = ['Scroll up to get out', 'Come on, rope', 'Almost', 'Grab on']; const touch = matchMedia('(pointer:coarse)').matches; if (touch) { host.classList.add('touch'); LINES[0] = 'Pull to get out' } ropeT.textContent = LINES[0];
  const leave = () => { if (state == 'winch' || state == 'won' || !alive) return; state = 'winch'; winch = 0; me.on = null; au.boing(); ropeT.textContent = 'Hold on' };
  const haul = v => { if (state != 'play' && state != 'drop') return; pull = clamp(pull + v, 0, 1); pullAt = performance.now(); if (pull >= 1) leave() };
  const wheel = e => { e.preventDefault(); if (e.ctrlKey) return; const d = e.deltaY * (e.deltaMode == 1 ? 18 : e.deltaMode == 2 ? innerHeight : 1); haul(-clamp(d, -90, 90) / 1100) };
  host.addEventListener('wheel', wheel, { passive: false });
  { const b = $('.rope button'); let y0 = 0, far = 0, id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; y0 = e.clientY; far = 0; held = true; b.setPointerCapture(id); e.preventDefault() }); b.addEventListener('pointermove', e => { if (id != e.pointerId || !held) return; far = Math.max(far, Math.abs(e.clientY - y0)); pull = clamp((e.clientY - y0) / Math.min(innerHeight * .42, 320), 0, 1); pullAt = performance.now(); if (pull >= 1) { held = false; leave() } }); const up = e => { if (id == null) return; id = null; held = false; if (e.type == 'pointerup' && far < 6) leave() }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('keydown', e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); e.stopPropagation(); leave() } }); b.addEventListener('click', e => { if (e.detail == 0) leave() }) }

  let hudGot = -1, hudClock = ''; const numEl = $('.info b'), clockEl = $('.clock');
  // ---- controls
  const map = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' }, keysDown = new Set(), sync = () => { for (const k of 'lrj') key[k] = [...keysDown].some(c => map[c] == k) ? 1 : 0 };
  const kd = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.matches?.('input')) { if (e.key == 'Escape') { e.preventDefault(); finish('home') } return } if (e.key == 'Escape') { e.preventDefault(); state == 'won' ? finish('home') : leave(); return } if (e.key == 'm' || e.key == 'M') { $('.mute').click(); return } if (e.key == 'Tab') { const f = [...host.querySelectorAll(state == 'won' ? '.end input,.end button:not([disabled])' : '.mute,.rope button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return } const k = map[e.code]; if (['ArrowDown', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault(); if (e.key == 'PageUp') haul(.34); if (!k || state == 'won' || e.target.matches?.('button') && e.key == ' ') return; e.preventDefault(); if (k == 'j' && !e.repeat) me.buf = .12; keysDown.add(e.code); sync(); moved = true };
  const ku = e => { if (/^(Meta|Control|Alt|OS)/.test(e.key)) keysDown.clear(); else keysDown.delete(e.code); sync() }, blur = () => { keysDown.clear(); key.l = key.r = key.j = 0; fingers.clear(); pads.forEach(b => b.classList.remove('down')) };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('blur', blur);
  const pads = [...host.querySelectorAll('.pad button')], fingers = new Map(), TE = ['touchstart', 'touchmove', 'touchend', 'touchcancel'], read = e => { if (!alive || state == 'won') return; if (e.type == 'touchstart') for (const t of e.changedTouches) if (t.target.closest?.('.pad') || !t.target.closest?.('button,.end') && t.clientY > innerHeight - 200) { fingers.set(t.identifier, null); if (e.cancelable) e.preventDefault() }
    const live = new Set([...e.touches].map(t => t.identifier)), now = [0, 0, 0]; for (const id of fingers.keys()) if (!live.has(id)) fingers.delete(id); const mid = pads.map(b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width] });
    for (const t of e.touches) { if (!fingers.has(t.identifier)) continue; const was = fingers.get(t.identifier), side = was == null ? [0, 1, 2] : was < 2 ? [0, 1] : [2]; let best = null, bd = was == null ? 1e9 : 200; for (const k of side) { const d = Math.hypot(t.clientX - mid[k][0], t.clientY - mid[k][1]); if (d < bd && (was != null || d < mid[k][2] * .95)) { bd = d; best = k } } if (best != null) { now[best] = 1; if (best != was) { if (best == 2) me.buf = .12; try { navigator.vibrate?.(6) } catch {} } fingers.set(t.identifier, best) } }
    key.l = now[0]; key.r = now[1]; key.j = now[2]; if (now.some(Boolean)) moved = true; pads.forEach((b, i) => b.classList.toggle('down', !!now[i])) };
  TE.forEach(n => addEventListener(n, read, { passive: false, capture: true })); const hid = () => document.hidden && blur(); document.addEventListener('visibilitychange', hid); addEventListener('pagehide', blur);
  for (const n of ['contextmenu', 'selectstart', 'dragstart', 'dblclick', 'gesturestart']) host.addEventListener(n, e => { if (!e.target.closest?.('.end')) e.preventDefault() }); try { getSelection()?.removeAllRanges() } catch {}
  const stop = e => { if (e.cancelable && !e.target.closest?.('.end')) e.preventDefault() }; host.addEventListener('touchmove', stop, { passive: false });

  const finish = how => { if (!alive) return; alive = false; removeEventListener('resize', size); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('blur', blur); TE.forEach(n => removeEventListener(n, read, { capture: true })); document.removeEventListener('visibilitychange', hid); removeEventListener('pagehide', blur); blur(); opts.done(how) };
  $('.back').onclick = () => finish('home'); $('.start').onclick = () => finish('ask'); $('.again').onclick = () => { host.classList.remove('won', 'lit'); L.S.forEach(s => s.got = 0); L.E.forEach(e => e.dead = 0); got = time = drops = zone = back = 0; egg.classList.remove('on'); save = { x: 0, y: 0 }; Object.assign(me, { x: 0, y: -210, vx: 0, vy: 0, on: null }); cam.x = -W / 2; cam.y = -H * .62; state = 'drop'; won = 0; iris = 0; flash.style.opacity = 0; host.focus(); getTicket() };

  const jump = v => { me.vy = -v; me.on = null; me.coyote = 0; me.buf = 0; me.sq = -.28 };
  const hit = from => { if (me.hurt > 0) return; me.hurt = 1.1; me.vx = (me.x < from ? -1 : 1) * 130; me.vy = -190; me.on = null; cam.sh = 5; au.hurt(); puff(me.x, me.y - 12, 10, '#ff4a14', 70); const lose = Math.min(3, got); got -= lose; let n = lose; for (const s of L.S) if (n && s.got) { s.got = 0; n-- } };
  function tick(dt) {
    clock += dt;
    for (const p of L.P) { p.ox = p.x; p.oy = p.y; if (p.ax) p.x = p.x0 + Math.sin(clock * p.sp + (p.ph || 0)) * p.ax; if (p.ay) p.y = p.y0 + Math.sin(clock * p.sp + (p.ph || 0)) * p.ay; if (p.kind == 'faq') { if (me.on == p) p.open += dt; if (p.open > .85) { p.fall = (p.fall || 0) + dt; if (p.fall > 2.6) { p.open = p.fall = 0 } } else if (me.on != p) p.open = Math.max(0, p.open - dt) } }
    if (state == 'winch') { winch += dt; me.vx *= .9; const to = me.y0 ??= me.y; me.y = to + (winch < .55 ? 0 : -((winch - .55) ** 2) * 620); me.x += Math.sin(winch * 9) * .12; if (winch > 1.55) flash.style.opacity = sm((winch - 1.55) / .45); if (winch > 2.05) finish('rope'); return }
    if (state == 'won') return;
    if (state == 'egg') { eggT += dt; time += dt; me.vx = 0; if (eggT > 5.2) flash.style.opacity = sm((eggT - 5.2) / .4);
      if (eggT > 5.65) { const p = L.P[L.P.length - 1]; Object.assign(me, { x: p.x + 40, y: p.y - 60, vx: 0, vy: 0, on: null, face: 1 }); zone = ZONES.length - 1; save = { x: p.x + 40, y: p.y };
        cam.x = me.x - W * .42; cam.y = me.y - H * .6; state = 'play'; egg.classList.remove('on'); flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }); flash.style.opacity = 0; au.win(); shout('Shortcut.') }
      return }
    const go = state == 'enter' ? 1 : state == 'play' ? key.r - key.l : 0, acc = me.on ? 900 : 620; if (state == 'play') time += dt;
    if (me.hurt > .75) { } else if (go) { me.vx = clamp(me.vx + go * acc * dt, -122, 122); me.face = go } else me.vx -= clamp(me.vx, -(me.on ? 1000 : 320) * dt, (me.on ? 1000 : 320) * dt);
    me.hurt -= dt; me.buf -= dt; me.coyote -= dt; me.sq *= Math.exp(-11 * dt);
    if (me.on) { me.x += me.on.x - me.on.ox; me.y = me.on.y; me.coyote = .1; me.jumps = 1; me.run += Math.abs(me.vx) * dt }
    if (me.buf > 0 && state == 'play') { if (me.coyote > 0) { jump(318); au.jump(); puff(me.x, me.y, 5, '#fff8', 30) } else if (me.jumps > 0) { me.jumps--; jump(288); au.twice(); puff(me.x, me.y, 9, '#ff4a14', 46) } }
    if (me.vy < -120 && !key.j && state == 'play' && !me.boost) me.vy += 1500 * dt; if (me.vy >= 0) me.boost = 0;
    const py = me.y; me.vy = Math.min(430, me.vy + 900 * dt); me.x += me.vx * dt; if (!me.on) me.y += me.vy * dt; else me.vy = 0;
    if (me.x < -176) me.x = -176;
    if (state == 'play' && key.l && !key.r && me.x <= -172) { const b0 = back; back += dt; if (b0 < 1.1 && back >= 1.1) shout('Keep going.', 1200); if (back > 2.6) { state = 'egg'; eggT = 0; back = 0; egg.classList.add('on'); au.flag(); puff(me.x, me.y - 12, 18, '#ffd23e', 70) } } else back = Math.max(0, back - dt * 2);
    const under = p => !(p.fall > 0) && me.x + me.w / 2 > p.x && me.x - me.w / 2 < p.x + p.w;
    if (me.on && !under(me.on)) me.on = null;
    if (!me.on && me.vy >= 0) for (const p of L.P) if (under(p) && py <= p.oy + 1.5 && me.y >= p.y) { const v = me.vy; me.y = p.y;
      if (state == 'drop') { drops++; au.land(); cam.sh = 9 / drops; me.sq = .5 / drops; puff(me.x, me.y, 22 / drops | 0, '#ff4a14', 90 / drops, 20); if (drops < 4) { me.vy = -[0, 250, 165, 90][drops]; return } state = 'play'; shout('Climb.') }
      me.on = p; me.vy = 0; if (v > 150) { me.sq = Math.min(.36, v / 900); au.land(); puff(me.x, me.y, 4, '#fff8', 26) } break }
    for (const g of L.G) { g.t -= dt; const gx = g.p.x + g.dx; if (me.on == g.p && Math.abs(me.x - gx) < 11) { me.vy = -468; me.on = null; me.jumps = 1; me.boost = 1; me.sq = -.4; g.t = .3; au.boing(); puff(gx, g.p.y, 10, '#ffd9a8', 60) } }
    for (const s of L.S) { if (s.got) continue; const sx = s.p ? s.p.x + s.dx : s.x, sy = s.p ? s.p.y + s.dy : s.y; if (Math.abs(sx - me.x) < 11 && Math.abs(sy - (me.y - 11)) < 16) { s.got = 1; got++; au.spark(); puff(sx, sy, 5, '#ffb37a', 46) } }
    for (const e of L.E) { if (e.dead) continue; e.t += dt; if (e.kind == 'font') { e.x += e.d * 26 * dt; if (e.x < e.p.x + 9 || e.x > e.p.x + e.p.w - 9) { e.d *= -1; e.x = clamp(e.x, e.p.x + 9, e.p.x + e.p.w - 9) } e.y = e.p.y } else { e.x = e.x0 + Math.cos(e.t * 1.5) * e.r; e.y = e.y0 + Math.sin(e.t * 2.1) * e.r * .7 }
      const mid = e.kind == 'font' ? e.y - 8 : e.y; if (Math.abs(e.x - me.x) < 12 && Math.abs(mid - (me.y - 11)) < 17 && state == 'play') { if (me.vy > 40 && me.y < mid + 5) { e.dead = 1; me.vy = -250; me.boost = 1; me.jumps = 1; cam.sh = 3; au.pop(); puff(e.x, mid, 16, '#ffd23e', 80) } else hit(e.x) } }
    for (const f of L.F) if (f.z > zone && me.x > f.x - 8 && me.y < f.y + 40 && me.on) { zone = f.z; save = { x: f.x + 8, y: f.p.y }; f.t = clock; shout(ZONES[zone].name); au.flag(); puff(f.x, f.y - 20, 14, '#ff4a14', 70) }
    const near = L.P.reduce((m, p) => Math.abs(p.x + p.w / 2 - me.x) < 260 ? Math.max(m, p.y0 + (p.ay || 0)) : m, -1e9);
    if (me.y > near + 190) { Object.assign(me, { x: save.x, y: save.y - 70, vx: 0, vy: 0, on: null, hurt: 1 }); cam.sh = 4; au.hurt(); shout(['Nope.', 'Again.', 'So close.', 'Back up you go.'][Math.random() * 4 | 0], 1100) }
    if (state == 'play' && me.on && me.x > L.door.x - 26) state = 'enter'; if (state == 'enter' && me.x > L.door.x + 12) { state = 'won'; me.vx = 0; won = .001; au.win() }
  }

  // ---- picture
  const shade = (a, b, t) => `rgb(${a.map((v, i) => lerp(v, b[i], t) | 0)})`, skyAt = h => { const k = clamp(h, 0, .9999) * (ZONES.length - 1), i = k | 0; return ZONES[i].sky.map((v, j) => lerp(v, ZONES[i + 1].sky[j], k - i)) };
  const round = (a, b, w, h, r, col) => { x.fillStyle = col; for (let i = 0; i < r; i++) { const cut = Math.round(r - Math.sqrt(r * r - (r - i - .5) ** 2)); x.fillRect(a + cut, b + i, w - cut * 2, 1); x.fillRect(a + cut, b + h - 1 - i, w - cut * 2, 1) } x.fillRect(a, b + r, w, h - r * 2) };
  function plat(p, a, b, lit) {
    const ink = lit ? '#14110f' : '#f4efe6', pap = lit ? '#f4efe6' : '#14110f', w = p.w | 0, h = p.h | 0;
    if (p.kind == 'rock') { x.fillStyle = '#2a120b'; x.fillRect(a, b, w, h); x.fillStyle = '#ff4a14'; x.fillRect(a, b, w, 1); x.fillStyle = '#6d2510'; x.fillRect(a, b + 1, w, 3); for (let i = 0; i < w; i += 7) { const q = (Math.sin(i * 12.9 + p.x0) * 43758.5 % 1 + 1) % 1; x.fillStyle = q > .5 ? '#6d2510' : '#1c0b07'; x.fillRect(a + i, b + 4, 3 + q * 4 | 0, 2 + q * 5 | 0); x.fillStyle = '#180906'; x.fillRect(a + i, b + 12 + q * (h - 22) | 0, 4, 2); x.fillStyle = '#0a0504'; x.fillRect(a + i, b + h - (q * 12 | 0), 7, 13) } return }
    if (p.kind == 'pill' || p.kind == 'logo') { const s = p.solid, r = p.kind == 'logo' ? 3 : h / 2 | 0; round(a, b, w, h, r, s ? '#ff4a14' : ink); type(x, p.t, a + (w - wide(p.t)) / 2 + .5, b + (h - 5) / 2, s ? '#fff' : pap); return }
    if (p.kind == 'mail') { round(a, b, w, h, 3, '#f4efe6'); x.fillStyle = '#c9bea6'; for (let i = 0; i < w / 2; i++) { x.fillRect(a + i, b + 2 + i * .6 | 0, 1, 1); x.fillRect(a + w - 1 - i, b + 2 + i * .6 | 0, 1, 1) } return }
    if (p.kind == 'faq') { const f = p.fall || 0; if (f > 1.6) x.globalAlpha = sm((f - 2.1) * 2); const drop = f && f < 1.6 ? f * f * 420 : 0, jig = p.open > .3 && !f ? Math.sin(clock * 60) : 0; x.globalAlpha *= f && f < 1.6 ? 1 - sm(f * 1.6) : 1; round(a + jig | 0, b + drop | 0, w, h, 3, ink); type(x, p.t, a + 6 + jig, b + 5 + drop, pap); type(x, p.open > .25 ? 'X' : '+', a + w - 10 + jig, b + 5 + drop, '#ff4a14'); x.globalAlpha = 1; return }
    if (p.kind == 'card') { const s = p.solid; x.fillStyle = '#0003'; x.fillRect(a + 2, b + 3, w, h); round(a, b, w, h, 4, s ? '#14110f' : '#f4efe6'); if (p.pic) { x.drawImage(thumb(p.pic, w - 8, h - 17), a + 4, b + 13); type(x, p.t, a + 5, b + 5, '#14110f') } else { const n = wide(p.t) * 2, q = p.big ||= (() => { const o = canvas(wide(p.t), 5); type(o.getContext('2d'), p.t, 0, 0, s ? '#fff' : '#14110f'); return o })(); x.drawImage(q, a + (w - n) / 2 | 0, b + 9, n, 10); type(x, p.u, a + (w - wide(p.u)) / 2, b + 25, s ? '#ff8a5c' : '#8a8378') } if (p.ay) { x.fillStyle = s ? '#ff4a14' : '#14110f'; x.fillRect(a + w / 2 - 6 | 0, b + h - 7, 12, 2) } return }
    if (p.kind == 'art') { x.fillStyle = lit ? '#0002' : '#0005'; x.fillRect(a + 2, b + 3, w, h); x.fillStyle = '#fff'; x.fillRect(a, b, w, h); x.drawImage(thumb(p.pic, w - 4, h - 4), a + 2, b + 2); return }
    x.fillStyle = ink; x.fillRect(a, b, w, 4); x.fillStyle = lit ? '#14110f33' : '#f4efe633'; for (let i = 0; i < w; i += 4) x.fillRect(a + i, b + 4 + (i / 4 % 2), 2, 4)
  }
  function draw(dt) {
    const tx = me.x - W * (me.face > 0 ? .42 : .58), ty = me.y - H * (W > H ? .62 : .56), k = 1 - Math.exp(-dt * 4.2); if (state == 'winch') cam.y = lerp(cam.y, me.y0 - H * .62, k); else { cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, me.vy > 260 ? k * 2 : k) } cam.sh *= Math.exp(-9 * dt);
    const cx = Math.round(cam.x + (Math.random() - .5) * cam.sh), cy = Math.round(cam.y + (Math.random() - .5) * cam.sh), hgt = y => y / L.top, a = skyAt(hgt(cy)), b = skyAt(hgt(cy + H)), high = clamp(hgt(me.y), 0, 1), lit = high > .79;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, shade(a, a, 0)); g.addColorStop(1, shade(b, b, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // light from the top of the shaft, getting closer
    x.save(); x.globalCompositeOperation = 'lighter'; const beam = .05 + high * .2; for (let i = 0; i < 4; i++) { x.globalAlpha = beam * (.5 + .5 * Math.sin(clock * .5 + i * 2)); x.fillStyle = '#ff9a66'; const o = (W * (.15 + i * .26) - cx * .05 % W + W * 3) % (W * 1.3) - W * .15; x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 26, 0); x.lineTo(o + 78 - high * 20, H); x.lineTo(o + 12, H); x.fill() } x.restore();
    // far walls of the shaft
    for (const [d, al, step] of [[.12, .16, 64], [.28, .26, 46]]) { x.fillStyle = lit ? `rgba(255,120,60,${al * .35})` : `rgba(0,0,0,${al})`; const ox = -((cx * d) % step) - step; for (let i = 0; i < W / step + 3; i++) { const id = Math.floor(cx * d / step) + i, q = Math.abs(Math.sin(id * 91.7 + d * 50)), w = step * (.35 + q * .4), top = (q * 120 - cy * d * .5) % (H * .9); x.fillRect(ox + i * step | 0, (top + H * .9) % (H * .9) | 0, w | 0, 20 + q * 90 | 0); x.fillRect(ox + i * step + 5 | 0, ((top + H * .9) % (H * .9) + 26 + q * 90) | 0, w * .6 | 0, 5) } }
    // the name of the section, huge, behind everything
    L.F.forEach(f => { const w = words[f.z], px = Math.round((f.x + 20 - cam.x) * .55 + W * .16), py = Math.round((f.y - cam.y) * .55 - 52 + H * .06); if (px > W || px + w.width < 0) return; const col = f.z > 4 ? '#ff4a14' : '#fff'; x.globalAlpha = f.z > 4 ? .3 : .13; x.drawImage(tinted[f.z] ||= tint(w, col), px, py); x.globalAlpha = 1 });
    for (const e of embers) { const ex = ((e.x * W * 1.4 - cx * .4 * e.s + Math.sin(clock * e.s + e.p) * 8) % (W + 10) + W + 10) % (W + 10), ey = ((e.y * H - clock * 22 * e.s - cy * .5 * e.s) % (H + 10) + H + 10) % (H + 10); x.fillStyle = lit ? '#ff4a14' : e.s > .8 ? '#ffb37a' : '#ff4a14'; x.globalAlpha = .35 + .5 * Math.abs(Math.sin(clock * 2 * e.s + e.p)); x.fillRect(ex | 0, ey | 0, e.s > 1 ? 2 : 1, e.s > 1 ? 2 : 1) } x.globalAlpha = 1;
    const seen = (px, w, py, h = 90) => px - cx < W + 20 && px + w - cx > -20 && py - cy < H + 60 && py + h - cy > -70;
    let famAt = null;
    for (const d of L.D) { const a = Math.round(d.x - cx), b = Math.round(d.y - cy); if (!seen(d.x - 60, 160, d.y - 90, 120)) continue;
      if (d.k == 'sign') { const w = Math.max(...d.t.map(wide)) + 8, h = d.t.length * 7 + 5; x.fillStyle = '#6d4a2c'; x.fillRect(a + w / 2 - 1 | 0, b - 12, 3, 12); round(a, b - 12 - h, w, h, 2, '#e9d9b8'); d.t.forEach((t, i) => type(x, t, a + (w - wide(t)) / 2 + .5, b - 12 - h + 3 + i * 7, '#3b1a10')) }
      if (d.k == 'file') { x.fillStyle = '#8d8478'; x.fillRect(a, b - 15, 12, 15); x.fillStyle = '#cfc6b6'; x.fillRect(a + 1, b - 14, 10, 13); x.fillStyle = '#8d8478'; x.fillRect(a + 8, b - 14, 3, 3); for (let i = 0; i < 3; i++) x.fillRect(a + 3, b - 9 + i * 3, 6 - i, 1) }
      if (d.k == 'photo') { x.fillStyle = '#fff'; x.fillRect(a, b - 70, 48, 58); x.drawImage(thumb('portrait', 42, 46), a + 3, b - 67); x.fillStyle = '#ff4a14'; const j = clock * 7 | 0; for (const [u, v] of [[-8, -72], [-11, -58], [-8, -44], [50, -74], [54, -60], [51, -46]]) x.fillRect(a + u + (j % 2), b + v, 6, 2); type(x, 'NATE', a + 17, b - 19, '#14110f'); x.fillStyle = '#f4efe6'; x.fillRect(a + 8, b - 12, 2, 12); x.fillRect(a + 38, b - 12, 2, 12) }
      if (d.k == 'pic' && pics.family) { const fw = 64, fh = 50, t = b - 80; x.fillStyle = '#6d4a2c'; x.fillRect(a + fw / 2 - 1, t - 12, 2, 2); x.strokeStyle = '#a98a5a'; x.lineWidth = 1; x.beginPath(); x.moveTo(a + 8.5, t + .5); x.lineTo(a + fw / 2, t - 11); x.lineTo(a + fw - 8.5, t + .5); x.stroke(); x.fillStyle = '#b8862f'; x.fillRect(a - 3, t - 3, fw + 6, fh + 6); x.fillStyle = '#e2b54f'; x.fillRect(a - 2, t - 2, fw + 4, 1); x.fillStyle = '#14110f'; x.fillRect(a, t, fw, fh); famAt = [a + 2, t + 2, fw - 4, fh - 4] }
      if (d.k == 'door') { for (let i = 5; i--;) { x.globalAlpha = .12; x.fillStyle = '#ff7a45'; const o = i * 7 + Math.sin(clock * 2 + i) * 2; x.fillRect(a - 14 - o | 0, b - 56 - o | 0, 40 + o * 2 | 0, 56 + o | 0) } x.globalAlpha = 1; x.fillStyle = '#14110f'; x.fillRect(a - 12, b - 54, 36, 54); x.fillStyle = '#fff'; x.fillRect(a - 9, b - 51, 30, 51); type(x, 'HOME', a - 1, b - 64, '#14110f') } }
    if (famAt) { const k = c.clientWidth / W; fam.style.cssText = `display:block;left:${famAt[0] * k}px;top:${famAt[1] * k}px;width:${famAt[2] * k}px;height:${famAt[3] * k}px` } else if (fam.style.display != 'none') fam.style.display = 'none';
    for (const p of L.P) if (seen(p.x, p.w, p.y, p.h)) { const high = p.y0 / L.top; plat(p, Math.round(p.x - cx), Math.round(p.y - cy) + (me.on == p ? 1 : 0), high > .72) }
    for (const g of L.G) { const a = Math.round(g.p.x + g.dx - cx), b = Math.round(g.p.y - cy), u = g.t > 0 ? 9 : 4; x.fillStyle = '#ff4a14'; x.fillRect(a - 9, b - u - 2, 18, 3); x.fillStyle = '#14110f'; for (let i = 0; i < u; i += 2) x.fillRect(a - 5 + (i / 2 % 2) * 2, b - i - 1, 8, 1) }
    for (const f of L.F) { if (!f.z || !seen(f.x, 30, f.y - 40, 50)) continue; const a = Math.round(f.x - cx), b = Math.round((f.p?.y ?? f.y) - cy), up = zone >= f.z, w = Math.sin(clock * 6) > 0 ? 1 : 0; x.fillStyle = f.z > 4 ? '#14110f' : '#f4efe6'; x.fillRect(a, b - 30, 2, 30); x.fillStyle = up ? '#ff4a14' : f.z > 4 ? '#14110f44' : '#f4efe655'; const t = up ? b - 30 : b - 13; x.fillRect(a + 2, t, 7, 9); x.fillRect(a + 9, t + w, 6, 9) }
    for (const s of L.S) { if (s.got) continue; const sx = s.p ? s.p.x + s.dx : s.x, sy = (s.p ? s.p.y + s.dy : s.y) + Math.sin(clock * 4 + s.t) * 1.5; if (!seen(sx, 6, sy, 6) || s.p?.fall) continue; const a = Math.round(sx - cx), b = Math.round(sy - cy); x.fillStyle = '#ff4a14'; x.fillRect(a - 3, b - 3, 6, 6); x.fillStyle = '#fff'; x.fillRect(a - 2, b - 2, 4, 4) }
    for (const e of L.E) { if (e.dead || !seen(e.x - 10, 20, e.y - 20, 30)) continue; const a = Math.round(e.x - cx), b = Math.round(e.y - cy); if (e.kind == 'font') { const s = Math.sin(e.t * 9) > 0 ? 1 : 0; x.fillStyle = '#14110f'; x.fillRect(a - 6, b - 2, 4, 2 + 0); x.fillRect(a + 2 + s, b - 2, 4, 2); round(a - 8, b - 17 + s, 16, 15, 2, '#14110f'); round(a - 7, b - 16 + s, 14, 13, 2, '#ffd23e'); type(x, '?', a - 1, b - 9 + s, '#14110f'); x.fillStyle = '#14110f'; x.fillRect(a - 4 + e.d, b - 13 + s, 2, 2); x.fillRect(a + 3 + e.d, b - 13 + s, 2, 2) } else { for (let i = 0; i < 8; i++) { const t = i / 8 * TAU, q = ((i - clock * 10) % 8 + 8) % 8; x.globalAlpha = .25 + q / 10; x.fillStyle = lit ? '#14110f' : '#fff'; x.fillRect(a + Math.cos(t) * 8 - 1 | 0, b + Math.sin(t) * 8 - 1 | 0, 3, 3) } x.globalAlpha = 1 } }
    // Nate
    { const air = !me.on && state != 'drop' ? 'air' : state == 'drop' ? 'hang' : Math.abs(me.vx) > 14 ? ['a', 'b', 'stand', 'b'][me.run / 9 % 4 | 0] : 'stand', im = look(state == 'winch' ? 'hang' : air, lit ? '#fff' : '#ffb07a'), a = Math.round(me.x - cx), b = Math.round(me.y - cy) + (me.on ? 1 : 0), sx = 1 + me.sq, sy = 1 - me.sq, br = me.on && air == 'stand' ? Math.sin(clock * 3.2) * .012 : 0; if (me.hurt <= 0 || Math.sin(clock * 50) > -.2) { x.save(); x.translate(a, b); if (state == 'drop' && drops < 1) { x.translate(0, -12); x.rotate(clock * 7); x.translate(0, 12) } x.scale(me.face * sx, sy + br); x.drawImage(im, -9, -25); x.restore() } }
    for (let i = bits.length; i--;) { const q = bits[i]; q.t -= dt; if (q.t < 0) { bits.splice(i, 1); continue } q.vy += 160 * dt; q.x += q.vx * dt; q.y += q.vy * dt; x.fillStyle = q.c; x.fillRect(q.x - cx | 0, q.y - cy | 0, q.t > .35 ? 2 : 1, q.t > .35 ? 2 : 1) }
    x.globalAlpha = lit ? .5 : 1; const n = clock * 12 | 0; for (let i = -1; i < W / 128 + 1; i++) for (let j = -1; j < H / 128 + 1; j++) x.drawImage(noise, i * 128 + n * 37 % 128, j * 128 + n * 61 % 128); x.globalAlpha = 1;
    if (iris < 1) { iris = Math.min(1, iris + dt / .7); const r = sm(iris) * Math.hypot(W, H), px = me.x - cx, py = me.y - cy - 12; x.fillStyle = '#fff'; x.beginPath(); x.rect(0, 0, W, H); x.arc(px, py, Math.max(.1, r), 0, TAU, true); x.fill() }
    // display
    host.classList.toggle('lit', lit); dot.style.top = (100 - clamp(high * 100, 0, 100)).toFixed(1) + '%'; const zi = zone; labels.forEach((l, i) => l.classList.toggle('on', i == zi)); { const c = `${time / 60 | 0}:${String(time % 60 | 0).padStart(2, '0')}`; if (hudGot != got) { hudGot = got; numEl.textContent = got } if (hudClock != c) { hudClock = c; clockEl.textContent = c } } $('.song').style.opacity = time > 10 ? 0 : ''; help.style.opacity = time > 9 || moved && time > 6 ? 0 : '';
    // rope
    if (!held && performance.now() - pullAt > 260 && state != 'winch') pull = Math.max(0, pull - dt * 2.2); const goal = state == 'winch' ? winch < .55 ? 1 : 1 - (winch - .55) * 1.6 : pull; ropeV += ((goal - rope) * 210 - ropeV * 15) * dt; rope += ropeV * dt; if (state != 'winch' && !held && pull == 0 && Math.abs(rope) < .003 && Math.abs(ropeV) < .05) rope = ropeV = 0; sway += ((ropeV * 5 - sway) * 6) * dt;
    const s = innerHeight / H, want = state == 'winch' ? clamp((me.y - cy - 40) * s, -400, innerHeight) : innerHeight * .4 * rope, ty2 = state == 'winch' ? lerp(innerHeight * .4, want, sm(winch / .4)) : want, txx = state == 'winch' ? ((me.x - cx) / W - .5) * innerWidth * sm(winch / .4) : 0; ropeEl.style.transform = `translate(${Math.round(txx)}px,${Math.round(ty2)}px) rotate(${(Math.sin(clock * 1.4) * 1.6 + clamp(sway, -9, 9)).toFixed(2)}deg)`; if (state != 'winch') { const t = LINES[pull > .78 ? 3 : pull > .45 ? 2 : pull > .12 ? 1 : 0]; if (ropeT.textContent != t) ropeT.textContent = t } ropeT.style.opacity = pull > .05 || time < 12 || state == 'winch' ? 1 : 0;
    if (won) { won += dt; flash.style.opacity = sm(won / .8); if (won > .9 && !host.classList.contains('won')) { host.classList.add('won'); flash.style.opacity = 0; runMs = Math.round(time * 1000); lb.hidden = !ticket; lbMsg.textContent = ''; loadBoard(); $('.end p').innerHTML = `${time / 60 | 0}:${String(time % 60 | 0).padStart(2, '0')} from the bottom, with ${got} of ${total} points.<br>Anyone who climbs that far should probably say hi.`; $('.back').focus({ preventScroll: true }) } }
  }
  cam.x = -W / 2; cam.y = -H * .62;
  const loop = n => { if (!alive) return; requestAnimationFrame(loop); if (document.hidden) { last = n; return } const dt = Math.min(.05, (n - (last || n)) / 1000); last = n; left += dt; while (left >= 1 / 120) { tick(1 / 120); left -= 1 / 120 } draw(dt || .001) };
  requestAnimationFrame(loop); host.classList.add('play'); host.focus({ preventScroll: true });
  return { me, key, L, get state() { return state }, get zone() { return zone }, get got() { return got }, leave, haul }
}

let on = false;
window.Abyss = {
  load, snd,
  async start({ main, still, scroll, onDone }) {
    if (on) return; on = true; await Promise.race([load(), new Promise(r => setTimeout(r, 1500))]); if (!document.getElementById('abyss-css')) { const s = el('style'); s.id = 'abyss-css'; s.textContent = CSS; document.head.append(s) }
    const host = el('div'); host.id = 'abyss'; host.tabIndex = -1; host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'A game at the bottom of the site. Press Escape to leave.'); const mute = el('button', 'mute', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.500 9.5z"/><path class="wv" d="M15.500 9a4.200 4.200 0 010 6M18.300 6.500a8 8 0 010 11"/><path class="cr" d="M16 9.500l5 5m0-5l-5 5"/></svg>'); mute.setAttribute('aria-label', 'Mute'); mute.setAttribute('aria-pressed', snd.off); mute.onclick = () => { snd.mute(!snd.off); mute.setAttribute('aria-pressed', snd.off); if (!host.classList.contains('won')) host.focus({ preventScroll: true }) }; host.append(mute); document.body.append(host); snd.open(!still); host.focus({ preventScroll: true });
    const block = e => { if (e.cancelable) e.preventDefault() }; host.addEventListener('wheel', block, { passive: false }); host.addEventListener('touchmove', block, { passive: false });
    // Escape works during the fall too
    let quit = false; const esc = e => { if (e.key == 'Escape') quit = true }; addEventListener('keydown', esc);
    if (!still) await fall(host, main, scroll); removeEventListener('keydown', esc);
    const done = how => { snd.close(); main.style.cssText = ''; onDone(how); host.classList.add('out'); const a = host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: how == 'rope' ? 500 : 700, easing: 'ease-out', fill: 'forwards' }); a.onfinish = () => { host.remove(); on = false; window.Abyss.game = null } };
    if (quit) return done('rope'); snd.music(); window.Abyss.game = play(host, { done })
  }
};
load().then(() => (window.requestIdleCallback || setTimeout)(warm));
})();
