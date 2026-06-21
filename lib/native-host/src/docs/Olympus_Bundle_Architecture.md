# Olympus Kernel: Native macOS Bundle Architecture

## Overview
The Olympus Kernel leverages the `CmuxSwiftRenderUI` bundle for native Metal-backed rendering, ensuring Liquid Glass performance standards.

## Bundle Structure (Proposed)
- `Olympus.app/Contents/MacOS/Olympus`: Primary execution entry point (Swift).
- `Olympus.app/Contents/Resources/LiquidGlass.bundle`: Metal/Swift rendering interface derived from CmuxSwiftRenderUI.
- `Olympus.app/Contents/Resources/HadesVault.bundle`: Native storage ledger interface.

## Integration Points
- **Swift/Metal Bridge:** Direct binding to `CmuxSwiftRenderUI` via private framework calls, avoiding PTY context switching.
- **PTY Bridge:** OSC 133 semantic stream via non-blocking Unix Domain Socket (UDS) `~/.cmux/telemetry.sock`.
- **Hera-Gate Governance:** Pre-render hook integration within the primary Swift event loop.
