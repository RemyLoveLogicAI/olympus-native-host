/**
 * Dream-Log Surface
 * Surface for tracking REM-simulation logs.
 */

export interface DreamLogEntry {
  id: string;
  timestamp: number;
  patternId: string;
  payload: Record<string, any>;
}

export class DreamLogSurface {
  private logs: DreamLogEntry[] = [];

  public logEntry(entry: Omit<DreamLogEntry, 'id' | 'timestamp'>): DreamLogEntry {
    const newEntry: DreamLogEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    this.logs.push(newEntry);
    console.log(`[Dream-Log] Entry recorded: ${newEntry.id}`);
    return newEntry;
  }

  public getLogs(): DreamLogEntry[] {
    return [...this.logs];
  }
}
