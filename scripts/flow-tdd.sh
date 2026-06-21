#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# flow-tdd.sh — Test-Driven Development red→green→refactor driver
# ─────────────────────────────────────────────────────────────────────────────
# Pattern: TDD red-green-refactor + testing-patterns
#
# Three phases. The script BLOCKS progression if invariants are violated:
#
#   red      — write a failing test. Must FAIL before any implementation.
#              We collect-only to confirm the test exists, then run it and
#              require a failing exit code.
#   green    — write the minimum code to pass. Must turn the test green.
#              Run only the named test, then the full suite.
#   refactor — clean up without changing behavior. Full suite must stay green.
#
# Usage:
#   ./scripts/flow-tdd.sh red      olympus/tests/test_new_feature.py
#   ./scripts/flow-tdd.sh green    olympus/tests/test_new_feature.py
#   ./scripts/flow-tdd.sh refactor
#
# Exit codes:
#   0  phase succeeded
#   1  phase failed (test didn't behave as required)
#   2  invalid usage
# ─────────────────────────────────────────────────────────────────────────────
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

phase="${1:-}"
target="${2:-}"

# Strip a leading "--" that pnpm/npm insert when forwarding args.
# After stripping, the rest of $@ shifts down by one position.
if [ "$phase" = "--" ]; then
    shift
    phase="${1:-}"
    target="${2:-}"
fi

if [ -z "$phase" ] || [ "$phase" = "--help" ] || [ "$phase" = "-h" ]; then
    sed -n '3,28p' "$0"
    exit 2
fi

red=$'\033[31m'; green=$'\033[32m'; yellow=$'\033[33m'; cyan=$'\033[36m'; dim=$'\033[2m'; off=$'\033[0m'
note()  { printf '%s▸%s %s\n' "$cyan" "$off" "$*"; }
ok()    { printf '%s✓%s %s\n' "$green" "$off" "$*"; }
fail()  { printf '%s✗%s %s\n' "$red"   "$off" "$*"; }

command -v pytest >/dev/null || { fail "pytest not on PATH — install first"; exit 2; }

# ─── red phase ────────────────────────────────────────────────────────────────

phase_red() {
    [ -n "$target" ] || { fail "red phase requires a test file: $0 red <test_path>"; exit 2; }
    [ -f "$target" ] || { fail "test file not found: $target"; exit 1; }

    note "phase: RED — verifying $target exists and is collected"
    if ! pytest --collect-only -q "$target" >/dev/null 2>&1; then
        fail "pytest could not collect $target"
        pytest --collect-only "$target"
        exit 1
    fi
    ok "test file collected by pytest"

    note "phase: RED — running $target and REQUIRE FAILURE"
    if pytest -q "$target" >/tmp/flow-tdd-red.$$.log 2>&1; then
        fail "test PASSED in red phase — you wrote a test with no failing behavior"
        sed 's/^/    /' /tmp/flow-tdd-red.$$.log | tail -30
        echo
        printf '%s→ write a test that fails for the right reason, then re-run%s\n' "$yellow" "$off"
        exit 1
    fi
    ok "test FAILED as required in red phase"
    note "next: implement the minimum code to make $target pass, then run: $0 green $target"
}

# ─── green phase ──────────────────────────────────────────────────────────────

phase_green() {
    [ -n "$target" ] || { fail "green phase requires a test file: $0 green <test_path>"; exit 2; }
    [ -f "$target" ] || { fail "test file not found: $target"; exit 1; }

    note "phase: GREEN — running $target and REQUIRE PASS"
    if pytest -q "$target" >/tmp/flow-tdd-green.$$.log 2>&1; then
        ok "$target passes"
    else
        fail "$target still failing"
        sed 's/^/    /' /tmp/flow-tdd-green.$$.log | tail -40
        exit 1
    fi

    note "phase: GREEN — running FULL suite to detect regressions"
    if pytest -q >/tmp/flow-tdd-green-all.$$.log 2>&1; then
        ok "full suite still green"
        note "next: refactor without changing behavior, then: $0 refactor"
    else
        fail "full suite has regressions"
        sed 's/^/    /' /tmp/flow-tdd-green-all.$$.log | tail -40
        exit 1
    fi
}

# ─── refactor phase ──────────────────────────────────────────────────────────

phase_refactor() {
    note "phase: REFACTOR — running FULL suite, must stay green"
    if pytest -q >/tmp/flow-tdd-refactor.$$.log 2>&1; then
        ok "full suite green after refactor"
        note "next: commit (atomic, conventional)"
    else
        fail "refactor broke the suite"
        sed 's/^/    /' /tmp/flow-tdd-refactor.$$.log | tail -40
        exit 1
    fi
}

# ─── dispatch ────────────────────────────────────────────────────────────────

case "$phase" in
    red)      phase_red ;;
    green)    phase_green ;;
    refactor) phase_refactor ;;
    *)        fail "unknown phase: $phase (use red|green|refactor)"; exit 2 ;;
esac

exit 0
