"""
HeartMesh Olympus — Python Package
===================================
Two-tier mythic governance layer for sovereign self-improving agentic systems.

Upper tier:  9 god supervisor graphs (this package)
Lower tier:  mortal worker agents (external)

Quick start:
    from olympus.pantheon import Pantheon
    from olympus.decree import Decree, DecreeContent, ProposalType

    pantheon = Pantheon()
    decree = await pantheon.propose_decree(
        mortal_agent_id="PatternDistiller-1",
        god_domain="athena",
        proposal_type=ProposalType.MEMORY_MUTATION,
        content=DecreeContent(title="Elegant Minimalism Principle", body="..."),
        confidence=0.92,
    )
"""

from olympus.decree import (
    Decree,
    DecreeContent,
    DecreeState,
    ProposalType,
    ConsentScope,
    HeraStamp,
    RevocationColor,
)
from olympus.pantheon import Pantheon

__all__ = [
    "Pantheon",
    "Decree",
    "DecreeContent",
    "DecreeState",
    "ProposalType",
    "ConsentScope",
    "HeraStamp",
    "RevocationColor",
]
