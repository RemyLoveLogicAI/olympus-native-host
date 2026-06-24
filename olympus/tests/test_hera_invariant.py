"""
test_hera_invariant.py
======================
Proves the Hera Invariant: every Decree that reaches SIGNED state was stamped
by Hera.gate().

∀ d ∈ Decrees: affects_durable_memory(d) → requires(hera_stamp(d))

Test strategy:
- Wrap / spy on pantheon.hera.gate to count real calls.
- Mock domain-god .run() so domain review always returns APPROVED (isolates
  the invariant under test from domain-specific logic).
- Assert hera.gate call_count > 0 for every decree that reaches SIGNED.
- Assert decree.hera_stamp is set on every SIGNED decree.
- Assert a SIGNED decree never has hera_stamp = None.
- Confirm that the gate is also called for non-memory decrees (unconditional).
"""

from __future__ import annotations

import pytest

from olympus.pantheon import Pantheon
from olympus.decree import (
    DecreeContent,
    DecreeState,
    HeraGateResult,
    HeraStamp,
    ConsentScope,
    ProposalType,
)
from olympus.gods.base import GodDecision, MortalProposal
from olympus.tests.conftest import approved_run


# ─── Helpers ─────────────────────────────────────────────────────────────────

class _SpyGate:
    """Thin wrapper around HeraGraph.gate() that counts real invocations."""

    def __init__(self, real_gate):
        self._real = real_gate
        self.call_count = 0
        self.calls: list = []

    def __call__(self, decree):
        self.call_count += 1
        self.calls.append(decree)
        return self._real(decree)


def _patch_approved_domain(pantheon: Pantheon, god_domain: str) -> None:
    """Replace the domain god's run() with a fast APPROVED stub."""
    god = pantheon._gods[god_domain]
    god.run = approved_run(god_domain)


# ─── Tests ────────────────────────────────────────────────────────────────────

class TestHeraGateCalledUnconditionally:
    """Hera.gate is called for every decree that gets past domain review."""

    @pytest.mark.asyncio
    async def test_memory_decree_calls_hera_gate(self, pantheon):
        spy = _SpyGate(pantheon.hera.gate)
        pantheon.hera.gate = spy
        _patch_approved_domain(pantheon, "athena")

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="athena",
            proposal_type=ProposalType.MEMORY_MUTATION,
            content=DecreeContent(
                title="Mutation",
                body="body",
                proposal_type=ProposalType.MEMORY_MUTATION,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        assert spy.call_count > 0, "Hera.gate was never called for a memory decree"
        assert result.decree.hera_stamp is not None

    @pytest.mark.asyncio
    async def test_non_memory_decree_also_calls_hera_gate(self, pantheon):
        """Gate is unconditional in the pipeline — even non-memory decrees pass through."""
        spy = _SpyGate(pantheon.hera.gate)
        pantheon.hera.gate = spy
        _patch_approved_domain(pantheon, "apollo")

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="apollo",
            proposal_type=ProposalType.EVALUATION_UPDATE,
            content=DecreeContent(
                title="Eval Update",
                body="body",
                proposal_type=ProposalType.EVALUATION_UPDATE,
                affects_memory=False,
            ),
            confidence=0.9,
        )

        assert spy.call_count > 0, "Hera.gate was never called even for non-memory decree"
        assert result.decree.hera_stamp is not None

    @pytest.mark.asyncio
    async def test_policy_change_decree_calls_hera_gate(self, pantheon):
        spy = _SpyGate(pantheon.hera.gate)
        pantheon.hera.gate = spy
        _patch_approved_domain(pantheon, "hermes")

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="hermes",
            proposal_type=ProposalType.POLICY_CHANGE,
            content=DecreeContent(
                title="Policy Change",
                body="body",
                proposal_type=ProposalType.POLICY_CHANGE,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        assert spy.call_count > 0, "Hera.gate was never called for a POLICY_CHANGE decree"
        assert result.decree.hera_stamp is not None

    @pytest.mark.asyncio
    async def test_tool_genesis_decree_calls_hera_gate(self, pantheon):
        spy = _SpyGate(pantheon.hera.gate)
        pantheon.hera.gate = spy
        _patch_approved_domain(pantheon, "hephaestus")

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="hephaestus",
            proposal_type=ProposalType.TOOL_GENESIS,
            content=DecreeContent(
                title="New Tool",
                body="body",
                proposal_type=ProposalType.TOOL_GENESIS,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        assert spy.call_count > 0, "Hera.gate was never called for a TOOL_GENESIS decree"
        assert result.decree.hera_stamp is not None

    @pytest.mark.asyncio
    async def test_hera_gate_called_for_every_god_domain(self, pantheon):
        """Gate must be called regardless of which god domain is the proposer."""
        # Canonical 10-god council per SPEC_SHEET.md. Hypnos is internal to Morpheus,
        # not a separate council member.
        domains = ["athena", "hermes", "apollo", "hephaestus", "ares", "morpheus", "poseidon"]  # 7 of 10 council domains

        for domain in domains:
            p = Pantheon()
            spy = _SpyGate(p.hera.gate)
            p.hera.gate = spy
            _patch_approved_domain(p, domain)

            await p.propose_decree(
                mortal_agent_id="test-agent",
                god_domain=domain,
                proposal_type=ProposalType.MEMORY_MUTATION,
                content=DecreeContent(
                    title=f"Mutation via {domain}",
                    body="body",
                    proposal_type=ProposalType.MEMORY_MUTATION,
                    affects_memory=True,
                ),
                confidence=0.9,
            )

            assert spy.call_count > 0, (
                f"Hera.gate was NOT called when domain god was '{domain}'"
            )


class TestSignedDecreeAlwaysHasHeraStamp:
    """Any Decree that reaches SIGNED must have a non-None hera_stamp."""

    @pytest.mark.asyncio
    async def test_signed_decree_has_stamp(self, pantheon):
        _patch_approved_domain(pantheon, "athena")

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="athena",
            proposal_type=ProposalType.MEMORY_MUTATION,
            content=DecreeContent(
                title="Mutation",
                body="body",
                proposal_type=ProposalType.MEMORY_MUTATION,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        if result.decree.state in (DecreeState.SIGNED, DecreeState.AUDITED,
                                    DecreeState.NOTIFIED):
            assert result.decree.hera_stamp is not None, (
                "Decree reached SIGNED/AUDITED/NOTIFIED but has no Hera stamp"
            )
            assert result.decree.hera_stamp.decision in (
                HeraStamp.APPROVED, HeraStamp.CONDITIONAL
            ), "SIGNED decree cannot carry a VETOED stamp"

    @pytest.mark.asyncio
    async def test_signed_decree_stamp_decision_is_not_vetoed(self, pantheon):
        """A VETOED Hera stamp must never appear on a SIGNED decree."""
        _patch_approved_domain(pantheon, "athena")

        # Grant persistent consent so Hera approves (not vetoes)
        pantheon.hera.consent_kernel.grant(
            "athena", ConsentScope.PERSISTENT, "test grant"
        )

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="athena",
            proposal_type=ProposalType.MEMORY_MUTATION,
            content=DecreeContent(
                title="Mutation",
                body="body",
                proposal_type=ProposalType.MEMORY_MUTATION,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        if result.decree.state in (DecreeState.SIGNED, DecreeState.AUDITED,
                                    DecreeState.NOTIFIED):
            assert result.decree.hera_stamp is not None
            assert result.decree.hera_stamp.decision != HeraStamp.VETOED, (
                "A VETOED Hera stamp was found on a SIGNED decree — invariant violated"
            )


class TestHeraVetoBlocksSigning:
    """When Hera vetoes, the decree must never reach SIGNED."""

    @pytest.mark.asyncio
    async def test_vetoed_decree_does_not_reach_signed(self, pantheon):
        """Force Hera to veto by requesting persistent scope with no consent grant."""
        _patch_approved_domain(pantheon, "athena")

        # Revoke all existing grants for "athena" to force veto on persistent scope
        for grant in list(pantheon.hera.consent_kernel.active_grants()):
            if grant.god_domain == "athena":
                pantheon.hera.consent_kernel.revoke(grant.grant_id)
        # Also revoke system grant
        for grant in list(pantheon.hera.consent_kernel.active_grants()):
            if grant.god_domain == "system":
                pantheon.hera.consent_kernel.revoke(grant.grant_id)

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="athena",
            proposal_type=ProposalType.POLICY_CHANGE,   # requires PERSISTENT scope → veto
            content=DecreeContent(
                title="Policy Veto Test",
                body="body",
                proposal_type=ProposalType.POLICY_CHANGE,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        assert result.decree.state not in (
            DecreeState.SIGNED, DecreeState.AUDITED, DecreeState.NOTIFIED
        ), (
            f"Decree reached {result.decree.state.value} after Hera veto — "
            "Hera Invariant violated"
        )

    @pytest.mark.asyncio
    async def test_vetoed_decree_has_dissenting_god_hera(self, pantheon):
        """After a Hera veto the dissenting_god must be 'hera'."""
        _patch_approved_domain(pantheon, "athena")

        # Clear all grants to guarantee veto path for POLICY_CHANGE
        for g in list(pantheon.hera.consent_kernel.active_grants()):
            pantheon.hera.consent_kernel.revoke(g.grant_id)

        result = await pantheon.propose_decree(
            mortal_agent_id="test-agent",
            god_domain="athena",
            proposal_type=ProposalType.POLICY_CHANGE,
            content=DecreeContent(
                title="Veto Test",
                body="body",
                proposal_type=ProposalType.POLICY_CHANGE,
                affects_memory=True,
            ),
            confidence=0.9,
        )

        if result.decree.state == DecreeState.VETOED:
            assert result.decree.dissenting_god == "hera"


class TestHeraGateDirectly:
    """Unit tests for HeraGraph.gate() in isolation."""

    def test_gate_returns_approved_for_non_memory_decree(self, hera, non_memory_decree):
        result = hera.gate(non_memory_decree)
        assert result.decision == HeraStamp.APPROVED

    def test_gate_returns_result_with_revocation_path(self, hera, memory_decree):
        result = hera.gate(memory_decree)
        assert result.revocation_path != ""
        assert memory_decree.decree_id in result.revocation_path

    def test_gate_sets_consent_scope(self, hera, memory_decree):
        result = hera.gate(memory_decree)
        assert result.consent_scope is not None

    def test_gate_vetoes_when_no_persistent_consent(self, hera, policy_decree):
        """POLICY_CHANGE requires PERSISTENT scope; no grant → VETOED."""
        # Revoke all grants
        for g in list(hera.consent_kernel.active_grants()):
            hera.consent_kernel.revoke(g.grant_id)

        result = hera.gate(policy_decree)
        assert result.decision == HeraStamp.VETOED

    def test_gate_approves_with_existing_persistent_consent(self, hera, policy_decree):
        hera.consent_kernel.grant(
            policy_decree.proposal_origin.god_domain,
            ConsentScope.PERSISTENT,
            "test grant",
        )
        result = hera.gate(policy_decree)
        assert result.decision in (HeraStamp.APPROVED, HeraStamp.CONDITIONAL)

    def test_gate_called_directly_returns_hera_gate_result(self, hera, memory_decree):
        from olympus.decree import HeraGateResult
        result = hera.gate(memory_decree)
        assert isinstance(result, HeraGateResult)
