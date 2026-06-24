import React from 'react';
import { TheaterSurface } from '../components/TheaterSurface.js';
import { CouncilBase } from '../components/CouncilBase.js';

export const CouncilSurface: React.FC = () => {
  return (
    <TheaterSurface id="council-surface" role="council" label="Council Amphitheater" glassmorphismLevel="high">
      <CouncilBase />
    </TheaterSurface>
  );
};
