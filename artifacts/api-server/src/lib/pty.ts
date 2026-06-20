import { WebSocketServer, WebSocket } from "ws";
import * as pty from "node-pty";
import { IncomingMessage } from "http";
import { logger } from "./logger";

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

  wss.on("connection", (ws: WebSocket) => {
    logger.info("New PTY connection");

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
    logger.info({ shell: shellName, pid: ptyProcess.pid }, "PTY spawned");

    ptyProcess.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
    });

    ws.on("message", (msg: Buffer | string) => {
      try {
        const text = msg.toString();
        // Check for resize message
        if (text.startsWith("{")) {
            const parsed = JSON.parse(text);
            if (parsed.type === "resize" && parsed.cols && parsed.rows) {
              ptyProcess.resize(parsed.cols, parsed.rows);
              return;
            }
        }
      } catch {
        // Not JSON or not a resize message — treat as raw terminal input
      }
      ptyProcess.write(msg.toString());
    });

    ws.on("close", () => {
      logger.info("PTY connection closed");
      ptyProcess.kill();
    });

    ptyProcess.onExit(() => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    });
  });
}
