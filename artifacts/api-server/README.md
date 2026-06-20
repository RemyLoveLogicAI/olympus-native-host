# @workspace/api-server

Express API server for the Olympus Terminal. Bundled with esbuild to
`dist/index.mjs` and run with `pnpm --filter @workspace/api-server run dev`.

It also hosts the **Olympus control + notification spine**: a scriptable
control channel, a typed notification event stream, terminal OSC notification
parsing, the `olympus` CLI, and outbound Slack alerts for high-signal events.

## WebSocket endpoints

| Path | Purpose |
| --- | --- |
| `/api/olympus/pty` | Interactive PTY (existing). `?announce=1` opts in to a `session.created` id frame. |
| `/api/olympus/notifications` | Olympian notification event stream (broadcast + replay of recent items). |
| `/api/olympus/control` | JSON-RPC control channel (`{id, method, params}` → `{id, ok, result|error}`). |

### Notification taxonomy

Notifications broadcast on `/api/olympus/notifications` have the shape:

```ts
{
  id, timestamp,
  category: "olympian" | "control" | "terminal",
  type: "decree_issued" | "dream_complete" | "dream_invoked" | "council_convening"
      | "forget_receipt" | "adversarial_alert" | "prayer_received"
      | "terminal_osc" | "session_focus" | "custom",
  title, body,
  god: string | null,
  severity: "info" | "high" | "critical",
  sessionId: string | null,
  data?: Record<string, unknown>,
}
```

On connect the server first sends `{ type: "replay", notifications: [...] }` with
the most recent items, then streams individual notifications.

High-signal types (`decree_issued`, `council_convening`, `adversarial_alert`,
`dream_complete`) and any `critical` notification are also posted to Slack.

### Terminal OSC notifications

PTY output is scanned (observationally — raw bytes are forwarded unchanged) for
OSC notification sequences, which become `terminal_osc` notifications:

- `OSC 9`  — `printf '\e]9;Build finished\a'`
- `OSC 777` — `printf '\e]777;notify;Title;Body\a'`
- `OSC 99` — Kitty rich notifications (best-effort)

## REST control surface (`/api/olympus/control/*`)

| Method & path | Action |
| --- | --- |
| `GET  /sessions` | List active PTY sessions |
| `POST /sessions/:id/focus` | Request UI focus for a session |
| `POST /sessions/:id/send-text` `{text}` | Type text into a session |
| `POST /sessions/:id/send-key` `{key}` | Send a key (`enter`, `ctrl+c`, `up`, `f5`, …) |
| `POST /notify` `{title, body, god?, severity?}` | Emit a custom notification |
| `POST /council` `{topic?, gods?}` | Emit a `council_convening` notification |
| `POST /dream` `{scenario?}` | Emit a `dream_invoked` notification |
| `POST /memory/forget` `{decreeId}` | Revoke a decree + emit `forget_receipt` |

### Security gate

Control endpoints write into a **live shell** — treat them as remote code
execution. They are gated:

- Disabled unless `NODE_ENV !== "production"` **or** `OLYMPUS_CONTROL_ENABLED=true`.
- If `OLYMPUS_CONTROL_TOKEN` is set, callers must present it via the
  `X-Olympus-Token` header (REST) or `?token=` query param (WebSocket).

## `olympus` CLI

Zero-dependency Node CLI at `bin/olympus.mjs` (exposed as the `olympus` bin).

```bash
# Defaults to http://localhost:8080/api — override with OLYMPUS_API_URL
export OLYMPUS_API_URL="http://localhost:8080/api"
export OLYMPUS_CONTROL_TOKEN="…"   # only if the server requires a token

node artifacts/api-server/bin/olympus.mjs help

olympus pray "approve the migration decree" --god zeus
olympus invoke dream "what if the forge queue doubles?"
olympus council "Q3 architecture" --gods zeus,athena,hephaestus
olympus status
olympus notify --title "Deploy" --body "v2 is live" --severity high
olympus memory show --limit 20
olympus memory forget dcr-123
olympus sessions
olympus focus sess-abc
olympus send sess-abc "ls -la"
olympus send-key sess-abc enter
```

Add `--json` to any command for raw JSON output. Commands exit non-zero on error.

## Slack alerts

High-signal notifications are posted to Slack when the Slack connector is
authorized **and** `SLACK_CHANNEL_ID` names a destination channel. When either
is missing, a single clear warning is logged (no per-event spam) and posting is
skipped.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Port to listen on (required). |
| `OLYMPUS_CONTROL_ENABLED` | Set `true` to allow the control channel in production. |
| `OLYMPUS_CONTROL_TOKEN` | Optional shared secret required on every control call. |
| `SLACK_CHANNEL_ID` | Slack channel to post high-signal alerts to. |
| `OLYMPUS_API_URL` | (CLI) Base URL of the API. Default `http://localhost:8080/api`. |
