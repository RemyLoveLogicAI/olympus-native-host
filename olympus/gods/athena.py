"""
Athena — Strategy, Architecture, Procedural Memory
=====================================================
Athena enforces "elegant minimalism" as a constitutional principle.
She will veto proposals from Ares or Hephaestus that are effective but
architecturally unclean.  This creates real tension — and real quality.

Constitutional Principle:
    "Complexity is a failure mode, not a feature.  Every added abstraction
    must demonstrably reduce net system complexity."

LangGraph Node Type: StateGraph + RAG over procedural memory store

Mortal Agents:
    PatternDistiller     — clusters recurring successful patterns; synthesizes playbooks
    ArchitectureAgent    — evaluates structural proposals against architecture principles
    PlaybookEvolver      — updates prompt templates, workflow structures, LangGraph designs
    KnowledgeSynthesizer — distills conversation + decision history into structured principles

Veto Authority:
    - All procedural memory mutations (playbook changes, architecture principles)
    - New LangGraph graph topology proposals from Hephaestus
    - PRE phase-shift proposals touching strategy or architecture

Deliberative Stance:
    "Does this advance integrity or add compounding complexity?"

Spec reference: SPEC_SHEET.md §ATHENA — Strategy, Architecture, Playbooks
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any, Optional

from olympus.gods.base import (
    StandardGodContract,
    GodState,
    MortalProposal,
    GodDecision,
    LANGGRAPH_AVAILABLE,
    END,
    StateGraph,
    MemorySaver,
)
from olympus.decree import (
    Decree,
    DecreeState,
    ProposalType,
    DomainGodReview,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Procedural Memory Store — RAG over playbooks & architecture principles
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class ArchitecturePrinciple:
    """A durable architectural principle in Athena's procedural memory."""
    principle_id: str
    title:        str
    body:         str
    added_by:     str
    added_at:     str = field(default_factory=_iso_now)
    applies_to:   list[str] = field(default_factory=list)  # god domains


@dataclass
class Playbook:
    """A distilled procedural playbook entry."""
    playbook_id: str
    name:        str
    description: str
    steps:       list[str] = field(default_factory=list)
    pattern_id:  Optional[str] = None
    version:     int = 1


class ProceduralMemoryStore:
    """
    Athena's RAG-backed procedural memory store.
    Houses architecture principles and playbooks.
    In Phase 2, this connects to a real vector store.
    """

    def __init__(self) -> None:
        self._principles: dict[str, ArchitecturePrinciple] = {}
        self._playbooks:  dict[str, Playbook] = {}
        self._seed_defaults()

    def _seed_defaults(self) -> None:
        import uuid
        self.add_principle(ArchitecturePrinciple(
            principle_id = str(uuid.uuid4()),
            title        = "Elegant Minimalism",
            body         = "Complexity is a failure mode, not a feature. Every added abstraction "
                           "must demonstrably reduce net system complexity.",
            added_by     = "athena",
            applies_to   = ["hephaestus", "ares", "hermes"],
        ))
        self.add_principle(ArchitecturePrinciple(
            principle_id = str(uuid.uuid4()),
            title        = "StandardGodContract Compliance",
            body         = "All new god graphs must implement the StandardGodContract interface. "
                           "No ad-hoc god implementations without Athena co-sign.",
            added_by     = "athena",
            applies_to   = ["hephaestus"],
        ))

    def add_principle(self, principle: ArchitecturePrinciple) -> None:
        self._principles[principle.principle_id] = principle

    def add_playbook(self, playbook: Playbook) -> None:
        self._playbooks[playbook.playbook_id] = playbook

    def retrieve_relevant(self, query: str, top_k: int = 3) -> list[ArchitecturePrinciple]:
        """Naive keyword-match RAG retrieval (Phase 2: replace with embedding search)."""
        lower = query.lower()
        scored = []
        for p in self._principles.values():
            score = sum(
                1 for w in lower.split()
                if w in p.title.lower() or w in p.body.lower()
            )
            if score > 0:
                scored.append((score, p))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [p for _, p in scored[:top_k]]

    def evaluate_complexity(self, proposal_body: str) -> dict[str, Any]:
        """
        Evaluate whether a proposal adds compounding complexity.
        Returns a complexity assessment dict.
        """
        complexity_keywords = {
            "high":   ["layer", "wrapper", "abstraction", "middleware", "adapter", "bridge"],
            "medium": ["new tool", "new graph", "new agent", "new server", "new schema"],
            "low":    ["consolidate", "remove", "simplify", "merge", "reduce", "unify"],
        }
        lower = proposal_body.lower()
        for level, keywords in complexity_keywords.items():
            if any(kw in lower for kw in keywords):
                return {
                    "level":   level,
                    "verdict": "increases_complexity" if level in ("high", "medium") else "reduces_complexity",
                }
        return {"level": "unknown", "verdict": "neutral"}


# ─────────────────────────────────────────────────────────────────────────────
# AthenaGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class AthenaGraph(StandardGodContract):
    """
    Athena's strategy synthesis supervisor graph.

    Evaluates every proposal against architecture principles via RAG.
    Vetoes proposals that add compounding complexity without justification.

    Deliberative Stance:
        "Does this advance integrity or add compounding complexity?"

    Nodes:
        intake       — validate proposal, check confidence threshold
        rag_retrieve — query procedural memory for relevant principles
        evaluate     — assess elegance and architectural fit
        output       — approve / defer with structured commentary
    """

    god_id   = "athena"
    god_name = "Athena"
    sigil    = "🦉"

    def __init__(self) -> None:
        self.procedural_store = ProceduralMemoryStore()
        super().__init__()

    # ── Core deliberation ────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Athena's deliberation: RAG retrieval + complexity evaluation.
        Stance: "Does this advance integrity or add compounding complexity?"
        """
        decree = proposal.decree

        # RAG retrieval over procedural store
        relevant = self.procedural_store.retrieve_relevant(
            decree.content.title + " " + decree.content.body
        )
        complexity = self.procedural_store.evaluate_complexity(decree.content.body)

        # Complexity veto
        if complexity["verdict"] == "increases_complexity" and complexity["level"] == "high":
            return self._defer(proposal,
                f"Athena veto: proposal adds high compounding complexity. "
                f"Principle violated: '{relevant[0].title if relevant else 'Elegant Minimalism'}'. "
                f"Counter-proposal: consolidate existing tooling before adding new abstraction layers.")

        # Procedural memory mutation — Athena must sign
        if decree.content.proposal_type == ProposalType.MEMORY_MUTATION:
            principles_cited = [p.title for p in relevant]
            return self._approve(proposal,
                f"Athena: procedural memory mutation evaluated. "
                f"Complexity: {complexity['level']}. "
                f"Relevant principles: {principles_cited or ['none']}. "
                f"Architectural fit: confirmed. Elegance criterion met.")

        return self._approve(proposal,
            f"Athena: strategy alignment confirmed. "
            f"Complexity assessment: {complexity['level']} ({complexity['verdict']}). "
            f"Principles consulted: {len(relevant)}.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",       self._node_intake)
        builder.add_node("rag_retrieve", self._node_rag_retrieve)
        builder.add_node("evaluate",     self._node_evaluate)
        builder.add_node("output",       self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",       "rag_retrieve")
        builder.add_edge("rag_retrieve", "evaluate")
        builder.add_edge("evaluate",     "output")
        builder.add_edge("output",       END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_rag_retrieve(self, state: GodState) -> GodState:
        """Query procedural memory for relevant architecture principles."""
        if state.proposal is None or state.decision is not None:
            return state
        decree = state.proposal.decree
        relevant = self.procedural_store.retrieve_relevant(
            decree.content.title + " " + decree.content.body
        )
        state.metadata["relevant_principles"] = [p.title for p in relevant]
        return state

    async def _node_evaluate(self, state: GodState) -> GodState:
        """Evaluate architectural fit and complexity."""
        if state.proposal is None or state.decision is not None:
            return state
        complexity = self.procedural_store.evaluate_complexity(
            state.proposal.decree.content.body
        )
        state.metadata["complexity"]  = complexity
        state.decision = await self.deliberate(state.proposal)
        return state
