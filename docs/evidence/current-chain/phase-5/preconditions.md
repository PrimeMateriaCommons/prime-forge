# Phase 5 Preconditions: Generator Equivalence & Auditor Independence Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 5 — PMC\|Ξ Generator Equivalence & Attestation
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_5_PRECONDITIONS_EVALUATED
generator_target: PMC|Ξ (PrismPM / PMC v2 synthesis layer)
auditor_capture_risk: AUDITED_AND_MITIGATED (Wrapper outside generated set)
upstream_attestations: Phase 0 Anchor (977e3bfb...), Phase 1 Register, Phase 2 Package, Phase 4 Package
gate_status: PRECONDITIONS_SATISFIED
```

## 1. Structural Preconditions Audit

### Auditor Capture Independence (AC5.7)
- **Check:** The Gate 3 scanner wrapper (`crates/gate-scanner`) is maintained as an external tool **outside** the PMC|Ξ generated set (`wrapper_inside_generated_set = false`).
- **Mitigation:** The generator is not the judge of its own correctness. The judge remains anchored in the Phase 3 frozen wrapper.

### Upstream Provenance Chain
- Phase 0 Anchor: `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`
- Phase 1 Cone Map & Outside-Scope Register: Evaluated clean proof core + non-Lean runtime register.
- Phase 2 PIRTM v2 Preservation Package: Verified cone preservation with §4b classification.
- Phase 4 LexLean v2 Rebuild Package: Declared component matrix under PMC/Ξ-License single inheritance.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :--- | :--- |
| **P5.1 Scope Boundary Declared** | **SATISFIED** | PMC\|Ξ synthesis components, exclusions, and origins mapped. |
| **P5.2 External Auditor Isolation** | **SATISFIED** | Scanner wrapper kept external (`wrapper_inside = false`), preventing circular auditor capture. |
| **P5.3 Generator Negative Controls Defined** | **SATISFIED** | Test suite implemented for 7 generator failure modes (undeclared axioms, over-declarations, malformed syntax, norm violation, boundary norm, cross-pin receipts). |
| **P5.4 Idempotence Framework Ready** | **SATISFIED** | Precheck framework established to detect AST and whitespace compilation drift. |
