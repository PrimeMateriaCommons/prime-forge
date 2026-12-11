#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ADR_DIR="${1:-docs/adr/accepted}"
FINDINGS=0

# Loop expands if files exist
for adr in "$ADR_DIR"/*.md; do
    if [ ! -f "$adr" ]; then continue; fi
    
    if grep -F "| **H2** |" "$adr" >/dev/null; then
        if ! ./scripts/verify_h2.sh "$adr"; then
            echo "ERROR: $adr asserts H2 but failed the H2 Accept signature check."
            FINDINGS=$((FINDINGS + 1))
        fi
    fi
done

if [ "$FINDINGS" -gt 0 ]; then
    echo "H2 Accept Gate: $FINDINGS violation(s) found. Status must remain Proposed until signatures match."
    exit 1
fi

echo "H2 Accept Gate: passed."
exit 0
