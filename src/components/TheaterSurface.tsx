import React from 'react';
import { SHADRCell } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

export interface TheaterSurfaceProps {
  id: string;
  role: 'council' | 'forge' | 'hera' | 'oracle' | 'ledger' | 'search' | 'agent' | 'context';
  label: string;
  glassmorphismLevel?: 'low' | 'medium' | 'high';
  active?: boolean;
  children?: React.ReactNode;
}

export const TheaterSurface: React.FC<TheaterSurfaceProps> = ({
  id,
  role,
  label,
  glassmorphismLevel = 'high',
  active = true,
  children,
}) => {
  return (
    <SHADRCell
      className={`theater-surface ${active ? 'active' : 'inactive'}`}
      data-surface-id={id}
      data-surface-role={role}
      style={{
        transition: 'all 0.3s ease',
        opacity: active ? 1 : 0.5,
      }}
    >
      <ImpeccablePanel variant="glassmorphism" glassLevel={glassmorphismLevel}>
        <div className="surface-border-effect" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', padding: '12px' }}>
          <div className="surface-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="surface-dot" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: active ? '#4ade80' : '#64748b' }} />
              <span className="surface-title" style={{ fontWeight: 600, fontSize: '14px', color: '#f1f5f9' }}>{label}</span>
            </div>
            <span className="surface-role" style={{ fontSize: '10px', color: '#64748b', fontWeight: 'bold', letterSpacing: '0.05em' }}>{role.toUpperCase()}</span>
          </div>
          <div className="surface-content">{children}</div>
        </div>
      </ImpeccablePanel>
    </SHADRCell>
  );
};
