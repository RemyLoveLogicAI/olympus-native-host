import React from 'react';
import { SHADRGrid } from '@shadr/ui';
import { TheaterSurface } from './TheaterSurface';
import { HeraGate } from './HeraGate';
import { DreamLog } from './DreamLog';
export const OlympusTheater: React.FC = () => {
  return (
    <div className="olympus-theater-grid">
      <SHADRGrid cells={8} spacing="tight">
        {/* Central Canvases */}
      <HeraGate />
      <DreamLog />
        <TheaterSurface id="canvas-context" className="utility-surface" />
        <TheaterSurface id="canvas-hera" className="utility-surface" />
        
        {/* Governance Sidebars */}
        <TheaterSurface id="gov-left" className="sidebar-surface" />
        <TheaterSurface id="gov-right" className="sidebar-surface" />
        
        {/* Governance Ledger */}
        <TheaterSurface id="ledger" className="ledger-surface" />
        
        {/* Utility Zones */}
        <TheaterSurface id="util-search" className="utility-surface" />
        <TheaterSurface id="util-agent" className="utility-surface" />
      </SHADRGrid>
    </div>
  );
};
