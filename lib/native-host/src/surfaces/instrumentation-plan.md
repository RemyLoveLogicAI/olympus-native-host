# Instrumentation Plan: OSC 133 Telemetry Hooks

## Goal
Capture command intent (`preexec`) and execution status (`precmd`) using OSC 133 sequences.
This method ensures zero disruption to the terminal PTY write loop by piggybacking on terminal control sequences.

## 1. Instrumentation Mechanism
- **OSC 133;A**: Command start (intent capture).
- **OSC 133;B**: Command start confirmation.
- **OSC 133;C**: Command execution finish.
- **OSC 133;D**: Command exit status.

## 2. Integration
- Inject sequences into shell profile (e.g., `.zshrc`) to hook `preexec` and `precmd`.
- Sequences will be piped to a sidecar Unix domain socket for non-blocking Oracle Feed surface ingestion.

## 3. Fidelity Audit Strategy (AuditSentinel)
- Validate that sequences are transparent to the terminal emulator.
- Measure overhead of sidecar socket write (expected < 100μs).
- Confirm no visual corruption in terminal output.

## 4. Risks & Mitigations
- *Risk*: Sequence injection latency.
- *Mitigation*: Offload ingestion to a lightweight, non-blocking sidecar process.
