---
name: node-pty esbuild setup
description: How to make node-pty work in an esbuild-bundled Node.js server on Replit
---

## Rule
`node-pty` and `ws` must be listed in the `external` array in `build.mjs` (esbuild config). Without this, esbuild bundles their JS and `__dirname` resolves to `dist/` instead of `node_modules/`, so the native `.node` binary cannot be found at runtime.

**Why:** node-pty loads its native binary (`build/Release/pty.node`) using `path.join(__dirname, ...)`. When esbuild bundles it, `__dirname` is the output directory — the binary isn't there.

**How to apply:** In `artifacts/api-server/build.mjs`, the `external` array must include `"node-pty"` and `"ws"`. Example:
```js
external: ["node-pty", "ws", ...]
```

## Native binary compilation
pnpm blocks build scripts by default. If `node-pty` native binary is missing (`build/Release/pty.node`):
1. `cd node_modules/.pnpm/node-pty@<version>/node_modules/node-pty && npx node-gyp rebuild`
2. Add to root `package.json`: `"pnpm": { "onlyBuiltDependencies": ["node-pty", ...] }`

## xterm.js options (v5)
These ITerminalOptions do NOT exist in xterm v5 and cause TS errors — remove them:
- `fastScrollModifier`, `fastScrollSensitivity`
- `smoothScrollDuration`
- `scrollOnUserInput`
- `windowsPty`
- `minimumContrastRatio`
- `overviewRulerWidth` (correct name: `overviewRuler`)

## WS URL for PTY
The WebSocket URL from the Vite frontend must NOT use `BASE_URL` prefix. Correct pattern:
```ts
const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
const wsUrl = `${wsProto}//${window.location.host}/api/olympus/pty`;
```
BASE_URL = `/olympus-terminal/` — the PTY endpoint lives at `/api/olympus/pty`, not under the terminal prefix.
