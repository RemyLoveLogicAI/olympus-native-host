#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# flow-loop.sh — pick the right bounded feedback loop for the task
# ─────────────────────────────────────────────────────────────────────────────
# Pattern: loop-library + verification-before-done + science
#
# Single front-door that maps a *task class* to the *expert loop* that fits it.
# A loop is bounded: it has explicit checks, a stop rule, and an output the
# caller can verify. No loop = no production change.
#
# Usage:
#   ./scripts/flow-loop.sh claim        # verify a "done" claim
#   ./scripts/flow-loop.sh tdd          # show TDD red→green→refactor steps
#   ./scripts/flow-loop.sh debug        # show systematic debugging loop
#   ./scripts/flow-loop.sh tune         # show autoresearch experiment loop
#   ./scripts/flow-loop.sh incident     # show incident response loop
#   ./scripts/flow-loop.sh review       # show code review loop
#   ./scripts/flow-loop.sh ship         # show pre-ship checklist
#   ./scripts/flow-loop.sh list         # list all available loops
#
# Exit codes:
#   0  loop printed and dispatched (or list shown)
#   2  unknown loop
# ─────────────────────────────────────────────────────────────────────────────
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

cmd="${1:-help}"
# Strip leading "--" that pnpm/npm insert when forwarding args.
case "$cmd" in
    --) cmd="${2:-help}" ;;
esac
red=$'\033[31m'; green=$'\033[32m'; yellow=$'\033[33m'; cyan=$'\033[36m'; dim=$'\033[2m'; off=$'\033[0m'
hdr()  { printf '\n%s━━━ %s ━━━%s\n' "$cyan" "$*" "$off"; }
ok()   { printf '%s✓%s %s\n' "$green" "$off" "$*"; }
fail() { printf '%s✗%s %s\n' "$red"   "$off" "$*"; }
warn() { printf '%s!%s %s\n' "$yellow" "$off" "$*"; }
step() { printf '  %s●%s %s\n' "$dim" "$off" "$*"; }

# ─── loop: claim (verification-before-done) ──────────────────────────────────

loop_claim() {
    hdr "CLAIM VERIFICATION LOOP  —  use before saying done/fixed/shipped"
    step "1. State the claim out loud (one sentence)."
    step "2. Run: ./scripts/flow-verify.sh"
    step "3. If exit 0 → claim is grounded in evidence → say done."
    step "4. If exit 1 → DO NOT claim done. Fix or report blocker."
    echo
    warn "stop rule: never bypass. 'It probably works' is not a claim."
    exec ./scripts/flow-verify.sh
}

# ─── loop: tdd ───────────────────────────────────────────────────────────────

loop_tdd() {
    hdr "TDD LOOP  —  red → green → refactor"
    step "1. RED:    ./scripts/flow-tdd.sh red    <test_path>"
    step "           → must show test FAILED for the right reason"
    step "2. GREEN:  write minimum code to pass"
    step "           ./scripts/flow-tdd.sh green  <test_path>"
    step "           → single test passes, full suite still green"
    step "3. REFACTOR: clean up without changing behavior"
    step "           ./scripts/flow-tdd.sh refactor"
    step "           → full suite still green"
    step "4. COMMIT: atomic, conventional, scoped to one test+change"
    echo
    warn "stop rule: if red phase test passes immediately, you wrote a tautology."
}

# ─── loop: debug ─────────────────────────────────────────────────────────────

loop_debug() {
    hdr "DEBUG LOOP  —  systematic-debugging + phase-gated-debugging"
    step "1. REPRODUCE — smallest input that triggers the bug"
    step "2. ISOLATE   — bisect: git log, test matrix, binary search"
    step "3. ROOT CAUSE — Five Whys / Fishbone; ask 'what does the evidence say?'"
    step "4. FIX       — minimum change that addresses the root cause"
    step "5. REGRESSION TEST — write the test that would have caught this"
    step "6. VERIFY    — ./scripts/flow-verify.sh"
    echo
    warn "stop rule: do not propose fixes until root cause is named. Symptom ≠ cause."
}

# ─── loop: tune (autoresearch-style) ─────────────────────────────────────────

loop_tune() {
    hdr "TUNE LOOP  —  autoresearch: try → measure → keep / discard"
    step "1. HYPOTHESIZE — what change might improve metric X?"
    step "2. RUN         — apply change, run benchmark, capture delta"
    step "3. KEEP / DISCARD — keep only if metric improves AND no regressions"
    step "4. RECORD      — note the change, the delta, and the evidence"
    step "5. ITERATE     — next hypothesis, repeat"
    step "6. STOP        — when N consecutive iterations yield no improvement"
    echo
    warn "stop rule: never keep a change without a positive measurement."
}

# ─── loop: incident ──────────────────────────────────────────────────────────

loop_incident() {
    hdr "INCIDENT LOOP  —  blameless postmortem discipline"
    step "1. STOP THE BLEED — mitigate first (revert, feature-flag off, rollback)"
    step "2. COMMUNICATE    — status to stakeholders; no speculation"
    step "3. ROOT CAUSE     — Five Whys / Fault Tree; humans are not root causes"
    step "4. FIX            — change the SYSTEM, not the person"
    step "5. POSTMORTEM     — blameless timeline + contributing factors + action items"
    step "6. PREVENT        — convert action items into tests / lints / gates"
    echo
    warn "stop rule: never close the incident without a written postmortem."
}

# ─── loop: review ────────────────────────────────────────────────────────────

loop_review() {
    hdr "REVIEW LOOP  —  code-review-checklist + differential-review"
    step "1. READ intent  — what is this change trying to do? Is that the right thing?"
    step "2. READ diff    — what did it actually do?"
    step "3. CHECK tests  — are new/changed paths covered? Do tests assert behavior?"
    step "4. CHECK edge cases — empty, null, max, unicode, concurrent, adversarial"
    step "5. CHECK failure modes — what could go wrong in production?"
    step "6. APPROVE / REQUEST CHANGES — with file:line evidence"
    echo
    warn "stop rule: never approve without running the change locally or in CI."
}

# ─── loop: ship ──────────────────────────────────────────────────────────────

loop_ship() {
    hdr "PRE-SHIP LOOP  —  what must be true before merge"
    step "1. ./scripts/flow-verify.sh        ← all gates green"
    step "2. git diff is scoped              ← one logical change"
    step "3. commit message is conventional  ← type(scope): subject"
    step "4. branch is up to date            ← rebase if needed"
    step "5. PR description has: why, what, how to verify, screenshots if UI"
    step "6. CI is green                     ← do not merge red"
    echo
    warn "stop rule: if any step fails, ship is blocked. No 'merge and fix later'."
}

# ─── loop: list ──────────────────────────────────────────────────────────────

loop_list() {
    hdr "AVAILABLE LOOPS  —  pick by task class, not by mood"
    printf '  %s%-12s %s%s\n' "$cyan" "claim"      "verify a 'done' claim — verification-before-done" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "tdd"        "write tests first — red/green/refactor" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "debug"      "reproduce → isolate → root cause → fix" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "tune"       "autoresearch — measure-driven improvement" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "incident"   "mitigate → communicate → postmortem" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "review"     "intent → diff → tests → edges → approve" "$off"
    printf '  %s%-12s %s%s\n' "$cyan" "ship"       "verify → scope → commit → CI green → merge" "$off"
    echo
    hdr "EXPERTS BEHIND THESE LOOPS"
    step "verification-before-done · loop-library · science · tdd"
    step "systematic-debugging · phase-gated-debugging · root-cause-analysis"
    step "autoresearch · postmortem-writing · code-review-checklist"
    step "deployment-procedures · atlas-contract"
}

# ─── dispatch ────────────────────────────────────────────────────────────────

case "$cmd" in
    claim)      loop_claim ;;
    tdd)        loop_tdd ;;
    debug)      loop_debug ;;
    tune)       loop_tune ;;
    incident)   loop_incident ;;
    review)     loop_review ;;
    ship)       loop_ship ;;
    list|ls)    loop_list ;;
    help|-h|--help) loop_list ;;
    *)          fail "unknown loop: $cmd"; loop_list; exit 2 ;;
esac

exit 0
