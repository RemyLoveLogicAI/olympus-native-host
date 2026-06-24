import { AgentBase } from './agent-base.js';
import { HadesLedger } from '../hooks/hades-ledger.js';
import { ArchivalLedger } from '../services/archival-ledger.js';
import type { TelemetryClient } from '../services/telemetry-client.js';
import type { HeraDecree, HadesEntry } from '../types/index.js';

export class HadesAgent extends AgentBase {
  constructor(telemetry: TelemetryClient | null = null) {
    super('agent:hades', 'Hades', 'Offline Vault Sync', telemetry);
  }

  /**
   * Commit a verified decree into the ledger.
   */
  public commit(decree: HeraDecree, payload: unknown): HadesEntry {
    this.setStatus('active');
    const entry = HadesLedger.persist(decree, payload);
    this.setStatus('sleeping');
    return entry;
  }

  /**
   * Batch and archive all current HadesLedger entries.
   */
  public archiveCurrentLedger(): void {
    this.setStatus('active');
    const entries = [...HadesLedger.snapshot()];
    if (entries.length === 0) {
      console.log('[Hades] Archive requested, but ledger is empty');
      this.setStatus('sleeping');
      return;
    }
    
    const record = ArchivalLedger.archiveBatch(entries);
    console.log(`[Hades] Successfully archived ${entries.length} entries into batch ${record.batchId}`);
    this.setStatus('sleeping');
  }
}
