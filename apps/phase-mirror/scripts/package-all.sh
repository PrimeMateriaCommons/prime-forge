#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "================================================================="
echo "📦 Phase Mirror Distribution Packaging"
echo "================================================================="

DIST_DIR="$ROOT_DIR/dist"
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR/bin" "$DIST_DIR/systemd" "$DIST_DIR/compose" "$DIST_DIR/mcp" "$DIST_DIR/contracts"

echo "[1/4] Staging Core Binaries..."
# Copy workspace release binaries
for bin in phase-mirror-agent phase-mirror-mcp adr-verifier phase-mirror-automation phase-mirror-gpt unified-coder export_schemas; do
    if [ -f "target/release/$bin" ]; then
        cp "target/release/$bin" "$DIST_DIR/bin/"
        chmod +x "$DIST_DIR/bin/$bin"
        echo "✓ Staged target/release/$bin"
    fi
done

echo "[2/4] Staging Systemd and Compose Deployments..."
cp -r deploy/systemd/* "$DIST_DIR/systemd/" 2>/dev/null || true
cp -r deploy/compose/* "$DIST_DIR/compose/" 2>/dev/null || true
cp -r deploy/mcp/* "$DIST_DIR/mcp/" 2>/dev/null || true

echo "[3/4] Staging Canonical Contracts..."
if [ -d "packages/contracts" ]; then
    cp -r packages/contracts/* "$DIST_DIR/contracts/"
fi

echo "[4/4] Creating Standalone Tarball Archive..."
ARCHIVE_NAME="phase-mirror-release-$(uname -s | tr '[:upper:]' '[:lower:]')-$(uname -m).tar.gz"
tar -czf "$DIST_DIR/$ARCHIVE_NAME" -C "$DIST_DIR" bin systemd compose mcp contracts

echo "================================================================="
echo "✨ Distribution package ready: $DIST_DIR/$ARCHIVE_NAME"
echo "================================================================="
