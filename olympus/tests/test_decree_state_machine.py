"""
test_decree_state_machine.py
============================
Tests for every legal and illegal Decree state transition.

Invariants verified:
- advance_to() raises ValueError for every illegal transition.
- advance_to() succeeds for every legal transition defined in _LEGAL_TRANSITIONS.
- PROPOSED cannot jump directly to SIGNED (must traverse pipeline).
- TOMBSTONED is a terminal state — all outgoing transitions are illegal.
- Decree.signed_at is set only when transitioning into SIGNED.
- Decree.notified_at is set only when transitioning into NOTIFIED.
"""

from __future__ import annotations

import pytest

from olympus.decree import Decree, DecreeState, _LEGAL_TRANSITIONS
from olympus.tests.conftest import make_decree


# ─── Helpers ─────────────────────────────────────────────────────────────────

ALL_STATES = list(DecreeState)


def _decree_at(state: DecreeState) -> Decree:
    """Return a Decree whose .state is forced to the given state (bypasses advance_to)."""
    d = make_decree()
    d.state = state
    return d


# ─── Legal transitions ────────────────────────────────────────────────────────

class TestLegalTransitions:
    """Every edge in _LEGAL_TRANSITIONS must succeed without raising."""

    @pytest.mark.parametrize("from_state, to_state", [
        (from_s, to_s)
        for from_s, targets in _LEGAL_TRANSITIONS.items()
        for to_s in targets
    ])
    def test_legal_transition_succeeds(self, from_state: DecreeState, to_state: DecreeState):
        d = _decree_at(from_state)
        d.advance_to(to_state)
        assert d.state == to_state

    def test_proposed_to_domain_review(self):
        d = make_decree()
        assert d.state == DecreeState.PROPOSED
        d.advance_to(DecreeState.DOMAIN_REVIEW)
        assert d.state == DecreeState.DOMAIN_REVIEW

    def test_domain_review_to_hera_gate(self):
        d = _decree_at(DecreeState.DOMAIN_REVIEW)
        d.advance_to(DecreeState.HERA_GATE)
        assert d.state == DecreeState.HERA_GATE

    def test_domain_review_to_deferred(self):
        d = _decree_at(DecreeState.DOMAIN_REVIEW)
        d.advance_to(DecreeState.DEFERRED)
        assert d.state == DecreeState.DEFERRED

    def test_hera_gate_to_signed(self):
        d = _decree_at(DecreeState.HERA_GATE)
        d.advance_to(DecreeState.SIGNED)
        assert d.state == DecreeState.SIGNED
        assert d.signed_at is not None

    def test_hera_gate_to_vetoed(self):
        d = _decree_at(DecreeState.HERA_GATE)
        d.advance_to(DecreeState.VETOED)
        assert d.state == DecreeState.VETOED

    def test_hera_gate_to_zeus_escalation(self):
        d = _decree_at(DecreeState.HERA_GATE)
        d.advance_to(DecreeState.ZEUS_ESCALATION)
        assert d.state == DecreeState.ZEUS_ESCALATION

    def test_zeus_escalation_to_signed(self):
        d = _decree_at(DecreeState.ZEUS_ESCALATION)
        d.advance_to(DecreeState.SIGNED)
        assert d.state == DecreeState.SIGNED
        assert d.signed_at is not None

    def test_zeus_escalation_to_rejected(self):
        d = _decree_at(DecreeState.ZEUS_ESCALATION)
        d.advance_to(DecreeState.REJECTED)
        assert d.state == DecreeState.REJECTED

    def test_signed_to_audited(self):
        d = _decree_at(DecreeState.SIGNED)
        d.advance_to(DecreeState.AUDITED)
        assert d.state == DecreeState.AUDITED

    def test_audited_to_notified(self):
        d = _decree_at(DecreeState.AUDITED)
        d.advance_to(DecreeState.NOTIFIED)
        assert d.state == DecreeState.NOTIFIED
        assert d.notified_at is not None

    def test_audited_to_tombstoned(self):
        d = _decree_at(DecreeState.AUDITED)
        d.advance_to(DecreeState.TOMBSTONED)
        assert d.state == DecreeState.TOMBSTONED

    def test_notified_to_tombstoned(self):
        d = _decree_at(DecreeState.NOTIFIED)
        d.advance_to(DecreeState.TOMBSTONED)
        assert d.state == DecreeState.TOMBSTONED

    def test_deferred_to_tombstoned(self):
        d = _decree_at(DecreeState.DEFERRED)
        d.advance_to(DecreeState.TOMBSTONED)
        assert d.state == DecreeState.TOMBSTONED

    def test_deferred_to_proposed(self):
        d = _decree_at(DecreeState.DEFERRED)
        d.advance_to(DecreeState.PROPOSED)
        assert d.state == DecreeState.PROPOSED

    def test_vetoed_to_tombstoned(self):
        d = _decree_at(DecreeState.VETOED)
        d.advance_to(DecreeState.TOMBSTONED)
        assert d.state == DecreeState.TOMBSTONED

    def test_rejected_to_tombstoned(self):
        d = _decree_at(DecreeState.REJECTED)
        d.advance_to(DecreeState.TOMBSTONED)
        assert d.state == DecreeState.TOMBSTONED


# ─── Illegal transitions ──────────────────────────────────────────────────────

class TestIllegalTransitions:
    """Every non-edge must raise ValueError — no shortcut paths exist."""

    @pytest.mark.parametrize("from_state, to_state", [
        (from_s, to_s)
        for from_s in ALL_STATES
        for to_s in ALL_STATES
        if to_s not in _LEGAL_TRANSITIONS.get(from_s, set())
    ])
    def test_illegal_transition_raises(self, from_state: DecreeState, to_state: DecreeState):
        d = _decree_at(from_state)
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(to_state)

    def test_proposed_cannot_jump_to_signed(self):
        """Core invariant: PROPOSED → SIGNED is always illegal."""
        d = make_decree()
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(DecreeState.SIGNED)

    def test_proposed_cannot_jump_to_hera_gate(self):
        d = make_decree()
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(DecreeState.HERA_GATE)

    def test_proposed_cannot_jump_to_audited(self):
        d = make_decree()
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(DecreeState.AUDITED)

    def test_tombstoned_is_terminal(self):
        """TOMBSTONED has no legal outgoing transitions — every target raises."""
        d = _decree_at(DecreeState.TOMBSTONED)
        for target in ALL_STATES:
            with pytest.raises(ValueError, match="Illegal Decree transition"):
                _decree_at(DecreeState.TOMBSTONED).advance_to(target)

    def test_signed_cannot_skip_audited(self):
        """SIGNED → NOTIFIED skips AUDITED — must be illegal."""
        d = _decree_at(DecreeState.SIGNED)
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(DecreeState.NOTIFIED)

    def test_domain_review_cannot_jump_to_signed(self):
        d = _decree_at(DecreeState.DOMAIN_REVIEW)
        with pytest.raises(ValueError, match="Illegal Decree transition"):
            d.advance_to(DecreeState.SIGNED)


# ─── Side effects of advance_to ───────────────────────────────────────────────

class TestAdvanceToSideEffects:
    """advance_to() must set signed_at / notified_at at the right moments."""

    def test_signed_at_set_on_signed_transition(self):
        d = _decree_at(DecreeState.HERA_GATE)
        assert d.signed_at is None
        d.advance_to(DecreeState.SIGNED)
        assert d.signed_at is not None

    def test_signed_at_not_set_before_signed_transition(self):
        d = make_decree()
        d.advance_to(DecreeState.DOMAIN_REVIEW)
        assert d.signed_at is None
        d.advance_to(DecreeState.HERA_GATE)
        assert d.signed_at is None

    def test_notified_at_set_on_notified_transition(self):
        d = _decree_at(DecreeState.AUDITED)
        assert d.notified_at is None
        d.advance_to(DecreeState.NOTIFIED)
        assert d.notified_at is not None

    def test_notified_at_not_set_before_notified_transition(self):
        d = _decree_at(DecreeState.SIGNED)
        assert d.notified_at is None
        d.advance_to(DecreeState.AUDITED)
        assert d.notified_at is None


# ─── Durable memory classification ───────────────────────────────────────────

class TestDurableMemoryClassification:
    """is_durable_memory_operation() drives Hera gate logic — must be correct."""

    def test_affects_memory_true_is_durable(self):
        from olympus.decree import DecreeContent, ProposalType
        d = make_decree(affects_memory=True, proposal_type=ProposalType.EVALUATION_UPDATE)
        assert d.is_durable_memory_operation() is True

    def test_memory_mutation_type_is_durable(self):
        from olympus.decree import ProposalType
        d = make_decree(affects_memory=False, proposal_type=ProposalType.MEMORY_MUTATION)
        assert d.is_durable_memory_operation() is True

    def test_policy_change_type_is_durable(self):
        from olympus.decree import ProposalType
        d = make_decree(affects_memory=False, proposal_type=ProposalType.POLICY_CHANGE)
        assert d.is_durable_memory_operation() is True

    def test_eval_update_non_memory_is_not_durable(self):
        from olympus.decree import ProposalType
        d = make_decree(affects_memory=False, proposal_type=ProposalType.EVALUATION_UPDATE)
        assert d.is_durable_memory_operation() is False

    def test_tool_genesis_non_memory_is_not_durable_via_affects(self):
        """TOOL_GENESIS with affects_memory=False: not durable by default check."""
        from olympus.decree import ProposalType
        d = make_decree(affects_memory=False, proposal_type=ProposalType.TOOL_GENESIS)
        assert d.is_durable_memory_operation() is False
