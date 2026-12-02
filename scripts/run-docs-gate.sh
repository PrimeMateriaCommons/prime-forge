#!/usr/bin/env bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
EVIDENCE_DIR="${PRIME_EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EVIDENCE_DIR"
mkdir -p /tmp/opencode

cd "$ROOT"
set +e
bash "$SCRIPT_DIR/check-docs.sh" 2>&1 | tee "$EVIDENCE_DIR/docs.log"
status=${PIPESTATUS[0]}
set -e

python3 "$SCRIPT_DIR/write-surface-evidence.py" \
  --surface docs --exit "$status" --log "$EVIDENCE_DIR/docs.log" \
  --output "$EVIDENCE_DIR/docs.json"
exit $?
