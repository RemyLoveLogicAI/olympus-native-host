"""
StandardGodContract — Base interface for all 9 Olympus god supervisor graphs.
=============================================================================
Every god implements this contract.  Divine Emphasis weights control LLM
temperature, scheduling priority, and proposal acceptance thresholds.

Spec reference:
    SPEC_SHEET.md §1 Canonical Pantheon Table
    SPEC_SHEET.md §Tunable Pantheon — API Surface
"""

from __future__ import annotations

import asyncio
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Optional

from olympus.decree import (
    Decree,
    DecreeState,
    GodName,
    HeraStamp,
    HeraGateResult,
    DomainGodReview,
    ConsentScope,
)

try:
    from langgraph.graph import StateGraph, END
    from langgraph.checkpoint.memory import MemorySaver
    LANGGRAPH_AVAILABLE = True
except ImportError:
    LANGGRAPH_AVAILABLE = False
    StateGraph  = None   # type: ignore
    END         = "__end__"  # type: ignore
    MemorySaver = None   # type: ignore


# ─────────────────────────────────────────────────────────────────────────────
# Divine Emphasis — weights wired to LLM temperature + scheduling priority
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class DivineEmphasis:
    """
    Per-god tuning parameters.  Changing weight/temperature propagates to
    LLM calls inside that god's deliberation graph and to the Hypnos
    cycle scheduler.
    """
    god:                GodName
    weight:             float   # 0–100; scheduling priority
    temperature:        float   # 0.0–2.0; creative range for LLM calls
    proposal_threshold: float   # 0.0–1.0; min confidence for mortal escalation
    cycle_priority:     float   # scheduling weight for next dream cycle

    def llm_kwargs(self) -> dict[str, Any]:
        """Return kwargs to pass to an LLM client call for this god."""
        return {
            "temperature": self.temperature,
            "metadata": {
                "god":          self.god,
                "emphasis":     self.weight,
                "cycle_priority": self.cycle_priority,
            },
        }


# Default values from SPEC_SHEET.md §Tunable Pantheon
GOD_DEFAULT_EMPHASIS: dict[GodName, DivineEmphasis] = {
    "zeus":       DivineEmphasis("zeus",       80, 0.3, 0.60, 0.9),
    "athena":     DivineEmphasis("athena",     70, 0.6, 0.65, 0.8),
    "hermes":     DivineEmphasis("hermes",     60, 0.4, 0.55, 0.6),
    "apollo":     DivineEmphasis("apollo",     65, 0.3, 0.60, 0.7),
    "hera":       DivineEmphasis("hera",       90, 0.2, 0.70, 1.0),
    "hades":      DivineEmphasis("hades",      75, 0.2, 0.65, 0.8),
    "hypnos":     DivineEmphasis("hypnos",     65, 1.2, 0.50, 0.7),
    "morpheus":   DivineEmphasis("morpheus",   65, 1.2, 0.45, 0.7),
    "hephaestus": DivineEmphasis("hephaestus", 55, 0.8, 0.55, 0.5),
    "ares":       DivineEmphasis("ares",       50, 1.0, 0.60, 0.5),
    "poseidon":   DivineEmphasis("poseidon",   50, 0.4, 0.55, 0.5),
}


# ─────────────────────────────────────────────────────────────────────────────
# MortalProposal — message from mortal plane → god
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class MortalProposal:
    """Incoming proposal from a mortal agent to its domain god."""
    proposal_id:      str
    originating_agent: str
    target_god:       GodName
    decree:           Decree
    confidence:       float   # 0–1; below god's threshold → auto-deferred
    supporting_traces: list[str] = field(default_factory=list)
    proposed_at:      str = field(default_factory=lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))


# ─────────────────────────────────────────────────────────────────────────────
# GodDecision — what a god returns after deliberation
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class GodDecision:
    """Result returned by a god's deliberate() call."""
    decree:     Decree
    decision:   str      # 'APPROVED' | 'DEFERRED' | 'MODIFIED' | 'VETOED'
    commentary: str
    god:        GodName
    decided_at: str = field(default_factory=lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))


# ─────────────────────────────────────────────────────────────────────────────
# GodState — runtime state inside each god's StateGraph
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class GodState:
    """
    State threaded through a god's LangGraph StateGraph nodes.
    Each node receives this, mutates it, and returns it.
    """
    proposal:          Optional[MortalProposal] = None
    decree:            Optional[Decree]         = None
    decision:          Optional[GodDecision]    = None
    emphasis:          Optional[DivineEmphasis] = None
    lateral_messages:  list[dict[str, Any]]     = field(default_factory=list)
    errors:            list[str]                = field(default_factory=list)
    metadata:          dict[str, Any]           = field(default_factory=dict)


# ─────────────────────────────────────────────────────────────────────────────
# StandardGodContract — ABC every god must satisfy
# ─────────────────────────────────────────────────────────────────────────────

class StandardGodContract(ABC):
    """
    Abstract base for all 9 Olympus god supervisor graphs.

    Subclasses implement deliberate() with their domain-specific logic.
    build_graph() compiles the LangGraph StateGraph if langgraph is available.
    """

    god_id:    GodName
    god_name:  str
    sigil:     str

    def __init__(self) -> None:
        self._emphasis: DivineEmphasis = GOD_DEFAULT_EMPHASIS[self.god_id]
        self._graph = self.build_graph()

    # ── Emphasis management ──────────────────────────────────────────────────

    @property
    def emphasis(self) -> DivineEmphasis:
        return self._emphasis

    def update_emphasis(self, weight: Optional[float] = None,
                        temperature: Optional[float] = None) -> None:
        """Adjust divine emphasis weights.  Called by Zeus on Prayer routing."""
        if weight is not None:
            self._emphasis.weight = max(0.0, min(100.0, weight))
        if temperature is not None:
            self._emphasis.temperature = max(0.0, min(2.0, temperature))
        self._emphasis.cycle_priority = self._emphasis.weight / 100.0
        self._emphasis.proposal_threshold = 0.4 + (self._emphasis.weight / 100.0 * 0.3)

    def reset_emphasis(self) -> None:
        """Restore default divine emphasis."""
        self._emphasis = GOD_DEFAULT_EMPHASIS[self.god_id]

    # ── Core deliberation ────────────────────────────────────────────────────

    @abstractmethod
    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Domain-specific deliberation logic.
        Called by the pantheon orchestrator after routing.
        """

    def _auto_defer(self, proposal: MortalProposal, reason: str) -> GodDecision:
        """Helper: defer a proposal below the confidence threshold."""
        proposal.decree.state = DecreeState.DEFERRED
        proposal.decree.dissent_log = (
            f"{self.god_name} auto-deferred: {reason} "
            f"(confidence {proposal.confidence:.2f} < threshold {self._emphasis.proposal_threshold:.2f})"
        )
        proposal.decree.dissenting_god = self.god_id
        return GodDecision(
            decree     = proposal.decree,
            decision   = "DEFERRED",
            commentary = reason,
            god        = self.god_id,
        )

    def _approve(self, proposal: MortalProposal, commentary: str) -> GodDecision:
        proposal.decree.domain_god_review = DomainGodReview(
            god        = self.god_id,
            decision   = "APPROVED",
            commentary = commentary,
        )
        return GodDecision(
            decree     = proposal.decree,
            decision   = "APPROVED",
            commentary = commentary,
            god        = self.god_id,
        )

    def _defer(self, proposal: MortalProposal, commentary: str) -> GodDecision:
        proposal.decree.domain_god_review = DomainGodReview(
            god        = self.god_id,
            decision   = "DEFERRED",
            commentary = commentary,
        )
        proposal.decree.state = DecreeState.DEFERRED
        proposal.decree.dissent_log = commentary
        proposal.decree.dissenting_god = self.god_id
        return GodDecision(
            decree     = proposal.decree,
            decision   = "DEFERRED",
            commentary = commentary,
            god        = self.god_id,
        )

    # ── LangGraph graph builder ──────────────────────────────────────────────

    def build_graph(self):
        """
        Build and compile the LangGraph StateGraph for this god.
        Returns None if LangGraph is not installed.
        Subclasses can override to add custom nodes/edges.
        """
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)

        builder.add_node("intake",      self._node_intake)
        builder.add_node("deliberate",  self._node_deliberate)
        builder.add_node("output",      self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",     "deliberate")
        builder.add_edge("deliberate", "output")
        builder.add_edge("output",     END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_intake(self, state: GodState) -> GodState:
        """Node 1 — validate incoming proposal, check confidence threshold."""
        if state.proposal is None:
            state.errors.append("No proposal in state")
            return state
        if state.proposal.confidence < self._emphasis.proposal_threshold:
            state.decision = self._auto_defer(
                state.proposal,
                f"Confidence {state.proposal.confidence:.2f} below threshold {self._emphasis.proposal_threshold:.2f}",
            )
        return state

    async def _node_deliberate(self, state: GodState) -> GodState:
        """Node 2 — domain-specific deliberation (dispatches to deliberate())."""
        if state.decision is not None:
            return state
        if state.proposal is None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state

    async def _node_output(self, state: GodState) -> GodState:
        """Node 3 — finalize output, attach emphasis metadata."""
        if state.decision:
            state.metadata["emphasis_at_decision"] = {
                "weight":      self._emphasis.weight,
                "temperature": self._emphasis.temperature,
            }
        return state

    # ── Standalone runner (no LangGraph required) ────────────────────────────

    async def run(self, proposal: MortalProposal) -> GodDecision:
        """
        Execute the full deliberation pipeline.
        Uses the compiled LangGraph graph when available; otherwise runs
        the node functions directly.
        """
        if self._graph is not None:
            initial = GodState(proposal=proposal, decree=proposal.decree,
                               emphasis=self._emphasis)
            result = await self._graph.ainvoke(initial)
            return result["decision"] or GodDecision(
                decree=proposal.decree, decision="ERROR",
                commentary="Graph produced no decision", god=self.god_id,
            )

        # Standalone path — run nodes sequentially without LangGraph
        state = GodState(proposal=proposal, decree=proposal.decree,
                         emphasis=self._emphasis)
        state = await self._node_intake(state)
        state = await self._node_deliberate(state)
        state = await self._node_output(state)
        if state.decision is None:
            return GodDecision(
                decree=proposal.decree, decision="ERROR",
                commentary="No decision reached", god=self.god_id,
            )
        return state.decision
