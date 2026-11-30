#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TMP="$(mktemp -d /tmp/opencode/prime-doc-drift.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT

python3 "$SCRIPT_DIR/generate-docs.py" --root "$ROOT" --out-dir "$TMP/generated"

if ! diff -ru "$ROOT/docs/generated" "$TMP/generated"; then
  printf 'doc drift: FAILED — generated copies above must be committed inside PRIME\n' >&2
  exit 1
fi

printf 'doc drift: clean\n'
