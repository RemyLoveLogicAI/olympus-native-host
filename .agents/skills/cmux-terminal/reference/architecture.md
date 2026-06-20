# cmux Architecture (and the web-port equivalent)

## cmux native internals

- **Rendering:** **libghostty** (the GPU-accelerated emulation core of Ghostty) embedded as a library — not a fork. Reads your existing Ghostty config for theme/font/colors. GPU-accelerated, low-RAM, native — explicitly rejects Electron's footprint.
- **Layout engine: Bonsplit** — manages tabs/panes/splits, smooth animations, drag-and-drop reordering, and the freeform Canvas.
- **IPC: Unix domain socket** — the high-speed channel powering the CLI→GUI control system (`/tmp/cmux.sock`). See `cli-socket-api.md`.
- **App shell:** Swift + AppKit, macOS 14+, Apple Silicon or Intel. Auto-updates via Sparkle.
- **Philosophy:** "a primitive, not a solution." cmux gives terminal + browser + notifications + workspaces + splits + tabs + a CLI; what you build on top is yours.

## wmux — the Windows port (the reference web/Electron mapping)

wmux ports cmux to Windows on a fundamentally different stack, and is the best blueprint for any non-native build:

- **Two-process Electron model:**
  - **Main process:** PTY spawning (**node-pty / ConPTY**), named-pipe server (the socket equivalent), CDP browser bridge, port scanning, git/PR polling, notifications, session persistence, multi-window lifecycle.
  - **Renderer process:** React + Zustand, **xterm.js (WebGL)**, recursive split-pane layout, sidebar.
- **Source layout:** `src/main/`, `src/renderer/`, `src/preload/` (contextBridge), `src/cli/`, `src/shared/`, `shell-integration/`.
- **Renderer lesson:** xterm.js **Canvas renderer is deprecated** and mispaints rows under load with wide CJK glyphs. Use the **WebGL renderer** (same engine as the VS Code terminal). Attach the GPU context only while a pane is on screen and release it when hidden, so Chromium's per-process WebGL context limit is never hit. Keep Canvas as an automatic fallback when WebGL is unavailable or the GPU resets.

## xterm.js architecture (the web rendering library)

- Browser terminal emulator implementing **VT100/VT220/xterm** emulation. Used by VS Code, Hyper, Theia, Proxmox.
- **Layered modules** (VS Code-style): `common` (browser or Node, zero deps), `browser` (DOM API), `headless`.
- **Service-oriented core with dependency injection** — modular, decoupled, testable; event-based communication between services.
- **Multiple rendering backends** via the `IRenderer` abstraction: **DOM, Canvas, WebGL**.
- **Performance:** WriteBuffer for async processing, render debouncing, optional GPU acceleration.
- **Addon system:** separate `@xterm/addon-*` packages declaring a peer dep on `@xterm/xterm`. Common addons: WebGL, Search, Fit, WebLinks, Clipboard, Unicode11, Image, Serialize, Ligatures.
- **Frontend-only** — pair with **node-pty** for a real shell process.

## Canonical xterm.js + node-pty integration

```bash
npm install @xterm/xterm @xterm/addon-webgl node-pty ws
```

```js
// renderer (browser)
import { Terminal } from '@xterm/xterm';
import { WebglAddon } from '@xterm/addon-webgl';
const term = new Terminal({ cursorBlink: true, fontSize: 14 });
term.open(document.getElementById('terminal'));
term.loadAddon(new WebglAddon());
const ws = new WebSocket('ws://localhost:3000');
ws.onmessage = (e) => term.write(e.data);
term.onData((data) => ws.send(data));
```

```js
// backend (Node)
import * as pty from 'node-pty';
import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 3000 });
wss.on('connection', (ws) => {
  const shell = pty.spawn(process.env.SHELL || 'bash', [], { cols: 80, rows: 24, cwd: process.env.HOME, env: process.env });
  shell.onData((d) => ws.send(d));
  ws.on('message', (m) => shell.write(m.toString()));
  ws.on('close', () => shell.kill());
});
```

Resize protocol: send `{type:"resize", cols, rows}` from the client, call `shell.resize(cols, rows)` on the server. This is the same fundamental pattern cmux/wmux use (ConPTY on Windows instead of node-pty).

## node-pty + esbuild gotcha (this repo)

When bundling a node server with esbuild, `node-pty` and `ws` MUST be in the esbuild `external` list — otherwise esbuild bundles node-pty's JS, `__dirname` resolves to `dist/`, and the native `build/Release/pty.node` binary can't be found at runtime. pnpm also blocks the native build by default; add `node-pty` to `pnpm.onlyBuiltDependencies` and run `node-gyp rebuild` if the binary is missing.
