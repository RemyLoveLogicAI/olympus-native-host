"""
test_hades_chain.py
===================
Tests for the Hades append-only cryptographic audit chain.

Invariants verified:
- verify_chain() returns True for an intact chain.
- Tampering with chain_hash of any entry causes verify_chain() to return False.
- Tampering with prev_hash of any entry causes verify_chain() to return False.
- Tampering with content_hash of any entry causes verify_chain() to return False.
- Tampering with a middle entry is detected.
- Every signed decree appended to the chain has a unique trail_id (HDS-*).
- chain_summary() reflects accurate length and head_hash after appends.
- Hades.deliberate() defers a decree with no Hera stamp (memory operation).
- Hades.deliberate() defers when chain integrity is broken.
"""

from __future__ import annotations

import hashlib

import pytest

from olympus.gods.hades import AppendOnlyAuditChain, HadesGraph, MemoryTier
from olympus.decree import DecreeState, ProposalType, ConsentScope, HeraGateResult, HeraStamp
from olympus.gods.base import MortalProposal
from olympus.tests.conftest import make_decree


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _append_n(chain: AppendOnlyAuditChain, n: int) -> list:
    decrees = []
    for i in range(n):
        d = make_decree(title=f"Decree {i}", god_domain="athena")
        entry = chain.append(d, "SIGNED", MemoryTier.ACTIVE)
        decrees.append((d, entry))
    return decrees


# ─── Empty chain ──────────────────────────────────────────────────────────────

class TestEmptyChain:
    def test_empty_chain_is_valid(self):
        chain = AppendOnlyAuditChain()
        assert chain.verify_chain() is True

    def test_empty_chain_head_hash_is_genesis(self):
        chain = AppendOnlyAuditChain()
        assert chain.head_hash == AppendOnlyAuditChain.GENESIS_HASH

    def test_empty_chain_summary(self):
        chain = AppendOnlyAuditChain()
        summary = chain.chain_summary()
        assert summary["length"] == 0
        assert summary["chain_valid"] is True


# ─── Append and verify ────────────────────────────────────────────────────────

class TestAppendAndVerify:
    def test_single_entry_chain_is_valid(self):
        chain = AppendOnlyAuditChain()
        d = make_decree()
        chain.append(d, "SIGNED", MemoryTier.ACTIVE)
        assert chain.verify_chain() is True

    def test_multi_entry_chain_is_valid(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 10)
        assert chain.verify_chain() is True

    def test_trail_ids_are_unique(self):
        chain = AppendOnlyAuditChain()
        entries_data = _append_n(chain, 20)
        trail_ids = [e.trail_id for _, e in entries_data]
        assert len(set(trail_ids)) == len(trail_ids), "Duplicate trail IDs detected"

    def test_trail_ids_start_with_hds(self):
        chain = AppendOnlyAuditChain()
        entries_data = _append_n(chain, 5)
        for _, entry in entries_data:
            assert entry.trail_id.startswith("HDS-"), (
                f"Trail ID {entry.trail_id!r} does not follow HDS- prefix convention"
            )

    def test_chain_links_prev_hash_correctly(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 5)
        entries = chain.all_entries()
        prev = AppendOnlyAuditChain.GENESIS_HASH
        for entry in entries:
            assert entry.prev_hash == prev
            prev = entry.chain_hash

    def test_chain_summary_length_increases(self):
        chain = AppendOnlyAuditChain()
        for i in range(1, 6):
            d = make_decree(title=f"d{i}")
            chain.append(d, "SIGNED")
            assert chain.chain_summary()["length"] == i

    def test_head_hash_changes_on_append(self):
        chain = AppendOnlyAuditChain()
        initial = chain.head_hash
        d = make_decree()
        chain.append(d, "SIGNED")
        assert chain.head_hash != initial

    def test_entries_for_decree_returns_correct_entries(self):
        chain = AppendOnlyAuditChain()
        d1 = make_decree(title="D1")
        d2 = make_decree(title="D2")
        chain.append(d1, "SIGNED")
        chain.append(d2, "SIGNED")
        chain.append(d1, "AUDITED")

        d1_entries = chain.entries_for_decree(d1.decree_id)
        assert len(d1_entries) == 2
        assert all(e.decree_id == d1.decree_id for e in d1_entries)


# ─── Tamper detection ─────────────────────────────────────────────────────────

class TestTamperDetection:
    """Mutating any field that the chain_hash covers must be caught by verify_chain()."""

    def test_tamper_chain_hash_detected(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)
        entries = chain.all_entries()
        entries[0].chain_hash = "deadbeef" * 8   # corrupt the hash
        assert chain.verify_chain() is False

    def test_tamper_prev_hash_detected(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)
        entries = chain.all_entries()
        entries[1].prev_hash = "00" * 32   # break the link
        assert chain.verify_chain() is False

    def test_tamper_content_hash_detected(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)
        entries = chain.all_entries()
        entries[0].content_hash = "a" * 64
        assert chain.verify_chain() is False

    def test_tamper_middle_entry_detected(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 5)
        entries = chain.all_entries()
        # Corrupt entry at index 2 (middle)
        entries[2].chain_hash = "cafebabe" * 8
        assert chain.verify_chain() is False

    def test_tamper_last_entry_detected(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 5)
        entries = chain.all_entries()
        entries[-1].chain_hash = "0" * 64
        assert chain.verify_chain() is False

    def test_tamper_first_entry_prev_hash_detected(self):
        """First entry's prev_hash must equal GENESIS_HASH."""
        chain = AppendOnlyAuditChain()
        _append_n(chain, 2)
        entries = chain.all_entries()
        entries[0].prev_hash = "not-genesis"
        assert chain.verify_chain() is False

    def test_consistent_chain_after_tamper_restoration(self):
        """Restoring the correct hash makes the chain valid again."""
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)
        entries = chain.all_entries()
        original = entries[0].chain_hash
        entries[0].chain_hash = "corrupted"
        assert chain.verify_chain() is False
        entries[0].chain_hash = original
        assert chain.verify_chain() is True

    def test_inserting_forged_entry_breaks_chain(self):
        """An entry inserted between two real entries breaks the prev_hash chain."""
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)

        entries = chain.all_entries()
        # Manually mutate prev_hash on entry[1] to simulate an inserted entry
        entries[1].prev_hash = "forged-prev"
        assert chain.verify_chain() is False


# ─── Tombstone ────────────────────────────────────────────────────────────────

class TestTombstone:
    def test_tombstone_appends_to_chain(self):
        chain = AppendOnlyAuditChain()
        d = make_decree()
        from olympus.decree import RevocationEvent, RevocationColor
        rev = RevocationEvent(color=RevocationColor.RED,
                              proof="a" * 64, note="purge")
        chain.append_tombstone(d, [rev])
        assert chain.verify_chain() is True
        assert len(chain.all_entries()) == 1
        assert chain.all_entries()[0].event_type == "TOMBSTONED"

    def test_tombstone_after_regular_entry_chain_valid(self):
        chain = AppendOnlyAuditChain()
        _append_n(chain, 3)
        d = make_decree(title="Tombstone")
        chain.append_tombstone(d, [])
        assert chain.verify_chain() is True


# ─── HadesGraph integration ───────────────────────────────────────────────────

class TestHadesGraphIntegration:
    def test_record_signed_returns_trail_id(self, hades):
        d = make_decree()
        d.state = DecreeState.SIGNED
        trail_id = hades.record_signed(d)
        assert trail_id.startswith("HDS-")

    def test_chain_valid_after_record_signed(self, hades):
        d = make_decree()
        d.state = DecreeState.SIGNED
        hades.record_signed(d)
        assert hades.chain_valid() is True

    def test_chain_valid_after_multiple_records(self, hades):
        for i in range(10):
            d = make_decree(title=f"Decree {i}")
            d.state = DecreeState.SIGNED
            hades.record_signed(d)
        assert hades.chain_valid() is True

    @pytest.mark.asyncio
    async def test_hades_defers_decree_without_hera_stamp(self, hades):
        """Hades deliberation must DEFER a memory decree that has no Hera stamp."""
        import uuid
        d = make_decree(title="No Stamp", affects_memory=True)
        d.state = DecreeState.SIGNED
        assert d.hera_stamp is None, "Test precondition: no hera stamp"

        proposal = MortalProposal(
            proposal_id=str(uuid.uuid4()),
            originating_agent="test",
            target_god="hades",
            decree=d,
            confidence=0.9,
        )
        decision = await hades.deliberate(proposal)
        assert decision.decision == "DEFERRED", (
            "Hades must DEFER a memory decree with no Hera stamp — Hera Invariant"
        )

    @pytest.mark.asyncio
    async def test_hades_defers_when_chain_is_corrupt(self, hades):
        """Hades must DEFER new entries when the audit chain is already broken."""
        import uuid
        # First append a real entry
        d1 = make_decree(title="Real Decree")
        d1.state = DecreeState.SIGNED
        hades.record_signed(d1)

        # Corrupt the chain
        hades.audit_chain._entries[0].chain_hash = "corrupted"
        assert hades.chain_valid() is False

        # Now try to deliberate another decree
        d2 = make_decree(title="New Decree")
        d2.state = DecreeState.SIGNED
        d2.hera_stamp = HeraGateResult(
            decision=HeraStamp.APPROVED,
            consent_scope=ConsentScope.CYCLE,
        )
        proposal = MortalProposal(
            proposal_id=str(uuid.uuid4()),
            originating_agent="test",
            target_god="hades",
            decree=d2,
            confidence=0.9,
        )
        decision = await hades.deliberate(proposal)
        assert decision.decision == "DEFERRED", (
            "Hades must DEFER when chain integrity is broken"
        )
