import React from 'react';
import { SHADRGrid } from '@shadr/ui';
import gsap from 'gsap';
import { CouncilSurface } from '../surfaces/CouncilSurface.js';
import { ForgeSurface } from '../surfaces/ForgeSurface.js';
import { HeraGateSurface } from '../surfaces/HeraGateSurface.js';
import { DreamLogSurface } from '../surfaces/DreamLogSurface.js';
import { OracleFeedSurface } from '../surfaces/OracleFeedSurface.js';
import { TheaterSurface } from './TheaterSurface.js';

export const OlympusTheater: React.FC = () => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (gsap && gsap.fromTo) {
      gsap.fromTo(
        '.theater-surface',
        {
          opacity: 0,
          scale: 0.95,
          filter: 'blur(10px) brightness(0.5)',
        },
        {
          opacity: 1,
          scale: 1,
          filter: 'blur(0px) brightness(1)',
          duration: 1.5,
          stagger: 0.15,
          ease: 'power3.out',
        }
      );
    }
  }, []);

  return (
    <div
      className="olympus-theater-container"
      ref={containerRef}
      style={{
        padding: '24px',
        backgroundColor: '#05050a',
        backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(20, 20, 35, 0.8), #05050a)',
        minHeight: '100vh',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <header
        className="theater-main-header"
        style={{
          marginBottom: '32px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
          paddingBottom: '16px',
        }}
      >
        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em', color: '#f8fafc', margin: 0 }}>
          Olympus Spatial Orchestration Theater
        </h1>
        <p style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#94a3b8' }}>
          Vibrant telemetry cockpit & agent network control grid
        </p>
      </header>

      <SHADRGrid cells={12} spacing="medium">
        {/* Render primary agent and governance surfaces */}
        <CouncilSurface />
        <ForgeSurface />
        <HeraGateSurface />
        <DreamLogSurface />
        <OracleFeedSurface />

        {/* Auxiliary placeholders completing the 8-surface grid */}
        <TheaterSurface id="ledger-surface" role="ledger" label="Consent Ledger" glassmorphismLevel="low">
          <div style={{ padding: '8px', fontSize: '13px', color: '#94a3b8' }}>
            <div style={{ marginBottom: '6px' }}>Status: <span style={{ color: '#a78bfa', fontWeight: 'bold' }}>SEALED</span></div>
            <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#64748b' }}>Hash: had-sha256-492a3f89de1a</div>
          </div>
        </TheaterSurface>

        <TheaterSurface id="search-surface" role="search" label="Sovereign Search" glassmorphismLevel="low">
          <div style={{ padding: '8px', fontSize: '13px', color: '#94a3b8' }}>
            <div style={{ marginBottom: '6px' }}>Index Status: <span style={{ color: '#4ade80', fontWeight: 'bold' }}>ONLINE</span></div>
            <div style={{ color: '#64748b' }}>No active search queries from agents.</div>
          </div>
        </TheaterSurface>

        <TheaterSurface id="context-surface" role="context" label="PAI Context Vault" glassmorphismLevel="medium">
          <div style={{ padding: '8px', fontSize: '13px', color: '#94a3b8' }}>
            <div style={{ marginBottom: '6px' }}>Sync State: <span style={{ color: '#4ade80', fontWeight: 'bold' }}>COMPLETE</span></div>
            <div style={{ color: '#64748b' }}>42 entries archived & synchronized.</div>
          </div>
        </TheaterSurface>
      </SHADRGrid>
    </div>
  );
};
