# Original User Request

## 2026-06-21T05:00:20-07:00

You are the Poseidon Core Implementer. Your task is to perform the code implementation, configuration, and verification steps to register and integrate Poseidon as the 10th god in the Olympus Pantheon.

Please use the designs and diffs in `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/explorer_poseidon/findings.md` to guide your implementation.

Exact steps to perform:
1. Create the file `olympus/gods/poseidon.py` containing the `PoseidonGraph` and load adjuster logic defined in `findings.md`. Ensure that PoseidonGraph subclasses StandardGodContract.
2. Register `PoseidonGraph` in `olympus/gods/__init__.py`.
3. Update `olympus/gods/base.py` to add `poseidon` to `GOD_DEFAULT_EMPHASIS` with:
   `"poseidon": DivineEmphasis("poseidon", 60, 0.3, 0.60, 0.6)`
4. Update `olympus/pantheon.yaml` to register Poseidon under gods.
5. Update `olympus/pantheon.py` to import PoseidonGraph, instantiate it in Pantheon, register it in `self._gods`, and update the co-sign matrix `_cosign_matrix` to require `"MEMORY_MUTATION": ["poseidon"]`.
6. Update `olympus/boot.py` to add poseidon to `GOD_SUMMON_ORDER` and update any count logs/prints from 9 to 10.
7. Update `olympus/api.py` to implement:
   - GET and POST `/pantheon/poseidon/limits` endpoints.
   - GET `/pantheon/poseidon/usage` endpoint.
   Make sure they are wired to Poseidon's registry and telemetry checks.
8. Update test files (`conftest.py`, `test_api_endpoints.py`, `test_boot_lifecycle.py`, and `test_hera_invariant.py` if needed) to expect 10 gods instead of 9.
9. Create `olympus/tests/test_poseidon.py` containing unit tests covering:
   - Poseidon deliberate logic (`deliberate()`) returning APPROVED under quota, DEFERRED when rate-limited/high load, and VETOED for invalid model/provider or offline status.
   - Limits configuration (getting and setting limits via the new endpoints).
   - Usage telemetry retrieval.
   - Pantheon integration (verifying Poseidon is in the council).
10. Run the test suite: `python -m pytest olympus/tests`.
11. Write a handoff report at `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/worker_poseidon_impl/handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Once completed, write your handoff and send a message back to the orchestrator (conversation ID: 4af19dd5-7aa8-4116-b789-0ecfd2f5d5c6).

## 2026-06-21T12:02:02Z

Your role is: Codebase Worker. You must perform the following tasks precisely, run verification commands, and report back when all tests pass.

Here are the task details:
1. Create the file `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/poseidon.py` with this exact content:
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

2. Register `PoseidonGraph` in `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/__init__.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Add `"PoseidonGraph"` to `__all__`.

3. Update `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/gods/base.py` to add `poseidon` to `GOD_DEFAULT_EMPHASIS`:
   `"poseidon": DivineEmphasis("poseidon", 50, 0.4, 0.55, 0.5)`

4. Update `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/pantheon.yaml` to register Poseidon under `gods` using this YAML block:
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

5. Update `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/pantheon.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Instantiate `self.poseidon = PoseidonGraph()` in constructor.
   - Register it in `self._gods["poseidon"] = self.poseidon`.
   - Update `self._cosign_matrix` to require `poseidon` co-signing for any proposal type related to memory or resource reallocation: `"MEMORY_MUTATION": ["poseidon"]`.

6. Update `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/boot.py`:
   - Add `("poseidon", "Poseidon", "🔱", "#5E81AC")` to `GOD_SUMMON_ORDER`.
   - Update print statements or logs mentioning "/9" to "/10" (Lines 214 and 272).

7. Update `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/api.py` to add endpoints before `if __name__ == "__main__":` block. Make sure to import `Optional` from typing if not imported:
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

8. Update test files to expect 10 gods instead of 9:
   - `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/tests/conftest.py`: Add `poseidon` fixture, update docstrings, add it to `all_gods` fixture dict, and import `PoseidonGraph`.
   - `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/tests/test_api_endpoints.py`: Update assertions from 9 to 10.
   - `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/tests/test_boot_lifecycle.py`: Update assertions from 9 to 10.
   - `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/tests/test_hera_invariant.py`: Update comment/list to 10 council domains and add `"poseidon"` to the `domains` list.

9. Create `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/olympus/tests/test_poseidon.py` with tests for:
   - deliberate logic (approved, vetoed unregistered, vetoed offline, deferred token limit, deferred rpm limit, fluid context adjustment).
   - API endpoints (`/pantheon/poseidon/limits`, `/pantheon/poseidon/usage`).
   - Pantheon co-signing matrix check.

10. Run the test suite:
    `python -m pytest olympus/tests`
    `bash scripts/flow-verify.sh fast`
    Ensure all tests pass.

11. Write a handoff report at `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/worker_poseidon_impl/handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Please report back when all files have been written, all tests pass, and the handoff report is created in `.agents/worker_poseidon_impl/handoff.md`. Include the test output in your response.

