import sys
import os
import asyncio

# Setup paths
root_dir = "/Users/lovelogic/Downloads/ReplitExport-pokelovelogic/Visionary-Blueprint-Hub"
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, ".venv/lib/python3.12/site-packages"))

# Mock pytest
import types
pytest_mock = types.ModuleType("pytest")
pytest_mock.fixture = lambda f: f
class MarkMock:
    def asyncio(self, f):
        return f
pytest_mock.mark = MarkMock()
sys.modules["pytest"] = pytest_mock

# Now import PoseidonGraph and the test dependencies
from olympus.gods.poseidon import PoseidonGraph
from olympus.decree import Decree, DecreeContent, DecreeState, ProposalType, ProposalOrigin
from olympus.gods.base import MortalProposal, GodDecision

def make_proposal(model: str, tokens: int = 1000) -> MortalProposal:
    decree = Decree(
        proposal_origin=ProposalOrigin(
            mortal_agent_id="test-mortal",
            god_domain="poseidon",
        ),
        content=DecreeContent(
            title="Test Resource Request",
            body="Resource allocation test",
            proposal_type=ProposalType.MEMORY_MUTATION,
            affects_memory=True,
            metadata={"model": model, "tokens": tokens}
        ),
    )
    return MortalProposal(
        proposal_id="test-proposal-id",
        originating_agent="test-mortal",
        target_god="poseidon",
        decree=decree,
        confidence=0.9
    )

async def test_deliberate_approved(poseidon):
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "APPROVED"
    assert "APPROVED" in decision.commentary
    assert poseidon.models["gpt-4o"]["current_rpm"] == 1
    assert poseidon.models["gpt-4o"]["consumed_tokens"] == 1000

async def test_deliberate_vetoed_unregistered(poseidon):
    prop = make_proposal("non-existent-model", tokens=1000)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "VETOED"
    assert "not registered" in decision.commentary
    assert prop.decree.state == DecreeState.VETOED
    assert prop.decree.dissenting_god == "poseidon"

async def test_deliberate_vetoed_offline(poseidon):
    poseidon.set_provider_status("openai", "offline")
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "VETOED"
    assert "is currently 'offline'" in decision.commentary
    assert prop.decree.state == DecreeState.VETOED

async def test_deliberate_deferred_token_limit(poseidon):
    poseidon.set_model_limit("gpt-4o", available_tokens=500)
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "DEFERRED"
    assert "Quota exceeded" in decision.commentary

async def test_deliberate_deferred_rpm_limit(poseidon):
    poseidon.set_model_limit("gpt-4o", rpm_limit=0)
    prop = make_proposal("gpt-4o", tokens=1000)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "DEFERRED"
    assert "Rate limited" in decision.commentary

async def test_deliberate_under_heavy_load(poseidon):
    poseidon.set_model_limit("gpt-4o", available_tokens=1000, rpm_limit=10)
    poseidon.models["gpt-4o"]["consumed_tokens"] = 750
    prop = make_proposal("gpt-4o", tokens=100)
    decision = await poseidon.deliberate(prop)
    assert decision.decision == "APPROVED"
    assert "APPROVED under load" in decision.commentary
    assert "context_recommendation" in prop.decree.content.metadata
    recommendation = prop.decree.content.metadata["context_recommendation"]
    assert recommendation["temperature"] == 0.1
    assert recommendation["max_tokens"] == 500

async def run_all():
    print("Running Poseidon unit tests...")
    tests = [
        test_deliberate_approved,
        test_deliberate_vetoed_unregistered,
        test_deliberate_vetoed_offline,
        test_deliberate_deferred_token_limit,
        test_deliberate_deferred_rpm_limit,
        test_deliberate_under_heavy_load
    ]
    passed = 0
    for test in tests:
        poseidon = PoseidonGraph()
        try:
            await test(poseidon)
            print(f"  [PASS] {test.__name__}")
            passed += 1
        except AssertionError as e:
            print(f"  [FAIL] {test.__name__}: AssertionError")
            import traceback
            traceback.print_exc()
        except Exception as e:
            print(f"  [ERROR] {test.__name__}: {e}")
            import traceback
            traceback.print_exc()
    print(f"Verification complete: {passed}/{len(tests)} tests passed.")
    if passed < len(tests):
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(run_all())
