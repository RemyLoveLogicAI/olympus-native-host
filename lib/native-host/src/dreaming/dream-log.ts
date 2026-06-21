/**
 * Dream-Log: Surface for recording speculative behavioural traces.
 * Hooks into Hades-Vault for persistence.
 */

import { HadesVault, LedgerEntry } from "../services/hades-vault";

interface SpeculativeTrace {
  type: 'speculative';
  data: unknown;
}

export class DreamLog {
  private vault = HadesVault.getInstance();

  public async recordDream(trace: unknown): Promise<void> {
    const entry: LedgerEntry = {
      id: `dream-${Date.now()}`,
      timestamp: Date.now(),
      data: { data: trace, type: 'speculative' } satisfies SpeculativeTrace,
      signature: 'rem-simulation-verified'
    };
    
    await this.vault.persistLedgerEntry(entry);
    console.log(`[DreamLog] Speculative trace recorded: ${entry.id}`);
  }
}
