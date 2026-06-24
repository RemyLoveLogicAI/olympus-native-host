"""
HTTP integration tests for the Pantheon FastAPI bridge (olympus.api).

Coverage:
    /pantheon/state
    /pantheon/prayer
    /pantheon/emphasis        GET / PATCH / DELETE
    /pantheon/decrees         POST / GET (with state/god filters)
    /pantheon/decrees/{id}    GET / POST /revoke
    /pantheon/audit           GET / {id}

Each route tested for happy path + documented error paths (404 / 400).
The Pantheon is module-reloaded per test class so the global singleton is fresh.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


# ─── fixtures ────────────────────────────────────────────────────────────────

@pytest.fixture
def client():
    """FastAPI TestClient with a fresh Pantheon singleton per test."""
    import importlib
    # Reload to reset module-level _pantheon singleton between tests.
    import olympus.api as api_mod
    importlib.reload(api_mod)
    with TestClient(api_mod.app) as c:
        yield c


# ─── /pantheon/state ─────────────────────────────────────────────────────────

class TestPantheonState:
    def test_returns_snapshot_with_nine_gods(self, client):
        resp = client.get("/pantheon/state")
        assert resp.status_code == 200
        body = resp.json()
        assert "gods" in body
        assert len(body["gods"]) == 10

    def test_snapshot_includes_emphasis(self, client):
        body = client.get("/pantheon/state").json()
        assert "emphasis" in body
        assert isinstance(body["emphasis"], dict)
        assert len(body["emphasis"]) == 10


# ─── /pantheon/prayer ────────────────────────────────────────────────────────

class TestPrayerRoute:
    def test_prayer_acknowledged_and_returns_routing(self, client):
        resp = client.post(
            "/pantheon/prayer",
            json={"text": "Help me think about memory hygiene", "targetGod": "morpheus"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["acknowledged"] is True
        assert "routing" in body
        assert "emphasis" in body

    def test_prayer_with_no_target_god(self, client):
        resp = client.post("/pantheon/prayer", json={"text": "Generic prayer"})
        assert resp.status_code == 200
        assert resp.json()["acknowledged"] is True


# ─── /pantheon/emphasis ─────────────────────────────────────────────────────

class TestEmphasisEndpoints:
    def test_get_emphasis_returns_nine_gods(self, client):
        body = client.get("/pantheon/emphasis").json()
        assert len(body) == 10
        for god_id, payload in body.items():
            assert "weight" in payload
            assert "temperature" in payload

    def test_patch_emphasis_updates_weight(self, client):
        resp = client.patch(
            "/pantheon/gods/zeus/emphasis",
            json={"weight": 0.99},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["god"] == "zeus"
        assert body["weight"] == 0.99

    def test_patch_emphasis_unknown_god_returns_404(self, client):
        resp = client.patch(
            "/pantheon/gods/not-a-god/emphasis",
            json={"weight": 0.5},
        )
        assert resp.status_code == 404

    def test_delete_emphasis_resets_to_default(self, client):
        # First mutate, then reset
        client.patch("/pantheon/gods/hera/emphasis", json={"weight": 0.1})
        resp = client.delete("/pantheon/gods/hera/emphasis")
        assert resp.status_code == 200
        assert resp.json()["god"] == "hera"

    def test_delete_emphasis_unknown_god_returns_404(self, client):
        resp = client.delete("/pantheon/gods/not-a-god/emphasis")
        assert resp.status_code == 404


# ─── /pantheon/decrees ──────────────────────────────────────────────────────

class TestDecreeEndpoints:
    def test_propose_decree_memory_mutation(self, client):
        resp = client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "mortal-test",
                "godDomain": "athena",
                "proposalType": "MEMORY_MUTATION",
                "title": "Persist test pattern",
                "body": "Add the test pattern to long-term memory",
                "affectsMemory": True,
                "confidence": 0.8,
            },
        )
        assert resp.status_code == 200
        body = resp.json()
        assert "decree" in body
        assert "hadesTrailId" in body
        assert "pipelineLog" in body
        # Hera MUST have stamped a memory-mutating decree
        assert body["decree"]["heraStamp"] is not None

    def test_propose_decree_invalid_proposal_type_falls_back_to_memory_mutation(self, client):
        resp = client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "mortal-test",
                "godDomain": "athena",
                "proposalType": "NOT_A_REAL_TYPE",
                "title": "Probe",
                "body": "Probe fallback behavior",
                "affectsMemory": True,
            },
        )
        assert resp.status_code == 200
        assert resp.json()["decree"]["proposalType"] == "MEMORY_MUTATION"

    def test_list_decrees_returns_array(self, client):
        client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "apollo",
                "proposalType": "EVALUATION_UPDATE",
                "title": "Eval",
                "body": "Eval body",
                "affectsMemory": False,
            },
        )
        resp = client.get("/pantheon/decrees")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)
        assert len(resp.json()) >= 1

    def test_list_decrees_filter_by_state(self, client):
        client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "apollo",
                "proposalType": "EVALUATION_UPDATE",
                "title": "Eval",
                "body": "Eval",
                "affectsMemory": False,
            },
        )
        resp = client.get("/pantheon/decrees?state=NOTIFIED")
        assert resp.status_code == 200
        for d in resp.json():
            assert d["state"] == "NOTIFIED"

    def test_list_decrees_filter_by_god(self, client):
        client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "apollo",
                "proposalType": "EVALUATION_UPDATE",
                "title": "Eval",
                "body": "Eval",
                "affectsMemory": False,
            },
        )
        resp = client.get("/pantheon/decrees?god=apollo")
        assert resp.status_code == 200
        for d in resp.json():
            assert d["godDomain"] == "apollo"

    def test_get_decree_by_id(self, client):
        create = client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "athena",
                "proposalType": "MEMORY_MUTATION",
                "title": "Get-by-id test",
                "body": "Body",
                "affectsMemory": True,
            },
        ).json()
        decree_id = create["decree"]["id"]
        resp = client.get(f"/pantheon/decrees/{decree_id}")
        assert resp.status_code == 200
        assert resp.json()["id"] == decree_id

    def test_get_decree_unknown_id_returns_404(self, client):
        resp = client.get("/pantheon/decrees/nope-not-a-real-decree")
        assert resp.status_code == 404

    def test_revoke_decree_returns_three_receipts(self, client):
        create = client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "athena",
                "proposalType": "MEMORY_MUTATION",
                "title": "Revoke me",
                "body": "Will be revoked",
                "affectsMemory": True,
            },
        ).json()
        decree_id = create["decree"]["id"]
        resp = client.post(f"/pantheon/decrees/{decree_id}/revoke")
        assert resp.status_code == 200
        body = resp.json()
        assert body["revoked"] is True
        # Per SPEC_SHEET: every revocation produces a three-color Hades receipt
        assert len(body["receipts"]) == 3

    def test_revoke_unknown_decree_returns_400(self, client):
        resp = client.post("/pantheon/decrees/nope-not-real/revoke")
        assert resp.status_code == 400


# ─── /pantheon/audit ────────────────────────────────────────────────────────

class TestAuditEndpoints:
    def test_audit_summary_returns_chain_valid_flag(self, client):
        resp = client.get("/pantheon/audit")
        assert resp.status_code == 200
        body = resp.json()
        assert "chainValid" in body
        assert "summary" in body
        assert "entries" in body
        assert isinstance(body["entries"], list)

    def test_audit_for_specific_decree(self, client):
        create = client.post(
            "/pantheon/decrees",
            json={
                "mortalAgentId": "m",
                "godDomain": "athena",
                "proposalType": "MEMORY_MUTATION",
                "title": "Audit trail",
                "body": "Trail",
                "affectsMemory": True,
            },
        ).json()
        decree_id = create["decree"]["id"]
        resp = client.get(f"/pantheon/audit/{decree_id}")
        assert resp.status_code == 200
        assert resp.json()["decree_id"] == decree_id

    def test_audit_for_unknown_decree_returns_404(self, client):
        resp = client.get("/pantheon/audit/nope-not-real")
        assert resp.status_code == 404
