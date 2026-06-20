---
name: Custom Olympus skills
description: The four custom skills created for HeartMesh Olympus — their purpose and when to invoke each.
---

## Skills created

- `.agents/skills/shadr/SKILL.md` — SHADR design system. Read before building any new component for Olympus Terminal. Contains the canonical Nord token table, god color semantics, all component specs (GodPanel, DecreeCard, EventRow, etc.), quality standards, and component directory path.

- `.agents/skills/brainstorm/SKILL.md` — Council of Nine. Run when facing architecture decisions, feature ideation, tool selection. Abbreviated mode (seats 1,2,7,8) for smaller decisions.

- `.agents/skills/judgment/SKILL.md` — Mode A (Quality Judge) selects best tool from alternatives. Mode B (Assassin Judge) red-teams chosen approach. Combined mode = select then assassinate. Olympus-specific heuristics included (hard veto list, sovereignty scoring).

- `.agents/skills/skill-discovery/SKILL.md` — Frontier signal finder. Eight standing Olympus discovery domains. EV scoring formula. Uses web_search + web_fetch for real signals. Auto-disqualification rules for sovereignty violations.

**Why:** These are project-persistent skills — they should be loaded and followed for any significant design, architecture, or tool decision on this project.

**How to apply:** Any time the user says "judgment", "brainstorm", "SHADR", "discover skills", or "what's the best [X]" — read the relevant skill file and follow its process exactly before responding.
