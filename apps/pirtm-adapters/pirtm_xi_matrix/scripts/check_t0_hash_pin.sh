#!/usr/bin/env bash
# Pre-build hash pin check for ADR-0173 T0 Derivation dependency (ADR-0173 Bifurcated Gate)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

PINNED_OLEAN_HASH="3b103f2603693d6ea1772b1340e38fdacbfa64e403de6d6e161c675c41088e71"
PINNED_ADR_HASH="5fa6a1e6a5e4dab6d866aaa8f68a717a4cf4075d13be3b3f673620d598cd447a"
RECEIPT_FILE="$WORKSPACE_ROOT/artifacts/receipts/ADR-0173-T0-derivation-receipt.json"
OLEAN_FILE="$WORKSPACE_ROOT/lean/.lake/build/lib/lean/Multiplicity/Derivation.olean"
ADR_FILE="$WORKSPACE_ROOT/docs/adr/accepted/ADR-0173-Transposing-Core-Into-LexLean.md"

if [ ! -f "$RECEIPT_FILE" ]; then
    echo "ERROR: Sealed T0 receipt missing at $RECEIPT_FILE" >&2
    exit 1
fi

if [ ! -f "$OLEAN_FILE" ]; then
    echo "ERROR: Sealed T0 Derivation.olean missing at $OLEAN_FILE" >&2
    exit 1
fi

if [ ! -f "$ADR_FILE" ]; then
    echo "ERROR: ADR-0173 specification missing at $ADR_FILE" >&2
    exit 1
fi

ACTUAL_OLEAN_HASH=$(sha256sum "$OLEAN_FILE" | awk '{print $1}')
if [ "$ACTUAL_OLEAN_HASH" != "$PINNED_OLEAN_HASH" ]; then
    echo "FAIL: T0 Derivation.olean hash divergence detected!" >&2
    echo "  Expected: $PINNED_OLEAN_HASH" >&2
    echo "  Actual:   $ACTUAL_OLEAN_HASH" >&2
    exit 1
fi

ACTUAL_ADR_HASH=$(sha256sum "$ADR_FILE" | awk '{print $1}')
if [ "$ACTUAL_ADR_HASH" != "$PINNED_ADR_HASH" ]; then
    echo "FAIL: ADR-0173 specification hash divergence detected!" >&2
    echo "  Expected: $PINNED_ADR_HASH" >&2
    echo "  Actual:   $ACTUAL_ADR_HASH" >&2
    exit 1
fi

echo "PASS: Pre-build T0 hash pin verified ($ACTUAL_OLEAN_HASH)"
exit 0
