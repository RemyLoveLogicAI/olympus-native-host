# Architecture Specifications

Olympus Native Host is designed around a three-tier model bridging low-level system services, native graphics pipelines, and agentic orchestration.

## 1. Directory Structure

* `src/native/renderer/`: Swift/Metal render pipeline (`SurfaceRenderer`) powering high-frame-rate canvas elements.
* `src/native/bridge/`: Swift sidecar (`KernelBridge`) communicating with PAI Hades Vault.
* `src/native/pty/`: PTY listener and OSC 133 event aggregator (`PTYBridge`).

---

## 2. App Bundle Scaffolding

The built bundle `Olympus.app` utilizes standard macOS conventions:
* `Olympus.app/Contents/MacOS/Olympus`: Primary application binary.
* `Olympus.app/Contents/Resources/TelemetryBridge`: Sidecar binaries and helper utilities.

---

## 3. Integration Points

* **CmuxSwiftRenderUI**: Custom UI view bundle serving as the primary bridge point for Swift UI rendering pipelines.
* **Hades Vault**: Local consent-native ledger interface storing agent memory consolidations and verified forgetting receipts.
* **Unix Domain Socket (UDS)**: Low-latency messaging socket executing at `/tmp/olympus_telemetry.sock`.
