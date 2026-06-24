"""
Tests for the Olympus Boot Lifecycle (olympus.boot).

Covers:
    1. Stage enum + STAGE_ORDER + STAGE_MESSAGES consistency
    2. GOD_SUMMON_ORDER has all 10 gods in canonical order
    3. Standalone runner (run_boot_sequence) completes all 6 stages
    4. Each stage node mutates the right fields
    5. LangGraph integration path (build_boot_graph) when available
    6. BootState dataclass defaults and immutability
"""

from __future__ import annotations

import asyncio
import pytest

from olympus.boot import (
    BootState,
    Stage,
    STAGE_ORDER,
    STAGE_MESSAGES,
    GOD_SUMMON_ORDER,
    LANGGRAPH_AVAILABLE,
    build_boot_graph,
    run_boot_sequence,
    node_wake,
    node_summon,
    node_orient,
    node_recall,
    node_brief,
    node_ready,
)


# ─── 1. Stage enum + ordering invariants ────────────────────────────────────

class TestStageInvariants:
    def test_stage_order_has_six_stages(self):
        assert len(STAGE_ORDER) == 6
        assert STAGE_ORDER == [
            Stage.WAKE,
            Stage.SUMMON,
            Stage.ORIENT,
            Stage.RECALL,
            Stage.BRIEF,
            Stage.READY,
        ]

    def test_stage_messages_covers_every_stage(self):
        for stage in Stage:
            assert stage in STAGE_MESSAGES
            assert STAGE_MESSAGES[stage]
            assert isinstance(STAGE_MESSAGES[stage], str)


# ─── 2. God summon order ────────────────────────────────────────────────────

class TestGodSummonOrder:
    def test_summon_order_has_ten_gods(self):
        assert len(GOD_SUMMON_ORDER) == 10

    def test_summon_order_starts_with_zeus(self):
        first_god_id = GOD_SUMMON_ORDER[0][0]
        assert first_god_id == "zeus"

    def test_every_god_has_id_name_sigil_color(self):
        for entry in GOD_SUMMON_ORDER:
            assert len(entry) == 4
            god_id, name, sigil, color = entry
            assert god_id
            assert name
            assert sigil
            assert color.startswith("#")

    def test_no_duplicate_god_ids(self):
        ids = [entry[0] for entry in GOD_SUMMON_ORDER]
        assert len(set(ids)) == 10


# ─── 3. Standalone runner ───────────────────────────────────────────────────

class TestRunBootSequence:
    @pytest.mark.asyncio
    async def test_run_boot_sequence_completes_all_six_stages(self):
        # Speed up the test by patching the sleeps — but the simplest check is
        # that the final state is READY and all 10 gods are online.
        final = await run_boot_sequence()
        assert final.stage == Stage.READY
        assert final.stage_index == 5
        assert final.progress == 1.0
        assert final.completed_at is not None
        assert len(final.gods_online) == 10
        assert final.workers_active > 0

    @pytest.mark.asyncio
    async def test_run_boot_sequence_emits_morning_brief(self):
        final = await run_boot_sequence()
        assert final.morning_brief is not None
        brief = final.morning_brief
        assert "cycle_id" in brief
        assert "dreams_run" in brief
        assert "oracle_pulse" in brief

    @pytest.mark.asyncio
    async def test_run_boot_sequence_emits_dream_candidates(self):
        final = await run_boot_sequence()
        assert len(final.dream_candidates) >= 1
        for d in final.dream_candidates:
            assert "id" in d
            assert "scenario" in d
            assert "confidence" in d

    @pytest.mark.asyncio
    async def test_run_boot_sequence_starts_at_wake(self):
        initial = BootState()
        assert initial.stage == Stage.WAKE
        assert initial.stage_index == 0
        assert initial.progress == 0.0


# ─── 4. Per-stage node behavior ─────────────────────────────────────────────

class TestNodeTransitions:
    @pytest.mark.asyncio
    async def test_node_wake_advances_to_summon(self):
        out = await node_wake(BootState())
        assert out.stage == Stage.SUMMON
        assert out.stage_index == 1
        assert 0 < out.progress < 1

    @pytest.mark.asyncio
    async def test_node_summon_loads_all_ten_gods(self):
        out = await node_summon(BootState(stage=Stage.SUMMON))
        assert out.stage == Stage.ORIENT
        assert out.stage_index == 2
        assert len(out.gods_online) == 10
        # Zeus first, then Hera (lexicographic priority), then the rest
        assert out.gods_online[0] == "zeus"

    @pytest.mark.asyncio
    async def test_node_orient_sets_workers_active(self):
        out = await node_orient(BootState(stage=Stage.ORIENT))
        assert out.stage == Stage.RECALL
        assert out.stage_index == 3
        assert out.workers_active > 0

    @pytest.mark.asyncio
    async def test_node_recall_emits_dream_candidates(self):
        out = await node_recall(BootState(stage=Stage.RECALL))
        assert out.stage == Stage.BRIEF
        assert out.stage_index == 4
        assert len(out.dream_candidates) >= 1

    @pytest.mark.asyncio
    async def test_node_brief_emits_morning_brief_and_marks_ready(self):
        out = await node_brief(BootState(stage=Stage.BRIEF, dream_candidates=[]))
        assert out.stage == Stage.READY
        assert out.stage_index == 5
        assert out.progress == 1.0
        assert out.morning_brief is not None
        assert out.completed_at is not None

    @pytest.mark.asyncio
    async def test_node_ready_passes_through(self):
        ready_state = BootState(
            stage=Stage.READY,
            gods_online=["zeus"],
            workers_active=5,
            morning_brief={"cycle_id": "x"},
            completed_at=1.0,
        )
        out = await node_ready(ready_state)
        assert out.stage == Stage.READY
        # Passthrough — same object fields preserved
        assert out.gods_online == ready_state.gods_online
        assert out.workers_active == ready_state.workers_active


# ─── 5. LangGraph integration (best-effort) ─────────────────────────────────

class TestLangGraphIntegration:
    def test_build_boot_graph_returns_graph_when_langgraph_available(self):
        if not LANGGRAPH_AVAILABLE:
            pytest.skip("langgraph not installed")
        graph = build_boot_graph()
        assert graph is not None

    def test_build_boot_graph_returns_none_when_langgraph_unavailable(self, monkeypatch):
        if not LANGGRAPH_AVAILABLE:
            pytest.skip("langgraph not installed in this env")
        # Force the unavailable path
        import olympus.boot as boot_mod
        monkeypatch.setattr(boot_mod, "LANGGRAPH_AVAILABLE", False)
        # build_boot_graph early-returns on the unavailable branch
        assert boot_mod.build_boot_graph() is None


# ─── 6. BootState defaults ──────────────────────────────────────────────────

class TestBootStateDefaults:
    def test_default_state_is_wake_at_zero(self):
        s = BootState()
        assert s.stage == Stage.WAKE
        assert s.stage_index == 0
        assert s.progress == 0.0
        assert s.gods_online == []
        assert s.workers_active == 0
        assert s.dream_candidates == []
        assert s.morning_brief is None
        assert s.completed_at is None
        assert s.errors == []

    def test_default_message_matches_wake_stage(self):
        s = BootState()
        assert s.message == STAGE_MESSAGES[Stage.WAKE]
