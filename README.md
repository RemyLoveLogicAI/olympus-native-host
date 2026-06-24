# Olympus Native Host

> High-fidelity spatial orchestration theater for Personal AI swarm networks.

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/@olympus/native-host)](https://www.npmjs.com/package/@olympus/native-host)

---

## Overview

Olympus Native Host provides the execution cockpit for client-side agent networks. It bridges native macOS Metal rendering, CMUX terminal sidebars, and TypeScript orchestration hooks into a unified consent-native spatial theater.

## Features

- 🎛️ **Spatial Grid Canvas** — 8-surface orchestration grid with GSAP Liquid Glass awakening sequence
- 🛡️ **HeraGate Governance** — pre-render consent ledger validation with immutable forgetting receipts
- 💻 **Native macOS Sidecars** — direct UDS/PTY telemetry bridges for ultra-low-latency agent pulses
- 📦 **NPM Package** — TypeScript hooks, components, and helpers ready for installation

## Installation

```bash
npm install @olympus/native-host
```

## Quick Start

```typescript
import { HeraGateHook, HadesVault } from '@olympus/native-host';

// Validate a governance decree before rendering
const result = HeraGateHook.validate({
  id: 'decree-001',
  sender: 'agent:hermes',
  content: 'Surface awakening sequence initiated',
  timestamp: Date.now(),
  priority: 'high',
});

if (result.allowed) {
  console.log('✅ Decree cleared by HeraGate');
}
```

## Native Swift App Bundle

Compile the Olympus native host for macOS:

```bash
cd src/native
swift build -c release
```

## CMUX Side Panel

The PAI Executive Cockpit sidebar integrates directly with your CMUX terminal:

```
.config/cmux/sidebars/pai-cockpit.swift
```

## Documentation

Full docs available at: [https://lovelogic.github.io/olympus-native-host](https://lovelogic.github.io/olympus-native-host)

## License

Apache 2.0 — See [LICENSE](LICENSE) for details.
