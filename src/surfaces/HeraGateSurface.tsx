import React from 'react';
import { TheaterSurface } from '../components/TheaterSurface.js';

export const HeraGateSurface: React.FC = () => {
  return (
    <TheaterSurface id="hera-surface" role="hera" label="HeraGate Governance" glassmorphismLevel="high">
      <div className="heragate-surface-content" style={{ padding: '8px', fontSize: '13px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span>Gatekeeper State:</span>
          <span style={{ color: '#4ade80', fontWeight: 'bold' }}>ACTIVE</span>
        </div>
        <div style={{ color: '#94a3b8' }}>
          <div>Decrees Validated: 142</div>
          <div>Consent Verdicts persisted: 100%</div>
          <div style={{ marginTop: '8px', borderLeft: '2px solid #a78bfa', paddingLeft: '8px', color: '#f1f5f9' }}>
            Last Verdict: ALLOWED (decree-888)
          </div>
        </div>
      </div>
    </TheaterSurface>
  );
};
