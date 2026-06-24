# Poseidon Design Findings & Recommendations Report

## Executive Summary
This report defines the technical specification and integration plan for the new supervisor god: **Poseidon**, responsible for managing model context limits, API provider health, token/request telemetry, and rate limit ceilings. It also designs a dynamic Context Adjuster recommendation engine that optimizes context windows under load.

---

## 1. Observations
Based on read-only exploration of the HeartMesh Olympus codebase:
- **Base God Contract**: `olympus/gods/base.py` specifies `StandardGodContract` (lines 138-310), which uses a LangGraph `StateGraph` or sequential standalone execution. Default emphasis is stored in `GOD_DEFAULT_EMPHASIS` (lines 71-82) and updated via Zeus `Prayer` routing.
- **God Registrations**:
  - `olympus/pantheon.yaml` defines the canonical 9-god council with domains, metadata, and responsibilities.
  - `olympus/pantheon.py` initializes the gods, lists them in `self._gods` (lines 133-143), and executes domain review inside `propose_decree` (lines 204-232).
  - `olympus/boot.py` boots the gods in `node_summon` (lines 108-126) according to the order defined in `GOD_SUMMON_ORDER` (lines 62-72).
  - `olympus/api.py` exposes the Pantheon over FastAPI, referencing god snapshot metrics and emphasis lists.
- **Test Invariants**:
  - `olympus/tests/test_api_endpoints.py` asserts that the snapshot returns exactly 9 gods (lines 43, 49, 77).
  - `olympus/tests/test_boot_lifecycle.py` asserts that `GOD_SUMMON_ORDER` contains exactly 9 gods and `final.gods_online` is 9 (lines 61, 78, 93, 137).
  - `olympus/tests/conftest.py` sets up fixtures for all 9 gods and groups them in `all_gods` (lines 38, 89-100).

---

## 2. Specification for Poseidon
Poseidon is designed to be the 10th supervisor god in the Pantheon, representing the "Sovereign of the Streams."

### Metadata & Configuration
- **ID**: `poseidon`
- **Name**: `Poseidon`
- **Epithet**: `Sovereign of the Streams`
- **Domain**: `context_and_telemetry`
- **Surface**: `telemetry_dashboard`
- **Color**: `#5E81AC` (Frost Ocean Blue in Nord palette)
- **Sigil**: `🔱`
- **Default Divine Emphasis**:
  - weight: `60`
  - temperature: `0.3` (deliberate/analytical)
  - proposal_threshold: `0.60`
  - cycle_priority: `0.6`

### Deliberative Stance
> *"Will this request drown the context? Are the provider streams healthy?"*

### Responsibilities
1. Track active model context limits and current token/request usage.
2. Monitor provider health status (latency, error rates, outages) for OpenAI, Anthropic, Gemini, etc.
3. Track Requests Per Minute (RPM) and Tokens Per Minute (TPM) window occupancy.
4. Run the Context Adjuster engine to recommend budget allocation strategies.
5. Coordinate routing fallback logic to route requests away from degraded providers.

### Mortal Agents under Poseidon
- `TelemetryStreamer`: Aggregates and records model input/output token counts, request duration, and costs.
- `ProviderHealthMonitor`: Regularly pings provider endpoints, maintaining health status (HEALTHY, DEGRADED, UNAVAILABLE), average latency, and error rates.
- `RateLimitSentinel`: Monitors current window occupancy against RPM and TPM limits to prevent HTTP 429 rate limit errors.
- `ContextSizer` (or `ContextAdjuster`): Calculates system load and determines context compression strategies.
- `ModelRouter`: Coordinates fallback routing rules when target models exceed rate limits or providers fail.

### Veto Jurisdiction
- Any Decree or transaction that violates hard context window limits or exceeds token budget caps.
- Dynamic adjustments to provider priority weights or fallback rules.
- Overriding or disabling rate limit security locks.

---

## 3. Context Adjuster Recommendation Logic Under Load
The Context Adjuster calculates a normalized **Load Score** ($L \in [0.0, 1.0]$) and maps it to a **Context Strategy**:

### Load Score Equation
$$L = w_{\text{tpm}} \cdot U_{\text{tpm}} + w_{\text{rpm}} \cdot U_{\text{rpm}} + w_{\text{latency}} \cdot \min\left(1.0, \frac{\text{Latency}}{10.0}\right) + w_{\text{error}} \cdot \text{ErrorRate}$$

Where:
- $U_{\text{tpm}}$: Current TPM occupancy ratio (current TPM / max TPM limit).
- $U_{\text{rpm}}$: Current RPM occupancy ratio (current RPM / max RPM limit).
- $\text{Latency}$: Average provider response latency in seconds.
- $\text{ErrorRate}$: Provider error rate (0.0 to 1.0).
- Weights: $w_{\text{tpm}} = 0.3$, $w_{\text{rpm}} = 0.3$, $w_{\text{latency}} = 0.2$, $w_{\text{error}} = 0.2$.

### Recommendation Strategies

| Load Score ($L$) | Recomended Strategy | Context Budget | Target Actions |
|---|---|---|---|
| **$L < 0.3$** | `STANDARD` | 100% | Keep standard context window. No reduction needed. |
| **$0.3 \le L < 0.6$** | `REDUCE_HISTORY` | 75% | Truncate older conversation history turns (limit history to last 10 turns). |
| **$0.6 \le L < 0.8$** | `COMPRESS_MEMORY` | 50% | Summarize conversation memory using RAG; strip optional system instruction blocks. |
| **$0.8 \le L < 0.9$** | `SWITCH_MODEL` | 40% | Fallback to a faster/cheaper model (e.g., Sonnet instead of Opus); strip prompt headers. |
| **$L \ge 0.9$** | `STRICT_TRUNCATION` | 25% | Strict truncation of all optional context; defer low-priority background cycles. |

---

## 4. File Changes & Additions Matrix

| File Path | Action | Description of Changes |
|---|---|---|
| **`olympus/gods/poseidon.py`** | **New File** | Implement the `PoseidonGraph` class, sub-structures (`ProviderHealth`, `UsageTelemetry`, `ContextStrategy`), and load/recommendation logic. |
| **`olympus/gods/base.py`** | Modify | Add `poseidon` default emphasis parameters to `GOD_DEFAULT_EMPHASIS`. |
| **`olympus/pantheon.yaml`** | Modify | Register Poseidon domain, epithet, sigil, responsibilities, and contract contract inputs/outputs. |
| **`olympus/pantheon.py`** | Modify | Import `PoseidonGraph`, instantiate as `self.poseidon`, and add to `self._gods` dispatch registry. |
| **`olympus/boot.py`** | Modify | Add `poseidon` to the static `GOD_SUMMON_ORDER` list. |
| **`olympus/tests/conftest.py`** | Modify | Import `PoseidonGraph`, add `poseidon` fixture, and include in `all_gods` fixture dict. Update docstrings from "9 gods" to "10 gods". |
| **`olympus/tests/test_api_endpoints.py`** | Modify | Update assertions expecting 9 gods (lines 43, 49, 77) to assert 10 gods. |
| **`olympus/tests/test_boot_lifecycle.py`** | Modify | Update assertions expecting 9 gods (lines 61, 78, 93, 137) to assert 10 gods, and update comments. |
| **`olympus/tests/test_hera_invariant.py`** | Modify | Update comments and list arrays to include `poseidon` if necessary (line 155-157). |

---

## 5. Proposed File Diffs / Patches

### A. New File: `olympus/gods/poseidon.py`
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
from olympus.decree import _iso_now


class ContextStrategy(str, Enum):
    STANDARD          = "STANDARD"
    REDUCE_HISTORY    = "REDUCE_HISTORY"
    COMPRESS_MEMORY   = "COMPRESS_MEMORY"
    SWITCH_MODEL      = "SWITCH_MODEL"
    STRICT_TRUNCATION = "STRICT_TRUNCATION"


@dataclass
class ProviderHealth:
    provider:       str
    status:         str  # "HEALTHY" | "DEGRADED" | "UNAVAILABLE"
    avg_latency_ms: float
    error_rate:     float
    updated_at:     str = field(default_factory=_iso_now)


@dataclass
class UsageTelemetry:
    model:       str
    rpm_limit:   int
    tpm_limit:   int
    current_rpm: int
    current_tpm: int


class PoseidonHarness:
    """Harness to monitor API telemetry and determine context strategies under load."""

    def __init__(self) -> None:
        self.providers: dict[str, ProviderHealth] = {
            "openai":    ProviderHealth("openai", "HEALTHY", 1200.0, 0.0),
            "anthropic": ProviderHealth("anthropic", "HEALTHY", 1500.0, 0.0),
            "gemini":    ProviderHealth("gemini", "HEALTHY", 1000.0, 0.0),
        }
        self.telemetry: dict[str, UsageTelemetry] = {
            "claude-3-opus": UsageTelemetry("claude-3-opus", 50, 40000, 10, 8000),
            "gpt-4o":        UsageTelemetry("gpt-4o", 100, 80000, 20, 16000),
        }

    def calculate_load_score(self, model: str) -> float:
        tel = self.telemetry.get(model)
        if not tel:
            return 0.0

        rpm_ratio = tel.current_rpm / tel.rpm_limit if tel.rpm_limit > 0 else 0.0
        tpm_ratio = tel.current_tpm / tel.tpm_limit if tel.tpm_limit > 0 else 0.0

        provider = "anthropic" if "claude" in model else "openai"
        p_health = self.providers.get(provider)

        latency_factor = 0.0
        error_factor = 0.0
        if p_health:
            latency_factor = min(1.0, p_health.avg_latency_ms / 10000.0)
            error_factor = p_health.error_rate
            if p_health.status == "DEGRADED":
                error_factor = max(error_factor, 0.3)
            elif p_health.status == "UNAVAILABLE":
                error_factor = 1.0

        # Load equation weights: TPM (0.3), RPM (0.3), Latency (0.2), Error (0.2)
        load_score = (0.3 * tpm_ratio) + (0.3 * rpm_ratio) + (0.2 * latency_factor) + (0.2 * error_factor)
        return min(1.0, max(0.0, load_score))

    def recommend_strategy(self, load_score: float) -> dict[str, Any]:
        if load_score < 0.3:
            strategy = ContextStrategy.STANDARD
            budget_ratio = 1.0
            action = "Keep standard context window."
        elif load_score < 0.6:
            strategy = ContextStrategy.REDUCE_HISTORY
            budget_ratio = 0.75
            action = "Truncate older conversation history turns (limit history)."
        elif load_score < 0.8:
            strategy = ContextStrategy.COMPRESS_MEMORY
            budget_ratio = 0.50
            action = "Summarize memory and strip optional instruction prompts."
        elif load_score < 0.9:
            strategy = ContextStrategy.SWITCH_MODEL
            budget_ratio = 0.40
            action = "Fallback to faster/cheaper model and strip prompt headers."
        else:
            strategy = ContextStrategy.STRICT_TRUNCATION
            budget_ratio = 0.25
            action = "Strict truncation of everything except core context. Delay low-priority cycles."

        return {
            "load_score":         round(load_score, 3),
            "strategy":           strategy.value,
            "budget_ratio":       budget_ratio,
            "recommended_action": action,
        }


class PoseidonGraph(StandardGodContract):
    """
    Poseidon's context and telemetry supervisor graph.
    """

    god_id   = "poseidon"
    god_name = "Poseidon"
    sigil    = "🔱"

    def __init__(self) -> None:
        self.harness = PoseidonHarness()
        super().__init__()

    async def deliberate(self, proposal: MortalProposal) -> GodDecision:
        decree = proposal.decree
        model = decree.content.metadata.get("model", "claude-3-opus")

        load_score = self.harness.calculate_load_score(model)
        rec = self.harness.recommend_strategy(load_score)

        if load_score >= 0.90:
            return self._defer(proposal,
                f"Poseidon: high provider load/outage ({load_score:.2f}). "
                f"Action required: {rec['recommended_action']}"
            )

        return self._approve(proposal,
            f"Poseidon: streams healthy. Load Score: {load_score:.2f}. "
            f"Recommended Strategy: {rec['strategy']} (budget ratio: {rec['budget_ratio']:.0%})."
        )

    def build_graph(self):
        if not LANGGRAPH_AVAILABLE:
            return None

        builder = StateGraph(GodState)
        builder.add_node("intake",          self._node_intake)
        builder.add_node("telemetry_audit", self._node_telemetry_audit)
        builder.add_node("health_check",    self._node_health_check)
        builder.add_node("context_adjust",  self._node_context_adjust)
        builder.add_node("output",          self._node_output)

        builder.set_entry_point("intake")
        builder.add_edge("intake",          "telemetry_audit")
        builder.add_edge("telemetry_audit", "health_check")
        builder.add_edge("health_check",    "context_adjust")
        builder.add_edge("context_adjust",  "output")
        builder.add_edge("output",          END)

        return builder.compile(checkpointer=MemorySaver())

    async def _node_telemetry_audit(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        state.metadata["telemetry_checked"] = True
        return state

    async def _node_health_check(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        model = state.proposal.decree.content.metadata.get("model", "claude-3-opus")
        provider = "anthropic" if "claude" in model else "openai"
        p_health = self.harness.providers.get(provider)
        state.metadata["provider_status"] = p_health.status if p_health else "UNKNOWN"
        return state

    async def _node_context_adjust(self, state: GodState) -> GodState:
        if state.proposal is None or state.decision is not None:
            return state
        model = state.proposal.decree.content.metadata.get("model", "claude-3-opus")
        load_score = self.harness.calculate_load_score(model)
        rec = self.harness.recommend_strategy(load_score)
        state.metadata["context_recommendation"] = rec
        state.decision = await self.deliberate(state.proposal)
        return state
```

### B. Patch: `olympus/gods/base.py`
```diff
@@ -79,2 +79,3 @@
     "hephaestus": DivineEmphasis("hephaestus", 55, 0.8, 0.55, 0.5),
     "ares":       DivineEmphasis("ares",       50, 1.0, 0.60, 0.5),
+    "poseidon":   DivineEmphasis("poseidon",   60, 0.3, 0.60, 0.6),
 }
```

### C. Patch: `olympus/pantheon.yaml`
```diff
@@ -190,2 +190,16 @@
       veto_power: false
       quorum_required: false
+
+  - id: poseidon
+    name: Poseidon
+    epithet: Sovereign of the Streams
+    domain: context_and_telemetry
+    surface: telemetry_dashboard
+    color: "#5E81AC"
+    sigil: "🔱"
+    temperature: 0.3
+    emphasis: 6
+    responsibilities:
+      - Track model context limits and usage telemetry
+      - Monitor provider health, latency, and RPM/TPM rate limits
+      - Recommend context size adjustments under high system load
+    contract:
+      input: ["telemetry_metric", "rate_limit_alert", "load_signal"]
+      output: ["context_recommendation", "provider_status_update"]
+      veto_power: true
+      quorum_required: false
```

### D. Patch: `olympus/pantheon.py`
```diff
@@ -76,2 +76,3 @@
 from olympus.gods.hephaestus   import HephaestusGraph
 from olympus.gods.ares         import AresGraph
+from olympus.gods.poseidon     import PoseidonGraph
@@ -129,2 +130,3 @@
         self.ares       = AresGraph()
+        self.poseidon   = PoseidonGraph()
 
@@ -142,2 +144,3 @@
             "hephaestus": self.hephaestus,
             "ares":       self.ares,
+            "poseidon":   self.poseidon,
         }
```

### E. Patch: `olympus/boot.py`
```diff
@@ -71,2 +71,3 @@
     ("ares",        "Ares",        "⚔", "#BF616A"),
+    ("poseidon",    "Poseidon",    "🔱", "#5E81AC"),
 ]
```

### F. Patch: `olympus/tests/conftest.py`
```diff
@@ -31,2 +31,3 @@
 from olympus.gods.ares import AresGraph
+from olympus.gods.poseidon import PoseidonGraph
 
@@ -38,3 +39,3 @@
 def pantheon() -> Pantheon:
-    """Fresh Pantheon instance with all 9 gods — function-scoped."""
+    """Fresh Pantheon instance with all 10 gods — function-scoped."""
     return Pantheon()
@@ -82,2 +84,6 @@
 def ares() -> AresGraph:
     return AresGraph()
+
+@pytest.fixture
+def poseidon() -> PoseidonGraph:
+    return PoseidonGraph()
@@ -87,4 +93,4 @@
     zeus, hera, hades, athena, hermes, apollo,
-    hypnos, morpheus, hephaestus, ares,
+    hypnos, morpheus, hephaestus, ares, poseidon,
 ) -> dict:
-    """Dict of all 9 god graph fixtures keyed by god_id."""
+    """Dict of all 10 god graph fixtures keyed by god_id."""
     return {
@@ -101,2 +107,3 @@
         "hephaestus": hephaestus,
         "ares":       ares,
+        "poseidon":   poseidon,
     }
```

### G. Patch: `olympus/tests/test_api_endpoints.py`
```diff
@@ -38,2 +38,2 @@
     def test_returns_snapshot_with_nine_gods(self, client):
         resp = client.get("/pantheon/state")
         assert resp.status_code == 200
         body = resp.json()
         assert "gods" in body
-        assert len(body["gods"]) == 9
+        assert len(body["gods"]) == 10
 
     def test_snapshot_includes_emphasis(self, client):
         body = client.get("/pantheon/state").json()
         assert "emphasis" in body
         assert isinstance(body["emphasis"], dict)
-        assert len(body["emphasis"]) == 9
+        assert len(body["emphasis"]) == 10
 
 
@@ -75,2 +75,2 @@
     def test_get_emphasis_returns_nine_gods(self, client):
         body = client.get("/pantheon/emphasis").json()
-        assert len(body) == 9
+        assert len(body) == 10
```

### H. Patch: `olympus/tests/test_boot_lifecycle.py`
```diff
@@ -60,2 +60,2 @@
     def test_summon_order_has_nine_gods(self):
-        assert len(GOD_SUMMON_ORDER) == 9
+        assert len(GOD_SUMMON_ORDER) == 10
 
@@ -77,2 +77,2 @@
     def test_no_duplicate_god_ids(self):
         ids = [entry[0] for entry in GOD_SUMMON_ORDER]
-        assert len(ids) == 9
+        assert len(ids) == 10
 
@@ -87,2 +87,2 @@
         # that the final state is READY and all 9 gods are online.
         final = await run_boot_sequence()
         assert final.stage == Stage.READY
         assert final.stage_index == 5
         assert final.progress == 1.0
         assert final.completed_at is not None
-        assert len(final.gods_online) == 9
+        assert len(final.gods_online) == 10
         assert final.workers_active > 0
 
@@ -136,2 +136,2 @@
     async def test_node_summon_loads_all_nine_gods(self):
         out = await node_summon(BootState(stage=Stage.SUMMON))
         assert out.stage == Stage.ORIENT
         assert out.stage_index == 2
-        assert len(out.gods_online) == 9
+        assert len(out.gods_online) == 10
```

---

## 6. Verification Method

Once Poseidon is integrated by the implementer, the following verification commands can be run:
1. **Validation Gate**: Run the verification script:
   ```bash
   bash scripts/flow-verify.sh fast
   ```
2. **Pytest Suite**: Execute all unit and integration tests to verify the expanded pantheon is summoned and exposed correctly:
   ```bash
   python -m pytest olympus/tests -q
   ```
3. **Endpoint verification**: Run the API server locally:
   ```bash
   python olympus/api.py
   ```
   Perform a curl check to verify that `poseidon` is present in the gods lists and emphasis mappings:
   ```bash
   curl -s http://localhost:8008/pantheon/state | jq '.gods'
   curl -s http://localhost:8008/pantheon/emphasis
   ```
