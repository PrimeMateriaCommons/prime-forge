# Comprehensive Architecture & Wiring Plan: Integrating `PRIME/compliance` into the PRIME Root Automated Reporting System

**Date:** 2026-11-28  
**Scope:** Integration and synchronization of `/run/media/multiplic/AGI/prismagi/mount/PRIME/compliance` with the root test harness and automated reporting pipeline (`PRIME/run_tests.py`, `PRIME/reports/`, `PRIME/Justfile`, `.githooks/pre-commit`).  
**Governing ADRs:** ADR-0020 (Monorepo Consolidation), ADR-0039 (Compliance Verification Production Test Harness), ADR-0010 (Template Minimal Activation), and ADR-0011 (Hermetic Packaging).

---

## 1. Context & Architectural Analysis

### 1.1 What `PRIME/compliance` Represents
`PRIME/compliance` is a verified UOR template instance (**PRIMAL / Compliance Verification**) containing:
- **Rust Crates Workspace:** `cargo-oscal`, `oscal-types`, `oscal-engine`, `oscal-diagnostics`, `oscal-macros`, `conformance`, and `model`. Note that the core OSCAL crates in `compliance/crates/` (`cargo-oscal`, `oscal-engine`, etc.) overlap with `PRIME/crates/`.
- **LexLean / Lean 4 Formal App:** In `compliance/app/`, specifying and kernel-verifying Peano arithmetic, CRMF invariants, and OSCAL traceability with zero classical axioms (`propext`, `Quot.sound`, `Classical.choice`).
- **Autonomous Test Runner & Report Generator:** `compliance/run_tests.py`, which executes 9 formal verification suites (`TS-01` through `TS-09`) and emits timestamped JSON/Markdown reports under `compliance/reports/`.
- **Repository Gates & Factory (`xtask`):** `compliance/xtask/`, implementing R1–R6 rules, model checks, limits audits, and our newly implemented App Factory (`new-app`, `sync-apps`, `audit-apps`, `build-app`, `release-apps`).

### 1.2 The Root Automated Reporting System
`PRIME/run_tests.py` orchestrates the local local harness pipeline across profiles (`fast`, `full`, `ci`, `report-only`):
- Currently runs gates `[HG-01]` through `[HG-09]`.
- Emits evidence to `PRIME/reports/evidence/<timestamp>/` and `PRIME/reports/evidence/latest/`.
- Compiles the root Markdown and JSON reports:
  - `PRIME/reports/TEST_REPORT_<timestamp>.md` & `.json`
  - `PRIME/reports/TEST_REPORT_LATEST.md` & `test_report_latest.json`
  - `PRIME/reports/PRIME_HARNESS_REPORT_LATEST.md`

### 1.3 Key Architectural Considerations
1. **Redundancy with `crates/` vs Unique Formal Proofs:**
   The root already checks `PRIME/crates` in `[HG-01]` and `[HG-02]`. However, `compliance/app/` (LexLean Lean 4 kernel verification, `TS-04`), `compliance/xtask/` validation, and OSCAL active mutant falsification (`TS-09`) are distinct capabilities of the compliance subsystem.
2. **Profile Separation (`fast` vs `full`):**
   Full LexLean formal kernel proofs (`lexlean verify`, `prismpm build`) take ~2 minutes. They belong in the `full` and `ci` profiles, while quick checks (`lexlean lock --check`, `lexlean check`, `xtask validate`, `cargo-oscal` active mutant test) can run in the `fast` profile without slowing developer commit cycles.

---

## 2. Target Wiring Architecture

```mermaid
flowchart TD
    subgraph Root["PRIME Monorepo Root"]
        RH["run_tests.py (Harness Runner)"]
        JF["Justfile (test-fast / test-full)"]
        GH[".githooks/pre-commit"]
        REP["reports/ (TEST_REPORT_LATEST.md & json)"]
        EVI["reports/evidence/<timestamp>/"]
    end

    subgraph ComplianceSubsystem["PRIME/compliance Subsystem"]
        CRun["compliance/run_tests.py (TS-01..TS-09)"]
        CApp["compliance/app/ (Lean 4 Kernel & LexLean)"]
        CXtask["compliance/xtask/ (Repository gates & App Factory)"]
        CRep["compliance/reports/ (TEST_REPORT_LATEST.md & json)"]
    end

    JF -->|invokes| RH
    GH -->|enforces fast profile| RH
    RH -->|Gate HG-10: Compliance Verification| CRun
    CRun -->|executes TS-01..TS-09| CApp
    CRun -->|emits| CRep
    CRep -->|ingested by| RH
    RH -->|copies logs & evidence to| EVI
    RH -->|aggregates verdict & summaries into| REP
```

---

## 3. Phased Integration Plan

### Phase 1: Bridge Configuration & Path Normalization
- **1.1 `.cargo/config.toml` Alias Alignment:**
  Ensure root `.cargo/config.toml` explicitly points to `compliance/Cargo.toml` for `xtask` (or maintains symlink parity if `template/compliance-verification` was moved).
- **1.2 Environment Invariant Binding:**
  Set `COMPLIANCE_DIR = ROOT / "compliance"` in `run_tests.py` and bind `PRIME_ROOT` so nested executions resolve paths consistently without assumptions about relative parent traversal.

### Phase 2: Implementation of Harness Gate `[HG-10]` in Root `run_tests.py`
Add gate `[HG-10] Continuous compliance verification & formal Lean kernel attestation`:
- **Execution:**
  - In `full` / `ci` profiles: Run `python3 compliance/run_tests.py` across all 9 suites (`TS-01` through `TS-09`).
  - In `fast` profile: Run `compliance/run_tests.py --profile fast` (or run fast gate subset: `TS-01` toolchain, `TS-02` lock parity, `TS-03` IR check, `TS-06` model audit, `TS-07` zero deferrals, and `TS-09` active mutant falsification; skipping `TS-04` and `TS-05` as NOISE).
- **Evidence Ingestion:**
  - Copy `compliance/reports/logs/*` into `reports/evidence/<timestamp>/compliance/`.
  - Ingest `compliance/reports/test_report_latest.json` directly into root `suites` report.
- **Reporting Invariant:**
  - Aggregate status into `reports/test_report_latest.json` and `reports/TEST_REPORT_LATEST.md`.
  - Expose summary metrics: Formal modules verified (3/3), Lean kernel attestation hash, and active mutant status in `PRIME_HARNESS_REPORT_LATEST.md`.

### Phase 3: Root Developer Ergonomics & Script Integration
- **3.1 `Justfile` Integration:**
  Add entrypoints:
  ```just
  # Run compliance verification subsystem test runner
  test-compliance:
      cd compliance && python3 run_tests.py

  # Quick check compliance model, locks, and zero-deferrals
  check-compliance:
      cargo run --manifest-path compliance/Cargo.toml --package xtask -- validate
  ```
- **3.2 CI Workflow Wiring:**
  Ensure `.github/workflows/prime-harness.yml` runs `HG-10` and archives `compliance/reports/` along with the root evidence tarball.

### Phase 4: Self-Test & Mutual Verification
- **4.1 Self-Test Script:**
  Add `scripts/test-compliance-gate.py` to `SELF_TESTS` in `run_tests.py` (checked by `HG-07`) to test:
  1. Successful report ingestion when `compliance/reports/test_report_latest.json` is clean.
  2. Fail-closed rejection when compliance reports indicate a failed suite (`TS-09` mutant bypass, unverified Lean theorem, or drifted lock).
- **4.2 End-to-End Witness Run:**
  Run `python3 run_tests.py --profile fast` and `.githooks/pre-commit` to verify full 10-gate passing state (`HG-01` through `HG-10`).
- **4.3 Formal Audit Log Update:**
  Record gate `HG-10` integration in `template/reports/MACHINE-GENERATED-TEMPLATE-AUDIT-LOG.md`.

---

## 4. Verification & Acceptance Criteria

| Check | Requirement | Verification Method |
|---|---|---|
| **AC-1** | `compliance/run_tests.py` is invoked by root runner | `python3 run_tests.py` executes HG-10 |
| **AC-2** | Evidence & logs are archived in root `reports/evidence/` | Check `reports/evidence/<timestamp>/compliance/` |
| **AC-3** | Reports declare compliance status & attestation digest | Inspect `TEST_REPORT_LATEST.md` for TS-01..TS-09 summary |
| **AC-4** | Zero-deferral and fail-closed mutant gate preserved | `TS-07` and `TS-09` report PASS in aggregated report |
| **AC-5** | Git pre-commit hook runs smoothly | `.githooks/pre-commit` exits 0 with HG-01..HG-10 passing |
