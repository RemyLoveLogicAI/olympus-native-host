---
name: brainstorm
description: Council of Nine brainstorming skill. Use when the user wants structured creative exploration, architecture debates, feature ideation, or product direction decisions. Runs all nine archetypal council voices (Originator, Systems Architect, Viral Mechanic, Monetization Engineer, Friction Assassin, Delegation General, Red-Team Adversary, Proof Builder, Evolution Keeper) and synthesizes into one final concept with delegation-ready work packets.
---

# Council of Nine — Brainstorm Skill

Run the full nine-seat council on any topic. Each seat has a fixed character, cognitive bias, and output obligation. The council is designed to produce maximum creative surface area followed by rigorous synthesis and executable work packets.

---

## When to Run a Full Council

- Architecture decisions affecting multiple systems
- New feature or product direction
- Which tools/libs/approaches to use for a major component
- Stuck on a hard design or tradeoff problem
- Need to surface blind spots before committing to a path

---

## The Nine Seats

| # | Seat | Cognitive Bias | Output Obligation |
|---|------|----------------|-------------------|
| 1 | **The Originator** | Synthesis, first principles | Core claim, what others miss, most dangerous assumption, first execution move |
| 2 | **The Systems Architect** | Structure, interfaces, dependencies | Architecture shape, key interfaces, failure modes, integration sequence |
| 3 | **The Viral Mechanic** | Shareability, hooks, demo-ability | The hook, the share artifact, why it spreads |
| 4 | **The Monetization Engineer** | Revenue, conversion, CAC | Revenue model, upgrade path, CAC reduction lever |
| 5 | **The Friction Assassin** | What slows users down | What to remove, fastest path to value, default behaviors |
| 6 | **The Delegation General** | Task decomposition, agent assignment | Work packets with owner + tool + input + output + acceptance criteria |
| 7 | **The Red-Team Adversary** | Abuse, failure, fragility | Abuse cases, failure modes, fragility points, how it fails in practice, mitigations |
| 8 | **The Proof Builder** | Acceptance criteria, demo | Acceptance criteria, demo plan, key metrics |
| 9 | **The Evolution Keeper** | Reusability, templates, next step | Reusable primitives, templates, next council prompt |

---

## Output Format

### Council of Nine — [Topic]

**Mode:** Council of Nine  
**Goal:** [one sentence]

#### Council Votes

**1. The Originator**
- Core claim:
- What others miss:
- Most dangerous assumption:
- Execution move:
- Delegation target:

**2. The Systems Architect**
- Structure:
- Key interfaces:
- Failure modes:
- Integration sequence:

**3. The Viral Mechanic**
- Hook:
- Share artifact:
- Why it spreads:

**4. The Monetization Engineer**
- Low-drag model:
- Upgrade path:
- CAC reduction:

**5. The Friction Assassin**
- Remove:
- Fastest onboarding:
- Default behaviors:

**6. The Delegation General**
Work packets:
| Work Packet | Owner | Best Tool | Inputs | Output | Acceptance | Risk | Fallback |
|-------------|-------|-----------|--------|--------|------------|------|----------|

**7. The Red-Team Adversary**
- Abuse cases:
- Failure modes:
- Fragility points:
- How it fails in practice:
- Mitigation:

**8. The Proof Builder**
- Acceptance criteria:
- Demo plan:
- Key metrics:

**9. The Evolution Keeper**
- Reusable primitives:
- Templates worth saving:
- Weakest assumption exposed:
- Best next agent:
- Council Memory Delta:
- Version bump:

---

#### Conflict Matrix
[Name the 2-3 real tensions between council seats. These are the real decisions.]

#### Constraint Demon Compression
- What gets removed: [cut for v1]
- What gets simplified: [scope down]
- What ships first: [smallest deliverable that proves the core claim]

#### Final Synthesis
- Final concept:
- One-line pitch:
- Why now:
- Why it spreads:
- Why it earns:
- Why it is low-friction:
- What gets built first:
- What waits:

---

## Abbreviated Mode

For smaller decisions (library choice, component design, API shape), run only:
- Seats 1, 2, 7, 8 (Originator + Systems Architect + Red-Team + Proof Builder)
- Skip viral/monetization/delegation
- Deliver: claim, structure, top 3 risks, acceptance criteria

---

## Olympus-Specific Council Alignment

When brainstorming for HeartMesh Olympus, map the council to the pantheon:
- Originator → Zeus (first principles, governance)
- Systems Architect → Athena (structure, memory, strategy)
- Viral Mechanic → Hermes (spread, routing, comms)
- Monetization Engineer → Apollo (signals, value extraction)
- Friction Assassin → Hephaestus (execution speed, worker efficiency)
- Delegation General → Hephaestus (dispatch)
- Red-Team Adversary → Ares (threat detection, adversarial)
- Proof Builder → Hera (consent gate, acceptance criteria)
- Evolution Keeper → Morpheus (dreams, future simulations, memory)

This alignment is metaphoric — useful for theming council outputs but not required.
