# Original User Request

## Initial Request — 2026-06-21T05:05:43-07:00

You are running as the Codebase Implementer subagent. Your task is to implement the Poseidon god contract, update the configs, adjust the tests, create Poseidon unit tests, and run the verification script.

Please use `write_to_file`, `replace_file_content`, `run_command`, etc. to execute the following changes. Do NOT delegate this further. Work directly in the codebase.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Steps to perform:

1. Create `olympus/gods/poseidon.py` implementing `StandardGodContract` with the following content:
```python
from __future__ import annotations

import time
from typing import Any, Optional

from olympus.gods.base import (
    StandardGodContract,
    MortalProposal,
    GodDecision,
    LANGGRAPH_AVAILABLE,
    END,
    StateGraph,
    MemorySaver,
    GodState,
)
from olympus.decree import (
    Decree,
    DecreeState,
    DomainGodReview,
)

class PoseidonGraph(StandardGodContract):
    \"\"\"
    Poseidon — Supervisor god for context limits and usage telemetry.
    Sovereign of the Streams.
    \"\"\"

    god_id = "poseidon"
    god_name = "Poseidon"
    sigil = "🔱"

    def __init__(self) -> None:
        # In-memory registry of LLM providers and models
        self.providers = {
            "gemini": "online",
            "openai": "online",
            "anthropic": "online",
        }
        self.models = {
            "gemini-1.5-pro": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "gemini-1.5-flash": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "gpt-4o": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "gpt-4-turbo": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "claude-3-5-sonnet": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "claude-3-haiku": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
            "claude-3-opus": {
                "available_tokens": 1000000,
                "consumed_tokens": 0,
                "rpm_limit": 100,
                "current_rpm": 0,
                "time_limit_window": 60,
            },
        }
        super().__init__()

    # ── Getters and Setters ──────────────────────────────────────────────────

    def get_limits(self) -> dict[str, Any]:
        \"\"\"Return dict of providers and models.\"\"\"
        return {
            "providers": self.providers,
            "models": self.models,
        }

    def set_model_limit(
        self,
        model: str,
        available_tokens: Optional[int] = None,
        rpm_limit: Optional[int] = None,
    ) -> None:
        \"\"\"Update model limits dynamically.\"\"\"
        if model in self.models:
            if available_tokens is not None:
                self.models[model]["available_tokens"] = available_tokens
            if rpm_limit is not None:
                self.models[model]["rpm_limit"] = rpm_limit

    def set_provider_status(self, provider: str, status: str) -> None:
        \"\"\"Update provider status dynamically.\"\"\"
        if provider in self.providers:
            self.providers[provider] = status

    # ── Deliberation ─────────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        \"\"\"
        Evaluate proposals based on resource/token constraints.
        Stance: "Will this request drown the context? Are the provider streams healthy?"
        \"\"\"
        decree = proposal.decree
        metadata = decree.content.metadata or {}
        
        # Check metadata of the proposal or proposal content for model or provider
        model = metadata.get("model")
        provider = metadata.get("provider")
        
        # Check if the proposal content contains mentions if not in metadata
        if not model and decree.content.body:
            body = decree.content.body
            for m in self.models:
                if m in body:
                    model = m
                    break
        
        # Mapping model to provider
        model_to_provider = {
            "gemini-1.5-pro": "gemini",
            "gemini-1.5-flash": "gemini",
            "gpt-4o": "openai",
            "gpt-4-turbo": "openai",
            "claude-3-5-sonnet": "anthropic",
            "claude-3-haiku": "anthropic",
            "claude-3-opus": "anthropic",
        }

        # Check if model is requested and validate
        if model:
            if model not in self.models:
                return self._veto(proposal, f"Vetoed: model '{model}' is not registered.")
            
            prov = model_to_provider.get(model)
            if prov and self.providers.get(prov) != "online":
                return self._veto(proposal, f"Vetoed: provider '{prov}' for model '{model}' is offline.")
        elif provider:
            if self.providers.get(provider) != "online":
                return self._veto(proposal, f"Vetoed: provider '{provider}' is offline.")

        # Get token limit and RPM info
        requested_tokens = int(metadata.get("requested_tokens") or metadata.get("tokens") or 0)
        
        # Apply checks if model is identified
        if model:
            model_info = self.models[model]
            avail = model_info["available_tokens"]
            cons = model_info["consumed_tokens"]
            rpm_lim = model_info["rpm_limit"]
            curr_rpm = model_info["current_rpm"]

            # Check token consumption and RPM
            if cons + requested_tokens > avail:
                return self._defer(
                    proposal,
                    f"Deferred: token limit exceeded for model '{model}'. "
                    f"Requested: {requested_tokens}, Consumed: {cons}, Available: {avail}."
                )

            if curr_rpm >= rpm_lim:
                return self._defer(
                    proposal,
                    f"Deferred: RPM limit reached for model '{model}'. "
                    f"Current RPM: {curr_rpm}, Limit: {rpm_lim}."
                )
                
            # Fluid context adjuster recommendations
            token_ratio = cons / avail if avail > 0 else 0
            rpm_ratio = curr_rpm / rpm_lim if rpm_lim > 0 else 0
            
            commentary = f"Poseidon approved proposal targeting '{model}'."
            
            if token_ratio > 0.7 or rpm_ratio > 0.7:
                commentary += " Recommend scaling down temperature or reducing max tokens under heavy load."
                if decree.content.metadata is None:
                    decree.content.metadata = {}
                decree.content.metadata["context_recommendation"] = {
                    "temperature": 0.2,
                    "max_tokens_reduction": "50%"
                }
            
            # Increment tracking upon approval
            model_info["consumed_tokens"] += requested_tokens
            model_info["current_rpm"] += 1
            
            return self._approve(proposal, commentary)
            
        else:
            # If no model/provider specified, default approve
            return self._approve(proposal, "Poseidon approved proposal (no specific model/provider constraints to evaluate).")

    # ── Veto Helper ──────────────────────────────────────────────────────────

    def _veto(self, proposal: MortalProposal, commentary: str) -> GodDecision:
        \"\"\"Helper to veto a proposal.\"\"\"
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

    # ── LangGraph builder ─────────────────────────────────────────────────────

    def build_graph(self) -> Any:
        \"\"\"Reuse the standard StateGraph builder from StandardGodContract.\"\"\"
        return super().build_graph()
```

2. Register PoseidonGraph in `olympus/gods/__init__.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Add `"PoseidonGraph"` to `__all__`.

3. Update `olympus/gods/base.py`:
   - Add `"poseidon": DivineEmphasis("poseidon", 50, 0.4, 0.55, 0.5)` under `GOD_DEFAULT_EMPHASIS`.

4. Update `olympus/pantheon.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Instantiate `self.poseidon = PoseidonGraph()` in the `Pantheon` constructor.
   - Register it in `self._gods["poseidon"] = self.poseidon`.
   - Update the co-sign matrix `_cosign_matrix` to require `poseidon` co-signing for any proposal type related to memory or resource reallocation: `"MEMORY_MUTATION": ["poseidon"]`.

5. Update `olympus/boot.py`:
   - Add `("poseidon", "Poseidon", "🔱", "#5E81AC")` to `GOD_SUMMON_ORDER`.
   - In `node_ready`, change `print(f"  Gods online: {len(state.gods_online)}/9")` to `print(f"  Gods online: {len(state.gods_online)}/10")`.
   - In `__main__`, change `print(f"  Gods: {len(final_state.gods_online)}/9 online")` to `print(f"  Gods: {len(final_state.gods_online)}/10 online")`.

6. Update test files to expect 10 gods:
   - `olympus/tests/conftest.py`: Import `PoseidonGraph`, add `poseidon` fixture, add `poseidon` to the `all_gods` fixture parameters list and dict, and update docstrings referencing "9 gods" to "10 gods".
   - `olympus/tests/test_api_endpoints.py`: Update assertions checking for length of gods or emphasis from 9 to 10.
   - `olympus/tests/test_boot_lifecycle.py`: Update assertions checking for `GOD_SUMMON_ORDER` length, duplicate checks, and boot sequence results to expect 10 gods.
   - `olympus/tests/test_hera_invariant.py`: Update lists of domain gods to include `"poseidon"`.

7. Create `olympus/tests/test_poseidon.py` with comprehensive unit tests for `PoseidonGraph` deliberate logic, getters, setters, limits, provider status, and recommendations.

8. Run verification tests:
   - `python -m pytest olympus/tests`
   - `bash scripts/flow-verify.sh fast`
