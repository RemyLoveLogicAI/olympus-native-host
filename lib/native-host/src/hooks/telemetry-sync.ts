import { createServer, Socket } from 'net';
import * as fs from 'fs';

interface TelemetryEvent {
  event: string;
  payload: {
    intent?: string;
    exit_code?: number;
  };
}

export class TelemetrySyncHook {
  private readonly socketPath = '/tmp/cmux-telemetry.sock';
  private server: ReturnType<typeof createServer> | null = null;

  constructor() {
    this.init();
  }

  private init() {
    if (fs.existsSync(this.socketPath)) {
      fs.unlinkSync(this.socketPath);
    }
    
    this.server = createServer((socket: Socket) => {
      socket.on('data', (data: Buffer) => {
        this.handleIngest(data.toString());
      });
    });

    this.server.listen(this.socketPath, () => {
      console.log('Telemetry Sync Hook listening on', this.socketPath);
    });
  }

  private handleIngest(sequence: string) {
    // Basic OSC 133 parsing
    // Sequence format typically: \x1b]133;A\x07 (Pre-command)
    // \x1b]133;C;exit_code\x07 (Post-command)
    
    if (sequence.includes('133;A')) {
      this.dispatch({ event: 'command_start', payload: { intent: 'user' } });
    } else if (sequence.includes('133;C')) {
      const parts = sequence.split(';');
      const exitCode = parts[2] ? parts[2].replace('\x07', '') : '0';
      this.dispatch({ 
        event: 'command_end', 
        payload: { exit_code: parseInt(exitCode, 10) } 
      });
    }
  }

  private dispatch(event: TelemetryEvent) {
    // Non-blocking dispatch to Oracle Feed
    process.nextTick(() => {
      console.log(`[OracleFeed] ${event.event}:`, JSON.stringify(event.payload));
    });
  }
}
