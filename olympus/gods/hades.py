"""
Hades — Memory Underworld & Append-Only Audit Trail
======================================================
Hades maintains cryptographic chain of custody for all memory operations.
The audit trail is append-only and never deleted — even when content is purged,
the tombstone marker and SHA-256 chain entry remain.

Three-Tier Forgetting Model:
    Tier 1 PURGED        — Deletes content; issues deletion proof
    Tier 2 REDACTED      — Replaces with tombstone; maintains taint log
    Tier 3 FORWARD-LOCKED — Retains in audit trail only

Memory Architecture:
    active_store    — current working memory (read/write)
    episodic_store  — recent episode traces (read-only for mortals)
    semantic_store  — distilled semantic knowledge (write via Athena Decree)
    audit_trail     — append-only, cryptographic, Hades-custodied (NEVER deleted)

LangGraph Node Type: StateGraph + append-only audit store

Spec reference: SPEC_SHEET.md §HADES — Memory Underworld, Forgetting
"""

from __future__ import annotations

import hashlib
import json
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
    RevocationColor,
    RevocationEvent,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Audit Trail — append-only cryptographic chain
# ─────────────────────────────────────────────────────────────────────────────

class MemoryTier(str, Enum):
    PURGED        = "PURGED"
    REDACTED      = "REDACTED"
    FORWARD_LOCKED = "FORWARD_LOCKED"
    ACTIVE        = "ACTIVE"


@dataclass
class AuditEntry:
    """
    A single entry in the Hades append-only audit trail.
    Each entry is linked to the previous via SHA-256 chaining.
    """
    trail_id:    str
    decree_id:   str
    event_type:  str          # 'SIGNED' | 'AUDITED' | 'REVOKED' | 'TOMBSTONED' | 'PURGED' | ...
    god_domain:  str
    content_hash: str          # SHA-256 of the Decree content at this moment
    prev_hash:   str           # SHA-256 of previous audit entry (chain link)
    chain_hash:  str           # SHA-256 of (trail_id + content_hash + prev_hash)
    memory_tier: MemoryTier
    payload:     dict[str, Any]
    recorded_at: str = field(default_factory=_iso_now)
    taint_log:   list[str] = field(default_factory=list)


class AppendOnlyAuditChain:
    """
    Cryptographically chained append-only audit trail.
    Hades is the sole custodian — no other god may write to or delete from it.

    Chain integrity can be verified at any time via verify_chain().
    """

    GENESIS_HASH = "0" * 64   # genesis block sentinel

    def __init__(self) -> None:
        self._entries: list[AuditEntry] = []
        self._index:   dict[str, AuditEntry] = {}  # trail_id → entry

    @property
    def head_hash(self) -> str:
        if not self._entries:
            return self.GENESIS_HASH
        return self._entries[-1].chain_hash

    def append(self, decree: Decree, event_type: str,
                tier: MemoryTier = MemoryTier.ACTIVE,
                payload: Optional[dict[str, Any]] = None) -> AuditEntry:
        """
        Append a new audit entry.  Computes chain_hash linking to head.
        Returns the new entry with its hades_trail_id.
        """
        trail_id     = f"HDS-{uuid.uuid4().hex[:8].upper()}"
        content_hash = decree.content_hash
        prev_hash    = self.head_hash
        chain_hash   = hashlib.sha256(
            f"{trail_id}:{content_hash}:{prev_hash}".encode()
        ).hexdigest()

        entry = AuditEntry(
            trail_id     = trail_id,
            decree_id    = decree.decree_id,
            event_type   = event_type,
            god_domain   = decree.proposal_origin.god_domain,
            content_hash = content_hash,
            prev_hash    = prev_hash,
            chain_hash   = chain_hash,
            memory_tier  = tier,
            payload      = payload or {},
        )
        self._entries.append(entry)
        self._index[trail_id] = entry
        return entry

    def append_tombstone(self, decree: Decree,
                         revocations: list[RevocationEvent]) -> AuditEntry:
        """
        Write a tombstone for a revoked/vetoed decree.
        The content is replaced with a marker; the chain remains intact.
        """
        payload = {
            "tombstone": True,
            "revocations": [
                {"color": r.color.value, "proof": r.proof, "at": r.at, "note": r.note}
                for r in revocations
            ],
            "original_title": decree.content.title,
        }
        return self.append(decree, "TOMBSTONED", MemoryTier.REDACTED, payload)

    def get(self, trail_id: str) -> Optional[AuditEntry]:
        return self._index.get(trail_id)

    def all_entries(self) -> list[AuditEntry]:
        return list(self._entries)

    def entries_for_decree(self, decree_id: str) -> list[AuditEntry]:
        return [e for e in self._entries if e.decree_id == decree_id]

    def verify_chain(self) -> bool:
        """
        Verify the cryptographic integrity of the entire chain.
        Returns True if the chain is intact; False if tampering is detected.
        """
        prev = self.GENESIS_HASH
        for entry in self._entries:
            if entry.prev_hash != prev:
                return False
            expected = hashlib.sha256(
                f"{entry.trail_id}:{entry.content_hash}:{entry.prev_hash}".encode()
            ).hexdigest()
            if entry.chain_hash != expected:
                return False
            prev = entry.chain_hash
        return True

    def chain_summary(self) -> dict[str, Any]:
        return {
            "length":       len(self._entries),
            "head_hash":    self.head_hash,
            "chain_valid":  self.verify_chain(),
            "entry_types":  {e.event_type for e in self._entries},
        }


# ─────────────────────────────────────────────────────────────────────────────
# HadesGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class HadesGraph(StandardGodContract):
    """
    Hades' audit-trail supervisor graph.

    Accepts SIGNED Decrees and writes them to the append-only chain.
    Also handles tombstoning for VETOED/DEFERRED/REJECTED Decrees.

    Deliberative Stance:
        "Is this traceable? Is the revocation path clean?"

    Nodes:
        intake      — validate incoming decree, classify memory tier
        chain_write — append to audit trail, assign hades_trail_id
        taint_check — scan for downstream taint (content influencing others)
        output      — emit audit record

    Mortal Agents:
        TombstoneWriter        — creates tombstone markers
        TaintLogger            — maintains taint log
        ArchivistMortals       — cluster/compress/re-index memory
        AuditChainCustodian    — maintains cryptographic chain of custody
    """

    god_id   = "hades"
    god_name = "Hades"
    sigil    = "⚰"

    def __init__(self) -> None:
        self.audit_chain = AppendOnlyAuditChain()
        self._taint_log: list[dict[str, Any]] = []
        super().__init__()

    # ── Core audit operations ────────────────────────────────────────────────

    def record_signed(self, decree: Decree) -> str:
        """
        Write a SIGNED Decree to the audit trail.
        Returns the hades_trail_id assigned to this decree.
        """
        entry = self.audit_chain.append(
            decree,
            event_type = "SIGNED",
            tier       = MemoryTier.ACTIVE,
            payload    = {
                "title":       decree.content.title,
                "god_domain":  decree.proposal_origin.god_domain,
                "hera_stamp":  decree.hera_stamp.decision.value if decree.hera_stamp else None,
                "signed_at":   decree.signed_at,
            },
        )
        decree.hades_trail_id = entry.trail_id
        return entry.trail_id

    def record_audited(self, decree: Decree) -> str:
        """Write AUDITED event — confirms decree is in audit trail."""
        entry = self.audit_chain.append(
            decree,
            event_type = "AUDITED",
            tier       = MemoryTier.ACTIVE,
            payload    = {"hades_trail_id": decree.hades_trail_id},
        )
        return entry.trail_id

    def tombstone(self, decree: Decree) -> str:
        """Write tombstone for a terminated Decree (VETOED/REJECTED/REVOKED)."""
        entry = self.audit_chain.append_tombstone(decree, decree.revocations)
        return entry.trail_id

    def taint_log(self, decree_id: str, downstream_decree_id: str, note: str) -> None:
        """Record taint — decree content influenced a downstream decision."""
        self._taint_log.append({
            "source_decree_id":     decree_id,
            "downstream_decree_id": downstream_decree_id,
            "note":                 note,
            "logged_at":            _iso_now(),
        })

    def chain_valid(self) -> bool:
        return self.audit_chain.verify_chain()

    def chain_summary(self) -> dict[str, Any]:
        return self.audit_chain.chain_summary()

    # ── StandardGodContract implementation ───────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Hades' deliberation: receive an already-SIGNED Decree and record it.
        Stance: "Is this traceable? Is the revocation path clean?"
        """
        decree = proposal.decree

        # Verify revocation path is present if memory-affecting
        if decree.is_durable_memory_operation() and not decree.hera_stamp:
            return self._defer(proposal,
                "Hades cannot audit: decree affects durable memory but has no Hera stamp. "
                "Hera gate was not executed — this violates the Hera Invariant.")

        # Verify chain integrity before appending
        if not self.audit_chain.verify_chain():
            return self._defer(proposal,
                "Hades audit chain integrity check FAILED. Possible tampering detected. "
                "Manual review required before new entries can be appended.")

        trail_id = self.record_signed(decree)
        return self._approve(proposal,
            f"Decree recorded in audit trail. Trail ID: {trail_id}. "
            f"Chain valid: {self.chain_valid()}. "
            f"Chain length: {len(self.audit_chain.all_entries())}.")

    # ── LangGraph override — custom nodes ────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",      self._node_intake)
        builder.add_node("chain_write", self._node_chain_write)
        builder.add_node("taint_check", self._node_taint_check)
        builder.add_node("output",      self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",      "chain_write")
        builder.add_edge("chain_write", "taint_check")
        builder.add_edge("taint_check", "output")
        builder.add_edge("output",      END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_chain_write(self, state: GodState) -> GodState:
        """Write to the audit chain."""
        if state.proposal is None or state.decision is not None:
            return state
        if state.proposal.decree.state in (DecreeState.SIGNED, DecreeState.AUDITED):
            trail_id = self.record_signed(state.proposal.decree)
            state.metadata["trail_id"]    = trail_id
            state.metadata["chain_valid"] = self.chain_valid()
        elif state.proposal.decree.state in (DecreeState.VETOED, DecreeState.REJECTED,
                                              DecreeState.TOMBSTONED, DecreeState.DEFERRED):
            trail_id = self.tombstone(state.proposal.decree)
            state.metadata["trail_id"]    = trail_id
            state.metadata["tombstoned"]  = True
        return state

    async def _node_taint_check(self, state: GodState) -> GodState:
        """Check for taint — whether this decree's content has influenced others."""
        state.metadata["taint_clean"] = True   # placeholder: real taint query
        state.decision = await self.deliberate(state.proposal) if state.decision is None else state.decision
        return state
