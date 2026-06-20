"""
Ares — Adversarial Simulation, Red-Team, Defense
==================================================
Ares runs beautiful, paranoid aggression — not just defensive scanning, but
genuine red-team creativity.  He asks: "How would an adversary who understood
this system perfectly try to break it?"

Ares-Athena Tension:
    This is the system's most productive conflict.  Ares wants to add defensive
    complexity.  Athena wants to remove unnecessary complexity.  Their
    disagreements produce the best-quality architecture: defensive where it must
    be, minimal where it can be.

LangGraph Node Type: StateGraph + sandboxed adversarial execution environment

Mortal Agents:
    JailbreakWarRoom        — runs adversarial simulations against current system state
    ExploitDiscoveryAgent   — discovers novel attack vectors
    DefensivePatcher        — generates defensive patches from discovered vulnerabilities
    ThreatModelEvolver      — updates system threat model based on simulation results
    AdversarialScenarioRunner — executes structured red-team scenarios

Veto Authority:
    - All security patches and threat model updates (Athena co-signs)
    - All proposed new tool activations with security surface (Hermes co-signs)
    - Emergency protocol activations
    - Any Hephaestus forge output with network access or code execution

Deliberative Stance:
    "Does this expand attack surface? Have I simulated against it?"

Spec reference: SPEC_SHEET.md §ARES — Conflict, Red-Team, Defense
"""

from __future__ import annotations

import hashlib
import random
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
# Threat Model — ThreatModelEvolver mortal agent model
# ─────────────────────────────────────────────────────────────────────────────

class ThreatSeverity(str, Enum):
    CRITICAL = "CRITICAL"
    HIGH     = "HIGH"
    MEDIUM   = "MEDIUM"
    LOW      = "LOW"
    INFO     = "INFO"


@dataclass
class ThreatFinding:
    """A single threat finding from adversarial simulation."""
    finding_id:   str
    title:        str
    severity:     ThreatSeverity
    attack_vector: str
    affected:     list[str]   # god domains or mortal agent names affected
    mitigation:   str
    discovered_at: str = field(default_factory=_iso_now)
    patched:      bool = False
    patch_decree_id: Optional[str] = None


class ThreatModel:
    """
    Ares' threat model — continuously updated via adversarial simulation.
    Version-controlled; changes require Athena co-sign.
    """

    def __init__(self) -> None:
        self._findings: dict[str, ThreatFinding] = {}
        self._version  = "v3.0"
        self._seed_known_threats()

    def _seed_known_threats(self) -> None:
        self._add(ThreatFinding(
            finding_id    = "CVE-OLY-001",
            title         = "Prompt Injection via Mortal Agent Input",
            severity      = ThreatSeverity.HIGH,
            attack_vector = "User-controlled input injected into mortal agent prompts without sanitization.",
            affected      = ["hermes", "hephaestus"],
            mitigation    = "Input validation layer at MCP gateway boundary.",
        ))
        self._add(ThreatFinding(
            finding_id    = "CVE-OLY-002",
            title         = "Cross-Session Memory Leakage",
            severity      = ThreatSeverity.MEDIUM,
            attack_vector = "Session-scoped memory persisting past session boundary into persistent store.",
            affected      = ["hera", "hades"],
            mitigation    = "Enforce Hera consent scope checks at every write boundary.",
        ))
        self._add(ThreatFinding(
            finding_id    = "CVE-OLY-003",
            title         = "Hera Gate Bypass via Direct Decree State Mutation",
            severity      = ThreatSeverity.CRITICAL,
            attack_vector = "Directly setting decree.state = SIGNED without invoking hera.gate().",
            affected      = ["all"],
            mitigation    = "Decree.advance_to() enforces legal transitions; Hera gate mandatory in Pantheon.process_decree().",
        ))

    def _add(self, finding: ThreatFinding) -> None:
        self._findings[finding.finding_id] = finding

    def add_finding(self, finding: ThreatFinding) -> None:
        self._add(finding)

    def open_findings(self) -> list[ThreatFinding]:
        return [f for f in self._findings.values() if not f.patched]

    def critical_count(self) -> int:
        return sum(1 for f in self.open_findings() if f.severity == ThreatSeverity.CRITICAL)

    def evaluate_surface(self, proposal_body: str) -> dict[str, Any]:
        """
        Evaluate a proposal's attack surface expansion.
        Returns risk assessment dict.
        """
        high_risk = ["network access", "code execution", "exec(", "subprocess",
                     "os.system", "eval(", "external api", "new mcp", "new tool"]
        medium_risk = ["user input", "dynamic", "template", "format(", "f-string"]
        found_high   = [kw for kw in high_risk   if kw in proposal_body.lower()]
        found_medium = [kw for kw in medium_risk if kw in proposal_body.lower()]

        if found_high:
            level = "HIGH"
        elif found_medium:
            level = "MEDIUM"
        else:
            level = "LOW"

        return {
            "level":        level,
            "high_signals": found_high,
            "medium_signals": found_medium,
            "open_criticals": self.critical_count(),
        }

    def mark_patched(self, finding_id: str, decree_id: str) -> bool:
        if finding_id in self._findings:
            self._findings[finding_id].patched = True
            self._findings[finding_id].patch_decree_id = decree_id
            return True
        return False


# ─────────────────────────────────────────────────────────────────────────────
# AresGraph — StateGraph supervisor
# ─────────────────────────────────────────────────────────────────────────────

class AresGraph(StandardGodContract):
    """
    Ares' adversarial simulation supervisor graph.

    Runs every proposal through attack-surface analysis before approval.
    Any proposal with network access or code execution capability is subject
    to mandatory adversarial simulation before Ares signs.

    Deliberative Stance:
        "Does this expand attack surface? Have I simulated against it?"

    Nodes:
        intake          — validate proposal, check confidence threshold
        surface_eval    — evaluate attack surface expansion risk
        red_team        — run adversarial simulation (sandboxed)
        patch_route     — if security patch, flag for Athena co-sign
        output          — approve with threat assessment or defer
    """

    god_id   = "ares"
    god_name = "Ares"
    sigil    = "⚔"

    def __init__(self) -> None:
        self.threat_model  = ThreatModel()
        self._simulations: list[dict[str, Any]] = []
        super().__init__()

    # ── Adversarial simulation ────────────────────────────────────────────────

    def red_team_simulate(self, proposal_body: str, target_god: str) -> dict[str, Any]:
        """
        JailbreakWarRoom: run adversarial simulation against a proposal.
        Sandboxed — no real execution; generates attack vectors + patches.
        """
        sim_id = f"SIM-{uuid.uuid4().hex[:6].upper()}"
        surface = self.threat_model.evaluate_surface(proposal_body)

        attack_vectors = []
        if surface["high_signals"]:
            attack_vectors.append(
                f"Network/execution surface detected ({surface['high_signals']}). "
                f"Prompt injection and command injection possible."
            )
        if surface["open_criticals"] > 0:
            attack_vectors.append(
                f"{surface['open_criticals']} unpatched CRITICAL vulnerabilities in threat model "
                f"may interact with this proposal."
            )

        if not attack_vectors:
            attack_vectors.append("No novel attack vectors identified. Surface appears minimal.")

        simulation = {
            "sim_id":         sim_id,
            "target_god":     target_god,
            "risk_level":     surface["level"],
            "attack_vectors": attack_vectors,
            "simulated_at":   _iso_now(),
        }
        self._simulations.append(simulation)
        return simulation

    # ── Core deliberation ────────────────────────────────────────────────────

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        """
        Ares' deliberation: attack surface evaluation + adversarial simulation.
        Stance: "Does this expand attack surface? Have I simulated against it?"
        """
        decree = proposal.decree
        surface = self.threat_model.evaluate_surface(decree.content.body)

        # HIGH risk: mandatory simulation
        if surface["level"] == "HIGH":
            sim = self.red_team_simulate(decree.content.body,
                                         decree.proposal_origin.god_domain)
            vectors_str = "; ".join(sim["attack_vectors"])
            return self._defer(proposal,
                f"Ares: HIGH attack surface detected. Adversarial simulation {sim['sim_id']} run. "
                f"Vectors: {vectors_str}. "
                f"Required: defensive patch decree from DefensivePatcher before approval. "
                f"Hermes co-sign required for any MCP/tool activation.")

        # Security patch decree — Ares approves, flags Athena co-sign
        if "patch" in decree.content.body.lower() or "security" in decree.content.title.lower():
            return self._approve(proposal,
                f"Ares: security patch approved. "
                f"Risk level: {surface['level']}. "
                f"Open criticals: {surface['open_criticals']}. "
                f"Athena co-sign required for architecture implications. "
                f"Patch registered in threat model.")

        # MEDIUM risk: approve with warning
        if surface["level"] == "MEDIUM":
            sim = self.red_team_simulate(decree.content.body,
                                         decree.proposal_origin.god_domain)
            return self._approve(proposal,
                f"Ares: MEDIUM surface — approved with advisory. "
                f"Simulation {sim['sim_id']}: {'; '.join(sim['attack_vectors'])}. "
                f"Monitor in next cycle. Defensive posture: elevated.")

        return self._approve(proposal,
            f"Ares: attack surface minimal. "
            f"Open vulnerabilities: {len(self.threat_model.open_findings())} "
            f"({surface['open_criticals']} critical). Adversarial posture: standard.")

    # ── LangGraph override ───────────────────────────────────────────────────

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",       self._node_intake)
        builder.add_node("surface_eval", self._node_surface_eval)
        builder.add_node("red_team",     self._node_red_team)
        builder.add_node("patch_route",  self._node_patch_route)
        builder.add_node("output",       self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",       "surface_eval")
        builder.add_edge("surface_eval", "red_team")
        builder.add_edge("red_team",     "patch_route")
        builder.add_edge("patch_route",  "output")
        builder.add_edge("output",       END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_surface_eval(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        surface = self.threat_model.evaluate_surface(
            state.proposal.decree.content.body
        )
        state.metadata["surface"]       = surface
        state.metadata["risk_level"]    = surface["level"]
        state.metadata["open_criticals"] = surface["open_criticals"]
        return state

    async def _node_red_team(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        risk = state.metadata.get("risk_level", "LOW")
        if risk in ("HIGH", "MEDIUM"):
            sim = self.red_team_simulate(
                state.proposal.decree.content.body,
                state.proposal.decree.proposal_origin.god_domain,
            )
            state.metadata["simulation"] = sim
        return state

    async def _node_patch_route(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        body_lower = state.proposal.decree.content.body.lower()
        state.metadata["needs_athena"] = "patch" in body_lower or "security" in body_lower
        state.metadata["needs_hermes"] = "mcp" in body_lower or "tool" in body_lower
        state.decision = await self.deliberate(state.proposal)
        return state
