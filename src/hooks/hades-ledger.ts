import type { HeraDecree, HadesEntry } from '../types/index.js';

const vault: HadesEntry[] = [];

/**
 * HadesLedger: Consent-native persistent ledger for ratified decrees.
 * Immutable once written — forgetting is tracked via receipts.
 */
export const HadesLedger = {
  /**
   * Persist a ratified decree into the vault.
   */
  persist: (decree: HeraDecree, state: unknown): HadesEntry => {
    const entry: HadesEntry = {
      id: `hades-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      decreeId: decree.id,
      payload: state,
      ratifiedAt: Date.now(),
    };
    vault.push(entry);
    console.log(`[HadesLedger] Persisted decree ${decree.id} as entry ${entry.id}`);
    return entry;
  },

  /**
   * Retrieve all persisted entries (read-only snapshot).
   */
  snapshot: (): Readonly<HadesEntry[]> => Object.freeze([...vault]),

  /**
   * Generate a verifiable forgetting receipt.
   * Note: actual deletion requires consent approval.
   */
  generateForgetReceipt: (entryId: string): { receipt: string; timestamp: number } => {
    const receipt = {
      receipt: `forget:${entryId}:${Buffer.from(entryId + Date.now()).toString('base64')}`,
      timestamp: Date.now(),
    };
    console.log(`[HadesLedger] Forgetting receipt generated for ${entryId}`);
    return receipt;
  },

  /**
   * Count all stored entries.
   */
  count: (): number => vault.length,
};
