import React, { useEffect, useRef } from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

interface ForgeSurfaceProps {
  children?: React.ReactNode;
}

export const ForgeSurface: React.FC<ForgeSurfaceProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Pure-CSS transition into stable forge state
    el.style.transition = 'background-color 0.8s cubic-bezier(0.23,1,0.32,1), border-color 0.8s cubic-bezier(0.23,1,0.32,1)';
    requestAnimationFrame(() => {
      el.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
      el.style.borderColor = 'rgba(255, 255, 255, 0.2)';
    });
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
