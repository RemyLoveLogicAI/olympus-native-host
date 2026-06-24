# System Architecture

The Olympus Native Host contains three core execution pillars:

```
  ┌─────────────────────────────────────────────────────────┐
  │                   Spatial Grid Canvas                   │
  │                  (Swift + CAMetalLayer)                 │
  └───────────────────────────┬─────────────────────────────┘
                              │ UNIX Domain Socket
                              ▼ Telemetry / Decrees
  ┌─────────────────────────────────────────────────────────┐
  │                 HeraGate Governance Hook                │
  │                   (TypeScript Harness)                  │
  └───────────────────────────┬─────────────────────────────┘
                              │ Commit/Ratify
                              ▼
  ┌─────────────────────────────────────────────────────────┐
  │                Hades Vault Consent Ledger               │
  │                   (Immutable Archival)                  │
  └─────────────────────────────────────────────────────────┘
```

1. **Spatial Grid Canvas**: A macOS app bundle drawing glassmorphic backgrounds (`NSVisualEffectView`) and Metal layers (`CAMetalLayer`).
2. **HeraGate Hook**: TypeScript governance checking decree validity, untrusted senders, and payload constraints.
3. **Hades Ledger**: Offline-first persistent ledger that records ratified states and issues verifiable forgetting receipts.
