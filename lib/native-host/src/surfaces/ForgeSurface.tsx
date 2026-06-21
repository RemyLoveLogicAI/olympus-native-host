import React, { useEffect, useRef } from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';
import gsap from 'gsap';

interface ForgeSurfaceProps {
  children?: React.ReactNode;
}

export const ForgeSurface: React.FC<ForgeSurfaceProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Hera-Gate protocol governance: mutate only when stable
    if (containerRef.current) {
      gsap.to(containerRef.current, {
        scrollTrigger: { trigger: containerRef.current },
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        duration: 0.8,
        ease: 'power3.inOut'
      });
    }
  }, []);

  return (
    <div ref={containerRef} className="surface-forge-theatre absolute inset-0 z-20 backdrop-blur-2xl bg-black/40 border-l border-white/10">
      <SHADRGrid cells={12} flow="linear" className="h-full p-4">
        <ImpeccablePanel 
            variant="tactical" 
            depth="profound" 
            className="rounded-xl border border-white/10 shadow-inner"
        >
          {children || <div className="text-blue-200/50 uppercase tracking-widest text-xs">Forge Operational State: Stable</div>}
        </ImpeccablePanel>
      </SHADRGrid>
    </div>
  );
};
