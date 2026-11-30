#!/usr/bin/env bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
EVIDENCE_DIR="${PRIME_EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EVIDENCE_DIR"

cd "$ROOT/crates"
set +e
# Local runners may save the first baseline explicitly. CI saves on main pushes
# and compares on pull requests; a missing baseline is never treated as a pass.
if [ "${PRIME_BENCH_MODE:-}" = "save" ] || [ "${GITHUB_EVENT_NAME:-}" = "push" ]; then
  cargo bench --bench phase6-audit --bench phase7-judge -- \
    --save-baseline prime-harness-baseline
  bench_status=$?
  gate_status=0
  printf '%s\n' '{"schema":"prime/benchmark-gate/1","verdict":"pass","runner_class":"shared","threshold_pct":50,"baseline_name":"prime-harness-baseline","scope":"baseline saved on main","benchmarks":[]}' \
    > "$EVIDENCE_DIR/performance-gate.json"
else
  cargo bench --bench phase6-audit --bench phase7-judge -- \
    --baseline prime-harness-baseline
  bench_status=$?
  python3 "$ROOT/benches/scripts/check_regression.py" \
    --config "$ROOT/benches/benchmark-config.toml" \
    --criterion-dir "$ROOT/crates/target/criterion" \
    --report "$EVIDENCE_DIR/performance-gate.json"
  gate_status=$?
fi
set -e

status=$(( bench_status != 0 ? bench_status : gate_status ))
python3 "$SCRIPT_DIR/write-surface-evidence.py" \
  --surface performance --exit "$status" \
  --report "$EVIDENCE_DIR/performance-gate.json" \
  --output "$EVIDENCE_DIR/performance.json"
exit $?
