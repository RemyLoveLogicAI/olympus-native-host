# Instrumentation Plan: OSC 133 Semantic Bridge

## Objective
Implement non-blocking, PTY-transparent telemetry using Zsh OSC 133 semantic markers to capture command lifecycle data (intent, status, directory) for the Oracle Feed without impacting rendering or performance.

## Design
- **Integration Point:** Zsh `precmd` and `preexec` hooks.
- **Telemetry Mechanism:**
    - `preexec`: Capture command intent via OSC 133;C (command start).
    - `precmd`: Capture status and exit code via OSC 133;D (command end) and working directory updates.
- **Transport:** Emit status updates to an out-of-band Unix Domain Socket (UDS) established by the Pantheon runtime, ensuring zero interference with STDOUT/STDERR.
- **PTY Performance:** Use `builtin print -nu $_ghostty_fd` as established in existing cmux/ghostty shell integration to ensure output remains isolated from terminal rendering.

## Implementation Steps
1. **Registry:** Define UDS path in `~/.cmux/telemetry.sock`.
2. **Instrumentation Hook:** Inject telemetry functions into `cmux-zsh-integration.zsh`.
3. **Buffer Management:** Use an asynchronous telemetry buffer to prevent blocking the shell write loop.
4. **Hera-Gate Review:** All injected OSC 133 hooks will be wrapped in Hera-Gate pre-render guards.

## Fidelity Audit (AuditSentinel)
- Verify OSC 133 markers are correctly stripped by terminal emulators (Ghostty/cmux).
- Confirm zero latency overhead for command execution under load.
- Ensure telemetry parity between `precmd` status and Hades Vault state records.
