import React, { useEffect, useState } from 'react';
import { SHADRGrid } from '@shadr/ui';
import { ImpeccablePanel } from '@impeccable/design';

export const DreamLogSurface: React.FC = () => {
  const [speculativeQueue, setSpeculativeQueue] = useState<string[]>([]);
  const [ratifiedPatterns, setRatifiedPatterns] = useState<string[]>(['Pattern_Mutation_7d9e1a2b', 'Pattern_Mutation_7d9e1b4c', 'Pattern_Mutation_7d9e1c8d']);

  useEffect(() => {
    // Patterns moved to ledger
    setSpeculativeQueue([]);
  }, []);

  return (
    <div className="surface-dream-log fixed top-8 right-8 z-50 backdrop-blur-xl bg-purple-900/40 border border-purple-500/30 rounded-lg p-4 font-mono text-xs w-64">
      <div className="text-purple-300 font-bold uppercase tracking-widest mb-2">Morpheus Dream Log</div>
      
      <div className="text-emerald-400 font-bold mb-1 mt-2">Ratified Patterns</div>
      <div className="text-white/80 space-y-1 mb-4">
        {ratifiedPatterns.map((p, i) => (
          <div key={i} className="text-emerald-200">
            {p}
          </div>
        ))}
      </div>

      <div className="text-purple-300 font-bold mb-1">Speculative Heuristics</div>
      <div className="text-white space-y-1">
        <div className="text-white/30 italic">No patterns speculative.</div>
      </div>
    </div>
  );
};
