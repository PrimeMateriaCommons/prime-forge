#!/usr/bin/env bash
set -euo pipefail

CLAIM_FILE="${CLAIM_FILE:-governance/claim_table.json}"
RECEIPT_FILE="${RECEIPT_FILE:-governance/governance_receipt.json}"
CERT_FILE="${CERT_FILE:-governance/master_certificate.json}"

echo "=== Governance Freeze Contract Check ==="

# 1. Existence Check
if [ ! -f "$CLAIM_FILE" ]; then
  echo "CRITICAL FAILURE: Claim file $CLAIM_FILE does not exist!" >&2
  exit 1
fi

if [ ! -f "$RECEIPT_FILE" ]; then
  echo "CRITICAL FAILURE: Receipt file $RECEIPT_FILE does not exist!" >&2
  exit 1
fi

if [ ! -f "$CERT_FILE" ]; then
  echo "CRITICAL FAILURE: Certificate file $CERT_FILE does not exist!" >&2
  exit 1
fi

# 2. Canonical Hash (RFC 8785 minimal UTF-8 via jq -j -S -c .)
COMPUTED_CLAIM_HASH=$(jq -j -S -c . "$CLAIM_FILE" | sha256sum | awk '{print $1}')

if ! RECEIPT_CLAIM_HASH=$(jq -e -r '.claim_table_hash // empty | select(length > 0)' "$RECEIPT_FILE" 2>/dev/null); then
  echo "CRITICAL FAILURE: Missing, empty, or invalid claim_table_hash in $RECEIPT_FILE!" >&2
  exit 1
fi

if ! CERT_CLAIM_HASH=$(jq -e -r '.claim_table_hash // empty | select(length > 0)' "$CERT_FILE" 2>/dev/null); then
  echo "CRITICAL FAILURE: Missing, empty, or invalid claim_table_hash in $CERT_FILE!" >&2
  exit 1
fi

echo "Computed Canonical Claim Hash: ${COMPUTED_CLAIM_HASH}"
echo "Receipt Claim Hash:            ${RECEIPT_CLAIM_HASH}"
echo "Certificate Claim Hash:        ${CERT_CLAIM_HASH}"

# 3. Hash Equality Checks (Gap B)
if [ "$COMPUTED_CLAIM_HASH" != "$RECEIPT_CLAIM_HASH" ]; then
  echo "CRITICAL FAILURE: Canonical claim table hash does not match governance receipt!" >&2
  exit 1
fi

if [ "$COMPUTED_CLAIM_HASH" != "$CERT_CLAIM_HASH" ]; then
  echo "CRITICAL FAILURE: Canonical claim table hash does not match master certificate!" >&2
  exit 1
fi

# 4. Revision Monotonicity Check against Git History (Gap C)
REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null || echo "")
if [ -n "$REPO_ROOT" ]; then
  REL_CLAIM=$(realpath --relative-to="$REPO_ROOT" "$CLAIM_FILE" 2>/dev/null || echo "")
  REL_RECEIPT=$(realpath --relative-to="$REPO_ROOT" "$RECEIPT_FILE" 2>/dev/null || echo "")

  TARGET_PARENT=""
  if ! git diff --quiet HEAD -- "$CLAIM_FILE" 2>/dev/null; then
    # Working tree has uncommitted changes vs HEAD
    TARGET_PARENT="HEAD"
  elif git rev-parse HEAD~1 >/dev/null 2>&1; then
    # Working tree is clean vs HEAD, compare HEAD against parent HEAD~1
    TARGET_PARENT="HEAD~1"
  fi

  if [ -n "$TARGET_PARENT" ] && [ -n "$REL_CLAIM" ] && [ -n "$REL_RECEIPT" ]; then
    PREV_CLAIM_HASH=$(git -C "$REPO_ROOT" show "${TARGET_PARENT}:${REL_CLAIM}" 2>/dev/null | jq -j -S -c . 2>/dev/null | sha256sum | awk '{print $1}' || echo "NONE")
    PREV_REV=$(git -C "$REPO_ROOT" show "${TARGET_PARENT}:${REL_RECEIPT}" 2>/dev/null | jq -r '.revision // empty | select(length > 0)' 2>/dev/null || echo "NONE")
    CURR_REV=$(jq -e -r '.revision // empty | select(length > 0)' "$RECEIPT_FILE" 2>/dev/null || echo "NONE")

    if [ "$PREV_REV" != "NONE" ] && [ "$PREV_CLAIM_HASH" != "NONE" ] && [ "$CURR_REV" != "NONE" ]; then
      if [ "$COMPUTED_CLAIM_HASH" != "$PREV_CLAIM_HASH" ] && [ "$CURR_REV" == "$PREV_REV" ]; then
        echo "CRITICAL FAILURE: Claim table modified (${PREV_CLAIM_HASH:0:8}... -> ${COMPUTED_CLAIM_HASH:0:8}...) without incrementing governance receipt revision ($CURR_REV)." >&2
        exit 1
      fi
    fi
  fi
fi

echo "SUCCESS: Freeze contract verified. All artifacts synchronized at revision $(jq -r '.revision' "$RECEIPT_FILE")."
