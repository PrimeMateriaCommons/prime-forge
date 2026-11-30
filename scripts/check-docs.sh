#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

"$SCRIPT_DIR/check-doc-drift.sh"
python3 "$SCRIPT_DIR/check-doc-samples.py" --root "$ROOT"
python3 "$SCRIPT_DIR/check-doc-links.py" --root "$ROOT"
