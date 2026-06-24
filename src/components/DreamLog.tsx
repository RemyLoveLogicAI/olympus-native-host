import React from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

interface DreamEntry {
  timestamp: string;
  agent: string;
  thought: string;
}

export const DreamLog: React.FC = () => {
  const [logs] = React.useState<DreamEntry[]>([
    { timestamp: '10:00:00', agent: 'Hermes', thought: 'Initializing spatial grid canvas...' },
    { timestamp: '10:00:02', agent: 'Hera', thought: 'Verifying decree dec-001...' },
    { timestamp: '10:00:05', agent: 'Hades', thought: 'Archiving logs to consensus vault...' },
  ]);

  return (
    <div className="dream-log" style={{ padding: '8px' }}>
      <SHADRGrid cells={12} spacing="tight">
        <ImpeccablePanel variant="glassmorphism" glassLevel="medium">
          <div className="dream-header" style={{ fontWeight: 'bold', marginBottom: '8px', color: '#f8fafc' }}>
            Dream Log / Telemetry Stream
          </div>
          <div className="dream-entries" style={{ fontSize: '13px', fontFamily: 'monospace', color: '#94a3b8' }}>
            {logs.map((log, index) => (
              <div key={index} className="dream-entry" style={{ marginBottom: '4px' }}>
                <span className="dream-time" style={{ color: '#64748b' }}>[{log.timestamp}]</span>{' '}
                <span className="dream-agent" style={{ color: '#a78bfa', fontWeight: 'bold' }}>{log.agent}:</span>{' '}
                <span className="dream-thought">{log.thought}</span>
              </div>
            ))}
          </div>
        </ImpeccablePanel>
      </SHADRGrid>
    </div>
  );
};
