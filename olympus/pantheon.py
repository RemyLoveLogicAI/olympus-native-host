"""
Pantheon — Full Olympus Orchestrator
======================================
Wires all 9 god supervisor graphs into a single governance layer.

The Pantheon orchestrates the full Decree lifecycle:
    PROPOSED → DOMAIN_REVIEW → HERA_GATE → [ZEUS_ESCALATION]
             → SIGNED → AUDITED → NOTIFIED
             → DEFERRED/VETOED/REJECTED → TOMBSTONED

Key invariants enforced here:
    1. Hera gate is MANDATORY on every Decree that affects durable memory.
       No bypass path exists. Hera.gate() is called unconditionally.
    2. All lateral god communication routes through Zeus's hub queue.
    3. Hades records every Decree — signed, deferred, vetoed, tombstoned.
    4. Divine Emphasis weights propagate to each god on update.

Usage:
    pantheon = Pantheon()

    # Propose a decree
    decree = await pantheon.propose_decree(
        mortal_agent_id = "PatternDistiller-1",
        god_domain      = "athena",
        proposal_type   = ProposalType.MEMORY_MUTATION,
        content         = DecreeContent(title="Elegant Minimalism", body="..."),
        confidence      = 0.92,
    )

    # Route a prayer
    result = pantheon.route_prayer("Athena, prioritize elegant abstraction.")

    # Tune divine emphasis
    pantheon.update_emphasis("morpheus", weight=80, temperature=1.4)

    # Revoke a decree
    receipts = pantheon.revoke_decree(decree.decree_id)

    # Check audit chain integrity
    valid = pantheon.audit_chain_valid()
"""

from __future__ import annotations

import asyncio
import uuid
from dataclasses import dataclass, field
from typing import Any, Optional

from olympus.decree import (
    Decree,
    DecreeContent,
    DecreeState,
    ProposalType,
    ConsentScope,
    HeraStamp,
    RevocationColor,
    RevocationEvent,
    ProposalOrigin,
    _iso_now,
)
from olympus.gods.base import (
    MortalProposal,
    GodDecision,
    DivineEmphasis,
    GOD_DEFAULT_EMPHASIS,
)
from olympus.gods.zeus         import ZeusGraph
from olympus.gods.hera         import HeraGraph
from olympus.gods.hades        import HadesGraph
from olympus.gods.athena       import AthenaGraph
from olympus.gods.hermes       import HermesGraph
from olympus.gods.apollo       import ApolloGraph
from olympus.gods.hypnos_morpheus import HypnosGraph, MorpheusGraph
from olympus.gods.hephaestus   import HephaestusGraph
from olympus.gods.ares         import AresGraph
from olympus.gods.poseidon     import PoseidonGraph


GodName = str


# ─────────────────────────────────────────────────────────────────────────────
# Decree result — returned from propose_decree()
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class DecreeResult:
    """Complete result from a Pantheon decree pipeline run."""
    decree:            Decree
    domain_decision:   Optional[GodDecision]  = None
    hera_result:       Optional[GodDecision]  = None
    zeus_result:       Optional[GodDecision]  = None
    hades_trail_id:    Optional[str]          = None
    total_duration_ms: float = 0.0
    pipeline_log:      list[str] = field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Pantheon — root orchestrator
# ─────────────────────────────────────────────────────────────────────────────

class Pantheon:
    """
    The full HeartMesh Olympus Pantheon.

    Instantiates all 9 god supervisor graphs and orchestrates the complete
    Decree lifecycle with mandatory Hera gating and Hades audit trail.

    God instances:
        zeus, athena, hermes, apollo, hera, hades, hypnos, morpheus,
        hephaestus, ares
    """

    def __init__(self) -> None:
        # ── Instantiate all 9 gods ──────────────────────────────────────────
        self.zeus       = ZeusGraph()
        self.hera       = HeraGraph()
        self.hades      = HadesGraph()
        self.athena     = AthenaGraph()
        self.hermes     = HermesGraph()
        self.apollo     = ApolloGraph()
        self.morpheus   = MorpheusGraph()
        # HypnosGraph is instantiated as an internal subsystem that Morpheus
        # delegates dream-scheduling to. It is NOT a member of the canonical
        # 9-god council — the public Olympus council is 9 gods per SPEC_SHEET
        # and pantheon.yaml. Hypnos is reachable through Morpheus only.
        self._hypnos    = HypnosGraph()
        self.hephaestus = HephaestusGraph()
        self.ares       = AresGraph()
        self.poseidon   = PoseidonGraph()

        # ── God registry for dynamic dispatch ──────────────────────────────
        # Canonical 9-god council per SPEC_SHEET.md §PANTHEON and pantheon.yaml
        self._gods: dict[GodName, Any] = {
            "zeus":       self.zeus,
            "hera":       self.hera,
            "hades":      self.hades,
            "athena":     self.athena,
            "hermes":     self.hermes,
            "apollo":     self.apollo,
            "morpheus":   self.morpheus,
            "hephaestus": self.hephaestus,
            "ares":       self.ares,
            "poseidon":   self.poseidon,
        }

        # ── Decree store (in-process; Phase 2: connect to DB) ──────────────
        self._decrees: dict[str, Decree] = {}

        # ── God-specific cross-domain co-sign requirements ──────────────────
        # (Which gods need to co-sign for certain domain+proposal combinations)
        self._cosign_matrix: dict[str, list[GodName]] = {
            "rubric_change":    ["athena"],           # Apollo rubric changes → Athena co-signs
            "mcp_activation":   ["hermes"],           # Hephaestus MCP servers → Hermes co-signs
            "graph_topology":   ["athena"],           # Hephaestus LangGraph graphs → Athena co-signs
            "security_patch":   ["athena"],           # Ares patches → Athena co-signs
            "tool_with_network": ["hermes", "ares"],  # Any networked tool → Hermes + Ares co-sign
            "MEMORY_MUTATION":   ["poseidon"],
        }

    # ─────────────────────────────────────────────────────────────────────────
    # Core lifecycle: propose_decree()
    # ─────────────────────────────────────────────────────────────────────────

    async def propose_decree(
        self,
        mortal_agent_id: str,
        god_domain:      GodName,
        proposal_type:   ProposalType,
        content:         DecreeContent,
        confidence:      float = 0.75,
        supporting_traces: Optional[list[str]] = None,
        force_zeus_escalation: bool = False,
    ) -> DecreeResult:
        """
        Run a full Decree through the Olympus governance pipeline.

        Pipeline:
            1. PROPOSED     — create Decree
            2. DOMAIN_REVIEW — route to domain god's StateGraph
            3. HERA_GATE    — mandatory Hera consent gate (no bypass)
            4. [ZEUS_ESCALATION] — triggered if cross-domain or high-impact
            5. SIGNED       — domain god + Hera stamp applied
            6. AUDITED      — Hades writes to append-only audit trail
            7. NOTIFIED     — Pantheon Dashboard updated

        Hera Invariant: enforced unconditionally at step 3.
        """
        import time as _time
        t0 = _time.monotonic()
        log: list[str] = []

        # ── Step 1: PROPOSED ─────────────────────────────────────────────────
        decree = Decree(
            proposal_origin = ProposalOrigin(
                mortal_agent_id = mortal_agent_id,
                god_domain      = god_domain,
            ),
            content = content,
            state   = DecreeState.PROPOSED,
        )
        self._decrees[decree.decree_id] = decree
        log.append(f"[PROPOSED] {decree.decree_id} — {content.title}")

        result = DecreeResult(decree=decree, pipeline_log=log)

        # ── Step 2: DOMAIN_REVIEW ────────────────────────────────────────────
        decree.advance_to(DecreeState.DOMAIN_REVIEW)
        log.append(f"[DOMAIN_REVIEW] routing to {god_domain} god")

        domain_god = self._gods.get(god_domain)
        if domain_god is None:
            decree.dissent_log = f"Unknown god domain: {god_domain}"
            decree.advance_to(DecreeState.DEFERRED)
            await self._tombstone(decree, log)
            return result

        proposal = MortalProposal(
            proposal_id       = str(uuid.uuid4()),
            originating_agent = mortal_agent_id,
            target_god        = god_domain,
            decree            = decree,
            confidence        = confidence,
            supporting_traces = supporting_traces or [],
        )

        domain_decision = await domain_god.run(proposal)
        result.domain_decision = domain_decision
        log.append(f"[DOMAIN_REVIEW] {god_domain}: {domain_decision.decision}")

        if domain_decision.decision in ("DEFERRED", "VETOED"):
            decree.state = DecreeState.DEFERRED
            await self._tombstone(decree, log)
            result.total_duration_ms = (_time.monotonic() - t0) * 1000
            return result

        # ── Step 3: HERA_GATE — MANDATORY, NO BYPASS ─────────────────────────
        decree.advance_to(DecreeState.HERA_GATE)
        log.append(f"[HERA_GATE] ∀ d: affects_memory(d) → requires(hera_stamp(d))")

        hera_gate_result = self.hera.gate(decree)
        decree.hera_stamp = hera_gate_result

        hera_proposal = MortalProposal(
            proposal_id       = str(uuid.uuid4()),
            originating_agent = mortal_agent_id,
            target_god        = "hera",
            decree            = decree,
            confidence        = confidence,
        )
        hera_decision = await self.hera.run(hera_proposal)
        result.hera_result = hera_decision
        log.append(f"[HERA_GATE] stamp: {hera_gate_result.decision.value}")

        if hera_gate_result.decision == HeraStamp.VETOED:
            decree.state = DecreeState.VETOED
            decree.dissenting_god = "hera"
            await self._tombstone(decree, log)
            result.total_duration_ms = (_time.monotonic() - t0) * 1000
            return result

        # ── Step 4: ZEUS_ESCALATION (optional) ───────────────────────────────
        needs_zeus = (
            force_zeus_escalation
            or decree.content.proposal_type == ProposalType.POLICY_CHANGE
            or (decree.dissenting_god is not None)
            or hera_gate_result.decision == HeraStamp.CONDITIONAL
        )

        if needs_zeus:
            decree.advance_to(DecreeState.ZEUS_ESCALATION)
            log.append(f"[ZEUS_ESCALATION] cross-domain or conditional — routing to Zeus")

            zeus_proposal = MortalProposal(
                proposal_id       = str(uuid.uuid4()),
                originating_agent = mortal_agent_id,
                target_god        = "zeus",
                decree            = decree,
                confidence        = confidence,
            )
            zeus_decision = await self.zeus.run(zeus_proposal)
            result.zeus_result = zeus_decision
            log.append(f"[ZEUS_ESCALATION] Zeus: {zeus_decision.decision}")

            if zeus_decision.decision in ("REJECTED", "DEFERRED"):
                decree.state = DecreeState.REJECTED
                await self._tombstone(decree, log)
                result.total_duration_ms = (_time.monotonic() - t0) * 1000
                return result

        # ── Step 5: SIGNED ────────────────────────────────────────────────────
        decree.advance_to(DecreeState.SIGNED)
        log.append(f"[SIGNED] {decree.decree_id} at {decree.signed_at}")

        # ── Step 6: AUDITED — Hades writes to append-only audit trail ─────────
        decree.advance_to(DecreeState.AUDITED)
        trail_id = self.hades.record_signed(decree)
        self.hades.record_audited(decree)
        result.hades_trail_id = trail_id
        log.append(f"[AUDITED] Hades trail ID: {trail_id} — chain valid: {self.hades.chain_valid()}")

        # ── Step 7: NOTIFIED ──────────────────────────────────────────────────
        decree.advance_to(DecreeState.NOTIFIED)
        log.append(f"[NOTIFIED] Pantheon Dashboard updated")

        result.total_duration_ms = (_time.monotonic() - t0) * 1000
        log.append(f"[COMPLETE] {decree.decree_id} — {result.total_duration_ms:.1f}ms")
        return result

    # ─────────────────────────────────────────────────────────────────────────
    # Revocation — three-color receipt, <5s completion
    # ─────────────────────────────────────────────────────────────────────────

    def revoke_decree(self, decree_id: str) -> list[RevocationEvent]:
        """
        Revoke a SIGNED or AUDITED Decree.  Issues all three revocation
        receipts (PURGE + REDACT + LOCK) and tombstones the Decree.
        Revocation completes in-process in <5 seconds.
        """
        decree = self._decrees.get(decree_id)
        if decree is None:
            raise ValueError(f"Decree {decree_id} not found in Pantheon store.")
        if decree.state not in (DecreeState.SIGNED, DecreeState.AUDITED, DecreeState.NOTIFIED):
            raise ValueError(
                f"Only SIGNED/AUDITED/NOTIFIED Decrees can be revoked. "
                f"Current state: {decree.state.value}"
            )
        if decree.revocations:
            raise ValueError(f"Decree {decree_id} has already been revoked.")

        receipts = self.hera.revocation_proc.full_revoke(decree)
        decree.revocations = receipts
        decree.state = DecreeState.TOMBSTONED
        self.hades.tombstone(decree)

        return receipts

    # ─────────────────────────────────────────────────────────────────────────
    # Prayer routing — Zeus parses and routes to relevant gods
    # ─────────────────────────────────────────────────────────────────────────

    def route_prayer(self, prayer_text: str) -> dict[str, Any]:
        """
        Route a natural language Prayer through Zeus.
        Zeus adjusts divine emphasis weights and queues responses.
        All lateral communication routes through Zeus's hub queue.
        """
        routing_result = self.zeus.route_prayer(prayer_text)

        # Propagate emphasis changes to individual god instances
        for route in routing_result.get("routing", []):
            god_id   = route.get("god")
            new_weight = route.get("realloc", {}).get("new_weight")
            if god_id and new_weight is not None and god_id in self._gods:
                self._gods[god_id].update_emphasis(weight=new_weight)

        return routing_result

    # ─────────────────────────────────────────────────────────────────────────
    # Divine Emphasis management
    # ─────────────────────────────────────────────────────────────────────────

    def update_emphasis(self, god_id: GodName,
                        weight: Optional[float] = None,
                        temperature: Optional[float] = None) -> DivineEmphasis:
        """
        Adjust divine emphasis for a specific god.
        Changes >20% of total weight pool trigger Zeus review (logged).
        """
        god = self._gods.get(god_id)
        if god is None:
            raise ValueError(f"Unknown god: {god_id}")
        old_weight = god.emphasis.weight
        god.update_emphasis(weight=weight, temperature=temperature)

        # Notify Zeus of the reallocation
        if weight is not None:
            delta = weight - old_weight
            self.zeus.resource_alloc.reallocate(god_id, delta)

        return god.emphasis

    def reset_emphasis(self, god_id: Optional[GodName] = None) -> None:
        """Reset emphasis for one god (or all gods if god_id is None)."""
        targets = [god_id] if god_id else list(self._gods.keys())
        for gid in targets:
            self._gods[gid].reset_emphasis()

    def get_emphasis(self) -> dict[GodName, dict[str, float]]:
        """Return current divine emphasis for all gods."""
        return {
            gid: {
                "weight":             god.emphasis.weight,
                "temperature":        god.emphasis.temperature,
                "proposal_threshold": god.emphasis.proposal_threshold,
                "cycle_priority":     god.emphasis.cycle_priority,
            }
            for gid, god in self._gods.items()
        }

    # ─────────────────────────────────────────────────────────────────────────
    # Cross-god lateral messaging (all routes through Zeus hub)
    # ─────────────────────────────────────────────────────────────────────────

    def send_lateral(self, from_god: GodName, to_god: GodName,
                     subject: str, body: str, priority: float = 0.5) -> str:
        """
        Send a lateral message from one god to another via Zeus's hub queue.
        All lateral communication routes through Zeus (hub model).
        Returns the message_id.
        """
        msg = self.zeus.send_lateral(from_god, to_god, subject, body, priority)
        return msg.message_id

    def deliver_messages(self, to_god: GodName) -> list[dict[str, Any]]:
        """Drain Zeus's hub queue for a specific god."""
        msgs = self.zeus.deliver_lateral(to_god)
        return [
            {"message_id": m.message_id, "from": m.from_god,
             "subject": m.subject, "body": m.body, "queued_at": m.queued_at}
            for m in msgs
        ]

    # ─────────────────────────────────────────────────────────────────────────
    # Audit trail
    # ─────────────────────────────────────────────────────────────────────────

    def audit_chain_valid(self) -> bool:
        """Return True if Hades' audit chain is cryptographically intact."""
        return self.hades.chain_valid()

    def audit_chain_summary(self) -> dict[str, Any]:
        """Return summary of the Hades audit chain."""
        return self.hades.chain_summary()

    def decree_audit_trail(self, decree_id: str) -> list[dict[str, Any]]:
        """Return all audit entries for a specific Decree."""
        entries = self.hades.audit_chain.entries_for_decree(decree_id)
        return [
            {
                "trail_id":    e.trail_id,
                "event_type":  e.event_type,
                "tier":        e.memory_tier.value,
                "chain_hash":  e.chain_hash,
                "recorded_at": e.recorded_at,
            }
            for e in entries
        ]

    # ─────────────────────────────────────────────────────────────────────────
    # Dream cycle management
    # ─────────────────────────────────────────────────────────────────────────

    def start_dream_cycle(self, available_traces: Optional[list[dict[str, Any]]] = None) -> dict[str, Any]:
        """Start a Hypnos/Morpheus dream cycle."""
        cycle = self.hypnos.start_cycle()
        traces = self.hypnos.select_traces(available_traces or [])
        return {
            "cycle_id":      cycle.cycle_id,
            "phase":         cycle.phase.value,
            "traces_selected": len(traces),
            "started_at":    cycle.started_at,
        }

    # ─────────────────────────────────────────────────────────────────────────
    # Pantheon state
    # ─────────────────────────────────────────────────────────────────────────

    def state(self) -> dict[str, Any]:
        """Return current Pantheon state snapshot."""
        decrees_by_state: dict[str, int] = {}
        for d in self._decrees.values():
            key = d.state.value
            decrees_by_state[key] = decrees_by_state.get(key, 0) + 1

        return {
            "gods":           list(self._gods.keys()),
            "total_decrees":  len(self._decrees),
            "decrees_by_state": decrees_by_state,
            "audit_chain":    self.audit_chain_summary(),
            "hub_queue_depth": self.zeus.hub_queue.queue_depth(),
            "emphasis":       self.get_emphasis(),
            "forge_log":      self.hephaestus.forge_log.cycle_review(),
            "threat_model": {
                "open": len(self.ares.threat_model.open_findings()),
                "critical": self.ares.threat_model.critical_count(),
            },
            "consent_grants": len(self.hera.consent_kernel.active_grants()),
            "snapshot_at":    _iso_now(),
        }

    # ─────────────────────────────────────────────────────────────────────────
    # Private helpers
    # ─────────────────────────────────────────────────────────────────────────

    async def _tombstone(self, decree: Decree, log: list[str]) -> None:
        """Write a tombstone to Hades for a terminated Decree."""
        if decree.state not in (DecreeState.TOMBSTONED,):
            decree.state = DecreeState.TOMBSTONED
        trail_id = self.hades.tombstone(decree)
        log.append(f"[TOMBSTONED] {decree.decree_id} → Hades trail: {trail_id}")


# ─────────────────────────────────────────────────────────────────────────────
# Standalone runner for testing
# ─────────────────────────────────────────────────────────────────────────────

async def _demo_run() -> None:
    """
    Demonstration run of the full Pantheon pipeline.
    Runs without LangGraph — uses standalone runners.
    """
    print("=" * 60)
    print("HeartMesh Olympus — Pantheon Demonstration Run")
    print("=" * 60)

    pantheon = Pantheon()
    print(f"\n✓ Pantheon instantiated: {len(pantheon._gods)} gods online\n")

    # ── Proposal 1: Athena memory mutation ───────────────────────────────────
    print("--- Decree 1: Athena Procedural Memory Mutation ---")
    r1 = await pantheon.propose_decree(
        mortal_agent_id = "PatternDistiller-1",
        god_domain      = "athena",
        proposal_type   = ProposalType.MEMORY_MUTATION,
        content         = DecreeContent(
            title         = "Elegant Minimalism Principle v2",
            body          = "Consolidate and simplify existing principles. Reduce to unified parameterized principle.",
            proposal_type = ProposalType.MEMORY_MUTATION,
            affects_memory = True,
        ),
        confidence = 0.88,
    )
    for line in r1.pipeline_log:
        print(f"  {line}")
    print(f"  Final state: {r1.decree.state.value}")
    print(f"  Hades trail: {r1.hades_trail_id}\n")

    # ── Proposal 2: Hephaestus tool genesis ───────────────────────────────────
    print("--- Decree 2: Hephaestus Tool Genesis ---")
    r2 = await pantheon.propose_decree(
        mortal_agent_id = "ToolGenesisAgent-1",
        god_domain      = "hephaestus",
        proposal_type   = ProposalType.TOOL_GENESIS,
        content         = DecreeContent(
            title         = "Pattern Distillation CLI v1",
            body          = "New CLI tool that automates pattern clustering. Schema defined. Interface validated.",
            proposal_type = ProposalType.TOOL_GENESIS,
            affects_memory = False,
            metadata      = {"auth_method": "bearer", "endpoint": "https://tools.olympus.internal/distill",
                              "schema": {"input": "traces", "output": "playbook"}},
        ),
        confidence = 0.78,
    )
    for line in r2.pipeline_log:
        print(f"  {line}")
    print(f"  Final state: {r2.decree.state.value}\n")

    # ── Prayer routing ────────────────────────────────────────────────────────
    print("--- Prayer Routing ---")
    prayer_result = pantheon.route_prayer(
        "Athena, I want more elegant abstractions and less brute-force tooling this week."
    )
    print(f"  Routing decisions: {len(prayer_result['routing'])}")
    for route in prayer_result["routing"]:
        print(f"    {route['god']}: Δweight={route['delta']:+.0f}")

    # ── Revocation demo ───────────────────────────────────────────────────────
    if r1.decree.state == DecreeState.NOTIFIED:
        print(f"\n--- Revocation Demo (Decree {r1.decree.decree_id[:8]}...) ---")
        receipts = pantheon.revoke_decree(r1.decree.decree_id)
        for receipt in receipts:
            color_emoji = {"RED": "🔴", "YELLOW": "🟡", "GREEN": "🟢"}[receipt.color.value]
            print(f"  {color_emoji} {receipt.color.value}: {receipt.proof[:16]}...")

    # ── Audit chain ────────────────────────────────────────────────────────────
    print(f"\n--- Audit Chain ---")
    summary = pantheon.audit_chain_summary()
    print(f"  Chain length: {summary['length']}")
    print(f"  Chain valid:  {summary['chain_valid']}")
    print(f"  Head hash:    {summary['head_hash'][:16]}...")

    # ── Pantheon state ─────────────────────────────────────────────────────────
    print(f"\n--- Pantheon State ---")
    st = pantheon.state()
    print(f"  Total decrees:      {st['total_decrees']}")
    print(f"  Decrees by state:   {st['decrees_by_state']}")
    print(f"  Hub queue depth:    {st['hub_queue_depth']}")
    print(f"  Consent grants:     {st['consent_grants']}")
    print(f"  Forge operational:  {st['forge_log']['operational']}")
    print(f"  Threat model open:  {st['threat_model']['open']} ({st['threat_model']['critical']} critical)")
    print(f"\n✓ Pantheon demonstration complete.\n")


if __name__ == "__main__":
    import asyncio
    asyncio.run(_demo_run())
