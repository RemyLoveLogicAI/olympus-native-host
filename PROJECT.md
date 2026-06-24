# Project: HeartMesh Olympus Poseidon Integration

## Architecture
- HeartMesh Olympus Pantheon is a supervisor layer written using FastAPI and LangGraph.
- Poseidon governs context management, provider health telemetry, and RPM/TPM rate limits.
- Wires into `Pantheon` registry and boot stages, exposed via endpoints in `api.py`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Poseidon Implementation | Create `olympus/gods/poseidon.py` with standard god contract and load adjusting logic | None | PLANNED |
| 2 | Pantheon & Boot Integration | Register Poseidon in `base.py`, `pantheon.yaml`, `pantheon.py`, `boot.py` | M1 | PLANNED |
| 3 | FastAPI API Bridge | Implement endpoints for `/pantheon/poseidon/limits` (GET/POST) and `/pantheon/poseidon/usage` (GET) in `api.py` | M2 | PLANNED |
| 4 | Test Coverage & Verification | Add unit tests for Poseidon Graph & endpoints, update existing test counts, and pass quality gate | M3 | PLANNED |

## Interface Contracts
### API Bridge ↔ Poseidon
- `GET /pantheon/poseidon/limits`: returns model limits, RPM, provider status.
- `POST /pantheon/poseidon/limits`: updates limits.
- `GET /pantheon/poseidon/usage`: returns usage telemetry.
