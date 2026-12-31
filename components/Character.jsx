'use client';

import { useEffect, useRef } from 'react';

// Studio Crew from Nate's Figma file. Keep the same paths for still and moving artwork.
const art = {
  Nate: (
    <svg viewBox="43 32 180 180" aria-hidden="true" fill="none">
      <path d="M101 124C89 131.333 78 129.667 68 119L62 106" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M169 116C179 122.667 188 121.333 196 112L204 101" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M99 168L88 191L68 194" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M155 167L170 187L188 178" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M81 173L102 78C102.667 75.3333 104.667 74 108 74H128L125 87C134.333 77 145 72.6667 157 74C179 76 184 92 179 116L167 173H139L151 117C153.667 105.667 151.333 100 144 100C134.667 99.3333 128.667 105 126 117L114 173H81Z" fill="#FF693F"/>
      <g color="#0d0d0c">
        <path d="M140 89.2C141.767 89.2 143.2 87.7673 143.2 86C143.2 84.2327 141.767 82.8 140 82.8C138.233 82.8 136.8 84.2327 136.8 86C136.8 87.7673 138.233 89.2 140 89.2Z" fill="currentColor"/>
        <path d="M157 88.2C158.767 88.2 160.2 86.7673 160.2 85C160.2 83.2327 158.767 81.8 157 81.8C155.233 81.8 153.8 83.2327 153.8 85C153.8 86.7673 155.233 88.2 157 88.2Z" fill="currentColor"/>
        <path d="M144 94C147.333 97.3333 150.667 97 154 93" strokeWidth="2.7" strokeLinecap="round" stroke="currentColor"/>
      </g>
    </svg>
  ),
  Pulse: (
    <svg viewBox="315 32 180 180" aria-hidden="true" fill="none">
      <path d="M359 120C344.333 118.667 335 111 331 97L327 85" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M451 117C465 114.333 474.667 118.667 480 130L484 139" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M387 163L374 189L359 181" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M423 164L437 188L432 202" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M351 106C351 83 376 79 381 101L384 85C388 59 415 59 419 85L422 101C428 75 456 80 458 105L460 139C461 164 435 172 425 150L422 157C417 184 388 182 384 157L381 148C374 171 349 162 350 139L351 106Z" fill="#B6A5FF"/>
      <g color="#0d0d0c">
        <path d="M387 115C389.667 118.333 392.333 118.333 395 115" strokeWidth="3" strokeLinecap="round" stroke="currentColor"/>
        <path d="M409 115C411.667 118.333 414.333 118.333 417 115" strokeWidth="3" strokeLinecap="round" stroke="currentColor"/>
        <path d="M397 130C401 134.667 405 134.667 409 130" strokeWidth="2.7" strokeLinecap="round" stroke="currentColor"/>
      </g>
    </svg>
  ),
  Flash: (
    <svg viewBox="585 32 180 180" aria-hidden="true" fill="none">
      <path d="M637 125C625 127 617.667 133.333 615 144L618 153" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M711 119C727 115.667 736.333 106.333 739 91L736 78" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M662 166L651 192L640 193" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M686 166L699 191L710 187" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M669 58C673 48 677 48 681 58L691 89C693.667 97.6667 699.333 103.333 708 106L730 114C740 118 740 122 730 126L708 134C699.333 136.667 693.667 142.333 691 151L681 182C677 192 673 192 669 182L659 151C656.333 142.333 650.667 136.667 642 134L620 126C610 122 610 118 620 114L642 106C650.667 103.333 656.333 97.6667 659 89L669 58Z" fill="#FFCF51"/>
      <g color="#0d0d0c">
        <path d="M664 118.3C665.823 118.3 667.3 116.823 667.3 115C667.3 113.177 665.823 111.7 664 111.7C662.177 111.7 660.7 113.177 660.7 115C660.7 116.823 662.177 118.3 664 118.3Z" fill="currentColor"/>
        <path d="M685 111L680 115L686 118" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
        <path d="M668 129C672.667 133.667 677.333 133.333 682 128" strokeWidth="2.7" strokeLinecap="round" stroke="currentColor"/>
      </g>
    </svg>
  ),
  Play: (
    <svg viewBox="857 32 180 180" aria-hidden="true" fill="none">
      <path d="M917 114L894 104L883 116" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M979 120L998 139L1011 129" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M929 158L913 187L891 178" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M953 149L978 176L971 195" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M918 65C918.667 56.3333 923 54.3333 931 59L999 98C1008.33 103.333 1008.67 109.333 1000 116L918 175C909.333 181 905.667 178.667 907 168L918 65Z" fill="#79DCB5"/>
      <g color="#0d0d0c">
        <path d="M937 108.3C938.823 108.3 940.3 106.823 940.3 105C940.3 103.177 938.823 101.7 937 101.7C935.177 101.7 933.7 103.177 933.7 105C933.7 106.823 935.177 108.3 937 108.3Z" fill="currentColor"/>
        <path d="M956 105.3C957.823 105.3 959.3 103.823 959.3 102C959.3 100.177 957.823 98.7 956 98.7C954.177 98.7 952.7 100.177 952.7 102C952.7 103.823 954.177 105.3 956 105.3Z" fill="currentColor"/>
        <path d="M941 119C945.667 123.667 950.333 122.667 955 116" strokeWidth="2.7" strokeLinecap="round" stroke="currentColor"/>
      </g>
    </svg>
  ),
};

export default function Character({ name }) {
  const button = useRef(null);
  useEffect(() => {
    const el = button.current;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup, visible = false, disposed = false;
    async function sync() {
      el.disabled = still.matches;
      if (!visible || still.matches || document.hidden) {
        cleanup?.();
        cleanup = null;
        return;
      }
      const { animate } = await import('./animateCrew').catch(() => ({}));
      if (!animate) { el.disabled = true; return; }
      if (!disposed && visible && !document.hidden && !still.matches && !cleanup)
        cleanup = animate(el, name);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    still.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      still.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      cleanup?.();
    };
  }, [name]);
  return <button ref={button} type="button" className={'crew crew-' + name} aria-label={'Animate ' + name}>{art[name]}</button>;
}
