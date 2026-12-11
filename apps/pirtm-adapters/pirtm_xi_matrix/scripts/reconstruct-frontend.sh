#!/usr/bin/env bash
set -euo pipefail

echo "=== RECONSTRUCTING MULTIPLICITY FRONTEND (ADR-0194) ==="

TARGET_DIR="${1:-./frontend}"
mkdir -p "$TARGET_DIR"

if [ -f "artifacts/multiplicity-frontend-adr0194.tar.gz" ]; then
  tar -xzvf "artifacts/multiplicity-frontend-adr0194.tar.gz"
elif [ -f "artifacts/frontend-source.tar.gz" ]; then
  tar -xzvf "artifacts/frontend-source.tar.gz"
else
  echo "Error: No frontend tarball found in artifacts/"
  exit 1
fi

cd "$TARGET_DIR"
npm run build:client
npm test
npm run server
