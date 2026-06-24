# Getting Started Guide

## Installation

Install the TypeScript harness for pre-render validation and ledger storage:

```bash
npm install @olympus/native-host
```

## Setup HeraGate Validation

Import the hook in your rendering pipeline to validate incoming decrees before layout calculations:

```typescript
import { HeraGateHook } from '@olympus/native-host';

const decree = {
  id: 'dec-100',
  sender: 'agent:hermes',
  content: 'Awaken spatial theater',
  timestamp: Date.now(),
  priority: 'high'
};

const validation = HeraGateHook.validate(decree);
if (validation.allowed) {
  // Pass to rendering engine
}
```
