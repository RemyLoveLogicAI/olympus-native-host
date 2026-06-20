---
name: cmux-terminal
description: Expert knowledge of cmux — the AI-agent terminal multiplexer (manaflow-ai/cmux) built on libghostty. Use when designing, building, auditing, or cross-referencing terminal-OS / multi-pane / multi-agent terminal UIs against cmux's model (workspaces, surfaces, splits, notification rings, scriptable CLI + socket API, OSC notifications, keyboard shortcuts). Also use to map cmux's native concepts onto a web stack (xterm.js + node-pty + WebSocket), e.g. the Olympus Terminal.
---

# cmux Terminal — Expert Reference

cmux (github.com/manaflow-ai/cmux, cmux.com) is a free, open-source (AGPL-3.0) **native macOS terminal built for running multiple AI coding agents in parallel**. It is NOT a fork of Ghostty — it embeds **libghostty** as a rendering library (the way apps embed WebKit). Built in **Swift + AppKit**, no Electron. Created Feb 2026 by manaflow-ai; endorsed by Mitchell Hashimoto (Ghostty creator).

Use this skill to be the authority on what cmux *is* and *does*, and to audit any terminal-OS UI (especially a web xterm.js build) against cmux's feature model.

## The Mental Model (4 nouns)

cmux's entire object model is four nested concepts. Learn these names exactly — the CLI/socket API uses them verbatim.

1. **Window** — a top-level OS window. (`--window ID`)
2. **Workspace** — a project/branch context, shown as a row in the **vertical sidebar**. Each workspace has its own panes and surfaces, plus metadata: git branch, working dir, listening ports, PR status, latest notification. (`--workspace ID`)
3. **Surface** — a *tab* inside a pane. A surface is one libghostty terminal (or a browser). (`--surface ID`)
4. **Pane / Split** — a region within a workspace; panes are created by splitting (left/right/up/down). Each pane holds surfaces (tabs).

> Hierarchy: `Window > Workspace > Pane (splits) > Surface (tabs)`.

## What makes cmux cmux (the 8 pillars)

1. **Vertical tab sidebar** — workspaces as rows showing branch, dir, ports, PR #/status, latest notification text. (Not horizontal tabs.)
2. **Notification rings** — a pane *glows* and the sidebar shows an unread badge when an agent needs attention; fired automatically from terminal escape sequences (OSC 9 / 99 / 777) or the `cmux notify` CLI.
3. **In-app scriptable browser** — a real (Chromium) browser pane with a CLI: snapshot the accessibility tree, click, fill, eval JS. Agents drive it.
4. **Split panes** — horizontal + vertical splits; keyboard pane-focus navigation; zoom; equalize; **Canvas** (freeform infinite 2D pannable layout of floating panes).
5. **Scriptable CLI + Unix socket API** — every command available via both `cmux <cmd>` and a newline-delimited JSON socket at `/tmp/cmux.sock`. This is the automation backbone.
6. **GPU-accelerated rendering** — libghostty; smooth, low-RAM, native.
7. **Custom commands & config** — project `cmux.json` / `.cmux/cmux.json` defines custom palette commands, keybindings (incl. two-step chords), notification hooks.
8. **Agent integrations** — session resume + hooks for Claude Code, Codex, Gemini, OpenCode, Cursor CLI, Amp, etc.; `cmux hooks setup`.

## The web-stack mapping (cmux native → Olympus/xterm.js)

cmux is native Swift/libghostty. A browser terminal OS cannot embed libghostty; it uses **xterm.js + node-pty + WebSocket** (the same pattern wmux, the Windows port, uses with ConPTY). Map concepts like this:

| cmux concept | Native impl | Web equivalent to build |
| --- | --- | --- |
| Surface (terminal) | libghostty `ghostty_surface_t` | `xterm.js` Terminal + WebGL addon |
| PTY backend | spawned process | `node-pty` over a `ws` WebSocket |
| Socket API `/tmp/cmux.sock` | Unix domain socket | a control WebSocket / REST channel keyed by session id |
| Split panes | Bonsplit layout | recursive split-pane React layout (resizable) |
| Workspace sidebar | AppKit sidebar | a sidebar of contexts with branch/port/status |
| Notification rings | AppKit + OSC parse | parse OSC 9/777/99 from the PTY stream, flash the pane border, badge the tab |
| Canvas freeform | native canvas | pannable/zoomable pane container |
| GPU render | libghostty GPU | `@xterm/addon-webgl` (canvas fallback) |

**Auditing rule:** a web terminal OS does not need to *be* cmux, but to claim "cmux-class" it should reproduce the *capabilities* — multiple surfaces, splits, a sidebar of workspaces, a scriptable control channel, and notification rings driven by OSC sequences. See `reference/audit-checklist.md`.

## Reference files (read the one you need)

- `reference/cli-socket-api.md` — full CLI + Unix-socket JSON API (workspace/surface/split/input/notify commands, access modes, flags).
- `reference/notifications.md` — notification lifecycle, suppression rules, OSC 9/99/777 escape sequences, custom command env vars, `cmux.json` hooks.
- `reference/keyboard-shortcuts.md` — default keybindings (app, workspaces, surfaces, splits, canvas) + chord config.
- `reference/architecture.md` — libghostty/Bonsplit/socket internals, wmux two-process model, xterm.js layered architecture & addons, the xterm.js+node-pty integration pattern.
- `reference/audit-checklist.md` — capability checklist to cross-reference any terminal-OS build against cmux.

## When auditing the Olympus Terminal specifically

The Olympus Terminal (this repo, `artifacts/olympus-terminal`) is a **web** psyche-OS that layers a mythic agent civilization on top of a cmux-style surface model. The concept doc (`attached_assets/Pasted--Supercharged-*.txt`, "OlympusTerminal — cmux/libghostty Spawn-Spread Harness") defines Olympus-specific extensions on top of cmux: the **Spawn-Spread** cinematic boot, **god/mortal/stream/council surface types**, the **/pray** interface, **pantheon/focus/council layouts**, **Olympian notifications**, and the **`olympus` CLI**. When the user asks "what's missing," compare the build against BOTH (a) cmux's 8 pillars/capabilities here, and (b) those Olympus-specific extensions. Report each item as PRESENT (file path) or ABSENT, and group gaps by effort.
