---
name: Olympus god graphs implementation
description: Key decisions and patterns for the 9-god LangGraph supervisor implementation in olympus/.
---

## Structure

- `olympus/gods/base.py` — `StandardGodContract` ABC + `DivineEmphasis` + `GOD_DEFAULT_EMPHASIS`
- `olympus/gods/{zeus,hera,hades,athena,hermes,apollo,hypnos_morpheus,hephaestus,ares}.py` — 9 god graphs
- `olympus/decree.py` — full Decree schema + legal state machine (advance_to() validates transitions)
- `olympus/pantheon.py` — Pantheon orchestrator, wires all 9 gods into the full decree pipeline

## Critical invariants

**Hera Invariant**: `∀ d ∈ Decrees: affects_memory(d) → requires(hera_stamp(d))`. Enforced in `Pantheon.propose_decree()` by calling `hera.gate()` unconditionally at step 3. No bypass path exists.

**Zeus Hub**: All lateral god communication routes through `ZeusGraph.hub_queue` (ZeusHubQueue). `send_lateral()` and `deliver_lateral()` are the only public interface. Direct god-to-god messaging is not exposed.

**Hades Chain**: `AppendOnlyAuditChain` uses SHA-256 linking (prev_hash → chain_hash). `verify_chain()` walks all entries and recomputes hashes. Tombstones are written for VETOED/REJECTED/TOMBSTONED decrees — the chain is never deleted from.

## LangGraph fallback pattern

All god files use the same try/except as boot.py:
```python
try:
    from langgraph.graph import StateGraph, END
    from langgraph.checkpoint.memory import MemorySaver
    LANGGRAPH_AVAILABLE = True
except ImportError:
    LANGGRAPH_AVAILABLE = False
    StateGraph = MemorySaver = None; END = "__end__"
```
`build_graph()` returns `None` when unavailable; `run()` in base.py falls back to running nodes sequentially without LangGraph. All 9 gods work without langgraph installed.

**Why:** `MemorySaver = None` fallback must be in base.py (not just each god file) — other god files import it from base.

## Divine Emphasis wiring

`GOD_DEFAULT_EMPHASIS` in base.py holds canonical weights from SPEC_SHEET. `DivineEmphasis.llm_kwargs()` returns `{"temperature": ..., "metadata": {...}}` ready to pass to LLM clients. `Pantheon.update_emphasis()` updates both the god instance and Zeus's ResourceAllocator. Changes >20% of total weight pool set `zeus_review` flag.

## Decree lifecycle

States: PROPOSED → DOMAIN_REVIEW → HERA_GATE → [ZEUS_ESCALATION] → SIGNED → AUDITED → NOTIFIED
Terminal: DEFERRED → TOMBSTONED, VETOED → TOMBSTONED, REJECTED → TOMBSTONED
`Decree.advance_to()` raises `ValueError` on illegal transitions (validated against `_LEGAL_TRANSITIONS` dict).

## What's NOT wired yet

- Python Pantheon is not connected to the Express API server (pantheon.ts still uses mocked in-memory data)
- No pytest suite (only inline smoke tests)
- LLM calls inside god deliberation are not yet wired — deliberate() uses rule-based logic, not actual LLM calls
