# cmux Capability Audit Checklist

Use this to cross-reference any terminal-OS build against cmux. Mark each PRESENT (with file path) or ABSENT, then group gaps by effort. A web build does not need to *be* cmux — it needs the *capabilities*.

## A. Terminal core (xterm.js layer)
- [ ] Real PTY (node-pty) over WebSocket — not a fake/echo terminal
- [ ] WebGL renderer with Canvas fallback
- [ ] FitAddon + ResizeObserver → PTY resize protocol (`{type:resize,cols,rows}`)
- [ ] Search addon (find in scrollback)
- [ ] Clipboard (copy selection, paste)
- [ ] Unicode11 / wide-glyph handling
- [ ] WebLinks (clickable URLs)
- [ ] Generous scrollback
- [ ] Reconnect on socket drop

## B. Multiplexing (the "mux" in cmux)
- [ ] **Multiple surfaces (tabs)** within a pane, addressable by id
- [ ] **Split panes** — horizontal + vertical, resizable
- [ ] Pane focus navigation (4 directions), zoom, equalize
- [ ] **Workspaces** — multiple project/branch contexts, switchable
- [ ] Workspace **sidebar** showing branch / cwd / ports / PR / latest notification
- [ ] (Stretch) Canvas freeform infinite pane layout
- [ ] Multiple concurrent PTY sessions on the backend (one per surface)

## C. Notifications (the killer feature)
- [ ] Per-pane visual ring/flash when a process needs attention
- [ ] Per-tab/workspace unread badge
- [ ] Notification center/panel + jump-to-source
- [ ] **OSC 9 / 99 / 777 parsing** from the PTY stream (so unmodified agent CLIs fire it)
- [ ] Suppression when the source is already focused
- [ ] (Stretch) Desktop notifications (Web Notifications API)

## D. Scriptability (the automation backbone)
- [ ] Control channel (socket/WebSocket/REST) addressing workspaces & surfaces by id
- [ ] list/create/select/close workspace
- [ ] split / list-surfaces / focus-surface
- [ ] send text + send keypress to a specific surface
- [ ] fire a notification programmatically
- [ ] (Stretch) embedded scriptable browser pane

## E. UX shell
- [ ] Command palette (fuzzy)
- [ ] Keyboard shortcuts covering: palette, workspace switch, new/next/prev surface, 4-way pane focus, split right/down, zoom, notification panel
- [ ] Custom commands / project config (`cmux.json` analog)
- [ ] Theme/font config

## F. Olympus-specific extensions (only when auditing Olympus)
- [ ] Spawn-Spread cinematic boot (12-step pantheon awakening)
- [ ] Surface types: God / Mortal / Stream / Council
- [ ] All 9 god panels as **live deliberation feeds** (not static lists)
- [ ] Dream panel (Hypnos/Morpheus) with live consolidation graph
- [ ] Hades memory map (namespaces, counts, taint, tombstones)
- [ ] Ares war room (adversarial sim status)
- [ ] Council overlay (all gods voting on a proposal)
- [ ] /pray interface to address gods directly
- [ ] Cross-god messaging visible across panels simultaneously
- [ ] Layout variants: pantheon / focus / council
- [ ] Olympian notifications (decree issued, dream complete, council convening, forget receipt, adversarial alert, prayer received)
- [ ] `olympus` CLI surface (spawn/pray/invoke/memory/session/status)

## Reporting format
Group findings as: **Strong (present & solid)**, **Partial (exists but shallow)**, **Missing (absent)**. For each gap give: what cmux does, what's here now, and rough effort (S/M/L).
