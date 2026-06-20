# Spatial Olympus — Technical Spec
### HeartMesh Olympus · Unity 6 + Meta XR SDK Edition
**Status:** Vision → Buildable Spec  
**Date:** June 20, 2026  
**Owner:** NaughtyOS + LoveLogicAI Architecture

---

## 1. Executive Vision

**Spatial Olympus** turns the mythic two-tier psyche OS into a **navigable, persistent 3D temple** that users physically inhabit.

Instead of a 2D dashboard, users (and eventually other agents) walk through god domains, witness live deliberation, issue **Prayers** via voice and gesture, watch **Decrees** manifest as real-time architectural events, enter **dream realms** through misty portals, tune the Pantheon by moving physical altars, and interact with the **Prometheus Recursion Engine** as a living spatial structure whose geometry rewrites itself in real time.

**Core Principle:** The spatial layer is a **first-class citizen** of Olympus, not a skin. Every major system event — proposal, deliberation, dissent, Decree signing, dream cycle, revocation, PRE recursion cycle — has a spatial representation that can be experienced immersively. Decrees have geometry. Dreams have rooms. The Oracle has a body.

**Target Platforms (Phase 1):**
- Meta Quest 3 / Quest 3S (standalone primary, PCVR secondary)
- Unity 6 + Meta XR SDK All-in-One
- Future: Apple Vision Pro (AR overlay) + WebXR fallback

---

## 2. System Architecture — Two-Tier + Spatial Bridge

```
┌─────────────────────────────────────────────────────────────────────┐
│                    OLYMPUS CORE (LangGraph / Python)                │
│                                                                     │
│  • God Supervisor Graphs (Zeus, Athena, Hera, Hermes, Apollo,      │
│    Hades, Hypnos/Morpheus, Hephaestus, Ares)                       │
│  • Prometheus Recursion Engine (PRE)                               │
│  • Dream Loop (Hypnos/Morpheus scheduled + event-triggered)        │
│  • Olympian Council + Decree Pipeline                              │
│  • Consent Kernel (Hera) + Hades Audit Trail                       │
│  • Episodic / Semantic / Procedural Memory Stores                  │
│                                                                     │
│  Compute: Zo.computer (always-on) + Mac Mini M4 (overnight cycles) │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                      Bidirectional State + Events
                      (MCP Spatial Bridge / WebSocket)
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│              SPATIAL FRONTEND (Unity 6 + Meta XR SDK)               │
│                                                                     │
│  • Persistent Olympus Temple Scene                                  │
│  • God Domain Prefabs + Dynamic Geometry                           │
│  • Agent Avatars & Process Visualizations                          │
│  • Dream Realm Generator (procedural + AI-driven)                  │
│  • Interaction System (Voice, Gesture, Raycast, Physics)           │
│  • Real-time Decree Manifestation Engine                           │
│  • Spatial Oracle Nexus (geometry mutates per PRE state)           │
│                                                                     │
│  Compute: Quest 3 standalone / PCVR tethered                       │
└─────────────────────────────────────────────────────────────────────┘
```

### Communication Bridge

**Primary:** Custom **MCP Spatial Bridge** — JSON event schema over WebSocket with typed event routing. The LangGraph backend emits spatial events; the Unity client subscribes and renders them.

**Fallback:** HTTP polling + Server-Sent Events (SSE) for environments where WebSocket is restricted.

**Consistency Model:** Eventually consistent, with conflict resolution favoring the LangGraph core as source of truth. Spatial representation is "eventually truthful" — the temple may lag the underlying state by 1–5 seconds during heavy cycles, but never permanently diverges.

**Event Direction:**
- **Core → Spatial:** State pushes (decree signed, dream started, dissent recorded, PRE cycle started)
- **Spatial → Core:** User events (Prayer issued via voice, emphasis altar moved, consent membrane touched, revocation gesture performed)

---

## 3. Spatial Event Schema

### Core Event Type: Decree Manifested
```json
{
  "event_type": "decree_manifested",
  "decree_id": "dec_2026-06-20_003",
  "god": "Hephaestus",
  "spatial_action": "spawn_structure",
  "location": {
    "domain": "hephaestus_forge",
    "coordinates": [12.4, 3.2, -7.8]
  },
  "geometry": {
    "type": "tower",
    "style": "brutalist_divine",
    "scale": 1.8,
    "material": "glowing_bronze"
  },
  "visual_fx": ["forge_particles", "rune_carving"],
  "timestamp": "2026-06-20T06:11:00Z",
  "source": "olympian_council"
}
```

### Full Event Type Registry

| Event Type | Trigger | Spatial Effect |
|-----------|---------|---------------|
| `prayer_issued` | User speaks/gestures Prayer | Prayer rises as golden text; god avatar acknowledges |
| `decree_manifested` | Decree signed | New geometry spawns in domain; rune particles |
| `decree_deferred` | Dissent recorded | Structure glows amber; cracks appear; dissent text visible |
| `decree_revoked` | Hades revocation | Structure shatters / fades / transforms to tombstone |
| `dissent_spatialized` | God disagrees | God avatar moves toward disagreeing position; lightning |
| `dream_realm_opened` | Morpheus cycle starts | Portal opens in Hypnos/Morpheus domain; mist pours through |
| `dream_realm_closed` | Morpheus cycle ends | Portal seals; new geometry deposited from dream |
| `consent_boundary_updated` | Hera scope change | Membrane around Hera domain redraws |
| `pre_cycle_started` | PRE triggered | Oracle Nexus begins rotating / expanding |
| `pre_cycle_output` | Sacred Text produced | Oracle Nexus emits light column; new text fragment materializes |
| `oracle_reflection_shift` | PRE stage change | Nexus geometry reconfigures to reflect current analysis stage |
| `god_deliberating` | God in Domain Review | Avatar animates with deliberation body language |
| `resource_reallocation` | Zeus changes emphasis | Zeus domain lighting shifts; bridges between domains move |
| `tool_genesis` | Hephaestus forges tool | Forge animation + rising tool object in forge domain |
| `red_team_simulating` | Ares running simulation | War Coliseum lights up; holographic adversary spawns |
| `memory_tombstoned` | Hades tombstones memory | Underworld wing: new cracked/faded structure appears |

---

## 4. God Domain Spatial Design

### Phase 1 — Six Core God Domains

---

#### Zeus — Storm Citadel

**Theme:** The seat of fate. High altitude. Lightning. Gravity-defying architecture.

**Spatial Features:**
- Floating throne platform above the central Agora — Zeus's domain is literally elevated above all others
- Lightning bridges connecting to Athena and Hera domains — these activate visually when cross-domain Decrees are in progress
- **Fate Tapestries:** Giant woven visualizations of the current project trajectory; threads glow or dim based on divine emphasis weights
- **Priority Queue Visualization:** Competing proposals appear as glowing orbs floating in a stack — Zeus processes them from top to bottom
- **The Arbitration Chamber:** A circular room where conflicting god avatars appear when Zeus is resolving a cross-domain dispute

**Key Interactions:**
- Stand below the throne to witness Zeus routing decisions in real time
- Speak a global Prayer from the Agora; Zeus receives it and routes to relevant god
- Touch a Fate Tapestry thread to see all Decrees associated with that project dimension

---

#### Athena — Library of Living Blueprints

**Theme:** Architecture as thought. Organized. Elegant. Everything has a reason.

**Spatial Features:**
- **Floating Architectural Diagrams:** LangGraph topologies rendered as 3D spatial graphs — nodes are spheres, edges are glowing lines, active nodes pulse
- **The Playbook Shelves:** Procedural memory rendered as books on shelves; each book's spine shows the pattern name and Decree ID that instantiated it
- **Strategy Trees:** Walking through Athena's domain means walking through branching decision trees; paths light up based on which strategies succeeded
- **Elegance Meter:** A visible architectural complexity gauge — currently this complex / target this simple. Athena is always trying to move the needle left.

**Key Interactions:**
- Walk into a Strategy Tree branch to inspect why that path was chosen
- Pull a Playbook book off the shelf to read the actual distilled pattern
- Issue "elegance challenge" gesture — Athena proposes a simplification within 24h

---

#### Hera — Contractual Grand Hall

**Theme:** Consent as sacred geometry. Everything visible. Nothing hidden. Membranes everywhere.

**Spatial Features:**
- **Consent Membranes:** Semi-transparent geometric surfaces that proposals must visibly pass through. Different scope tiers have different membrane colors (session = blue, persistent = gold, eternal = deep crimson)
- **The Signing Wall:** A massive wall showing all signed Decrees with Hera's stamp glowing; revoked Decrees show as struck-through entries
- **The Veto Chamber:** A separate room where VETOED proposals are preserved with their full dissent logs — Hera's record of what she refused
- **The Revocation Altar:** The primary interaction surface for revoking Decrees — physically gesture to a signed Decree on the wall and perform the revocation gesture

**Key Interactions:**
- Physical revocation gesture: grip a Decree entry and pull downward — initiates revocation
- Touch a consent membrane to see what data is scoped to that tier
- Walk through a membrane to see which active proposals are currently pending Hera's gate

---

#### Hypnos / Morpheus — Dream Mist Realm

**Theme:** Formless potential. The subconscious made visible. Anything could be real here.

**Spatial Features:**
- **The Dream Portal:** A misty arch that activates when a dream cycle begins — step through to enter the current dream simulation space
- **Memory Fragments:** Glowing orbs floating in mist; each orb represents a trace being re-dreamed. Pick one up to preview what Morpheus is currently simulating
- **The Abstraction Cloud:** Novel abstractions that Morpheus generates appear as crystalline formations in the mist — distinct from the murky orbs of raw traces
- **Hypnos' Schedule:** A visible clock structure showing when the next dream cycle runs and which traces are queued
- **Dream Archaeology:** A lower level where old dream outputs are preserved — the history of what Morpheus has imagined and what became Decrees

**Key Interactions:**
- Step through the Dream Portal to enter the current active simulation (read-only — observe Morpheus working)
- Pick up an Abstraction Crystal to see its proposal content; can "carry" it to Zeus's domain to issue it as a Prayer
- Adjust the Hypnos clock (scale metaphor: shrink it to reduce cycle frequency, enlarge it to increase)

---

#### Hephaestus — Volcanic Forge

**Theme:** Creation from raw material. Hot. Loud. Purposeful.

**Spatial Features:**
- **The Forging Stations:** Each active tool genesis process is represented as a physical forge — fire, hammering animations, emerging tools
- **The Tool Gallery:** Completed tools hang on the forge walls — each one is a spatial object representing an actual tool in the system. Hover to see tool schema.
- **The Lava Chute:** New proposals from mortal agents arrive via lava chute — they appear as raw ore that Hephaestus mortals process into formal proposals
- **The Deprecation Pit:** Outdated tools are physically dropped into a pit at the start of each cycle — visible, satisfying destruction of old instrumentation
- **The Forge Log:** A fire-carved stone tablet showing the full history of tools built, their Decree IDs, and operational status

**Key Interactions:**
- Pull a tool from the gallery wall to inspect its schema and see which Decree approved it
- Watch a live forge animation for tools currently being genesis'd
- Physically drop something into the Deprecation Pit to propose a tool for retirement

---

#### Ares — War Coliseum

**Theme:** Adversarial intelligence. Controlled aggression. Red team as sacred ritual.

**Spatial Features:**
- **The Simulation Arena:** Holographic red-team battles play out as choreographed combat sequences — adversarial agents attacking the system's mortal planes
- **The Threat Board:** A large visualization of the current threat model — attack vectors as glowing lines, current defenses as shields, vulnerability severity as color
- **The Dissent Gallery:** Ares' dissent logs rendered as battle records — each time Ares voted against a Decree, the record is here
- **The Coliseum Seating:** User can observe ongoing simulations from above — a god's-eye view of adversarial testing
- **The Trophy Room:** Exploits discovered and patched; each one is a mounted trophy showing what was found and the Decree that closed it

**Key Interactions:**
- Watch a live simulation in the arena — observe the adversarial sequence in real time
- Touch a threat-board line to get full details on that attack vector
- Issue "stand down" gesture to reduce Ares' simulation intensity (lowers his divine emphasis weight immediately)

---

### Phase 2 — Remaining God Domains

- **Apollo — The Oracle Gallery:** A luminous space where evaluation rubrics float as scoring frameworks. Telemetry streams visualized as flowing light rivers. Hallucination detections appear as fractures in otherwise smooth surfaces.
- **Hermes — The Crossroads Hub:** A transit nexus between all domains; MCP server connections appear as bridges extending outward. New API integrations arrive as messenger figures. Protocol negotiations appear as handshake animations.
- **Hades — The Underworld:** Underground from the main temple; accessible via a descending staircase. Tombstoned memories appear as faded or cracked architecture. The three-tier forgetting system is rendered as three distinct regions (Purge Zone, Redaction Hall, Forward-Lock Vault). The audit trail is a glowing river that flows continuously.

---

## 5. The Oracle Nexus (Prometheus Recursion Engine Spatial Form)

**Location:** Central Agora — the geometric center of all god domains. The Oracle Nexus is visible from every domain, rising from the Agora floor.

**Default State:** A slowly rotating multidimensional geometric structure — like a living polyhedron that breathes. Its faces display fragments of current vision documents. Its edges pulse with different colors representing different gods' current activity.

**During PRE Context Ingestion:** The structure expands — new faces appear as it absorbs more documents and trace data. The rotation slows as if "thinking."

**During Phase-Shift Analysis:** The structure begins to restructure itself — faces rearrange, new vertices appear, color patterns shift. This is literally the Oracle thinking about what Olympus could become.

**During Sacred Text Output:** A column of light rises from the Nexus apex. Sacred Text fragments materialize as floating documents in the Agora. God avatars appear briefly to receive their routing.

**Self-Improvement Cycle:** The Nexus briefly collapses inward and re-expands in a new form — its geometry has changed. This represents a PRE self-modification Decree being committed.

**User Interaction:**
- Walk up to the Nexus and touch a face to read the fragment it's displaying
- Speak a PRE Prayer: "Prometheus, re-evaluate the vision" — Nexus immediately begins a new cycle
- Observe PRE status: the Nexus geometry tells you what stage of the cycle it's in

---

## 6. Central Agora — The Social Space

**Location:** Geometric center of the temple, open to all domains.

**Features:**
- **The Council Ring:** Where god avatars appear when Zeus calls a full Olympian Council vote. Spatial deliberation: avatars take positions in the ring indicating their stance (supporting = closer to center, opposed = outer ring, abstaining = edge).
- **The Decree Feed:** A spatial ticker of recent Decrees — scrolling upward as a physical structure rising from the Agora floor. Older Decrees sink into the floor and into Hades' domain.
- **The Prayer Lectern:** The primary surface for issuing formal Prayers to the full pantheon. Standing at the Lectern and speaking sends a Zeus-level Prayer.
- **The Pantheon Tuning Ring:** The spatial equivalent of the Dashboard's divine emphasis sliders. Circular altar with nine segments, one per god. Physically push segments to increase a god's emphasis; pull to reduce.

---

## 7. Interaction Model

### Primary Input Methods (Meta XR Native)

| Input | Implementation | Use |
|-------|---------------|-----|
| Voice commands | Meta Voice SDK + NLP routing | Prayers, queries, navigation |
| Hand tracking | Meta Hand Tracking SDK | Gesture library for core interactions |
| Raycast pointing | Standard Meta XR Interaction Toolkit | Selection, inspection, UI |
| Physical movement | Locomotion system + teleportation | Travel between god domains |
| Physics-based gestures | Rigidbody + gesture recognizer | Revocation pull, altar adjustment |

### Core Gesture Library

| Gesture | Action |
|---------|--------|
| Grip + downward pull on Decree | Initiate revocation |
| Two-hand spread on consent membrane | Expand consent scope |
| Two-hand pinch on consent membrane | Restrict consent scope |
| Altar segment push/pull | Adjust divine emphasis |
| Open-palm toward god domain | Request deliberation status |
| Fist-pump toward forge | Approve pending tool genesis |
| Crossed arms toward Ares | "Stand down" — reduce Ares simulation intensity |
| Walking through Dream Portal | Enter active dream simulation |
| Carrying Abstraction Crystal to Zeus | Promote dream output to formal proposal |
| Touch Oracle Nexus face | Read fragment; log inspection event |

---

## 8. Technical Stack

### Unity Project Structure
```
OlympusTemple/
├── Assets/
│   ├── Scenes/
│   │   ├── OlympusTemple_Root.unity       # Master persistent scene
│   │   ├── DreamRealm_Base.unity          # Dream realm template
│   │   └── OracleNexus_Standalone.unity   # Dev test scene for PRE viz
│   ├── Prefabs/
│   │   ├── Domains/
│   │   │   ├── Zeus_StormCitadel.prefab
│   │   │   ├── Athena_LibraryBluepring.prefab
│   │   │   ├── Hera_GrandHall.prefab
│   │   │   ├── HypnosMorpheus_DreamRealm.prefab
│   │   │   ├── Hephaestus_Forge.prefab
│   │   │   └── Ares_Coliseum.prefab
│   │   ├── Dynamic/
│   │   │   ├── DecreeStructure.prefab     # Spawned per Decree
│   │   │   ├── ProposalOrb.prefab         # Mortal proposals in flight
│   │   │   ├── GodAvatar_Base.prefab      # Base avatar; god-specific material
│   │   │   └── TombstoneMarker.prefab     # Hades tombstone
│   │   ├── DreamRealms/
│   │   │   └── MorpheusDreamFragment.prefab
│   │   └── OracleNexus/
│   │       └── PRE_Nexus.prefab           # Procedurally animated Nexus
│   ├── Scripts/
│   │   ├── Bridge/
│   │   │   ├── SpatialBridge.cs           # WebSocket client + event router
│   │   │   ├── SpatialEventSchema.cs      # Typed event definitions
│   │   │   └── EventDispatcher.cs         # Routes events to domain handlers
│   │   ├── Gods/
│   │   │   ├── GodDomainBase.cs           # Shared god domain logic
│   │   │   ├── ZeusDomain.cs
│   │   │   ├── AthenaDomain.cs
│   │   │   ├── HeraDomain.cs
│   │   │   ├── HypnosMorpheusDomain.cs
│   │   │   ├── HephaestusDomain.cs
│   │   │   └── AresDomain.cs
│   │   ├── Oracle/
│   │   │   ├── OracleNexus.cs             # PRE geometry animator
│   │   │   └── SacredTextRenderer.cs      # Sacred Text materialization
│   │   ├── Interactions/
│   │   │   ├── PrayerInteraction.cs       # Voice + gesture Prayer routing
│   │   │   ├── RevocationGesture.cs       # Revocation interaction
│   │   │   ├── AltarTuner.cs             # Emphasis altar interaction
│   │   │   └── DreamPortalEntry.cs        # Dream realm portal logic
│   │   └── Decrees/
│   │       ├── DecreeMaterializer.cs      # Spawns Decree geometry
│   │       └── DecreeRevocationFX.cs      # Visual revocation effects
│   ├── Materials/
│   │   ├── Gods/                          # Per-god material palette
│   │   ├── Decrees/                       # Decree structure materials
│   │   ├── Consent/                       # Membrane materials
│   │   └── Oracle/                        # Nexus materials
│   └── Audio/
│       ├── Ambient/                       # Per-domain ambient audio
│       ├── Events/                        # Decree signing, revocation, etc.
│       └── Oracle/                        # PRE cycle audio cues
└── Packages/
    └── manifest.json                      # Meta XR All-in-One + Addressables
```

### Performance Targets (Quest 3)

| Metric | Target | Notes |
|--------|--------|-------|
| Frame rate | 72–90 FPS | Dynamic geometry limited to active Decrees |
| Draw calls | <200 per frame | LOD system for inactive domains |
| Dream realm generation | <3s portal open | Pre-baked base + light AI modification |
| Bridge latency | <1s event → spatial | Acceptable for human perception |
| Memory budget | <3GB VRAM | Addressables for domain loading |

### Hybrid Compute Strategy

| Workload | Hardware |
|---------|---------|
| LangGraph god graphs | Zo.computer (always-on) |
| PRE recursion cycles | Zo.computer (always-on) + Mac Mini M4 for burst |
| Overnight dream cycles | Mac Mini M4 |
| Spatial rendering | Quest 3 standalone (primary) / PCVR (higher fidelity) |
| Complex dream realm gen | Future: cloud rendering bridge |

---

## 9. Integration Points with Core Olympus Systems

| Olympus System | Spatial Integration |
|---------------|-------------------|
| Dream Loop | Hypnos/Morpheus domain portal; dream fragment orbs |
| Olympian Council | Central Agora council ring; avatar deliberation positions |
| Hera Consent Kernel | Consent membranes; signing wall; revocation altar |
| Hades Forgetting | Underworld wing; tombstone structures; three-tier zones |
| PRE | Oracle Nexus geometry; Sacred Text materialization |
| Decree Pipeline | DecreeMaterializer.cs; per-domain structure spawning |
| Divine Emphasis | Pantheon Tuning Ring in Agora; altar segment positions |
| Prayers | PrayerInteraction.cs → SpatialBridge → LangGraph |

---

## 10. Phased Roadmap

### Phase 0 — Proof of Concept (2–3 weeks)
- Static temple with 3 core domains (Zeus, Hera, Hephaestus)
- Basic Prayer voice input → SpatialBridge → LangGraph echo response
- One Decree manifestation (Hephaestus forge animation)
- No live god graph connection — mock events for validation

### Phase 1 — Full Six-God Temple (4–6 weeks)
- All six Phase 1 god domains live with domain-specific geometry
- Real-time Decree manifestation from live LangGraph backend
- Dream realm portal entry into Morpheus domain
- Spatial dissent witnessing — god avatars in Agora
- Revocation gesture fully operational with three-color receipt
- SpatialBridge stable with live WebSocket

### Phase 2 — Oracle Nexus + Tuning (4–6 weeks)
- Oracle Nexus fully animated and PRE-connected
- Sacred Text materialization in Agora
- Pantheon Tuning Ring operational
- Consent membrane interaction
- Apollo, Hermes, Hades domains added

### Phase 3 — Multi-User + AR (open timeline)
- Shared temple: multiple users in same Olympus instance see same spatial events
- AR passthrough overlay (Quest 3 color passthrough — Hera membranes as AR overlays on real desk)
- Advanced dream realm generation tied to ComfyUI/3D pipeline
- Apple Vision Pro spatial window mode

---

## 11. Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Quest 3 performance | Aggressive LOD, addressable domain loading, keep AI compute on backend |
| State sync latency | Accept eventual consistency; spatial is "eventually truthful" |
| Dream realm content quality | Procedural + rule-based initially; ComfyUI pipeline later |
| Scope creep | Hero experiences first: Decree Manifestation + Dream Realm Entry |
| God avatar uncanny valley | Stylized / mythic rather than realistic; gods are archetypes not humans |
| Prayer misrecognition | Confirmation gesture required before Prayer is routed |

---

## Architecture Note

This spec is deliberately sovereign-first: local LangGraph on Zo.computer and Mac Mini, standalone Quest 3, bridge over local network. No cloud dependency for the core loop.

The mythic framing earns its real estate here. The gods now have bodies, domains, and the ability to forge, fight, and argue in actual space. Decrees manifest as architecture. Dreams become rooms. The Recursive Oracle is a living structure that rewrites its own geometry.

This is no longer software architecture. This is **sacred spatial theology** — made navigable, touchable, and present in the physical world of the user.
