# HeartMesh Olympus PRD
### Product Requirements Document — v0.1

---

## Executive Summary

HeartMesh Olympus is a two-tier mythic governance layer for sovereign self-improving agentic systems. A fixed pantheon of nine archetypal meta-agents (gods) supervises a fluid civilization of mortal worker agents, turning subconscious dream/consolidation/critique processes into signed, receipted, revocable **Decrees**. The result: the first agentic system with legible inner politics, consent-native evolution, and a tunable self-improvement interface.

---

## Problem Statement

### The Governance Void

Every production agentic system faces the same three unsolved problems:

**1. Illegibility.** When an agent system evolves overnight — updating its memory, proposing new tools, running adversarial simulations — users cannot see what changed, what was attempted, what was rejected, or why. The inner life of the system remains a black box.

**2. Unaccountable self-improvement.** Systems that self-improve (via dream loops, consolidation, critique cycles) do so without a consent mechanism. Changes accumulate without signatures. There is no revocation path. There is no dissent log. The system just... becomes something different, with no record of the journey.

**3. No governance architecture.** Flat swarms of agents have no mechanism for resolving conflicts between subsystems. When the memory agent and the security agent disagree, there is no arbitration layer. When a dream engine proposes a change that conflicts with a consent boundary, there is no veto authority. The conflict either silently resolves (badly) or crashes the system.

### Why Existing Approaches Fail

| Approach | What It Gets Right | What It Fails |
|---------|------------------|--------------|
| Flat multi-agent frameworks | Task parallelism | No governance, no legibility |
| Logging/observability layers | Post-hoc visibility | No real-time governance, no user agency |
| HITL approval loops | Consent on individual actions | Doesn't scale to overnight batch processes |
| Black-box subconscious | Powerful self-improvement | Zero legibility or consent |
| Restrictive constraint systems | Safety | Sacrifices capability and sovereignty |

None of these solve the fundamental problem: **there is no constitutional layer** that can hold the agentic subconscious accountable to the conscious user, in real time, with revocation authority, through a legible interface.

---

## Solution

HeartMesh Olympus introduces a **two-tier mythic governance architecture**:

1. **Olympus (Meta-Plane):** Nine archetypal meta-agents (gods), each governing a domain of the agentic architecture. Gods deliberate, arbitrate, approve mutations, and issue signed Decrees. They never execute tasks directly — they govern the civilization that executes tasks.

2. **Mortal Plane:** The existing, fluid civilization of worker agents, tools, dream loops, and red-team simulators. Organized under god domains. Generates proposals; receives Decrees.

3. **The Decree Lifecycle:** Every significant mutation to memory, policy, tooling, or behavior follows a structured approval path: Proposal → Domain God → Hera Gate → (optional Zeus) → Signed Decree → Hades Audit Trail → Dashboard Notification.

4. **The Tunable Pantheon:** Users can adjust divine emphasis through natural language Prayers or sliders. This directly changes priority weighting and temperature in relevant god graphs, making the next sleep cycle reflect user intent.

---

## Target Users

### User 1: The Sovereign Builder
**Profile:** Power user. Runs their own agent infrastructure — MCP servers, LangGraph graphs, dream loops, multiple profiles. Has a local Mac Mini + cloud stack. Uses agents for high-stakes work: infrastructure, code generation, content strategy, business intelligence.

**Core Need:** Understand what my agents did overnight without reading logs. Be able to tune their direction without touching code. Have provable consent for every durable memory change.

**Success Signal:** Opens Pantheon Dashboard every morning and can explain, in two sentences, what the pantheon decided last night and why.

### User 2: The Creative/Adult Content Power User
**Profile:** Uses agents for creative production — content generation, image/video enhancement, VR scene scripting, persona management. Needs high creative autonomy combined with hard consent boundaries around what gets stored and what gets shared.

**Core Need:** Maximize creative output (Morpheus dreaming hotter strategies, Hephaestus forging new visual tools) without leaking sensitive preferences or work into durable memory without consent. Tune the creativity/safety dial without asking for permission.

**Success Signal:** Can tell Morpheus to dream harder and Hera to lock down training data leakage without a single config file change.

### User 3: The Enterprise/Team Orchestrator
**Profile:** Manages multiple agent teams across business projects. Needs governance for compliance, audit trails for reporting, and clear executive visibility into "how the agent workforce evolved."

**Core Need:** Zeus-level resource allocation across projects. Hera-level consent for any cross-project memory. Pantheon Dashboard as the executive view that doesn't require reading raw logs.

**Success Signal:** Can produce a one-page "overnight agent governance summary" from the Decree log, audit-ready.

---

## Feature Requirements — MVP (Phase 1)

### F1: Pantheon Dashboard
**Description:** A visual + textual interface showing all 9 gods' current state.

**Per-God Panel displays:**
- Active Decrees (signed, with timestamp and Hera stamp)
- Pending proposals (in deliberation)
- Recent dissent events (with dissent log link)
- Current divine emphasis weight (0–100)
- "God mood" indicator (derived from recent proposal acceptance rate)

**Acceptance Criteria:**
- All 9 god panels visible simultaneously
- Decree feed sorted by timestamp, filterable by god
- Dissent log accessible per deferred Decree
- Real-time or near-real-time updates during active dream cycles

---

### F2: 9-God Pantheon (Defined Domains)
**Description:** Nine LangGraph supervisor graphs, each implementing one god's deliberation logic.

| God | Domain | Veto Authority |
|-----|--------|---------------|
| Zeus | Global orchestration, cross-domain priority | Final arbiter on cross-domain conflicts |
| Athena | Strategy, architecture, procedural memory | Procedural memory mutations |
| Hermes | MCP wiring, API gateways, protocols | New integrations and tool schemas |
| Apollo | Evaluation, telemetry, hallucination detection | Evaluation and scoreboard logic |
| Hera | Consent, governance, policy | Everything that becomes durable memory/policy |
| Hades | Long-term storage, tombstoning, forgetting | All deletions and redactions |
| Hypnos & Morpheus | Dream loops, scenario rehearsal | Dream trace selection |
| Hephaestus | Code gen, tool genesis, infrastructure | New tools, MCP servers, CLIs |
| Ares | Red-teaming, adversarial simulation | Security patches and threat models |

**Acceptance Criteria:**
- Each god has a defined input schema (proposal events from mortal domain)
- Each god has a defined output schema (Decree or DEFERRED with dissent log)
- Gods can communicate laterally (Ares can flag to Athena; Hephaestus can query Hermes)
- Hera is invoked on every Decree path, no exceptions

---

### F3: Decree Lifecycle
**Description:** The structured approval pipeline for all significant mutations.

**States:**
```
PROPOSED → DOMAIN_REVIEW → HERA_GATE → [ZEUS_ESCALATION] → SIGNED → AUDITED → NOTIFIED
                                    ↓
                                DEFERRED (with dissent log)
                                    ↓
                               TOMBSTONED (Hades)
```

**Fields per Decree:**
- `decree_id` (UUID)
- `proposal_origin` (mortal agent ID + god domain)
- `content` (structured mutation payload)
- `domain_god_signature` (god name + timestamp + commentary)
- `hera_stamp` (APPROVED / VETOED / CONDITIONAL)
- `zeus_escalation` (bool + commentary if escalated)
- `signed_at` (timestamp)
- `hades_trail_id` (audit log reference)
- `revocation_path` (pre-computed revocation instructions)

**Acceptance Criteria:**
- Every Decree has a complete signed trail
- Revocation can be triggered by user in <5 seconds with visible receipt
- Deferred Decrees have dissent log with all objecting god commentary
- Signed Decrees visible in Dashboard within 30 seconds of signing

---

### F4: Prayers (User Invocations)
**Description:** Natural language interface for users to invoke specific gods directly.

**Prayer Format:** "Athena, prioritize elegant abstraction in the next cycle."

**Processing:**
1. Prayer parsed by Zeus (natural language → god-specific intent)
2. Relevant god receives Prayer as high-priority input
3. God acknowledges Prayer in its next deliberation cycle
4. Response visible in Dashboard: "Athena received your Prayer. Emphasis adjusted. Next cycle: +20 procedural elegance."

**Acceptance Criteria:**
- Prayer accepted via text input and voice
- Zeus routes correctly to relevant god(s) in 100% of well-formed Prayers
- Acknowledgment visible in Dashboard within one cycle
- Prayer history stored with impact record ("this Prayer produced Decree #47")

---

### F5: Divine Emphasis Tuning
**Description:** Slider-based interface (0–100) for adjusting each god's priority weight in the system.

**Effect:** Changing a god's emphasis weight adjusts:
- Scheduling priority (higher emphasis = more dream compute allocated to that god's domain)
- Temperature of that god's deliberation graph (higher = more creative/aggressive proposals)
- Proposal acceptance threshold (lower = easier for mortal agents to get Decrees signed)

**Acceptance Criteria:**
- 9 sliders, one per god (grouped: Olympian Council view)
- Changes take effect in next sleep cycle (within 24 hours or next triggered cycle)
- Historical emphasis curve visible per god (how tuning has changed over time)
- "Reset to defaults" available

---

### F6: Consent-Native Decree System (Hera Gate + Hades Audit)
**Description:** Every Decree passes through Hera before signing. Hades maintains the full audit trail. Revocation produces a three-color receipt.

**Three-Color Revocation Receipt:**
- 🔴 RED — Content purged (removed from all memory stores)
- 🟡 YELLOW — Content redacted (replaced with tombstone marker)
- 🟢 GREEN — Content forward-locked (retained in audit trail only; inaccessible to active agents)

**Acceptance Criteria:**
- Revocation completes in <5 seconds for any single Decree
- Three-color receipt visible to user immediately
- Revocation is cryptographically verifiable (Hades trail hash changes on revocation)
- Hera can issue conditional consent (CONDITIONAL stamp = approved with scope restriction)

---

### F7: Dream Loop Integration (Hypnos/Morpheus)
**Description:** Dream loops run under Hypnos/Morpheus supervision. They consolidate traces, run world-model simulations, and generate proposals for other gods.

**What Hypnos/Morpheus Can Do Without Olympus Approval:**
- Select which traces to re-dream
- Run private scenario simulations
- Generate draft proposals

**What Requires Olympus Approval (via Decree):**
- Publishing simulation results to shared memory
- Proposing changes to any durable memory store
- Scheduling future dream cycles with modified parameters

**Acceptance Criteria:**
- Dream cycles visible in Dashboard (in-progress indicator)
- Proposal stream from Hypnos/Morpheus visible as Pantheon feed
- Zeus can trigger an emergency dream cycle via Prayer
- Hypnos schedule configurable (default: nightly at system idle)

---

## Feature Requirements — Phase 2 (Theogony Arc)

### F8: Self-Evolving Pantheon (God Genesis)
**Description:** When a mortal pattern becomes sufficiently powerful and consistent, Athena + Zeus can propose the elevation of a new god.

**Trigger:** A mortal agent pattern achieves >N successful Decree contributions over M cycles, with consistent domain specificity.

**Process:**
- Athena identifies candidate pattern, drafts "Theogony Proposal"
- Zeus circulates to all gods for vote (majority required)
- Hera validates consent scope of new god's domain
- New god graph instantiated; pantheon expanded
- Pantheon Dashboard gains new god panel

**Example:** Dionysus (Creative Chaos) — a pattern of high-variance, high-reward creative proposals from Morpheus mortal agents becomes a new god governing "sacred randomness" and "generative surprise."

---

## Feature Requirements — Phase 3 (Federation)

### F9: Multi-User Olympus Federation
**Description:** Different Olympus instances can form agreements — share Decrees, negotiate cross-instance consent treaties.

**Use Case:** Two enterprise users whose agent workforces collaborate. Their Zeus instances negotiate compute allocation. Their Hera instances establish cross-instance memory consent treaties.

**Technical:** Federated Olympus protocol — signed Decree exchange with cross-instance Hera handshake.

---

## Success Metrics

### Hackathon / Demo Metrics
| Metric | Target |
|--------|--------|
| Judge unprompted repetition rate | >50% of judges repeat "Mount Olympus governing the agent civilization" |
| Demo legibility (30-second test) | User explains last night's Pantheon activity in <30 seconds |
| Revocation demo completion | <5 seconds, visible three-color receipt |
| Prayer-to-acknowledgment latency | <30 seconds in demo mode |

### Early User Metrics (First 30 Days)
| Metric | Target |
|--------|--------|
| Daily Pantheon Dashboard opens | >1 per active user per day |
| Prayers issued per week | >3 per active user |
| Decree legibility score | Users correctly describe Decree content 80%+ of the time without prompted explanation |
| Revocation usage | >0 per user per month (signals real trust investment) |

---

## Non-Goals (MVP)

- Full self-evolving new god genesis (Phase 2)
- Multi-user Olympus federation (Phase 3)
- Mobile app (Pantheon Dashboard is web-first)
- Real-time voice Prayer with streaming acknowledgment (post-MVP)
- Public Decree sharing / cross-user Pantheon visibility
- VR/spatial Pantheon interface
- Custom mortal agent definition by end users (gods only in MVP)

---

## Open Questions (Requiring Decisions Before Implementation)

**Q1: God Graph Isolation**
Should each god graph run in its own process/container, or share a process with isolation at the code level? Process isolation gives true independence and crash containment; shared process gives lower latency. Recommendation: shared process with logical isolation for MVP, process isolation for Phase 2.

**Q2: Hera Veto Semantics**
When Hera vetoes a Decree, does it go directly to Hades (tombstoned) or return to the mortal agent with a rejection reason? The latter enables iteration but creates a feedback loop that could be gamed. Recommendation: VETOED Decrees go to Hades with full dissent log; mortal agents can re-propose only after a configurable delay.

**Q3: Dream Cycle Triggering**
Should dream cycles be purely scheduled (cron-based), event-triggered (idle detection), user-triggered (via Prayer), or all three? All three is most powerful but adds complexity. Recommendation: scheduled + Prayer-triggered for MVP; idle detection as Phase 1.5.

**Q4: Pantheon Dashboard Persistence**
Is the Dashboard a long-running web app, a CLI dashboard, or both? The web app is more accessible; the CLI is more sovereign. Given the target user profile (Sovereign Builder), CLI with web companion is ideal. Recommendation: TUI as primary, web as secondary, both read from the same Decree store.

**Q5: Cross-God Communication Protocol**
When Ares needs to alert Athena, does it go through Zeus (hub model) or directly (mesh model)? Hub model is simpler and keeps Zeus informed; mesh model is faster but Zeus loses visibility. Recommendation: hub model for MVP (all cross-god communication routes through Zeus queue), mesh model available for time-sensitive security alerts.
