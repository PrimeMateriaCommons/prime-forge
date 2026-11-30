#!/usr/bin/env bash
# check_lake_toolchain.sh — monorepo-wide skeleton guard (ADR-PML-057).
#
# ADR-PML-057: promote the Foundry scripts/check_lake_toolchain.sh pattern to a
# monorepo-wide check that each package's carrier says what the package thinks
# it says, and that the first binary on PATH answers the root pin (prevents the
# PATH-shadowing class from breaking a build unobserved).
#
# Fails on:
#   1. no repository-root lean-toolchain;
#   2. a resolved `lean` whose version disagrees with the root pin;
#   3. a registered package whose own `lean-toolchain` differs from its declared
#      pin (delta registry in /TOOLCHAIN.md); for LexLean and PrismPM every
#      tree `lean-toolchain` must equal the declared pin.
#
# Legacy frozen project pins inside the Foundry subtree (Foundations/, Models/,
# packages/rust/, ...) are *inventoried* by scripts/toolchain-plane.py, not
# gated here; they belong to frozen snapshots, not the operative plane.
#
# Usage: bash scripts/check_lake_toolchain.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIN_FILE="$ROOT/lean-toolchain"

if [[ ! -f "$PIN_FILE" ]]; then
  echo "check-toolchain: FAIL — missing repository-root $PIN_FILE (root pin)"
  exit 1
fi

ROOT_PIN="$(tr -d '[:space:]' < "$PIN_FILE")"
ROOT_VER="${ROOT_PIN##*:}"
ROOT_VER="${ROOT_VER#v}"

command -v lean >/dev/null 2>&1 || {
  echo "check-toolchain: FAIL — 'lean' not found on PATH"
  exit 1
}

ACTUAL="$(lean --version 2>&1)"
ACTUAL_VER="$(printf '%s' "$ACTUAL" | sed -n 's/.*version \([^ ,]*\).*/\1/p')"
if [[ -z "$ACTUAL_VER" ]]; then
  echo "check-toolchain: FAIL — could not parse 'lean --version':"
  printf '%s\n' "$ACTUAL"
  exit 1
fi

if [[ "$ACTUAL_VER" != "$ROOT_VER" ]]; then
  echo "check-toolchain: FAIL — PATH answers lean $ACTUAL_VER; root pin is $ROOT_VER"
  echo "check-toolchain: fix PATH shadowing (remove/rename stale binaries or prefix ~/.elan/bin)."
  exit 1
fi

# Delta registry: <package-rel> <declared-pin> [gate-subtree]. See /TOOLCHAIN.md.
declare -a REG=( \
  "packages/Foundry leanprover/lean4:v4.34.0-rc2 no" \
  "packages/Foundry/packages/LexLean leanprover/lean4:v4.32.1 yes" \
  "packages/Foundry/packages/PrismPM leanprover/lean4:v4.32.1 yes" \
)
fail=0
for entry in "${REG[@]}"; do
  read -r rel declared gate_subtree <<< "$entry"
  p="${ROOT}/${rel}/lean-toolchain"
  if [[ ! -f "$p" ]]; then
    echo "check-toolchain: FAIL — $rel lacks lean-toolchain (declared $declared)"
    fail=1
    continue
  fi
  pin="$(tr -d '[:space:]' < "$p")"
  if [[ "$pin" != "$declared" ]]; then
    echo "check-toolchain: FAIL — $rel declares '$pin'; registered delta is '$declared'"
    fail=1
  fi
  if [[ "$gate_subtree" == "yes" ]]; then
    while IFS= read -r f; do
      pp="$(tr -d '[:space:]' < "$f")"
      if [[ "$pp" != "$declared" ]]; then
        echo "check-toolchain: FAIL — undeclared pin '$pp' in $f (plane $declared)"
        fail=1
      fi
    done < <(find "$ROOT/$rel" -name lean-toolchain \
        -not -path '*/.lake/*' -not -path '*/node_modules/*' -not -path '*/target/*')
  fi
done

if [[ "$fail" -ne 0 ]]; then
  echo "check-toolchain: FAIL"
  exit 1
fi

echo "check-toolchain: OK — lean $ACTUAL_VER matches root pin $ROOT_PIN; package deltas registered"