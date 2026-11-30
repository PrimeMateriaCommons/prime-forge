#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "================================================================="
echo "🧪 Phase Mirror Unified Test Suite"
echo "================================================================="

echo "[1/2] Running Rust Workspace Tests..."
cargo test --workspace

echo "[2/2] Running TypeScript Vitest Tests..."
if command -v npm >/dev/null 2>&1 && [ -f "packages/phase-mirror-agent/package.json" ]; then
    npm test --prefix packages/phase-mirror-agent
fi

echo "================================================================="
echo "✨ All Tests Passed!"
echo "================================================================="
