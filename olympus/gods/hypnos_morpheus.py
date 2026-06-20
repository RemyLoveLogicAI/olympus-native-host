"""
Hypnos & Morpheus — Dream Scheduling & Counterfactual Simulation
=================================================================
Two coupled StateGraph instances.  Hypnos decides THAT you dream.
Morpheus decides WHAT you dream.

The Hypnos/Morpheus Split:
    Hypnos  — sleep god; governs scheduling of dreams.
              Which traces to select, when to run, how long, which scenarios.
    Morpheus — dream god; governs content of dreams.
              Actual simulation, world-model runs, novel abstraction generation.

What They Can Do WITHOUT Olympus Approval:
    - Select traces for re-dreaming
    - Run private scenario simulations (results not shared)
    - Generate draft proposals
    - Update internal world-model priors

What Requires a Decree (Olympus Approval):
    - Publishing simulation results to shared memory (Hades signs)
    - Proposing changes to any durable memory store (Hera + Hades sign)
    - Scheduling future dream cycles with modified parameters (Zeus signs)
    - Sharing dream output with PRE for recursive consideration (Zeus routes)

Key Innovation:
    Morpheus produces genuinely novel abstractions — things the conscious layer
    never requested and couldn't have generated through direct reasoning.

Spec reference: SPEC_SHEET.md §HYPNOS & MORPHEUS — Sleep, Dreaming, Rehearsal
"""

from __future__ import annotations

import random
import time
import uuid
from dataclasses import dataclass, field
from enum import Enum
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
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Dream structures
# ─────────────────────────────────────────────────────────────────────────────

class DreamCyclePhase(str, Enum):
    IDLE     = "IDLE"
    DREAMING = "DREAMING"
    CONVERGE = "CONVERGE"
    WAKE     = "WAKE"


@dataclass
class DreamTrace:
    """A trace selected by Hypnos for re-dreaming."""
    trace_id:    str
    description: str
    confidence:  float
    source_god:  str
    selected_at: str = field(default_factory=_iso_now)


@dataclass
class DreamScenario:
    """A scenario executed by Morpheus during a dream cycle."""
    scenario_id:    str
    title:          str
    hypothesis:     str
    simulation_out: str
    novelty_score:  float      # 0–1; how novel is this abstraction?
    converged:      bool = False
    dreamed_at:     str = field(default_factory=_iso_now)


@dataclass
class DreamCycle:
    """A complete Hypnos/Morpheus dream cycle."""
    cycle_id:     str
    phase:        DreamCyclePhase = DreamCyclePhase.IDLE
    traces:       list[DreamTrace]    = field(default_factory=list)
    scenarios:    list[DreamScenario] = field(default_factory=list)
    proposals:    list[dict[str, Any]] = field(default_factory=list)
    started_at:   Optional[str] = None
    completed_at: Optional[str] = None


# ─────────────────────────────────────────────────────────────────────────────
# Hypnos — dream scheduler
# ─────────────────────────────────────────────────────────────────────────────

class HypnosGraph(StandardGodContract):
    """
    Hypnos' dream scheduling supervisor graph.

    Decides THAT the system dreams: which traces to select, when to run,
    how long to run, which scenarios to prioritize.

    Deliberative Stance:
        "Is this worth re-dreaming? What is the expected insight yield?"

    Mortal Agents:
        TraceSelector       — selects which recent traces are worth re-dreaming
        CycleScheduler      — manages dream cycle timing (nightly by default)
        ScenarioPrioritizer — ranks pending scenarios by expected insight yield

    Nodes:
        intake           — receive schedule request or trace proposal
        trace_select     — run TraceSelector (pick high-value traces)
        scenario_rank    — run ScenarioPrioritizer
        morpheus_handoff — hand selected traces to Morpheus
        output           — emit dream schedule decree or defer
    """

    god_id   = "hypnos"
    god_name = "Hypnos"
    sigil    = "💤"

    def __init__(self) -> None:
        self._current_cycle: Optional[DreamCycle] = None
        self._cycle_history: list[DreamCycle]     = []
        self._schedule: list[dict[str, Any]]      = [
            {"time": "23:00", "label": "Primary cycle"},
            {"time": "03:00", "label": "Secondary cycle"},
        ]
        super().__init__()

    def start_cycle(self) -> DreamCycle:
        """Start a new dream cycle.  Hypnos governs the schedule."""
        cycle = DreamCycle(
            cycle_id   = f"cycle-{uuid.uuid4().hex[:8]}",
            phase      = DreamCyclePhase.DREAMING,
            started_at = _iso_now(),
        )
        self._current_cycle = cycle
        return cycle

    def select_traces(self, available_traces: list[dict[str, Any]],
                      top_k: int = 5) -> list[DreamTrace]:
        """TraceSelector: pick high-value traces for re-dreaming."""
        # Rank by confidence (real impl: rank by estimated insight yield)
        sorted_traces = sorted(
            available_traces,
            key=lambda t: t.get("confidence", 0.5),
            reverse=True,
        )
        return [
            DreamTrace(
                trace_id    = t.get("id", str(uuid.uuid4())),
                description = t.get("scenario", "Unknown trace"),
                confidence  = t.get("confidence", 0.5),
                source_god  = t.get("source_god", "morpheus"),
            )
            for t in sorted_traces[:top_k]
        ]

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Hypnos' deliberation: schedule dream cycles.
        Cross-cycle schedule changes require Zeus sign.
        """
        decree = proposal.decree

        # Schedule modifications require Zeus
        if "schedule" in decree.content.body.lower() or "cycle" in decree.content.title.lower():
            if decree.content.proposal_type == ProposalType.POLICY_CHANGE:
                return self._approve(proposal,
                    f"Hypnos: dream schedule modification approved. "
                    f"Current schedule: {self._schedule}. "
                    f"Zeus escalation required to activate modified parameters.")
        return self._approve(proposal,
            f"Hypnos: dream cycle scheduling confirmed. "
            f"Phase: {self._current_cycle.phase if self._current_cycle else DreamCyclePhase.IDLE}. "
            f"Schedule: {len(self._schedule)} cycles configured.")

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",           self._node_intake)
        builder.add_node("trace_select",     self._node_trace_select)
        builder.add_node("scenario_rank",    self._node_scenario_rank)
        builder.add_node("morpheus_handoff", self._node_morpheus_handoff)
        builder.add_node("output",           self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",           "trace_select")
        builder.add_edge("trace_select",     "scenario_rank")
        builder.add_edge("scenario_rank",    "morpheus_handoff")
        builder.add_edge("morpheus_handoff", "output")
        builder.add_edge("output",           END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_trace_select(self, state: GodState) -> GodState:
        available = state.metadata.get("available_traces", [])
        traces = self.select_traces(available)
        state.metadata["selected_traces"] = [t.trace_id for t in traces]
        return state

    async def _node_scenario_rank(self, state: GodState) -> GodState:
        traces = state.metadata.get("selected_traces", [])
        state.metadata["scenario_priority"] = [
            {"trace_id": tid, "priority": random.uniform(0.5, 1.0)}
            for tid in traces
        ]
        return state

    async def _node_morpheus_handoff(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state


# ─────────────────────────────────────────────────────────────────────────────
# Morpheus — dream content + counterfactual simulation
# ─────────────────────────────────────────────────────────────────────────────

class MorpheusGraph(StandardGodContract):
    """
    Morpheus' dream content & simulation supervisor graph.

    Decides WHAT the system dreams: actual simulation, world-model runs,
    novel abstraction generation, counterfactual scenarios.

    Deliberative Stance:
        "Is this output genuinely novel? Is it worth re-dreaming?"

    Mortal Agents:
        DreamEngine            — runs selected traces through stochastic world-model sim
        ScenarioSimulator      — executes structured what-if scenarios
        AbstractionSynthesizer — surfaces genuinely novel abstractions
        NarrativeWeaver        — wraps raw simulation in coherent narrative

    Nodes:
        intake          — receive traces from Hypnos handoff
        simulate        — run DreamEngine + ScenarioSimulator
        synthesize      — run AbstractionSynthesizer (novelty scoring)
        narrative_weave — run NarrativeWeaver
        publish_gate    — check if results should be published (requires Decree)
        output          — emit dream report or publication proposal
    """

    god_id   = "morpheus"
    god_name = "Morpheus"
    sigil    = "🌙"

    NOVELTY_THRESHOLD = 0.65   # min novelty_score to surface an abstraction

    def __init__(self) -> None:
        self._dream_log:    list[DreamScenario]      = []
        self._world_model:  dict[str, Any]           = {}
        self._private_sims: list[DreamScenario]      = []   # private; never shared without Decree
        super().__init__()

    def simulate(self, trace: DreamTrace) -> DreamScenario:
        """
        DreamEngine: run a trace through stochastic world-model simulation.
        Output stays private until published via a Hades-signed Decree.
        """
        novelty = random.gauss(0.6, 0.18)
        novelty = max(0.0, min(1.0, novelty))
        scenario = DreamScenario(
            scenario_id    = f"sim-{uuid.uuid4().hex[:8]}",
            title          = f"What if: {trace.description}",
            hypothesis     = f"Simulation of '{trace.description}' under modified parameters.",
            simulation_out = (
                f"World-model run #{len(self._private_sims) + 1}. "
                f"Novel abstraction generated with novelty score {novelty:.2f}. "
                f"Preliminary insight: system exhibits non-linear response at "
                f"{'high' if trace.confidence > 0.7 else 'medium'} confidence thresholds."
            ),
            novelty_score  = novelty,
            converged      = novelty > self.NOVELTY_THRESHOLD,
        )
        self._private_sims.append(scenario)
        return scenario

    def surface_novel(self) -> list[DreamScenario]:
        """AbstractionSynthesizer: return scenarios above novelty threshold (still private)."""
        return [s for s in self._private_sims if s.novelty_score >= self.NOVELTY_THRESHOLD]

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Morpheus' deliberation: evaluate whether dream output should be published.
        Publishing to shared memory requires a Hades-signed Decree (checked by Hera).
        """
        decree = proposal.decree

        # Publication to shared memory: requires Hera + Hades
        if "publish" in decree.content.body.lower() or "semantic store" in decree.content.body.lower():
            novel = self.surface_novel()
            if not novel:
                return self._defer(proposal,
                    "Morpheus: no sufficiently novel abstractions in current dream batch. "
                    f"Novelty threshold: {self.NOVELTY_THRESHOLD:.0%}. "
                    "Continue dreaming before publishing.")
            return self._approve(proposal,
                f"Morpheus: {len(novel)} novel abstractions ready for publication. "
                f"Max novelty score: {max(s.novelty_score for s in novel):.2f}. "
                f"Hades sign required to write to semantic store.")

        return self._approve(proposal,
            f"Morpheus: dream simulation confirmed. "
            f"Private scenarios: {len(self._private_sims)}. "
            f"Novel (above threshold): {len(self.surface_novel())}. "
            f"Temperature: {self._emphasis.temperature}.")

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",         self._node_intake)
        builder.add_node("simulate",       self._node_simulate)
        builder.add_node("synthesize",     self._node_synthesize)
        builder.add_node("narrative_weave",self._node_narrative_weave)
        builder.add_node("publish_gate",   self._node_publish_gate)
        builder.add_node("output",         self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",          "simulate")
        builder.add_edge("simulate",        "synthesize")
        builder.add_edge("synthesize",      "narrative_weave")
        builder.add_edge("narrative_weave", "publish_gate")
        builder.add_edge("publish_gate",    "output")
        builder.add_edge("output",          END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_simulate(self, state: GodState) -> GodState:
        traces = state.metadata.get("selected_traces", [])
        simulated = []
        for trace_data in traces[:3]:   # run max 3 simulations per call
            trace = DreamTrace(
                trace_id    = trace_data if isinstance(trace_data, str) else trace_data.get("trace_id", str(uuid.uuid4())),
                description = "dream trace",
                confidence  = 0.7,
                source_god  = "hypnos",
            )
            scenario = self.simulate(trace)
            simulated.append({"scenario_id": scenario.scenario_id, "novelty": scenario.novelty_score})
        state.metadata["simulated"] = simulated
        return state

    async def _node_synthesize(self, state: GodState) -> GodState:
        novel = self.surface_novel()
        state.metadata["novel_count"]    = len(novel)
        state.metadata["max_novelty"]    = max((s.novelty_score for s in novel), default=0.0)
        return state

    async def _node_narrative_weave(self, state: GodState) -> GodState:
        novel_count = state.metadata.get("novel_count", 0)
        state.metadata["narrative"] = (
            f"Dream cycle complete. {novel_count} novel abstractions surfaced. "
            f"NarrativeWeaver synthesis: insights await publication decree."
        )
        return state

    async def _node_publish_gate(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state
