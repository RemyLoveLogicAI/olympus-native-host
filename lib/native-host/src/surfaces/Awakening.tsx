import React, { useEffect } from 'react';
import gsap from 'gsap';

export const Awakening: React.FC = () => {
  useEffect(() => {
    // Awakening sequence for all liquid glass surfaces
    const tl = gsap.timeline();
    tl.to('.surface-council-theatre', { opacity: 1, duration: 2, ease: 'power2.inOut' })
      .to('.surface-forge-theatre', { opacity: 1, duration: 2, ease: 'power2.inOut' }, '-=1')
      .to('.surface-hera-theatre', { opacity: 1, duration: 2, ease: 'power2.inOut' }, '-=1')
      .to('.surface-oracle-feed', { opacity: 1, duration: 2, ease: 'power2.inOut' }, '-=1')
      .to('.surface-hera-theatre', { scale: 1.1, repeat: 1, yoyo: true, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
  }, []);

  return <div className="awakening-overlay fixed inset-0 z-[1000] pointer-events-none" />;
};
