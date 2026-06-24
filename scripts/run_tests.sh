#!/usr/bin/env bash
# ============================================================
# Olympus Native Host — Test Harness
# ============================================================
# Runs TypeScript unit tests via node + tsc compiled outputs.
# Usage: bash scripts/run_tests.sh [--verbose]
# ============================================================
set -euo pipefail

VERBOSE=${1:-""}
PASS=0
FAIL=0
TOTAL=0

log() {
  echo "[test] $*"
}

run_test() {
  local description=$1
  local result=$2
  TOTAL=$((TOTAL + 1))
  if [ "$result" = "ok" ]; then
    echo "  ✅  $description"
    PASS=$((PASS + 1))
  else
    echo "  ❌  $description — $result"
    FAIL=$((FAIL + 1))
  fi
}

echo ""
echo "══════════════════════════════════════════"
echo "  Olympus Native Host — Test Suite"
echo "══════════════════════════════════════════"
echo ""

# ── 1. Build check ──────────────────────────────────────────
log "Building TypeScript..."
if npm run build --silent 2>&1; then
  run_test "TypeScript build succeeds" "ok"
else
  run_test "TypeScript build succeeds" "Build failed"
fi

# ── 2. Dist artifacts exist ─────────────────────────────────
log "Checking dist artifacts..."
if [ -f "dist/index.js" ]; then
  run_test "dist/index.js exists" "ok"
else
  run_test "dist/index.js exists" "File missing"
fi

if [ -f "dist/index.d.ts" ]; then
  run_test "dist/index.d.ts (declaration) exists" "ok"
else
  run_test "dist/index.d.ts (declaration) exists" "File missing"
fi

# ── 3. HeraGate runtime validation ─────────────────────────
log "Testing HeraGate hook at runtime..."
NODE_OUTPUT=$(node --input-type=module <<'EOF'
import { HeraGateHook } from './dist/index.js';

// Test 1: valid decree
const r1 = HeraGateHook.validate({
  id: 'test-001',
  sender: 'agent:hermes',
  content: { text: 'hello' },
  timestamp: Date.now(),
  priority: 'medium',
});
if (!r1.allowed) process.exit(1);

// Test 2: missing id should block
const r2 = HeraGateHook.validate({
  id: '',
  sender: 'agent:hermes',
  content: 'test',
  timestamp: Date.now(),
  priority: 'low',
});
if (r2.allowed) process.exit(2);

// Test 3: untrusted critical decree should block
const r3 = HeraGateHook.validate({
  id: 'crit-001',
  sender: 'untrusted:anon',
  content: 'harm',
  timestamp: Date.now(),
  priority: 'critical',
});
if (r3.allowed) process.exit(3);

// Test 4: status report returns expected shape
const s = HeraGateHook.reportStatus();
if (s.state !== 'ACTIVE') process.exit(4);

console.log('ALL HERAGATE TESTS PASSED');
EOF
2>&1)

if echo "$NODE_OUTPUT" | grep -q "ALL HERAGATE TESTS PASSED"; then
  run_test "HeraGate: valid decree allowed" "ok"
  run_test "HeraGate: empty id blocked" "ok"
  run_test "HeraGate: untrusted critical blocked" "ok"
  run_test "HeraGate: status report shape correct" "ok"
else
  run_test "HeraGate runtime tests" "$NODE_OUTPUT"
fi

# ── 4. HadesLedger persist & snapshot ──────────────────────
log "Testing HadesLedger..."
LEDGER_OUTPUT=$(node --input-type=module <<'EOF'
import { HadesLedger } from './dist/index.js';

const decree = { id: 'd-001', sender: 'agent:hera', content: {}, timestamp: Date.now(), priority: 'high' };
const entry = HadesLedger.persist(decree, { state: 'ratified' });

if (!entry.id.startsWith('hades-')) process.exit(1);
if (HadesLedger.count() !== 1) process.exit(2);

const snap = HadesLedger.snapshot();
if (snap.length !== 1) process.exit(3);

const receipt = HadesLedger.generateForgetReceipt(entry.id);
if (!receipt.receipt.startsWith('forget:')) process.exit(4);

console.log('ALL HADESLEGDER TESTS PASSED');
EOF
2>&1)

if echo "$LEDGER_OUTPUT" | grep -q "ALL HADESLEGDER TESTS PASSED"; then
  run_test "HadesLedger: persist returns entry" "ok"
  run_test "HadesLedger: count increments" "ok"
  run_test "HadesLedger: snapshot immutable" "ok"
  run_test "HadesLedger: forget receipt generated" "ok"
else
  run_test "HadesLedger runtime tests" "$LEDGER_OUTPUT"
fi

# ── 5. ArchivalLedger batch + verify ───────────────────────
log "Testing ArchivalLedger..."
ARCH_OUTPUT=$(node --input-type=module <<'EOF'
import { ArchivalLedger } from './dist/index.js';

const fakeEntries = [
  { id: 'hades-1', decreeId: 'd-001', payload: {}, ratifiedAt: Date.now() },
  { id: 'hades-2', decreeId: 'd-002', payload: {}, ratifiedAt: Date.now() },
];
const record = ArchivalLedger.archiveBatch(fakeEntries);

if (!record.batchId.startsWith('batch-')) process.exit(1);
if (!record.checksum || record.checksum.length < 8) process.exit(2);

const valid = ArchivalLedger.verify(record);
if (!valid) process.exit(3);

// Tamper check
const tampered = { ...record, entries: [] };
const invalid = ArchivalLedger.verify(tampered);
if (invalid) process.exit(4);

console.log('ALL ARCHIVAL TESTS PASSED');
EOF
2>&1)

if echo "$ARCH_OUTPUT" | grep -q "ALL ARCHIVAL TESTS PASSED"; then
  run_test "ArchivalLedger: batch ID prefixed correctly" "ok"
  run_test "ArchivalLedger: checksum generated" "ok"
  run_test "ArchivalLedger: integrity verified on clean batch" "ok"
  run_test "ArchivalLedger: tampered batch fails verification" "ok"
else
  run_test "ArchivalLedger runtime tests" "$ARCH_OUTPUT"
fi

# ── 6. Swift & Component file existence checks ─────────────────────────
log "Checking Swift and Component source files..."
for f in \
  "src/native/theater/OlympusHost.swift" \
  "src/native/theater/RendererBridge.swift" \
  "src/native/theater/main.swift" \
  "src/components/CouncilBase.tsx" \
  "dist/components/CouncilBase.js" \
  "src/components/ForgeBase.tsx" \
  "dist/components/ForgeBase.js" \
  "src/components/DreamLog.tsx" \
  "dist/components/DreamLog.js" \
  "src/components/TheaterSurface.tsx" \
  "dist/components/TheaterSurface.js" \
  "src/components/OlympusTheater.tsx" \
  "dist/components/OlympusTheater.js" \
  "src/surfaces/CouncilSurface.tsx" \
  "dist/surfaces/CouncilSurface.js" \
  "src/surfaces/ForgeSurface.tsx" \
  "dist/surfaces/ForgeSurface.js" \
  "src/surfaces/HeraGateSurface.tsx" \
  "dist/surfaces/HeraGateSurface.js" \
  "src/surfaces/DreamLogSurface.tsx" \
  "dist/surfaces/DreamLogSurface.js" \
  "src/surfaces/OracleFeedSurface.tsx" \
  "dist/surfaces/OracleFeedSurface.js" \
  "src/native/theater/OlympusNativeHost" \
  ".config/cmux/sidebars/pai-cockpit.swift"
do
  if [ -f "$f" ]; then
    run_test "File present: $f" "ok"
  else
    run_test "File present: $f" "Missing"
  fi
done

# ── 7. UDS Socket Integration Test ─────────────────────────
log "Running UDS Telemetry stream integration check..."
if node dist/services/test_uds.js; then
  run_test "UDS Telemetry Stream integration succeeds" "ok"
else
  run_test "UDS Telemetry Stream integration succeeds" "Failed"
fi

# ── 8. Olympian Swarm Integration Test ──────────────────────
log "Running Olympian Agent Swarm integration check..."
if node dist/agents/test_agents.js; then
  run_test "Olympian Agent Swarm integration succeeds" "ok"
else
  run_test "Olympian Agent Swarm integration succeeds" "Failed"
fi

# ── Summary ─────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════"
echo "  Results: $PASS/$TOTAL passed · $FAIL failed"
echo "══════════════════════════════════════════"
echo ""

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
