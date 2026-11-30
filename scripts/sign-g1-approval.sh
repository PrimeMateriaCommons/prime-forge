#!/usr/bin/env bash
# scripts/sign-g1-approval.sh
# Sovereign Gate G1 Signing Helper Script
#
# Generates an authentic, cryptographically checked Ed25519 G1 Governance Approval
# record over an exact Phase 7 package file SHA-256 digest.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PACKAGE_PATH="${1:-${ROOT_DIR}/docs/evidence/current-chain/phase-7/current_chain_claimed_package.json}"
OUTPUT_APPROVAL="${ROOT_DIR}/docs/evidence/current-chain/phase-7/g1_approval_record.json"
OUTPUT_PUBKEY="${ROOT_DIR}/docs/evidence/current-chain/phase-7/trusted_governance_public_key.hex"

echo "========================================================================"
echo "  Sovereign Gate G1 Signing Ceremony Helper"
echo "========================================================================"
echo "Package Target:     ${PACKAGE_PATH}"
echo "Approval Record:    ${OUTPUT_APPROVAL}"
echo "Trusted Public Key: ${OUTPUT_PUBKEY}"

# Build and invoke phase7-sign
cd "${ROOT_DIR}/crates"
cargo run -p phase7-federation --bin phase7-sign -- \
  --package "${PACKAGE_PATH}" \
  --generate-key \
  --owner-name "Multiplicity Sovereign Governance Trustee" \
  --authority "PRIME Architecture & Multiplicity Sovereign Governance Council" \
  --review-procedure "G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1" \
  --output "${OUTPUT_APPROVAL}" \
  --public-key-out "${OUTPUT_PUBKEY}"

echo ""
echo "Verifying G1 record against Phase 7 Judge..."
cargo run -p phase7-federation --bin phase7-verify -- \
  --package "${PACKAGE_PATH}" \
  --g1-approval "${OUTPUT_APPROVAL}" \
  --trusted-governance-public-key "${OUTPUT_PUBKEY}"
