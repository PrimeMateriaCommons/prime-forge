#!/usr/bin/env bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
EVIDENCE_DIR="${PRIME_EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EVIDENCE_DIR"

cd "$ROOT/crates"
set +e
cargo kani --workspace 2>&1 | tee "$EVIDENCE_DIR/kani.log"
status=${PIPESTATUS[0]}
set -e

python3 "$SCRIPT_DIR/write-surface-evidence.py" \
  --surface kani --exit "$status" --log "$EVIDENCE_DIR/kani.log" \
  --output "$EVIDENCE_DIR/kani.json"
exit $?
