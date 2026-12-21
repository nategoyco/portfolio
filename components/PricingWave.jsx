'use client';
// Pricing → booking. "Or book a call first" on a plan sends a colourful wave up from that link,
// carrying the three plans into a booking view with Nate's Cal.com calendar, right where the plans were.
import { useEffect, useRef, useState } from 'react';
import { DistortionWave } from 'distortion-waves';

const CAL = 'nate-goyco-ofgbsv/15min';

function loadCal() {
  if (window.Cal) return;
  (function (C, A, L) { const p = (a, ar) => a.q.push(ar), d = C.document; C.Cal = C.Cal || function () { const cal = C.Cal, ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true } if (ar[0] === L) { const api = function () { p(api, arguments) }, ns = ar[1]; api.q = api.q || []; if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ['initNamespace', ns]) } else p(cal, ar); return } p(cal, ar) } })(window, 'https://app.cal.com/embed/embed.js', 'init');
}

export default function PricingWave({ children }) {
  const [open, setOpen] = useState(false), [plan, setPlan] = useState(''), [calOn, setCalOn] = useState(false);
  const src = useRef(null), box = useRef(null), mount = useRef(null), back = useRef(null), made = useRef(false);

  // the plan links keep working as plain links until this runs; then they open the booking view instead of scrolling
  useEffect(() => {
    const onClick = e => {
      const a = e.target.closest?.('#pricing [data-book]'); if (!a || !box.current?.contains(a)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      src.current = a; setPlan(a.closest('.plan')?.querySelector('h3')?.textContent || ''); setOpen(true);
      loadCal();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  // the calendar is an iframe, which the wave can't picture, so it goes in once the wave has settled
  const finished = shown => {
    if (shown) {
      setCalOn(true); back.current?.focus({ preventScroll: true });
      const top = box.current?.closest('.pricewave')?.getBoundingClientRect().top; // on phones the plans are tall: bring the booking view's top into sight
      if (top != null && (top < 0 || top > innerHeight * .5)) scrollBy({ top: top - 90, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }
    else src.current?.focus?.({ preventScroll: true });
  };
  useEffect(() => {
    if (!calOn || made.current || !mount.current) return; made.current = true; loadCal();
    window.Cal('init', 'wave', { origin: 'https://cal.com' });
    window.Cal.ns.wave('inline', { elementOrSelector: mount.current, calLink: CAL, config: { layout: 'month_view', theme: 'light', notes: plan ? `Interested in: ${plan}` : '' } });
    window.Cal.ns.wave('ui', { theme: 'light', hideEventTypeDetails: false, layout: 'month_view' });
  }, [calOn, plan]);
  useEffect(() => { if (!open) return; const k = e => { if (e.key === 'Escape') setOpen(false) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open]);

  const panel = (
    <div className="bookwave" aria-hidden={!open} inert={!open ? true : undefined}>
      <div className="bw-copy">
        <p className="bw-eyebrow">Book a call</p>
        <h3>Let’s talk{plan ? <> about <span className="bl">{plan.toLowerCase()}</span></> : <span className="bl"> soon</span>}.</h3>
        <p className="bw-lead">Fifteen minutes on a video call. Tell me what you’re working on and I’ll tell you how I’d approach it, what it costs and when I can start.</p>
        <ul>
          <li>No prep needed</li>
          <li>You’ll leave with a clear price</li>
          <li>No pressure to sign up</li>
        </ul>
        <button ref={back} type="button" className="btn bw-back" onClick={() => setOpen(false)}>Back to pricing</button>
      </div>
      <div className="bw-cal" ref={mount} data-dw-skip="">{!calOn && <div className="bw-wait" aria-hidden="true" />}</div>
    </div>
  );

  return (
    <DistortionWave className="pricewave" revealed={open} source={src} revealedContent={panel} type="vertical" palette="sunset"
      onFinish={finished} style={{ borderRadius: 28, overflow: 'hidden', background: 'var(--bg)' }}>
      <div ref={box}>{children}</div>
    </DistortionWave>
  );
}
