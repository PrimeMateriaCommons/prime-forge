# ADR-0011: Stage 4 — Hermetic Production Packaging, Audit Harness Integration, and Zero-Diff Release Gate

- **Status**: Proposed
- **Date**: 2026-11-28
- **Milestone**: M8-Stage4 (Version 1.0.0-rc2)
- **Scope**: `run_audit.py`, `.github/workflows/`, Packaging (`.holo`, `npm`)
- **Deciders**: Release Manager, Governance Steward, Formal Methods Auditor

## Context
A production release must be verifiable end-to-end without manual intervention or human trust assumptions. Currently, `run_audit.py` assesses development directories and reports `NOT_EVALUATED` against manual preconditions. 

To achieve production qualification under ADR-NNNN Rev 2 and `RELEASE.md`, the audit harness, packaging pipelines, and continuous integration workflows must test the exact machine-generated distribution payload and package it into immutable, content-addressed release formats.

## Decision
Implement hermetic packaging, audit integration, and automated release qualification gates:
1. **Audit Harness Integration (`run_audit.py`)**:
   - Embed an upfront compilation step in `run_audit.py`:
     ```python
     # Hermetic compilation pass prior to suite execution
     run_cmd("cargo xtask generate-template --out dist/template")
     TEMPLATE_DIR = BASE_DIR / "dist" / "template"
     ```
   - All audit suites (`AUD-T1-01` through `AUD-T7-01`) evaluate the compiled output in `dist/template/` rather than development source code.
2. **`cargo xtask pack-template`**:
   - Compresses and packages `dist/template/` into:
     - An immutable `.holo` application archive checked by `prism-code verify`.
     - An npm-compatible tarball payload consumed by `npx prism-code init`.
   - Records the content-addressed BLAKE3 and SHA-256 digests in `reports/PRODUCTION-RELEASE-PACKAGE.json`.
3. **Zero-Diff Release Gate in CI (`check.yml` & `t1-t3-audit.yml`)**:
   - CI executes:
     1. `cargo xtask generate-template --out dist/template`
     2. `cargo xtask verify-template --strict`
     3. `python3 run_audit.py --strict`
   - Any discrepancy between declared model and generated template causes immediate non-zero exit.
4. **Transition from `NOT_EVALUATED` to Release Qualification**:
   - Upon successful execution of all four stages and external governance ratification (Gates G1–G3), `RELEASE.md` advances from `NOT_EVALUATED` to `ACCEPTED_PRODUCTION`.

## Completion Criteria
- [ ] `run_audit.py` audits `dist/template/` freshly generated via `cargo xtask`.
- [ ] `cargo xtask pack-template` successfully produces `.holo` and npm release artifacts.
- [ ] CI pipeline reproduces release package bit-for-bit from source.
- [ ] Preconditions P1–P11 in `RELEASE.md` verified and resolved.

## Consequences
- **Positive**: Total release reproducibility and hermetic verification from mathematical theorem to published npm/holo artifact.
- **Negative / Residual**: Releases are strictly blocked if any model, lockfile, or proof fails zero-diff compilation.
