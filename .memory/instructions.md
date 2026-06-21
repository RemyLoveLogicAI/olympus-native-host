# Instructions

Use **bd** for task tracking. Run `bd prime`, inspect ready work, claim with
`bd update <id> --claim`, and close only after verification.

## Runnable Commands

Use **pnpm** only for Node workspace commands.

| Task | Command |
|------|---------|
| Install Node deps | `pnpm install --frozen-lockfile` |
| Install Python test deps | `python -m pip install -e .[test]` |
| Dev docs server | `pnpm run docs:dev` |
| Build docs | `pnpm run docs:build` |
| Preview docs | `pnpm run docs:preview` |
| Typecheck | `pnpm run typecheck` |
| Python tests | `python -m pytest olympus/tests -q` |
| All tests | `pnpm run test` |
| Fast verification gate | `bash scripts/flow-verify.sh fast` |
| Full verification gate | `bash scripts/flow-verify.sh` |
| Staged diff lint | `git diff --cached --check` |
| Static/security scan | `.codacy/cli.sh analyze <path>` |

Before claiming done, run `bash scripts/flow-verify.sh fast`.
