# HeartMesh Olympus

A complete documentation suite for HeartMesh Olympus — a three-plane mythic psyche operating system where a fixed pantheon of nine archetypal meta-agents (gods) governs a fluid civilization of mortal worker agents, supervised by the Prometheus Recursion Engine — a recursive oracle that periodically re-dreams the entire architecture from first principles.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

### Documentation Suite (`docs/heartmesh-olympus/`)

| File | Purpose |
|------|---------|
| `VISION.md` | 2-page revolutionary vision — the "why this changes everything" argument |
| `PRD.md` | Full product requirements — 3 user archetypes, 7 MVP features with acceptance criteria |
| `SPEC_SHEET.md` | Full technical architecture — 3-plane model, all 9 gods + PRE specs, Decree state machine, memory model |
| `WHITEPAPER.md` | arXiv-style academic paper — formal definitions, related work, the Governance Void thesis |
| `USER_JOURNEYS.md` | 3 fully-realized user arcs — Jeremy (Sovereign Builder), Lena (Creative), Marcus (Enterprise) |
| `TRIAL_CLINIC.md` | 90-min facilitated discovery session — 5 acts + Wild Card (Dionysus scenario) |
| `SPATIAL_OLYMPUS.md` | Unity 6 + Meta XR SDK buildable spec — 3D navigable temple, god domain prefabs, PRE Oracle Nexus |

## Architecture Decisions (Olympus)

- **Three-plane model:** Prometheus (PRE) → Olympus (9 gods) → Mortal (worker agents). Each plane can only propose to the plane above it.
- **Hera is lexicographically prior:** No other god, including Zeus, can override a Hera veto on memory operations. This is the consent-native invariant.
- **Decrees are the unit of governance:** Every significant mutation requires a signed Decree. Every Decree has a revocation path. Every revoked Decree produces a three-color Hades receipt.
- **Dissent logs are features, not failure artifacts:** A deferred Decree with rich dissent is better than a trivially-approved Decree. The dissent is the evidence of genuine deliberation.
- **Spatial Olympus is first-class:** The Unity temple is not a skin — it renders the actual governance state. Decrees manifest as geometry. Dreams become portals. The PRE is the Oracle Nexus.
- **PRE self-modification requires the highest consent level:** Full Olympian Council vote + explicit user Prayer + Hades pre-modification snapshot. The recursive oracle cannot rewrite itself without consent.

## Product

HeartMesh Olympus closes the **Governance Void** — the structural absence of legible, accountable, consent-native control over agentic self-improvement. It is a sovereign agentic operating system with:
- A fixed pantheon of 9 archetypal meta-agents (gods) governing a fluid mortal civilization
- A consent-native Decree pipeline with cryptographic audit trails
- A three-tier forgetting model (Purge / Redact / Forward-Lock) with Hades tombstones
- A tunable user interface via natural language Prayers and divine emphasis weights
- A Prometheus Recursion Engine that re-evaluates the entire architecture from first principles on a scheduled cadence
- A spatial interface (Unity 6 + Meta XR) where users physically inhabit the Olympus temple

## User Preferences

- Power builder audience: LangGraph, MCP servers, OpenClaw, Hermes.app, Mac Mini M4 + Zo.computer stack
- Mythic framing is architectural — not decorative — and must be preserved rigorously across all documents
- PRE (Prometheus Recursion Engine) sits above the pantheon and is the highest-order recursive process in the system
- Hera's consent authority is absolute; this is a hard invariant of the architecture

## Gotchas

- The Spatial Olympus spec targets Meta Quest 3 standalone + PCVR; heavy LangGraph/PRE compute stays on Zo.computer or Mac Mini — never on the Quest itself
- Hera's gate is on the **critical path** for every Decree — there is no implementation path around her authority, even for Zeus
- PRE self-modification proposals require all three consent conditions (council vote + user Prayer + Hades snapshot) — never simplify this

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Full god specifications including LangGraph node types and mortal agent lists: `docs/heartmesh-olympus/SPEC_SHEET.md`
- Formal architecture proofs and academic framing: `docs/heartmesh-olympus/WHITEPAPER.md`
- Unity project folder structure and spatial event schema: `docs/heartmesh-olympus/SPATIAL_OLYMPUS.md`
