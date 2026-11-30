#!/usr/bin/env bash
set -euo pipefail

case "${1:-}" in
  gap-b)
    git checkout -b test/gap-b-redline
    jq '.drill = "gap_b"' governance/claim_table.json > tmp.json && mv tmp.json governance/claim_table.json
    git add governance/claim_table.json
    git commit -m "test(governance): deliberate Gap B breach"
    git push origin test/gap-b-redline
    ;;
  gap-c)
    git checkout -b test/gap-c-redline
    jq '.drill = "gap_c"' governance/claim_table.json > tmp.json && mv tmp.json governance/claim_table.json
    NEW_HASH=$(jq -j -S -c . governance/claim_table.json | sha256sum | awk '{print $1}')
    jq --arg h "$NEW_HASH" '.claim_table_hash = $h' governance/governance_receipt.json > tmp.json && mv tmp.json governance/governance_receipt.json
    jq --arg h "$NEW_HASH" '.claim_table_hash = $h' governance/master_certificate.json > tmp.json && mv tmp.json governance/master_certificate.json
    git add governance/
    git commit -m "test(governance): deliberate Gap C breach (matching hashes, unbumped revision)"
    git push origin test/gap-c-redline
    ;;
  cleanup)
    git push origin --delete test/gap-b-redline test/gap-c-redline 2>/dev/null || true
    git checkout main
    git branch -D test/gap-b-redline test/gap-c-redline 2>/dev/null || true
    ;;
  *)
    echo "Usage: $0 {gap-b|gap-c|cleanup}" >&2
    exit 1
    ;;
esac
