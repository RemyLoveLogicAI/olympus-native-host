# Olympus Native Host Architecture Scaffolding

## 1. Directory Structure (src/native)
- `src/native/renderer/`: Swift/Metal render pipeline (SurfaceRenderer).
- `src/native/bridge/`: Swift sidecar (KernelBridge) communicating with PAI Hades Vault.
- `src/native/pty/`: PTY listener and OSC 133 event aggregator (PTYBridge).

## 2. App Bundle Scaffolding
- `Olympus.app/Contents/MacOS/Olympus`: Primary application bundle binary.
- `Olympus.app/Contents/Resources/TelemetryBridge`: Sidecar binary/scripts.

## 3. Integration Points
- **CmuxSwiftRenderUI**: `CmuxSwiftRenderUI_CmuxSwiftRenderUI.bundle` interface identified as the primary hook point for native surface interactions.

## 4. Fidelity Audit Prep (AX Snapshot)
- **Tooling**: `cua-driver` for automated accessibility snapshot extraction.
- **Verification**: `AuditSentinel` to compare native-surface AX tree against TypeScript component definitions.
