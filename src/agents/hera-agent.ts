import { AgentBase } from './agent-base.js';
import { HeraGateHook } from '../hooks/hera-gate.js';
import type { TelemetryClient } from '../services/telemetry-client.js';
import type { HeraDecree, GateResult } from '../types/index.js';

export class HeraAgent extends AgentBase {
  constructor(telemetry: TelemetryClient | null = null) {
    super('agent:hera', 'Hera', 'Consent Ledger Guard', telemetry);
  }

  /**
   * Evaluate a decree through the HeraGate.
   */
  public evaluateDecree(decree: HeraDecree): GateResult {
    this.setStatus('auditing');
    const result = HeraGateHook.validate(decree);
    
    if (result.allowed) {
      console.log(`[Hera] ✅ Decree ${decree.id} approved by HeraGate`);
      this.setStatus('active');
    } else {
      console.warn(`[Hera] ❌ Decree ${decree.id} rejected: ${result.reason}`);
      this.setStatus('error');
    }
    
    return result;
  }
}
