import * as net from 'net';
import type { AgentPulse, HeraDecree } from '../types/index.js';

export class TelemetryClient {
  private socketPath: string;
  private client: net.Socket | null = null;

  constructor(socketPath: string = '/tmp/olympus_telemetry.sock') {
    this.socketPath = socketPath;
  }

  /**
   * Connect to the Unix Domain Socket server.
   */
  public connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = net.createConnection({ path: this.socketPath }, () => {
        console.log(`[TelemetryClient] Connected to UDS at ${this.socketPath}`);
        resolve();
      });

      this.client.on('error', (err) => {
        reject(err);
      });
    });
  }

  /**
   * Send an Agent Pulse event to the native host.
   */
  public sendPulse(pulse: AgentPulse): Promise<void> {
    return this.sendPacket({ type: 'pulse', data: pulse });
  }

  /**
   * Send a Hera Decree event to the native host.
   */
  public sendDecree(decree: HeraDecree): Promise<void> {
    return this.sendPacket({ type: 'decree', data: decree });
  }

  /**
   * Write a newline-delimited JSON frame to the socket.
   */
  private sendPacket(packet: { type: string; data: unknown }): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client) {
        return reject(new Error('TelemetryClient is not connected'));
      }
      const raw = JSON.stringify(packet) + '\n';
      this.client.write(raw, 'utf8', (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Close the client connection.
   */
  public close(): void {
    if (this.client) {
      this.client.end();
      this.client = null;
      console.log(`[TelemetryClient] Connection closed`);
    }
  }
}
