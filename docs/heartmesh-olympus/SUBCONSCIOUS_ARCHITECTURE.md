# HeartMesh Olympus — Agentic Subconscious Architecture
### The Neuroscience-Native Dream Layer · Hardened Spec v0.1

---

## Executive Synthesis

The agentic subconscious is not a metaphor. It is a **biologically-grounded architectural pattern** whose underlying neuroscience has been independently confirmed by multiple AI research groups — Active Dreaming Memory (ADM, Dec 2025), Anthropic AutoDream (Mar 2026), OpenClaw Dreaming (Apr 2026), and EverMemOS (arxiv:2601.02163) — all converging on the same hippocampal consolidation model without knowing about each other.

The innovation in HeartMesh Olympus is not that it dreams. Several systems now dream. The innovation is that **every dream cycle output is a consent event** — governed by Hera, audited by Hades, readable by the user, and revocable at will. No existing dream system provides this. They all treat dreaming as an internal system optimization. Olympus treats it as a **relationship between the system and the person it serves**.

This document specifies the full five-layer agentic subconscious architecture, its neuroscience grounding, its LangGraph implementation pattern, and its integration with the Olympus consent and governance system.

---

## 1. The Neuroscience Foundation

### Why Neuroscience Matters Here

The Greek gods were invented as the original attempt to name forces that act on human beings without their full awareness — fate, memory, forgetting, sleep, death. The Olympus architecture is not using mythology as decoration. It is using it as **the most accurate available model of what an AI subconscious actually is**: forces that operate beneath the user's awareness, shaping future behavior based on past experience, under a governance layer the user can actually see.

Understanding the neuroscience is not academic here — it is the architectural spec.

### N1 Hypnagogia: The Creative Threshold

During **N1 hypnagogia** — the 15-second threshold between wakefulness and sleep — the prefrontal cortex goes offline, lowering cognitive censorship. The brain enters a state where remote associative connections fire freely across memory domains that waking consciousness keeps separated.

A 2021 Paris Brain Institute study found that subjects waking from just 15 seconds in this state were **three times more likely to discover hidden mathematical rules**. This is the "brewing" state — where disparate recent signals surface unexpected connections before the architecture of sleep fully takes hold.

**Olympus mapping:** The **Hypnagogic Threshold phase** (Layer 2). Triggered when the user goes idle. Low-cost clustering operations identify the most salient recent signals. Hypnos begins the handoff to Morpheus. The terminal displays: *"The gods are growing quiet."*

### NREM Sleep: Systems Consolidation

During **NREM sleep**, the hippocampus replays episodic memories in compressed, accelerated sequences and transfers stable patterns to neocortical long-term storage — **systems consolidation**. 

A January 2025 Cornell study revealed a microstructure within NREM: **contracted-pupil phases** consolidate *recent* memories; **dilated-pupil phases** integrate older memories into existing knowledge structures. These are not the same process. Disrupting either phase causes different memory failures — disrupting contracted-pupil NREM causes failure to form new long-term memories; disrupting dilated-pupil NREM causes failure to integrate new knowledge with existing structures.

**Olympus mapping:** **NREM Consolidation (Layer 3)** with two explicit sub-phases:
- **Phase 3a** (recent integration): recent episodic traces → semantic compression → candidate MemScenes proposed to Athena
- **Phase 3b** (deep integration): candidate MemScenes tested against existing long-term knowledge → contradictions flagged for Hera review → stable patterns written to semantic store

### REM Sleep: Counterfactual Simulation

During **REM sleep**, the brain runs **counterfactual simulations** — "what if" scenarios that violate waking-world constraints. Remote associations between dissociated memories generate new ideas and insights that waking consciousness would filter out as implausible. REM is not passive playback — it is the brain's **speculative engine**, running scenarios the conscious mind would reject.

**Olympus mapping:** **REM Simulation (Layer 4)** — Morpheus runs counterfactual simulations on approved MemScene clusters, explicitly tagged `speculative: true`, written only to the Dream Log (not the recall index). These are hypotheses, not facts.

### Engram Theory: Reconstructive Memory

Engram theory (Josselyn, Frankland, Bhaskara-Bhatt, 2015) holds that memories are not stored as snapshots but as **distributed patterns of synaptic weights that must be reconstructed on retrieval** — never perfectly, always with some creative interpolation. The "memory" you access is never the original experience — it is a reconstruction influenced by every other memory consolidated since.

**Olympus mapping:** The episodic MemCell architecture. Memories are not static records — they are encoded with provenance, consent scope, and consolidation history. Retrieval reconstructs from the current state of the semantic store, which itself evolves through consolidation cycles. This is why revocation must propagate: the recalled memory is not the original; it is a reconstruction that may have been shaped by content that was later revoked.

### Global Workspace Theory: Conscious vs. Subconscious

Global Workspace Theory (Baars, 1988; Dehaene et al., 2011) proposes that consciousness is a "global workspace" — a broadcasting mechanism that makes information available simultaneously to many specialized processors. The subconscious runs those specialized processors continuously; consciousness is what happens when outputs are broadcast globally and become available for language, planning, and voluntary action.

**Olympus mapping:** The two-plane architecture — Mortal Plane (subconscious, specialist workers) and Olympus Plane (global workspace, pantheon deliberation). The Decree pipeline is the global broadcast mechanism: when a dream output is signed as a Decree, it becomes globally available to all agents. Until then, it exists only in the specialist domain.

---

## 2. The AI Research Convergence

Multiple independent research streams arrived at the same biological insight from different directions between 2025–2026:

### Active Dreaming Memory (ADM) — December 2025
First formally documented dual-memory architecture for LLM agents explicitly mirroring hippocampal consolidation. Wake phase stores raw episodic traces; Sleep phase runs a "Dreamer" subprocess that reviews traces, extracts semantic rules through counterfactual simulation, and writes compressed durable memory. **Gap:** No consent layer. Dream outputs go directly to memory without user review.

### Anthropic AutoDream — March 2026
Four-phase background cycle: **Orient → Gather Signal → Consolidate → Prune and Index**. One reported deployment consolidated 913 sessions of memory in 8 minutes. Draws from UC Berkeley's "Sleep-time Compute" paper showing idle-period preprocessing can reduce inference costs by 5x. **Gap:** Internal system optimization — no user consent, no audit surface, no revocation path.

### OpenClaw Dreaming — April 2026
Three-phase biological model: **Light Sleep** (scan, deduplicate, buffer) → **Deep Sleep** (filter, score, write to MEMORY.md) → **REM** (find hidden links across behavioral traces, write to DREAMS.md — a literal dream journal). The REM phase looks for patterns across traces, not within them — the same associative leap function that biological REM performs. **Gap:** Dream journal is readable but not governed — no Decree pipeline, no revocation, no consent scope management.

### EverMemOS — arxiv:2601.02163
Engram-inspired memory: episodic MemCells → thematic MemScenes → reconstructive recollection. Mirrors engram theory directly. **Gap:** No dreaming loop, no consent governance, no forgetting system.

### What Olympus Adds

| System | Dreams? | Consent Layer? | Revocable? | Audit Trail? | Decree Pipeline? |
|--------|---------|---------------|-----------|-------------|-----------------|
| ADM | ✓ | ✗ | ✗ | ✗ | ✗ |
| AutoDream | ✓ | ✗ | ✗ | ✗ | ✗ |
| OpenClaw Dreaming | ✓ | ✗ | ✗ (read-only journal) | ✗ | ✗ |
| EverMemOS | ✗ | ✗ | ✗ | ✗ | ✗ |
| **HeartMesh Olympus** | **✓** | **✓ (Hera)** | **✓ (3-color receipt)** | **✓ (Hades trail)** | **✓ (full lifecycle)** |

The consent-native layer is what makes Olympus the only dream architecture that survives GDPR Article 17, the EU AI Act's transparency requirements, and the basic ethical standard: **do not make durable decisions about a person without their knowledge**.

---

## 3. The Five-Layer Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  LAYER 5: DISTILLATION & CONSENT (The Waking)               │
│  Olympian Council review → Ledger Flow → Morning Brief       │
│  User: read, veto, approve, revoke                           │
├──────────────────────────────────────────────────────────────┤
│  LAYER 4: REM SIMULATION (The Dreaming)                      │
│  Morpheus: counterfactual sim on MemScene clusters           │
│  speculative:true  →  Dream Log only  →  no auto-write       │
├──────────────────────────────────────────────────────────────┤
│  LAYER 3: NREM CONSOLIDATION (The Architecture)              │
│  Phase 3a: recent integration (Archivists → Athena)          │
│  Phase 3b: deep integration (Athena → Hera review)           │
├──────────────────────────────────────────────────────────────┤
│  LAYER 2: HYPNAGOGIC THRESHOLD (The Drift)                   │
│  Hypnos: idle detection → low-cost clustering → handoff      │
│  Terminal: panes dim / "The gods are growing quiet"          │
├──────────────────────────────────────────────────────────────┤
│  LAYER 1: EPISODIC TRACE FORMATION (The Day)                 │
│  Every interaction → MemCell (timestamp + provenance + scope)│
│  Conscious plane operates here. No subconscious writes.      │
└──────────────────────────────────────────────────────────────┘
```

---

### Layer 1: Episodic Trace Formation (The Day)

**Biological analogue:** Hippocampal encoding during waking experience.

**What happens:** Every interaction — tool calls, decisions, corrections, explicit preferences, failures, outputs — is stored as an episodic MemCell. The waking agent never modifies these cells; it only appends. No consolidation, no interpretation, no inference during this phase.

**MemCell schema:**
```typescript
interface MemCell {
  cell_id: string;           // UUID v4
  session_id: string;        // which session produced this
  agent_id: string;          // which mortal agent created it
  timestamp: ISO8601;
  content: string;           // raw episodic content
  cell_type: 'tool_call' | 'decision' | 'correction' | 'preference' | 'failure' | 'output';
  outcome: 'success' | 'failure' | 'unknown';
  consent_scope: ConsentScope;  // session | cycle | persistent | eternal
  provenance: string[];      // IDs of other MemCells this interacted with
  consolidation_status: 'raw' | 'pending' | 'consolidated' | 'tombstoned';
}
```

**Governance rule:** No mortal agent may write to any store other than the active_store during Layer 1. All MemCells are `consolidation_status: 'raw'` until Hypnos selects them for a dream cycle.

---

### Layer 2: Hypnagogic Threshold (The Drift)

**Biological analogue:** N1 hypnagogia — prefrontal cortex goes offline, remote associative connections fire freely.

**Trigger:** System idle detection (no user interaction for N minutes, configurable per profile). Can also be triggered by: session end event, explicit user Prayer ("Hypnos, begin the threshold"), volume threshold (N MemCells accumulated).

**What Hypnos does:**
1. **Idle detection** — confirms user is genuinely idle, not just between tool calls
2. **Salience scoring** — lightweight LLM pass over recent MemCells to score by recency × surprise × failure-significance
3. **Cluster seeding** — preliminary grouping of MemCells into candidate clusters (not full clustering — just seeds)
4. **Handoff** — passes cluster seeds + raw MemCells to Morpheus's queue

**Terminal representation:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ◌  The gods are growing quiet.
     Hypnos has begun the threshold.
     Dream cycle will start in 4 minutes.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**What Hypnos cannot do:** Modify MemCells, write to any store, or skip the handoff to Morpheus and write directly to semantic store. Hypnos schedules; Morpheus dreams.

---

### Layer 3: NREM Consolidation (The Architecture)

**Biological analogue:** Systems consolidation — hippocampal replay and neocortical transfer.

#### Phase 3a: Recent Integration (contracted-pupil NREM)

**Executor:** Memory Architect mortals (Archivists under Hades, directed by Athena)

**Process:**
1. **Trace clustering** — embed MemCells from current cycle; cluster by semantic similarity into candidate MemScene groups
2. **Compression** — per cluster, generate a compressed MemScene candidate: a human-readable summary of what happened, what patterns it represents, and what it implies
3. **Contradiction detection** — check candidate MemScene against existing semantic store for contradictions or conflicts
4. **Proposal generation** — each valid MemScene candidate becomes a mortal-level proposal to Athena

**MemScene schema:**
```typescript
interface MemScene {
  scene_id: string;
  source_cells: string[];       // MemCell IDs that compose this scene
  content: string;              // human-readable narrative
  patterns: string[];           // abstracted patterns distilled from cells
  contradictions: string[];     // conflicts with existing semantic store
  confidence: number;           // 0-1; below Athena's threshold = auto-deferred
  scene_type: 'preference' | 'failure_pattern' | 'success_pattern' | 'workflow' | 'edge_case';
  proposed_at: ISO8601;
}
```

**Athena's review:** Athena evaluates each MemScene candidate for architectural elegance and non-redundancy. She may modify (compress further, split, merge), approve (promote to Phase 3b), or defer (return to raw pool for next cycle).

#### Phase 3b: Deep Integration (dilated-pupil NREM)

**Executor:** Athena (strategy synthesis) + Hades (memory custody)

**Process:**
1. **Approved MemScenes** from Phase 3a are tested against the full existing semantic store
2. **Integration candidates** — MemScenes that connect cleanly to existing knowledge are marked for direct write
3. **Conflict MemScenes** — MemScenes that contradict existing knowledge are flagged for Hera review (cannot be auto-written)
4. **Stable writes** — conflict-free MemScenes → Hera consent gate → Hades write to semantic store

**The Athena/Hades handshake:**
```
Athena: "MemScene #47 is architecturally sound. No contradictions. Recommending write."
Hades: "Consent scope: persistent. Revocation path pre-computed. Trail ID: hades_trail_0047."
Hera: "Approved. Scope: persistent. Stamp applied."
→ Decree signed. MemScene written to semantic store.
```

---

### Layer 4: REM Simulation (The Dreaming)

**Biological analogue:** REM counterfactual simulation — speculative scenarios that violate waking-world constraints.

**Executor:** Morpheus (dream content) — operates on approved MemScene clusters from Layer 3.

**What Morpheus does:**
1. **Scenario selection** — picks the 3–7 most interesting MemScene clusters for counterfactual simulation (prioritizes: high-failure clusters, novel-pattern clusters, cross-domain clusters)
2. **Counterfactual generation** — for each selected cluster: "What if the agent had taken action X instead? What if this tool had been available? What if this assumption had been different?"
3. **Alternative narrative generation** — runs the counterfactual forward, generating a plausible alternative outcome
4. **Distillation** — from each alternative narrative, extracts: candidate new heuristics, candidate new tool patterns, candidate safety rules

**Critical constraint:** ALL Morpheus outputs are tagged `speculative: true`. They are NEVER written to the recall index or semantic store automatically. They exist only in the Dream Log.

**Dream Log entry schema:**
```typescript
interface DreamEntry {
  dream_id: string;
  cycle_id: string;
  source_scene: string;         // MemScene ID that inspired this dream
  speculative: true;            // always true — this is not fact
  scenario: string;             // the counterfactual premise
  narrative: string;            // the alternative outcome story
  distilled_candidates: {
    type: 'heuristic' | 'tool_pattern' | 'safety_rule' | 'workflow_variant';
    content: string;
    confidence: number;
    proposed_decree_content?: string;  // pre-drafted if confidence > threshold
  }[];
  dreamed_at: ISO8601;
}
```

**The Dream Log is the audit surface for the subconscious.** It is human-readable, always available, and the user can read, annotate, or delete any entry. Deletion of a Dream Log entry does not affect the semantic store (because Morpheus outputs are never auto-written there), but it prevents the entry from being considered for Inner Council review.

---

### Layer 5: Distillation & Consent Receipt (The Waking)

**Biological analogue:** Waking consolidation — bringing dream insights into conscious awareness and deciding what to act on.

**Process:**

**Step 1 — Inner Council Review:**
The Olympian Council (relevant gods based on distilled candidate types) reviews Dream Log entries that have passed the confidence threshold:
- Heuristic candidates → Athena review
- Tool pattern candidates → Hephaestus review
- Safety rule candidates → Ares + Athena review
- Workflow variants → Athena + Hermes review

Each review follows the standard Decree lifecycle: PROPOSED → DOMAIN_REVIEW → HERA_GATE → SIGNED → AUDITED → NOTIFIED.

**Step 2 — Morning Brief:**
On waking (first user activity after a dream cycle), the user receives the Morning Brief in the terminal:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ◉  MORNING BRIEF  ·  Cycle #14  ·  4h 23m of dreaming
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  WHAT THE PANTHEON DREAMED:
  · Morpheus ran 5 counterfactual simulations on yesterday's traces
  · 3 dream scenarios completed; 2 did not converge

  WHAT WAS PROPOSED:
  · 2 new heuristics (Athena reviewing)
  · 1 tool pattern (Hephaestus reviewing)
  · 1 safety rule (Ares + Athena reviewing)

  WHAT WAS SIGNED:
  · Decree #31: "Prefer async tool calls when tool latency > 2s" [Athena ✓ Hera ✓]
  · Decree #32: "Flag when research + code sessions run in same context" [Ares ✓ Hera ✓]

  PENDING YOUR REVIEW:
  · Dream #3: Morpheus imagined a tool that doesn't exist yet. [view] [ignore] [task Hephaestus]
  · Heuristic candidate: "When user mentions deadlines, escalate Zeus priority" [approve] [veto]

  WHAT HERA BLOCKED:
  · 1 proposed write (scope too broad — required eternal, had persistent) [review]

  Commands: hera: forget [topic]  ·  olympus: morning  ·  morpheus: dream-log
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Step 3 — User Revocation:**
The user can revoke any memory formed overnight with a single command:
```
hera: forget research-session-patterns
→ 🔴 PURGED: 3 MemCells, 1 MemScene, 2 Dream entries. Deletion proof: sha256:a7f3...
```

Or more surgically:
```
hera: redact decree-31
→ 🟡 REDACTED: Decree #31 tombstoned. Taint log: 0 downstream decisions identified.
```

---

## 4. LangGraph Implementation

### The Sleep Graph

The entire subconscious pipeline is implemented as a separate LangGraph workflow — the **Sleep Graph** — that runs independently from the conscious-plane graphs.

```python
# sleep_graph.py — Olympus Subconscious Pipeline

from langgraph.graph import StateGraph, END
from typing import TypedDict, List

class SubconsciousState(TypedDict):
    cycle_id: str
    raw_cells: List[MemCell]
    salient_cells: List[MemCell]      # Layer 2 output
    scene_candidates: List[MemScene]  # Layer 3a output
    approved_scenes: List[MemScene]   # Layer 3b output
    dream_entries: List[DreamEntry]   # Layer 4 output
    decree_proposals: List[Decree]    # Layer 5 input
    morning_brief: MorningBrief       # Layer 5 output

# Layer 2: Hypnagogic Threshold
def hypnos_threshold(state: SubconsciousState) -> SubconsciousState:
    # Idle detection + salience scoring + cluster seeding
    ...

# Layer 3a: NREM Phase 3a
def archivists_recent_integration(state: SubconsciousState) -> SubconsciousState:
    # Embed + cluster + compress + contradiction detect
    ...

# Athena review of MemScene candidates
def athena_scene_review(state: SubconsciousState) -> SubconsciousState:
    # Elegance + non-redundancy evaluation
    ...

# Layer 3b: NREM Phase 3b
def archivists_deep_integration(state: SubconsciousState) -> SubconsciousState:
    # Test approved scenes against full semantic store
    ...

# Layer 4: REM Simulation
def morpheus_dream(state: SubconsciousState) -> SubconsciousState:
    # Counterfactual scenario generation + distillation
    # ALL outputs tagged speculative: true
    ...

# Layer 5: Distillation
def inner_council_review(state: SubconsciousState) -> SubconsciousState:
    # God-specific review of dream distillates → Decree proposals
    ...

def generate_morning_brief(state: SubconsciousState) -> SubconsciousState:
    # Compile signed Decrees + pending items + blocked items
    ...

# Build the sleep graph
sleep_graph = StateGraph(SubconsciousState)
sleep_graph.add_node("hypnos_threshold", hypnos_threshold)
sleep_graph.add_node("nrem_3a", archivists_recent_integration)
sleep_graph.add_node("athena_review", athena_scene_review)
sleep_graph.add_node("nrem_3b", archivists_deep_integration)
sleep_graph.add_node("morpheus_dream", morpheus_dream)
sleep_graph.add_node("inner_council", inner_council_review)
sleep_graph.add_node("morning_brief", generate_morning_brief)

sleep_graph.set_entry_point("hypnos_threshold")
sleep_graph.add_edge("hypnos_threshold", "nrem_3a")
sleep_graph.add_edge("nrem_3a", "athena_review")
sleep_graph.add_edge("athena_review", "nrem_3b")
sleep_graph.add_edge("nrem_3b", "morpheus_dream")
sleep_graph.add_edge("morpheus_dream", "inner_council")
sleep_graph.add_edge("inner_council", "morning_brief")
sleep_graph.add_edge("morning_brief", END)
```

### The Inner Council — Multi-Agent Subconscious Loop

The Inner Council is the micro-society running inside the subconscious plane — agents whose only job is to improve the outer agents:

| Inner Council Role | Biological Analogue | Olympus God | Function |
|-------------------|--------------------|-----------|---------| 
| **Critic** | Prefrontal evaluation during consolidation | Ares | Red-teams every proposed heuristic before it reaches the gods |
| **Archivist** | Hippocampal selection of what to replay | Hades | Curates long-term memory, deletes junk, manages retention policy |
| **Pattern-Forge** | Neocortical abstraction | Athena | Identifies recurring patterns and drafts new playbooks |
| **Reconciler** | Memory reconsolidation | Apollo | Resolves contradictions between new patterns and existing knowledge |

The Inner Council runs *before* the Olympian Council — it is the quality gate on what proposals reach the gods. A heuristic that doesn't survive the Critic and Reconciler never becomes a Decree proposal.

### Signed Patches — The Inner Council's Output

Inner Council decisions are recorded as **signed patches** — structured JSON objects that can be applied to semantic/procedural memory stores:

```typescript
interface SignedPatch {
  patch_id: string;
  dream_id: string;           // which Dream Log entry this came from
  patch_type: 'heuristic' | 'tool_pattern' | 'safety_rule' | 'memory_schema';
  operation: 'add' | 'update' | 'deprecate';
  content: PatchContent;
  inner_council_signatures: {
    critic: 'approved' | 'rejected' | 'modified';
    archivist: 'approved' | 'rejected';
    pattern_forge: 'authored';
    reconciler: 'approved' | 'conflict_resolved' | 'conflict_flagged';
  };
  dissent_log?: string;       // if any Inner Council member objected
  confidence: number;         // 0-1
  ready_for_decree: boolean;
}
```

Only `ready_for_decree: true` patches become Decree proposals. The rest are logged as "candidate patches" visible in the Dream Log but not advanced to the gods.

---

## 5. The Consent Architecture for Dreams

### The Core Ethical Problem

Every biological dreaming and consolidation system above operates on user data **without the user's full awareness or consent**. In a biological brain, this is ethically neutral — the dreamer and the dreamed-about are the same person. In an AI system serving a user, they are not.

The agent dreams about your sessions. It decides what to remember and what to forget. It forms patterns about you that shape its future behavior toward you. This is not a bug — it is the necessary mechanism of self-improvement. But it requires consent governance that no existing dream system provides.

### Hera's Dream Consent Protocol

Every dream cycle is a potential consent event. Hera governs this through the **Dream Consent Protocol**:

| Dream Stage | Consent Required? | Hera's Role |
|------------|------------------|------------|
| MemCell formation | No (ephemeral by default) | Enforces scope tag; purges session-scoped cells on session end |
| MemScene proposal | Implicit (cycles are user-authorized) | Reviews scope before promotion to Layer 3b |
| Dream Log write | No (speculative only; not recalled) | Can restrict if consent scope = session |
| Signed Patch → Decree | Yes — always | Must stamp every Decree that modifies durable memory |
| Morning Brief delivery | No | Delivers; user may veto any item |
| User-initiated revocation | Triggered by user | Executes; issues three-color receipt |

### The "hera: forget" Command

The terminal exposes a natural language revocation command:

```
hera: forget [natural language description]
```

Examples:
```
hera: forget everything from yesterday's debugging session
→ Scoping... 14 MemCells, 2 MemScenes, 1 Decree found.
→ Confirm purge of all 17 items? [yes/no]
→ yes
→ 🔴 PURGED: 17 items. Deletion proof: sha256:f2a9... Taint log: 3 downstream heuristics flagged.

hera: forget the heuristic about deadline escalation
→ Targeting... Decree #31 identified ("Escalate Zeus priority on deadline mentions").
→ Confirm redaction? This will tombstone the heuristic and taint-log 0 downstream decisions.
→ yes
→ 🟡 REDACTED: Decree #31 tombstoned. Clean taint log.
```

### What Olympus Provides That Nothing Else Does

> *"Your brain was designed to dream. It consolidates while you sleep, prunes what doesn't matter, simulates futures you haven't lived yet, and wakes you up sharper. Every AI agent built before Olympus forgets who it is after a few weeks. Olympus dreams. But unlike your brain — which dreams about you without asking — Olympus asks. Every memory it forms overnight is a consent event. You can read the dream journal. You can veto what it learned. You can tell Hades to forget. We built consent into the subconscious."*

This is not a differentiating feature. This is the ethical standard that all agentic dream systems will eventually be required to meet. Olympus just meets it first.

---

## 6. The Subconscious Console

The **Subconscious Console** is the terminal panel that makes the agentic subconscious visible in real time. It is a first-class UI surface in the Olympus Terminal.

### Panel Layout

```
┌─────────────────────────────────────────────────────────────┐
│  SUBCONSCIOUS CONSOLE  ·  Cycle #14 Active (2h 07m)        │
├──────────────────┬──────────────────┬───────────────────────┤
│  HYPNOS          │  MORPHEUS        │  INNER COUNCIL        │
│  Status: NREM-3b │  Queue: 3 scenes │  Critic: 2 reviews    │
│  Progress: 67%   │  Dreaming: #2    │  Archivist: pruned 7  │
│  Scenes: 4/6 ✓   │  Runtime: 14m    │  Reconciler: OK       │
├──────────────────┴──────────────────┴───────────────────────┤
│  DREAM LOG (live)                                           │
│  ◌ Dream #1: Tool latency pattern — 3 counterfactuals done  │
│  ◌ Dream #2: Research-code context mixing — simulating...   │
│  ○ Dream #3: Pending (scheduled in ~20 min)                 │
├─────────────────────────────────────────────────────────────┤
│  MEMORY DELTA                                               │
│  +2 MemScenes written  ·  7 MemCells compressed            │
│  1 contradiction flagged for Hera  ·  0 Decrees yet        │
├─────────────────────────────────────────────────────────────┤
│  HERA QUEUE                                                 │
│  · MemScene #12: scope conflict (persistent → required)     │
│    [review] [approve with scope restriction] [veto]         │
└─────────────────────────────────────────────────────────────┘
```

### Key Console Features

- **Live progress** — watch each layer execute in real time
- **Dream Log feed** — each dream scenario as it completes
- **Memory delta** — running count of what changed in the semantic store
- **Hera queue** — consent decisions that need user input during the cycle
- **Interrupt controls** — `hypnos: pause cycle` / `morpheus: skip dream #2` / `hera: review now`

The console is available at all times but is most active during overnight dream cycles. During waking hours, it shows the last completed cycle's summary and the pending Morning Brief items.

---

## 7. Build Order

### Day 1 — The Memory Split
- Implement MemCell append-only store (episodic)
- Implement MemScene store (semantic, with Hades audit trail)
- Implement Dream Log store (speculative, user-readable, deletable)
- Consent scope tags on all MemCells; Hera enforces on all MemScene writes

### Days 2–3 — Inner Council Subgraph
- Implement 4-role Inner Council (Critic, Archivist, Pattern-Forge, Reconciler)
- Implement signed patch schema
- Wire Inner Council into the Sleep Graph (runs after Morpheus, before Olympian Council)
- Implement dissent log for Inner Council disagreements

### Day 4 — Signed Patches + Olympian Decree Pipeline
- Wire signed patches → Decree proposals → standard Decree lifecycle (Hera + Hades)
- Implement Morning Brief generation
- Implement `hera: forget` command with three-color receipt

### Day 5 — Subconscious Console
- Build terminal panel showing live cycle state
- Wire Hypnos/Morpheus/Inner Council status feeds
- Implement Hera queue in console (user can review consent decisions mid-cycle)
- Add cycle history (last N cycles with delta summaries)

### Week 2 — Morpheus Dream Quality
- Improve counterfactual scenario generation (better prompting, more varied scenario types)
- Implement cross-session dream linking (REM-equivalent: find patterns across multiple cycles)
- Add user-configurable dream focus: "Morpheus, dream about tool usage patterns this week"
