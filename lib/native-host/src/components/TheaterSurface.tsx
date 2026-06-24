import React, { useRef, useEffect } from 'react';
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

    // Liquid Glass Awakening Sequence — pure Web Animations API
    el.animate(
      [
        { opacity: 0, scale: 0.95, filter: 'blur(20px)' },
        { opacity: 1, scale: 1,    filter: 'blur(0px)'  },
      ],
      { duration: 1500, easing: 'cubic-bezier(0.25,0.46,0.45,0.94)', fill: 'forwards' }
    );
  }, []);

  return (
    <div ref={surfaceRef} id={id} className={`theater-surface ${className}`}>
      <ImpeccablePanel variant="glassmorphism" glassLevel="high">
        {children}
      </ImpeccablePanel>
    </div>
  );
};
