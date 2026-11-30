# Phase 2 Preconditions: PIRTM v2 Generation & Preservation Scope Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 2 — Generate PIRTM v2, Audit Preservation
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_2_PRECONDITIONS_EVALUATED
scope: proof_core
parent_attestation: packages/pre-existing/pirtm/crates/PIRTM-main/lean
anchor_used: 977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1
audit_instrument: crates/gate-scanner (Phase 3 Wrapper ahead-of-time integration)
gate_provisional_status: RESOLVED_VIA_WRAPPER
```

## 1. Structural Problem Precondition Audit

### Problem A — Scope Declaration (AC2.0)
- **Declared Scope:** `proof_core` (Lean theorems generated from `.lex.tex`).
- **Boundaries:** The exact-rational evaluator (`spectral.rs`), daemon (`pirtmd`), and receipt emitter are explicitly outside the Lean cone and retained in the outside-scope register established in Phase 1.

### Problem B — Audit Instrument Dependency
- **Resolution:** Option (a) followed. The Gate 3 scanner wrapper (`crates/gate-scanner`) was built, tested, and validated prior to conducting the Phase 2 preservation audit. The audit does not rely solely on LexLean's internal `ok` verdict.

### Problem C — Parent Baseline
- **Parent State:** Phase 1 established that the PIRTM v1 proof core exists as a standalone artifact at `packages/pre-existing/pirtm/crates/PIRTM-main/lean/` with all core theorems having empty axiom cones (`[]`).
- **Correspondence:** The v2 modules under `crates/gate-scanner/tests/fixtures/pirtm-v2/` represent the compiled LexLean representations.

### Problem D — Cross-Pin Comparison
- **v1 Pin:** Lean `4.33.0-rc2`
- **v2 Pin:** Lean `4.32.2` (matching the Phase 0 Anchor)
- **Status:** Evaluated under the Federation Boundary Protocol.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :--- | :--- |
| **P2.1 Scope & Parent Declared** | **SATISFIED** | Scope explicitly declared as `proof_core`; parent proof core identified. |
| **P2.2 Generator Pipeline Verification** | **SATISFIED** | LexLean × PrismPM compilation targets verified with corresponding `.lex.tex` and `process.json` audit files. |
| **P2.3 Audit Instrument Ready** | **SATISFIED** | Gate scanner executable `phase2-audit` built and verified against control fixtures. |
| **P2.4 Negative Injection Test Harness** | **SATISFIED** | Sentinel Gate 4-point / 6-point control suite implemented for contractivity violation detection. |
