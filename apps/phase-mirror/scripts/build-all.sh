#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "================================================================="
echo "🏗️ Phase Mirror Unified Build Pipeline"
echo "================================================================="

echo "[1/2] Building Rust Workspace Packages (release)..."
cargo build --workspace --release

echo "[2/2] Building TypeScript Packages..."
if command -v npm >/dev/null 2>&1; then
    if [ -f "packages/phase-mirror-agent/package.json" ]; then
        echo "Building phase-mirror-agent TS bindings..."
        (cd packages/phase-mirror-agent && npm run build --if-present) || true
    fi
fi

echo "================================================================="
echo "✨ Build Complete!"
echo "================================================================="
