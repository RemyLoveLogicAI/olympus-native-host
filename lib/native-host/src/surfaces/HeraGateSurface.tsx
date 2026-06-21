import React, { useEffect, useRef } from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';
import gsap from 'gsap';

interface HeraGateSurfaceProps {
  status: 'IDLE' | 'INSPECTING' | 'BROADCASTING';
  children?: React.ReactNode;
}

export const HeraGateSurface: React.FC<HeraGateSurfaceProps> = ({ status, children }) => {
  const gateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (gateRef.current) {
      if (status === 'BROADCASTING') {
        gsap.to(gateRef.current, { scale: 1.05, boxShadow: '0 0 20px rgba(255, 215, 0, 0.5)', duration: 0.3 });
      } else {
        gsap.to(gateRef.current, { scale: 1, boxShadow: '0 0 0 rgba(255, 215, 0, 0)', duration: 0.3 });
      }
    }
  }, [status]);

  return (
    <div ref={gateRef} className={`surface-hera-theatre fixed bottom-8 right-8 z-50 backdrop-blur-3xl transition-all duration-500`}>
      <SHADRGrid cells={1} className="w-64 p-4">
        <ImpeccablePanel 
            variant="glassmorphism" 
            glassLevel="extreme" 
            className="rounded-2xl border-2 border-white/40 shadow-2xl"
        >
          <div className="text-white font-serif uppercase text-sm tracking-[0.2em]">{status}</div>
          {children}
        </ImpeccablePanel>
      </SHADRGrid>
    </div>
  );
};
