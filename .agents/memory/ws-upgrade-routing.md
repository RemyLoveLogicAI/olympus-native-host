---
name: WS upgrade routing in api-server
description: How to safely add WebSocket endpoints to the multi-WS Express server without double-claiming sockets.
---

# WebSocket upgrade routing (api-server)

The Express HTTP server has **multiple independent `server.on('upgrade')` listeners**
(one per WS endpoint: `/olympus/pty`, `/olympus/spatial-ws`, `/olympus/notifications`,
`/olympus/control`). Every listener fires for every upgrade and independently decides
whether to call `wss.handleUpgrade()`.

**Rule:** each upgrade listener MUST match on the *parsed pathname* with a **distinct
`endsWith` suffix** — never a raw-`req.url` `includes()` match.

**Why:** `req.url.includes('/olympus/spatial-ws')` is greedy. A crafted path like
`/x/olympus/spatial-ws/olympus/notifications` satisfied BOTH the spatial (`includes`)
and notifications (`endsWith`) listeners, so two listeners called `handleUpgrade()` on
the *same socket*. The `ws` lib throws on the second call → uncaught exception →
process-crash DoS. The notifications WS is unauthenticated, so this was reachable even
in production, independent of the control-channel token gate.

**How to apply:** When adding a new WS endpoint, parse `new URL(req.url, 'http://localhost').pathname`
and gate on a unique suffix via `endsWith`. Because a string has exactly one ending,
distinct suffixes guarantee at most one listener claims any socket. Verify by connecting
to crafted overlapping paths and confirming the server stays alive (no double-upgrade).
