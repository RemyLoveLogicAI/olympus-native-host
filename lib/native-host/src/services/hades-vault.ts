export interface LedgerEntry {
  id: string;
  timestamp: number;
  data: unknown;
  signature: string;
}

export class HadesVault {
  private static instance: HadesVault | null = null;
  private entries: LedgerEntry[] = [];

  private constructor() {}

  public static getInstance(): HadesVault {
    if (!HadesVault.instance) {
      HadesVault.instance = new HadesVault();
    }
    return HadesVault.instance;
  }

  public async persistLedgerEntry(entry: LedgerEntry): Promise<void> {
    this.entries.push(entry);
    console.log(`[HadesVault] Persisted entry: ${entry.id}`);
  }

  public getEntries(): LedgerEntry[] {
    return this.entries;
  }
}

export const recordGovernedMutation = (id: string, payload: any) => {
  console.log(`Mutation recorded: ${id}`);
};
