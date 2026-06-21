# Olympus Terminal — cmux/libghostty Spawn-Spread Harness Spec

This specification defines the integration of **HeartMesh Olympus** with **cmux** (the native macOS agent terminal multiplexer built on `libghostty`). It maps the Olympian meta-agent governance layer directly onto native macOS terminal splits, surfaces, and scriptable socket APIs.

---

## 1. Core Concept: The Spawn-Spread

The **Spawn-Spread** is a choreographed, cinematic instantiation of the entire Olympus agent civilization across a structured multi-pane terminal layout. 

When a user runs the launch command:
```bash
olympus spawn --layout=pantheon
```

The terminal clears, and the system executes a 12-step sequential awakening sequence designed to visually teach the developer the system's cognitive architecture:

* **Step 0: The Void (0.0s)**: Terminal clears. Centers a single title:
  ```
          ⚡  OLYMPUS  ⚡
      awakening the pantheon...
  ```
  A scanline passes down the screen, symbolizing the surface charging.
* **Step 1: Zeus Materializes (1.2s)**: The top-left panel draws its border, the Zeus sigil (⚡) pulses, and displays:
  ```
  ZEUS / Orchestrator
  status: awakening...
  waiting for pantheon to form
  ```
* **Step 2–8: Gods Materialize in sequence (1.5s intervals)**:
  * **Hera** (Consent Kernel / Policy Lock) wakes first to protect memory state writes.
  * **Hades** (Audit Chain / Underworld Memory) opens the persistent storage layer.
  * **Athena** (Strategy / Procedural playbooks) loads context.
  * **Apollo** (Truth / Evaluation) activates scoreboards and telemetry.
  * **Hermes** (Message Bus / MCP Broker) binds tools and external connections.
  * **Hypnos & Morpheus** (Dream Scheduler / Speculation engine) boot.
  * **Hephaestus** (Forge / Code generator) opens its sandbox.
  * **Ares** (Red-Team) launches exploit simulations.
* **Step 9: Mortal Civilization Spawns (8.5s)**: The bottom pane activates, launching worker agents (Archivist, Pattern Extractor, etc.) with badges and status indicators.
* **Step 10: Zeus Activates (10.0s)**: Zeus shifts to `ACTIVE` and renders the global routing tree.
* **Step 11: Conscious Plane Opens (11.5s)**: A dedicated Stream Surface opens for developer-to-agent interaction.
* **Step 12: Oracle Greeting (12.0s)**: The foreground stream prints the Morning Brief.

---

## 2. Terminal Surface Architecture

Each pane is a native terminal surface (`ghostty_surface_t` wrapper) with dedicated rendering and title bars, integrated via cmux's JSON-RPC socket API.

### 2.1 The Pantheon Layout (`--layout=pantheon`)

The grid coordinates map the 9 gods across split-pane borders:

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  ⚡ ZEUS          │  🏛 ATHENA         │  🌊 HERMES                          ║
║  Orchestration    │  Strategy          │  Tooling & MCP                      ║
║  [routing log]    │  [policy proposals]│  [tool registry]                    ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  👁 APOLLO        │  ⚖ HERA           │  💀 HADES                           ║
║  Truth & Eval     │  Consent Kernel    │  Memory & Underworld                ║
║  [rubric scores]  │  [mutation ledger] │  [memory map / tombstones]          ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  🌙 HYPNOS/MORPHEUS               │  🔨 HEPHAESTUS  │  ⚔ ARES              ║
║  Sleep & Dream Engine             │  Forge           │  Red-Team             ║
║  [active dream cycle / proposals] │  [tool genesis]  │  [adversarial tests]  ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  🌍 MORTAL CIVILIZATION — Active Workers / Task Queue / Dispatch Feed        ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

### 2.2 Surface Types

1. **God Surface**: Shows a single god's deliberation log, current queue, and state variables in real-time.
2. **Mortal Surface**: Spawned on-demand by domain gods to display sub-agent processes (e.g. Hephaestus spawning a code agent).
3. **Stream Surface**: Live scrollable feed of foreground conversations and raw tool executions.
4. **Council Surface**: Expandable overlay covering the top half of the screen during deliberations or conflict arbitrations (Hera gates, Zeus reallocations).

---

## 3. The `/pray` Interface & Commands

Developers address the pantheon using command prefixes from the foreground Stream:

* `/pray athena <query>` — Prompt Athena for architectural playbooks.
* `/pray hera <query>` — Inspect consent ledger and privacy policies.
* `/pray hades forget <scope>` — Request a tombstone erasure.
* `/pray hypnos invoke dream` — Manually trigger a dream consolidation cycle.
* `/pray zeus status` — Retrieve global status.

---

## 4. Integration Mechanisms

1. **Unix Socket Communication**:
   The Python `olympus.harness` communicates with cmux's socket at `/tmp/cmux.sock` to control windows, focus panes, write content directly, or spawn overlays.
2. **OSC Escape Sequences**:
   God processes write `OSC 9`, `OSC 99`, or `OSC 777` to their PTY streams to trigger cmux's native **Notification Rings**, flashing pane borders or badging tabs on events:
   - **Decree Signed**: Hera panel flashes green.
   - **Decree Blocked/Vetoed**: Hera panel flashes red.
   - **Dream Consolidation**: Morpheus pane glows blue.
   - **Ares Security Breach**: Ares pane flashes red.

---

## 5. Web fallback vs macOS Native

* **macOS Native (Primary)**: Uses Swift/libghostty `cmux` layouts. Low latency, hardware accelerated, native windowing.
* **Web fallback (Secondary)**: Fallback using `xterm.js` and `node-pty` in the web client, running the exact same panel structures inside the browser for cloud-based sessions.
