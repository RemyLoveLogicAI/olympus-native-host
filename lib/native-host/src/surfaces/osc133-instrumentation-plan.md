# OSC 133 Instrumentation Plan: Olympus Runtime

## Overview
Instrument the terminal runtime to capture command lifecycle events (`preexec`, `precmd`) using OSC 133 sequences. This telemetry will be pushed to the Hades-Vault for Oracle Feed surface analysis, ensuring zero disruption to PTY performance or terminal rendering.

## OSC 133 Mapping
- `OSC 133;A` (Prompt Start) -> Captures `preexec` intent.
- `OSC 133;B` (Prompt End) -> Marks the start of command execution.
- `OSC 133;C` (Command Start) -> Confirmation of execution.
- `OSC 133;D` (Command End) -> Captures `precmd` status (exit code, output summary).

## Instrumentation Strategy (Sidecar/Bridge)
1. **Injection:** The bridge will inject these sequences via a non-blocking PTY tap that intercepts the shell output stream.
2. **Sidecar Pipeline:** 
   - A Unix domain socket listener in the `cmux` sidecar will ingest the filtered OSC 133 stream.
   - Telemetry is buffered in shared memory before being batched for Hades-Vault archival, ensuring the PTY write loop remains unblocked.
3. **Fidelity:** The `AuditSentinel` will run a parity test to ensure OSC sequences are stripped before they reach the user's terminal renderer if necessary, maintaining visual fidelity.

## Oracle Feed Integration
- Each `OSC 133;D` exit code/timing summary is pushed as a governed mutation to Hera-Gate.
- Oracle Feed surfaces use the materialized view of the Hades-Vault for real-time runtime status.
