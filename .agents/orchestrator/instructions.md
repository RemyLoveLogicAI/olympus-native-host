# Poseidon Implementation Instructions

Please execute the following steps exactly:

## 1. Create olympus/gods/poseidon.py
Write the file `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/poseidon.py` with this content:
```python
"""
Poseidon — Context Management, Provider Telemetry, & Rate Limits
================================================================
Poseidon is the god of streams and boundaries. He monitors active context windows,
RPM/TPM rate limits, and provider health, recommending adaptive truncation strategies
under load.

LangGraph Node Type: StateGraph + provider health tracker + context size engine
"""

from __future__ import annotations

import time
from typing import Any, Optional

from olympus.gods.base import (
    StandardGodContract,
    GodState,
    MortalProposal,
    GodDecision,
)
from olympus.decree import DecreeState, DomainGodReview


class PoseidonGraph(StandardGodContract):
    """
    Poseidon's context and telemetry supervisor graph.
    """

    god_id = "poseidon"
    god_name = "Poseidon"
    sigil = "🔱"

    def __init__(self) -> None:
        self.providers = {
            "gemini": "online",
            "openai": "online",
            "anthropic": "online"
        }
        
        self.models = {
            "gemini-1.5-pro": {
                "provider": "gemini",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "gemini-1.5-flash": {
                "provider": "gemini",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "gpt-4o": {
                "provider": "openai",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "gpt-4-turbo": {
                "provider": "openai",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "claude-3-5-sonnet": {
                "provider": "anthropic",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "claude-3-haiku": {
                "provider": "anthropic",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
            "claude-3-opus": {
                "provider": "anthropic",
                "available_tokens": 100000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "window_start": time.time(),
            },
        }
        super().__init__()

    def _update_rpm_window(self, model: str) -> None:
        if model in self.models:
            model_data = self.models[model]
            now = time.time()
            if now - model_data["window_start"] > 60:
                model_data["current_rpm"] = 0
                model_data["window_start"] = now

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        decree = proposal.decree
        metadata = decree.content.metadata or {}
        model = metadata.get("model", "gpt-4o")

        if model not in self.models:
            return self._veto(proposal, f"Model '{model}' is not registered under Poseidon's oversight.")

        model_data = self.models[model]
        provider = model_data["provider"]
        provider_status = self.providers.get(provider, "offline")

        if provider_status != "online":
            return self._veto(proposal, f"Provider '{provider}' is currently '{provider_status}'.")

        # Update the RPM window
        self._update_rpm_window(model)

        # Check RPM limits
        if model_data["current_rpm"] >= model_data["rpm_limit"]:
            return self._defer(proposal, f"Rate limited: RPM limit of {model_data['rpm_limit']} reached for model '{model}'.")

        # Get token details
        requested_tokens = metadata.get("tokens") or metadata.get("requested_tokens") or 1000
        if model_data["consumed_tokens"] + requested_tokens > model_data["available_tokens"]:
            return self._defer(proposal, f"Quota exceeded: Token limit of {model_data['available_tokens']} would be exceeded by {requested_tokens} tokens for model '{model}'.")

        # Calculate ratios
        token_ratio = model_data["consumed_tokens"] / model_data["available_tokens"] if model_data["available_tokens"] > 0 else 0.0
        rpm_ratio = model_data["current_rpm"] / model_data["rpm_limit"] if model_data["rpm_limit"] > 0 else 0.0

        # Adjust context under heavy load (when token consumption > 70% or RPM window > 70%)
        if token_ratio > 0.7 or rpm_ratio > 0.7:
            # recommend modified settings
            decree.content.metadata["context_recommendation"] = {
                "temperature": 0.1,
                "max_tokens": 500,
                "reason": "Token consumption or RPM occupancy exceeds 70% limit."
            }
            commentary = f"APPROVED under load with context adjustment. Token usage: {token_ratio:.1%}, RPM usage: {rpm_ratio:.1%}. Recommend temperature=0.1, max_tokens=500."
        else:
            commentary = f"APPROVED. Token usage: {token_ratio:.1%}, RPM usage: {rpm_ratio:.1%}."

        # Increment usage
        model_data["current_rpm"] += 1
        model_data["consumed_tokens"] += requested_tokens

        return self._approve(proposal, commentary)

    def _veto(self, proposal: MortalProposal, commentary: str) -> GodDecision:
        proposal.decree.domain_god_review = DomainGodReview(
            god=self.god_id,
            decision="VETOED",
            commentary=commentary,
        )
        proposal.decree.state = DecreeState.VETOED
        proposal.decree.dissent_log = commentary
        proposal.decree.dissenting_god = self.god_id
        return GodDecision(
            decree=proposal.decree,
            decision="VETOED",
            commentary=commentary,
            god=self.god_id,
        )

    def get_limits(self) -> dict:
        return {
            "providers": self.providers,
            "models": {
                m: {
                    "available_tokens": d["available_tokens"],
                    "rpm_limit": d["rpm_limit"]
                }
                for m, d in self.models.items()
            }
        }

    def set_model_limit(self, model: str, available_tokens: Optional[int] = None, rpm_limit: Optional[int] = None) -> None:
        if model in self.models:
            if available_tokens is not None:
                self.models[model]["available_tokens"] = available_tokens
            if rpm_limit is not None:
                self.models[model]["rpm_limit"] = rpm_limit

    def set_provider_status(self, provider: str, status: str) -> None:
        if provider in self.providers:
            self.providers[provider] = status

    def get_usage(self) -> dict:
        for m in self.models:
            self._update_rpm_window(m)
        return {
            "providers": self.providers,
            "usage": {
                m: {
                    "available_tokens": d["available_tokens"],
                    "consumed_tokens": d["consumed_tokens"],
                    "rpm_limit": d["rpm_limit"],
                    "current_rpm": d["current_rpm"]
                }
                for m, d in self.models.items()
            }
        }
```

## 2. Register PoseidonGraph in olympus/gods/__init__.py
Modify `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/__init__.py`:
- Import `PoseidonGraph` from `olympus.gods.poseidon`.
- Add `"PoseidonGraph"` to `__all__`.

## 3. Update olympus/gods/base.py
Add `"poseidon": DivineEmphasis("poseidon", 50, 0.4, 0.55, 0.5)` to `GOD_DEFAULT_EMPHASIS` dict in `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/base.py`.

## 4. Update olympus/pantheon.yaml
Add Poseidon under `gods` block in `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/pantheon.yaml`:
```yaml
  - id: poseidon
    name: Poseidon
    epithet: Sovereign of the Streams
    domain: resource_management
    surface: telemetry_dashboard
    color: "#5E81AC"
    sigil: "🔱"
    temperature: 0.4
    emphasis: 5
    responsibilities:
      - Track model context limits and usage telemetry
      - Monitor provider health, latency, and RPM/TPM rate limits
      - Recommend context size adjustments under high system load
    contract:
      input: ["telemetry_metric", "rate_limit_alert", "load_signal"]
      output: ["context_recommendation", "provider_status_update"]
      veto_power: true
      quorum_required: false
```

## 5. Update olympus/pantheon.py
- Import `PoseidonGraph` from `olympus.gods.poseidon`.
- Instantiate `self.poseidon = PoseidonGraph()` in constructor.
- Register it in `self._gods["poseidon"] = self.poseidon`.
- Add `"MEMORY_MUTATION": ["poseidon"]` to `self._cosign_matrix`.

## 6. Update olympus/boot.py
- Add `("poseidon", "Poseidon", "🔱", "#5E81AC")` to `GOD_SUMMON_ORDER`.
- Update print statements or logs mentioning "/9" to "/10" (specifically lines 214 and 272).

## 7. Update olympus/api.py
Add endpoints and Pydantic models before `if __name__ == "__main__":` block:
```python
class PoseidonLimitRequest(BaseModel):
    model: str
    available_tokens: Optional[int] = None
    rpm_limit: Optional[int] = None

@app.get("/pantheon/poseidon/limits")
def get_poseidon_limits() -> dict:
    p = get_pantheon()
    return p.poseidon.get_limits()

@app.post("/pantheon/poseidon/limits")
def set_poseidon_limits(req: PoseidonLimitRequest) -> dict:
    p = get_pantheon()
    p.poseidon.set_model_limit(req.model, req.available_tokens, req.rpm_limit)
    return {"status": "ok", "message": f"Limits updated for model {req.model}"}

@app.get("/pantheon/poseidon/usage")
def get_poseidon_usage() -> dict:
    p = get_pantheon()
    return p.poseidon.get_usage()
```

## 8. Update test files to expect 10 gods instead of 9
- `olympus/tests/conftest.py`: Import `PoseidonGraph`, add `poseidon` fixture, add it to `all_gods` fixture dict, update docstrings.
- `olympus/tests/test_api_endpoints.py`: Update assertions checking count or len to 10.
- `olympus/tests/test_boot_lifecycle.py`: Update assertions checking summon order count, gods_online count, and set count to 10.
- `olympus/tests/test_hera_invariant.py`: Update comments/len checks and add `"poseidon"` to the `domains` list on line 157.

## 9. Create olympus/tests/test_poseidon.py
Write a new test file with this content:
```python
import pytest
from fastapi.testclient import TestClient
from olympus.api import app, get_pantheon
from olympus.gods.poseidon import PoseidonGraph
from olympus.decree import Decree, DecreeContent, ProposalType, DecreeState, ProposalOrigin
from olympus.gods.base import MortalProposal, GodDecision

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def poseidon_instance():
    return PoseidonGraph()

@pytest.mark.asyncio
async def test_poseidon_deliberate_approved(poseidon_instance):
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "gpt-4o", "tokens": 500})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "APPROVED"
    assert "APPROVED" in decision.commentary
    assert poseidon_instance.models["gpt-4o"]["consumed_tokens"] == 500
    assert poseidon_instance.models["gpt-4o"]["current_rpm"] == 1

@pytest.mark.asyncio
async def test_poseidon_deliberate_veto_unregistered(poseidon_instance):
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "unregistered-model"})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "VETOED"
    assert decree.state == DecreeState.VETOED

@pytest.mark.asyncio
async def test_poseidon_deliberate_veto_offline(poseidon_instance):
    poseidon_instance.set_provider_status("openai", "offline")
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "gpt-4o"})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "VETOED"
    assert decree.state == DecreeState.VETOED

@pytest.mark.asyncio
async def test_poseidon_deliberate_deferred_token_limit(poseidon_instance):
    poseidon_instance.set_model_limit("gpt-4o", available_tokens=1000)
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "gpt-4o", "tokens": 2000})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "DEFERRED"
    assert decree.state == DecreeState.DEFERRED

@pytest.mark.asyncio
async def test_poseidon_deliberate_deferred_rpm_limit(poseidon_instance):
    poseidon_instance.set_model_limit("gpt-4o", rpm_limit=0)
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "gpt-4o"})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "DEFERRED"
    assert decree.state == DecreeState.DEFERRED

@pytest.mark.asyncio
async def test_poseidon_fluid_context_adjustment(poseidon_instance):
    poseidon_instance.set_model_limit("gpt-4o", available_tokens=1000)
    poseidon_instance.models["gpt-4o"]["consumed_tokens"] = 800
    decree = Decree(
        proposal_origin=ProposalOrigin(mortal_agent_id="test-agent", god_domain="poseidon"),
        content=DecreeContent(title="Test", body="Test", metadata={"model": "gpt-4o", "tokens": 100})
    )
    proposal = MortalProposal(
        proposal_id="test-prop",
        originating_agent="test-agent",
        target_god="poseidon",
        decree=decree,
        confidence=0.8
    )
    decision = await poseidon_instance.deliberate(proposal)
    assert decision.decision == "APPROVED"
    assert "context_recommendation" in decree.content.metadata
    assert decree.content.metadata["context_recommendation"]["temperature"] == 0.1
    assert decree.content.metadata["context_recommendation"]["max_tokens"] == 500

def test_api_endpoints(client):
    # GET limits
    resp = client.get("/pantheon/poseidon/limits")
    assert resp.status_code == 200
    body = resp.json()
    assert "providers" in body
    assert "models" in body
    assert body["providers"]["openai"] == "online"
    assert body["models"]["gpt-4o"]["available_tokens"] == 100000

    # POST limits
    resp = client.post("/pantheon/poseidon/limits", json={
        "model": "gpt-4o",
        "available_tokens": 50000,
        "rpm_limit": 50
    })
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    # Verify limits updated
    resp = client.get("/pantheon/poseidon/limits")
    assert resp.json()["models"]["gpt-4o"]["available_tokens"] == 50000
    assert resp.json()["models"]["gpt-4o"]["rpm_limit"] == 50

    # GET usage
    resp = client.get("/pantheon/poseidon/usage")
    assert resp.status_code == 200
    usage_body = resp.json()
    assert "providers" in usage_body
    assert "usage" in usage_body
    assert usage_body["usage"]["gpt-4o"]["available_tokens"] == 50000

def test_pantheon_cosign_matrix():
    pantheon = get_pantheon()
    assert "MEMORY_MUTATION" in pantheon._cosign_matrix
    assert "poseidon" in pantheon._cosign_matrix["MEMORY_MUTATION"]
```

## 10. Verification
Run:
- `python -m pytest olympus/tests`
- `bash scripts/flow-verify.sh fast`
Verify that 290+ tests pass with no failures.

## 11. Handoff
Write a handoff report at `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/worker_poseidon_impl/handoff.md`.
