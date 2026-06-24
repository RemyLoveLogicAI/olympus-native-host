import React from 'react';
import { TheaterSurface } from '../components/TheaterSurface.js';
import { ForgeBase } from '../components/ForgeBase.js';

export const ForgeSurface: React.FC = () => {
  return (
    <TheaterSurface id="forge-surface" role="forge" label="Agentic Forge" glassmorphismLevel="high">
      <ForgeBase />
    </TheaterSurface>
  );
};
