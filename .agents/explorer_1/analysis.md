# Poseidon Implementation Analysis & Plan

This report contains the findings, architectural analysis, and a detailed implementation plan/recommendations for integrating **Poseidon** as the 10th supervisor god in the HeartMesh Olympus Pantheon.

---

## 1. Codebase Investigation Findings

### 1.1 Base God Contract (`olympus/gods/base.py`)
- **`StandardGodContract`**: An abstract base class defining base properties like `god_id`, `god_name`, and `sigil`. The constructor maps emphasis from `GOD_DEFAULT_EMPHASIS` and calls `build_graph()` to set up the LangGraph StateGraph (if available).
- **`DivineEmphasis`**: Configures temperature, scheduling priority (`weight`), proposal threshold, and cycle priority.
- **`GOD_DEFAULT_EMPHASIS`**: A dictionary containing initial weights and temperatures for all supervisor gods. Currently, this dictionary includes 10 gods, but does NOT include `poseidon`.
- **Auto-defer and Approval Helpers**: Standard helper methods (`_auto_defer`, `_approve`, `_defer`) manipulate proposal states. No standard veto helper is provided on `StandardGodContract` (veto is usually mapped to custom logic or returns a `GodDecision` with `decision="VETOED"`).

### 1.2 Existing God Implementations (`olympus/gods/`)
- Gods inherit from `StandardGodContract`.
- **Apollo (`apollo.py`)**: Uses a custom `EvalHarness` representing mortal agents (`RubricGrader`, `HallucinationDetector`, etc.). It overrides `build_graph` to add custom nodes (`rubric_grade`, `hallucination`, `telemetry_emit`) in sequence. Its initialization instantiates `self.eval_harness = EvalHarness()` *before* invoking `super().__init__()` because `super().__init__()` triggers `build_graph()`.
- **Hera (`hera.py`)**: Handles the mandatory ethics & consent gate. Its `deliberate()` runs the proposal through `gate()` and either approves, conditionally approves, or defers.

### 1.3 Gods Export Map (`olympus/gods/__init__.py`)
- Exposes all supervisor god classes in its `__all__` list.
- Poseidon must be imported here and added to `__all__` to be available for imports.

### 1.4 Pantheon Configuration (`olympus/pantheon.yaml`)
- Configures gods under the `gods` block. Currently lists 9 canonical gods (`zeus`, `hera`, `athena`, `hephaestus`, `hermes`, `apollo`, `morpheus`, `hades`, `ares`).
- Poseidon needs to be appended to this list with sigil `🔱`, color `#5E81AC`, temperature `0.3`, default emphasis `6`, its inputs/outputs, and domain responsibilities.

### 1.5 Pantheon Orchestrator (`olympus/pantheon.py`)
- Wires all god supervisor graphs into a single governance layer.
- Instantiates all gods in the constructor, registering them in `self._gods`.
- Runs the `propose_decree()` pipeline, routing proposal types to appropriate gods.
- Defines `self._cosign_matrix` mapping proposal triggers to list of co-signing gods. We must append `"MEMORY_MUTATION": ["poseidon"]` to require Poseidon's authorization for memory operations.

### 1.6 Boot Machine (`olympus/boot.py`)
- Loops through `GOD_SUMMON_ORDER` to initialize each god during the `SUMMON` phase.
- Prints the gods online count in `node_ready` as `{len(state.gods_online)}/9`. This must be updated to `/10`.

### 1.7 Olympus Test Suite (`olympus/tests/`)
- **`conftest.py`**: Sets up test fixtures for individual gods and aggregates them in the `all_gods` fixture dict.
- **`test_api_endpoints.py`**: Asserts exactly 9 gods exist under the endpoint `/pantheon/state` and `/pantheon/emphasis`.
- **`test_boot_lifecycle.py`**: Asserts that `GOD_SUMMON_ORDER` has exactly 9 gods and `final.gods_online` is 9.
- **`test_hera_invariant.py`**: Asserts that memory operations from various domains trigger the Hera gate, referencing the council domains.

---

## 2. Specification for Poseidon God Graph

### 2.1 Metadata
- **God ID**: `poseidon`
- **Name**: `Poseidon`
- **Epithet**: `Sovereign of the Streams`
- **Domain**: `context_and_telemetry`
- **Surface**: `telemetry_dashboard`
- **Color**: `#5E81AC`
- **Sigil**: `🔱`
- **Default Divine Emphasis**: `DivineEmphasis("poseidon", 60, 0.3, 0.60, 0.6)`

### 2.2 Deliberative Stance
> *"Will this request drown the context? Are the provider streams healthy?"*

### 2.3 Responsibilities
- Monitor and track model context window thresholds and current request/token telemetry.
- Track provider health metrics (latency, error rates, status) for APIs (OpenAI, Anthropic, Gemini).
- Monitor rate limits (RPM/TPM window occupancy).
- Suggest adaptive context compression or fallback strategies under high load.

---

## 3. Context Adjuster Recommendation Engine

Under load, the Context Adjuster calculates a normalized **Load Score** ($L \in [0.0, 1.0]$):
$$L = 0.3 \cdot U_{\text{tpm}} + 0.3 \cdot U_{\text{rpm}} + 0.2 \cdot \min\left(1.0, \frac{\text{Latency}}{10.0}\right) + 0.2 \cdot \text{ErrorRate}$$

Where:
- $U_{\text{tpm}}$: TPM occupancy ratio (`current_tpm / tpm_limit`).
- $U_{\text{rpm}}$: RPM occupancy ratio (`current_rpm / rpm_limit`).
- $\text{Latency}$: Average provider latency in seconds.
- $\text{ErrorRate}$: Provider error rate (0.0 to 1.0).

### Recommendation Strategy Mapping

| Load Score ($L$) | Strategy | Budget Ratio | Recommended Action |
|---|---|---|---|
| **$L < 0.3$** | `STANDARD` | 100% | Keep standard context window. |
| **$0.3 \le L < 0.6$** | `REDUCE_HISTORY` | 75% | Truncate older conversation history turns. |
| **$0.6 \le L < 0.8$** | `COMPRESS_MEMORY` | 50% | Summarize conversation memory using RAG. |
| **$0.8 \le L < 0.9$** | `SWITCH_MODEL` | 40% | Fallback to a faster/cheaper model. |
| **$L \ge 0.9$** | `STRICT_TRUNCATION` | 25% | Strict truncation of all optional context. |

---

## 4. Implementation Recommendations & Diffs

### 4.1 New File: `olympus/gods/poseidon.py`
Create `olympus/gods/poseidon.py` containing:
- `ContextStrategy` Enum mapping to the strategies above.
- `ProviderHealth` and `UsageTelemetry` dataclasses.
- `PoseidonHarness` to track provider statuses and calculate load score/strategy.
- `PoseidonGraph` subclassing `StandardGodContract` with custom LangGraph nodes (`telemetry_audit`, `health_check`, `context_adjust`).

### 4.2 Codebase Modification Recommendations
1. **`olympus/gods/base.py`**:
   Add Poseidon's default emphasis parameters:
   ```python
   "poseidon":   DivineEmphasis("poseidon",   60, 0.3, 0.60, 0.6),
   ```
2. **`olympus/gods/__init__.py`**:
   Import `PoseidonGraph` and add it to `__all__`.
3. **`olympus/pantheon.yaml`**:
   Append Poseidon to the `gods` list:
   ```yaml
     - id: poseidon
       name: Poseidon
       epithet: Sovereign of the Streams
       domain: context_and_telemetry
       surface: telemetry_dashboard
       color: "#5E81AC"
       sigil: "🔱"
       temperature: 0.3
       emphasis: 6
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
4. **`olympus/pantheon.py`**:
   - Import `PoseidonGraph`.
   - Instantiate `self.poseidon = PoseidonGraph()`.
   - Add `"poseidon": self.poseidon` to `self._gods`.
   - Add `"MEMORY_MUTATION": ["poseidon"]` to `self._cosign_matrix`.
5. **`olympus/boot.py`**:
   - Add Poseidon to `GOD_SUMMON_ORDER`:
     ```python
     ("poseidon",    "Poseidon",    "🔱", "#5E81AC"),
     ```
   - Update `node_ready` logs to print out `/10` online gods.
6. **`olympus/api.py`**:
   - Add endpoints for `/pantheon/poseidon/limits` (`GET` and `POST`) and `/pantheon/poseidon/usage` (`GET`).
   - Add `PoseidonLimitsUpdate` Pydantic request body model.

---

## 5. Test Suite Updates

1. **`conftest.py`**:
   - Import `PoseidonGraph`.
   - Add a `poseidon()` fixture.
   - Inject `poseidon` into the `all_gods()` fixture and update docstrings to "10 gods".
2. **`test_api_endpoints.py`**:
   - Assert `len(body["gods"]) == 10` (was `9`).
   - Assert `len(body["emphasis"]) == 10` (was `9`).
3. **`test_boot_lifecycle.py`**:
   - Assert `len(GOD_SUMMON_ORDER) == 10` (was `9`).
   - Assert `len(ids) == 10` (was `9`).
   - Assert `len(final.gods_online) == 10` (was `9`).
4. **`test_hera_invariant.py`**:
   - Add `"poseidon"` to the `domains` list under `test_hera_gate_called_for_every_god_domain`.
5. **New Test File `olympus/tests/test_poseidon.py`**:
   - Implement unit tests covering `PoseidonHarness` calculation equations, strategy thresholds, and API routes.
