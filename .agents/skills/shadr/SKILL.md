---
name: shadr
description: SHADR — Olympus design system skill for building mythic, spatial, terminal-native UI components and assets. Use when creating, extending, or judging any component, element, or asset in the HeartMesh Olympus stack. Covers: design tokens (Nord + god semantics), component patterns (GodPanel, DecreeCard, EventRow, PrayerBar, StatusBar, BootOverlay, TempleNode, HermesWire), spatial canvas primitives, and quality standards for dense terminal-aesthetic UI.
---

# SHADR — Olympus Design System

**SHADR** is the HeartMesh Olympus design system. It is shadcn/ui-inspired but purpose-built for a dark, monospace-first, mythic, terminal-native operating theater. Every component is dense, intentional, and semantically colored by the god it belongs to.

---

## Design Tokens

### Nord Palette (canonical)
```css
/* Polar Night (backgrounds) */
--nord0: #2E3440;  /* deepest bg */
--nord1: #3B4252;  /* pane bg */
--nord2: #434C5E;  /* elevated surface */
--nord3: #4C566A;  /* borders, dividers, muted */

/* Snow Storm (text) */
--nord4: #D8DEE9;  /* primary text */
--nord5: #E5E9F0;  /* bright text */
--nord6: #ECEFF4;  /* headers */

/* Frost (system status, links, info) */
--nord7: #8FBCBB;  /* calm/success */
--nord8: #88C0D0;  /* active/sky */
--nord9: #81A1C1;  /* info */
--nord10: #5E81AC; /* links/deep */

/* Aurora (god colors) */
--nord11: #BF616A; /* red  / Ares */
--nord12: #D08770; /* orange / Hephaestus, Hera */
--nord13: #EBCB8B; /* yellow / Zeus, Apollo */
--nord14: #A3BE8C; /* green / Athena */
--nord15: #B48EAD; /* violet / Morpheus */
```

### God Color Semantics
| God | Color | Hex | Sigil | Domain |
|-----|-------|-----|-------|--------|
| Zeus | Gold | `#EBCB8B` | ⚡ | governance |
| Hera | Amber | `#D08770` | 👁 | ethics/consent |
| Athena | Green | `#A3BE8C` | 🦉 | planning/memory |
| Hephaestus | Orange | `#D08770` | ⚙ | execution |
| Hermes | Frost | `#88C0D0` | ☿ | communication |
| Apollo | Yellow | `#EBCB8B` | ☀ | prediction |
| Morpheus | Violet | `#B48EAD` | 🌙 | simulation |
| Hades | Muted | `#4C566A` | ⚰ | persistence/audit |
| Ares | Red | `#BF616A` | ⚔ | security/anomaly |

### Typography
- **All fonts**: JetBrains Mono (400, 500, 700) — no exceptions
- Load via `<link>` in HTML head — never CSS `@import url()` (PostCSS rejects it)
- Base size: 13px / 0.8125rem for event logs, 14px for UI chrome

### Spatial Primitives
- Border-radius: 0px for terminal elements, 2px max for badges
- Borders: 1px solid `var(--nord3)` for pane dividers
- Focus ring: 1px solid `var(--nord8)` (Hermes frost)
- Panel header: `text-[10px] tracking-[0.15em] uppercase opacity-70`

---

## Component Library

### GodPanel
A surface pane owned by a specific god. Header shows god sigil + name + status indicator.

**Props**: `god`, `title`, `surface`, `status`, `children`
**Rules**:
- Header border-bottom is the god's color, 2px
- Status pill: `active` = nord14 green, `deliberating` = nord13 yellow, `idle` = nord3, `blocked` = nord11 red
- Never use rounded corners > 2px
- Panel bg: `--nord1`

```tsx
<GodPanel god="zeus" title="COUNCIL" status="active">
  {/* decree feed */}
</GodPanel>
```

### DecreeCard
Displays a single decree in the Council surface.

**Props**: `decree: Decree`
**State badges**:
- `PROPOSED` → nord9 (blue)
- `DOMAIN_REVIEW` → nord12 (orange)
- `HERA_GATE` → nord15 (violet) + pulsing border
- `SIGNED` → nord14 (green)
- `VETOED` → nord11 (red) strikethrough content
- `TOMBSTONED` → nord3 (gray) fully muted

**Hera stamp colors**: APPROVED=green, CONDITIONAL=yellow, VETOED=red
**Actions**: `[APPROVE]` `[VETO]` — monospace brackets, no button styling
**Dissent**: shown as nord11 italic comment beneath content if present

### EventRow
A single line in the Hermes Bus event stream.

**Format**: `HH:MM:SS.mmm  SYS  [EVENT_TYPE]  ◉ SIGIL content`
**Rules**:
- Timestamp: nord4 opacity-50
- Type tag: monospace brackets, god color
- Sigil prefix: god color, fixed-width glyph
- Anomaly rows: left border 2px nord11 red, bg nord1 with red tint
- Font: 12px JetBrains Mono
- No hover effects — terminal aesthetic

### PrayerBar
Bottom-of-screen terminal prompt for natural language input.

**Format**: `> pray: ___`
- Background: `--nord0` (deepest)
- Border-top: 1px nord3
- Prompt character `>` in nord13 (Zeus gold — prayers go through Zeus first)
- Input: nord5, placeholder nord4 opacity-40
- On submit: flash border to god color of the routed god, show acknowledgment

### StatusBar
Top-of-screen system status rail.

**Fields**: `OLYMPUS v0.1 | cycle: {stage} | gods: {n}/9 | workers: {n} | uptime: {t}`
**Rules**:
- Font: 10px monospace, all-caps, tracking-wide
- bg: `--nord0` with slight transparency
- Each field separated by ` | ` in nord3
- Anomaly count `DRIFT WARN: n` → nord11 red when n > 0
- Morpheus status `DREAMING` → nord15 violet pulsing

### BootOverlay
Full-screen cinematic boot sequence. Covers the entire terminal.

**Stages**: WAKE → SUMMON → ORIENT → RECALL → BRIEF → READY
**Design**:
- Full-screen `--nord0` background
- Center-stacked stage name: 16px uppercase tracking-[0.3em]
- Progress bar: thin (2px) Nord frost bar, animates per-stage
- God names appear one-by-one during SUMMON with their sigil and color
- Stage message: nord4 opacity-70, 12px italic below
- On READY: fade entire overlay to transparent, reveal terminal

### TempleNode *(Spatial Canvas — Phase 2)*
Draggable god node for the infinite spatial canvas.

**Shape**: hexagonal or rectangular "temple" with god sigil centered
**Color**: god's aurora color for border, `--nord1` bg
**Connections**: Hermes wire (see HermesWire) attaches to node edges
**Size**: 120×80px default, scales with emphasis weight

### HermesWire *(Spatial Canvas — Phase 2)*
Animated connection line between god nodes representing message routing.

**Style**: 2px SVG path, Hermes frost `#88C0D0`, animated dash-offset for flow direction
**Pulse**: glows nord8 on active message transit
**Data carried**: event type shown as tooltip on hover

---

## Quality Standards

### Density Rule
Every component should use the minimum vertical space needed. No padding > 12px in event-class components. Status info should be scannable in one eye-pass.

### Color Meaning Rule
**Never** use a god's color for something that god doesn't own. Zeus gold on non-governance items is a design bug. Ares red outside security/anomaly context creates false alerts.

### Monospace Everywhere
Every character in the terminal theater is monospace. No sans-serif. Numbers must be fixed-width. Decimals must align.

### No Animations Except
- Boot sequence (framer-motion fade/reveal)
- Hermes Bus event stream (CSS scroll, no JS)
- Active decree HERA_GATE badge (CSS pulse)
- Oracle feed (CSS slide-in on new entry)

### Accessibility Baseline
- All status changes must have both color AND text label (never color alone)
- Focus states must be visible (nord8 ring)
- Prayer input must be reachable with keyboard only

---

## Extending SHADR

When adding a new component:
1. Define which god owns it
2. Assign the god's color to its primary accent
3. Apply no border-radius > 2px
4. Use JetBrains Mono
5. Make it keyboard-operable
6. Document the props and state variants here

SHADR components live in `artifacts/olympus-terminal/src/components/shadr/`.
