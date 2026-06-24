import type { HadesEntry } from '../types/index.js';

export interface ArchivalRecord {
  batchId: string;
  entries: HadesEntry[];
  archivedAt: number;
  checksum: string;
}

/**
 * Archival Ledger: append-only archive of finalized Hades vault batches.
 */
const archive: ArchivalRecord[] = [];

function computeChecksum(entries: HadesEntry[]): string {
  const raw = entries.map((e) => `${e.id}:${e.decreeId}:${e.ratifiedAt}`).join('|');
  // Simple deterministic hash substitute (use crypto in production)
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (Math.imul(31, hash) + raw.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

export const ArchivalLedger = {
  /**
   * Archive a batch of Hades entries and return a record with checksum.
   */
  archiveBatch: (entries: HadesEntry[]): ArchivalRecord => {
    const record: ArchivalRecord = {
      batchId: `batch-${Date.now()}`,
      entries: [...entries],
      archivedAt: Date.now(),
      checksum: computeChecksum(entries),
    };
    archive.push(record);
    console.log(
      `[ArchivalLedger] Archived batch ${record.batchId} with ${entries.length} entries (checksum: ${record.checksum})`
    );
    return record;
  },

  /**
   * Verify a batch record's integrity.
   */
  verify: (record: ArchivalRecord): boolean => {
    const expected = computeChecksum(record.entries);
    const valid = expected === record.checksum;
    console.log(`[ArchivalLedger] Verifying ${record.batchId}: ${valid ? '✅ VALID' : '❌ TAMPERED'}`);
    return valid;
  },

  /**
   * Returns all archived records (read-only).
   */
  history: (): Readonly<ArchivalRecord[]> => Object.freeze([...archive]),
};
