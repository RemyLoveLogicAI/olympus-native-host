import { HadesVault, LedgerEntry } from '../services/hades-vault';
import { HeraGateHook } from './hera-gate';
import { DreamLogs } from './dream-logs';

/**
 * Migration Task: Batch 001
 * Migrate speculative Dream Logs to Hades Vault archival ledger
 */

async function migrateBatch001() {
  console.log('[Migration] Initiating migration of Batch 001 to Hades Vault...');
  const vault = HadesVault.getInstance();

  for (const [id, heuristic] of Object.entries(DreamLogs)) {
    // Audit check via Hera-Gate
    const mutation = { id, content: heuristic.content };
    const gateResult = HeraGateHook.ratifyMutation(mutation);

    if (gateResult.allowed) {
      const entry: LedgerEntry = {
        id: `LEDGER-${id}`,
        timestamp: Date.now(),
        data: {
          originalId: id,
          content: heuristic.content,
          confidence: heuristic.confidence,
          governance: 'ratified'
        },
        signature: 'HERA-GATE-RATIFIED-' + crypto.randomUUID()
      };

      await vault.persistLedgerEntry(entry);
      console.log(`[Migration] Successfully migrated heuristic ${id} to Hades Vault.`);
    } else {
      console.error(`[Migration] Heuristic ${id} rejected by Hera-Gate: ${gateResult.reason}`);
    }
  }
}

migrateBatch001().catch(console.error);
