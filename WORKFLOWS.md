# WORKFLOWS

> Tests, best practices, and bounded feedback loops — wired up from the
> installed skill library, exposed through a single entry point.

This doc is the short version. The scripts are the real thing.

## The front door

```bash
./scripts/flow-loop.sh list     # see every available loop
./scripts/flow-loop.sh <loop>   # run the loop's checklist
```

If you only ever run one command, run `./scripts/flow-loop.sh claim` before
saying "done" — it dispatches to `./scripts/flow-verify.sh` which is the
gating evidence.

## The loop-to-skill map

| Loop       | Script                                          | Expert skill(s) it implements |
|------------|-------------------------------------------------|--------------------------------|
| `claim`    | `flow-verify.sh` + `flow-loop.sh claim`         | `verification-before-done`, `atlas-contract` |
| `tdd`      | `flow-tdd.sh red\|green\|refactor`              | `tdd`, `tdd-workflow`, `testing-patterns` |
| `debug`    | `flow-loop.sh debug`                            | `systematic-debugging`, `phase-gated-debugging`, `root-cause-analysis` |
| `tune`     | `flow-loop.sh tune`                             | `autoresearch`, `science` |
| `incident` | `flow-loop.sh incident`                         | `postmortem-writing`, `incident-runbook-templates` |
| `review`   | `flow-loop.sh review`                           | `code-review-checklist`, `differential-review`, `receiving-code-review` |
| `ship`     | `flow-loop.sh ship`                             | `deployment-procedures`, `finishing-a-development-branch` |

## Rules of the road

1. **No claim without evidence.** "Done" must be followed by green
   `./scripts/flow-verify.sh`. If you cannot run it, you cannot claim it.
2. **Tests come first for new behavior.** `./scripts/flow-tdd.sh red` is the
   gate. If it passes immediately, you wrote a tautology — delete and rewrite.
3. **One loop per task class.** Don't run the debug loop for a tuning problem,
   don't run the tune loop for an incident. Pick by class, not by mood.
4. **Stop rules are non-negotiable.** Each loop has a `stop rule`. Read it
   before starting. The rule exists because a smarter future-you will be
   tempted to skip it.

## Scripts

| Script               | Purpose                                        |
|----------------------|------------------------------------------------|
| `flow-verify.sh`     | Run pytest + tsc + prettier as a single gate   |
| `flow-tdd.sh`        | Enforce red → green → refactor with phase locks |
| `flow-loop.sh`       | Front-door: list loops + dispatch a checklist  |

All scripts are at the repo root under `scripts/`. They are written in pure
POSIX bash so they work on macOS, Linux, and any CI runner. No new
dependencies are required to run them — they use tools already on the path
(`bash`, `pytest`, `pnpm`, `node`).

## When the loops aren't enough

If a loop fails repeatedly and you can't get it green, that is data. The
`debug` loop is for that. If a loop completes but the change still feels
wrong in production, the `incident` loop is for that. If a loop optimized
one metric and regressed another, the `tune` loop is for that.

Loops are not bureaucracy — they are the cheapest way to keep future-you
from re-discovering the same lesson.

## Adding a new loop

1. Add a `case` branch and a `loop_*` function to `scripts/flow-loop.sh`.
2. Cite the expert skill it implements in the script's header.
3. Add a row to the loop-to-skill map above.
4. Run `./scripts/flow-loop.sh list` to confirm it appears.
