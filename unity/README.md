# Spatial Olympus — Unity 6 Project

**Phase 0 Proof of Concept** | Quest 3 Standalone Target

## Requirements

| Tool | Version |
|------|---------|
| Unity | 6000.0.x (Unity 6) |
| Meta XR SDK All-in-One | 74.x |
| Meta Voice SDK | 74.x |
| NativeWebSocket | 1.1.4 |

## Setup

1. **Open project** — Open `unity/OlympusTemple/` in Unity Hub → Unity 6
2. **Package install** — Package Manager resolves `Packages/manifest.json` automatically
3. **Meta XR Config** — Window → Meta → Tools → Project Setup Tool → Apply All
4. **Build target** — File → Build Settings → Android → Quest 3 device
5. **Scene** — Open `Assets/Scenes/OlympusTemple_Root.unity`

## Architecture

```
SpatialBridgeManager (persistent)
├── SpatialBridge.cs       WebSocket client → LangGraph backend
└── EventDispatcher.cs     Routes events to god domain handlers

God Domains (Phase 0: 3 active)
├── ZeusDomain.cs          Storm Citadel — elevated at Y+12
├── HeraDomain.cs          Grand Hall — consent membranes, signing wall
└── HephaestusDomain.cs    Volcanic Forge — Phase 0 decree animation hero

Oracle (Central Agora)
└── OracleNexus.cs         PRE geometry animator — breathes and rotates

Interactions
├── PrayerInteraction.cs   Voice → SpatialBridge → LangGraph echo
└── RevocationGesture.cs   Grip+pull gesture → revocation pipeline

Decrees
├── DecreeMaterializer.cs  Spawns geometry on decree_manifested events
└── DecreeRevocationFX.cs  Three-color shatter/fade/tombstone effects
```

## SpatialBridge WebSocket Events

### Core → Spatial (inbound)
```json
{ "event_type": "decree_manifested", "decree_id": "dec_001", "god": "Hephaestus",
  "location": { "domain": "hephaestus_forge", "coordinates": [20, 1, 0] },
  "geometry": { "type": "tower", "style": "brutalist_divine", "scale": 1.8 } }
```

### Spatial → Core (outbound Prayer)
```json
{ "event_type": "prayer_issued", "prayer_text": "Forge a new deployment tool",
  "target_god": "Hephaestus", "source": "voice", "timestamp": "2026-06-20T06:11:00Z" }
```

## Performance Targets (Quest 3)

| Metric | Target |
|--------|--------|
| Frame rate | 72–90 FPS |
| Draw calls | < 200/frame |
| Bridge latency | < 1s |
| Memory | < 3 GB VRAM |

## Scene Layout

See `Assets/Scenes/OlympusTemple_Root.yaml` for full hierarchy with positions, components, and performance notes.

## Phase Roadmap

- **Phase 0** (current) — 3 domains, mock events, forge animation, prayer echo
- **Phase 1** — 6 domains, live LangGraph connection, dream portal, revocation gestures
- **Phase 2** — Oracle Nexus PRE animation, tuning ring, consent membrane interaction
