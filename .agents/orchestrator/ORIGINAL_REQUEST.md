# Original User Request

## 2026-06-21T12:02:00Z

You are the Poseidon Code Implementer worker agent. You are NOT the orchestrator. The orchestrator has delegated this implementation task to you. Therefore, the constraint against writing files directly does NOT apply to you; your specific role is to write the code files and run the tests.

Please perform the following exact steps:
1. Create the file `olympus/gods/poseidon.py` implementing `StandardGodContract` from `olympus/gods/base.py`.
   - Implement `god_id = "poseidon"`, `god_name = "Poseidon"`, `sigil = "🔱"`.
   - Maintain an in-memory registry of LLM providers (Gemini, OpenAI, Anthropic, etc.) and models, tracking their available tokens, consumed tokens, requests per minute (RPM) limits, time limit windows per model, and provider status. Seed it with models (`gemini-1.5-pro`, `gemini-1.5-flash`, `gpt-4o`, `gpt-4-turbo`, `claude-3-5-sonnet`, `claude-3-haiku`, `claude-3-opus`).
     Seed details:
     Gemini: gemini-1.5-pro, gemini-1.5-flash
     OpenAI: gpt-4o, gpt-4-turbo
     Anthropic: claude-3-5-sonnet, claude-3-haiku, claude-3-opus
     Default status: "online"
   - Implement `deliberate(proposal)`: Evaluate proposals based on resource/token constraints, returning `APPROVED` if under quota, `DEFERRED` if temporarily rate-limited (e.g. RPM limit reached, or token limit exceeded), or `VETOED` if requesting unavailable models/providers (status is offline or not registered). Act as a fluid context adjuster by recommending modified model parameter settings (e.g., scaling down temperature or reducing max tokens under heavy load - when token consumption > 70% of limit or RPM window is > 70% of limit).
     Specifically:
     - Check metadata of the proposal (`proposal.decree.content.metadata`) or proposal content for the target model or provider.
     - You should support looking up by `model` in the proposal metadata. If a model is requested, check if it's registered. If the model is not registered, or its provider status is offline/unavailable, return `VETOED`.
     - Check if token consumption `consumed_tokens + requested_tokens > available_tokens` or `current_rpm >= rpm_limit`. If so, return `DEFERRED`.
     - Otherwise, return `APPROVED`.
     - Act as a fluid context adjuster by recommending modified model parameter settings (e.g. scaling down temperature or reducing max tokens under heavy load - when token consumption > 70% of limit or RPM window is > 70% of limit). Recommend these settings inside the commentary of the decision or return it in the decision.
   - Support updating limits dynamically via getters and setters (which the FastAPI bridge will call):
     `get_limits()` -> returns dict of providers and models
     `set_model_limit(model, available_tokens=None, rpm_limit=None)` -> updates limits
     `set_provider_status(provider, status)` -> updates status
   - Define a minimal LangGraph StateGraph builder in `build_graph()` or reuse default. Since `StandardGodContract` already has a standard `build_graph()` implementation that uses `deliberate()`, you can either subclass or just inherit `build_graph()` directly.

2. Register `PoseidonGraph` in `olympus/gods/__init__.py`. Ensure it is imported and added to `__all__`.

3. Update `olympus/gods/base.py` to add `poseidon` to `GOD_DEFAULT_EMPHASIS`:
   `"poseidon": DivineEmphasis("poseidon", 50, 0.4, 0.55, 0.5)`

4. Update `olympus/pantheon.yaml` to register Poseidon under `gods` using color `#5E81AC`, sigil `🔱`, default temperature `0.4`, default weight `50`, domain `resource_management`, and appropriate responsibilities/contract.
   Example fields to append under `gods:` in `pantheon.yaml`:
   ```yaml
     - id: poseidon
       name: Poseidon
       epithet: Sovereign of the Streams
       domain: resource_management
       surface: telemetry_dashboard
       color: "#5E81AC"
       sigil: "🔱"
       temperature: 0.4
       emphasis: 5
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

5. Update `olympus/pantheon.py`:
   - Import `PoseidonGraph` from `olympus.gods.poseidon`.
   - Instantiate `self.poseidon = PoseidonGraph()` in the `Pantheon` constructor.
   - Register it in `self._gods["poseidon"] = self.poseidon`.
   - Update the co-sign matrix `_cosign_matrix` to require `poseidon` co-signing for any proposal type related to memory or resource reallocation: `"MEMORY_MUTATION": ["poseidon"]`.

6. Update `olympus/boot.py`:
   - Add `("poseidon", "Poseidon", "🔱", "#5E81AC")` to `GOD_SUMMON_ORDER`.
   - If there are print statements or logs mentioning "/9", update them to "/10". Specifically:
     In `node_ready`, change `print(f"  Gods online: {len(state.gods_online)}/9")` to `print(f"  Gods online: {len(state.gods_online)}/10")`.
     In `__main__`, change `print(f"  Gods: {len(final_state.gods_online)}/9 online")` to `print(f"  Gods: {len(final_state.gods_online)}/10 online")`.

7. Update test files to expect 10 gods instead of 9:
   - `olympus/tests/conftest.py`: Import `PoseidonGraph`, add `poseidon` fixture returning `PoseidonGraph()`, add `poseidon` to the `all_gods` fixture parameters list and dict, and update docstrings referencing "9 gods" to "10 gods".
   - `olympus/tests/test_api_endpoints.py`: Update the assertions checking for length of gods or emphasis from 9 to 10.
   - `olympus/tests/test_boot_lifecycle.py`: Update assertions checking for `GOD_SUMMON_ORDER` length, duplicate checks, and boot sequence results to expect 10 gods.
   - `olympus/tests/test_hera_invariant.py`: Update lists of domain gods to include `"poseidon"`.

8. Run tests:
   - `python -m pytest olympus/tests`
   - `bash scripts/flow-verify.sh fast`
   Ensure all tests compile and pass successfully.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Workspace directory is: /Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub
Please write the changes to the codebase and verify. Report back with the verification outputs.
When you are done, send a message to the orchestrator (conversation ID c08d3029-43a5-4b52-866b-dab98c51e304) with the files edited and the test results.
