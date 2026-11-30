#!/usr/bin/env bash
# Convenience wrapper for the ΞNFORCEMENT T1-T3 formal audit harness.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

exec python3 run_audit.py "$@"
