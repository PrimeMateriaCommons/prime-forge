# ADR-0010: Stage 3 — `cargo xtask` Template Generation and Verification Pipeline

- **Status**: Proposed
- **Date**: 2026-11-28
- **Milestone**: M8-Stage3 (Version 0.8.3-s3)
- **Scope**: `compliance-verification/xtask`, `repo-model`, `Justfile`
- **Deciders**: Systems Architect, Tooling Steward, Crate Maintainers

## Context
The repository relies on `cargo xtask` within `compliance-verification/xtask` to enforce repository invariants (`check-model`, `audit-limits`, `audit-deferral`, `audit-bootstrap`, `validate`). However, there is currently no unified command to compile, render, or verify the production template distribution. 

Without compiler tooling, developers and CI workflows risk inconsistent manual file copying, stale manifests, and unverified template state.

## Decision
Extend `compliance-verification/xtask` with first-class subcommands for template synthesis and verification:
1. **`cargo xtask generate-template [--out <dir>]`**:
   - Reads declarative models (`model/ids.toml`, `model/authorities.toml`, `template-contract.json`).
   - Renders `CONFORMANCE.md` from the single-source model.
   - Emits canonical consumer `README.md` containing the minimal activation cone configuration (`uor/template-cone/v1`).
   - Copies runtime engines (`core/cone_carrier.py`, `core/gate3_checker.py`, `prime-kernel` client bindings).
   - Computes BLAKE3 cryptographic digests for all universal policy files and writes `template.lock`.
   - Generates the pinned toolchain and library manifest (`stdlib-manifest.json`).
2. **`cargo xtask verify-template [--strict] [--target <dir>]`**:
   - Validates that the generated output directory matches the single-source specifications.
   - Executes Gate 3 dual-track checks against the generated template.
   - Runs acceptance tests T1 through T7 against the target directory.
   - Verifies zero uncommitted drift (`diff -r`) between generated output and expected state.
3. **`Justfile` Integration**:
   - Expose `just generate-template` and `just verify-template` as standardized ergonomics across developer machines.

## Completion Criteria
- [ ] `cargo xtask generate-template` compiles cleanly and emits complete template to `dist/template`.
- [ ] `template.lock` and `stdlib-manifest.json` are generated with valid cryptographic digests.
- [ ] `cargo xtask verify-template` passes all Gate 3 checks and T1–T7 test suites.
- [ ] Added to `cargo xtask validate` suite.

## Consequences
- **Positive**: Provides a single, deterministic, command-line interface for template synthesis and verification adhering strictly to Rust and monorepo industry standards.
- **Negative / Residual**: Developers must run `cargo xtask generate-template` when updating shared models or policies before testing releases.
