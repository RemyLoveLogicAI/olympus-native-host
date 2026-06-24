"""
Unit tests for Poseidon — Context Management, Provider Telemetry, & Rate Limits.
"""

from __future__ import annotations

import time
import pytest
from fastapi.testclient import TestClient
import importlib

from olympus.pantheon import Pantheon
from olympus.gods.poseidon import PoseidonGraph
from olympus.decree import Decree, DecreeContent, DecreeState, ProposalType, ProposalOrigin
from olympus.gods.base import MortalProposal, GodDecision
import olympus.api as api_mod


@pytest.fixture
def client():
    """FastAPI TestClient with a fresh Pantheon singleton per test."""
    importlib.reload(api_mod)
    return TestClient(api_mod.app)


@pytest.fixture
def poseidon() -> PoseidonGraph:
    return PoseidonGraph()


def make_proposal(model: str, tokens: int = 1000) -> MortalProposal:
    decree = Decree(
        proposal_origin=ProposalOrigin(
            mortal_agent_id="test-mortal",
            god_domain="poseidon",
        ),
        content=DecreeContent(
            title="Test Resource Request",
            body="Resource allocation test",
            proposal_type=ProposalType.MEMORY_MUTATION,
            affects_memory=True,
            metadata={"model": model, "tokens": tokens}
        ),
    )
    return MortalProposal(
        proposal_id="test-proposal-id",
        originating_agent="test-mortal",
        target_god="poseidon",
        decree=decree,
        confidence=0.9
    )


@pytest.mark.asyncio
async def test_deliberate_approved(poseidon):
    # Happy path: model and provider online, limits not exceeded
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "APPROVED"
    assert "APPROVED" in decision.commentary
    assert poseidon.models["gpt-4o"]["current_rpm"] == 1
    assert poseidon.models["gpt-4o"]["consumed_tokens"] == 1000


@pytest.mark.asyncio
async def test_deliberate_vetoed_unregistered(poseidon):
    # Vetoed: unregistered model
    prop = make_proposal("non-existent-model", tokens=1000)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "VETOED"
    assert "not registered" in decision.commentary
    assert prop.decree.state == DecreeState.VETOED
    assert prop.decree.dissenting_god == "poseidon"


@pytest.mark.asyncio
async def test_deliberate_vetoed_offline(poseidon):
    # Vetoed: provider offline
    poseidon.set_provider_status("openai", "offline")
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "VETOED"
    assert "is currently 'offline'" in decision.commentary
    assert prop.decree.state == DecreeState.VETOED


@pytest.mark.asyncio
async def test_deliberate_deferred_token_limit(poseidon):
    # Deferred: quota/tokens limit exceeded
    # Set limit very low
    poseidon.set_model_limit("gpt-4o", available_tokens=500)
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "DEFERRED"
    assert "Quota exceeded" in decision.commentary


@pytest.mark.asyncio
async def test_deliberate_deferred_rpm_limit(poseidon):
    # Deferred: RPM limit reached
    poseidon.set_model_limit("gpt-4o", rpm_limit=0)
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "DEFERRED"
    assert "Rate limited" in decision.commentary


@pytest.mark.asyncio
async def test_deliberate_under_heavy_load(poseidon):
    # APPROVED but under high load (token usage > 70% or RPM usage > 70%)
    poseidon.set_model_limit("gpt-4o", available_tokens=1000, rpm_limit=10)
    
    # Consumed tokens ratio: 750 / 1000 = 75% (> 70%)
    poseidon.models["gpt-4o"]["consumed_tokens"] = 750
    
    prop = make_proposal("gpt-4o", tokens=100)
    decision = await poseidon.deliberate(prop)
    
    assert decision.decision == "APPROVED"
    assert "APPROVED under load" in decision.commentary
    assert "context_recommendation" in prop.decree.content.metadata
    recommendation = prop.decree.content.metadata["context_recommendation"]
    assert recommendation["temperature"] == 0.1
    assert recommendation["max_tokens"] == 500


def test_api_limits_get_and_post(client):
    # GET limits
    resp = client.get("/pantheon/poseidon/limits")
    assert resp.status_code == 200
    body = resp.json()
    assert "providers" in body
    assert "models" in body
    assert body["providers"]["openai"] == "online"
    assert "gpt-4o" in body["models"]

    # POST limits
    post_data = {
        "model": "gpt-4o",
        "available_tokens": 50000,
        "rpm_limit": 50
    }
    resp = client.post("/pantheon/poseidon/limits", json=post_data)
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "message": "Limits updated for model gpt-4o"}

    # GET limits again to verify update
    resp = client.get("/pantheon/poseidon/limits")
    body = resp.json()
    assert body["models"]["gpt-4o"]["available_tokens"] == 50000
    assert body["models"]["gpt-4o"]["rpm_limit"] == 50


def test_api_usage_get(client):
    # GET usage
    resp = client.get("/pantheon/poseidon/usage")
    assert resp.status_code == 200
    body = resp.json()
    assert "providers" in body
    assert "usage" in body
    assert "gpt-4o" in body["usage"]
    assert "consumed_tokens" in body["usage"]["gpt-4o"]
    assert "current_rpm" in body["usage"]["gpt-4o"]


def test_pantheon_cosigning():
    pantheon = Pantheon()
    assert "MEMORY_MUTATION" in pantheon._cosign_matrix
    assert pantheon._cosign_matrix["MEMORY_MUTATION"] == ["poseidon"]
