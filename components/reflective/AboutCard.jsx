'use client';

// The metal card on the About section, with Nate's photo and details on it.
import { useEffect, useRef } from 'react';
import ReflectiveCard from './ReflectiveCard';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkBadge01Icon, InstagramIcon } from '@hugeicons/core-free-icons';

export default function AboutCard() {
  const photoRef = useRef(null);

  // The photo catches the same light as the metal: a glare that follows the pointer
  // and a sheen band that slides as the card tilts. Positions ease toward the target.
  useEffect(() => {
    const photo = photoRef.current;
    const card = photo?.closest('.reflective-card');
    if (!photo || !card) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = { x: 0.8, y: 0.2, lit: still ? 0 : 1 };
    const goal = { x: 0.5, y: 0.5, lit: 0 };
    let raf = 0;
    let last = performance.now();
    const paint = () => {
      card.style.setProperty('--px', now.x.toFixed(4));
      card.style.setProperty('--py', now.y.toFixed(4));
      card.style.setProperty('--lit', now.lit.toFixed(4));
    };
    const step = t => {
      const dt = Math.max(0, t - last);
      const k = 1 - Math.exp(-dt / 110);
      last = t;
      now.x += (goal.x - now.x) * k;
      now.y += (goal.y - now.y) * k;
      now.lit += (goal.lit - now.lit) * (1 - Math.exp(-dt / (goal.lit > now.lit ? 180 : 450)));
      paint();
      const busy = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) + Math.abs(goal.lit - now.lit) > 0.002;
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (raf || still) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const aim = e => {
      const r = card.getBoundingClientRect();
      goal.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      goal.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      goal.lit = 1;
      wake();
    };
    const rest = () => {
      goal.x = 0.5;
      goal.y = 0.5;
      goal.lit = 0;
      wake();
    };
    const onMove = e => aim(e);
    const onTilt = e => {
      goal.x = (e.detail.x + 1) / 2;
      goal.y = (e.detail.y + 1) / 2;
      goal.lit = 1;
      wake();
    };
    card.addEventListener('rc-aim', onTilt);
    const onLeave = e => { if (e.pointerType === 'mouse') rest(); };
    const onUp = e => { if (e.pointerType !== 'mouse') rest(); };
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerdown', onMove);
    card.addEventListener('pointerleave', onLeave);
    card.addEventListener('pointerup', onUp);
    card.addEventListener('pointercancel', onUp);
    paint();
    if (!still) setTimeout(() => { if (goal.lit === 0) rest(); }, 900);
    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener('rc-aim', onTilt);
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerdown', onMove);
      card.removeEventListener('pointerleave', onLeave);
      card.removeEventListener('pointerup', onUp);
      card.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <ReflectiveCard className="about-card" theme="dark" tint="#ffffff" metalness={1} roughness={0.3} blurStrength={6} shine={1} glare={0.5} radius={22} motion statusColor="#ff4a14">
      <span className="about-card__holo" aria-hidden="true" />
      <div className="reflective-card__header">
        <span className="reflective-card__badge">
          <HugeiconsIcon icon={CheckmarkBadge01Icon} size={16} strokeWidth={1.8} />
          Creative director
        </span>
        <span className="reflective-card__status">
          <span className="reflective-card__dot" />
          New Jersey
        </span>
      </div>
      <div className="about-card__photo" ref={photoRef}>
        <img src="/img/portrait.webp" alt="Nate smiling, in a cream trucker cap and a black tee" />
        <span className="about-card__shade" aria-hidden="true" />
        <span className="about-card__sheen" aria-hidden="true" />
        <span className="about-card__foil" aria-hidden="true" />
        <span className="about-card__glare" aria-hidden="true" />
      </div>
      <div className="reflective-card__identity">
        <h3 className="reflective-card__name">Nate <span className="bl">Goyco</span></h3>
        <p className="reflective-card__role">For artists and churches</p>
      </div>
      <div className="reflective-card__footer">
        <div className="reflective-card__id">
          <span className="reflective-card__label">Instagram</span>
          <span className="reflective-card__value">@nategoyco</span>
        </div>
        <a className="reflective-card__tile" href="https://instagram.com/nategoyco" target="_blank" rel="noopener" aria-label="Nate on Instagram">
          <HugeiconsIcon icon={InstagramIcon} size={22} strokeWidth={1.6} />
        </a>
      </div>
    </ReflectiveCard>
  );
}
