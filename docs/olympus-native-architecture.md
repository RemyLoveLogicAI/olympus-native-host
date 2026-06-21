# Olympus Native Theater: macOS Bundle Architecture Plan

## Objective
Define the native macOS app bundle architecture for the Olympus Kernel, integrating Swift/Metal for high-performance rendering while maintaining the Liquid Glass aesthetic.

## 1. NativeKernelMapping (Swift/Metal Integration)
- **Integration Points**: 
    - `AppDelegate`: Root lifecycle management for the Theater runtime.
    - `MetalView`: High-performance rendering surface utilizing MTKView for Liquid Glass shader pipeline.
    - `BridgingHeader`: Native Swift to C++/Metal communication layer.
- **Surface Rendering**:
    - Surfaces (Council/Forge/Hera) mapped to individual Metal layers.
    - GSAP logic bridged to Swift `UIView` animations or `Metal` constant buffers for synchronized state updates.

## 2. macOS Bundle Architecture
- **Package Structure**:
    - `Olympus.app/Contents/MacOS/Olympus`: Primary executable (Kernel).
    - `Olympus.app/Contents/Frameworks/`: Embedded dylibs for Hades Vault and telemetry sync.
    - `Olympus.app/Contents/Resources/`: Assets, theater-grid.json, and Hades Vault ledger snapshots.
- **Security**: Hardened bundle with signing/notarization requirements for system-level PTY/UDS access.

## 3. FidelityAudit (CUA-driver Integration)
- **Monitoring**: CUA-driver (Cross-platform Universal Automation) integrated into the staging build for automated AX fidelity parity checks.
- **Performance**: Zero-copy render-buffer mapping between the kernel and the Metal display layer.

## Implementation Steps
1. **Scaffold Bundle**: Initialize standard macOS Cocoa bundle.
2. **Setup Metal Surface**: Bridge the theater-grid.json layout to Metal renderable viewports.
3. **Configure Telemetry Bridge**: Maintain UDS listener persistence within the app process.
