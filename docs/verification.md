# Verification & Accessibility Auditing

To maintain design integrity and visual correctness across rendering pipelines, Olympus utilizes an automated verification harness.

## 1. Accessibility (AX) Snapshots

By extracting runtime window states using `cua-driver` (Cross-platform User Automation), we obtain a structured JSON representation of the application's AX Tree.

```typescript
// Mode: "ax" snapshot extraction
const windowState = await cuaDriver.getWindowState({ mode: "ax" });
```

---

## 2. Structural & Visual Testing

During verification, the validation harness executes the following protocol:

1. **Hierarchy Matching**: Ensures all required Surfaces (Council, Forge, Hera Gate, etc.) are present and properly nested.
2. **Positional Drift**: Computes geometric bounding boxes and compares them with SHADR tokens. Drift greater than 2px triggers warnings.
3. **Property Verification**: Checks visibility, accessibility role descriptors, and interactive state variables.
