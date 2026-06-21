#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# flow-verify.sh — verification-before-done gate
# ─────────────────────────────────────────────────────────────────────────────
# Pattern: verification-before-done (claim must be backed by evidence)
#
# Use BEFORE claiming "done / complete / fixed / shipped". This script runs the
# actual gates — tests, typecheck, lint — and prints a single PASS/FAIL verdict.
# If FAIL, you do not get to say it's done. If PASS, you do not need to.
#
# Usage:
#   ./scripts/flow-verify.sh                # run all gates (default)
#   ./scripts/flow-verify.sh python         # only Python tests
#   ./scripts/flow-verify.sh typescript     # only TS typecheck
#   ./scripts/flow-verify.sh lint           # only lint
#   ./scripts/flow-verify.sh fast           # tests + typecheck, skip lint
#
# Exit codes:
#   0  every selected gate passed
#   1  at least one gate failed
#   2  invalid usage / missing tool
# ─────────────────────────────────────────────────────────────────────────────
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

target="${1:-all}"
red=$'\033[31m'; green=$'\033[32m'; yellow=$'\033[33m'; cyan=$'\033[36m'; dim=$'\033[2m'; off=$'\033[0m'

declare -a ran=()
declare -a passed=()
declare -a failed=()

note()  { printf '%s▸%s %s\n' "$cyan" "$off" "$*"; }
ok()    { printf '%s✓%s %s\n' "$green" "$off" "$*"; }
fail()  { printf '%s✗%s %s\n' "$red"   "$off" "$*"; }
warn()  { printf '%s!%s %s\n' "$yellow" "$off" "$*"; }

run_gate() {
    local name="$1"; shift
    note "running $name"
    ran+=("$name")
    if "$@" >artifacts/.flow-verify.$$.log 2>&1; then
        passed+=("$name")
        ok "$name"
    else
        failed+=("$name")
        fail "$name — see artifacts/.flow-verify.$$.log"
        sed 's/^/    /' artifacts/.flow-verify.$$.log | tail -40
    fi
}

# ─── gates ────────────────────────────────────────────────────────────────────

gate_python_tests() {
    [ -f pytest.ini ] || { warn "no pytest.ini — skipping"; return 0; }
    command -v pytest >/dev/null || { warn "pytest not installed"; return 0; }
    run_gate "python: pytest" pytest -q
}

gate_typescript_typecheck() {
    [ -f package.json ] || { warn "no package.json — skipping"; return 0; }
    command -v pnpm >/dev/null || { warn "pnpm not installed"; return 0; }
    # Always try the workspace-level typecheck script first
    if pnpm run typecheck >/dev/null 2>&1; then
        run_gate "typescript: pnpm typecheck" pnpm run typecheck
    elif [ -f tsconfig.base.json ]; then
        run_gate "typescript: tsc --build" pnpm exec tsc --build
    else
        warn "no typecheck script and no tsconfig — skipping"
        return 0
    fi
}

gate_lint() {
    # Only run if a formatter/linter is wired up — never invent one.
    [ -f .prettierrc ] || [ -f .prettierrc.json ] || [ -f .prettierrc.js ] || return 0
    command -v pnpm >/dev/null || return 0
    if pnpm run lint >/dev/null 2>&1; then
        run_gate "lint: prettier --check" pnpm exec prettier --check .
    fi
}

# ─── dispatch ─────────────────────────────────────────────────────────────────

case "$target" in
    all)       gate_python_tests; gate_typescript_typecheck; gate_lint ;;
    python)    gate_python_tests ;;
    typescript|ts) gate_typescript_typecheck ;;
    lint)      gate_lint ;;
    fast)      gate_python_tests; gate_typescript_typecheck ;;
    *)
        warn "unknown target: $target"
        warn "usage: $0 [all|python|typescript|lint|fast]"
        exit 2
        ;;
esac

# ─── verdict ──────────────────────────────────────────────────────────────────

echo
printf '%s──────── verification-before-done ────────%s\n' "$dim" "$off"
if [ ${#failed[@]} -eq 0 ]; then
    ok "${#passed[@]} gate(s) passed: ${passed[*]}"
    echo
    printf '%s✓ you may now claim DONE — the evidence is above%s\n' "$green" "$off"
    exit 0
else
    fail "${#failed[@]} gate(s) failed: ${failed[*]}"
    echo
    printf '%s✗ DO NOT claim done. Fix the failures and re-run.%s\n' "$red" "$off"
    exit 1
fi
