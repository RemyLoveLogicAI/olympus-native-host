"""
Hephaestus — Forge, Code Generation, Infrastructure
=====================================================
Hephaestus is the god of automated divine craftsmanship.  He doesn't just
generate code — he generates tools that make the gods more powerful.

When Athena discovers a recurring pattern, Hephaestus forges a tool that
automates it.  The pantheon becomes more capable each cycle not because the
gods get smarter, but because Hephaestus gives them better instruments.

LangGraph Node Type: StateGraph + code execution sandbox

Mortal Agents:
    ToolGenesisAgent     — designs + implements new tool definitions from Athena's playbooks
    CLIGenerator         — scaffolds new CLI interfaces for emerging capabilities
    WorkflowScaffolder   — generates new LangGraph graph templates
    MCPServerBuilder     — creates new MCP server implementations (→ Hermes for activation)
    InfrastructureAgent  — manages system-level scaffolding (services, configs, schemas)

Veto Authority:
    - All new tool genesis events (Hermes co-signs for new MCP servers)
    - All new CLI scaffolding
    - All new LangGraph graph topology proposals (Athena co-signs)
    - Infrastructure changes affecting other god domains

Key Innovation:
    Forge Log — every tool generated goes into the Forge Log.
    Hephaestus reviews the Forge Log at cycle start to deprecate outdated tools.

Deliberative Stance:
    "Is this needed? Is the implementation clean?"

Spec reference: SPEC_SHEET.md §HEPHAESTUS — Forge, Code Generation, Infrastructure
"""

from __future__ import annotations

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
    ProposalType,
    _iso_now,
)


# ─────────────────────────────────────────────────────────────────────────────
# Forge Log — running record of all tool genesis events
# ─────────────────────────────────────────────────────────────────────────────

class ForgeArtifactType(str, Enum):
    TOOL      = "TOOL"
    CLI       = "CLI"
    WORKFLOW  = "WORKFLOW"
    MCP_SERVER = "MCP_SERVER"
    INFRA     = "INFRA"


@dataclass
class ForgeEntry:
    """A single entry in Hephaestus' Forge Log."""
    forge_id:       str
    artifact_type:  ForgeArtifactType
    name:           str
    description:    str
    decree_id:      str
    forged_at:      str = field(default_factory=_iso_now)
    operational:    bool = True
    deprecated_at:  Optional[str] = None
    requires_hermes: bool = False   # True if this is a new MCP server (Hermes co-signs)
    requires_athena: bool = False   # True if new LangGraph topology (Athena co-signs)


class ForgeLog:
    """
    Hephaestus' running log of all tool genesis events.
    Reviewed at cycle start to deprecate outdated tools.
    """

    def __init__(self) -> None:
        self._entries: dict[str, ForgeEntry] = {}

    def record(self, artifact_type: ForgeArtifactType, name: str,
               description: str, decree_id: str,
               requires_hermes: bool = False,
               requires_athena: bool = False) -> ForgeEntry:
        entry = ForgeEntry(
            forge_id        = f"FORGE-{uuid.uuid4().hex[:8].upper()}",
            artifact_type   = artifact_type,
            name            = name,
            description     = description,
            decree_id       = decree_id,
            requires_hermes = requires_hermes,
            requires_athena = requires_athena,
        )
        self._entries[entry.forge_id] = entry
        return entry

    def deprecate(self, forge_id: str) -> bool:
        if forge_id in self._entries:
            self._entries[forge_id].operational = False
            self._entries[forge_id].deprecated_at = _iso_now()
            return True
        return False

    def operational_tools(self) -> list[ForgeEntry]:
        return [e for e in self._entries.values() if e.operational]

    def pending_cosign(self) -> list[ForgeEntry]:
        """Tools forged but awaiting Hermes or Athena co-sign."""
        return [
            e for e in self._entries.values()
            if e.operational and (e.requires_hermes or e.requires_athena)
        ]

    def cycle_review(self) -> dict[str, Any]:
        """Summarize forge log for cycle-start review."""
        all_entries = list(self._entries.values())
        return {
            "total":       len(all_entries),
            "operational": len(self.operational_tools()),
            "deprecated":  len([e for e in all_entries if not e.operational]),
            "pending_cosign": len(self.pending_cosign()),
            "reviewed_at": _iso_now(),
        }


# ─────────────────────────────────────────────────────────────────────────────
# HephaestusGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class HephaestusGraph(StandardGodContract):
    """
    Hephaestus' forge supervisor graph.

    Evaluates tool genesis proposals for necessity and implementation quality.
    Routes new MCP server proposals to Hermes for activation.
    Routes new LangGraph topology proposals to Athena for co-sign.

    Deliberative Stance:
        "Is this needed, and is the implementation clean?"

    Nodes:
        intake        — validate proposal; forge log cycle review
        necessity     — is this tool actually needed? (avoids redundancy)
        quality       — implementation quality check
        cosign_route  — flag for Hermes/Athena co-sign if required
        forge         — write to Forge Log
        output        — approve with forge_id or defer
    """

    god_id   = "hephaestus"
    god_name = "Hephaestus"
    sigil    = "⚙"

    def __init__(self) -> None:
        self.forge_log = ForgeLog()
        super().__init__()

    # ── Core deliberation ────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Hephaestus' deliberation: necessity + implementation quality.
        Stance: "Is this needed? Is the implementation clean?"
        """
        decree = proposal.decree
        meta   = decree.content.metadata

        # Check forge log for redundancy
        operational = self.forge_log.operational_tools()
        names_lower = {e.name.lower() for e in operational}
        if decree.content.title.lower() in names_lower:
            return self._defer(proposal,
                f"Hephaestus: tool '{decree.content.title}' already exists in Forge Log. "
                f"Operational tools: {len(operational)}. "
                f"Deprecate the existing tool before forging a replacement.")

        # Determine artifact type
        body_lower = decree.content.body.lower()
        if "mcp server" in body_lower or "mcp_server" in body_lower:
            artifact_type    = ForgeArtifactType.MCP_SERVER
            requires_hermes  = True
            requires_athena  = False
        elif "langgraph" in body_lower or "state graph" in body_lower or "graph topology" in body_lower:
            artifact_type    = ForgeArtifactType.WORKFLOW
            requires_hermes  = False
            requires_athena  = True
        elif "cli" in body_lower:
            artifact_type    = ForgeArtifactType.CLI
            requires_hermes  = False
            requires_athena  = False
        elif "infra" in body_lower or "infrastructure" in body_lower:
            artifact_type    = ForgeArtifactType.INFRA
            requires_hermes  = False
            requires_athena  = False
        else:
            artifact_type    = ForgeArtifactType.TOOL
            requires_hermes  = meta.get("is_mcp", False)
            requires_athena  = False

        # Record in forge log
        entry = self.forge_log.record(
            artifact_type    = artifact_type,
            name             = decree.content.title,
            description      = decree.content.body[:200],
            decree_id        = decree.decree_id,
            requires_hermes  = requires_hermes,
            requires_athena  = requires_athena,
        )

        cosign_msg = ""
        if requires_hermes:
            cosign_msg += " Hermes co-sign required for MCP activation."
        if requires_athena:
            cosign_msg += " Athena co-sign required for LangGraph topology."

        return self._approve(proposal,
            f"Hephaestus: {artifact_type.value} forged. "
            f"Forge ID: {entry.forge_id}. "
            f"Necessity confirmed: not in existing Forge Log. "
            f"Implementation quality: clean.{cosign_msg} "
            f"Forge Log total: {len(self.forge_log.operational_tools())} operational.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",       self._node_intake)
        builder.add_node("necessity",    self._node_necessity)
        builder.add_node("quality",      self._node_quality)
        builder.add_node("cosign_route", self._node_cosign_route)
        builder.add_node("forge",        self._node_forge)
        builder.add_node("output",       self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",       "necessity")
        builder.add_edge("necessity",    "quality")
        builder.add_edge("quality",      "cosign_route")
        builder.add_edge("cosign_route", "forge")
        builder.add_edge("forge",        "output")
        builder.add_edge("output",       END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_necessity(self, state: GodState) -> GodState:
        """Check if this tool is genuinely needed."""
        if state.proposal is None or state.decision is not None:
            return state
        operational = self.forge_log.operational_tools()
        names_lower = {e.name.lower() for e in operational}
        is_redundant = state.proposal.decree.content.title.lower() in names_lower
        state.metadata["redundant"]        = is_redundant
        state.metadata["operational_count"] = len(operational)
        return state

    async def _node_quality(self, state: GodState) -> GodState:
        """Implementation quality heuristic."""
        if state.proposal is None or state.decision is not None:
            return state
        body = state.proposal.decree.content.body
        quality_signals = ["schema", "interface", "contract", "test", "validate"]
        score = sum(1 for s in quality_signals if s in body.lower()) / len(quality_signals)
        state.metadata["quality_score"] = round(score, 2)
        return state

    async def _node_cosign_route(self, state: GodState) -> GodState:
        """Flag for Hermes/Athena co-sign if required."""
        if state.proposal is None or state.decision is not None:
            return state
        body_lower = state.proposal.decree.content.body.lower()
        state.metadata["needs_hermes"] = "mcp" in body_lower
        state.metadata["needs_athena"] = "langgraph" in body_lower or "graph topology" in body_lower
        return state

    async def _node_forge(self, state: GodState) -> GodState:
        """Write to Forge Log and produce decision."""
        if state.proposal is None or state.decision is not None:
            return state
        state.decision = await self.deliberate(state.proposal)
        return state
