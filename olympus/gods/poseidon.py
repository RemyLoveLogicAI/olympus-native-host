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
    """
    Poseidon — Supervisor god for context limits and usage telemetry.
    Sovereign of the Streams.
    """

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
        """Return dict of providers and models."""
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
        """Update model limits dynamically."""
        if model in self.models:
            if available_tokens is not None:
                self.models[model]["available_tokens"] = available_tokens
            if rpm_limit is not None:
                self.models[model]["rpm_limit"] = rpm_limit

    def set_provider_status(self, provider: str, status: str) -> None:
        """Update provider status dynamically."""
        if provider in self.providers:
            self.providers[provider] = status

    def get_usage(self) -> dict[str, Any]:
        """Return dict of providers and model usage statistics."""
        return {
            "providers": self.providers,
            "usage": self.models,
        }

    # ── Deliberation ─────────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Evaluate proposals based on resource/token constraints.
        Stance: "Will this request drown the context? Are the provider streams healthy?"
        """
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
                return self._veto(proposal, f"Vetoed: provider '{prov}' for model '{model}' is currently 'offline'.")
        elif provider:
            if self.providers.get(provider) != "online":
                return self._veto(proposal, f"Vetoed: provider '{provider}' is currently 'offline'.")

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
                    f"Deferred: Quota exceeded / token limit exceeded for model '{model}'. "
                    f"Requested: {requested_tokens}, Consumed: {cons}, Available: {avail}."
                )

            if curr_rpm >= rpm_lim:
                return self._defer(
                    proposal,
                    f"Deferred: Rate limited - RPM limit reached for model '{model}'. "
                    f"Current RPM: {curr_rpm}, Limit: {rpm_lim}."
                )
                
            # Fluid context adjuster recommendations
            token_ratio = cons / avail if avail > 0 else 0
            rpm_ratio = curr_rpm / rpm_lim if rpm_lim > 0 else 0
            
            commentary = f"Poseidon APPROVED proposal targeting '{model}'."
            
            if token_ratio > 0.7 or rpm_ratio > 0.7:
                commentary += " APPROVED under load - Recommend scaling down temperature or reducing max tokens under heavy load."
                if decree.content.metadata is None:
                    decree.content.metadata = {}
                decree.content.metadata["context_recommendation"] = {
                    "temperature": 0.1,
                    "max_tokens": 500
                }
            
            # Increment tracking upon approval
            model_info["consumed_tokens"] += requested_tokens
            model_info["current_rpm"] += 1
            
            return self._approve(proposal, commentary)
            
        else:
            # If no model/provider specified, default approve
            return self._approve(proposal, "Poseidon APPROVED proposal (no specific model/provider constraints to evaluate).")

    # ── Veto Helper ──────────────────────────────────────────────────────────

    def _veto(self, proposal: MortalProposal, commentary: str) -> GodDecision:
        """Helper to veto a proposal."""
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
        """Reuse the standard StateGraph builder from StandardGodContract."""
        return super().build_graph()
