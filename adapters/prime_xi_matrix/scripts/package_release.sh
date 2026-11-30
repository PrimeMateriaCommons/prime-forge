#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="v1.0.0"
ARCH="x86_64-unknown-linux-gnu"
PKG_NAME="pirtm-${VERSION}-${ARCH}"
STAGE_DIR="release/${PKG_NAME}"
BIN_DIR="${STAGE_DIR}/bin"
DOCS_DIR="${STAGE_DIR}/docs"
ARTIFACTS_RELEASE_DIR="artifacts/release"

echo "=== Packaging Release Binaries: ${PKG_NAME} ==="

# Clean prior staging
rm -rf "release/${PKG_NAME}" "release/${PKG_NAME}.tar.gz" "release/${PKG_NAME}.tar.gz.sha256"
mkdir -p "${BIN_DIR}" "${DOCS_DIR}" "${ARTIFACTS_RELEASE_DIR}"

# Binaries to package
PIRTM_BIN_DIR="Phase Mirror/packages/PIRTM/rust/target/release"
LEXLEAN_BIN="LexLean/target/release/lexlean"

BINARIES=(
    "${PIRTM_BIN_DIR}/pirtm"
    "${PIRTM_BIN_DIR}/pirtmd"
    "${PIRTM_BIN_DIR}/pirtm-mcp"
    "${PIRTM_BIN_DIR}/pirtm-monitor"
    "${PIRTM_BIN_DIR}/pirtm-tui"
    "${PIRTM_BIN_DIR}/adr-verifier"
    "${PIRTM_BIN_DIR}/pirtm-tools"
    "${PIRTM_BIN_DIR}/pirtm-web-sdk"
    "${PIRTM_BIN_DIR}/lsp"
    "${LEXLEAN_BIN}"
)

echo "Copying and stripping release binaries..."
for bin_path in "${BINARIES[@]}"; do
    if [ ! -f "$bin_path" ]; then
        echo "Error: Binary not found: $bin_path"
        exit 1
    fi
    bin_name="$(basename "$bin_path")"
    cp "$bin_path" "${BIN_DIR}/${bin_name}"
    strip "${BIN_DIR}/${bin_name}"
    echo "  -> ${bin_name} ($(ls -lh "${BIN_DIR}/${bin_name}" | awk '{print $5}'))"
done

echo "Copying documentation and formal specifications..."
cp LICENSE.txt "${STAGE_DIR}/"
cp README.md "${STAGE_DIR}/"
cp docs/Multiplicity_Formal_Mathematical_Corpus.pdf "${DOCS_DIR}/"
cp docs/Multiplicity_Theory_Technical_Handback_2026-10-21.pdf "${DOCS_DIR}/"

echo "Generating SHA256 checksums..."
(
    cd "${STAGE_DIR}"
    sha256sum bin/* docs/* LICENSE.txt README.md > SHA256SUMS
)

echo "Creating tarball..."
tar -czf "release/${PKG_NAME}.tar.gz" -C release "${PKG_NAME}"
sha256sum "release/${PKG_NAME}.tar.gz" > "release/${PKG_NAME}.tar.gz.sha256"

echo "Syncing distribution bundle to artifacts/release/..."
cp "release/${PKG_NAME}.tar.gz" "${ARTIFACTS_RELEASE_DIR}/"
cp "release/${PKG_NAME}.tar.gz.sha256" "${ARTIFACTS_RELEASE_DIR}/"
cp "${STAGE_DIR}/SHA256SUMS" "${ARTIFACTS_RELEASE_DIR}/SHA256SUMS"

echo "=== Release packaging complete: release/${PKG_NAME}.tar.gz ==="
sha256sum "release/${PKG_NAME}.tar.gz"
