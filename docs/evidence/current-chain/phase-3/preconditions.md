# Phase 3 Preconditions: Gate 3 Scanner & Manifest Wrapper Architecture Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 3 — Manifest Wrapper
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_3_PRECONDITIONS_EVALUATED
wrapper_type: INDEPENDENT_POST_PROCESSOR (No fork of LexLean)
manifest_policy: crates/gate-scanner/policy.toml
input_contract: LexLean process.json audit receipts + .lex.tex headers
ordering_resolution: PHASE_3A_VALIDATED_AHEAD_OF_TIME
enforcement_layering: CLI + PrismPM build gating + Provenance tagging
```

## 1. Structural Preconditions Audit

### Sub-Phase Split & Ordering (Problem B Resolution)
- **Phase 3a:** Wrapper built and validated against historical calibration fixtures (`nat-add-zero`, `xRC1`, `TextRequest`, `TS-08`, `TS-09`).
- **Phase 3b:** Application of the validated scanner to `PIRTM v2` compiled artifacts.

### Problem A — Metadata Input Contract
- **Observed Cone:** Extracted directly from LexLean structured process audit JSON (`LexLeanAudit.*.process.json`).
- **Declared Policy & Extensions:** Extracted from `.lex.tex` environments (`\noaxioms`, `\allowaxioms`, `\axioms{...}`).
- **Integration Mode:** Post-processor reading filesystem outputs; does not patch or fork LexLean internal compiler sources.

### Problem B — Enforcement Points
- **CLI Level:** `gate-scan --fail-on-reject` enforces non-zero exit code when any module violates §4 policy.
- **Build / Packaging Level:** PrismPM build blocks on non-zero exit from `gate-scan`.
- **Packaging Provenance:** Modules passing with §4b extensions are tagged `gate3_partial` in build manifests rather than claiming full PA-clean certification.

## 2. Preconditions Checklist

| Precondition | Status | Description |
| :--- | :--- | :--- |
| **P3.1 Two-Audit Separation** | **SATISFIED** | LexLean internal verdict (`ok`/`fail`) and Gate Scanner verdict (`certified`, `gate3_partial`, `rejected`, `unknown_escalated`) are strictly distinguished. |
| **P3.2 Non-Invasive Wrapper Architecture** | **SATISFIED** | Post-processor architecture verified; no fork or monkey-patching of LexLean. |
| **P3.3 Structured Metadata Contract** | **SATISFIED** | Uses JSON audit records and explicit LaTeX environment parsing for declarations. |
| **P3.4 Calibration Fixture Availability** | **SATISFIED** | Test fixtures for all classification paths (`nat-add-zero`, `xRC1`, `TextRequest`, `TS-08`, `TS-09`, `variant-pattern`, `lookalike-pattern`, `unknown-constant`, `non-minimal`, `over-broad`) verified and present. |
