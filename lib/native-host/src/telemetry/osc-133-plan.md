# OSC 133 Telemetry Instrumentation Plan

## Objective
Implement non-intrusive telemetry for cmux/Ghostty using OSC 133 sequences to capture shell intent and execution state.

## OSC 133 Mapping
- **OSC 133;A (Prompt/Pre-execution):** Use to capture command entry (intent).
- **OSC 133;B (Command Start):** Trigger telemetry sink for process initiation.
- **OSC 133;C (Command End):** Capture exit code and duration.
- **OSC 133;D (Command Output):** Filter for standard output processing.

## Implementation Strategy
1. **Sidecar Sink:** Create a lightweight telemetry sink in Swift (cmux sidecar) that reads the OSC 133 stream from the PTY's buffer.
2. **Non-blocking Hook:** Implement a shared memory ring buffer to pass telemetry to the Oracle Feed surface to ensure zero performance impact on the PTY write loop.
3. **Fidelity Audit:** AuditSentinel to execute sequence injection tests (verify sequence transparency in rendering).

## Telemetry Feed (Oracle Feed Surface)
- `command_intent`: From OSC 133;A
- `process_id`: From OSC 133;B
- `exit_status`: From OSC 133;C
- `timing`: Calculated from precmd/preexec delta
