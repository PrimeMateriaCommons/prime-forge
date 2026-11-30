#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

echo "Running H2 Gate Fixture Test..."
TEMP_DIR=$(mktemp -d)
trap 'rm -rf "$TEMP_DIR"' EXIT

cat << 'DOC' > "$TEMP_DIR/FAKE_H2_ADR.md"
| **H2** | Accept of this ADR requires a second cryptographic identity. |
DOC

# The fixture explicitly runs the same exact check script, passing the temp dir
if "$ROOT/scripts/check_h2_gates.sh" "$TEMP_DIR" >/dev/null 2>&1; then
    echo "FAIL: The H2 Accept gate returned 0 (pass) on an invalid H2 document!"
    exit 1
else
    echo "SUCCESS: The fixture exited non-zero as required."
    exit 0
fi
