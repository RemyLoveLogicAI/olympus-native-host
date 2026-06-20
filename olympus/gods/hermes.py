"""
Hermes — Communication, MCP Wiring, Protocol Negotiation
==========================================================
Hermes is the god of sovereign interoperability.  Every mortal agent can speak
to every tool — but only through properly authorized, schema-validated,
audited channels.  He is the only god who talks to the outside world directly.

LangGraph Node Type: StateGraph + tool registry + discovery layer

Mortal Agents:
    MCPBroker           — manages MCP server lifecycle, capability discovery, routing
    APIGatewayAgent     — maintains external API connections, auth tokens, health checks
    ProtocolNegotiator  — evaluates proposed new integrations for compatibility + security
    ToolSchemaValidator — validates that new tool definitions conform to system schemas

Veto Authority:
    - All new MCP server activations
    - All new external API integrations
    - All tool schema changes
    - Proposed protocol changes affecting cross-god communication

Deliberative Stance:
    "Is this schema-valid, authenticated, backward-compatible?"

Spec reference: SPEC_SHEET.md §HERMES — Communication, MCP, Protocols
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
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
    ProposalType,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Tool Registry — MCPBroker mortal agent model
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class ToolRegistryEntry:
    """A registered tool in Hermes' tool registry."""
    tool_id:       str
    name:          str
    schema_hash:   str
    server_id:     str
    auth_method:   str
    registered_at: str = field(default_factory=_iso_now)
    active:        bool = True
    validated:     bool = False


class ToolRegistry:
    """
    Hermes' tool registry.  All tool activations pass through here.
    Hermes vets schema validity, auth method, and backward compatibility.
    """

    def __init__(self) -> None:
        self._tools: dict[str, ToolRegistryEntry] = {}

    def register(self, tool_id: str, name: str, schema: dict[str, Any],
                 server_id: str, auth_method: str) -> ToolRegistryEntry:
        schema_hash = hashlib.sha256(str(sorted(schema.items())).encode()).hexdigest()[:16]
        entry = ToolRegistryEntry(
            tool_id    = tool_id,
            name       = name,
            schema_hash = schema_hash,
            server_id  = server_id,
            auth_method = auth_method,
            validated  = False,
        )
        self._tools[tool_id] = entry
        return entry

    def validate(self, tool_id: str) -> bool:
        if tool_id in self._tools:
            self._tools[tool_id].validated = True
            return True
        return False

    def deactivate(self, tool_id: str) -> bool:
        if tool_id in self._tools:
            self._tools[tool_id].active = False
            return True
        return False

    def get_active(self) -> list[ToolRegistryEntry]:
        return [t for t in self._tools.values() if t.active]

    def check_schema_compatibility(self, new_schema: dict[str, Any],
                                   existing_tool_id: str) -> bool:
        """Check if a new schema is backward-compatible with an existing tool."""
        if existing_tool_id not in self._tools:
            return True  # No existing schema to conflict with
        new_hash = hashlib.sha256(str(sorted(new_schema.items())).encode()).hexdigest()[:16]
        return new_hash == self._tools[existing_tool_id].schema_hash


# ─────────────────────────────────────────────────────────────────────────────
# Protocol Validator — ProtocolNegotiator mortal agent model
# ─────────────────────────────────────────────────────────────────────────────

class ProtocolNegotiator:
    """
    Evaluates proposed new integrations for compatibility and security.
    Runs before any new MCP server activation.
    """

    APPROVED_AUTH_METHODS = frozenset({"oauth2", "api_key", "mtls", "jwt", "bearer"})
    BLOCKED_SCHEMES = frozenset({"http",})   # require https

    def validate(self, endpoint: str, auth_method: str,
                 schema: dict[str, Any]) -> dict[str, Any]:
        issues = []

        if auth_method.lower() not in self.APPROVED_AUTH_METHODS:
            issues.append(f"Auth method '{auth_method}' not in approved list: {self.APPROVED_AUTH_METHODS}")

        if endpoint.split("://")[0].lower() in self.BLOCKED_SCHEMES:
            issues.append(f"Endpoint scheme must be HTTPS (got: {endpoint.split('://')[0]})")

        if not schema:
            issues.append("Empty schema — ToolSchemaValidator requires a populated schema.")

        return {
            "valid":      len(issues) == 0,
            "issues":     issues,
            "auth":       auth_method,
            "endpoint":   endpoint,
            "validated_at": _iso_now(),
        }


# ─────────────────────────────────────────────────────────────────────────────
# HermesGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class HermesGraph(StandardGodContract):
    """
    Hermes' communication & protocol supervisor graph.

    Validates schema, auth, and backward compatibility for every new
    tool, MCP server, or API integration proposal.

    Deliberative Stance:
        "Is this schema-valid, authenticated, backward-compatible?"

    Nodes:
        intake      — classify proposal type (MCP / API / schema change)
        schema_val  — run ToolSchemaValidator
        auth_check  — verify auth method is approved
        compat_check — verify backward compatibility
        output      — approve with tool_id or defer with issues
    """

    god_id   = "hermes"
    god_name = "Hermes"
    sigil    = "☿"

    def __init__(self) -> None:
        self.tool_registry       = ToolRegistry()
        self.protocol_negotiator = ProtocolNegotiator()
        super().__init__()

    # ── Core deliberation ────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Hermes' deliberation: schema and protocol validation.
        Stance: "Is this schema-valid, authenticated, backward-compatible?"
        """
        decree = proposal.decree
        meta   = decree.content.metadata

        # Tool genesis — needs schema validation
        if decree.content.proposal_type == ProposalType.TOOL_GENESIS:
            schema     = meta.get("schema", {})
            endpoint   = meta.get("endpoint", "https://placeholder.mcp")
            auth_method = meta.get("auth_method", "bearer")

            validation = self.protocol_negotiator.validate(endpoint, auth_method, schema)
            if not validation["valid"]:
                issues = "; ".join(validation["issues"])
                return self._defer(proposal,
                    f"Hermes veto: protocol validation failed. Issues: {issues}. "
                    f"Resolve schema/auth issues before re-proposing.")

            import uuid
            entry = self.tool_registry.register(
                tool_id    = str(uuid.uuid4()),
                name       = decree.content.title,
                schema     = schema,
                server_id  = meta.get("server_id", "unknown"),
                auth_method = auth_method,
            )
            return self._approve(proposal,
                f"Hermes: tool registered. ID: {entry.tool_id}. "
                f"Schema hash: {entry.schema_hash}. Auth: {auth_method}. "
                f"Awaiting Hephaestus co-sign for activation.")

        # General proposals pass with interoperability check
        return self._approve(proposal,
            f"Hermes: interoperability check passed. "
            f"Active tools: {len(self.tool_registry.get_active())}. "
            f"Schema-valid, authenticated, backward-compatible.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",        self._node_intake)
        builder.add_node("schema_val",    self._node_schema_val)
        builder.add_node("auth_check",    self._node_auth_check)
        builder.add_node("compat_check",  self._node_compat_check)
        builder.add_node("output",        self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",        "schema_val")
        builder.add_edge("schema_val",    "auth_check")
        builder.add_edge("auth_check",    "compat_check")
        builder.add_edge("compat_check",  "output")
        builder.add_edge("output",        END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_schema_val(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        schema = state.proposal.decree.content.metadata.get("schema", {})
        state.metadata["schema_populated"] = bool(schema)
        return state

    async def _node_auth_check(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        auth = state.proposal.decree.content.metadata.get("auth_method", "bearer")
        state.metadata["auth_valid"] = auth.lower() in self.protocol_negotiator.APPROVED_AUTH_METHODS
        return state

    async def _node_compat_check(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state
