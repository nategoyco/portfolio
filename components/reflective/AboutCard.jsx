'use client';

// The metal card on the About section, with Nate's photo and details on it.
import ReflectiveCard from './ReflectiveCard';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkBadge01Icon, InstagramIcon } from '@hugeicons/core-free-icons';

export default function AboutCard() {
  return (
    <ReflectiveCard className="about-card" theme="dark" tint="#ffffff" metalness={1} roughness={0.3} blurStrength={6} shine={1} glare={0.5} radius={22} statusColor="#ff4a14">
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
      <div className="about-card__photo">
        <img src="/img/portrait.webp" alt="Nate smiling, in a cream trucker cap and a black tee" />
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
