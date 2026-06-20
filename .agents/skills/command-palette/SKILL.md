---
name: command-palette
description: Build a Ctrl+K command palette using the cmdk library in a React app. Use when adding VS Code-style fuzzy command search to a web application. Covers installation, component structure, keyboard handling, dynamic commands from API data, and Nord terminal aesthetic styling.
---

# Command Palette Skill

Build a keyboard-first command palette (VS Code style, Ctrl+K) using `cmdk`.

## Installation

```bash
pnpm --filter @workspace/olympus-terminal add cmdk
```

## Basic Structure

```typescript
import { Command } from "cmdk";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import "@/styles/command-palette.css"; // or inline styles

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [_, setLocation] = useLocation();

  // Close on Escape
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [onClose]);

  if (!open) return null;

  return (
    <div className="cmd-overlay" onClick={onClose}>
      <div className="cmd-container" onClick={e => e.stopPropagation()}>
        <Command>
          <Command.Input placeholder="Type a command or search..." autoFocus />
          <Command.List>
            <Command.Empty>No results found.</Command.Empty>
            
            <Command.Group heading="Navigate">
              <Command.Item onSelect={() => { setLocation("/"); onClose(); }}>
                Dashboard
              </Command.Item>
              <Command.Item onSelect={() => { setLocation("/brief"); onClose(); }}>
                Morning Brief
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Gods">
              {/* Dynamically loaded from API */}
            </Command.Group>

            <Command.Group heading="Actions">
              <Command.Item onSelect={() => { /* trigger action */ onClose(); }}>
                Compose Decree  ⌘D
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
```

## Dynamic Commands from API

```typescript
const { data: gods } = useListGods({ query: { queryKey: getListGodsQueryKey() } });
const { data: decrees } = useListDecrees({ limit: 5 }, { query: { queryKey: getListDecreesQueryKey({ limit: 5 }) } });

// Inside Command.Group heading="Gods":
{gods?.map(god => (
  <Command.Item
    key={god.id}
    value={`${god.name} ${god.domain}`}   // value is what gets searched
    onSelect={() => { setLocation(`/gods/${god.id}`); onClose(); }}
  >
    <span style={{ color: god.color }}>{god.name}</span>
    <span className="cmd-domain">{god.domain}</span>
  </Command.Item>
))}
```

## Nord Terminal Styling

```css
.cmd-overlay {
  position: fixed;
  inset: 0;
  background: rgba(46, 52, 64, 0.7);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
}

.cmd-container {
  width: 100%;
  max-width: 560px;
  background: #2E3440;
  border: 1px solid #4C566A;
  box-shadow: 0 0 40px rgba(0,0,0,0.6), 0 0 16px rgba(136,192,208,0.1);
  font-family: 'JetBrains Mono', monospace;
  border-radius: 0; /* sharp corners always */
}

[cmdk-input] {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1px solid #3B4252;
  color: #D8DEE9;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  padding: 12px 16px;
  outline: none;
  letter-spacing: 0.03em;
}

[cmdk-input]::placeholder { color: #4C566A; }

[cmdk-group-heading] {
  color: #4C566A;
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  padding: 8px 16px 4px;
}

[cmdk-item] {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  font-size: 11px;
  color: #81A1C1;
  cursor: pointer;
  border-radius: 0;
  letter-spacing: 0.04em;
}

[cmdk-item][aria-selected="true"] {
  background: #3B4252;
  color: #D8DEE9;
  box-shadow: inset 2px 0 0 #88C0D0;
}

[cmdk-list] { max-height: 360px; overflow-y: auto; padding: 4px 0; }
[cmdk-empty] { padding: 16px; color: #4C566A; font-size: 11px; text-align: center; }
```

## Keyboard Shortcut Registration

```typescript
// In dashboard.tsx keyboard shortcuts map:
"ctrl+k": () => setCommandPaletteOpen(prev => !prev),
// Also wire ctrl+p as alias (check if not conflicting with prayer focus)
```

## cmdk Key Behaviors

- `value` prop on `Command.Item` is what the fuzzy search matches against — make it descriptive
- `Command.Input` gets `autoFocus` — it opens ready to type
- Groups with heading appear as section headers, automatically filtered out when items don't match
- `Command.Empty` shows when no items match the search
- `onSelect` fires on Enter key or mouse click
- cmdk handles all keyboard navigation (↑↓, Enter) automatically

## Tips for Olympus Terminal

- Put keyboard hint (e.g., `⌘D`) on the right side of each item using `ml-auto` span
- Include god sigil in the item for visual richness: `⚡ ZEUS — governance`  
- For "Actions" group: use a function registry pattern (pass dispatch down from dashboard)
- Load recent decrees (limit 5, state PROPOSED or HERA_GATE) as quick-access items
- Add `data-value` matching so search on "red team" finds Ares
