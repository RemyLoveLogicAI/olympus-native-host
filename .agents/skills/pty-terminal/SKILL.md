---
name: pty-terminal
description: Build a real embedded PTY terminal using xterm.js + node-pty + WebSocket in a Node.js/Express backend. Use when building a browser-based terminal emulator that connects to a real shell. Covers server-side PTY spawn, WebSocket pipe, resize handling, and the xterm.js frontend component with Nord theme.
---

# PTY Terminal Skill

Embed a real shell terminal in a web app using xterm.js (frontend) + node-pty (backend) over WebSocket.

## Stack

- **Backend**: `node-pty` (native PTY spawn) + `ws` (WebSocket server)
- **Frontend**: `@xterm/xterm` + `@xterm/addon-fit` + `@xterm/addon-web-links`
- **Transport**: WebSocket (`ws://` or `wss://`), one connection per terminal tab

## Installation

```bash
# Backend
pnpm --filter @workspace/api-server add node-pty ws
pnpm --filter @workspace/api-server add -D @types/ws

# Frontend  
pnpm --filter @workspace/olympus-terminal add @xterm/xterm @xterm/addon-fit @xterm/addon-web-links
```

**Note**: `node-pty` requires native compilation. It works in the Replit environment without extra config.

## Backend — WebSocket PTY Server

Add to Express server setup (NOT as a route, but on the http.Server `upgrade` event):

```typescript
import { WebSocketServer, WebSocket } from "ws";
import * as pty from "node-pty";
import { IncomingMessage } from "http";

export function attachPtyWebSocket(server: import("http").Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req: IncomingMessage, socket, head) => {
    const pathname = new URL(req.url ?? "", `http://localhost`).pathname;
    if (pathname.endsWith("/olympus/pty")) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", (ws: WebSocket) => {
    const shell = process.env.SHELL ?? (process.platform === "win32" ? "cmd.exe" : "bash");
    const ptyProcess = pty.spawn(shell, [], {
      name: "xterm-256color",
      cols: 80,
      rows: 24,
      cwd: process.env.HOME ?? "/",
      env: { ...process.env, TERM: "xterm-256color" },
    });

    ptyProcess.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
    });

    ws.on("message", (msg: Buffer | string) => {
      try {
        const text = msg.toString();
        // Check for resize message
        const parsed = JSON.parse(text);
        if (parsed.type === "resize" && parsed.cols && parsed.rows) {
          ptyProcess.resize(parsed.cols, parsed.rows);
          return;
        }
      } catch {
        // Not JSON — treat as raw terminal input
      }
      ptyProcess.write(msg.toString());
    });

    ws.on("close", () => ptyProcess.kill());
    ptyProcess.onExit(() => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    });
  });
}
```

Call this from server startup:
```typescript
const server = app.listen(PORT, () => { ... });
attachPtyWebSocket(server);
```

## Frontend — xterm.js Component

```typescript
import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import "@xterm/xterm/css/xterm.css";

// Nord theme for xterm
const NORD_THEME = {
  background: "#2E3440",
  foreground: "#D8DEE9",
  cursor: "#88C0D0",
  cursorAccent: "#2E3440",
  black: "#3B4252",
  brightBlack: "#4C566A",
  red: "#BF616A",
  brightRed: "#BF616A",
  green: "#A3BE8C",
  brightGreen: "#A3BE8C",
  yellow: "#EBCB8B",
  brightYellow: "#EBCB8B",
  blue: "#81A1C1",
  brightBlue: "#88C0D0",
  magenta: "#B48EAD",
  brightMagenta: "#B48EAD",
  cyan: "#8FBCBB",
  brightCyan: "#88C0D0",
  white: "#E5E9F0",
  brightWhite: "#ECEFF4",
};

export function TerminalPane({ wsUrl }: { wsUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new Terminal({
      theme: NORD_THEME,
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 13,
      lineHeight: 1.4,
      cursorBlink: true,
      cursorStyle: "block",
      allowTransparency: false,
      scrollback: 5000,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.open(containerRef.current);
    fitAddon.fit();
    termRef.current = term;

    // Connect WebSocket
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (e) => term.write(e.data);
    ws.onclose = () => term.write("\r\n\x1b[31m[disconnected]\x1b[0m\r\n");
    ws.onerror = () => term.write("\r\n\x1b[31m[connection error]\x1b[0m\r\n");

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
    });

    // Resize observer
    const ro = new ResizeObserver(() => {
      fitAddon.fit();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      ws.close();
      term.dispose();
    };
  }, [wsUrl]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
```

## WebSocket URL Construction

```typescript
const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/olympus/pty`;
```

## Key Points

- One PTY process per WebSocket connection — kill on close
- `node-pty` requires `SHELL` env var or defaults to `bash`/`sh`
- The `upgrade` event path must match your routing prefix
- Always import `@xterm/xterm/css/xterm.css` for proper rendering
- `FitAddon.fit()` must be called after the terminal is opened AND after resize
- Use `ResizeObserver` (not window resize) to detect container size changes
- Resize events sent as JSON: `{type:"resize",cols:N,rows:N}`
- All other messages are raw terminal input (strings)
