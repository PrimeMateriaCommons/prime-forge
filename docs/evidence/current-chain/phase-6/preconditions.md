# Phase 6 Preconditions: Fixed-Point Convergence & Judge Architecture Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 6 — Audit Verdict & Differential Gate
> **DATE:** 2026-11-29
> **CHAIN ANCHOR:** `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`

```text
Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.
phase6_preconditions_status: PRECONDITIONS_EVALUATED
judge_architecture: ISOLATED_PURE_FUNCTION (verdict = f(package, config))
verdict_constructors: EXHAUSTIVE_SEVEN_VARIANTS (Proven via Kani)
priority_dominance: unreadable > malformed > absent > failed > declared_non_convergence > witnessed > claimed
producer_adapter_separation: STRICT (Producer seals; Judge evaluates)
```

## 1. Structural Preconditions Audit

### Strict Verdict Priority & Exhaustiveness
- Exactly 7 distinct verdict kinds:
  0. `Unreadable` (unsupported format, unrecognized pin)
  1. `Failed` (unclassified differences, undeclared cone expansion, corrupt hash)
  2. `DeclaredNonConvergence` (clean, budget exhausted, divergent termination)
  3. `Claimed` (self-asserted fixed point conforming to manifest)
  4. `Witnessed` (diverse double-compilation witnessed by independent observer with signed attestation)
  5. `Malformed` (corrupt body digest, schema violations)
  6. `Absent` (missing evidence keys or unrecorded claims)
- Formally proved via Kani model-checking harnesses in `proofs.rs`.

### Producer vs Judge Separation
- `producer.rs` seals evidence packages without evaluating verdict logic.
- `verdict.rs` evaluates packages as a pure, deterministic function of `(package, config)`.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :---: | :--- |
| **P6.1 Scope Boundary Declared** | **SATISFIED** | Fixed-point convergence rounds, toolchain pins, and host classes defined. |
| **P6.2 Contiguous Iteration History** | **SATISFIED** | 3 contiguous iteration rounds evaluated without skipping or broken links. |
| **P6.3 Thompson Hack / DDC Audit Model** | **SATISFIED** | Residual declared honestly in `current_chain_phase6_package.json`. |
| **P6.4 Pure Functional Verification** | **SATISFIED** | Judge is stateless and side-effect free; verified via property tests. |
| **P6.5 Host Class Discipline** | **SATISFIED** | Single-host reproducibility boundary enforced under `host-class-test`. |
