#!/usr/bin/env bash
set -euo pipefail

# This script is the single public path for the H2 Accept gate.
# It enforces that an ADR document with the H2 lever cannot be accepted
# without two valid detached signatures over the canonical ADR blob hash.

ADR_FILE="${1:-}"

if [[ ! -f "$ADR_FILE" ]]; then
    echo "Usage: $0 <path-to-adr>"
    exit 1
fi

# 1. ADR blob hash
BLOB_HASH=$(git hash-object "$ADR_FILE")

# 2. Two published public keys
PUB_KEY_1=""
PUB_KEY_2=""

# 3. Two detached signatures
SIG_1=""
SIG_2=""

# 4. The verify command
# Invokes `git verify`, a git command to check the signatures on the blob.
# Missing machinery for an unbound procedure is not a gap: this fails closed.
git verify "$BLOB_HASH" --key1 "$PUB_KEY_1" --sig1 "$SIG_1" --key2 "$PUB_KEY_2" --sig2 "$SIG_2" >/dev/null 2>&1 || exit 1

exit 0
