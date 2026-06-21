#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# install-hooks.sh — install git hooks from scripts/githooks/ into .git/hooks/
# ─────────────────────────────────────────────────────────────────────────────
# Why this exists:
#   We use a raw git hook (not husky) because:
#   - No new devDependency. Works in any clone with no install step.
#   - The hook itself is one file that just calls ./scripts/flow-verify.sh.
#   - Husky would add a wrapper for the sake of a wrapper.
#
# Usage:
#   ./scripts/install-hooks.sh          # install
#   ./scripts/install-hooks.sh --remove # uninstall
# ─────────────────────────────────────────────────────────────────────────────
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOOKS_SRC="$ROOT/scripts/githooks"
HOOKS_DST="$ROOT/.git/hooks"

if [ "${1:-}" = "--remove" ] || [ "${1:-}" = "-r" ]; then
    [ -f "$HOOKS_DST/pre-commit" ] && rm "$HOOKS_DST/pre-commit" && echo "removed pre-commit"
    exit 0
fi

if [ ! -d "$ROOT/.git" ]; then
    echo "error: not a git repo: $ROOT" >&2
    exit 2
fi

mkdir -p "$HOOKS_DST"
installed=0
for src in "$HOOKS_SRC"/*; do
    [ -f "$src" ] || continue
    name="$(basename "$src")"
    dst="$HOOKS_DST/$name"
    cp "$src" "$dst"
    chmod +x "$dst"
    echo "installed $name → $dst"
    installed=$((installed + 1))
done

if [ "$installed" -eq 0 ]; then
    echo "no hooks found in $HOOKS_SRC" >&2
    exit 1
fi

echo
echo "Hooks active. Test with: git commit --allow-empty -m 'test'"
echo "Bypass once with:       git commit --no-verify"
