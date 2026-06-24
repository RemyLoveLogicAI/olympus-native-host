import React, { useEffect } from 'react';

/** Pure-CSS awakening sequence — no gsap dependency required. */
const SURFACES = [
  '.surface-council-theatre',
  '.surface-forge-theatre',
  '.surface-hera-theatre',
  '.surface-oracle-feed',
];

function fadeIn(selector: string, delayMs: number): void {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  el.style.opacity = '0';
  el.style.transition = `opacity 2s cubic-bezier(0.25,0.46,0.45,0.94) ${delayMs}ms`;
  requestAnimationFrame(() => { el.style.opacity = '1'; });
}

export const Awakening: React.FC = () => {
  useEffect(() => {
    SURFACES.forEach((sel, i) => fadeIn(sel, i * 1000));
    // Hera pulse after all surfaces appear
    const hera = document.querySelector<HTMLElement>('.surface-hera-theatre');
    if (hera) {
      setTimeout(() => {
        hera.style.transition = 'transform 0.5s cubic-bezier(0.34,1.56,0.64,1)';
        hera.style.transform = 'scale(1.1)';
        setTimeout(() => { hera.style.transform = 'scale(1)'; }, 500);
      }, SURFACES.length * 1000 + 500);
    }
  }, []);

  return <div className="awakening-overlay fixed inset-0 z-[1000] pointer-events-none" />;
};
