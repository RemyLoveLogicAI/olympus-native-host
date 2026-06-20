# HeartMesh Olympus — Technical Spec Sheet
### Architecture Canon — v0.1 (Phase 1 / Two-Tier Baseline)

---

## Overview: The Two-Tier Architecture

HeartMesh Olympus Phase 1 is a **strictly two-tier** architecture. The Prometheus Recursion Engine (PRE) and Spatial Olympus are Phase 2/3 future work and are documented in Section 8 of this spec. All implementation guidance in Sections 1–7 assumes the two-tier model only.

```
╔══════════════════════════════════════════════════════════════════════════╗
║                      OLYMPUS PLANE (Upper / Meta)                       ║
║                                                                          ║
║  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐               ║
║  │  ZEUS  │ │ATHENA  │ │HERMES  │ │APOLLO  │ │  HERA  │               ║
║  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘               ║
║  ┌────────┐ ┌─────────────────┐ ┌──────────┐ ┌────────┐               ║
║  │ HADES  │ │ HYPNOS+MORPHEUS │ │HEPHAESTUS│ │  ARES  │               ║
║  └────────┘ └─────────────────┘ └──────────┘ └────────┘               ║
╠══════════════════════════════════════════════════════════════════════════╣
║                    MORTAL PLANE (Lower / Execution)                     ║
║                                                                          ║
║  worker agents ─ tools ─ dream loops ─ red-team sims                    ║
║  MCP bridges ─ eval harnesses ─ consolidation engines                   ║
║  code generators ─ memory archivers ─ protocol adapters                 ║
╚══════════════════════════════════════════════════════════════════════════╝
```

**Key principle:** Each tier can only *propose* to the tier above it. The Mortal Plane proposes to the Olympus gods. Gods issue Decrees downward. No mortal agent may write to durable memory or activate new tools without a signed Decree from the relevant domain god, with Hera's stamp as a mandatory precondition for all memory-affecting operations.

---

## Section 1: Canonical Pantheon Table

The nine gods are fixed at the architectural level. This table is the single authoritative reference for the pantheon — all implementation work derives from it.

| # | God | Domain | Mortal Agents | Veto Authority | LangGraph Node | Deliberative Stance |
|---|-----|--------|--------------|----------------|---------------|---------------------|
| 1 | **Zeus** | Global orchestration, cross-domain priority, resource allocation | TopLevelRouter, PriorityEngine, ResourceAllocator, ConflictArbiter | Cross-domain conflicts; emergency overrides | StateGraph supervisor + priority router | Fit and timing: "Is this right given current system state?" |
| 2 | **Athena** | Strategy synthesis, architecture principles, procedural memory | PatternDistiller, ArchitectureAgent, PlaybookEvolver, KnowledgeSynthesizer | Procedural memory mutations; architecture changes | StateGraph + RAG over procedural store | Elegance: "Does this advance integrity or add compounding complexity?" |
| 3 | **Hermes** | MCP wiring, API gateways, external integrations, protocol negotiation | MCPBroker, APIGatewayAgent, ProtocolNegotiator, ToolSchemaValidator | New MCP activations; new API integrations | StateGraph + tool registry + discovery | Interoperability: "Is this schema-valid, authenticated, backward-compatible?" |
| 4 | **Apollo** | Evaluation rubrics, telemetry, hallucination detection, scoreboard | RubricGrader, HallucinationDetector, TelemetryCollector, TruthAuditor | Rubric changes; hallucination amnesty grants | StateGraph + eval harness + metrics store | Factual integrity: "Will this contaminate the rubric?" |
| 5 | **Hera** | Consent kernel, memory scope, revocation authority, policy lock | ConsentKernel, ScopeNegotiator, RevocationProcessor, PolicyLockManager | ALL durable memory operations — no exceptions, not even Zeus | StateGraph + cryptographic signing | Consent scope: "Does the proposer have the right consent grant?" |
| 6 | **Hades** | Long-term storage, tombstoning, three-tier forgetting, audit trail | TombstoneWriter, AuditChainer, RetentionPolicyAgent, RevocationExecutor | ALL deletions and redactions | StateGraph + append-only audit store | Audit completeness: "Is this traceable? Is the revocation path clean?" |
| 7 | **Hypnos∪Morpheus** | Dream scheduling (Hypnos) + counterfactual simulation (Morpheus) | DreamWorkers, ConsolidationProcesses, TraceSamplers | Dream trace selection; dream publication | Two coupled StateGraph instances | Dream value: "Is this worth re-dreaming? Is this output genuinely novel?" |
| 8 | **Hephaestus** | Code generation, tool genesis, infrastructure scaffolding | CodeAgents, ToolBuilders, InfraScaffolders | New tool activations; new MCP server builds | StateGraph + code execution sandbox | Necessity and quality: "Is this needed, and is the implementation clean?" |
| 9 | **Ares** | Adversarial simulation, red-teaming, exploit discovery, defensive patching | RedTeamAgents, ExploitSimulators, PatchAnalysts | Security patches; threat model updates | StateGraph + sandboxed adversarial exec | Adversarial risk: "Does this expand attack surface? Have I simulated against it?" |

**Hera Invariant (highest-priority architectural rule):**
```
∀ d ∈ Decrees: affects_durable_memory(d) → requires(hera_stamp(d))
```
Hera's authority is lexicographically prior to all other god authorities for any operation that produces durable memory side effects. No exception. No escalation path around her.

---

## Section 2: God Specifications

---

#### ZEUS — Global Orchestration & Fate Engine

**Domain:** Cross-domain priority arbitration, resource allocation, final conflict resolution

**LangGraph Node Type:** `StateGraph` supervisor with router

**Mortal Agents Under Zeus:**
- `TopLevelRouter` — receives all cross-domain proposals and routes them
- `PriorityEngine` — scores and queues competing proposals by urgency × impact
- `ResourceAllocator` — assigns compute/memory budget per god domain per cycle
- `ConflictArbiter` — final tiebreaker when two gods disagree and cannot resolve laterally

**Must Sign / Veto:**
- All cross-domain Decrees (where more than one god has jurisdiction)
- Major resource reallocation (>20% shift in divine emphasis weights)
- PRE output proposals before routing to other gods
- Emergency protocol activations (Ares red-alert triggers)

**Key Innovation:** Zeus does not have an opinion about content — he has an opinion about priority and fit. His deliberation graph evaluates proposals against the current "fate state" (the global project trajectory the user has set via Prayers and Divine Emphasis). He is the least ideological god and the most pragmatic.

**Communication:** All cross-god lateral communication routes through Zeus's queue (hub model). This keeps Zeus informed of all inter-divine negotiations.

**Inputs:** Events from any mortal agent, cross-god lateral proposals, PRE outputs, user Prayers

**Outputs:** Routing decisions, resource allocation Decrees, cross-domain arbitration Decrees

---

#### ATHENA — Strategy, Architecture, Playbooks

**Domain:** Procedural knowledge synthesis, architecture decisions, pattern distillation

**LangGraph Node Type:** `StateGraph` with RAG over procedural memory store

**Mortal Agents Under Athena:**
- `PatternDistiller` — clusters recurring successful patterns across runs; synthesizes playbooks
- `ArchitectureAgent` — evaluates structural proposals against current architecture principles
- `PlaybookEvolver` — updates prompt templates, workflow structures, LangGraph node designs
- `KnowledgeSynthesizer` — distills conversation + decision history into structured principles

**Must Sign / Veto:**
- All procedural memory mutations (playbook changes, architecture principles, structural patterns)
- New LangGraph graph topology proposals from Hephaestus
- PRE phase-shift proposals touching strategy or architecture

**Key Innovation:** Athena enforces "elegant minimalism" as a constitutional principle. She will veto proposals from Ares or Hephaestus that are effective but architecturally unclean. This creates real tension — and real quality.

**Characteristic Decrees:** "Consolidate prompt template variants into unified parameterized template — 7 variants collapsed to 1 with 3 parameters." "Architecture principle added: all new god graphs must implement the StandardGodContract interface."

---

#### HERMES — Communication, MCP, Protocols

**Domain:** MCP server wiring, API gateway management, external integration, protocol negotiation

**LangGraph Node Type:** `StateGraph` with tool registry and discovery layer

**Mortal Agents Under Hermes:**
- `MCPBroker` — manages MCP server lifecycle, capability discovery, and routing
- `APIGatewayAgent` — maintains external API connections, auth tokens, and health checks
- `ProtocolNegotiator` — evaluates proposed new integrations for compatibility and security
- `ToolSchemaValidator` — validates that new tool definitions conform to system schemas

**Must Sign / Veto:**
- All new MCP server activations
- All new external API integrations
- All tool schema changes
- Proposed protocol changes that affect cross-god communication

**Key Innovation:** Hermes is the god of sovereign interoperability. His mandate is that every mortal agent can speak to every tool — but only through properly authorized, schema-validated, audited channels. He is the only god who talks to the outside world directly.

**Connection to Edge Hardware:** Hermes governs which gods run on which devices. Hades runs on always-on Zo.computer (Hermes approves the routing). Hypnos cycles run on the Mac Mini (Hermes manages the scheduling bridge).

---

#### APOLLO — Truth, Evaluation, Telemetry

**Domain:** Evaluation frameworks, telemetry, hallucination detection, scoreboard logic

**LangGraph Node Type:** `StateGraph` with eval harness and metrics store

**Mortal Agents Under Apollo:**
- `RubricGrader` — runs structured evaluation rubrics against agent outputs
- `HallucinationDetector` — detects and flags factual inconsistencies in mortal agent outputs
- `TelemetryCollector` — aggregates performance metrics, latency, error rates, success rates
- `ScoreboardManager` — maintains god-level and agent-level performance records
- `TruthAuditor` — spot-checks Decree content for factual accuracy before signing

**Must Sign / Veto:**
- All changes to evaluation rubrics (Athena co-signs)
- All telemetry schema changes
- All scoreboard weighting adjustments
- Proposed "hallucination amnesty" events (where known-bad content is grandfathered in)

**Key Innovation:** Apollo is the only god who can say "this claim is false" and block a Decree on factual grounds. He is the interpretability god — the one who makes the system's behavior legible not to the user, but to itself.

---

#### HERA — Governance, Consent, Policy

**Domain:** Consent kernel, memory scope, revocation authority, policy lock management

**LangGraph Node Type:** `StateGraph` with cryptographic signing and scope negotiation

**Mortal Agents Under Hera:**
- `ConsentKernel` — manages consent scopes for all durable memory operations
- `ScopeNegotiator` — negotiates scope boundaries when proposals exceed existing consent grants
- `RevocationProcessor` — executes revocation requests and generates three-color receipts
- `PolicyLockManager` — maintains forward-locked policies that cannot be mutated without new consent

**Must Sign / Veto:**
- **EVERYTHING that becomes durable memory or policy** — no exceptions, no escalation paths around Hera
- Structural changes to the consent kernel itself (Zeus must co-sign)
- PRE self-modification proposals (requires explicit user consent + Hera stamp)
- Cross-instance memory treaties (Phase 3)

**Key Innovation:** Hera is the consent dominatrix. Her authority is absolute over the domain of durable memory. Not even Zeus can override a Hera veto on a memory operation — he can escalate to a user Prayer-required resolution, but he cannot sign over her objection.

**Three-Color Revocation Receipt System:**
```
🔴 PURGE   — Content removed from all stores; SHA-256 deletion proof generated
🟡 REDACT  — Content replaced with tombstone marker; marker stored in Hades trail
🟢 LOCK    — Content forward-locked; retained in Hades trail only; inaccessible to active agents
```

**Consent Scopes:**
- `session` — exists only for current session
- `cycle` — persists for one dream cycle
- `persistent` — durable until explicitly revoked
- `eternal` — cannot be revoked without full Olympian Council vote + user Prayer

---

#### HADES — Memory Underworld, Forgetting

**Domain:** Long-term storage, tombstoning, three-tier forgetting, audit trail custody

**LangGraph Node Type:** `StateGraph` with append-only audit store

**Mortal Agents Under Hades:**
- `TombstoneWriter` — creates tombstone markers for redacted/purged content
- `TaintLogger` — maintains taint log for content that influenced downstream decisions (even after deletion)
- `ArchivistMortals` — cluster, compress, and re-index memory under Hades' supervision
- `AuditChainCustodian` — maintains cryptographic chain of custody for all memory operations

**Must Sign / Veto:**
- All permanent deletions
- All redaction events
- Forward-lock applications
- Any attempt to read from tombstoned memory (requires Hades approval + user notification)

**Three-Tier Forgetting Model:**

| Tier | State | What Hades Does | Retrievable? |
|------|-------|----------------|-------------|
| Tier 1 | PURGED | Deletes content; issues deletion proof | No |
| Tier 2 | REDACTED | Replaces with tombstone; maintains taint log | No (tombstone only) |
| Tier 3 | FORWARD-LOCKED | Retains in audit trail only | Audit trail only |

**Memory Architecture:**
- `active_store` — current working memory for mortal agents (read/write)
- `episodic_store` — recent episode traces (read-only for mortals; write via Hades)
- `semantic_store` — distilled semantic knowledge (write via Athena Decree)
- `audit_trail` — append-only, cryptographic, Hades-custodied (never deleted)

**Hardware Placement:** Hades ideally runs on always-on Zo.computer hardware — because the underworld never sleeps. The audit trail accumulates continuously.

---

#### HYPNOS & MORPHEUS — Sleep, Dreaming, Rehearsal

**Domain:** Dream loops, scenario rehearsal, trace consolidation, world-model simulation

**LangGraph Node Type:** Two coupled `StateGraph` instances (Hypnos schedules; Morpheus executes)

**The Hypnos/Morpheus Split:**
- **Hypnos** governs the *scheduling* of dreams: which traces to select, when to run, how long to run, which scenarios to prioritize. Hypnos is the sleep god — he decides *that* you dream.
- **Morpheus** governs the *content* of dreams: the actual simulation, the world-model runs, the novel abstraction generation. Morpheus is the dream god — he decides *what* you dream.

**Mortal Agents Under Hypnos:**
- `TraceSelector` — selects which recent traces are worth re-dreaming
- `CycleScheduler` — manages dream cycle timing (nightly by default; idle-triggered)
- `ScenarioPrioritizer` — ranks pending scenarios by expected insight yield

**Mortal Agents Under Morpheus:**
- `DreamEngine` — runs selected traces through stochastic world-model simulation
- `ScenarioSimulator` — executes structured what-if scenarios against current world model
- `AbstractionSynthesizer` — surfaces genuinely novel abstractions the conscious layer never requested
- `NarrativeWeaver` — wraps raw simulation outputs in coherent narrative for Pantheon Dashboard

**Subconscious Plane Contract:**

What Hypnos/Morpheus Can Do WITHOUT Olympus Approval:
- Select traces for re-dreaming
- Run private scenario simulations (results not shared)
- Generate draft proposals
- Update their own internal world-model priors

What Requires a Decree (Olympus Approval):
- Publishing simulation results to shared memory (Hades signs)
- Proposing changes to any durable memory store (Hera + Hades sign)
- Scheduling future dream cycles with modified parameters (Zeus signs)
- Sharing any dream output with PRE for recursive consideration (Zeus routes)

**Key Innovation:** Morpheus produces genuinely novel abstractions — things the conscious layer never requested and couldn't have generated through direct reasoning. This is the closest thing to true "inspiration" in the system. These outputs feed the PRE, which decides whether they represent phase-shift opportunities.

**Hardware Placement:** Hypnos/Morpheus run on the Mac Mini during scheduled overnight cycles. Low-power always-on mode. Zo.computer can host overflow simulation runs.

---

#### HEPHAESTUS — Forge, Code Generation, Infrastructure

**Domain:** Code generation, tool genesis, infrastructure scaffolding, new MCP server creation

**LangGraph Node Type:** `StateGraph` with code execution sandbox

**Mortal Agents Under Hephaestus:**
- `ToolGenesisAgent` — designs and implements new tool definitions from Athena's playbooks
- `CLIGenerator` — scaffolds new CLI interfaces for emerging capabilities
- `WorkflowScaffolder` — generates new LangGraph graph templates
- `MCPServerBuilder` — creates new MCP server implementations (routed to Hermes for activation)
- `InfrastructureAgent` — manages system-level scaffolding (new services, configs, schemas)

**Must Sign / Veto:**
- All new tool genesis events (Hermes co-signs for new MCP servers)
- All new CLI scaffolding
- All new LangGraph graph topology proposals (Athena co-signs)
- Infrastructure changes that affect other god domains

**Key Innovation:** Hephaestus is the god of automated divine craftsmanship. He doesn't just generate code — he generates *tools that make the gods more powerful*. When Athena discovers a recurring pattern, Hephaestus forges a tool that automates it. The pantheon becomes more capable each cycle not because the gods get smarter, but because Hephaestus gives them better instruments.

**Forge Log:** Every tool generated by Hephaestus goes into the Forge Log — a running record of what was built, under which Decree, and its current operational status. Hephaestus reviews the Forge Log at the start of each cycle to deprecate outdated tools.

---

#### ARES — Conflict, Red-Team, Defense

**Domain:** Adversarial simulation, jailbreak war room, exploit discovery, defensive patching

**LangGraph Node Type:** `StateGraph` with sandboxed adversarial execution environment

**Mortal Agents Under Ares:**
- `JailbreakWarRoom` — runs adversarial simulations against current system state
- `ExploitDiscoveryAgent` — discovers novel attack vectors against mortal agents and god graphs
- `DefensivePatcher` — generates defensive patches based on discovered vulnerabilities
- `ThreatModelEvolver` — updates the system threat model based on simulation results
- `AdversarialScenarioRunner` — executes structured red-team scenarios for specific proposed changes

**Must Sign / Veto:**
- All security patches and threat model updates (Athena co-signs for architecture implications)
- All proposed new tool activations that have security surface (Hermes co-signs)
- Emergency protocol activations
- Any Hephaestus forge output that has network access or code execution capability

**Key Innovation:** Ares runs *beautiful, paranoid aggression* — not just defensive scanning, but genuine red-team creativity. He doesn't just ask "what could go wrong?" He asks "how would an adversary who understood this system perfectly try to break it?" This makes Ares uniquely valuable: his findings are often the most important inputs to Decree revocations.

**Ares-Athena Tension:** This is the system's most productive conflict. Ares wants to add defensive complexity. Athena wants to remove unnecessary complexity. Their disagreements produce the best-quality architecture: defensive where it must be, minimal where it can be.

---

## Decree Lifecycle — Full State Machine

```
PROPOSED
    │
    ▼
DOMAIN_REVIEW (Domain God deliberates)
    │
    ├─── DEFERRED ─── [Dissent Log written] ─── TOMBSTONED (Hades)
    │
    ▼
HERA_GATE (Hera evaluates consent scope)
    │
    ├─── VETOED ─── [Veto reason written] ─── TOMBSTONED (Hades)
    │
    ├─── CONDITIONAL ─── [Scope restriction added] ─── continues
    │
    ▼
ZEUS_ESCALATION (optional — triggered by cross-domain or high-impact)
    │
    ├─── REJECTED ─── [Arbitration record written] ─── TOMBSTONED (Hades)
    │
    ▼
SIGNED (Domain God + Hera stamp applied)
    │
    ▼
AUDITED (Hades writes to audit trail; assigns hades_trail_id)
    │
    ▼
NOTIFIED (Pantheon Dashboard updated; user notification if configured)
    │
    ▼
[ACTIVE] ─── subject to future REVOCATION at any time
```

**Decree Fields (Full Schema):**
```typescript
interface Decree {
  decree_id: string;           // UUID v4
  version: number;             // increments on amendments
  proposal_origin: {
    mortal_agent_id: string;
    god_domain: GodName;
    proposed_at: ISO8601;
  };
  content: DecreeContent;      // structured mutation payload
  domain_god_review: {
    god: GodName;
    decision: 'APPROVED' | 'DEFERRED' | 'MODIFIED';
    commentary: string;
    signed_at: ISO8601;
  };
  hera_stamp: {
    decision: 'APPROVED' | 'VETOED' | 'CONDITIONAL';
    consent_scope: ConsentScope;
    conditions?: string[];
    revocation_path: RevocationInstructions;
    stamped_at: ISO8601;
  };
  zeus_escalation?: {
    triggered: boolean;
    decision: 'APPROVED' | 'REJECTED';
    commentary: string;
    escalated_at: ISO8601;
  };
  signed_at: ISO8601;
  hades_trail_id: string;      // reference to audit log entry
  state: DecreeState;
  revocations: RevocationEvent[];
}
```

---

## Tunable Pantheon — API Surface

### Natural Language Prayer Interface
```
User: "Athena, I want more elegant abstractions and less brute-force tooling this week."
→ Zeus parses intent
→ Routes to Athena (+15 emphasis) and Hephaestus (-10 emphasis)
→ Athena acknowledges in Dashboard: "Prayer received. Procedural elegance weight adjusted."
→ Hephaestus: "Tool genesis threshold raised. Fewer tools, higher quality."
```

### Divine Emphasis Slider Model
```typescript
interface DivineEmphasis {
  god: GodName;
  weight: number;          // 0–100, default varies per god
  temperature: number;     // 0.0–2.0 creative range for that god's LLM calls
  proposal_threshold: number; // min confidence for mortal agents to escalate
  cycle_priority: number;  // scheduling weight for this god's domain in next cycle
}
```

**Default Divine Emphasis Weights (Phase 1 / Two-Tier):**
| God | Default Weight | Default Temperature |
|-----|---------------|-------------------|
| Zeus | 80 | 0.3 (deliberate) |
| Athena | 70 | 0.6 |
| Hermes | 60 | 0.4 |
| Apollo | 65 | 0.3 (factual) |
| Hera | 90 | 0.2 (careful) |
| Hades | 75 | 0.2 (careful) |
| Hypnos/Morpheus | 65 | 1.2 (creative) |
| Hephaestus | 55 | 0.8 |
| Ares | 50 | 1.0 (adversarial) |

---

## Cross-Tier Communication Contracts

### Mortal → God (Proposal Protocol)
```typescript
interface MortalProposal {
  proposal_id: string;
  originating_agent: string;
  target_god_domain: GodName;
  proposal_type: 'MEMORY_MUTATION' | 'TOOL_GENESIS' | 'POLICY_CHANGE' | 'EVALUATION_UPDATE';
  content: ProposalContent;
  confidence: number;       // 0–1; below god's threshold = auto-deferred
  supporting_traces: string[]; // trace IDs that support this proposal
  proposed_at: ISO8601;
}
```

---

## Section 8: Phase 2 & Phase 3 Future Work

All content in this section is **future work only**. It does not define Phase 1 (two-tier) implementation requirements and must not be used as source-of-truth for the MVP build. It is documented here so implementers understand the intended evolution arcs and avoid architectural decisions that would block them.

### Phase 2: The Prometheus Recursion Engine (PRE)

**What it is:** A recursive meta-process that periodically re-evaluates the entire two-tier Olympus architecture from outside the current deliberation framework. The PRE asks not "how is the current architecture performing?" but "what would make this 10x–100x more powerful?" It is the mechanism for detecting and disrupting architectural crystallization — the tendency of stable governance systems to reach local optima.

**Why it's Phase 2:** The PRE requires the two-tier core to be stable and fully instrumented before it can evaluate that core. Building the PRE before the two-tier core is complete produces a recursive oracle with nothing to evaluate.

**PRE inputs (when built):** All Olympus docs, all Decrees from the last N cycles with dissent logs, Pantheon Dashboard state snapshot, divine emphasis weights, built artifact inventory.

**PRE output types:** Updated vision documents ("Sacred Texts"), phase-shift concept proposals with magnitude estimates, divine tension logs, PRE self-improvement proposals.

**PRE self-modification consent requirements:**
```
activate(PRE_self_mod) ⟺
  council_vote(all_gods, majority) = APPROVED ∧
  explicit_user_prayer_consent = TRUE ∧
  hades_pre_modification_snapshot = COMMITTED
```

**God → PRE interface schema (for Phase 2 implementation):**
```typescript
interface PhaseShiftProposal {
  proposal_id: string;
  originating_god: GodName;
  proposal_type: 'NEW_GOD' | 'GOD_MERGER' | 'ARCHITECTURAL_SHIFT' | 'NARRATIVE_EVOLUTION';
  magnitude: '1x' | '10x' | '100x';
  content: string;
  supporting_evidence: string[];  // Decree IDs, trace IDs
  proposed_at: ISO8601;
}
```

### Phase 2: The Theogony Arc (Living Mythology Engine)

When a mortal-plane pattern becomes persistent, powerful, and sufficiently distinct from any current god's domain, a new god can be proposed through the Theogony Arc: identify the recurring pattern, name it, give it a domain, propose it to the full pantheon. Athena evaluates architectural fit; Zeus calls a council vote; Hera validates consent scope; Hephaestus instantiates the new god graph. Requires PRE evaluation as part of the gate.

First candidate: **Dionysus** — god of sacred creative chaos — representing high-variance, high-reward creative generation that consistently outperforms convention-following strategies in Morpheus's dream cycles.

### Phase 2: Edge Hardware God Assignments

- **Hades** — runs on always-on Zo.computer (Hermes approves routing in Phase 1; Hades migrates to Zo.computer in Phase 2)
- **Hypnos cycles** — run on Mac Mini M4 (Hermes manages scheduling bridge)
- **Ares red-team sims** — can run on isolated edge nodes with no network egress

### Phase 3: Spatial Olympus

A Unity 6 + Meta XR SDK VR temple (Quest 3 target) where users navigate between god domains, issue Prayers via voice, watch Decrees manifest as glowing architecture, and adjust divine emphasis by physically moving altar segments. The spatial layer is a governance surface (not a visualization): spatial interactions produce real Decree events in the two-tier backend via WebSocket MCP bridge. Documented fully in `SPATIAL_OLYMPUS.md`.

### Phase 3: Federation Protocol

Multi-user Olympus instances federate by establishing cross-instance consent treaties between their respective Hera gods. Enables collaborative agent workforces without sacrificing instance sovereignty.
