# Original User Request

## Initial Request — 2026-06-21T07:01:54Z

Implement Poseidon, a new resource-governance supervisor God graph, into the HeartMesh Olympus Pantheon. Poseidon will govern mortal worker compute/memory pool consumption, manage external API limits, and throttle rate-limited operations, fully integrated with the FastAPI bridge and covered by comprehensive unit tests.

Working directory: /Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub
Integrity mode: benchmark

## Requirements

### R1. Poseidon God Graph Implementation
- Create `olympus/gods/poseidon.py` implementing `StandardGodContract` from `olympus/gods/base.py`.
- Poseidon's god ID must be `poseidon`, name `Poseidon`, epithet `Sovereign of the Depths`, and domain `resource_management`.
- It must maintain an in-memory registry of LLM providers (e.g., Gemini, OpenAI, Anthropic) and models, tracking their available tokens, consumed tokens, requests per minute (RPM) limits, time limit windows per model, and provider status.
- In `deliberate()`, Poseidon must evaluate proposals based on resource/token constraints, returning `APPROVED` if under quota, `DEFERRED` if temporarily rate-limited, or `VETOED` if requesting unavailable models/providers. It should also act as a fluid context adjuster by recommending modified model parameter settings (e.g., scaling down temperature or reducing max tokens under heavy load).

### R2. Pantheon Integration
- Register Poseidon under `gods` in `olympus/pantheon.yaml` using color `#5E81AC`, sigil `🔱`, default temperature `0.4`, default weight `50`.
- Initialize `PoseidonGraph` inside the `Pantheon` constructor in `olympus/pantheon.py` and register it in `self._gods`.
- Update the co-sign matrix `_cosign_matrix` in `olympus/pantheon.py` to require `poseidon` co-signing for any proposal type related to memory or resource reallocation (e.g., `MEMORY_MUTATION`).

### R3. FastAPI Bridge Endpoints
- Implement `GET` and `POST` `/pantheon/poseidon/limits` in `olympus/api.py` to retrieve and set limits/quotas.
- Implement `GET` `/pantheon/poseidon/usage` in `olympus/api.py` to retrieve current token/request usage telemetry and provider statuses.

### R4. Test Coverage
- Implement unit tests specifically targeting Poseidon's deliberate logic, limits configuration, usage telemetry, and Pantheon integration.
- Ensure all new and existing tests pass.

## Acceptance Criteria

### Divine Contract
- [ ] Poseidon is registered in `pantheon.yaml` with the correct schema, sigil, and attributes.
- [ ] Poseidon correctly implements `StandardGodContract` and registers within `Pantheon._gods`.
- [ ] `deliberate()` accurately tracks in-memory token/request quotas per model/provider and yields appropriate `APPROVED`, `DEFERRED`, or `VETOED` decisions based on usage.

### API Bridge
- [ ] `/pantheon/poseidon/limits` supports `GET` (returns all current model limits and availability) and `POST` (updates/reconfigures limits).
- [ ] `/pantheon/poseidon/usage` returns correct usage telemetry in JSON format.

### Verification and Stability
- [ ] Direct unit tests cover the new Poseidon endpoints and deliberation rules.
- [ ] Running the test suite (`python -m pytest olympus/tests`) completes with all tests passing (284+ passing tests, 0 failures).
