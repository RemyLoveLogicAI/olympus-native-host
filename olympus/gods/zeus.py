"""
Zeus — Global Orchestration & Cross-God Communication Hub
===========================================================
Zeus is the pragmatic sovereign.  He has no opinion about content — only about
priority and fit against the current "fate state" (the global project trajectory
set by user Prayers and Divine Emphasis).

Key Architectural Role:
    ALL lateral god communication routes through Zeus's queue (hub model).
    This keeps Zeus informed of every inter-divine negotiation.

Zeus Veto Authority:
    - All cross-domain Decrees (>1 god has jurisdiction)
    - Major resource reallocation (>20% shift in divine emphasis weights)
    - PRE output proposals before routing to other gods
    - Emergency protocol activations (Ares red-alert triggers)

LangGraph Node Type: StateGraph supervisor + priority router

Mortal Agents:
    TopLevelRouter    — receives all cross-domain proposals, routes them
    PriorityEngine    — scores + queues competing proposals (urgency × impact)
    ResourceAllocator — assigns compute/memory budget per god domain per cycle
    ConflictArbiter   — final tiebreaker when two gods disagree

Spec reference: SPEC_SHEET.md §ZEUS — Global Orchestration & Fate Engine
"""

from __future__ import annotations

import asyncio
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Optional

from olympus.gods.base import (
    StandardGodContract,
    GodState,
    DivineEmphasis,
    MortalProposal,
    GodDecision,
    GOD_DEFAULT_EMPHASIS,
    LANGGRAPH_AVAILABLE,
    END,
    StateGraph,
    MemorySaver,
)
from olympus.decree import (
    Decree,
    DecreeState,
    ProposalType,
    ZeusEscalation,
    _iso_now,
)


GodName = str

# ─────────────────────────────────────────────────────────────────────────────
# Priority Engine — mortal agent under Zeus
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class QueuedMessage:
    """A lateral cross-god message sitting in Zeus's hub queue."""
    message_id:   str
    from_god:     GodName
    to_god:       GodName
    subject:      str
    body:         str
    priority:     float    # 0–1; higher = sooner
    queued_at:    str = field(default_factory=_iso_now)
    delivered_at: Optional[str] = None


class ZeusHubQueue:
    """
    Zeus's cross-god message hub.
    All lateral god communication is routed through this queue.
    Zeus inspects every message before delivery.
    """

    def __init__(self) -> None:
        self._queue: deque[QueuedMessage] = deque()

    def enqueue(self, from_god: GodName, to_god: GodName,
                subject: str, body: str, priority: float = 0.5) -> QueuedMessage:
        import uuid
        msg = QueuedMessage(
            message_id = str(uuid.uuid4()),
            from_god   = from_god,
            to_god     = to_god,
            subject    = subject,
            body       = body,
            priority   = priority,
        )
        # Insert by priority (highest first)
        inserted = False
        for i, existing in enumerate(self._queue):
            if msg.priority > existing.priority:
                self._queue.rotate(-i)
                self._queue.appendleft(msg)
                self._queue.rotate(i)
                inserted = True
                break
        if not inserted:
            self._queue.append(msg)
        return msg

    def drain_for(self, to_god: GodName) -> list[QueuedMessage]:
        """Deliver all messages addressed to a specific god."""
        delivered = []
        remaining = deque()
        for msg in self._queue:
            if msg.to_god == to_god:
                msg.delivered_at = _iso_now()
                delivered.append(msg)
            else:
                remaining.append(msg)
        self._queue = remaining
        return delivered

    def peek_all(self) -> list[QueuedMessage]:
        return list(self._queue)

    def queue_depth(self) -> int:
        return len(self._queue)


# ─────────────────────────────────────────────────────────────────────────────
# Resource Allocator — mortal agent under Zeus
# ─────────────────────────────────────────────────────────────────────────────

class ResourceAllocator:
    """
    Assigns compute/memory budget per god domain per cycle.
    Budget adjustments >20% of divine emphasis weight trigger Zeus review.
    """

    MAJOR_SHIFT_THRESHOLD = 0.20   # 20% of total weight pool

    def __init__(self, emphasis_registry: dict[GodName, DivineEmphasis]) -> None:
        self._registry = emphasis_registry

    def reallocate(self, god: GodName, delta_weight: float) -> dict[str, Any]:
        """
        Shift emphasis weight by delta.  Returns action taken + whether
        Zeus review was triggered.
        """
        current = self._registry[god].weight
        total   = sum(e.weight for e in self._registry.values())
        ratio   = abs(delta_weight) / max(total, 1.0)

        zeus_review = ratio > self.MAJOR_SHIFT_THRESHOLD
        new_weight  = max(0.0, min(100.0, current + delta_weight))
        self._registry[god].weight = new_weight

        return {
            "god":          god,
            "prev_weight":  current,
            "new_weight":   new_weight,
            "delta":        delta_weight,
            "zeus_review":  zeus_review,
            "ratio":        round(ratio, 4),
        }

    def allocations(self) -> dict[GodName, float]:
        return {gid: e.weight for gid, e in self._registry.items()}


# ─────────────────────────────────────────────────────────────────────────────
# ZeusGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class ZeusGraph(StandardGodContract):
    """
    Zeus's global orchestration supervisor graph.

    Acts as hub for all cross-god lateral communication.
    Routes Prayers from users to relevant domain gods.
    Arbitrates cross-domain conflicts.
    Signs cross-domain Decrees.

    Deliberative Stance:
        "Is this right given current system state? Does it fit the fate?"

    Nodes:
        intake       — classify proposal (single-domain vs cross-domain)
        route        — route lateral messages through hub queue
        priority     — score proposal by urgency × impact
        arbitrate    — if cross-domain, resolve conflict
        escalate     — attach ZeusEscalation record to decree
        output       — emit routing decision or signed cross-domain decree
    """

    god_id   = "zeus"
    god_name = "Zeus"
    sigil    = "⚡"

    def __init__(self) -> None:
        self._emphasis_registry: dict[GodName, DivineEmphasis] = {
            gid: DivineEmphasis(**e.__dict__)
            for gid, e in GOD_DEFAULT_EMPHASIS.items()
        }
        self.hub_queue        = ZeusHubQueue()
        self.resource_alloc   = ResourceAllocator(self._emphasis_registry)
        self._fate_state: dict[str, Any] = {
            "cycle":    0,
            "priority": "balanced",
            "prayers":  [],
        }
        super().__init__()

    # ── Hub queue operations ─────────────────────────────────────────────────

    def send_lateral(self, from_god: GodName, to_god: GodName,
                     subject: str, body: str, priority: float = 0.5) -> QueuedMessage:
        """
        Route a lateral inter-god message through Zeus's hub queue.
        Zeus sees every message — hub model as per SPEC_SHEET.md.
        """
        return self.hub_queue.enqueue(from_god, to_god, subject, body, priority)

    def deliver_lateral(self, to_god: GodName) -> list[QueuedMessage]:
        """Return all queued messages for a given god (drains them)."""
        return self.hub_queue.drain_for(to_god)

    # ── Prayer routing ───────────────────────────────────────────────────────

    def route_prayer(self, prayer_text: str) -> dict[str, Any]:
        """
        Parse a natural language Prayer and route it to relevant domain gods.
        Adjusts divine emphasis weights per SPEC_SHEET.md Prayer interface.
        Returns routing decisions and emphasis delta records.
        """
        lower = prayer_text.lower()
        routing: list[dict[str, Any]] = []

        keyword_god_map = {
            "athena":     ("athena",     +15, "elegant", "architecture", "memory", "procedural"),
            "hephaestus": ("hephaestus", +10, "tool", "forge", "build", "generate"),
            "morpheus":   ("morpheus",   +15, "dream", "simulate", "scenario", "imagine"),
            "hypnos":     ("hypnos",     +10, "sleep", "cycle", "schedule", "dream"),
            "ares":       ("ares",       +10, "security", "red-team", "adversarial", "attack"),
            "apollo":     ("apollo",     +10, "oracle", "predict", "signal", "truth", "eval"),
            "hermes":     ("hermes",     +10, "route", "message", "mcp", "protocol", "api"),
            "hera":       ("hera",         0, "consent", "ethic", "scope", "revoke", "policy"),
            "hades":      ("hades",         0, "archive", "audit", "vault", "tombstone"),
        }

        for key, (god, base_delta, *keywords) in keyword_god_map.items():
            if key in lower or any(kw in lower for kw in keywords):
                delta = -abs(base_delta) if any(
                    neg in lower for neg in ("less", "reduce", "slow", "pause", "stop", "week off")
                ) else base_delta

                if delta != 0:
                    alloc_result = self.resource_alloc.reallocate(god, delta)
                    if alloc_result["zeus_review"]:
                        self._fate_state["priority"] = "zeus_review"
                else:
                    alloc_result = {"god": god, "delta": 0}

                routing.append({
                    "god":         god,
                    "delta":       delta,
                    "realloc":     alloc_result,
                })

        self._fate_state["prayers"].append({"text": prayer_text, "at": _iso_now()})
        if len(self._fate_state["prayers"]) > 50:
            self._fate_state["prayers"] = self._fate_state["prayers"][-50:]

        return {
            "prayer":          prayer_text,
            "routing":         routing,
            "fate_state":      self._fate_state,
            "hub_queue_depth": self.hub_queue.queue_depth(),
        }

    # ── Zeus escalation ──────────────────────────────────────────────────────

    def escalate(self, decree: Decree, cross_domain: bool, commentary: str,
                 approve: bool = True) -> ZeusEscalation:
        """
        Attach a Zeus escalation record to a Decree.
        Called for cross-domain decrees or major resource reallocations.
        """
        escalation = ZeusEscalation(
            triggered   = True,
            decision    = "APPROVED" if approve else "REJECTED",
            commentary  = commentary,
        )
        decree.zeus_escalation = escalation
        return escalation

    def arbitrate(self, decree: Decree,
                  dissenting_god: GodName,
                  approving_god: GodName) -> ZeusEscalation:
        """
        Arbitrate a cross-god conflict.  Zeus is the ConflictArbiter.
        Tiebreaker: whichever god's domain better aligns with current fate_state.
        Returns a ZeusEscalation record.
        """
        priority = self._fate_state.get("priority", "balanced")
        approve = True
        if priority == "zeus_review":
            commentary = (
                f"Zeus arbitration: conflict between {approving_god} and {dissenting_god}. "
                f"Current fate state: {priority}. Ruling: proceed with caution, "
                f"scope restricted to current cycle only."
            )
        else:
            commentary = (
                f"Zeus arbitration: {approving_god} position upheld. "
                f"{dissenting_god} dissent logged as minority opinion."
            )

        return self.escalate(decree, cross_domain=True,
                             commentary=commentary, approve=approve)

    # ── StandardGodContract implementation ───────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Zeus's deliberation: evaluate cross-domain fit against fate state.
        Stance: "Is this right given current system state?"
        """
        decree = proposal.decree
        cross_domain = (
            decree.content.proposal_type == ProposalType.POLICY_CHANGE
            or proposal.originating_agent in ("ConflictArbiter", "PriorityEngine")
        )

        if cross_domain:
            escalation = self.escalate(
                decree,
                cross_domain = True,
                commentary   = (
                    f"Zeus cross-domain review: proposal from {decree.proposal_origin.god_domain}. "
                    f"Priority: {self._fate_state.get('priority', 'balanced')}. Approved."
                ),
                approve = True,
            )
            return GodDecision(
                decree     = decree,
                decision   = "APPROVED",
                commentary = escalation.commentary,
                god        = self.god_id,
            )

        return self._approve(proposal,
            f"Zeus routing confirmed. Fate alignment: {self._fate_state.get('priority', 'balanced')}.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",     self._node_intake)
        builder.add_node("route",      self._node_route)
        builder.add_node("priority",   self._node_priority)
        builder.add_node("arbitrate",  self._node_arbitrate)
        builder.add_node("escalate",   self._node_escalate)
        builder.add_node("output",     self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",    "route")
        builder.add_edge("route",     "priority")
        builder.add_edge("priority",  "arbitrate")
        builder.add_edge("arbitrate", "escalate")
        builder.add_edge("escalate",  "output")
        builder.add_edge("output",    END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_route(self, state: GodState) -> GodState:
        """Inspect hub queue; drain any messages relevant to this proposal."""
        if state.proposal is None:
            return state
        msgs = self.hub_queue.peek_all()
        state.metadata["hub_queue_depth"] = len(msgs)
        state.lateral_messages = [
            {"from": m.from_god, "to": m.to_god, "subject": m.subject}
            for m in msgs
        ]
        return state

    async def _node_priority(self, state: GodState) -> GodState:
        """Score proposal by urgency × impact."""
        if state.proposal is None:
            return state
        urgency = state.proposal.confidence
        impact  = 0.8 if state.proposal.decree.is_durable_memory_operation() else 0.4
        state.metadata["priority_score"] = round(urgency * impact, 3)
        return state

    async def _node_arbitrate(self, state: GodState) -> GodState:
        """Resolve cross-domain conflicts if any dissenting gods are present."""
        if state.proposal is None or state.decision is not None:
            return state
        decree = state.proposal.decree
        if decree.dissenting_god:
            self.arbitrate(decree,
                           dissenting_god = decree.dissenting_god,
                           approving_god  = decree.proposal_origin.god_domain)
        return state

    async def _node_escalate(self, state: GodState) -> GodState:
        """Attach Zeus escalation if this is a cross-domain or high-impact decree."""
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state
