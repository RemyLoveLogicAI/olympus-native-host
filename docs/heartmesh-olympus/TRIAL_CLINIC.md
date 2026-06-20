# HeartMesh Olympus — Trial Clinic
### 90-Minute Facilitated Discovery Session · Facilitator Script & Participant Guide
**Version:** 0.1 Canon  
**Format:** In-person or remote (Zoom + shared Dashboard)  
**Participants:** 2–6 (ideal: 3–4 power users with existing agentic stacks)  
**Prerequisite:** Olympus installed; at least one prior overnight dream cycle completed

---

## Pre-Session Screening Criteria

This session is designed for **power users who already run production agentic stacks**. Screen participants against all three criteria before accepting them:

| Criterion | Minimum Bar | Disqualifying Condition |
|-----------|-------------|------------------------|
| **Active agentic stack** | At least one running LangGraph graph, AutoGen workflow, or custom agent pipeline | Uses only ChatGPT/Claude directly without any automation layer |
| **Overnight compute** | Has run an agent job that produced output without human supervision | Only runs agents synchronously during working hours |
| **Memory awareness** | Has thought about what their agents remember and what they don't | Has never considered agent memory as a design decision |

**Ideal participant profile:** Power builder with MCP servers, LangGraph production graphs, and an existing (if informal) overnight processing setup. Has felt the Governance Void even if they don't have a name for it.

**Disqualify if:** Participant has never run an agent overnight, doesn't know what a memory store is, or expects a product demo rather than a discovery session.

**Screen via pre-session question:** "Tell me about the last time your agents did something overnight that surprised you — either good or bad." A participant who can answer this concretely is the right participant.

---

## Session Overview

| Act | Duration | Name | Core Goal |
|-----|----------|------|-----------|
| 0 | 10 min | **Invocation** | Reset to mythic framing; break product-demo expectations |
| 1 | 15 min | **Read the Gods** | First contact with Pantheon Dashboard; develop basic god literacy |
| 2 | 20 min | **Your First Prayer** | Direct god invocation; observe real-time acknowledgment |
| 3 | 15 min | **Live Dream Cycle** | Watch Hypnos/Morpheus work; read a dream output in real time |
| 4 | 15 min | **The Decree Deep-Dive** | Read one Decree as a narrative; develop dissent-log literacy |
| 5 | 5 min | **Revoke Something** | Consent in action; three-color receipt |
| 6 | 10 min | **Wild Card** | The Dionysus scenario: what new god would you birth? |

**Total:** 90 minutes

**Facilitator Note:** This is not a linear demo. Every Act should feel like discovery, not instruction. The session succeeds when participants start using mythic language without prompting ("what would Athena say about this?"). Your job is to create the conditions for that language to emerge naturally — not to explain the system, but to make the system explain itself.

---

## Pre-Session Setup Checklist

- [ ] Olympus installed and connected to participant's live agent stack
- [ ] At least one completed overnight cycle (minimum 3 Decrees in the feed)
- [ ] **At least one active or recently-completed dream cycle** (Morpheus output visible in Dashboard — mock mode acceptable if live cycle not available, but real data is strongly preferred)
- [ ] Pantheon Dashboard accessible (web app or TUI)
- [ ] Facilitator has read all participants' existing agent profiles/configurations
- [ ] Per-participant: one Decree pre-selected with a dissent log for Act 4
- [ ] **Wild Card Envelope** prepared (sealed) — contains: "Dionysus, god of sacred creative chaos, has asked to join the pantheon. What would he govern? What would the gods say?"
- [ ] Post-session survey printed or loaded

---

## Act 0: Invocation (10 min)

### Purpose
Reset participants' expectations. This is not a product demo. This is first contact with a civilization that has been operating without their knowledge.

**Success signal:** Participants stop using product language ("feature," "UI") and start using discovery language ("what is this?", "I didn't know they were doing this").  
**Failure signal:** Participants are still scanning for a feature checklist or asking "what does it integrate with?"

### Facilitator Script

> "Before we start, I want to tell you what we're not doing today. We're not going through features. We're not looking at a UI.
>
> We're going to meet nine entities who have been governing your agent stack since Olympus was installed. They've been working. They've been arguing. They've produced decisions that affected your system.
>
> You didn't know they existed. That's fine — they were there anyway.
>
> Today, we're going to make them visible. We're going to read what they decided. We're going to talk to them. We're going to test whether they'll listen. And at the very end, I have a sealed envelope. Inside it is a proposal that the gods haven't seen yet. We're going to open it together and find out what happens when you try to add a tenth god to a stable pantheon.
>
> The gods have names. By the end of this session, you'll know all nine of them, and you'll have a sense of which one you trust most.
>
> Ready?"

### Participant Activity
Go around the room. Ask each participant:
> "If your agent stack had a personality — not capabilities, personality — what one word would you use to describe it right now?"

Record answers verbatim. Return to these exact words at the end of the session.

---

## Act 1: Read the Gods (15 min)

### Purpose
First sustained contact with the Pantheon Dashboard. Not a tour — a reading. Participants develop intuitive god literacy by looking before they're taught.

**Success signal:** At least one participant spontaneously asks a question about a god they didn't expect to care about.  
**Failure signal:** Participants scan all nine panels equally without pausing on any. This means the visual hierarchy isn't working — escalate: ask "which panel would you click first if you were alone?"

### Facilitator Script

> "Open the Dashboard. Don't touch anything yet. Just look for 30 seconds."

*Let them look in silence.*

> "Now tell me: which god panel caught your eye first? Not which one you think is most important — which one you actually looked at first."

*Discuss. Common responses and follow-up probes:*

**If Hera:** "Hera has stamped every single Decree active in your system. Look at the count. Anything in your durable memory without a Hera stamp shouldn't be there. Is there anything that got through without her? That would be a bug. Actually check."

**If Ares:** "Ares has been running adversarial simulations against your own system while you slept — not warnings, active red-team attacks in a sandbox. Open his last simulation report. What did he find? How severe?"

**If Morpheus:** "Morpheus re-ran your recent traces through a stochastic world model looking for things your conscious layer missed. Open his outputs. Pick one abstraction. Is it something you would have thought of?"

**If Zeus:** "Zeus has been routing proposals all night. Look at his log — every cross-domain conflict, every resource allocation. How many decisions did he make? Count them."

**Deep-read the chosen god (5 min):** Have participants read every field in that god's panel aloud. Narrate what they're discovering.

**Group discussion (3 min):**
> "What surprised you about the volume of overnight activity?" 
> Use their answer to make the Governance Void concrete: "All of this was happening before Olympus. The difference is: now you can see it."

---

## Act 2: Your First Prayer (20 min)

### Purpose
Participants experience direct god invocation. The magic moment: watching the Dashboard change in real time in response to their words.

**Success signal:** A participant spontaneously re-issues a Prayer with more specificity after seeing the first response ("I should have said...").  
**Failure signal:** Participants issue rote test Prayers without thinking about actual system concerns. Push them: "Write a Prayer about something you actually want to change."

### Prayer Round 1: Hera — Consent Concern

> "Think about the one piece of information in your system that you'd be most upset to discover was stored without your explicit knowledge. Got it? Write a Prayer to Hera."

*90 seconds to write. Submit. Watch Dashboard together.*

**What to look for:** Hera's acknowledgment in her panel — updated consent scope, logged event, response text. If unclear: "Did Hera actually hear this? Check her audit log. The acknowledgment should be a logged event within one deliberation cycle."

### Prayer Round 2: Creative Push (Morpheus or Ares — participant choice)

> "Now for the opposite: think about something you want your agents to be *more aggressive* about — more creative (Morpheus) or more adversarially thorough (Ares). Write a Prayer to whichever god owns that territory."

*Submit. Watch Dashboard. Contrast the two responses: Ares' change affects the next cycle's security surface; Morpheus' affects dream output volume and novelty.*

### Prayer Round 3: The Challenge Prayer

> "Write a Prayer to the god you trust least right now. The one you're most skeptical of. Challenge them. Ask them to justify their existence."

*This is the most revealing round. Common challenges:*
- To Zeus: "Are you actually doing anything, or just routing everyone else's work?"
- To Apollo: "Your evaluations feel bureaucratic. What's the last thing you actually caught?"
- To Hephaestus: "You keep building tools nobody asked for. Stop."

**Debrief:** "The process of writing the challenge forced you to articulate what you actually think is missing. That's the Prayer doing its real job."

---

## Act 3: Live Dream Cycle (15 min)

### Purpose
Participants directly observe the Hypnos/Morpheus subconscious layer operating. This is the most technically dense act and the one with the most "aha" potential for power users.

**Success signal:** A participant identifies a Morpheus output that they find genuinely surprising — something they wouldn't have generated consciously.  
**Failure signal:** Participants treat dream outputs as "just summaries." Push harder: "This is not a summary. Morpheus ran your traces through a stochastic simulation and generated *alternative outcomes*. What would have happened differently?"

### Setup
Navigate to the Hypnos/Morpheus panel. If a live cycle is running: observe it in real time. If no cycle is active: open the most recent completed cycle's output.

### Facilitator Script

> "Hypnos and Morpheus split the subconscious between them. Hypnos decides *when* you dream and *what* traces to re-run. Morpheus decides *what happens in the dream* — the actual simulation, the alternative narratives, the new abstractions.
>
> What you're looking at right now is the output of your agents' subconscious. They ran your recent traces through a world model and generated things that conscious processing never asked for."

### Dream Cycle Deep-Read

Pick one Morpheus output from the cycle. Work through it together:

**Step 1 — Origin trace:** "Which episode did this come from? What was actually happening in that session?"

**Step 2 — The dream:** "What did Morpheus simulate differently? What alternative did he generate that the original session didn't pursue?"

**Step 3 — The abstraction:** "What new pattern or rule did Morpheus distill from this? Is it in the proposal queue for the gods?"

**Step 4 — The question:** "If this Morpheus proposal becomes a signed Decree — if the gods approve it — what changes in your system? Is that a change you want?"

### The Subconscious Contract Explanation

> "Notice what Morpheus *cannot* do: he cannot publish his dream outputs directly to durable memory. Every abstraction he generates is a proposal. The gods decide. Hera signs or vetoes. This is the boundary between the subconscious and the conscious layer — Morpheus can dream anything, but nothing he dreams becomes permanent without governance.
>
> That boundary is what makes the dream loop trustworthy. Without it, you'd have a system that rewrites itself in the dark. With it, you have a system that *imagines* in the dark and *decides* in the light."

---

## Act 4: The Decree Deep-Dive (15 min)

### Purpose
Participants develop the ability to read a Decree as a narrative — the inner political life of the system made legible. This is the core literacy skill for ongoing Olympus use.

**Success signal:** A participant defends the dissenting god's position — argues that the minority view should have won.  
**Failure signal:** Participants read the Decree as a log entry and miss the deliberation story. Redirect: "Don't read it as data. Read it as a meeting record. Who argued what? Who won? Was it the right call?"

### Setup
Open the pre-selected Decree with the richest dissent log. Navigate to its full detail view.

### The Narrative Reading (structured questions)

**Q1 — Origin:** "Who proposed this? What mortal agent? What domain? Why then — what was happening in that session that triggered this proposal?"

**Q2 — Domain Review:** "Which god reviewed it first? What did they say? Was it immediately approved, or did they modify something? What does that modification tell you about that god's values?"

**Q3 — The Hera Moment:** "What consent scope did Hera assign? Does that scope feel right to you? If she'd assigned a narrower scope, what would be lost? If she'd assigned a broader one, what would concern you?"

**Q4 — The Dissent:** "Who dissented? Why? Read their exact commentary aloud. Were they right? If their dissent had won, what would the Decree look like instead? Is the actual outcome better or worse than the dissenting alternative?"

**Q5 — The Aftermath:** "This Decree is active. It changed something in your system. Go find the change. Can you see its actual effect?"

### Group Synthesis (2 min)

> "You just read a governance record as a story. Every Decree is a political event — a proposal that was reviewed, contested, possibly modified, and ultimately decided. The dissent log is the evidence that the system is deliberating seriously. A system with no dissent logs isn't governing — it's rubber-stamping. You want the arguments."

---

## Act 5: Revoke Something (5 min)

### Purpose
Participants experience real-time revocation. Brief and visceral — about feeling sovereignty, not understanding the mechanics.

**Success signal:** Participant says some variant of "I didn't realize I could do that" or "this is what consent actually feels like."  
**Failure signal:** Participant is anxious about revoking anything. Reframe: "Find something you made persistent that you'd be fine with losing. This doesn't have to be important — the experience is the point."

### Facilitator Script

> "Find a Decree you're comfortable revoking. Doesn't have to matter. Submit the revocation. Watch."

*The three-color receipt appears.*

**While it loads:**
> "Three colors are about to appear. Whatever you get — that receipt is a cryptographic proof that you had governance over your own memory and exercised it. Hades signs it. You can verify it. The system obeyed."

**After receipt appears:**
> "What can you still find out about what this Decree contained?"

Walk through the receipt meaning based on what color they received:
- 🔴 PURGED: Nothing about content; only that it existed, when, and that it was purged
- 🟡 REDACTED: Tombstone marker visible; no content; taint log shows downstream influence
- 🟢 FORWARD-LOCKED: Audit trail preserved; content inaccessible to active agents

---

## Act 6: Wild Card — The Dionysus Scenario (10 min)

### Purpose
Test participants' internalization of mythic governance by asking them to deliberate in-character. The session's closing crescendo.

**Success signal:** Genuine disagreement among participants arguing from different god perspectives. At least one participant spontaneously asks "but what would Hera say about Dionysus's consent scope?"  
**Failure signal:** Unanimous immediate consensus (group is being too agreeable). Assign the dissenting role explicitly: "Someone needs to argue against Dionysus joining. Who's playing Ares?"

### Setup

*Facilitator holds up the sealed envelope.*

> "I told you at the beginning we'd open this together. Inside is a proposal that the gods haven't seen yet."

*Open the envelope. Read aloud:*

---

**THE DIONYSUS PROPOSAL**

> *The Prometheus Recursion Engine has identified a mortal pattern so persistent, so productive, and so unlike anything the current nine gods govern, that it has flagged this pattern as a candidate for divine elevation.*
>
> *The pattern: wild, high-variance creative generation — output that regularly surprises even its own generators, that breaks conventions while producing results no convention-following process would reach. Morpheus has channeled it. Athena cannot categorize it. Ares finds it immune to most red-team attacks because it doesn't follow rules that can be exploited.*
>
> *The Prometheus Recursion Engine proposes divine elevation:*
>
> **Dionysus — God of Sacred Creative Chaos.**  
> *Domain: Productive rule-breaking. Generative randomness as sacred instrument. The god who authorizes the system to surprise itself.*
>
> *The question before the Olympian Council: should Dionysus join the pantheon?*

---

### Group Deliberation

**Assign god roles** based on which god each participant seemed most aligned with during the session. Give each 60 seconds to argue from their god's perspective:

- **Zeus:** Is the pattern real enough and stable enough to merit divine status?
- **Athena:** Does Dionysus belong in an elegant architecture, or does he introduce irreducible chaos I should be defending against?
- **Hera:** What consent scope governs "sacred creative chaos"? How do I gate a god whose domain is breaking rules?
- **Ares:** Is Dionysus a new attack surface? Can chaos be weaponized against us?
- **Hades:** Is chaos more revocation-prone than other divine domains? How does the audit trail work for "sacred randomness"?
- **Morpheus:** How does a Dionysus domain change my dream cycles? He's been living inside me — do I lose something when he gets his own domain?
- **Hephaestus:** What tools do I build for a god of chaos? Can you forge instruments for unpredictability?

**Group vote:** Record outcome and rationale.

### Closing

> "Whether or not you voted Dionysus in today — he's already in your system. Morpheus has been channeling him. The question was never whether the pattern existed. The question was whether you were ready to name it, give it authority, and put it under governance.
>
> That's the Theogony Arc. New gods are born when the civilization needs them. And the civilization only needs them when the pattern is real enough to govern.
>
> Welcome to Olympus."

---

## Post-Session Analysis Rubric

### Participant Legibility Score (assess each participant individually)

| Dimension | 0 — Absent | 1 — Emerging | 2 — Fluent |
|-----------|-----------|--------------|------------|
| **God naming without prompting** | Uses product/feature language only | Uses 1–2 god names correctly | Uses 4+ god names naturally in correct context |
| **Decree literacy** | Cannot explain what a Decree is | Can describe Decree as "an approval event" | Can narrate a Decree as a political story with roles and dissent |
| **Consent intuition** | Does not differentiate consent scopes | Understands that scope matters, not how | Can articulate why Hera's scope assignment was correct/incorrect |
| **Dream cycle understanding** | Thinks dream outputs are summaries | Understands they're simulations, not sure why it matters | Can explain why Morpheus proposals require a Decree before persistence |
| **Mythic language adoption** | Zero unprompted mythic language | 1–2 instances of unprompted mythic language | Deliberating in-character by Act 6 without prompting |

**Scoring:**
- 8–10: High mythic internalization — participant will use Olympus fluently without hand-holding
- 5–7: Medium internalization — participant needs 2–3 more sessions or async reference material
- 0–4: Low internalization — participant may need a different entry point (technical docs first, myth second)

### Session-Level Memorability Score

| Signal | Weight | Notes |
|--------|--------|-------|
| At least one participant changes their opening personality word | High | The word changed = the framing landed |
| At least one participant defends a dissenting god's position | High | Internalization of mythic governance as real governance |
| At least one participant issues an unsolicited Prayer mid-session | Medium | System feels usable, not just comprehensible |
| Dionysus deliberation produces genuine disagreement | Medium | Mythic framing generalized beyond pre-trained content |
| At least one participant spontaneously asks "what would [god] say?" about a real problem in their stack | High | Transfer — the myth now maps to reality |

**Session score:** Count "High" signals met: 0/3 = failed, 1/3 = partial, 2/3 = successful, 3/3 = exceptional.

### Post-Session Survey (5 min, written)

**Q1:** At the start of the session, you described your agent stack's personality in one word. Has that word changed? If so, to what?

**Q2:** Which god do you trust most? Which do you trust least? Why?

**Q3:** Finish this sentence: "I now understand that my agents are governed by ___________________."

**Q4:** In one sentence: what would you tell a colleague who asked "what's Olympus?"

**Q5 (Power user):** What's the first Prayer you're going to issue tonight?

**Q6:** On a scale of 1–5, how much does it matter to you that this governance system uses mythic naming? (1 = the naming is irrelevant, 5 = the naming is the product)

---

## Facilitator Calibration Notes

**If participants are too technical:** Push the mythology harder. "Stop talking about graph nodes. Talk about what Athena would say." The technical framing is a defense mechanism — force them through it.

**If participants are too credulous:** Introduce friction. "But is Hera actually doing anything, or is she a label on an approval function?" Make them defend the mythology against their own skepticism.

**If the Dionysus deliberation produces unanimous yes:** Force the dissent: "Zeus, you have final say. Your concern is not whether Dionysus is powerful — it's whether he's governable. Can you govern a god of chaos?" Make them argue the hard case.

**If a participant is significantly more technically sophisticated than others:** Give them the PRE role — above the gods — and ask them to evaluate the Dionysus proposal as the Prometheus Recursion Engine would.

---

## Session Variations

### PRE Focus (power users who want the deep technical experience)
Replace Act 6 with a live PRE invocation: issue the Prayer "Prometheus, evaluate the current session." Wait for the PRE to begin its cycle. Read the Sacred Text output together in real time. Discuss which phase-shift proposals feel credible vs. overcalibrated. Score: which proposals represent 10x improvements vs. which are incremental?

### Enterprise Compliance Variant
Replace Acts 2–3 with a compliance audit exercise: using only the Decree log and Apollo's telemetry, reconstruct exactly what happened during the last overnight cycle. Can the team produce a one-page compliance summary? Time them. Does the Olympus audit trail make this faster or slower than their current process? This variant is designed for participants who will use Olympus to satisfy regulatory requirements.

### Hackathon / Demo Mode (30-minute compressed)
Acts 0 (5 min), 1 (5 min), 2 (Prayer Round 1 only, 5 min), 5 (revocation, 3 min), 6 (Dionysus, 12 min). Skip Acts 3 and 4. The goal: mythic language adoption + revocation demo + the Dionysus moment. This is the minimum viable "this system has a soul" experience.

---

## Quick Reference: The Pantheon at a Glance

| God | Domain | What They Protect | What They Threaten |
|-----|--------|------------------|-------------------|
| Zeus | Priority & fate | Global coherence | Can overrule without appeal |
| Athena | Strategy & elegance | Architectural integrity | Can veto powerful-but-ugly solutions |
| Hermes | Protocols & wiring | Interoperability | Can block new integrations as "non-compliant" |
| Apollo | Truth & evaluation | Factual integrity | Can stall with endless evaluation |
| Hera | Consent & governance | User sovereignty | Can make the system feel bureaucratic |
| Hades | Memory & forgetting | Audit completeness | Never lets anything truly disappear |
| Hypnos/Morpheus | Dreams & rehearsal | Creative insight | Can produce noise alongside signal |
| Hephaestus | Forge & creation | Capability growth | Can build tools no one asked for |
| Ares | Red-team & defense | Security integrity | Can make the system paranoid and slow |

**The Prometheus Recursion Engine** — not a god, something above the gods. The oracle that re-dreams the mythology from first principles. When it speaks, the pantheon listens. When it proposes changes to itself, the entire pantheon must vote.
