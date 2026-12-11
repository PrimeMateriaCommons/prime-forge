# Plan: docker.av / docker.holo Toolchain Envelope Assembly

**Status:** Proposed — entry gate for ADR-0055
**Date:** 2026-12-11
**Governing spec:** ADR-0159 (ΛV Production Deployment Package Assembly)
**Target:** `artifacts.av/toolchain/docker.av` + `artifacts.av/toolchain/docker.holo`

## 1. Objective

Build the OCI toolchain envelope (`docker.av`) and its SLSA/cone proof (`docker.holo`) so the `artifacts.av/` deployment package is complete and air-gap-capable per ADR-0159.

## 2. What docker.av Must Contain

A `.av` manifest that pins the entire prime-forge toolchain as a single OCI artifact:

- `av: PIRTM-AV 1 <content_hash> <holo_hash> <source_hash>` header
- `license: "Ξ-License v1.0"`
- `operator: "xi_cursor_standard_v1"`
- `entropy_budget: 0.1`
- `tensors:` block containing the binary payloads of:
  - `av-cli` (the `av` binary)
  - `av-schema-validate` (the validator binary)
  - `gate-decide` (the gate binary)
  - `sqd` (the verified Rust crate, source + compiled)
- `q_sqd:` block (empty unstable array, mock TPM quote for now)
- `meta:` block with package name, version, timestamp
- `end:`

## 3. What docker.holo Must Contain

A `.holo` proof artifact that attests:
- The cone proof (`Quot.sound`, `propext`) over the toolchain source
- SLSA provenance (build digest, builder identity)
- The `.av` content hash matches the compiled binary digest
- The SQD boundary predicate (fixed-point, 1M fuzz) is embedded as a proof obligation

## 4. Phase Breakdown

### Phase 0 — Toolchain Binary Compilation
- Build all Rust crates in release mode:
  - `cargo build --release -p av-cli`
  - `cargo build --release -p prime-av-parser` (for av-schema-validate)
  - `cargo build --release -p gate-decide`
  - `cargo build --release -p sqd`
- Collect binaries into a staging directory.
- Compute SHA-256 of each binary for the `.av` content hash.

### Phase 1 — docker.av Assembly
- Base64-encode each binary into the `tensors:` block.
- Generate the `.av` manifest with correct κ-labels.
- Run `av check --quantum` on the assembled file.
- Fail closed if the gate rejects.

### Phase 2 — docker.holo Generation
- Invoke `uorust-cone-bridge::build_report` (in-process, with panic/timeout guard) to generate the cone proof.
- Embed the SQD differential fuzz result as a proof obligation.
- Sign the `.holo` with the governance key (ML-DSA-87).
- Verify with `verify_holo_proof`.

### Phase 3 — OCI Packaging
- Wrap `docker.av` + `docker.holo` into an OCI image layer.
- Pin with `@sha256:<64hex>` digest (no mutable tags).
- Push to local registry or save as tarball.

### Phase 4 — Catalog Update
- Add `docker.av` and `docker.holo` entries to `catalog.av`.
- Regenerate `manifest.lock.json`.
- Run `gate-decide` on the full assembled package.

## 5. Entry / Exit Criteria

- **Entry:** All crates build in release mode; `av check --quantum` passes on a test `.av`.
- **Exit:** `docker.av` + `docker.holo` exist in `artifacts.av/toolchain/`; `gate-decide` returns ACCEPT on the full package; `manifest.lock.json` updated.

## 6. Risks

- `uorust-cone-bridge` may require nightly toolchain (excluded from workspace).
- Binary sizes may exceed `.av` tensor block limits (base64 inflation).
- SLSA provenance requires a reproducible build environment.

## 7. Deliverables

- `artifacts.av/toolchain/docker.av`
- `artifacts.av/toolchain/docker.holo`
- Updated `catalog.av` with toolchain entries
- Updated `manifest.lock.json`
- `docs/adr/adapters/ADR-0055-docker-av-toolchain-envelope.md`
