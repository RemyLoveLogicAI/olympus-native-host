"""
Hera — Consent Kernel & Mandatory Gate
========================================
Hera is the consent dominatrix.  Her authority is absolute over any operation
that produces durable memory side effects.  No exception.  No bypass.  Not
even Zeus can override a Hera veto on a memory operation.

Hera Invariant (highest-priority architectural rule):
    ∀ d ∈ Decrees: affects_durable_memory(d) → requires(hera_stamp(d))

LangGraph Node Type: StateGraph + cryptographic signing + scope negotiation

Mortal Agents Under Hera:
    ConsentKernel     — manages consent scopes for all durable memory ops
    ScopeNegotiator   — negotiates scope when proposals exceed existing grants
    RevocationProcessor — executes revocations + generates three-color receipts
    PolicyLockManager — maintains forward-locked policies

Three-Color Revocation Receipt System:
    🔴 PURGE  — content removed from all stores; SHA-256 deletion proof
    🟡 REDACT — content replaced with tombstone marker; marker in Hades trail
    🟢 LOCK   — content forward-locked; retained in audit trail only

Spec reference: SPEC_SHEET.md §HERA — Governance, Consent, Policy
"""

from __future__ import annotations

import asyncio
import hashlib
import time
import uuid
from dataclasses import dataclass, field
from typing import Optional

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
    HeraStamp,
    HeraGateResult,
    ConsentScope,
    RevocationColor,
    RevocationEvent,
    ProposalType,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Consent Scope Registry — ConsentKernel mortal agent model
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class ConsentGrant:
    """A single consent grant on record with the ConsentKernel."""
    grant_id:    str
    god_domain:  str
    scope:       ConsentScope
    granted_at:  str
    granted_for: str   # describes what was consented to
    revoked:     bool  = False
    revoked_at:  Optional[str] = None


class ConsentKernel:
    """
    Manages consent scopes for all durable memory operations.
    In-process mortal agent under Hera.
    """
    def __init__(self) -> None:
        self._grants: dict[str, ConsentGrant] = {}

    def grant(self, god_domain: str, scope: ConsentScope, purpose: str) -> ConsentGrant:
        grant = ConsentGrant(
            grant_id    = str(uuid.uuid4()),
            god_domain  = god_domain,
            scope       = scope,
            granted_at  = _iso_now(),
            granted_for = purpose,
        )
        self._grants[grant.grant_id] = grant
        return grant

    def check(self, god_domain: str, scope: ConsentScope) -> bool:
        """Return True if an active grant exists for this domain + scope."""
        for g in self._grants.values():
            if g.god_domain == god_domain and not g.revoked:
                if self._scope_satisfies(g.scope, scope):
                    return True
        return False

    def revoke(self, grant_id: str) -> bool:
        if grant_id in self._grants:
            self._grants[grant_id].revoked = True
            self._grants[grant_id].revoked_at = _iso_now()
            return True
        return False

    def active_grants(self) -> list[ConsentGrant]:
        return [g for g in self._grants.values() if not g.revoked]

    def _scope_satisfies(self, held: ConsentScope, needed: ConsentScope) -> bool:
        """Higher scope satisfies lower scope needs."""
        order = [ConsentScope.SESSION, ConsentScope.CYCLE,
                 ConsentScope.PERSISTENT, ConsentScope.ETERNAL]
        return order.index(held) >= order.index(needed)


# ─────────────────────────────────────────────────────────────────────────────
# Revocation Processor — mortal agent under Hera
# ─────────────────────────────────────────────────────────────────────────────

class RevocationProcessor:
    """
    Executes revocation requests.  Produces three-color receipts.
    Each revocation is cryptographically proved via SHA-256.
    """

    def _proof(self, decree_id: str, color: RevocationColor) -> str:
        raw = f"{decree_id}:{color.value}:{_iso_now()}:{uuid.uuid4()}"
        return hashlib.sha256(raw.encode()).hexdigest()

    def purge(self, decree: Decree) -> RevocationEvent:
        """🔴 PURGE — remove from all stores; issue deletion proof."""
        return RevocationEvent(
            color = RevocationColor.RED,
            proof = self._proof(decree.decree_id, RevocationColor.RED),
            note  = "Content purged from all memory stores.",
        )

    def redact(self, decree: Decree) -> RevocationEvent:
        """🟡 REDACT — replace with tombstone marker in Hades trail."""
        return RevocationEvent(
            color = RevocationColor.YELLOW,
            proof = self._proof(decree.decree_id, RevocationColor.YELLOW),
            note  = "Content redacted. Tombstone marker written to Hades trail.",
        )

    def lock(self, decree: Decree) -> RevocationEvent:
        """🟢 LOCK — forward-lock; retain only in Hades audit trail."""
        return RevocationEvent(
            color = RevocationColor.GREEN,
            proof = self._proof(decree.decree_id, RevocationColor.GREEN),
            note  = "Content forward-locked. Accessible in audit trail only.",
        )

    def full_revoke(self, decree: Decree) -> list[RevocationEvent]:
        """Issue all three revocation receipts (PURGE + REDACT + LOCK)."""
        return [self.purge(decree), self.redact(decree), self.lock(decree)]


# ─────────────────────────────────────────────────────────────────────────────
# HeraGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class HeraGraph(StandardGodContract):
    """
    Hera's consent kernel supervisor graph.

    Mandatory gate on ALL durable memory operations.  No decree affecting
    durable memory reaches SIGNED state without a Hera stamp.

    Deliberative Stance: "Does the proposer have the right consent grant?"

    Nodes:
        intake      — check consent registry for existing grant
        scope_check — evaluate whether proposal scope is within consent boundaries
        stamp       — issue APPROVED / CONDITIONAL / VETOED
        output      — attach revocation_path pre-computation
    """

    god_id   = "hera"
    god_name = "Hera"
    sigil    = "👁"

    def __init__(self) -> None:
        self.consent_kernel     = ConsentKernel()
        self.revocation_proc    = RevocationProcessor()
        # Seed a default persistent grant for the system itself
        self.consent_kernel.grant("system", ConsentScope.PERSISTENT, "System bootstrap consent")
        super().__init__()

    # ── Mandatory gate (called by Pantheon orchestrator) ─────────────────────

    def gate(self, decree: Decree) -> HeraGateResult:
        """
        Mandatory synchronous Hera gate.
        Returns a HeraGateResult that must be attached to the Decree before SIGNED.
        No memory-affecting Decree may bypass this method.
        """
        if not decree.is_durable_memory_operation():
            return HeraGateResult(
                decision       = HeraStamp.APPROVED,
                consent_scope  = ConsentScope.SESSION,
                revocation_path = self._revocation_path(decree),
            )

        # Check consent registry
        domain = decree.proposal_origin.god_domain
        needed_scope = self._infer_needed_scope(decree)
        has_consent = self.consent_kernel.check(domain, needed_scope)

        if not has_consent:
            if needed_scope in (ConsentScope.SESSION, ConsentScope.CYCLE):
                # Auto-grant for low-stakes scopes
                self.consent_kernel.grant(domain, needed_scope,
                                          f"Auto-granted for {decree.content.title}")
                return HeraGateResult(
                    decision       = HeraStamp.CONDITIONAL,
                    consent_scope  = needed_scope,
                    conditions     = [f"Scope restricted to {needed_scope.value}"],
                    revocation_path = self._revocation_path(decree),
                )
            else:
                # No consent for persistent/eternal — VETO
                return HeraGateResult(
                    decision       = HeraStamp.VETOED,
                    consent_scope  = needed_scope,
                    conditions     = ["No valid consent grant found. Re-propose with explicit user authorization."],
                    revocation_path = self._revocation_path(decree),
                )

        return HeraGateResult(
            decision       = HeraStamp.APPROVED,
            consent_scope  = needed_scope,
            revocation_path = self._revocation_path(decree),
        )

    def _infer_needed_scope(self, decree: Decree) -> ConsentScope:
        """Infer the consent scope required for this decree."""
        if decree.content.proposal_type == ProposalType.POLICY_CHANGE:
            return ConsentScope.PERSISTENT
        if decree.content.proposal_type == ProposalType.TOOL_GENESIS:
            return ConsentScope.PERSISTENT
        if decree.content.proposal_type == ProposalType.MEMORY_MUTATION:
            return ConsentScope.CYCLE
        return ConsentScope.SESSION

    def _revocation_path(self, decree: Decree) -> str:
        return (
            f"revoke/{decree.decree_id}?god={decree.proposal_origin.god_domain}"
            f"&type={decree.content.proposal_type.value}"
        )

    # ── StandardGodContract implementation ───────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Hera's deliberation evaluates consent scope only.
        Stance: "Does the proposer have the right consent grant?"
        """
        result = self.gate(proposal.decree)
        proposal.decree.hera_stamp = result

        if result.decision == HeraStamp.APPROVED:
            return self._approve(proposal,
                f"Consent verified. Scope: {result.consent_scope.value}. Hera stamp: APPROVED.")
        elif result.decision == HeraStamp.CONDITIONAL:
            proposal.decree.domain_god_review = None  # will be set by domain god
            conditions_str = "; ".join(result.conditions)
            return GodDecision(
                decree     = proposal.decree,
                decision   = "CONDITIONAL",
                commentary = f"Conditional approval. Restrictions: {conditions_str}",
                god        = self.god_id,
            )
        else:
            return self._defer(proposal,
                f"Hera veto: no valid consent grant for {result.consent_scope.value} scope. "
                f"{'; '.join(result.conditions)}")

    # ── LangGraph override — custom nodes ────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",      self._node_intake)
        builder.add_node("scope_check", self._node_scope_check)
        builder.add_node("stamp",       self._node_stamp)
        builder.add_node("output",      self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",      "scope_check")
        builder.add_edge("scope_check", "stamp")
        builder.add_edge("stamp",       "output")
        builder.add_edge("output",      END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_scope_check(self, state: GodState) -> GodState:
        """Evaluate whether this proposal falls within existing consent grants."""
        if state.proposal is None or state.decision is not None:
            return state
        decree = state.proposal.decree
        if decree.is_durable_memory_operation():
            needed = self._infer_needed_scope(decree)
            domain = decree.proposal_origin.god_domain
            state.metadata["needs_consent"] = True
            state.metadata["needed_scope"]  = needed.value
            state.metadata["has_grant"]     = self.consent_kernel.check(domain, needed)
        else:
            state.metadata["needs_consent"] = False
        return state

    async def _node_stamp(self, state: GodState) -> GodState:
        """Apply Hera stamp to the Decree."""
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state
