// Opens the real pages in Chrome. SITE is a running copy of the site (npm start), for the pages Next.js builds.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), { chromium } = require('playwright-core'), fs = require('fs'), serve = require('./server'), store = require('./store');
const P = 'http://127.0.0.1:4101', SITE = process.env.SITE, axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); let b, s;
before(async () => { s = await serve(4101); b = await chromium.launch({ channel: 'chrome' }) }); after(async () => { await b?.close(); s?.close(); s?.closeAllConnections() });
const SIZES = [['phone', 390, 844, true], ['small phone', 320, 640, true], ['tablet', 820, 1180, true], ['laptop', 1366, 768, false]];
let IP = 0; // every test page is its own visitor, so sign ins don't add up to the limit
async function page(o = {}) { const [, w, h, touch] = o.size || SIZES[3], c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', colorScheme: o.light ? 'light' : 'dark', extraHTTPHeaders: { 'x-forwarded-for': '10.1.0.' + ++IP, 'x-real-ip': '10.1.0.' + IP } }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await c.route(u => !/127\.0\.0\.1/.test(u.hostname), r => r.abort()); if (o.light) await p.addInitScript(() => localStorage.setItem('np:look', 'light')); return p }
async function signIn(p, email, pw, hash = '') { await p.goto(P + '/client?signin=1' + hash); await p.fill('[name=email]', email); await p.fill('[name=pw]', pw); await p.click('.lgn .btn'); await p.waitForSelector('header.top') }
async function a11y(p, name) { await p.waitForTimeout(900); await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })); assert.deepEqual(r.violations.map(v => `${name}: ${v.id}: ${v.nodes.slice(0, 4).map(n => n.target + ' ' + (n.any[0]?.message || '')).join(' | ')}`), []) }
const fits = async (p, name) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' scrolls sideways');

for (const light of [false, true]) test(`portal is accessible, ${light ? 'light' : 'dark'}`, async () => {
  store.reset(); const p = await page({ light }); await p.goto(P + '/client?signin=1'); await p.waitForSelector('.fgt'); await a11y(p, 'sign in'); await signIn(p, 'alex@example.com', 'alex-password');
  for (const v of ['home', 'projects', 'files', 'inbox', 'settings']) { await p.evaluate(v => { location.hash = v; dispatchEvent(new PopStateEvent('popstate')) }, v); await a11y(p, v) } assert.deepEqual(p.errs, []);
});
test('footer crew on phone and laptop', { skip: !SITE }, async () => {
  for (const size of [SIZES[3], SIZES[0], SIZES[1]]) {
    const p = await page({ size });
    try {
      await p.goto(SITE + '/#contact');
      await p.waitForFunction(() => typeof window.__goto === 'function');
      await p.evaluate(() => document.getElementById('contact').scrollIntoView({behavior:'instant'}));
      await p.waitForSelector('#contact .crew svg');
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await p.locator('#contact .crew').count(), 4);
      assert.equal(await p.locator('#contact .crew path[transform]').count(), 0);
      const fits = await p.evaluate(() => {
        const f = document.querySelector('.signoff'), title = f.querySelector('h2 button');
        return f.scrollWidth <= f.clientWidth + 2 && title.scrollWidth <= title.clientWidth + 2;
      });
      assert.ok(fits, size[0] + ' footer fits');
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      await p.waitForSelector('.crew-Nate canvas, .crew-Nate.bobbing', {state:'attached',timeout:10000});
      await p.click('.crew-Nate');
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.waitForSelector('.crew-Nate canvas, .crew-Nate.bobbing', {state:'detached'});
      await p.click('.invitation button[data-ask]');
      await p.waitForSelector('dialog[open]');
      assert.deepEqual(p.errs, []);
    } finally { await p.context().close() }
  }
});

test('Nate’s side is accessible', async () => { store.reset(); const p = await page(); await signIn(p, '', 'studio-pass'); for (const v of ['home', 'board', 'clients', 'inbox', 'settings']) { await p.evaluate(v => { location.hash = v; dispatchEvent(new PopStateEvent('popstate')) }, v); await a11y(p, v) } assert.deepEqual(p.errs, []) });
test('portal fits phones, tablets and laptops', async () => { for (const size of SIZES) { store.reset(); const p = await page({ size }); await signIn(p, 'alex@example.com', 'alex-password'); for (const v of ['home', 'projects', 'settings']) { await p.evaluate(v => { location.hash = v; dispatchEvent(new PopStateEvent('popstate')) }, v); await p.waitForTimeout(400); await fits(p, `${v} on ${size[0]}`) } assert.deepEqual(p.errs, []); await p.context().close() } });
test('Nate can add someone to an existing client and gets their link', async () => { for (const size of [SIZES[0], SIZES[3]]) {
  store.reset(); const p = await page({ size }); await signIn(p, '', 'studio-pass'); await p.locator('[data-v=clients]:visible').first().click(); await p.click('[data-ppl=two]'); await a11y(p, 'add people'); await p.fill('.mdl [name=name]', 'Pat Example'); await p.fill('.mdl [name=email]', 'pat@example.com'); await p.click('text=Add and get their link'); await p.waitForSelector('.msgp'); await p.waitForFunction(() => /\/i\/\w{12}/.test(document.querySelector('.msgp').value)); await p.waitForTimeout(500); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '3.png' }); await p.click('.mdl .x'); await p.waitForTimeout(500);
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '1.png' }); await p.click('.cc[data-c=two]'); await p.waitForTimeout(900); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '4.png' }); await p.click('.adp'); await p.waitForSelector('text=Already here'); await p.waitForTimeout(500); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '2.png' }); assert.equal(store.read('portal/clients.json').clients[1].users.length, 2); assert.deepEqual(p.errs, []); await p.context().close() } });
test('list: one click never edits a title, two clicks do, and it saves', async () => {
  store.reset(); const p = await page(); await signIn(p, '', 'studio-pass'); await p.click('.tabs [data-v=board]'); const t = p.locator('.lr[data-id=a1] .nm'); await t.click(); await p.waitForTimeout(600); assert.equal(await p.locator('.lie,.rev').count(), 0);
  await t.dblclick(); await p.keyboard.type('Renamed'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); assert.equal(store.read('portal/c/one/board.json').cards[0].title, 'Renamed');
});
test('list: a client can rename a request, and the list stays put', async () => { store.reset(); const p = await page(); await signIn(p, 'alex@example.com', 'alex-password'); await p.click('.tabs [data-v=projects]'); await p.locator('.lr[data-id=a1] .nm').dblclick(); await p.keyboard.press('Escape'); assert.equal(await p.locator('.lr[data-id]').count(), 3); assert.equal(await p.locator('.lr [data-f=pri],.lr [data-ti]').count(), 0) });
test('list: fast edits on a slow connection all save', async () => {
  store.reset(); const p = await page(); await signIn(p, '', 'studio-pass'); await p.click('.tabs [data-v=board]'); await p.route('**/api/portal*', async r => { await new Promise(y => setTimeout(y, 500)); r.continue() }); await p.click('.lr[data-id=a2] [data-f=prg]');
  for (const t of ['One', 'Two', 'Three', 'Four', 'Five']) { await p.fill('.ls .addi', t); await p.keyboard.press('Enter') } await p.waitForTimeout(4500); assert.deepEqual(store.read('portal/c/one/board.json').cards[1].items.map(i => i.text), ['One', 'Two', 'Three', 'Four', 'Five']);
});
test('a slow phone sees a loading screen, then the portal', async () => { store.reset(); const p = await page({ size: SIZES[0] }), net = await p.context().newCDPSession(p); await net.send('Network.enable'); await net.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 25000 }); const go = p.goto(P + '/client?signin=1', { waitUntil: 'commit' }); await p.waitForSelector('.boot', { timeout: 15000 }); await p.waitForSelector('.lgn', { timeout: 30000 }); await go });
test('losing the connection says so', async () => { store.reset(); const p = await page(); await signIn(p, 'alex@example.com', 'alex-password'); await p.context().setOffline(true); await p.waitForSelector('.tst:has-text("offline")') });
test('forgot password, delete login, and going back to a day all work on screen', async () => {
  store.reset(); let p = await page(); await p.goto(P + '/client?signin=1'); await p.click('.fgt'); await p.fill('[name=email]', 'alex@example.com'); await p.click('.lgn .btn'); await p.waitForSelector('text=Check your email'); const u = new URL(store.mail.at(-1).text.match(/https?:\S+/)[0]);
  await p.goto(P + u.pathname + u.search); await p.fill('[name=pw]', 'another-pass-1'); await p.click('.lgn .btn'); await p.waitForSelector('header.top'); await p.click('[data-me]'); await p.click('.menu button:has-text("Settings")'); await p.click('.dla'); await p.fill('.mdl [name=pw]', 'another-pass-1'); await p.click('.mdl .btn:has-text("Delete my login")'); await p.waitForSelector('.gte'); assert.equal(store.read('portal/clients.json').clients[0].users.length, 1);
  store.reset(); await require('../lib/api/_guard').daily(); store.json('portal/c/one/board.json', { cards: [] }); p = await page(); await signIn(p, '', 'studio-pass'); await p.click('[data-me]'); await p.click('.menu button:has-text("Settings")'); await p.waitForSelector('text=Last backup'); await p.click('.rst'); await p.click('[data-d]'); await p.click('[data-d]'); await p.waitForSelector('.tst:has-text("back to that day")'); assert.equal(store.read('portal/c/one/board.json').cards.length, 3);
});
test('the public pages are accessible, fit every screen, and don’t error', { skip: !SITE }, async () => { for (const path of ['/', '/client/about', '/privacy', '/terms', '/nothing-here']) for (const size of SIZES) { const p = await page({ size }); await p.goto(SITE + path); await p.waitForTimeout(900); await fits(p, `${path} on ${size[0]}`); if (size[0] === 'phone' || size[0] === 'laptop') await a11y(p, `${path} ${size[0]}`); assert.deepEqual(p.errs, [], path); await p.context().close() } });
test('someone opens a short invite, picks a password and lands on their project', async () => { store.reset(); const p = await page({ size: SIZES[0] }); await signIn(p, '', 'studio-pass'); const l = await p.evaluate(async () => { const f = (a, b) => fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Portal': '1' }, body: JSON.stringify({ a, ...b }) }).then(r => r.json()); await f('addPerson', { client: 'two', name: 'Pat Example', email: 'pat@example.com' }); return (await f('inviteLink', { client: 'two', email: 'pat@example.com' })).link });
  const q = await page({ size: SIZES[0] }); await q.goto(P + new URL(l).pathname); await q.click('text=Get started'); await q.fill('input[type=password]:visible', 'pat-password'); await q.click('text=Continue'); await q.click('text=See my project'); await q.waitForSelector('.rev >> text=Private project'); assert.deepEqual(q.errs, []); await q.goto(P + '/i/AAAAAAAAAAAA'); await q.waitForSelector('header.top, .gte') });
test('Nate emails an invite from the portal, with or without an email on file', async () => { for (const size of [SIZES[0], SIZES[3]]) {
  store.reset(); const p = await page({ size }); await signIn(p, '', 'studio-pass'); await p.locator('[data-v=clients]:visible').first().click(); await p.click('[data-ppl=two]'); await p.fill('.mdl [name=name]', 'Pat Example'); await p.fill('.mdl [name=email]', 'pat@example.com'); await p.click('text=Add and get their link'); await p.waitForSelector('.em:enabled'); await p.waitForTimeout(900); await a11y(p, 'invite'); await fits(p, 'invite'); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '-inv.png' });
  await p.click('.em'); await p.waitForSelector('.em:has-text("Sent")'); assert.deepEqual(store.mail.at(-1).to, ['pat@example.com']); assert.match(store.mail.at(-1).html, /\/i\/\w{12}"/); if (process.env.SHOTS) require('fs').writeFileSync(process.env.SHOTS + 'mail.html', store.mail.at(-1).html); await p.click('.mdl .x'); await p.waitForTimeout(500);
  await p.click('[data-ppl=two]'); await p.click('.nol'); await p.waitForSelector('.em:enabled'); await p.click('.em'); await p.fill('.eto', 'jo@example.com'); if (process.env.SHOTS) { await p.waitForTimeout(900); await p.screenshot({ path: process.env.SHOTS + size[0] + '-open.png' }) } await p.click('.em'); await p.waitForSelector('.em:has-text("Sent")'); assert.deepEqual(store.mail.at(-1).to, ['jo@example.com']); assert.deepEqual(p.errs, []); await p.context().close() } });

test('Nate deletes messages and pinned notes with two taps, and clients can’t', async () => { for (const size of SIZES) {
  store.reset(); const j = store.read('portal/c/one/board.json'); j.cards[2].comments.push({ id: 'm3', by: 'Alex Example', e: 'alex@example.com', text: 'Pinned here', files: [], at: Date.now(), pin: { p: 'portal/c/one/f/art.webp', x: .5, y: .4 } }); store.json('portal/c/one/board.json', j); const ids = () => store.read('portal/c/one/board.json').cards[2].comments.map(m => m.id);
  const p = await page({ size }); await signIn(p, '', 'studio-pass'); await p.goto(P + '/client/one?open=a3'); await p.waitForSelector('.rev .msg'); await p.waitForTimeout(1200); await p.locator('.msg').first().scrollIntoViewIfNeeded(); if (!size[3]) await p.locator('.msg').first().hover(); const d = p.locator('.msg').first().locator('.dc'); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '1.png' }); await d.click(); assert.equal(ids().length, 3); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '2.png' }); await fits(p, size[0]); await d.click(); await p.waitForFunction(() => document.querySelectorAll('.msg').length === 2); assert.deepEqual(ids(), ['m2', 'm3']);
  await p.waitForTimeout(400); if (!await p.locator('.bub .dc').count()) { await p.locator('.pin').scrollIntoViewIfNeeded(); await p.locator('.pin').click() } await p.waitForTimeout(300); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + '3.png' }); await a11y(p, 'note ' + size[0]); await p.click('.bub .dc'); await p.click('.bub .dc'); await p.waitForFunction(() => !document.querySelector('.pin,.bub')); assert.deepEqual(ids(), ['m2']); assert.deepEqual(p.errs, []); await p.context().close();
  const q = await page({ size }); await signIn(q, 'alex@example.com', 'alex-password'); await q.goto(P + '/client?open=a3'); await q.waitForSelector('.rev .msg'); assert.equal(await q.locator('.dc').count(), 0); await q.context().close();
} });
test('videos play right on the art: play, pause, sound, skip ahead, and notes still work', async () => { for (const size of SIZES) {
  store.reset(); const j = store.read('portal/c/one/board.json'), k = j.cards[2], vid = (n, pv) => ({ p: `portal/c/one/f/${n}.mp4`, name: `Slide ${n}.mp4`, type: 'video/mp4', size: 9, by: 'Nate', at: Date.now(), work: true, v: 1, ...(pv ? { pv: 'portal/c/one/f/art.webp' } : {}) }); k.files.push(vid('02', 1), vid('03')); k.ver = 1; store.json('portal/c/one/board.json', j); for (const n of ['02', '03']) store.files.set(`portal/c/one/f/${n}.mp4`, { b: fs.readFileSync(__dirname + '/clip.mp4'), t: 'video/mp4' });
  const p = await page({ size }), S = async n => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + n + '.png' }) }, st = () => p.evaluate(() => { const v = document.querySelector('.art:not(.old) .vd video'); return { paused: v.paused, t: v.currentTime, muted: v.muted } }), playing = () => p.waitForFunction(() => { const v = document.querySelector('.art:not(.old) .vd video'); return v && !v.paused && v.currentTime > .3 });
  await p.route('**/client/blob.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'export const upload = async (n, f) => { window.sent = f.size; return { pathname: "portal/c/one/f/art.webp" } }' })); // the outside storage, pretended
  await signIn(p, 'alex@example.com', 'alex-password'); await p.goto(P + '/client?open=a3'); await p.waitForSelector('.rev .ths button'); await p.waitForTimeout(1300); assert.equal(await p.locator('.vd').count(), 0); assert.equal(await p.locator('.ths .vb').count(), 2);
  await p.click('.ths [data-fi="1"]'); await p.waitForSelector('.vpl'); await p.waitForTimeout(700); await S('v1'); await a11y(p, 'video ' + size[0]); await fits(p, size[0]); await p.click('.vpl'); await playing(); await S('v2'); await a11y(p, 'playing ' + size[0]);
  if (!(await st()).paused) await p.locator('.art:not(.old)').click({ position: { x: 40, y: 40 } }); assert.equal((await st()).paused, true); assert.equal(await p.locator('.pin').count(), 0); await p.click('.vmu'); assert.equal((await st()).muted, true); await p.locator('.vct input').fill('500'); await p.waitForTimeout(300); assert.ok(Math.abs((await st()).t - 3) < .4);
  await p.locator('.art:not(.old)').click({ position: { x: 40, y: 40 } }); await p.fill('.bub textarea', 'Trim the start'); await p.click('.bub .btn:not(.g)'); await p.waitForTimeout(600); assert.equal(store.read('portal/c/one/board.json').cards[2].comments.at(-1).pin.p, 'portal/c/one/f/02.mp4'); assert.equal(await p.locator('.tst').count(), 0, 'no error popup'); await S('v3');
  await p.click('.ths [data-fi="2"]'); await p.waitForTimeout(800); assert.equal(await p.locator('.vd').count(), 1); const r = await p.locator('.art:not(.old)').boundingBox(); assert.ok(Math.abs(r.width / r.height - .8) < .02, 'keeps its shape without a picture'); await p.click('.vpl'); await playing(); await p.waitForTimeout(900); assert.ok(store.read('portal/c/one/board.json').cards[2].files[2].pv, 'made its own picture'); assert.ok(await p.evaluate(() => window.sent) > 200); assert.equal(await p.locator('.ths .on').getAttribute('data-fi'), '2'); await S('v4');
  await p.click('.ths [data-fi="0"]'); await p.waitForTimeout(600); assert.equal(await p.locator('.vd').count(), 0); assert.deepEqual(p.errs, []); await p.context().close();
} });
test('several pictures in one message: they all arrive, a dropped one tries again by itself, and a failed send keeps the good ones', async () => { for (const size of [SIZES[1], SIZES[3]]) {
  store.reset(); const p = await page({ size }), pic = fs.readFileSync(__dirname + '/../public/img/next.webp'), F = [...Array(8)].map((_, i) => ({ name: 'image.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([pic, Buffer.alloc(i + 1)]) })), said = () => store.read('portal/c/one/board.json').cards[2].comments;
  await p.route('**/client/blob.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'let n = 0, on = 0; window.most = 0; window.tries = 0; window.bad = k => k === 3; export const upload = async (name, f) => { const k = ++n; window.tries++; on++; window.most = Math.max(window.most, on); await new Promise(y => setTimeout(y, 60)); on--; if (window.bad(k, f)) throw new Error("dropped"); return { pathname: "portal/c/one/f/up" + k + ".jpg" } }' }));
  await signIn(p, 'alex@example.com', 'alex-password'); await p.goto(P + '/client?open=a3'); await p.waitForSelector('.rev .cmp'); await p.waitForTimeout(1300);
  const choose = async L => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('.cmp .cl')]); assert.ok(c.isMultiple()); assert.equal(await p.locator('input.pickf').count(), 1, 'the picker stays on the page'); await c.setFiles(L) };
  await choose(F); await p.waitForSelector('.att button:nth-child(8)'); await p.fill('.cmp textarea', 'All of these'); await p.click('.cmp .sn'); for (let i = 0; i < 80 && said().length < 3; i++) await p.waitForTimeout(100); assert.equal(said().at(-1).files.length, 8); assert.equal(new Set(said().at(-1).files).size, 8); assert.equal(await p.evaluate(() => window.tries), 9); assert.ok(await p.evaluate(() => window.most) <= 3);
  const small = F[0].buffer.length; await p.evaluate(z => { window.sent = []; window.no = true; window.bad = (k, f) => { if (window.no && f.size === z) return true; window.sent.push(f.size) } }, small); await choose(F.slice(0, 2)); await p.fill('.cmp textarea', 'Second try'); await p.click('.cmp .sn'); await p.waitForSelector('.tst', { timeout: 20000 }); assert.equal(said().length, 3); assert.equal(await p.inputValue('.cmp textarea'), 'Second try'); await p.waitForSelector('.att button:nth-child(2)'); await fits(p, size[0]);
  await p.evaluate(() => { window.no = false }); await p.click('.cmp .sn'); for (let i = 0; i < 150 && said().length < 4; i++) await p.waitForTimeout(100); assert.equal(said().at(-1).files.length, 2); assert.equal(await p.evaluate(() => window.sent.length), 2, 'the good one isn’t sent twice'); assert.deepEqual(p.errs, []); await p.context().close();
} });
test('Nate shares a whole folder as one version, in slide order', async () => { for (const size of [SIZES[1], SIZES[3]]) {
  store.reset(); const os = require('os'), path = require('path'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'ver-')), put = (n, k) => { fs.mkdirSync(path.dirname(path.join(d, n)), { recursive: true }); fs.writeFileSync(path.join(d, n), Buffer.concat([fs.readFileSync(__dirname + '/../public/img/next.webp'), Buffer.alloc(k)])) }; [...Array(35)].forEach((_, i) => put(`Slide ${i + 1}.webp`, i + 1)); put('Working/Main.psd', 50); put('.DS_Store', 51);
  const p = await page({ size }); await p.route('**/client/blob.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'let n = 0; export const upload = async () => ({ pathname: "portal/c/one/f/s" + ++n + ".webp" })' })); await signIn(p, '', 'studio-pass'); await p.goto(P + '/client/one?open=a2'); await p.waitForSelector('[data-n=share]'); await p.waitForTimeout(1300); await p.click('[data-n=share]'); await p.waitForSelector('.shr .fdr'); await p.waitForTimeout(800); await a11y(p, 'share ' + size[0]); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + 'f1.png' });
  await fits(p, 'share ' + size[0]); if (size[3]) { await p.context().close(); continue } // a pretend phone can't pick a folder, so that part runs on a laptop
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('.shr .fdr')]); await c.setFiles(d); await p.waitForSelector('.got button:nth-child(35)'); await p.waitForTimeout(900); assert.equal(await p.locator('.got button').count(), 35); await fits(p, 'share ' + size[0]); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + 'f2.png' });
  await p.click('.shr .row .btn:not(.g)'); const card = () => store.read('portal/c/one/board.json').cards[1]; for (let i = 0; i < 100 && !card().ver; i++) await p.waitForTimeout(100); assert.equal(card().ver, 1); assert.equal(card().status, 'review'); assert.deepEqual(card().files.map(f => f.name), [...Array(35)].map((_, i) => `Slide ${i + 1}.webp`)); assert.ok(card().files.every(f => f.v === 1 && f.work)); assert.deepEqual(p.errs, []); fs.rmSync(d, { recursive: true }); await p.context().close();
} });

test('options: Nate marks what he already sent, the client picks one, and the project stays open', async () => { for (const size of SIZES) {
  store.reset(); const j = store.read('portal/c/one/board.json'), k = j.cards[2], f0 = k.files.find(f => f.work) || k.files[0]; Object.assign(k, { status: 'review', ver: 1, files: [{ ...f0, work: true, v: 1, name: 'Option A.webp' }, { ...f0, p: 'portal/c/one/f/artb.webp', name: 'Option B.webp', work: true, v: 1 }] }); store.json('portal/c/one/board.json', j); store.files.set('portal/c/one/f/artb.webp', store.files.get('portal/c/one/f/art.webp')); const card = () => store.read('portal/c/one/board.json').cards[2], S = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + size[0] + n + '.png' }) };
  const n = await page({ size }); await signIn(n, '', 'studio-pass'); await n.goto(P + '/client/one?open=a3'); await n.waitForSelector('[data-n=opt]'); await n.waitForTimeout(1300); await n.click('[data-n=opt]'); await n.waitForSelector('[data-n=opt]:has-text("Not options")'); assert.equal(card().opt, 1); await n.waitForTimeout(700); await S(n, 'o1'); await a11y(n, 'marked ' + size[0]); await fits(n, 'marked ' + size[0]);
  await n.click('[data-n=share]'); await n.waitForSelector('.shr .opt'); await n.waitForTimeout(700); await n.click('.shr .opt'); assert.equal(await n.getAttribute('.shr .opt', 'aria-checked'), 'true'); await n.waitForTimeout(400); await S(n, 'o2'); await a11y(n, 'share options ' + size[0]); await fits(n, 'share options ' + size[0]); assert.deepEqual(n.errs, []); await n.context().close();
  const p = await page({ size }); await signIn(p, 'alex@example.com', 'alex-password'); await p.goto(P + '/client?open=a3'); await p.waitForSelector('.apv:has-text("Pick this one")'); await p.waitForTimeout(1300); await p.click('.ths [data-fi="1"]'); await p.waitForTimeout(900); await S(p, 'o3'); await a11y(p, 'pick ' + size[0]); await fits(p, 'pick ' + size[0]); await p.click('.apv'); await p.waitForSelector('.cfm:has-text("Go with this one")'); await p.waitForTimeout(700); await S(p, 'o4'); await p.click('.cfm .btn:not(.g)'); await p.waitForSelector('.done h1'); await p.waitForTimeout(1500); await S(p, 'o5'); assert.equal(card().status, 'doing'); assert.equal(card().pick.p, 'portal/c/one/f/artb.webp'); assert.equal(await p.locator('.done .dlb:visible').count(), 0);
  await p.click('.done .hm:visible'); await p.waitForTimeout(1200); await p.goto(P + '/client?open=a3'); await p.waitForSelector('.rev .hint:has-text("You picked Option B")'); assert.equal(await p.locator('.ths .on').getAttribute('data-fi'), '1'); assert.equal(await p.locator('.apv').count(), 0); await p.waitForTimeout(1200); await S(p, 'o6'); assert.deepEqual(p.errs, []); await p.context().close();
} });
test('the newest comment and the reply box are right there, with details one tap away', async () => { for (const size of SIZES) for (const who of ['nate', 'alex']) {
  store.reset(); const j = store.read('portal/c/one/board.json'), k = j.cards[2]; k.body = 'A long brief. '.repeat(80); k.items = [...Array(8)].map((_, i) => ({ id: 'i' + i, text: 'Piece ' + i, done: false })); k.comments = [...Array(20)].map((_, i) => ({ id: 'q' + i, by: 'Alex Example', e: 'alex@example.com', text: 'Message ' + (i + 1), files: [], at: Date.now() - (20 - i) * 6e4 })); store.json('portal/c/one/board.json', j);
  const p = await page({ size }), b = who === 'nate', seen = s => p.locator(s).evaluate(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 1 }); await signIn(p, b ? '' : 'alex@example.com', b ? 'studio-pass' : 'alex-password'); await p.goto(P + (b ? '/client/one' : '/client') + '?open=a3'); await p.waitForSelector('.rev .msg:not([hidden])'); await p.waitForTimeout(1300);
  if (size[0] === 'small phone') assert.ok(await p.locator('.msg:last-child').evaluate(e => e.getBoundingClientRect().bottom < innerHeight * 1.4), 'a short swipe away'); else assert.ok(await seen('.msg:last-child'), `newest shows at once on ${size[0]}`); await a11y(p, `comments ${size[0]} ${who}`); await fits(p, `comments ${size[0]} ${who}`); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}${size[0]}-${who}.png` });
  if (await p.locator('.ear').isVisible()) { await p.click('.ear'); assert.equal(await p.locator('.msg:visible').count(), 20) }
  await p.locator('.cmp textarea').fill('Newest one'); await p.click('.cmp .sn'); await p.waitForTimeout(900); assert.match(await p.locator('.msg').last().innerText(), /Newest one/); assert.ok(await seen('.msg:last-child')); assert.equal(await p.locator('.tct').innerText(), '21');
  await p.click('[data-tab=dt]'); assert.equal(await p.locator('.pcm').isVisible(), false); assert.match(await p.locator('.pdt').innerText(), /A long brief/); await p.waitForTimeout(500); await a11y(p, `details ${size[0]} ${who}`); await fits(p, `details ${size[0]} ${who}`); if (b) { await p.click('.pdt h3 .edt:not([data-th])'); await p.waitForSelector('.pdt textarea, .modal textarea, dialog textarea, .mdl textarea, .scr textarea', { timeout: 4000 }).catch(async () => { throw new Error('edit did not open') }); await p.keyboard.press('Escape'); await p.waitForTimeout(700) } await p.focus('[data-tab=dt]'); await p.keyboard.press('ArrowLeft'); assert.ok(await p.locator('.pcm').isVisible());
  if (b) { await p.goto(P + '/client/one?open=a2'); await p.waitForSelector('.rev .pdt', { state: 'attached' }); await p.waitForTimeout(900); assert.equal(await p.locator('.pdt').isVisible(), true, 'no comments yet opens on details') } assert.deepEqual(p.errs, []); await p.context().close();
} });

test('phone alerts turn on and off, for Nate at /client and for a client at their own address', async () => { for (const [who, pw] of [['', 'studio-pass'], ['alex@example.com', 'alex-password']]) {
  store.reset(); const p = await page({ size: SIZES[0] }); await p.context().grantPermissions(['notifications'], { origin: P });
  // the browser's own push service isn't reachable in a test, so only that last step is pretend
  await p.addInitScript(() => { let sub = null; const k = { p256dh: 'BKxTestKey', auth: 'testauth' }; Notification.requestPermission = async () => 'granted'; PushManager.prototype.getSubscription = async () => sub; PushManager.prototype.subscribe = async () => sub = { endpoint: 'https://push.example.com/one', toJSON: () => ({ endpoint: 'https://push.example.com/one', keys: k }), unsubscribe: async () => { sub = null; return true } } });
  await signIn(p, who, pw); await p.click('[data-me]'); await p.click('.menu button:has-text("Settings")'); await p.click('button.psh'); await p.waitForSelector('button.psh[aria-checked=true]:enabled', { timeout: 6000 }); if (!who) assert.ok(await p.locator('.tps').isVisible());
  await p.click('button.psh'); await p.waitForSelector('button.psh[aria-checked=false]:enabled', { timeout: 6000 }); assert.deepEqual(p.errs, []) } });

test('buttons click softly, and the sound button turns it off for good', { skip: !SITE }, async () => { for (const size of [SIZES[3], SIZES[0]]) {
  const p = await page({ size }); await p.addInitScript(() => { window.N = 0; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer.length < 2000) N++; return o.apply(this, a) } });
  const press = s => size[3] ? p.tap(s) : p.click(s), n = () => p.evaluate(() => N), each = size[3] ? 1 : 2; await p.goto(SITE + '/'); await p.waitForTimeout(1500);
  await press('#theme'); await p.waitForTimeout(150); assert.equal(await n(), each, 'plays on ' + size[0]); await press('#sound'); await p.waitForTimeout(150); const was = await n();
  assert.equal(await p.getAttribute('#sound', 'aria-pressed'), 'false'); await press('#theme'); await p.waitForTimeout(150); assert.equal(await n(), was, 'quiet once off');
  await p.reload(); await p.waitForTimeout(1500); assert.equal(await p.getAttribute('#sound', 'aria-pressed'), 'false'); await press('#theme'); await p.waitForTimeout(150); assert.equal(await n(), 0); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + 'home-' + size[0] + '.png' }); assert.deepEqual(p.errs, []); await p.context().close() } });

test('portal trackpad follows the portal Sound switch on mouse and touch', async () => {
  for (const size of [SIZES[3], SIZES[0]]) {
    const p = await page({ size });
    try {
      await p.addInitScript(() => {
        localStorage.setItem('ng-sound', 'off'); // portfolio preference is independent
        window.clickCount = 0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.buffer?.sampleRate === 32000) window.clickCount++;
          return start.apply(this, args);
        };
      });
      const press = () => size[3] ? p.tap('.fgt') : p.click('.fgt');
      await p.goto(P + '/client?signin=1');
      await press();
      assert.equal(await p.evaluate(() => window.clickCount), size[3] ? 1 : 2);
      await p.reload();
      await p.waitForSelector('.fgt');
      await p.evaluate(async () => (await import('/client/feel.js')).setSound(false));
      await press();
      assert.equal(await p.evaluate(() => window.clickCount), 0);
      await p.reload();
      await press();
      assert.equal(await p.evaluate(() => window.clickCount), 0);
      assert.deepEqual(p.errs, []);
    } finally { await p.context().close() }
  }
});
