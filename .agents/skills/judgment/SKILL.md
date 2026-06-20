---
name: judgment
description: Two-mode judgment skill. Mode A (Quality Judge): selects and ranks the highest-quality skills, tools, libraries, or approaches for a given task — opinionated, specific, no hedging. Mode B (Assassin Judge): red-teams how a chosen approach will actually be used in practice — finds failure modes, fragility, abuse cases, and silent degradation. Use before committing to a major tool choice (Mode A) and after planning an implementation (Mode B).
---

# Judgment Skill

Two modes, one purpose: make better decisions faster.

---

## Mode A — Quality Judge

**When to use:** Before choosing a skill, library, framework, or approach. Run this when you have 2-5 options and need a ranked, opinionated decision.

**Process:**
1. List all options under consideration
2. Score each on four axes (1–5 each):
   - **Craft** — code quality, API design, maintainability
   - **Fit** — how well it matches this specific project's needs
   - **Momentum** — is it growing, maintained, with a healthy community?
   - **Sovereignty** — can it run local-first? Does it avoid vendor lock-in?
3. Multiply Craft × Fit as the primary signal, Momentum and Sovereignty as tiebreakers
4. State the winner with one sentence of reasoning and one sentence on the runner-up

**Output format:**
```
QUALITY JUDGMENT — [Topic]

Option A: [name]
  Craft: 4/5 — [one line]
  Fit: 5/5 — [one line]
  Momentum: 3/5 — [one line]
  Sovereignty: 5/5 — [one line]
  → Score: 20

Option B: [name]
  ...
  → Score: 16

WINNER: Option A
Why: [one sentence]
Runner-up: Option B — acceptable if [one condition]
Hard veto: Option C — [one sentence why it's disqualified]
```

**Rules for Quality Judge:**
- Never recommend "it depends" without naming the condition and picking a default
- Never list more than 3 options; cut below 3 before scoring
- Always name the hard veto — the option that looks attractive but is a trap
- Be opinionated. Hedging is a quality failure.

---

## Mode B — Assassin Judge

**When to use:** After planning an implementation, before starting to build. Run this to find what will break before it breaks.

**Process:**
1. State the chosen approach in one sentence
2. Run five kill shots:
   - **The Maintenance Trap**: What breaks 6 months after initial implementation?
   - **The Performance Cliff**: Where does this degrade under real load?
   - **The Silent Failure**: What fails without surfacing an error?
   - **The Dependency Chain**: What upstream change breaks this?
   - **The Consent Leak**: What scope does this implicitly claim that wasn't approved?
3. For each kill shot: rate severity (Critical / Major / Minor), describe the failure scenario, and prescribe the mitigation
4. Deliver a go/no-go verdict: **CLEAR** (ship it), **CONDITIONAL** (ship with named mitigations), or **BLOCK** (fundamental flaw — re-architect)

**Output format:**
```
ASSASSIN JUDGMENT — [Approach Name]

Approach: [one sentence description]

KILL SHOT 1 — The Maintenance Trap
  Scenario: [how it fails]
  Severity: Major
  Mitigation: [specific action]

KILL SHOT 2 — The Performance Cliff
  ...

KILL SHOT 3 — The Silent Failure
  ...

KILL SHOT 4 — The Dependency Chain
  ...

KILL SHOT 5 — The Consent Leak
  ...

VERDICT: CONDITIONAL
Conditions to clear before shipping:
  1. [specific action]
  2. [specific action]
```

---

## Combined Mode — Select & Judge

Run both modes in sequence for high-stakes decisions:

1. **Mode A** selects the winner from alternatives
2. **Mode B** assassinates the winner
3. If the winner survives, CLEAR it. If it dies, apply Mode A to the runner-up.

This is the correct workflow for:
- Choosing a major library or framework
- Picking an AI integration approach
- Deciding on a data persistence strategy
- Selecting a spatial/VR rendering approach

---

## Olympus-Specific Judgment Heuristics

When judging tools for HeartMesh Olympus specifically:

**Always penalize:**
- Tools requiring cloud APIs for core functionality (sovereignty = 1)
- Non-monospace UI frameworks (SHADR violation)
- Libraries adding > 200kb to the bundle without measurable win
- Anything that makes event ordering non-deterministic (Hermes Bus requirement)

**Always reward:**
- MCP-compatible tools (integrates into the existing god communication bus)
- Tools with deterministic state (predictable god contracts)
- Libraries that support keyboard-first interaction
- Anything that accelerates the spatial canvas layer without breaking the terminal aesthetic

**Hard veto for Olympus:**
- Firebase / Supabase (violates sovereignty principle)
- Ant Design or Material UI (violates SHADR terminal aesthetic)
- Socket.io for event streaming (polling with react-query + refetchInterval is simpler and sufficient for current scale)
