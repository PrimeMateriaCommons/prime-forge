#!/usr/bin/env bash
# scripts/run-ddc-witness.sh
# Diverse Double-Compilation (DDC) Witness Runner for Gate G2
#
# Connects:
#   Primary Pipeline (Alpha): /run/media/multiplic/AGI/prismagi/mount/PRIME
#   Candidate Second Toolchain (Beta): /run/media/multiplic/AGI/prismagi/mount/PHASE MIRROR
#
# Invariant:
#   Running this script does not alter the current-chain verdict unless an authentic
#   dual-toolchain execution succeeds and passes the Phase 6 judge under DdcEstablished.
#   Preserved line is required in all emitted output.

set -euo pipefail

# Preserved Line
echo "========================================================================"
echo "Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable."
echo "========================================================================"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ALPHA_DIR="${ROOT_DIR}"
BETA_DIR="/run/media/multiplic/AGI/prismagi/mount/PHASE MIRROR"
EVIDENCE_DIR="${ROOT_DIR}/evidence"
DDC_OUTPUT_DIR="${EVIDENCE_DIR}/ddc"

mkdir -p "${DDC_OUTPUT_DIR}"

echo "[DDC] Primary Pipeline (Alpha): ${ALPHA_DIR}"
echo "[DDC] Candidate Second Pipeline (Beta): ${BETA_DIR}"

# 1. Inspect Pipeline Toolchains
if [ ! -d "${BETA_DIR}" ]; then
  echo "❌ Error: Toolchain Beta directory does not exist: ${BETA_DIR}"
  exit 1
fi

BETA_GIT_SHA="$(git -C "${BETA_DIR}" rev-parse HEAD 2>/dev/null || echo "unversioned")"
ALPHA_GIT_SHA="$(git -C "${ALPHA_DIR}" rev-parse HEAD 2>/dev/null || echo "unversioned")"

echo "[DDC] Alpha Commit: ${ALPHA_GIT_SHA}"
echo "[DDC] Beta Commit:  ${BETA_GIT_SHA}"

# 2. Extract Toolchain Hashes from Beta tools.lock
BETA_LOCK="${BETA_DIR}/phase-mirror-prism/tools.lock"
if [ -f "${BETA_LOCK}" ]; then
  echo "[DDC] Toolchain Beta locked pins detected at ${BETA_LOCK}"
  BETA_LEXLEAN_SHA="$(grep -A 4 '\[tools.lexlean\]' "${BETA_LOCK}" | grep 'sha256' | cut -d '"' -f 2 || echo "unknown")"
  BETA_PRISMPM_SHA="$(grep -A 4 '\[tools.prismpm\]' "${BETA_LOCK}" | grep 'sha256' | cut -d '"' -f 2 || echo "unknown")"
else
  BETA_LEXLEAN_SHA="unpinned"
  BETA_PRISMPM_SHA="unpinned"
fi

# 3. Formulate DDC Profile Manifest
DDC_PROFILE_FILE="${DDC_OUTPUT_DIR}/ddc_toolchain_profile.json"
cat << EOF > "${DDC_PROFILE_FILE}"
{
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "preserved_line": "Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.",
  "pipeline_alpha": {
    "name": "PRIME-InTree",
    "root": "${ALPHA_DIR}",
    "commit": "${ALPHA_GIT_SHA}",
    "rustc": "$(rustc --version 2>/dev/null || echo "none")"
  },
  "pipeline_beta": {
    "name": "PHASE_MIRROR-Subsystem",
    "root": "${BETA_DIR}",
    "commit": "${BETA_GIT_SHA}",
    "lexlean_sha256": "${BETA_LEXLEAN_SHA}",
    "prismpm_sha256": "${BETA_PRISMPM_SHA}"
  },
  "run_state": "DDC_HARNESS_PREPARED_EXECUTION_STAGED",
  "g2_status": "UNMET"
}
EOF

echo "✅ DDC Profile written to ${DDC_PROFILE_FILE}"
echo "[DDC] Harness connecting PRIME and PHASE MIRROR is staged."
echo "[DDC] Note: G2 remains UNMET until full compilation and byte comparison are completed and verified by phase6-verify."
