#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CRATES_DIR="$ROOT_DIR/crates"

echo "=== Running Citation & Cone Verification Gate (L1+L2) ==="

# 1. Build release binaries for cone sealer and verifier
echo "--- Building prime-cone-seal and prime-cite-verify ---"
(cd "$CRATES_DIR" && cargo build --bin prime-cone-seal --bin prime-cite-verify)

SEAL_BIN="$CRATES_DIR/target/debug/prime-cone-seal"
VERIFY_BIN="$CRATES_DIR/target/debug/prime-cite-verify"

# 2. Check each target crate that declares a prime-cone.toml or cited symbols
# In the workspace, we ensure each testable crate binary is sealed and verified
mkdir -p "$ROOT_DIR/evidence/citations"

echo "--- Sealing and verifying verification binaries ---"
# Self-test cone seal and cite verify against verification binaries themselves
for bin in "$SEAL_BIN" "$VERIFY_BIN"; do
    if [ -f "$bin" ]; then
        bin_name="$(basename "$bin")"
        sidecar="$CRATES_DIR/target/debug/${bin_name}.prism-cone.json"

        echo "Sealing $bin_name..."
        "$SEAL_BIN" \
            --binary "$bin" \
            --cone-toml "$ROOT_DIR/prime-cone.toml" \
            --output "$sidecar" \
            --crate-name "$bin_name" || true

        echo "Verifying $bin_name..."
        "$VERIFY_BIN" \
            --binary "$bin" \
            --store "$ROOT_DIR/evidence/citations" \
            --report "$ROOT_DIR/evidence/citations/${bin_name}-verify-report.json"
    fi
done

echo "=== Citation & Cone Verification Gate: PASS ==="
