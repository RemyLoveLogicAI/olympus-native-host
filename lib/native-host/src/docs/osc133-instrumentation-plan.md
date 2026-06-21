# OSC 133 Instrumentation Plan

## Objective
Capture command intent (preexec) and execution status (precmd) in the cmux/Ghostty bridge using OSC 133 sequences, feeding this telemetry into the Oracle Feed surface with zero impact on PTY performance.

## Design
- **Integration**: Inject OSC 133 sequences (`\x1b]133;A\x07` for start, `\x1b]133;B\x07` for command, `\x1b]133;C\x07` for finish) at the PTY buffer level via the sidecar interface.
- **Telemetry Hook**:
    - A lightweight sidecar process listens to the Unix Domain Socket tap.
    - OSC sequences are parsed in the sidecar to avoid processing overhead in the main PTY loop.
- **Surface**: The parsed telemetry is pushed to the Oracle Feed surface via the existing Hades Vault bridge.

## Implementation Steps
1. **OSC 133 Injection**: Implement shell-level hooks in .zshrc/.bashrc to emit OSC 133 markers.
2. **Sidecar Tap**: Develop the Unix Domain Socket sidecar to sniff and parse these markers.
3. **Oracle Integration**: Direct telemetry stream from sidecar to Hades Vault.
4. **Fidelity Audit**: Run Spatial Fidelity tests to verify terminal output parity.

## Risks & Mitigations
- **Overhead**: Sidecar operates asynchronously to avoid PTY write loop block.
- **Output Corruption**: Fidelity test ensures markers are correctly ignored by terminal renderers.
