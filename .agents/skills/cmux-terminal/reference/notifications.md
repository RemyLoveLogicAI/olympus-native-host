# cmux Notifications

cmux's notification system is the feature that justifies its existence: when one of N parallel agents needs you, the right pane glows and the sidebar tells you why.

## Lifecycle

1. **Received** — appears in panel; desktop alert fires (unless suppressed).
2. **Unread** — badge shown on the workspace tab.
3. **Read** — cleared when you view that workspace.
4. **Cleared** — removed from panel.

## Suppression (desktop alert is silenced when)

- The cmux window is focused, OR
- The specific workspace sending it is active, OR
- The notification panel is open.

This "don't nag me about the thing I'm already looking at" logic is essential to copy in any port.

## Notification panel

- `⌘⇧I` opens the notification panel; click an entry to jump to its workspace.
- `⌘⇧U` jumps directly to the workspace with the most recent unread notification.

## Visual signals

- **Notification rings** around panes.
- **Unread badges** in the sidebar.
- A **notification popover**.
- A **macOS desktop notification**.

## How notifications are fired

### OSC escape sequences (automatic, from any process)

cmux parses standard terminal escape sequences out of the PTY stream:

**OSC 777 (rxvt, simple — title + body):**
```
printf '\e]777;notify;My Title;Message body here\a'
```
```bash
notify_osc777() { printf '\e]777;notify;%s;%s\a' "$1" "$2"; }
notify_osc777 "Build Complete" "All tests passed"
```

**OSC 99 (Kitty, rich — supports subtitle/options).**

**OSC 9 (iTerm-style simple notification).**

> For a web port: a `node-pty` backend can scan the data stream for `\e]777;notify;…\a` (and OSC 9/99) and forward a structured notification event to the frontend, which then flashes the pane border + badges the tab. This is exactly how to make agent CLIs light up panes without app-specific integration.

### CLI

```
cmux notify --title "Task Complete" --body "Your build finished"
cmux notify --title "Claude Code" --subtitle "Waiting" --body "Agent needs input"
```

## Custom command (Settings > App > Notification Command)

Runs `/bin/sh -c <cmd>` on every scheduled notification, with env vars:

| Var | Meaning |
| --- | --- |
| `CMUX_NOTIFICATION_TITLE` | title (workspace/app name) |
| `CMUX_NOTIFICATION_SUBTITLE` | subtitle |
| `CMUX_NOTIFICATION_BODY` | body |

Examples: `say "$CMUX_NOTIFICATION_TITLE"` (TTS), `afplay /path/sound.aiff`, append to a log.

## Notification hooks (`cmux.json`)

Hooks receive every notification policy as JSON on stdin and return JSON on stdout, so they can filter banners, keep/skip sidebar history, run sounds, or stop later hooks. Off by default.

```json
{ "notifications": { "hooks": [
  { "id": "quiet-docs", "command": "sed 's/\"desktop\":true/\"desktop\":false/'", "timeoutSeconds": 20 }
] } }
```

Hook input carries `notification` (`workspaceId, surfaceId, title, subtitle, body`), `context` (`cwd, configPath, hookId, appFocused, focusedPanel`), and `effects` (`record, markUnread, reorderWorkspace, desktop, sound, command, paneFlash`). Hooks inherit from global `~/.config/cmux/cmux.json` and project `.cmux/cmux.json`; `notifications.hooksMode: "replace"` ignores inherited hooks. Invalid/timed-out hooks fall back to default behavior.

## Auditing a port

A "cmux-class" notification system needs, at minimum: (1) per-pane visual ring/flash, (2) per-tab unread badge, (3) a notification center/panel, (4) suppression when the source is already focused, and (5) **OSC sequence parsing** so unmodified agent CLIs can trigger it. Desktop (Web Notifications API in a browser) is a bonus.
