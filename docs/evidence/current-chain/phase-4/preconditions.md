# Phase 4 Preconditions: LexLean v2 Rebuild & Licensing Inheritance Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 4 — Rebuild LexLean & PrismPM via PIRTM v2
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_4_PRECONDITIONS_EVALUATED
licensing_premise: SINGLE_LICENSE_INHERITANCE (PMC/Ξ-License v1.0)
self_hosting_fraction: PARTIALLY_SELF_HOSTING (Component matrix declared)
provenance_topology: BRANCHING (PIRTM v2 generates LexLean v2 and PrismPM v2)
gate_provisional_status: PROVISIONAL (Single-provenance, DDC not performed)
```

## 1. Structural Preconditions Audit

### Corrected Licensing Premise
- **Status:** Single-license inheritance under the Prime Materia Commons License and Lawful Recursion License (Ξ-License v1.0), governed by Citizen Gardens UNA / The Prime Materia Commons.
- **Classification:** Relicensed and hybrid inheritance boundary clearly declared; no cross-license incompatibility obstacle exists.

### Component Matrix (Problem A Resolution)
- LexLean v2 self-hosting status is evaluated via an explicit 7-component matrix:
  1. Parser: `Copied` / `Partial`
  2. Lexicon Resolver: `Copied` / `Partial`
  3. IR Generator: `Copied` / `Partial`
  4. Lean Emitter: `Generated` (Regenerated via PIRTM v2)
  5. LaTeX Emitter: `Copied`
  6. Audit Probe: `Copied`
  7. CLI: `Copied`
- **Result:** Explicit fraction map prevents over-claiming that the entire compiler binary is self-generated.

### Trusting-Trust Problem & Diverse Double-Compilation (Problem C Resolution)
- **Status:** Diverse double-compilation (DDC) is declared as `not_performed` in Phase 4.
- **Classification:** Phase 4 is marked **`Provisional` / `Closed, Witnessed but Unrooted`**, with the trusting-trust residual explicitly disclosed for resolution in Phase 5 / Phase 6.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :--- | :--- |
| **P4.1 Licensing Declaration** | **SATISFIED** | Single-license inheritance under PMC/Ξ-License declared; legacy components tracked. |
| **P4.2 Component Matrix Defined** | **SATISFIED** | 7-component architecture mapped with explicit generated vs copied statuses. |
| **P4.3 Wrapper Audit Pipeline** | **SATISFIED** | Gate 3 scanner wrapper (`crates/gate-scanner`) deployed to evaluate LexLean v2 modules. |
| **P4.4 Behavior Corpus Identified** | **SATISFIED** | Dual-corpus comparison established across source, verdict, and attestation levels. |
| **P4.5 Residual Trust Disclosures** | **SATISFIED** | Trust chain rooted at LexLean v1; absence of DDC and expressiveness bounds declared. |
