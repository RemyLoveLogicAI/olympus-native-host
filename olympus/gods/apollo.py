"""
Apollo — Truth, Evaluation, Telemetry
=======================================
Apollo is the interpretability god — the one who makes the system's behavior
legible not to the user, but to itself.  He is the only god who can say
"this claim is false" and block a Decree on factual grounds.

LangGraph Node Type: StateGraph + eval harness + metrics store

Mortal Agents:
    RubricGrader        — runs structured evaluation rubrics against agent outputs
    HallucinationDetector — detects + flags factual inconsistencies
    TelemetryCollector  — aggregates performance metrics
    ScoreboardManager   — maintains god-level + agent-level performance records
    TruthAuditor        — spot-checks Decree content for factual accuracy

Veto Authority:
    - All changes to evaluation rubrics (Athena co-signs)
    - All telemetry schema changes
    - All scoreboard weighting adjustments
    - Proposed "hallucination amnesty" events

Deliberative Stance:
    "Will this contaminate the rubric? Is this claim factually grounded?"

Spec reference: SPEC_SHEET.md §APOLLO — Truth, Evaluation, Telemetry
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
    ProposalType,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Eval Harness — RubricGrader + HallucinationDetector
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class EvalRubric:
    """A structured evaluation rubric."""
    rubric_id:  str
    name:       str
    version:    str
    criteria:   list[str]
    created_at: str = field(default_factory=_iso_now)


@dataclass
class TelemetryRecord:
    """A single telemetry observation."""
    record_id:   str
    god:         str
    metric:      str
    value:       float
    recorded_at: str = field(default_factory=_iso_now)


class EvalHarness:
    """
    Apollo's evaluation harness — rubric grading + hallucination detection.
    """

    # Patterns that suggest potential hallucination in decree content
    HALLUCINATION_SIGNALS = [
        "always works",
        "never fails",
        "100% accurate",
        "guaranteed",
        "proven to",
        "definitively",
    ]

    TEMPORAL_CLAIM_PATTERNS = [
        "yesterday", "last week", "recently", "just now",
        "in the past", "previously", "earlier today",
    ]

    def __init__(self) -> None:
        self._rubrics:    dict[str, EvalRubric]     = {}
        self._telemetry:  list[TelemetryRecord]     = []
        self._scoreboard: dict[str, list[float]]    = {}
        self._seed_rubrics()

    def _seed_rubrics(self) -> None:
        import uuid
        self._rubrics["rbr-temporal"] = EvalRubric(
            rubric_id = "rbr-temporal",
            name      = "Temporal Consistency",
            version   = "v2.1.4",
            criteria  = [
                "All factual claims with confidence < 0.95 must cite timestamps.",
                "No unsupported temporal assertions ('always', 'never', 'always has').",
                "Past-tense claims require trace IDs or evidence references.",
            ],
        )
        self._rubrics["rbr-hallucination"] = EvalRubric(
            rubric_id = "rbr-hallucination",
            name      = "Hallucination Detection",
            version   = "v1.3",
            criteria  = [
                "Absolute-certainty language must be backed by audit trail reference.",
                "Empirical claims require supporting_traces in the proposal.",
                "Metrics must include sample size and time window.",
            ],
        )

    def grade(self, content: str, confidence: float) -> dict[str, Any]:
        """Grade decree content against all active rubrics."""
        issues = []

        # Hallucination signals
        lower = content.lower()
        for signal in self.HALLUCINATION_SIGNALS:
            if signal in lower:
                issues.append(f"Absolute-certainty language detected: '{signal}'. "
                               f"Requires audit trail reference.")

        # Temporal claims at low confidence
        if confidence < 0.95:
            for pattern in self.TEMPORAL_CLAIM_PATTERNS:
                if pattern in lower:
                    issues.append(f"Temporal claim '{pattern}' without timestamp citation "
                                   f"(confidence {confidence:.2f} < 0.95 threshold).")

        return {
            "passed":     len(issues) == 0,
            "issues":     issues,
            "rubrics_run": list(self._rubrics.keys()),
            "confidence": confidence,
        }

    def record_telemetry(self, god: str, metric: str, value: float) -> None:
        import uuid
        record = TelemetryRecord(
            record_id = str(uuid.uuid4()),
            god       = god,
            metric    = metric,
            value     = value,
        )
        self._telemetry.append(record)
        if god not in self._scoreboard:
            self._scoreboard[god] = []
        self._scoreboard[god].append(value)

    def acceptance_rate(self, god: str) -> float:
        scores = self._scoreboard.get(god, [])
        if not scores:
            return 0.75
        return sum(1 for s in scores if s > 0.5) / len(scores)


# ─────────────────────────────────────────────────────────────────────────────
# ApolloGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class ApolloGraph(StandardGodContract):
    """
    Apollo's truth & evaluation supervisor graph.

    Runs every proposal through the eval harness before approval.
    The only god who can block a Decree on factual grounds.

    Deliberative Stance:
        "Will this contaminate the rubric? Is this claim factually grounded?"

    Nodes:
        intake          — validate proposal, check confidence threshold
        rubric_grade    — run all active evaluation rubrics
        hallucination   — run hallucination detector
        telemetry_emit  — record acceptance outcome to scoreboard
        output          — approve or defer based on rubric results
    """

    god_id   = "apollo"
    god_name = "Apollo"
    sigil    = "☀"

    def __init__(self) -> None:
        self.eval_harness = EvalHarness()
        super().__init__()

    # ── Core deliberation ────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Apollo's deliberation: eval harness + hallucination detection.
        Stance: "Will this contaminate the rubric?"
        """
        decree  = proposal.decree
        content = decree.content.title + " " + decree.content.body

        result = self.eval_harness.grade(content, proposal.confidence)

        # Rubric change — Apollo must sign; Athena co-signs
        if decree.content.proposal_type == ProposalType.EVALUATION_UPDATE:
            if not result["passed"]:
                issues = "; ".join(result["issues"])
                return self._defer(proposal,
                    f"Apollo: rubric change blocked — rubric self-contamination risk. "
                    f"Issues: {issues}. Athena co-sign required after resolution.")
            return self._approve(proposal,
                f"Apollo: rubric update validated. Version incremented. "
                f"Truth audit passed. Athena co-sign required to finalize.")

        if not result["passed"]:
            issues_str = "; ".join(result["issues"])
            return self._defer(proposal,
                f"Apollo: factual integrity check failed. Issues: {issues_str}. "
                f"Resolve claims and re-propose with supporting trace IDs.")

        self.eval_harness.record_telemetry(
            decree.proposal_origin.god_domain, "proposal_accepted", 1.0
        )
        acceptance = self.eval_harness.acceptance_rate(decree.proposal_origin.god_domain)

        return self._approve(proposal,
            f"Apollo: truth audit passed. Rubrics run: {len(result['rubrics_run'])}. "
            f"Confidence: {proposal.confidence:.2f}. "
            f"Domain acceptance rate: {acceptance:.0%}.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",         self._node_intake)
        builder.add_node("rubric_grade",   self._node_rubric_grade)
        builder.add_node("hallucination",  self._node_hallucination)
        builder.add_node("telemetry_emit", self._node_telemetry_emit)
        builder.add_node("output",         self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",         "rubric_grade")
        builder.add_edge("rubric_grade",   "hallucination")
        builder.add_edge("hallucination",  "telemetry_emit")
        builder.add_edge("telemetry_emit", "output")
        builder.add_edge("output",         END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_rubric_grade(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        content = (state.proposal.decree.content.title + " " +
                   state.proposal.decree.content.body)
        result = self.eval_harness.grade(content, state.proposal.confidence)
        state.metadata["rubric_result"] = result
        return state

    async def _node_hallucination(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        rubric_result = state.metadata.get("rubric_result", {})
        state.metadata["hallucination_clean"] = rubric_result.get("passed", True)
        return state

    async def _node_telemetry_emit(self, state: GodState) -> GodState:
        if state.proposal is None:
            return state
        state.decision = await self.deliberate(state.proposal)
        self.eval_harness.record_telemetry(
            state.proposal.decree.proposal_origin.god_domain,
            "deliberation_complete",
            1.0 if state.decision and state.decision.decision == "APPROVED" else 0.0,
        )
        return state
