import { REMEngine, DreamLogEntry } from './rem-engine';
import { HadesLedger } from './hades-ledger';
import { HeraDecree } from './hera-gate';

/**
 * REM-Simulation Engine Hook
 * 
 * Orchestrates REM dream-log generation through the REM engine
 * and archives the resulting simulation data into the Hades Vault ledger.
 */

export const RemSimulationHook = {
  executeSimulation: async (decree: HeraDecree, sequence: unknown): Promise<DreamLogEntry> => {
    // 1. Generate simulation entry
    const entry = REMEngine.simulate(decree, sequence);

    // 2. Archive to Hades-Vault
    HadesLedger.persist(decree, entry);

    console.log(`[RemSimulationHook] Simulation for ${decree.id} logged and vaulted.`);
    
    return entry;
  }
};
