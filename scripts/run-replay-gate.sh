#!/usr/bin/env bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
EVIDENCE_DIR="${PRIME_EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EVIDENCE_DIR"

cd "$ROOT/crates"
set +e
cargo run -q -p phase7-federation --bin phase7-differential -- --json \
  > "$EVIDENCE_DIR/cases.jsonl" 2> "$EVIDENCE_DIR/replay-generator.log"
generate_status=$?
python3 "$ROOT/benches/scripts/check_replay_identity.py" \
  --cases "$EVIDENCE_DIR/cases.jsonl" \
  --report "$EVIDENCE_DIR/replay-gate.json"
gate_status=$?
set -e

status=$(( generate_status != 0 ? generate_status : gate_status ))
python3 "$SCRIPT_DIR/write-surface-evidence.py" \
  --surface replay --exit "$status" \
  --report "$EVIDENCE_DIR/replay-gate.json" \
  --output "$EVIDENCE_DIR/replay.json"
exit $?
