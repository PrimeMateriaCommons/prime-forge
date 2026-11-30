# Phase 1 Preconditions: PIRTM v1 Proof Core & Measurement Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 1 — Measure PIRTM v1's Cone
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_1_PRECONDITIONS_EVALUATED
parent_artifact: IDENTIFIED
parent_measurability: MEASURABLE_WITH_FINDINGS
anchor_used: 977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1
pin_boundary: 4.32.2 (Anchor) vs 4.33.0-rc2 (PIRTM v1 Proof Core)
```

## 1. Hard Preconditions (Problem A & Problem B Audits)

### Problem A — The Pin Mismatch Boundary
- **Anchor Pin:** Lean `4.32.2` (commit `f3b06c7...`), LexLean `0.4.3`.
- **PIRTM v1 Pin:** Lean `v4.33.0-rc2` (`packages/pre-existing/pirtm/crates/PIRTM-main/lean-toolchain`).
- **Resolution:** Federation Boundary Protocol. Cones are measured per-theorem against the mathlib-free proof core. Unknown constants are screened against §4 policy to ensure no undocumented drift or silent trust escalation occurs.

### Problem B — The Parent Existence Audit
- **Parent Location:** `packages/pre-existing/pirtm/crates/PIRTM-main/lean/`
- **Proof Core Modules:**
  - `PIRTM.lean` (`Multiplicity.PIRTM.k_equals_kappa`)
  - `prime_tensors/Stability.lean` (`spectral_stable_of_length_non_increasing`, `stable_under_composition`)
  - `prime_tensors/Transition.lean` (`idTransition_length_preserving`, `idTransition_prime_respecting`)
  - `prime_tensors/CPIRTM.lean` (`id_contractive`)
  - `prime_tensors/DRMM.lean` (`drmm_preserves_manifold`)
- **Status:** Standalone parent source preserved and independently checkable.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :--- | :--- |
| **P1.1 Parent Existence** | **SATISFIED** | PIRTM v1 proof core exists as a standalone artifact at `packages/pre-existing/pirtm/crates/PIRTM-main/lean/`. |
| **P1.2 Theorem Enumeration** | **SATISFIED** | Core trust theorems (Scaling, Spectral Stability, Transition, Contractivity, DRMM Manifold Preservation) explicitly identified. |
| **P1.3 §4b Policy Definition** | **SATISFIED** | PIRTM-side §4b policy separates necessary vs inherited vs accidental extensions. |
| **P1.4 Outside-Scope Registry** | **SATISFIED** | Daemon (`pirtmd`), WardMonitor tripwire, ZK receipt emitter, and `spectral.rs` evaluator explicitly demarcated with trust assumptions. |
