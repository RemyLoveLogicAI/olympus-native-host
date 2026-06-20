---
name: olympus-stack
description: HeartMesh Olympus project conventions, stack, file structure, API endpoints, CSS variables, god metadata, and design rules. Load this FIRST before doing any work on the Olympus Terminal or API Server. Contains everything a subagent needs to work on this project without re-exploring the codebase.
---

# Olympus Stack Reference

## Project Structure

```
artifacts/
  api-server/           — Express API backend (port 8080)
    src/routes/
      olympus.ts        — ALL real DB routes (only file that matters)
      health.ts         — /healthz
      index.ts          — route registration
    src/seed.ts         — DB seed script (run if empty on startup)
  olympus-terminal/     — React + Vite frontend
    src/
      App.tsx           — wouter router, wraps with SettingsProvider > QueryClientProvider
      pages/            — route-level pages
      components/
        layout/         — status-bar, prayer-input, terminal-layout
        panels/         — council-pane, forge-pane, hermes-bus-pane, oracle-feed-pane, terminal-pane
        modals/         — god-selector, decree-composer
        settings/       — settings-panel
      contexts/         — settings-context.tsx (30+ settings, localStorage)
      hooks/            — use-keyboard.ts (useKeyboardShortcuts)
      index.css         — ALL CSS vars, glow, scanlines, grid, animations
lib/
  db/src/               — Drizzle ORM schema + DB connection
    index.ts            — exports: db, godsTable, decreesTable, eventsTable, dreamEntriesTable
  api-zod/src/          — Zod schemas for all API shapes (source of truth for types)
  api-client/           — fetch functions
  api-client-react/     — React Query hooks (auto-generated from api-zod)
```

## API Endpoints (all real PostgreSQL, no mocks)

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/olympus/boot-state | Boot stage progress |
| POST | /api/olympus/boot-advance | Advance boot stage |
| GET | /api/olympus/gods | All 9 gods |
| GET | /api/olympus/gods/:id | Single god by id |
| GET | /api/olympus/decrees | Decrees (filter: god, state, limit) |
| GET | /api/olympus/decrees/:id | Single decree by id |
| POST | /api/olympus/decrees | Create new decree |
| PATCH | /api/olympus/decrees/:id | Update decree state |
| GET | /api/olympus/events | Events (filter: surface, limit) |
| GET | /api/olympus/events/audit | Full audit log (no limit) |
| POST | /api/olympus/events | Emit event |
| GET | /api/olympus/morning-brief | Morning brief summary |
| POST | /api/olympus/prayer | Submit prayer |
| GET | /api/olympus/dream-log | Dream entries |
| GET | /api/olympus/summary | High-level metrics |
| WS | /api/olympus/pty | WebSocket PTY (bash shell per connection) |

## React Query Hooks (from @workspace/api-client-react)

```typescript
import { useListGods, getListGodsQueryKey } from "@workspace/api-client-react";
import { useGetBootState, getGetBootStateQueryKey } from "@workspace/api-client-react";
import { useListDecrees, getListDecreesQueryKey } from "@workspace/api-client-react";
import { useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useGetMorningBrief, getGetMorningBriefQueryKey } from "@workspace/api-client-react";
import { useGetDreamLog, getGetDreamLogQueryKey } from "@workspace/api-client-react";
import { useGetOlympusSummary, getGetOlympusSummaryQueryKey } from "@workspace/api-client-react";
import { useSubmitPrayer } from "@workspace/api-client-react";
import { useCreateDecree } from "@workspace/api-client-react";
import { useUpdateDecree } from "@workspace/api-client-react";
```

Usage pattern:
```typescript
const { data } = useListGods({
  query: {
    queryKey: getListGodsQueryKey(),
    refetchInterval: settings.pollingInterval, // from useSettings()
  }
});
```

## Settings Context

```typescript
import { useSettings } from "@/contexts/settings-context";
const { settings, update } = useSettings();
// settings.pollingInterval, settings.glowEffects, settings.animations,
// settings.scanlines, settings.gridBackground, settings.density,
// settings.godEmphasis (Record<string,number>), settings.godModels, etc.
```

Always wrap useSettings() inside SettingsProvider (App.tsx does this — all pages/components are covered).

## God Metadata

```typescript
const GODS = {
  ZEUS:       { sigil: "⚡", color: "#EBCB8B", domain: "GOVERNANCE" },
  HERA:       { sigil: "⚖", color: "#D08770", domain: "CONSENT KERNEL" },
  ATHENA:     { sigil: "🦉", color: "#A3BE8C", domain: "MEMORY & STRATEGY" },
  HEPHAESTUS: { sigil: "⚙", color: "#D08770", domain: "FORGE & EXECUTION" },
  HERMES:     { sigil: "☿", color: "#88C0D0", domain: "MESSAGE BUS" },
  APOLLO:     { sigil: "☼", color: "#EBCB8B", domain: "ORACLE & EVAL" },
  MORPHEUS:   { sigil: "✧", color: "#B48EAD", domain: "DREAM ENGINE" },
  HADES:      { sigil: "⚰", color: "#4C566A", domain: "AUDIT CHAIN" },
  ARES:       { sigil: "⚔", color: "#BF616A", domain: "RED TEAM" },
};
```

## CSS Variables (Nord Palette)

```css
--nord0: #2E3440  /* deepest bg */
--nord1: #3B4252  /* card bg */
--nord2: #434C5E  /* hover bg */
--nord3: #4C566A  /* border, muted text */
--nord4: #D8DEE9  /* body text */
--nord5: #E5E9F0  /* light text */
--nord6: #ECEFF4  /* brightest text */
--nord7: #8FBCBB  /* frost teal */
--nord8: #88C0D0  /* primary blue (Hermes, links) */
--nord9: #81A1C1  /* secondary blue */
--nord10: #5E81AC /* deep blue */
--nord11: #BF616A /* error/Ares red */
--nord12: #D08770 /* Hera/Heph orange */
--nord13: #EBCB8B /* Zeus/Apollo yellow */
--nord14: #A3BE8C /* Athena green */
--nord15: #B48EAD /* Morpheus purple */
```

CSS utility classes: `.glow-zeus`, `.glow-hermes`, `.glow-ares` etc., `.grid-bg`, `.scanlines`, `.panel-header-zeus` etc., `.hera-gate-pulse`, `.status-dot-pulse`, `.caret-blink`, `.glass-panel`, `.decree-badge`

## Design Rules (CRITICAL — never violate)

1. **Zero border-radius** — `border-radius: 0` everywhere. Sharp corners only.
2. **JetBrains Mono** for ALL text — `font-family: 'JetBrains Mono', monospace`
3. **Nord palette only** — no arbitrary colors, use the CSS vars above
4. **Tracking** — use `tracking-wide` or `tracking-widest` on labels; `tracking-tight` on values
5. **Font sizes** — labels: 9–10px; body: 11px; headers: 12px; display: 14–16px
6. **framer-motion** for all animations — use `motion.div`, `AnimatePresence`
7. **No external icon libs** — use Unicode/emoji sigils (⚡ ⚖ 🦉 ⚙ ☿ ☼ ✧ ⚰ ⚔ ◈ ◉ ▲ ☢)
8. **Keyboard-first navigation** — every surface reachable by keyboard shortcut
9. **No mocked data** — all data comes from `/api/olympus/*` endpoints via React Query

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl+K / Ctrl+P | Command palette |
| Ctrl+G | God selector |
| Ctrl+D | Decree composer |
| Ctrl+B | Morning brief |
| Ctrl+, | Settings panel |
| Ctrl+T | Toggle terminal surface |
| Escape | Close modals |

## Route Map

```
/          → Dashboard (4-panel OS surface)
/boot      → Cinematic boot animation
/brief     → Morning brief
/gods      → All gods list
/gods/:id  → God detail page
/decrees   → All decrees
/decrees/:id → Decree detail + state machine
/audit     → Hades audit log
/terminal  → Full-screen PTY terminal
```

## Adding a New Page

1. Create `src/pages/[name].tsx`
2. Add route in `src/App.tsx`: `<Route path="/name" component={Name} />`
3. Include back-link and keyboard shortcut for ESC → previous page
4. Use `useSettings()` for density/glow/animations
5. All data via React Query hooks (no fetch() calls directly)

## Drizzle DB Schema Summary

```typescript
// gods: id, name, domain, status, color, temperature, activeDecrees, lastDecision, lastDecisionTime
// decrees: id, god, domain, content, state, metadata, createdAt, updatedAt
// events: id, type, god, content, surface, timestamp, isAnomaly, metadata
// dream_entries: id, scenario, narrative, confidence, speculative, dreamedAt
```

## Package Installation

Always use:
```bash
pnpm --filter @workspace/olympus-terminal add <package>
pnpm --filter @workspace/api-server add <package>
```

## WebSocket URL

For xterm PTY connection from frontend:
```typescript
const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/olympus/pty`;
```
