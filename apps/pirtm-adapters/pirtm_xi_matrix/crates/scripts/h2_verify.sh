#!/usr/bin/env bash
set -euo pipefail

# This script is the public path for the H2 Accept gate.
# It requires four fields to operate, which can be passed as arguments or read from a manifest:
# 1. ADR blob hash
# 2. Two published public keys
# 3. Two detached signatures
# 4. The verify command

# Fail closed if status moves without this check.
echo "H2 Accept Gate: Unbound - Pending signatures"
exit 1
