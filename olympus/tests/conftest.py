"""
Shared fixtures for the Olympus pytest suite.

Every god graph fixture is scoped to the function so tests are fully isolated.
"""

from __future__ import annotations

import pytest

from olympus.pantheon import Pantheon
from olympus.decree import (
    Decree,
    DecreeContent,
    DecreeState,
    ProposalType,
    ProposalOrigin,
    HeraGateResult,
    HeraStamp,
    ConsentScope,
)
from olympus.gods.base import GodDecision, MortalProposal
from olympus.gods.zeus import ZeusGraph
from olympus.gods.hera import HeraGraph
from olympus.gods.hades import HadesGraph
from olympus.gods.athena import AthenaGraph
from olympus.gods.hermes import HermesGraph
from olympus.gods.apollo import ApolloGraph
from olympus.gods.hypnos_morpheus import HypnosGraph, MorpheusGraph
from olympus.gods.hephaestus import HephaestusGraph
from olympus.gods.ares import AresGraph
from olympus.gods.poseidon import PoseidonGraph


# ─── Pantheon ────────────────────────────────────────────────────────────────

@pytest.fixture
def pantheon() -> Pantheon:
    """Fresh Pantheon instance with all 10 gods — function-scoped."""
    return Pantheon()


# ─── Individual god fixtures ──────────────────────────────────────────────────

@pytest.fixture
def zeus() -> ZeusGraph:
    return ZeusGraph()

@pytest.fixture
def hera() -> HeraGraph:
    return HeraGraph()

@pytest.fixture
def hades() -> HadesGraph:
    return HadesGraph()

@pytest.fixture
def athena() -> AthenaGraph:
    return AthenaGraph()

@pytest.fixture
def hermes() -> HermesGraph:
    return HermesGraph()

@pytest.fixture
def apollo() -> ApolloGraph:
    return ApolloGraph()

@pytest.fixture
def hypnos() -> HypnosGraph:
    return HypnosGraph()

@pytest.fixture
def morpheus() -> MorpheusGraph:
    return MorpheusGraph()

@pytest.fixture
def hephaestus() -> HephaestusGraph:
    return HephaestusGraph()

@pytest.fixture
def ares() -> AresGraph:
    return AresGraph()

@pytest.fixture
def poseidon() -> PoseidonGraph:
    return PoseidonGraph()

@pytest.fixture
def all_gods(
    zeus, hera, hades, athena, hermes, apollo,
    hypnos, morpheus, hephaestus, ares, poseidon,
) -> dict:
    """Dict of all 10 god graph fixtures keyed by god_id."""
    return {
        "zeus":       zeus,
        "hera":       hera,
        "hades":      hades,
        "athena":     athena,
        "hermes":     hermes,
        "apollo":     apollo,
        "hypnos":     hypnos,
        "morpheus":   morpheus,
        "hephaestus": hephaestus,
        "ares":       ares,
        "poseidon":   poseidon,
    }


# ─── Decree factories ─────────────────────────────────────────────────────────

def make_decree(
    title: str = "Test Decree",
    body: str = "Test body",
    proposal_type: ProposalType = ProposalType.MEMORY_MUTATION,
    affects_memory: bool = True,
    god_domain: str = "athena",
    mortal_agent_id: str = "test-mortal",
) -> Decree:
    return Decree(
        proposal_origin=ProposalOrigin(
            mortal_agent_id=mortal_agent_id,
            god_domain=god_domain,
        ),
        content=DecreeContent(
            title=title,
            body=body,
            proposal_type=proposal_type,
            affects_memory=affects_memory,
        ),
    )


@pytest.fixture
def memory_decree() -> Decree:
    """A decree that affects durable memory — always requires Hera gate."""
    return make_decree(
        title="Memory Mutation Decree",
        proposal_type=ProposalType.MEMORY_MUTATION,
        affects_memory=True,
    )


@pytest.fixture
def policy_decree() -> Decree:
    """A POLICY_CHANGE decree — requires Hera gate + Zeus escalation."""
    return make_decree(
        title="Policy Change Decree",
        proposal_type=ProposalType.POLICY_CHANGE,
        affects_memory=True,
    )


@pytest.fixture
def non_memory_decree() -> Decree:
    """A decree that does NOT affect durable memory."""
    return make_decree(
        title="Evaluation Update Decree",
        proposal_type=ProposalType.EVALUATION_UPDATE,
        affects_memory=False,
    )


@pytest.fixture
def tool_genesis_decree() -> Decree:
    """A TOOL_GENESIS decree — is_durable_memory_operation() is True."""
    return make_decree(
        title="Tool Genesis Decree",
        proposal_type=ProposalType.TOOL_GENESIS,
        affects_memory=False,   # affects_memory=False but still durable via proposal_type
    )


# ─── Domain-god mock helper ───────────────────────────────────────────────────

def approved_run(god_id: str):
    """Return an async mock that always approves a proposal."""
    async def _run(proposal: MortalProposal) -> GodDecision:
        return GodDecision(
            decree=proposal.decree,
            decision="APPROVED",
            commentary=f"{god_id} mock approval",
            god=god_id,
        )
    return _run
