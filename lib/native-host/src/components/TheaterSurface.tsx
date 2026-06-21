import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

interface TheaterSurfaceProps {
  id: string;
  className?: string;
  children?: React.ReactNode;
}

export const TheaterSurface: React.FC<TheaterSurfaceProps> = ({ id, className, children }) => {
  const surfaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;

    // Liquid Glass Awakening Sequence
    gsap.set(el, { opacity: 0, scale: 0.95, filter: 'blur(20px)' });

    const tl = gsap.timeline();
    tl.to(el, {
      opacity: 1,
      scale: 1,
      duration: 1.2,
      ease: 'power2.out',
    })
    .to(el, {
      filter: 'blur(0px)',
      duration: 1.5,
      ease: 'power2.out',
    }, '-=0.5'); // Overlap for fluidity
  }, []);

  return (
    <div ref={surfaceRef} id={id} className={`theater-surface ${className}`}>
      <ImpeccablePanel variant="glassmorphism" glassLevel="high">
        {children}
      </ImpeccablePanel>
    </div>
  );
};
