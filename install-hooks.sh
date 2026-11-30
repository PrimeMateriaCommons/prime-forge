#!/usr/bin/env bash
# Install PRIME's local, remote-free git hook that regenerates harness reports.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d ".git" ]; then
    echo "Initializing local git repository on main..."
    git init -b main
else
    echo "Using existing local git repository."
fi

chmod +x .githooks/pre-commit
chmod +x run_tests.py
chmod +x scripts/generate-local-report.py
chmod +x scripts/test-local-report.py
git config core.hooksPath .githooks

mkdir -p .git/hooks
cp .githooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit

echo "PRIME local harness pre-commit hook installed."
echo "core.hooksPath: $(git config --get core.hooksPath)"
echo "Set PRIME_HOOK_PROFILE=full to run Kani and Criterion on every commit."
