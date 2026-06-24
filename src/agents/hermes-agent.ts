import { AgentBase } from './agent-base.js';
import type { TelemetryClient } from '../services/telemetry-client.js';

export class HermesAgent extends AgentBase {
  private pulseInterval: NodeJS.Timeout | null = null;

  constructor(telemetry: TelemetryClient | null = null) {
    super('agent:hermes', 'Hermes', 'UI Orchestrator', telemetry);
  }

  /**
   * Start the periodic heartbeat pulse stream.
   */
  public startHeartbeat(intervalMs: number = 2000): void {
    this.setStatus('active');
    this.pulseInterval = setInterval(() => {
      this.pulse().catch((err) => {
        console.warn('[Hermes] Heartbeat failed:', err.message);
      });
    }, intervalMs);
    console.log(`[Hermes] Started periodic pulse stream every ${intervalMs}ms`);
  }

  /**
   * Stop the heartbeat pulse stream.
   */
  public stopHeartbeat(): void {
    if (this.pulseInterval) {
      clearInterval(this.pulseInterval);
      this.pulseInterval = null;
    }
    this.setStatus('sleeping');
    console.log('[Hermes] Stopped pulse stream');
  }

  /**
   * Trigger a custom GWT layout awakening event.
   */
  public triggerAwakening(surfaceId: string): void {
    console.log(`[Hermes] Triggering GWT awakening sequence for surface ${surfaceId}`);
    if (this.telemetry) {
      const decree = {
        id: `awaken-${Date.now()}`,
        sender: this.id,
        content: { action: 'awaken', surfaceId },
        timestamp: Date.now(),
        priority: 'medium' as const,
      };
      this.telemetry.sendDecree(decree).catch((err) => {
        console.warn('[Hermes] Failed to send awakening decree:', err.message);
      });
    }
  }
}
