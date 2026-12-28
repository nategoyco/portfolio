// Onboarding a new client in three buttons: the proposal, the contract and first invoice, then the portal invite.
// Everything about it lives in deals.json next to the portal's data. Nate uses /onboard. The client gets one private page, /p/<code>.
// STRIPE_SECRET_KEY turns on paying on that page. Without it, Nate adds a payment link or marks it paid himself.
// On a preview link it works on the portal's copy: no emails go out, and only Stripe test keys are used.
const crypto = require('crypto');
const guard = require('./_guard');
const { A: P, TRY, DOC, NATE_EMAIL, who, read, change, board, clientsOf, home, push, feedPath, clean, email, id, htmlEsc, Oops } = require('./portal').inside;
const DEALS = DOC + 'deals.json', NONE = { deals: [], set: {} }, DAY = 864e5, ADMIN = { r: 'a', e: 'nate' };

const MAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/, DATE = /^\d{4}-\d\d-\d\d$/;
const cents = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= 1e8 ? n : 0 };
const usd = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const long = d => DATE.test(d || '') ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const newCode = () => { let c = ''; while (c.length < 20) c += id(20); return c.slice(0, 20) };

// the packages and contract Nate starts from. Changing them in /onboard only affects new ones
const PACKS = [
  { id: 'main', name: 'Main graphic', cents: 35000, every: '', line: 'One design in one size, to get you started.', has: ['One main graphic', 'Work with me directly', 'Source files included'], on: true },
  { id: 'series', name: 'Full series', cents: 150000, every: '', line: 'Everything the series needs.', has: ['Main graphic and backgrounds', 'Social posts and stories', 'Lobby and screen sizes', 'Source files included'], on: true },
  { id: 'monthly', name: 'Monthly', cents: 250000, every: 'month', line: 'For steady work, week to week.', has: ['Unlimited requests and revisions', '2 active at a time', 'Back in 5 business days', '3 month start, then month to month'], on: true },
  { id: 'plus', name: 'Monthly plus', cents: 400000, every: 'month', line: 'For more campuses, or more going on.', has: ['Unlimited requests and revisions', '3 active at a time', 'Back in 5 business days', '3 month start, then month to month'], on: false }
];
const WORDS = [
  { h: 'The work', t: '{project}: {includes}.' },
  { h: 'The price', t: '{total}. {payments}' },
  { h: 'The timing', t: '{timing}' },
  { h: 'Changes', t: '{changes}' },
  { h: 'Your files', t: 'Your logos and photos stay yours. Final files and source files are yours once it’s paid in full.' }
];
const packs = L => (Array.isArray(L) ? L : []).slice(0, 8).map(p => ({ id: clean(p.id, 12) || id(6), name: clean(p.name, 60) || 'Package', cents: cents(p.cents), every: p.every === 'month' ? 'month' : '', line: clean(p.line, 160), has: (Array.isArray(p.has) ? p.has : []).map(x => clean(x, 120)).filter(Boolean).slice(0, 12), on: !!p.on }));
const words = L => (Array.isArray(L) ? L : []).slice(0, 20).map(w => ({ h: clean(w.h, 80), t: clean(w.t, 3000) })).filter(w => w.h || w.t);
const setOf = d => ({ packs: d.set?.packs?.length ? d.set.packs : PACKS, words: d.set?.words?.length ? d.set.words : WORDS });

// what a client's page may show. Nothing here is about anyone else, and it leaves out how the signature was recorded
const pub = (d, mine) => ({ code: d.code, status: d.status, org: d.org, contact: d.contact, project: d.project, line: d.line, due: d.due, until: d.until, over: over(d), rounds: d.rounds, firstLook: d.firstLook, work: d.work, packs: d.packs.filter(p => p.on), best: d.best, pick: d.pick || null,
  papers: d.papers && (mine || d.papers.sent) ? { no: d.papers.no, total: d.papers.total, words: d.papers.words, signer: d.papers.signer, sent: d.papers.sent, parts: d.papers.parts.map(p => ({ id: p.id, label: p.label, cents: p.cents, due: p.due, every: p.every || '', paid: p.paid || null, wait: !!p.wait, billed: !!p.billed })) } : null, signed: d.signed ? { name: d.signed.name, at: d.signed.at } : null, invited: !!d.invited, canPay: canPay(d), sandbox: TRY });
const over = d => DATE.test(d.until || '') && d.until < today();
const stripeKey = () => { const k = (process.env.STRIPE_SECRET_KEY || '').trim(); return TRY && !/^(sk|rk)_test_/.test(k) ? '' : k };
const canPay = d => stripeKey() ? 'stripe' : TRY ? 'pretend' : d.papers?.link ? 'link' : '';
const ready = d => !!(d.signed && d.papers?.parts[0]?.paid);

const mut = (fn) => change(DEALS, NONE, d => { d.deals ||= []; d.set ||= {}; return fn(d) });
async function edit(did, fn) { let out; await mut(d => { const x = d.deals.find(x => x.id === did); if (!x) throw new Oops(404, 'That client isn’t here anymore.'); const r = fn(x, d); if (r === false) { out = x; return false } x.updated = Date.now(); out = x }); return out }
const log = (d, what, by = '') => { d.log = [...(d.log || []), { t: Date.now(), what, by }].slice(-60) };
const byCode = async c => { const { data } = await read(DEALS, structuredClone(NONE)); return /^[A-Za-z0-9]{20}$/.test(c || '') ? data.deals.find(d => d.code === c) : null };
const boss = s => { if (!s) throw new Oops(401, 'Please sign in again.'); if (s.r !== 'a') throw new Oops(403, 'Only Nate can do that.') };

// ---- emails, in the look of the site
async function send(to, subject, { head, text, button, link, small, plain }, req) {
  if (TRY) return { ok: true, preview: true }; if (!process.env.RESEND_API_KEY) return { ok: false };
  const p = t => t.split('\n\n').map(x => `<p style="margin:0 0 18px;font-size:17px;line-height:1.55">${htmlEsc(x).replace(/\n/g, '<br>')}</p>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#fff"><div style="font-family:Inter,Helvetica Neue,Helvetica,Arial,sans-serif;color:#0d0d0c;max-width:560px;margin:0 auto;padding:32px 24px"><p style="margin:0 0 36px;font-size:16px"><img src="${home(req)}/img/icon.png" width="34" height="34" alt="" style="border-radius:50%;vertical-align:middle;margin-right:10px">Nate Goyco</p><h1 style="margin:0 0 18px;font-size:38px;line-height:1.08;letter-spacing:-.04em;font-weight:500">${htmlEsc(head)}</h1>${p(text)}${button ? `<p style="margin:10px 0 30px"><a href="${htmlEsc(link)}" style="display:inline-block;background:#0d0d0c;color:#fff;text-decoration:none;padding:16px 28px;border-radius:99px;font-size:17px;font-weight:500">${htmlEsc(button)}</a></p>` : ''}${small ? `<p style="margin:0;color:#6b6b66;font-size:15px;line-height:1.5">${htmlEsc(small).replace(/\n/g, '<br>')}</p>` : ''}</div></body></html>`;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.PORTAL_FROM || 'Nate Goyco <portal@nategoyco.com>', to: [to], ...(NATE_EMAIL() && to !== NATE_EMAIL() ? { reply_to: NATE_EMAIL() } : {}), subject, html, text: plain || `${head}\n\n${text}${link ? '\n\n' + link : ''}${small ? '\n\n' + small : ''}` }) }).catch(() => null);
  if (!r?.ok) console.error('onboard email', r?.status, r ? await r.text().catch(() => '') : 'no answer'); return { ok: !!r?.ok };
}
const must = r => { if (!r.ok) throw new Oops(502, 'It’s saved, but the email didn’t send. Copy the link and send it yourself, or try again.'); return r };
const pageUrl = (d, req) => `${home(req)}/p/${d.code}`;
// Nate hears by email and on his phone the moment something happens
async function tell(d, head, text, req) {
  if (TRY) return; const url = '/onboard#/' + d.id;
  await Promise.all([NATE_EMAIL() && send(NATE_EMAIL(), head, { head, text, button: 'Open it', link: home(req) + url }, req), read(feedPath('nate'), {}).then(({ data }) => push(data, 'nate', { id: id(8), head, text, url, type: 'onboard' }, req))]).catch(e => console.error('onboard tell', e.message));
}

// ---- the contract and invoice, filled in from the proposal
const spread = (total, how, due) => how === 'full' ? [{ id: 'a', label: 'Full amount', cents: total, due: 'signed' }] : [{ id: 'a', label: 'First half', cents: Math.ceil(total / 2), due: 'signed' }, { id: 'b', label: 'Second half', cents: total - Math.ceil(total / 2), due: DATE.test(due || '') ? due : 'files' }];
const when = p => p.due === 'signed' ? 'to start' : p.due === 'files' ? 'when the files are ready' : 'by ' + long(p.due);
function fill(tpl, d, p) {
  const k = d.pick || {}, m = k.every === 'month', c = p.parts;
  const v = { client: d.org || d.contact, contact: d.contact, project: d.project || 'The project', includes: (k.has || []).join(', ').replace(/^./, x => x.toLowerCase()) || k.name || '', package: k.name || '', total: usd(p.total) + (m ? ' a month' : ''),
    payments: m ? 'The first month is due to start, then the same day each month.' : c.length === 1 ? `Due ${when(c[0])}.` : c.map(x => `${usd(x.cents)} ${when(x)}`).join(' and ') + '.',
    timing: m ? 'Requests come back in about 5 business days. It starts with 3 months, then goes month to month.' : `First look within ${d.firstLook || '5 business days'} of starting.${d.due ? ` Final files by ${long(d.due)}.` : ''}`,
    changes: m ? 'Unlimited requests and revisions, one after another, up to the number that can be active at once.' : `Up to ${d.rounds} round${d.rounds === 1 ? '' : 's'} of changes. Anything past that is quoted first.` };
  return tpl.map(w => ({ h: w.h, t: w.t.replace(/\{(\w+)\}/g, (a, n) => n in v ? v[n] : a) }));
}
const papersFor = (d, all, set) => { const m = d.pick?.every === 'month', total = d.pick?.cents || 0, parts = m ? [{ id: 'a', label: 'First month', cents: total, due: 'signed', every: 'month' }] : spread(total, 'half', d.due), p = { total, how: m ? 'month' : 'half', parts, signer: d.contact, link: '' }; p.no = 1000 + Math.max(0, ...all.map(x => (x.papers?.no || 1000) - 1000)) + 1; p.words = fill(set.words, d, p); return p };

// ---- Stripe, over its plain web address so there is nothing extra to install
async function stripe(path, body, key) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + stripeKey(), ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(key ? { 'Idempotency-Key': key } : {}) }, ...(body ? { body: new URLSearchParams(body) } : {}) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { console.error('stripe', r.status, j.error?.type, j.error?.code); throw new Oops(502, 'The payment page didn’t open. Try again in a minute.') } return j;
}
async function paidNow(did, part, how, req) {
  let fresh = false; const d = await edit(did, x => { fresh = false; const p = x.papers?.parts.find(p => p.id === part); if (!p || p.paid) return false; p.paid = { at: Date.now(), how }; delete p.wait; fresh = true; log(x, `${usd(p.cents)} paid`, how === 'by hand' ? 'You' : '') });
  if (!fresh) return d; const p = d.papers.parts.find(p => p.id === part), left = d.papers.parts.filter(p => !p.paid);
  if (how !== 'by hand') await tell(d, `${d.contact || d.org} paid ${usd(p.cents)}`, part === 'a' ? 'Button 3 is ready. Invite them to the portal.' : `${p.label} for ${d.project}.`, req);
  if (d.email) await send(d.email, `Payment received, ${usd(p.cents)}`, { head: 'Thank you!', text: `Hey ${first(d.contact) || 'there'}, your ${usd(p.cents)} for ${d.project || 'the project'} came through.${left.length ? ` The other ${usd(left.reduce((a, x) => a + x.cents, 0))} is due ${when(left[0]).replace(/^to start$/, 'now')}.` : ''}`, button: 'See your agreement and receipt', link: pageUrl(d, req), small: `Invoice ${d.papers.no}` }, req);
  return d;
}
// ask Stripe about any payment page that was opened and hasn't been answered yet
async function settle(d, req) {
  if (!stripeKey() || !d?.papers) return d;
  for (const p of d.papers.parts) if (p.ses && !p.paid) try {
    const s = await stripe('checkout/sessions/' + encodeURIComponent(p.ses)); if (s.client_reference_id !== d.id || s.metadata?.part !== p.id) continue;
    if (s.payment_status === 'paid') d = await paidNow(d.id, p.id, 'Stripe', req);
    else if (s.status === 'complete' && !p.wait) d = await edit(d.id, x => { x.papers.parts.find(q => q.id === p.id).wait = true; log(x, `${usd(p.cents)} on its way by bank transfer`) }); // bank transfers take a few days
    else if (s.status === 'expired' || (p.wait && s.status !== 'complete')) d = await edit(d.id, x => { const q = x.papers.parts.find(q => q.id === p.id); delete q.ses; delete q.wait });
  } catch (e) { console.error('settle', e.message) }
  return d;
}

const billMail = (d, b, req) => send(d.email, `Invoice ${d.papers.no}, ${b.label.toLowerCase()} for ${d.project}`, { head: `${usd(b.cents)} to wrap up`, text: `Hey ${first(d.contact) || 'there'}, here’s the last payment for ${d.project}. Thank you for trusting me with it!`, button: `Pay ${usd(b.cents)}`, link: pageUrl(d, req), small: `Invoice ${d.papers.no}. Questions? Just reply to this email.` }, req);
const A = {
  // ---- Nate
  async list(b, s, req) {
    boss(s); let { data } = await read(DEALS, structuredClone(NONE)); const open = data.deals.filter(d => d.papers?.parts.some(p => p.ses && !p.paid)).slice(0, 10);
    if (open.length && stripeKey()) { await Promise.all(open.map(d => settle(d, req))); data = (await read(DEALS, structuredClone(NONE))).data }
    return { deals: data.deals.map(d => ({ ...d, over: over(d), ready: ready(d) })).sort((a, b) => b.updated - a.updated), set: setOf(data), stripe: !!stripeKey(), mail: !!process.env.RESEND_API_KEY, sandbox: TRY, base: home(req) };
  },
  async save({ deal: x = {} }, s) {
    boss(s); let out; await mut(d => {
      let k = x.id ? d.deals.find(k => k.id === x.id) : null; if (x.id && !k) throw new Oops(404, 'That client isn’t here anymore.');
      if (!k) { if (d.deals.length >= 2000) throw new Oops(400, 'That’s a lot of clients. Remove some old ones first.'); k = { id: id(8), code: newCode(), created: Date.now(), status: 'new', org: '', contact: '', email: '', project: '', needs: [], due: '', until: '', line: '', firstLook: '5 business days', rounds: 3, work: ['next', 'grad', 'hs'], packs: structuredClone(setOf(d).packs), best: 'series', log: [] }; d.deals.unshift(k) }
      const set = (f, v) => { if (f in x) k[f] = v(x[f]) }; ['org', 'contact'].forEach(f => set(f, v => clean(v, 80))); set('email', v => email(v)); set('note', v => clean(v, 3000));
      if (['new', 'sent'].includes(k.status)) { set('project', v => clean(v, 80)); set('line', v => clean(v, 600)); set('firstLook', v => clean(v, 40)); set('due', v => DATE.test(v) ? v : ''); set('until', v => DATE.test(v) ? v : ''); set('rounds', v => Math.min(20, Math.max(1, Math.round(+v) || 3))); set('needs', v => (Array.isArray(v) ? v : []).map(t => clean(t, 40)).filter(Boolean).slice(0, 12)); set('work', v => (Array.isArray(v) ? v : []).filter(t => /^[a-z0-9_]{1,40}$/.test(t)).slice(0, 3)); set('packs', packs); set('best', v => clean(v, 12)) }
      k.updated = Date.now(); out = k;
    }); return { deal: out };
  },
  async remove({ id: did }, s) { boss(s); await mut(d => { const k = d.deals.find(k => k.id === did); if (!k) return false; if (k.signed) throw new Oops(400, 'They already signed, so this one stays for your records.'); d.deals = d.deals.filter(x => x !== k) }); return { ok: true } },
  async saveSet({ set = {} }, s) { boss(s); let out; await mut(d => { if (set.packs) d.set.packs = packs(set.packs); if (set.words) d.set.words = words(set.words); if (set.reset) d.set = {}; out = setOf(d) }); return { set: out } },
  async sendProposal({ id: did }, s, req) {
    boss(s); let d = await edit(did, x => { if (!['new', 'sent'].includes(x.status)) throw new Oops(400, 'They already said yes to this one.'); if (!MAIL.test(x.email)) throw new Oops(400, 'Check their email address.'); if (!x.project) throw new Oops(400, 'Give the project a name.'); const on = x.packs.filter(p => p.on); if (!on.length) throw new Oops(400, 'Pick at least one package to offer.'); if (on.some(p => !p.cents)) throw new Oops(400, 'Every package needs a price.'); if (over(x)) throw new Oops(400, 'The “price good until” date already passed.'); log(x, x.status === 'sent' ? 'Proposal sent again' : 'Proposal sent', 'You'); x.status = 'sent'; x.sent = Date.now() });
    const r = must(await send(d.email, `Your proposal for ${d.project}`, { head: `Your ${d.project} proposal`, text: `Hey ${first(d.contact) || 'there'},\n\n${d.line || 'Here’s what I’d love to do for you.'}`, button: 'See your proposal', link: pageUrl(d, req), small: `${d.until ? `Prices are good until ${long(d.until)}. ` : ''}Questions? Just reply to this email.` }, req)); return { deal: d, link: pageUrl(d, req), ...r };
  },
  // they said yes on the phone, or in an email
  async saidYes({ id: did, pack }, s) { boss(s); return { deal: await edit(did, x => { if (!['new', 'sent'].includes(x.status)) return false; const p = x.packs.find(p => p.id === pack); if (!p?.cents) throw new Oops(400, 'Pick the package they want.'); x.pick = structuredClone(p); x.status = 'yes'; x.yes = Date.now(); log(x, `Said yes to ${p.name}`, 'You') }) } },
  async papers({ id: did, papers: q, fresh }, s) {
    boss(s); return { deal: await edit(did, (x, all) => {
      if (!x.pick) throw new Oops(400, 'They haven’t picked a package yet.'); if (x.signed) throw new Oops(400, 'They already signed. That agreement can’t change.');
      if (!x.papers || fresh) { const no = x.papers?.no, sent = x.papers?.sent; x.papers = papersFor(x, all.deals, setOf(all)); if (no) x.papers.no = no; if (sent) x.papers.sent = sent } if (!q) return;
      const p = x.papers, m = x.pick.every === 'month', t0 = JSON.stringify([p.total, p.parts.map(a => [a.cents, a.due])]); if ('total' in q) { const t = cents(q.total); if (t < 100) throw new Oops(400, 'Add the amount.'); p.total = t }
      if (m) p.parts = [{ id: 'a', label: 'First month', cents: p.total, due: 'signed', every: 'month' }];
      else { p.how = ['half', 'full', 'own'].includes(q.how) ? q.how : p.how; if (p.how !== 'own') p.parts = spread(p.total, p.how, q.due2 ?? (p.parts[1]?.due || x.due)); else { const a = Math.min(p.total, Math.max(0, cents(q.first ?? p.parts[0].cents))); if (a < 50 || (p.total - a && p.total - a < 50)) throw new Oops(400, 'Each payment has to be at least 50 cents.'); p.parts = [{ id: 'a', label: 'First payment', cents: a, due: 'signed' }, ...(p.total - a ? [{ id: 'b', label: 'Second payment', cents: p.total - a, due: DATE.test(q.due2 || '') ? q.due2 : 'files' }] : [])] } }
      if ('signer' in q) p.signer = clean(q.signer, 80); if ('link' in q) { const l = clean(q.link, 500); if (l && !/^https:\/\/[^\s"<>]+$/.test(l)) throw new Oops(400, 'The payment link should start with https://'); p.link = l }
      // a new amount rewrites the wording, unless Nate has typed his own
      if (q.words) { p.words = words(q.words); p.own = true } else if (!p.own && t0 !== JSON.stringify([p.total, p.parts.map(a => [a.cents, a.due])])) p.words = fill(setOf(all).words, x, p);
    }) };
  },
  async sendPapers({ id: did }, s, req) {
    boss(s); const d = await edit(did, x => { if (!x.papers) throw new Oops(400, 'Set the amount first.'); if (x.signed) throw new Oops(400, 'They already signed.'); if (!MAIL.test(x.email)) throw new Oops(400, 'Check their email address.'); if (!x.papers.words.length) throw new Oops(400, 'The agreement is empty.'); const lost = x.papers.words.map(w => w.t.match(/\{\w+\}/)?.[0]).find(Boolean); if (lost) throw new Oops(400, `The agreement still says ${lost}. Fix that first.`); log(x, x.papers.sent ? 'Contract and invoice sent again' : 'Contract and invoice sent', 'You'); x.papers.sent = Date.now(); delete x.papers.nudged; x.status = 'papers' });
    const r = must(await send(d.email, `Let’s make it official, ${d.project}`, { head: 'Let’s make it official', text: `Hey ${first(d.contact) || 'there'}, so excited to start on ${d.project}!\n\nTwo quick things on one page: sign the agreement, then pay the ${usd(d.papers.parts[0].cents)} to start.`, button: 'Sign and pay', link: pageUrl(d, req), small: `Invoice ${d.papers.no}. Questions? Just reply to this email.` }, req)); return { deal: d, link: pageUrl(d, req), ...r };
  },
  async markPaid({ id: did, part }, s, req) { boss(s); return { deal: await paidNow(did, part === 'b' ? 'b' : 'a', 'by hand', req) } },
  // the second invoice, whenever Nate is ready to send it
  async bill({ id: did }, s, req) {
    boss(s); const d = await edit(did, x => { const b = x.papers?.parts.find(p => p.id === 'b'); if (!x.signed || !b || b.paid) throw new Oops(400, 'There’s nothing left to send.'); b.billed = Date.now(); log(x, `${b.label} invoice sent, ${usd(b.cents)}`, 'You') }), b = d.papers.parts.find(p => p.id === 'b');
    return { deal: d, link: pageUrl(d, req), ...must(await billMail(d, b, req)) };
  },
  // button 3: makes the client in the portal, puts their project in it, and emails the invite. Safe to press again if something fails halfway
  async invite({ id: did, contact, org, email: e, more = [], color }, s, req) {
    boss(s); let d = await edit(did, x => { if (!ready(x)) throw new Oops(400, 'This opens once they’ve signed and paid.'); if (contact) x.contact = clean(contact, 80); if (org) x.org = clean(org, 80); if (e) x.email = email(e); if (!MAIL.test(x.email)) throw new Oops(400, 'Check their email address.') });
    const folks = [{ name: d.contact, email: d.email }, ...(Array.isArray(more) ? more : []).slice(0, 10).map(m => ({ name: '', email: email(m) })).filter(m => MAIL.test(m.email) && m.email !== d.email)];
    const all = (await clientsOf()).clients, owner = all.find(c => (c.users || []).some(u => u.email === d.email)); let c = all.find(c => c.id === d.cid) || owner;
    if (!c) c = (await P.saveClient({ client: { name: d.org || d.contact, color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#0d0d0c', named: true, people: [folks[0]] } }, ADMIN)).client;
    if (d.cid !== c.id) d = await edit(did, x => { x.cid = c.id }); const skipped = [];
    for (const f of folks) if (!(await clientsOf()).clients.find(k => k.id === c.id).users.some(u => u.email === f.email)) await P.addPerson({ client: c.id, ...f }, ADMIN).catch(er => { if (f.email === d.email) throw er; skipped.push(`${f.email}: ${er.message}`) });
    if (!d.card) { const { card } = await P.create({ client: c.id, title: d.project, due: d.due || null, items: (d.pick.has || []).filter(() => d.pick.every !== 'month').map(text => ({ text })), body: `${d.pick.name}. ${d.line || ''}\n\nTo get started, add your logo and any photos here.\n\nYour signed agreement and receipt: ${pageUrl(d, req)}` }, ADMIN, req); d = await edit(did, x => { x.card = card.id }) }
    const links = [], fails = []; for (const f of folks) { const u = (await clientsOf()).clients.find(k => k.id === c.id).users.find(u => u.email === f.email); if (!u || u.hash) continue; const { link } = await P.inviteLink({ client: c.id, email: f.email }, ADMIN, req); links.push({ email: f.email, link });
      await P.sendInvite({ client: c.id, email: f.email, link, text: `Hey${f.name ? ' ' + first(f.name) : ''}! ${d.project} is all set up. Come see where it stands, send me your logo and photos, and leave notes right on the designs.\n\n${link}\n\nPick a password and you’re done. It takes a minute.` }, ADMIN, req).catch(er => fails.push(`${f.email}: ${er.message}`)) }
    d = await edit(did, x => { x.invited = x.invited || Date.now(); x.status = 'in'; log(x, 'Invited to the portal', 'You') }); return { deal: d, links, fails, skipped, had: !!owner, slug: c.slug, preview: TRY };
  },

  // ---- the client, on their private page
  async open({ code }, s, req) {
    let d = await byCode(code); const mine = s?.r === 'a'; if (!d || (d.status === 'new' && !mine)) throw new Oops(404, 'This page isn’t here. Check the link, or reply to my email.');
    if (!mine && !d.seen) d = await edit(d.id, x => { if (x.seen) return false; x.seen = Date.now(); log(x, `${first(x.contact) || 'They'} opened it`) }); if (d.papers?.parts.some(p => p.ses && !p.paid)) d = await settle(d, req); return { deal: pub(d, mine), mine };
  },
  async choose({ code, pack }, s, req) {
    const d0 = await byCode(code); if (!d0) throw new Oops(404, 'This page isn’t here.'); let fresh = false;
    const d = await edit(d0.id, x => { fresh = false; if (x.status !== 'sent') { if (x.pick) return false; throw new Oops(400, 'This proposal hasn’t been sent yet.') } if (over(x)) throw new Oops(400, 'These prices ended. Reply to my email and I’ll send new ones.'); const p = x.packs.find(p => p.id === pack && p.on); if (!p) throw new Oops(400, 'Pick one of the packages.'); x.pick = structuredClone(p); x.status = 'yes'; x.yes = Date.now(); fresh = true; log(x, `${first(x.contact) || 'They'} picked ${p.name}`) });
    if (fresh) await tell(d, `${d.contact || d.org} said yes!`, `${d.pick.name}, ${usd(d.pick.cents)}${d.pick.every ? ' a month' : ''}, for ${d.project}. The contract and invoice are filled in and ready to send.`, req); return { deal: pub(d) };
  },
  async ask({ code, text }, s, req) {
    const d = await byCode(code); text = clean(text, 1500); if (!d || d.status === 'new') throw new Oops(404, 'This page isn’t here.'); if (!text) throw new Oops(400, 'Write your question first.'); const k = 'ask:' + d.id; if (await guard.blocked(k, 8)) throw new Oops(429, 'That’s a lot at once. Try again in an hour, or reply to my email.'); await guard.strike(k, 36e5);
    await edit(d.id, x => log(x, `${first(x.contact) || 'They'} asked: ${text}`)); await tell(d, `${d.contact || d.org} has a question`, `${text}\n\nReply to them at ${d.email}.`, req); return { ok: true };
  },
  async sign({ code, name, agree, seen }, s, req) {
    const d0 = await byCode(code); if (!d0?.papers?.sent) throw new Oops(404, 'There’s nothing to sign yet.'); name = clean(name, 80); if (name.length < 2) throw new Oops(400, 'Type your full name to sign.'); if (agree !== true) throw new Oops(400, 'Check the box to agree first.'); let fresh = false;
    const d = await edit(d0.id, x => { fresh = false; if (x.signed) return false; const said = JSON.stringify(x.papers.words); if (JSON.stringify(seen) !== said) throw new Oops(409, 'The agreement was just updated. Reload the page and read it again.'); fresh = true; const terms = { client: x.org || x.contact, project: x.project, no: x.papers.no, total: x.papers.total, parts: x.papers.parts.map(p => ({ label: p.label, cents: p.cents, due: p.due, every: p.every || '' })), words: x.papers.words };
      x.signed = { name, at: Date.now(), ip: guard.ipOf(req), agent: clean(req.headers['user-agent'], 300), terms, hash: crypto.createHash('sha256').update(JSON.stringify(terms)).digest('hex') }; x.status = 'signed'; log(x, `${first(name)} signed`) });
    if (fresh) { const copy = `Design agreement between Nate Goyco and ${d.org || d.contact}\n\n${d.signed.terms.words.map(w => `${w.h}\n${w.t}`).join('\n\n')}\n\nSigned online by ${name} on ${new Date(d.signed.at).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/New_York' })} Eastern.`;
      await Promise.all([send(d.email, `Your signed agreement, ${d.project}`, { head: 'Signed. Here’s your copy', text: copy, button: 'Open your page', link: pageUrl(d, req) }, req), NATE_EMAIL() && send(NATE_EMAIL(), `${name} signed for ${d.project}`, { head: `${name} signed`, text: copy, button: 'Open it', link: `${home(req)}/onboard#/${d.id}` }, req)]) }
    return { deal: pub(d) };
  },
  async pay({ code, part }, s, req) {
    let d = await byCode(code); if (!d?.signed) throw new Oops(400, 'Sign the agreement first.'); d = await settle(d, req); const p = d.papers.parts.find(p => p.id === part); if (!p) throw new Oops(400, 'That payment isn’t here.'); if (p.paid || p.wait) return { deal: pub(d) };
    if (d.papers.parts.some(q => q !== p && q.id < p.id && !q.paid && !q.wait)) throw new Oops(400, 'Pay the first one first.');
    if (!stripeKey()) { if (TRY) return { deal: pub(await paidNow(d.id, p.id, 'pretend', req)) }; if (p.id === 'a' && d.papers.link) return { url: d.papers.link }; throw new Oops(400, 'I’ll email you a link to pay. Talk soon!') }
    if (p.ses) { const o = await stripe('checkout/sessions/' + encodeURIComponent(p.ses)); if (o.status === 'open' && o.url) return { url: o.url } }
    const back = pageUrl(d, req), price = { 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(p.cents), 'line_items[0][price_data][product_data][name]': `${d.project}, ${d.pick.name}${d.papers.parts.length > 1 ? ', ' + p.label.toLowerCase() : ''}`.slice(0, 200), ...(p.every ? { 'line_items[0][price_data][recurring][interval]': 'month' } : {}) };
    const o = await stripe('checkout/sessions', { mode: p.every ? 'subscription' : 'payment', ...price, customer_email: d.email, client_reference_id: d.id, 'metadata[deal]': d.id, 'metadata[part]': p.id, 'metadata[invoice]': String(d.papers.no), success_url: back + '?paid=1', cancel_url: back }, `np-${d.id}-${p.id}-${p.cents}-${p.ses || 'first'}`);
    await edit(d.id, x => { x.papers.parts.find(q => q.id === p.id).ses = o.id }); return { url: o.url };
  }
};

// once a day: check on bank transfers, send the second invoice on its date, and one reminder when an agreement sits for 3 days
async function daily(req) {
  if (TRY) return { ok: true }; const { data } = await read(DEALS, structuredClone(NONE)); let sent = 0;
  for (let d of data.deals) try {
    if (!d.papers?.sent) continue; d = await settle(d, req); const b = d.papers.parts.find(p => p.id === 'b');
    if (!d.signed && !d.papers.nudged && Date.now() - d.papers.sent > 3 * DAY && Date.now() - d.papers.sent < 30 * DAY) { await edit(d.id, x => { x.papers.nudged = Date.now(); log(x, 'Reminder sent') }); await send(d.email, `Still good to start on ${d.project}?`, { head: 'Ready when you are', text: `Hey ${first(d.contact) || 'there'}, just bumping this up. Once you sign and pay the first part, I’ll get started on ${d.project}.`, button: 'Sign and pay', link: pageUrl(d, req), small: 'Questions? Just reply to this email.' }, req); sent++ }
    if (d.signed && b && !b.paid && !b.wait && !b.billed && DATE.test(b.due) && b.due <= today()) { await edit(d.id, x => { x.papers.parts.find(p => p.id === 'b').billed = Date.now(); log(x, `${b.label} invoice sent, ${usd(b.cents)}`) }); await billMail(d, b, req); sent++ }
  } catch (e) { await guard.report({ where: 'onboard daily', msg: e.message, stack: e.stack }).catch(() => {}) }
  return { ok: true, sent };
}

// a filled in project form from the site (Tally calls this). It has to carry Tally's signature, made with TALLY_SIGNING_SECRET
async function lead(raw, sig) {
  const key = process.env.TALLY_SIGNING_SECRET; if (!key) return 503; const want = crypto.createHmac('sha256', key).update(raw).digest(), got = Buffer.from(String(sig || ''), 'base64'); if (got.length !== want.length || !crypto.timingSafeEqual(want, got)) return 401;
  const j = JSON.parse(raw), F = j.data?.fields || [], text = f => Array.isArray(f?.value) ? f.value.map(v => f.options?.find(o => o.id === v)?.text || v).join(', ') : f?.value == null ? '' : String(f.value), by = r => F.find(f => r.test(f.label || '') && text(f));
  const e = email(text(F.find(f => f.type === 'INPUT_EMAIL') || by(/email/i))); if (!MAIL.test(e)) return 200; const from = clean(j.data?.responseId || j.eventId, 60), used = [/email/i];
  const pick = r => { const f = by(r); if (f) used.push(new RegExp('^' + f.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$')); return text(f) }, contact = pick(/^(your |full |first )?name/i), org = pick(/church|company|organi|artist|team|brand/i), needs = pick(/^needs?$/i), rest = F.filter(f => text(f) && !used.some(r => r.test(f.label || ''))).map(f => `${f.label}: ${text(f)}`).join('\n');
  await mut(d => { if (from && d.deals.some(x => x.from === from)) return false; d.deals.unshift({ id: id(8), code: newCode(), from, created: Date.now(), updated: Date.now(), status: 'new', org: clean(org, 80), contact: clean(contact, 80), email: e, project: '', needs: needs.split(/,\s*/).map(t => clean(t, 40)).filter(Boolean).slice(0, 12), note: clean(rest, 3000), due: '', until: '', line: '', firstLook: '5 business days', rounds: 3, work: ['next', 'grad', 'hs'], packs: structuredClone(setOf(d).packs), best: 'series', log: [{ t: Date.now(), what: 'Came in from your site', by: '' }] }) }); return 200;
}

const OPEN = ['open', 'choose', 'ask', 'sign', 'pay'];
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!guard.fast('onboard:' + guard.ipOf(req), 300, 3e5)) throw new Oops(429, 'That’s a lot at once. Give it a minute.');
    if (req.method !== 'POST' || req.headers['x-portal'] !== '1') throw new Oops(400, 'Bad request.');
    const b = req.body || {}, fn = Object.hasOwn(A, b.a) && A[b.a]; if (!fn) throw new Oops(400, 'Unknown action.');
    const s = await who(req); if (!OPEN.includes(b.a)) boss(s); res.status(200).json(await fn(b, s, req));
  } catch (e) {
    const code = e.code > 99 && e.code < 600 ? e.code : 500; if (code === 500) await guard.report({ where: `onboard ${req.body?.a || req.method}`, msg: e.message, stack: e.stack }).catch(() => {});
    if (!res.headersSent) res.status(code).json({ error: code === 500 ? 'Something went wrong. Try again.' : e.message });
  }
};
Object.assign(module.exports, { daily, lead, actions: A, OPEN });
