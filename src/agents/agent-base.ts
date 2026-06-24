import { TelemetryClient } from '../services/telemetry-client.js';
import type { AgentPulse } from '../types/index.js';

export abstract class AgentBase {
  public readonly id: string;
  public readonly name: string;
  public readonly role: string;
  protected status: AgentPulse['status'] = 'sleeping';
  protected telemetry: TelemetryClient | null = null;

  constructor(id: string, name: string, role: string, telemetry: TelemetryClient | null = null) {
    this.id = id;
    this.name = name;
    this.role = role;
    this.telemetry = telemetry;
  }

  public getStatus(): AgentPulse['status'] {
    return this.status;
  }

  public setStatus(status: AgentPulse['status']): void {
    this.status = status;
    console.log(`[Agent:${this.name}] Status changed to ${status}`);
    this.pulse().catch((err) => {
      console.warn(`[Agent:${this.name}] Telemetry heartbeat failed:`, err.message);
    });
  }

  /**
   * Emit an AgentPulse heartbeat to the native host telemetry stream.
   */
  public async pulse(): Promise<void> {
    if (!this.telemetry) return;
    const pulse: AgentPulse = {
      agentId: this.id,
      name: this.name,
      role: this.role,
      status: this.status,
      lastSeen: Date.now(),
    };
    await this.telemetry.sendPulse(pulse);
  }
}
