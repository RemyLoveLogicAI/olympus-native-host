"""
Olympus Decree — Full Lifecycle State Machine
==============================================
Implements the complete Decree schema and lifecycle state machine from SPEC_SHEET.md.

State machine:
    PROPOSED → DOMAIN_REVIEW → HERA_GATE → [ZEUS_ESCALATION] → SIGNED → AUDITED → NOTIFIED
                                      ↘ DEFERRED  → TOMBSTONED (Hades)
                                      ↘ VETOED    → TOMBSTONED (Hades)
                                      ↘ REJECTED  → TOMBSTONED (Hades)

Invariant (highest-priority architectural rule):
    ∀ d ∈ Decrees: affects_durable_memory(d) → requires(hera_stamp(d))
"""

from __future__ import annotations

import hashlib
import time
import uuid
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Optional


# ─────────────────────────────────────────────────────────────────────────────
# Enumerations
# ─────────────────────────────────────────────────────────────────────────────

class DecreeState(str, Enum):
    PROPOSED         = "PROPOSED"
    DOMAIN_REVIEW    = "DOMAIN_REVIEW"
    HERA_GATE        = "HERA_GATE"
    ZEUS_ESCALATION  = "ZEUS_ESCALATION"
    SIGNED           = "SIGNED"
    AUDITED          = "AUDITED"
    NOTIFIED         = "NOTIFIED"
    DEFERRED         = "DEFERRED"
    VETOED           = "VETOED"
    REJECTED         = "REJECTED"
    TOMBSTONED       = "TOMBSTONED"


class ProposalType(str, Enum):
    MEMORY_MUTATION    = "MEMORY_MUTATION"
    TOOL_GENESIS       = "TOOL_GENESIS"
    POLICY_CHANGE      = "POLICY_CHANGE"
    EVALUATION_UPDATE  = "EVALUATION_UPDATE"


class ConsentScope(str, Enum):
    SESSION    = "session"
    CYCLE      = "cycle"
    PERSISTENT = "persistent"
    ETERNAL    = "eternal"


class HeraStamp(str, Enum):
    APPROVED    = "APPROVED"
    VETOED      = "VETOED"
    CONDITIONAL = "CONDITIONAL"


class RevocationColor(str, Enum):
    RED    = "RED"     # PURGE  — removed from all stores; SHA-256 deletion proof
    YELLOW = "YELLOW"  # REDACT — replaced with tombstone marker
    GREEN  = "GREEN"   # LOCK   — forward-locked; audit trail only


GodName = str   # one of: zeus, athena, hermes, apollo, hera, hades, hypnos, morpheus, hephaestus, ares


# ─────────────────────────────────────────────────────────────────────────────
# Sub-structures
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class DecreeContent:
    """Structured mutation payload carried in a Decree."""
    title:          str
    body:           str
    proposal_type:  ProposalType = ProposalType.MEMORY_MUTATION
    affects_memory: bool = True
    metadata:       dict[str, Any] = field(default_factory=dict)

    def canonical_str(self) -> str:
        return f"{self.title}|{self.body}|{self.proposal_type}|{self.affects_memory}"


@dataclass
class ProposalOrigin:
    mortal_agent_id: str
    god_domain:      GodName
    proposed_at:     str = field(default_factory=lambda: _iso_now())


@dataclass
class DomainGodReview:
    god:        GodName
    decision:   str          # 'APPROVED' | 'DEFERRED' | 'MODIFIED'
    commentary: str
    signed_at:  str = field(default_factory=lambda: _iso_now())


@dataclass
class HeraGateResult:
    decision:        HeraStamp
    consent_scope:   ConsentScope
    conditions:      list[str] = field(default_factory=list)
    revocation_path: str = ""
    stamped_at:      str = field(default_factory=lambda: _iso_now())


@dataclass
class ZeusEscalation:
    triggered:    bool
    decision:     str          # 'APPROVED' | 'REJECTED'
    commentary:   str
    escalated_at: str = field(default_factory=lambda: _iso_now())


@dataclass
class RevocationEvent:
    color:    RevocationColor
    proof:    str              # SHA-256 hex digest
    at:       str = field(default_factory=lambda: _iso_now())
    note:     str = ""


# ─────────────────────────────────────────────────────────────────────────────
# Decree — root document
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class Decree:
    """
    Full Decree document.  Every significant mutation to memory, policy,
    tooling, or behavior follows this structure through the Olympus lifecycle.
    """
    decree_id:          str                  = field(default_factory=lambda: str(uuid.uuid4()))
    version:            int                  = 1
    proposal_origin:    ProposalOrigin       = field(default_factory=lambda: ProposalOrigin("", "zeus"))
    content:            DecreeContent        = field(default_factory=lambda: DecreeContent("", ""))
    state:              DecreeState          = DecreeState.PROPOSED

    domain_god_review:  Optional[DomainGodReview]  = None
    hera_stamp:         Optional[HeraGateResult]   = None
    zeus_escalation:    Optional[ZeusEscalation]   = None

    signed_at:          Optional[str]        = None
    hades_trail_id:     Optional[str]        = None
    notified_at:        Optional[str]        = None
    revocations:        list[RevocationEvent] = field(default_factory=list)

    # Dissent tracking
    dissent_log:        Optional[str]        = None
    dissenting_god:     Optional[GodName]    = None

    def __post_init__(self) -> None:
        self._content_hash: str = self._hash_content()

    def _hash_content(self) -> str:
        raw = f"{self.decree_id}:{self.content.canonical_str()}:{self.proposal_origin.proposed_at}"
        return hashlib.sha256(raw.encode()).hexdigest()

    @property
    def content_hash(self) -> str:
        return self._content_hash

    def is_durable_memory_operation(self) -> bool:
        """True if this Decree requires Hera's mandatory gate."""
        return self.content.affects_memory or self.content.proposal_type in {
            ProposalType.MEMORY_MUTATION,
            ProposalType.POLICY_CHANGE,
        }

    def requires_zeus_escalation(self) -> bool:
        """True if this cross-domain decree or high-impact change must pass through Zeus."""
        return (
            self.zeus_escalation is not None and self.zeus_escalation.triggered
        ) or self.content.proposal_type == ProposalType.TOOL_GENESIS

    def advance_to(self, new_state: DecreeState) -> None:
        """Transition to a new state (validates legal transitions)."""
        legal = _LEGAL_TRANSITIONS.get(self.state, set())
        if new_state not in legal:
            raise ValueError(
                f"Illegal Decree transition: {self.state} → {new_state}. "
                f"Legal targets: {legal}"
            )
        self.state = new_state
        if new_state == DecreeState.SIGNED:
            self.signed_at = _iso_now()
        elif new_state == DecreeState.NOTIFIED:
            self.notified_at = _iso_now()

    def to_dict(self) -> dict[str, Any]:
        return {
            "decree_id":         self.decree_id,
            "version":           self.version,
            "state":             self.state.value,
            "content_hash":      self.content_hash,
            "proposal_origin": {
                "mortal_agent_id": self.proposal_origin.mortal_agent_id,
                "god_domain":      self.proposal_origin.god_domain,
                "proposed_at":     self.proposal_origin.proposed_at,
            },
            "content": {
                "title":          self.content.title,
                "body":           self.content.body,
                "proposal_type":  self.content.proposal_type.value,
                "affects_memory": self.content.affects_memory,
            },
            "domain_god_review": _maybe_dict(self.domain_god_review),
            "hera_stamp":        _maybe_dict(self.hera_stamp),
            "zeus_escalation":   _maybe_dict(self.zeus_escalation),
            "signed_at":         self.signed_at,
            "hades_trail_id":    self.hades_trail_id,
            "notified_at":       self.notified_at,
            "dissent_log":       self.dissent_log,
            "dissenting_god":    self.dissenting_god,
            "revocations":       [
                {"color": r.color.value, "proof": r.proof, "at": r.at, "note": r.note}
                for r in self.revocations
            ],
        }


# ─────────────────────────────────────────────────────────────────────────────
# Legal state transitions
# ─────────────────────────────────────────────────────────────────────────────

_LEGAL_TRANSITIONS: dict[DecreeState, set[DecreeState]] = {
    DecreeState.PROPOSED: {
        DecreeState.DOMAIN_REVIEW,
    },
    DecreeState.DOMAIN_REVIEW: {
        DecreeState.HERA_GATE,
        DecreeState.DEFERRED,
    },
    DecreeState.HERA_GATE: {
        DecreeState.ZEUS_ESCALATION,
        DecreeState.SIGNED,
        DecreeState.VETOED,
    },
    DecreeState.ZEUS_ESCALATION: {
        DecreeState.SIGNED,
        DecreeState.REJECTED,
    },
    DecreeState.SIGNED: {
        DecreeState.AUDITED,
    },
    DecreeState.AUDITED: {
        DecreeState.NOTIFIED,
        DecreeState.TOMBSTONED,  # via revocation
    },
    DecreeState.NOTIFIED: {
        DecreeState.TOMBSTONED,  # via revocation
    },
    DecreeState.DEFERRED: {
        DecreeState.TOMBSTONED,
        DecreeState.PROPOSED,    # re-proposal after delay
    },
    DecreeState.VETOED: {
        DecreeState.TOMBSTONED,
    },
    DecreeState.REJECTED: {
        DecreeState.TOMBSTONED,
    },
    DecreeState.TOMBSTONED: set(),  # terminal
}


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _iso_now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def _maybe_dict(obj: Any) -> Any:
    if obj is None:
        return None
    return obj.__dict__
