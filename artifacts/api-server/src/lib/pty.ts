import { WebSocketServer, WebSocket } from "ws";
import * as pty from "node-pty";
import { IncomingMessage } from "http";
import { logger } from "./logger";
import { emitNotification } from "./notifications";
import { OscNotificationParser } from "./osc-parser";

/**
 * PTY session registry.
 * =====================
 * Every `/api/olympus/pty` WebSocket spawns a shell and registers a session
 * keyed by a stable id. The control channel (`routes/control.ts`) addresses
 * sessions by id to list them, send text/keys, or focus them — the scriptable
 * spine that lets the CLI and agents drive live shells, cmux-style.
 *
 * Backward compatibility: the raw PTY byte stream is forwarded to the client
 * unchanged. OSC notification parsing is observational only. A session-id
 * announce frame is sent ONLY when the client opts in via `?announce=1`, so the
 * existing terminal pane (which writes every message to xterm) is unaffected.
 */

export interface PtySessionInfo {
  id: string;
  pid: number;
  shell: string;
  cols: number;
  rows: number;
  title: string;
  createdAt: string;
  focused: boolean;
}

interface PtySession extends PtySessionInfo {
  proc: pty.IPty;
  ws: WebSocket;
}

const sessions = new Map<string, PtySession>();

function newSessionId(): string {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Public list of active sessions (no internal handles). */
export function listSessions(): PtySessionInfo[] {
  return [...sessions.values()].map(stripHandles);
}

export function getSession(id: string): PtySessionInfo | null {
  const s = sessions.get(id);
  return s ? stripHandles(s) : null;
}

function stripHandles(s: PtySession): PtySessionInfo {
  return {
    id: s.id,
    pid: s.pid,
    shell: s.shell,
    cols: s.cols,
    rows: s.rows,
    title: s.title,
    createdAt: s.createdAt,
    focused: s.focused,
  };
}

/** Write raw text into a session's shell. Returns false if no such session. */
export function writeToSession(id: string, text: string): boolean {
  const s = sessions.get(id);
  if (!s) return false;
  s.proc.write(text);
  return true;
}

/** Translate a symbolic key name to its control bytes and write it. */
export function sendKeyToSession(id: string, key: string): boolean {
  const s = sessions.get(id);
  if (!s) return false;
  s.proc.write(keyToBytes(key));
  return true;
}

/**
 * Mark a session focused and emit a control notification so the dashboard can
 * bring the matching pane forward. The actual UI focus is owned by the client.
 */
export function focusSession(id: string): boolean {
  const s = sessions.get(id);
  if (!s) return false;
  for (const other of sessions.values()) other.focused = other.id === id;
  emitNotification({
    category: "control",
    type: "session_focus",
    title: "Session focus",
    body: `Focus requested for session ${id}`,
    severity: "info",
    sessionId: id,
  });
  return true;
}

/** Map a symbolic key name (e.g. "enter", "ctrl+c", "up") to terminal bytes. */
export function keyToBytes(key: string): string {
  const k = key.toLowerCase().trim();

  const named: Record<string, string> = {
    enter: "\r",
    return: "\r",
    tab: "\t",
    escape: "\x1b",
    esc: "\x1b",
    backspace: "\x7f",
    space: " ",
    up: "\x1b[A",
    down: "\x1b[B",
    right: "\x1b[C",
    left: "\x1b[D",
    home: "\x1b[H",
    end: "\x1b[F",
    pageup: "\x1b[5~",
    pagedown: "\x1b[6~",
    insert: "\x1b[2~",
    delete: "\x1b[3~",
    del: "\x1b[3~",
  };
  if (k in named) return named[k];

  // ctrl+<letter> → control character
  const ctrl = /^ctrl\+([a-z])$/.exec(k);
  if (ctrl) {
    return String.fromCharCode(ctrl[1].charCodeAt(0) - 96);
  }

  // function keys F1–F12
  const fkey = /^f([1-9]|1[0-2])$/.exec(k);
  if (fkey) {
    const n = Number(fkey[1]);
    const codes: Record<number, string> = {
      1: "\x1bOP", 2: "\x1bOQ", 3: "\x1bOR", 4: "\x1bOS",
      5: "\x1b[15~", 6: "\x1b[17~", 7: "\x1b[18~", 8: "\x1b[19~",
      9: "\x1b[20~", 10: "\x1b[21~", 11: "\x1b[23~", 12: "\x1b[24~",
    };
    return codes[n] ?? "";
  }

  // Fall back to the literal text (single char or arbitrary string).
  return key;
}

export function attachPtyWebSocket(server: import("http").Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req: IncomingMessage, socket, head) => {
    const pathname = new URL(req.url ?? "", `http://localhost`).pathname;
    if (pathname.endsWith("/olympus/pty")) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
  });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const announce =
      /[?&](announce=1|session=announce)\b/.test(req.url ?? "");

    const shell = process.env.SHELL ?? (process.platform === "win32" ? "cmd.exe" : "/bin/bash");
    const shellName = shell.split("/").pop() ?? "bash";
    const ptyProcess = pty.spawn(shell, [], {
      name: "xterm-256color",
      cols: 80,
      rows: 24,
      cwd: process.env.HOME ?? "/home/user",
      env: {
        ...process.env,
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
        TERM_PROGRAM: "OlympusTerminal",
        TERM_PROGRAM_VERSION: "0.1.0",
        LANG: process.env.LANG ?? "en_US.UTF-8",
        LC_ALL: process.env.LC_ALL ?? "en_US.UTF-8",
        LC_CTYPE: "en_US.UTF-8",
        SHELL: shell,
      },
    });

    const id = newSessionId();
    const session: PtySession = {
      id,
      pid: ptyProcess.pid,
      shell: shellName,
      cols: 80,
      rows: 24,
      title: shellName,
      createdAt: new Date().toISOString(),
      focused: sessions.size === 0,
      proc: ptyProcess,
      ws,
    };
    sessions.set(id, session);
    logger.info({ id, shell: shellName, pid: ptyProcess.pid, sessions: sessions.size }, "PTY spawned");

    // Opt-in only: tell the client its session id without disturbing the
    // default terminal pane, which treats all messages as raw output.
    if (announce && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "session.created", id, shell: shellName, cols: 80, rows: 24 }));
    }

    const oscParser = new OscNotificationParser();

    ptyProcess.onData((data) => {
      // Forward raw bytes unchanged FIRST — rendering must never be affected.
      if (ws.readyState === WebSocket.OPEN) ws.send(data);

      // Observational OSC notification parsing.
      const notes = oscParser.feed(data);
      for (const note of notes) {
        emitNotification({
          category: "terminal",
          type: "terminal_osc",
          title: note.title,
          body: note.body,
          severity: "info",
          sessionId: id,
          data: { osc: note.code },
        });
      }
    });

    ws.on("message", (msg: Buffer | string) => {
      try {
        const text = msg.toString();
        // Check for resize message
        if (text.startsWith("{")) {
          const parsed = JSON.parse(text);
          if (parsed.type === "resize" && parsed.cols && parsed.rows) {
            ptyProcess.resize(parsed.cols, parsed.rows);
            session.cols = parsed.cols;
            session.rows = parsed.rows;
            return;
          }
        }
      } catch {
        // Not JSON or not a resize message — treat as raw terminal input
      }
      ptyProcess.write(msg.toString());
    });

    ws.on("close", () => {
      logger.info({ id }, "PTY connection closed");
      sessions.delete(id);
      oscParser.reset();
      ptyProcess.kill();
    });

    ptyProcess.onExit(() => {
      sessions.delete(id);
      if (ws.readyState === WebSocket.OPEN) ws.close();
    });
  });
}
