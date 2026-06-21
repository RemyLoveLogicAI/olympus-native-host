# Instrumentation Plan: OSC 133 Telemetry Bridge

## Objective
Enable non-blocking telemetry from the terminal surfaces to the Olympus Oracle Feed using the existing OSC 133 semantic shell marking infrastructure, ensuring zero latency impact on the underlying PTY loop.

## Architecture
- **Hook Integration**:
  - `preexec`: Inject OSC 133 sequences to mark command initiation (intent extraction).
  - `precmd`: Inject OSC 133 sequences to mark command execution completion (context capture).
- **Sidecar Interface**:
  - Unix Domain Socket (UDS) for low-latency telemetry transport from the zsh/bash hook to the Olympus Kernel background agent.
  - Asynchronous writing: Hooks utilize `echo` to the socket in non-blocking mode or buffer to local shared memory.

## Implementation Steps
1. **Hook Injection**: Update `~/.zshrc` or global shell profile to integrate `precmd` and `preexec` logic.
2. **UDS Listener**: Implement a background Node/Bun listener (in `src/hooks/telemetry-sync.ts`) to ingest OSC 133 data and dispatch to the `Oracle Feed`.
3. **Audit Verification**: `AuditSentinel` validates that shell latency remains within 1ms during sequence injection.

## Verification
- Test command intent extraction through `preexec`.
- Test surface update latency in the Oracle Feed.
