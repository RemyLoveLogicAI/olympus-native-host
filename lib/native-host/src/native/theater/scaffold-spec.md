# Native macOS Theater Host: Scaffold Specification

## Architecture
- **Host:** OlympusHost.swift (Swift/AppKit)
- **Renderer:** RendererBridge.swift (Binding CmuxSwiftRenderUI Metal surface)
- **Data:** HadesVaultBridge.swift (Persistent UDS Ledger interface)

## Integration Workflow
1. Scaffold: Initialize Native App Bundle.
2. Bridge: Link CmuxSwiftRenderUI bundle into Metal surface buffer.
3. Bridge: Initialize telemetry UDS handler.
4. Governance: Hera-Gate lifecycle hooks integration.
