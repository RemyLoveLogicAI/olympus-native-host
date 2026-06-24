# Original User Request

## 2026-06-21T07:06:15Z

You are the Poseidon Core Implementer. Your task is to implement the core Poseidon god graph and integrate it with the Pantheon and Boot lifecycle in /Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub.

Please:
1. Write the global project planning document `PROJECT.md` at `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/PROJECT.md` using the exact content from `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/orchestrator/PROJECT.md`.
2. Create the file `olympus/gods/poseidon.py` implementing `StandardGodContract` from `olympus/gods/base.py`.
   - Implement `god_id = "poseidon"`, `god_name = "Poseidon"`, `sigil = "🔱"`.
   - Maintain an in-memory registry of LLM providers (e.g., Gemini, OpenAI, Anthropic) and models, tracking their available tokens, consumed tokens, requests per minute (RPM) limits, time limit windows per model, and provider status. Seed it with models (like `gemini-1.5-pro`, `gemini-1.5-flash`, `gpt-4o`, `gpt-4-turbo`, `claude-3-5-sonnet`, `claude-3-haiku`, `claude-3-opus`).
   - Implement `deliberate(proposal)`: Evaluate proposals based on resource/token constraints, returning `APPROVED` if under quota, `DEFERRED` if temporarily rate-limited (e.g. RPM limit reached, or token limit exceeded), or `VETOED` if requesting unavailable models/providers (status is offline or not registered). Act as a fluid context adjuster by recommending modified model parameter settings (e.g., scaling down temperature or reducing max tokens under heavy load - when token consumption > 70% of limit or RPM window is > 70% of limit).
   - Support updating limits dynamically via getters and setters (which the FastAPI bridge will call).
3. Register `PoseidonGraph` in `olympus/gods/__init__.py`.
4. Update `olympus/gods/base.py` to add `poseidon` to `GOD_DEFAULT_EMPHASIS`:
   `"poseidon": DivineEmphasis("poseidon", 50, 0.4, 0.55, 0.5)`
5. Update `olympus/pantheon.yaml` to register Poseidon under `gods` using color `#5E81AC`, sigil `🔱`, default temperature `0.4`, default weight `50`, domain `resource_management`, and appropriate responsibilities/contract.
6. Update `olympus/pantheon.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Instantiate `self.poseidon = PoseidonGraph()` in the `Pantheon` constructor.
   - Register it in `self._gods["poseidon"] = self.poseidon`.
   - Update the co-sign matrix `_cosign_matrix` to require `poseidon` co-signing for any proposal type related to memory or resource reallocation: `"MEMORY_MUTATION": ["poseidon"]`.
7. Update `olympus/boot.py`:
   - Add `("poseidon", "Poseidon", "🔱", "#5E81AC")` to `GOD_SUMMON_ORDER`.
   - If there are print statements or logs mentioning "/9", update them to "/10".

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Please write a handoff report documenting the changes made, verification results, and any details at `/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub/.agents/worker_poseidon_core/handoff.md`, then send a message back to the orchestrator (conversation ID: 4af19dd5-7aa8-4116-b789-0ecfd2f5d5c6).
