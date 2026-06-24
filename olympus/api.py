"""
Pantheon FastAPI Bridge
========================
Exposes the Olympus Pantheon orchestrator over HTTP so the Express API
server can proxy all god-graph deliberations through the real Python
pipeline and surface live results in the Terminal UI.

Endpoints:
    GET  /pantheon/state
    POST /pantheon/prayer
    GET  /pantheon/emphasis
    PATCH /pantheon/gods/{god_id}/emphasis
    DELETE /pantheon/gods/{god_id}/emphasis
    POST /pantheon/decrees
    GET  /pantheon/decrees
    GET  /pantheon/decrees/{decree_id}
    POST /pantheon/decrees/{decree_id}/revoke
    GET  /pantheon/audit
    GET  /pantheon/audit/{decree_id}
"""

from __future__ import annotations

import os
import asyncio
from typing import Any, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from olympus.pantheon import Pantheon
from olympus.decree import (
    DecreeContent,
    ProposalType,
    ConsentScope,
)

# ─── singleton Pantheon instance ────────────────────────────────────────────
_pantheon: Optional[Pantheon] = None


def get_pantheon() -> Pantheon:
    global _pantheon
    if _pantheon is None:
        _pantheon = Pantheon()
    return _pantheon


# ─── FastAPI app ─────────────────────────────────────────────────────────────
app = FastAPI(title="Olympus Pantheon Bridge", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Request / Response models ───────────────────────────────────────────────

class PrayerRequest(BaseModel):
    text: str
    targetGod: Optional[str] = None


class DecreeRequest(BaseModel):
    mortalAgentId: str = "mortal-ui"
    godDomain: str = "zeus"
    proposalType: str = "MEMORY_MUTATION"
    title: str
    body: str
    affectsMemory: bool = True
    confidence: float = 0.75
    consentScope: str = "session"
    forceZeusEscalation: bool = False


class EmphasisPatch(BaseModel):
    weight: Optional[float] = None
    temperature: Optional[float] = None


# ─── helpers ─────────────────────────────────────────────────────────────────

def _decree_to_dict(d: Any) -> dict:
    """Serialize a Decree dataclass to a JSON-safe dict."""
    hera = None
    if d.hera_stamp:
        hera = {
            "decision": d.hera_stamp.decision.value,
            "consentScope": d.hera_stamp.consent_scope.value,
            "conditions": d.hera_stamp.conditions,
            "stampedAt": d.hera_stamp.stamped_at,
        }

    revocations = [
        {"color": r.color.value, "proof": r.proof, "at": r.at, "note": r.note}
        for r in (d.revocations or [])
    ]

    return {
        "id": d.decree_id,
        "state": d.state.value,
        "godDomain": d.proposal_origin.god_domain,
        "title": d.content.title,
        "body": d.content.body,
        "proposalType": d.content.proposal_type.value,
        "affectsMemory": d.content.affects_memory,
        "proposedAt": d.proposal_origin.proposed_at,
        "signedAt": d.signed_at,
        "hadesTrailId": d.hades_trail_id,
        "heraStamp": hera,
        "dissentLog": d.dissent_log,
        "dissentingGod": d.dissenting_god,
        "revocations": revocations,
    }


# ─── Routes ──────────────────────────────────────────────────────────────────

@app.get("/pantheon/state")
def pantheon_state() -> dict:
    """Full Pantheon state snapshot — gods, decrees, audit chain, emphasis."""
    return get_pantheon().state()


@app.post("/pantheon/prayer")
def route_prayer(body: PrayerRequest) -> dict:
    """
    Route a natural-language Prayer through Zeus.
    Returns routing decisions and updated divine emphasis weights.
    """
    p = get_pantheon()
    routing = p.route_prayer(body.text)
    emphasis = p.get_emphasis()
    return {
        "acknowledged": True,
        "routing": routing,
        "emphasis": emphasis,
    }


@app.get("/pantheon/emphasis")
def get_emphasis() -> dict:
    """Current divine emphasis weights for all 9 gods."""
    return get_pantheon().get_emphasis()


@app.patch("/pantheon/gods/{god_id}/emphasis")
def update_emphasis(god_id: str, body: EmphasisPatch) -> dict:
    """Adjust weight or temperature for a specific god."""
    try:
        emphasis = get_pantheon().update_emphasis(
            god_id,
            weight=body.weight,
            temperature=body.temperature,
        )
        return {
            "god": god_id,
            "weight": emphasis.weight,
            "temperature": emphasis.temperature,
            "proposalThreshold": emphasis.proposal_threshold,
            "cyclePriority": emphasis.cycle_priority,
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.delete("/pantheon/gods/{god_id}/emphasis")
def reset_emphasis(god_id: str) -> dict:
    """Reset a specific god's emphasis to divine defaults."""
    try:
        get_pantheon().reset_emphasis(god_id)
        emphasis = get_pantheon().get_emphasis()[god_id]
        return {"god": god_id, **emphasis}
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/pantheon/decrees")
async def propose_decree(body: DecreeRequest) -> dict:
    """
    Submit a Decree through the full Olympus pipeline:
    PROPOSED → DOMAIN_REVIEW → HERA_GATE → [ZEUS_ESCALATION] → SIGNED → AUDITED → NOTIFIED
    """
    try:
        proposal_type = ProposalType(body.proposalType)
    except ValueError:
        proposal_type = ProposalType.MEMORY_MUTATION

    content = DecreeContent(
        title=body.title,
        body=body.body,
        proposal_type=proposal_type,
        affects_memory=body.affectsMemory,
    )

    result = await get_pantheon().propose_decree(
        mortal_agent_id=body.mortalAgentId,
        god_domain=body.godDomain,
        proposal_type=proposal_type,
        content=content,
        confidence=body.confidence,
        force_zeus_escalation=body.forceZeusEscalation,
    )

    domain_decision = None
    if result.domain_decision:
        domain_decision = {
            "decision": result.domain_decision.decision,
            "commentary": result.domain_decision.commentary,
        }

    hera_result = None
    if result.hera_result:
        hera_result = {
            "decision": result.hera_result.decision,
            "commentary": result.hera_result.commentary,
        }

    zeus_result = None
    if result.zeus_result:
        zeus_result = {
            "decision": result.zeus_result.decision,
            "commentary": result.zeus_result.commentary,
        }

    return {
        "decree": _decree_to_dict(result.decree),
        "domainDecision": domain_decision,
        "heraResult": hera_result,
        "zeusResult": zeus_result,
        "hadesTrailId": result.hades_trail_id,
        "totalDurationMs": result.total_duration_ms,
        "pipelineLog": result.pipeline_log,
    }


@app.get("/pantheon/decrees")
def list_decrees(state: Optional[str] = None, god: Optional[str] = None) -> list:
    """List all Decrees from the in-process Pantheon store."""
    p = get_pantheon()
    decrees = list(p._decrees.values())
    if state:
        decrees = [d for d in decrees if d.state.value == state]
    if god:
        decrees = [d for d in decrees if d.proposal_origin.god_domain == god]
    return [_decree_to_dict(d) for d in reversed(decrees)]


@app.get("/pantheon/decrees/{decree_id}")
def get_decree(decree_id: str) -> dict:
    """Fetch a single Decree by ID."""
    p = get_pantheon()
    d = p._decrees.get(decree_id)
    if d is None:
        raise HTTPException(status_code=404, detail=f"Decree {decree_id} not found")
    return _decree_to_dict(d)


@app.post("/pantheon/decrees/{decree_id}/revoke")
def revoke_decree(decree_id: str) -> dict:
    """Revoke a SIGNED/AUDITED Decree — issues all three receipt colors."""
    try:
        receipts = get_pantheon().revoke_decree(decree_id)
        return {
            "decreed_id": decree_id,
            "revoked": True,
            "receipts": [
                {"color": r.color.value, "proof": r.proof, "at": r.at}
                for r in receipts
            ],
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/pantheon/audit")
def audit_summary() -> dict:
    """Hades audit chain summary + recent entries."""
    p = get_pantheon()
    summary = p.audit_chain_summary()
    entries: list[dict] = []
    for d in p._decrees.values():
        trail = p.decree_audit_trail(d.decree_id)
        entries.extend(trail)
    entries.sort(key=lambda e: e.get("recorded_at", ""), reverse=True)
    return {
        "chainValid": p.audit_chain_valid(),
        "summary": summary,
        "entries": entries[:100],
    }


@app.get("/pantheon/audit/{decree_id}")
def audit_for_decree(decree_id: str) -> dict:
    """Hades audit trail for a specific Decree."""
    p = get_pantheon()
    if decree_id not in p._decrees:
        raise HTTPException(status_code=404, detail=f"Decree {decree_id} not found")
    entries = p.decree_audit_trail(decree_id)
    return {
        "decree_id": decree_id,
        "chainValid": p.audit_chain_valid(),
        "entries": entries,
    }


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


# ─── entrypoint ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PANTHEON_PORT", "8008"))
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
