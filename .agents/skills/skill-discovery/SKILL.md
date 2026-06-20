---
name: skill-discovery
description: Meta-skill for finding breakthrough, revolutionary, and innovative skills, tools, libraries, frameworks, or concepts. Use when the user wants to push past conventional solutions — especially for frontier topics like spatial computing, agent orchestration, GWT architectures, infinite canvas, terminal UX, VR agent visualization, or any area where the last 90 days may have produced a step-change. Produces ranked discovery reports with EV scores and integration feasibility for the current project stack.
---

# Skill Discovery — Frontier Signal Finder

When the default toolkit is not enough. This skill surfaces the highest-signal emerging tools, papers, patterns, and primitives that could change what's possible for the current project — with a ranking system that balances innovation against real-world feasibility.

---

## When to Run

- "Are there any better tools for X than what we're using?"
- "What's new in [spatial computing / agent orchestration / terminal UX] in the last 90 days?"
- "Is there a revolutionary approach we haven't considered?"
- "What would a 10x better version of this component look like, technically?"

---

## Discovery Process

### Step 1 — Domain Scan
Identify the discovery domain(s) from the user's request. Tag each with a discovery tier:

| Tier | Meaning |
|------|---------|
| **Frontier** | Emerged < 90 days ago, may not be stable but could be transformative |
| **Emerging** | 3–18 months old, gaining rapid adoption, production-usable with care |
| **Proven** | Battle-tested but underused in this context — hidden gem |

### Step 2 — Signal Sources
For each domain, search/fetch from:
- GitHub trending (language + topic filters)
- ArXiv / papers (agent architectures, GWT, spatial computing)
- Hacker News "Show HN" (last 90 days)
- X/Twitter engineering threads from known frontier accounts
- npm/PyPI package release notes for major version bumps in relevant libs

### Step 3 — Score Each Discovery

Score on four dimensions (1–5):

| Dimension | What It Measures |
|-----------|-----------------|
| **Innovation Delta** | How much does this change what's possible vs. current approach? |
| **Stack Fit** | How cleanly does it integrate with the current project stack? |
| **Maturity** | Is it production-safe, or prototype-only? |
| **Sovereignty** | Can it run local-first without cloud dependency? |

**Expected Value (EV) = Innovation Delta × Stack Fit × (Maturity / 5) × (Sovereignty / 5)**

### Step 4 — Rank and Recommend

Rank discoveries by EV score. For each:
- Name + link
- Tier (Frontier / Emerging / Proven)
- One-sentence description of what it does
- Why it's relevant to this project specifically
- How to integrate it (one concrete step)
- Risk (what could go wrong)

---

## Output Format

```
SKILL DISCOVERY REPORT — [Domain]
Generated: [date]
Stack context: [2 sentences on the current project stack]

─── FRONTIER SIGNALS ──────────────────────────────────────

[1] [Tool/Concept Name] (Tier: Frontier)
    EV: 4.2 | Innovation: 5 | Fit: 4 | Maturity: 2 | Sovereignty: 4
    What: [one sentence]
    Why it matters here: [one sentence specific to the project]
    Integration path: [one concrete step]
    Risk: [one sentence]
    Link: [url]

[2] ...

─── EMERGING SIGNALS ──────────────────────────────────────
[same format, maturity 3-4]

─── PROVEN HIDDEN GEMS ────────────────────────────────────
[same format, maturity 5, innovation 3+]

─── DISQUALIFIED (with reasons) ───────────────────────────
[Tool] — disqualified: [sovereignty violation / no stack fit / dead project]

─── SYNTHESIS ─────────────────────────────────────────────
Highest EV discovery: [name]
Best immediate action: [one sentence]
Most transformative if it matures: [name]
Recommended council session: [topic for next brainstorm skill run]
```

---

## HeartMesh Olympus Discovery Domains

These are the standing domains to scan on each run for this project:

| Domain | What to Look For |
|--------|-----------------|
| **Spatial agent visualization** | Infinite canvas libs, node-wire editors, agent topology UIs |
| **GWT agent architectures** | Papers/impls mapping Global Workspace Theory to multi-agent systems |
| **Terminal + spatial hybrid** | Tools bridging TUI/PTY and web canvas (libghostty, TermCanvas, CMUX extensions) |
| **LangGraph / agent orchestration** | New node types, streaming protocols, persistence adapters |
| **Infinite canvas** | New React canvas libs (tldraw, penpot, Mermaid extensions, egui bindings) |
| **VR/WebXR for devtools** | Spatial computing primitives usable by a solo dev without Unity expertise |
| **MCP ecosystem** | New MCP servers, transports, or protocol extensions from the last 90 days |
| **Local AI runtimes** | Ollama, vLLM, MLX updates with agent-relevant capabilities |

---

## Auto-Disqualification Rules (for Olympus)

Immediately disqualify any discovery that:
- Requires mandatory cloud API calls for core functionality (Sovereignty < 2)
- Adds > 500kb bundle without extraordinary justification
- Has < 100 GitHub stars AND < 3 months of commit history (Frontier tier only — needs minimum proof of life)
- Violates the SHADR terminal aesthetic (forces non-monospace or rounded design systems)
- Creates vendor lock-in to a closed platform

---

## Running This Skill

When invoked:
1. Ask user: "Which discovery domain(s)? Or should I scan all Olympus domains?"
2. Ask: "Frontier-first or Proven-first?" (default: Frontier-first)
3. Use `web_search` and `web_fetch` to pull real signals before scoring
4. Produce the full discovery report
5. Optionally: hand the top 2 discoveries to the `judgment` skill (Mode A) for head-to-head scoring against the current stack
