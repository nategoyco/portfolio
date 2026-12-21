'use client';
// A pricing card that turns into what you asked for. "Start a project" / "Go monthly" send a wave up from the
// button and leave the project form in the card; "Or book a call first" leaves Nate's calendar. Back sends it home.
// The card keeps its size the whole time, so the page never moves.
import { useEffect, useRef, useState } from 'react';
import { DistortionWave, defaultStyle, duration } from 'distortion-waves';

const CAL = 'nate-goyco-ofgbsv/15min', TALLY = 'o9yg65', INBOX = 'nategoyco@gmail.com';
const NEEDS = ['Sermon series', 'Events', 'Social', 'Kids and students', 'Print', 'Merch', 'Screens', 'Music', 'Branding', 'Something else'];
const calLoader = () => { if (window.Cal) return; (function (C, A, L) { const p = (a, ar) => a.q.push(ar), d = C.document; C.Cal = C.Cal || function () { const cal = C.Cal, ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true } if (ar[0] === L) { const api = function () { p(api, arguments) }, ns = ar[1]; api.q = api.q || []; if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ['initNamespace', ns]) } else p(cal, ar); return } p(cal, ar) } })(window, 'https://app.cal.com/embed/embed.js', 'init') };
const tallyLoader = () => window.Tally ? Promise.resolve() : (tallyLoader.p ||= new Promise((y, n) => { const t = document.createElement('script'); t.src = 'https://tally.so/widgets/embed.js'; t.onload = y; t.onerror = () => { tallyLoader.p = null; t.remove(); n() }; document.head.append(t) }));
let calN = 0;
const SETTLE = Math.round(duration(defaultStyle('vertical')) * 600); // ms: the front has passed the card by now

export default function PlanWave({ plan, children }) {
  const [mode, setMode] = useState(null), [open, setOpen] = useState(false), [settled, setSettled] = useState(false);
  const [h, setH] = useState(0), [step, setStep] = useState(1), [needs, setNeeds] = useState([]), [done, setDone] = useState(''), [slow, setSlow] = useState(false);
  const card = useRef(null), src = useRef(null), back = useRef(null), calBox = useRef(null), tallyBox = useRef(null), ns = useRef('');
  const opened = open && settled; const openRef = useRef(open); openRef.current = open;

  // the card's own buttons open it here instead of the pop-up form or a scroll to the calendar
  useEffect(() => {
    const el = card.current; if (!el) return;
    const onClick = e => {
      const b = e.target.closest?.('[data-ask],[data-book]'); if (!b || !el.contains(b) || open) return;
      e.preventDefault(); e.stopImmediatePropagation();
      src.current = b; setH(el.offsetHeight); setStep(1); setDone(''); setSettled(false);
      setMode(b.hasAttribute('data-book') ? 'book' : 'ask'); setOpen(true);
      if (b.hasAttribute('data-book')) calLoader(); else tallyLoader().catch(() => {});
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [open]);

  useEffect(() => { if (!open) return; const t = setTimeout(() => { setSettled(true); back.current?.focus({ preventScroll: true }) }, SETTLE); return () => clearTimeout(t) }, [open]);
  const finished = shown => { if (shown) setSettled(true); else { setMode(null); src.current?.focus?.({ preventScroll: true }) } };
  const close = () => { setSettled(false); setOpen(false); setTimeout(() => { setMode(m => (m && !openRef.current ? null : m)) }, SETTLE * 1.7) };
  useEffect(() => { if (!open) return; const k = e => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open]);

  // the calendar and the form are iframes, which the wave can't picture, so they go in once it has settled
  useEffect(() => {
    if (!opened || mode !== 'book' || !calBox.current || calBox.current.querySelector('iframe, .cal-inline-container')) return;
    calLoader(); ns.current = 'plan' + (++calN);
    window.Cal('init', ns.current, { origin: 'https://cal.com' });
    window.Cal.ns[ns.current]('inline', { elementOrSelector: calBox.current, calLink: CAL, config: { layout: 'column_view', theme: 'light', notes: `Interested in: ${plan}` } });
    window.Cal.ns[ns.current]('ui', { theme: 'light', hideEventTypeDetails: true, layout: 'column_view' });
  }, [opened, mode, plan]);
  const tallySrc = `https://tally.so/embed/${TALLY}?${new URLSearchParams({ alignLeft: 1, hideTitle: 1, transparentBackground: 1, dynamicHeight: 1, Needs: needs.join(', ') || 'Not given', Plan: plan })}`;
  useEffect(() => {
    if (mode !== 'ask' || step !== 2) return; setSlow(false);
    const f = tallyBox.current?.querySelector('iframe');
    tallyLoader().then(() => window.Tally.loadEmbeds()).catch(() => { if (f && !f.src) f.src = f.dataset.tallySrc });
    const t = setTimeout(() => setSlow(true), 9000);
    const onMsg = e => { if (e.origin !== 'https://tally.so' || typeof e.data !== 'string' || !e.data.includes('Tally.')) return; let m; try { m = JSON.parse(e.data) } catch { return } if (m.payload?.formId !== TALLY) return;
      if (m.event === 'Tally.FormLoaded') { clearTimeout(t); setSlow(false) }
      if (m.event === 'Tally.FormSubmitted') { const n = String(m.payload.fields?.find(q => q.title === 'Name')?.answer?.value || '').trim().split(' ')[0]; setDone(n ? `Got it, ${n}` : 'Got it') } };
    addEventListener('message', onMsg); return () => { clearTimeout(t); removeEventListener('message', onMsg) };
  }, [mode, step]);

  const head = (eyebrow, title) => <div className="pw-head"><p className="pw-eyebrow">{eyebrow}</p><h3>{title}</h3></div>;
  // Back sits at the bottom, next to the main button, where your thumb already is
  const foot = extra => <div className="pw-foot"><button ref={back} type="button" className="btn pw-back" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Back</button>{extra}</div>;
  const panel = !mode ? null : (
    <div className="pw-panel" style={h ? { height: h } : undefined} aria-hidden={!open} inert={!open ? true : undefined}>
      {mode === 'book' ? <>
        {head(plan, <>Book a <span className="bl">call</span></>)}
        <p className="pw-lead">Fifteen minutes. Tell me what you’re working on and you’ll leave with a clear price.</p>
        <div className="pw-cal" ref={calBox} data-dw-skip="">{!opened && <div className="pw-wait" />}</div>
        {foot()}
      </> : done ? <>
        {head(plan, <>{done}<span className="bl">.</span></>)}
        <p className="pw-lead">Thanks for reaching out. I’ll reply by email.</p>
        <div className="pw-grow" />{foot()}
      </> : step === 1 ? <>
        {head(`${plan} · 1 of 2`, <>What do you <span className="bl">need?</span></>)}
        <p className="pw-lead">Pick as many as you like.</p>
        <div className="pw-chips">{NEEDS.map(n => <label key={n}><input type="checkbox" checked={needs.includes(n)} onChange={e => setNeeds(v => e.target.checked ? [...v, n] : v.filter(x => x !== n))} /><span>{n}</span></label>)}</div>
        <div className="pw-grow" />{foot(<button type="button" className="btn solid pw-next" onClick={() => setStep(2)}>Next</button>)}
      </> : <>
        {head(`${plan} · 2 of 2`, <>Where should I <span className="bl">reply?</span></>)}
        <div className="pw-tally" ref={tallyBox} data-dw-skip=""><iframe title="Your details" height="430" data-tally-src={tallySrc} /></div>
        {slow && <p className="pw-lead">The form isn’t loading. Email me at <a href={`mailto:${INBOX}`}>{INBOX}</a> instead.</p>}
        <div className="pw-grow" />{foot(<button type="button" className="btn pw-prev" onClick={() => setStep(1)}>Previous</button>)}
      </>}
    </div>
  );

  return (
    <DistortionWave className="planwave" revealed={open} source={src} revealedContent={panel} type="vertical" palette="sunset" onFinish={finished} style={{ borderRadius: 24, overflow: 'hidden' }}>
      <div ref={card} className="pw-card">{children}</div>
    </DistortionWave>
  );
}
