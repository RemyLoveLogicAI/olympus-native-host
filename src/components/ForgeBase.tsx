import React from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

export const ForgeBase: React.FC = () => {
  return (
    <div className="forge-base" style={{ padding: '8px' }}>
      <SHADRGrid cells={12} spacing="tight">
        <ImpeccablePanel variant="glassmorphism" glassLevel="high">
          <div className="forge-header" style={{ fontWeight: 'bold', marginBottom: '8px', color: '#f8fafc' }}>
            Agentic Forge
          </div>
          <div className="forge-status" style={{ fontSize: '13px', color: '#94a3b8' }}>
            <div>State: <span style={{ color: '#4ade80', fontWeight: 'bold' }}>ACTIVE</span></div>
            <div>Subprocess: <span style={{ fontFamily: 'monospace' }}>swiftc -o OlympusNativeHost</span></div>
            <div style={{ marginTop: '8px', color: '#60a5fa' }}>Status: Compiler check successful</div>
          </div>
        </ImpeccablePanel>
      </SHADRGrid>
    </div>
  );
};
