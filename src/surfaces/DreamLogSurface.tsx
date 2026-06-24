import React from 'react';
import { TheaterSurface } from '../components/TheaterSurface.js';
import { DreamLog } from '../components/DreamLog.js';

export const DreamLogSurface: React.FC = () => {
  return (
    <TheaterSurface id="dream-surface" role="agent" label="Dream Telemetry" glassmorphismLevel="medium">
      <DreamLog />
    </TheaterSurface>
  );
};
