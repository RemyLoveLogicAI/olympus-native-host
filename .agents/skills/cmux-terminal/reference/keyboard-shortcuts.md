# cmux Keyboard Shortcuts (defaults)

Every cmux-owned shortcut is rebindable in Settings or `~/.config/cmux/cmux.json`, including **two-step chords**. Terminal keybindings themselves are read from the Ghostty config (`~/.config/ghostty/config`).

## Chord config

```json
{ "shortcuts": { "bindings": {
  "newSurface": ["ctrl+b", "c"],
  "showNotifications": ["ctrl+b", "i"],
  "toggleSidebar": "cmd+b",
  "toggleFileExplorer": "cmd+opt+b",
  "splitRight": "",
  "commandPalettePrevious": null
}}}
```
String = one-step; two-item array = chord (prefix, then key). Unbind with `null`, `""`, `"none"`, `"clear"`, `"unbound"`, or `"disabled"`.

## App / window

| Action | Shortcut |
| --- | --- |
| Settings | `⌘,` |
| Reload configuration | `⌘⇧,` |
| Show/hide all cmux windows (system-wide) | `⌃⌥⌘.` |
| Global search (system-wide) | `⌥⌘F` |
| Command palette | `⌘⇧P` |
| Command palette next / prev (when open) | `⌃N` / `⌃P` |
| New window | `⌘⇧N` |
| Close window | `⌃⌘W` |
| Toggle full screen | `⌃⌘F` |
| Reopen previous session | `⌘⇧O` |
| Quit | `⌘Q` |

## Workspaces (sidebar)

| Action | Shortcut |
| --- | --- |
| Toggle left sidebar | `⌘B` |
| Toggle right sidebar | `⌘⌥B` |
| New workspace | `⌘N` |
| New browser workspace | `⌥⌘N` |
| Open folder | `⌘O` |
| Go to workspace (switcher) | `⌘P` |
| Next / Prev workspace | `⌃⌘]` / `⌃⌘[` |
| Focus back / forward | `⌘[` / `⌘]` |
| Select workspace 1…9 | `⌘1…9` |
| Rename workspace | `⌘⇧R` |
| Edit workspace description | `⌥⌘E` |
| Close workspace | `⌘⇧W` |

## Surfaces (tabs inside a pane)

| Action | Shortcut |
| --- | --- |
| New surface | `⌘T` |
| Next / Prev surface | `⌘⇧]` / `⌘⇧[` |
| Select surface 1…9 | `⌃1…9` |
| Rename tab | `⌘R` |
| Close tab | `⌘W` |
| Close other tabs in pane | `⌥⌘T` |
| Reopen last closed | `⌘⇧T` |
| Toggle copy mode | `⌘⇧M` |
| Clear screen (keep scrollback) | `⌘⇧K` |
| Switch focus terminal ↔ TextBox | `⌘⇧A` |

## Split panes

| Action | Shortcut |
| --- | --- |
| Focus pane left/right/up/down | `⌥⌘←/→/↑/↓` |
| Split right | `⌘D` |
| Split down | `⌘⇧D` |
| Split browser right / down | `⌥⌘D` / `⌥⌘⇧D` |
| Toggle pane zoom | `⌘⇧↩` |
| Equalize split sizes | `⌃⌘=` |

## Canvas (freeform infinite 2D pane layout)

| Action | Shortcut |
| --- | --- |
| Toggle canvas layout | `⌃⌘C` |
| Reveal focused pane | `⌃⌘R` |
| Toggle overview zoom | `⌃⌘O` |
| Zoom in / out / actual | `⌥⌘=` / `⌥⌘-` / `⌥⌘0` |
| Tidy panes into grid | `⌃` (chord) |

## Notes for a web port

Browsers reserve many `⌘`/`⌃` combos, so a web terminal OS typically remaps to `Ctrl+K` (palette), `Ctrl+\`` (terminal), etc. The important thing is *coverage of the action set*: palette, workspace switch, new/next/prev surface, the four split-focus directions, split right/down, zoom, and notification panel. Match capabilities, not exact keys.
