# cmux CLI + Socket API

cmux exposes the **same command set** through two interfaces: a `cmux` CLI tool and a Unix domain socket. Every command works through both.

## Socket

| Build | Path |
| --- | --- |
| Release | `/tmp/cmux.sock` |
| Debug | `/tmp/cmux-debug.sock` |
| Tagged debug | `/tmp/cmux-debug-<tag>.sock` |

Override with `CMUX_SOCKET_PATH`. Send **one newline-terminated JSON request per call**, using `method` + `params`:

```
{"id":"req-1","method":"workspace.list","params":{}}
// Response:
{"id":"req-1","ok":true,"result":{"workspaces":[...]}}
```

Legacy v1 payloads like `{"command":"..."}` are NOT supported — always `method`/`params`.

## Access modes

| Mode | Description | Enable |
| --- | --- | --- |
| Off | Socket disabled | Settings UI / `CMUX_SOCKET_MODE=off` |
| cmux processes only (default) | Only processes spawned inside cmux terminals may connect (ancestry check) | Settings UI |
| allowAll | Any local process may connect | `CMUX_SOCKET_MODE=allowAll` (env only) |

On shared machines use Off or "cmux processes only".

## CLI options / flags

| Flag | Description |
| --- | --- |
| `--socket PATH` | Custom socket path |
| `--json` | JSON output |
| `--window ID` | Target a window |
| `--workspace ID` | Target a workspace |
| `--surface ID` | Target a surface |
| `--id-format refs\|uuids\|both` | Identifier format in JSON output |

## Workspace commands

| CLI | Socket method |
| --- | --- |
| `cmux list-workspaces [--json]` | `workspace.list` |
| `cmux new-workspace` | `workspace.create` |
| `cmux select-workspace --workspace <id>` | `workspace.select` `{workspace_id}` |
| `cmux current-workspace [--json]` | `workspace.current` |
| `cmux close-workspace --workspace <id>` | `workspace.close` `{workspace_id}` |

## Split commands

Directions: `left`, `right`, `up`, `down`.

| CLI | Socket method |
| --- | --- |
| `cmux new-split right` / `down` / `left` / `up` | `surface.split` `{direction}` |
| `cmux list-surfaces [--json]` | `surface.list` |
| `cmux focus-surface --surface <id>` | `surface.focus` `{surface_id}` |

## Input commands

Keys for `send-key`: `enter, tab, escape, backspace, delete, up, down, left, right`.

| CLI | Socket method |
| --- | --- |
| `cmux send "echo hello\n"` | `surface.send_text` `{text}` |
| `cmux send-key enter` | `surface.send_key` `{key}` |
| `cmux send-surface --surface <id> "cmd"` | `surface.send_text` `{surface_id,text}` |
| `cmux send-key-surface --surface <id> enter` | `surface.send_key` `{surface_id,key}` |

## Notification commands

| CLI | Notes |
| --- | --- |
| `cmux notify --title "T" --body "B"` | Fire a notification |
| `cmux notify --title "T" --subtitle "S" --body "B"` | With subtitle |

## Key takeaway for a web port

To be "cmux-scriptable," a web terminal OS needs an equivalent control channel where an external/agent process can: list/create/select/close workspaces, split panes, list/focus surfaces, send text + keypresses to a specific surface by id, and fire notifications. In a browser stack this is a control WebSocket or REST endpoint that addresses sessions/surfaces by id — mirror these method names and params to stay conceptually compatible.
