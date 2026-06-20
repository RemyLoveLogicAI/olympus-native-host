---
name: Olympus Terminal architecture
description: Key decisions and wiring for the HeartMesh Olympus Terminal artifact.
---

## Key decisions

- **Frontend**: React+Vite at `/olympus-terminal/` (port 24382). Full Nord dark palette. JetBrains Mono loaded via `<link>` in index.html (not CSS @import — PostCSS rejects @import after other statements). react-resizable-panels for 4-pane primary layout, framer-motion for transitions.
- **9 surfaces**: 4 primary (Council/Zeus, Forge/Hephaestus, Hermes Bus, Oracle/Apollo) + 5 adjacent toggled by keys 5-9 (Athena Map, Hades Vault, Hera Ledger, Morpheus Dream Log, Ares Watchtower).
- **Backend**: Express API server at `/api/olympus/*`. 11 endpoints. Drizzle ORM + PostgreSQL (4 tables: gods, decrees, events, dream_entries). All seeded with real mythic data.
- **Boot state**: In-memory in the API server (no DB); starts at READY (index=5) so the app is immediately usable.
- **Polling**: events every 3s, summary every 5s via react-query refetchInterval.
- **Keyboard model**: Ctrl+G (god selector), Ctrl+D (decree composer), Ctrl+B (morning brief), Ctrl+P (prayer), 1-9 (surface select), Esc (dismiss).
- **Scaffold files**: `olympus/pantheon.yaml`, `olympus/layout.yaml`, `olympus/boot.py` — the three canonical config artifacts. boot.py has full LangGraph graph + standalone asyncio runner.

**Why:** The terminal must feel alive on first load — real seeded data (gods, decrees, events, dreams) is critical. Boot state stays in-memory because it resets intentionally on server restart.

**How to apply:** When wiring real LangGraph gods in Phase 2, replace the in-memory boot state in `artifacts/api-server/src/routes/olympus.ts` with a persistent state machine, and connect the prayer endpoint to the real Hermes routing graph.
