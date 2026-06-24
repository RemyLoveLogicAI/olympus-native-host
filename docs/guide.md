# Getting Started with Olympus

Welcome to the Olympus Native Host setup guide. Follow these instructions to initialize, configure, and compile the native host alongside your local PAI Swarms.

## Prerequisites

Ensure you have the following installed on your macOS machine:
* **Xcode Command Line Tools** (for Swift and Metal compilation)
* **Node.js** (v18.0.0+ / npm v9.0.0+)
* **Git**

---

## 1. Installation

### Adding the NPM Package
Add the orchestration and verification helpers directly to your project:
```bash
npm install @lovelogicai/native-host
```

### Compiling the Native Application
To compile the high-fidelity native spatial theater app bundle:
```bash
# Clone the repository
git clone https://github.com/RemyLoveLogicAI/olympus-native-host.git
cd olympus-native-host

# Build the Swift App Bundle
swift build -c release
```

---

## 2. Configuration

### Telemetry Socket (UDS)
The native host establishes a Unix Domain Socket (UDS) listener located at `/tmp/olympus_telemetry.sock`. Background agent workflows write telemetry updates to this socket, which are automatically rendered in the spatial grid and CMUX sidebar cockpit.

### Spatial Grid Canvas
Configure your theater dimensions and surface roster in `package.json` or your project configuration file:
```json
{
  "olympus": {
    "theater": {
      "surfaces": 8,
      "enableLedger": true
    }
  }
}
```

---

## 3. Accessibility (AX) Snapshot Auditing

Olympus comes equipped with `cua-driver` accessibility tree validation tools to ensure visual fidelity:
```bash
# Run the validation test harness
./scripts/run_tests.sh
```
This verifies your runtime spatial grid aligns 1:1 with design tokens and alerts you if any positional drift exceeds 2px.
