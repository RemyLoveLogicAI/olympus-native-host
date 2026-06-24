// TelemetrySyncHook — Node.js runtime only (unix socket OSC 133 telemetry)
// Uses dynamic require to avoid compile-time @types/node dependency.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const require: any;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyServer = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySocket = any;

interface TelemetryEvent {
  event: string;
  payload: {
    intent?: string;
    exit_code?: number;
  };
}

export class TelemetrySyncHook {
  private readonly socketPath = '/tmp/cmux-telemetry.sock';
  private server: AnyServer | null = null;

  constructor() {
    this.init();
  }

  private init() {
    // Dynamic require keeps this file compilable without @types/node.
    // At runtime, this only executes in a Node.js environment.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const net = require('net') as { createServer: (cb: (s: AnySocket) => void) => AnyServer };
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fsMod = require('fs') as { existsSync: (p: string) => boolean; unlinkSync: (p: string) => void };

    if (fsMod.existsSync(this.socketPath)) {
      fsMod.unlinkSync(this.socketPath);
    }

    this.server = net.createServer((socket: AnySocket) => {
      socket.on('data', (data: { toString: () => string }) => {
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
        payload: { exit_code: parseInt(exitCode, 10) },
      });
    }
  }

  private dispatch(event: TelemetryEvent) {
    // Non-blocking dispatch to Oracle Feed
    // Use setTimeout(0) for cross-runtime compatibility instead of process.nextTick
    setTimeout(() => {
      console.log(`[OracleFeed] ${event.event}:`, JSON.stringify(event.payload));
    }, 0);
  }
}
