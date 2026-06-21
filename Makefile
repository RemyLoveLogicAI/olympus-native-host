# ─────────────────────────────────────────────────────────────────────────────
# Makefile — HeartMesh Olympus workflow shortcuts
# ─────────────────────────────────────────────────────────────────────────────
# This is a thin convenience layer over `pnpm run flow:*` and the shell
# scripts under scripts/. Use whichever you prefer — both routes hit the
# same gates.
#
# `make help` for a list.
# ─────────────────────────────────────────────────────────────────────────────

SHELL := /usr/bin/env bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

.PHONY: help test verify tdd tdd-red tdd-green tdd-refactor loop \
        loops claim debug tune incident review ship doctor

help: ## Show this help.
	@printf '\nHeartMesh Olympus — workflow shortcuts\n\n'
	@printf '  %-14s %s\n' 'make test'      'run the full pytest suite'
	@printf '  %-14s %s\n' 'make verify'    'verification-before-done gate'
	@printf '  %-14s %s\n' 'make tdd-red'   'TDD red phase (requires test path)'
	@printf '  %-14s %s\n' 'make tdd-green' 'TDD green phase (requires test path)'
	@printf '  %-14s %s\n' 'make tdd-refactor' 'TDD refactor phase'
	@printf '  %-14s %s\n' 'make loop'      'show the loop front-door'
	@printf '  %-14s %s\n' 'make loops'     'list all available loops'
	@printf '  %-14s %s\n' 'make claim'     'verify a done claim'
	@printf '  %-14s %s\n' 'make debug'     'show the debug loop'
	@printf '  %-14s %s\n' 'make tune'      'show the tune loop'
	@printf '  %-14s %s\n' 'make incident'  'show the incident loop'
	@printf '  %-14s %s\n' 'make review'    'show the review loop'
	@printf '  %-14s %s\n' 'make ship'      'show the pre-ship loop'
	@printf '  %-14s %s\n' 'make doctor'    'fast verification (tests + typecheck)'
	@printf '\nFor TDD phases, pass the test path:\n\n'
	@printf '  make tdd-red    TEST=olympus/tests/test_foo.py\n'
	@printf '  make tdd-green  TEST=olympus/tests/test_foo.py\n'
	@printf '\nSee WORKFLOWS.md for the full picture.\n\n'

test: ## Run the full pytest suite
	pnpm run test

verify: ## Run the verification-before-done gate
	pnpm run flow:verify

tdd-red: ## TDD red phase — pass TEST=path/to/test_file.py
	@test -n "$${TEST:-}" || { echo "ERROR: set TEST=path/to/test.py" >&2; exit 2; }
	pnpm run flow:tdd:red -- "$$TEST"

tdd-green: ## TDD green phase — pass TEST=path/to/test_file.py
	@test -n "$${TEST:-}" || { echo "ERROR: set TEST=path/to/test.py" >&2; exit 2; }
	pnpm run flow:tdd:green -- "$$TEST"

tdd-refactor: ## TDD refactor phase
	pnpm run flow:tdd:refactor

tdd: ## Show the full TDD loop checklist
	pnpm run flow:loop -- tdd

loop: ## Open the loop front-door (alias: flow:loop)
	pnpm run flow:loop

loops: ## List all available loops
	pnpm run flow:loop -- list

claim: ## Verify a done/fixed/shipped claim
	pnpm run flow:loop -- claim

debug: ## Show the systematic debugging loop
	pnpm run flow:loop -- debug

tune: ## Show the autoresearch tuning loop
	pnpm run flow:loop -- tune

incident: ## Show the incident response loop
	pnpm run flow:loop -- incident

review: ## Show the code review loop
	pnpm run flow:loop -- review

ship: ## Show the pre-ship checklist
	pnpm run flow:loop -- ship

doctor: ## Fast verification — tests + typecheck, no lint
	pnpm run flow:doctor
