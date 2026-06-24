import React from 'react';
import { TheaterSurface } from '../components/TheaterSurface.js';

export const OracleFeedSurface: React.FC = () => {
  return (
    <TheaterSurface id="oracle-surface" role="oracle" label="Oracle Insight Feed" glassmorphismLevel="medium">
      <div className="oracle-feed-content" style={{ padding: '8px', fontSize: '13px' }}>
        <div style={{ color: '#60a5fa', marginBottom: '6px' }}>Telemetry Stream: <span style={{ fontWeight: 'bold' }}>CONNECTED</span></div>
        <div style={{ color: '#94a3b8' }}>
          <div>UDS Socket: /tmp/olympus_telemetry.sock</div>
          <div>Pulse Rate: 1.0Hz</div>
          <div style={{ marginTop: '8px', color: '#f1f5f9' }}>Active Swarm Members: 3 (Hermes, Hera, Hades)</div>
        </div>
      </div>
    </TheaterSurface>
  );
};
