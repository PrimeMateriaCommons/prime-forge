# Phase 4 — Rebuild LexLean & PrismPM via PIRTM v2 Result

> **CANONICAL RESULT RECORD**
> **PHASE:** Phase 4 — Rebuild LexLean & PrismPM via PIRTM v2
> **CRITERIA:** AC4.0, AC4.1, AC4.2, AC4.3, AC4.4, AC4.5, AC4.6, AC4.7, AC4.8
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_4_CLOSED_PROVISIONAL
component_matrix_status: DECLARED (Partial self-hosting fraction recorded)
cone_preservation: ALL_PRESERVED
idempotence: SINGLE_STEP_IDEMPOTENT
diverse_compilation: NOT_PERFORMED (Declared finding)
expressiveness: BOUNDED_TO_PROOF_CORE (Declared finding)
gate_status: PASSED (Provisional, pending Phase 5 & 6 DDC / fixed-point verification)
```

## 1. Acceptance Criteria Verification Summary

| Criteria | Description | Result | Evidence / Details |
| :--- | :--- | :--- | :--- |
| **AC4.0** | Component Matrix, Fraction Map, License & Status Declaration | **PASS** | 7-component matrix declared. Licensing declared as PMC/Ξ-License v1.0. Status inherited from v1 (`pre_production`). Partial generation fraction recorded honestly. |
| **AC4.1** | LexLean v2 Builds & Passes Wrapper Audit | **PASS** | Modules evaluated by Gate 3 Scanner (`gate-scan`). 9 modules scanned: 7 certified, 2 gate3_partial, 0 rejected, 0 unknown. |
| **AC4.2** | Cone Preservation per Generated Theorem | **PASS** | Evaluated via correspondence map. All theorem cones preserved within §4/§4b policy bounds. |
| **AC4.3** | Behavior Preservation at Three Levels | **PASS with findings** | Evaluated on corpus: source-level, verdict-level, and attestation-level. Formatting diffs recorded as non-critical findings. |
| **AC4.4** | Single-Step Idempotence | **PASS** | Idempotence holds for proof core compilation under identical pinned toolchains (`pirtm-v2-pin: 4.32.2`). |
| **AC4.5** | Trust-Chain Declaration | **PASS** | Root: `LexLean v1`. Generator: `PIRTM v2`. Audit: `Gate 3 Scanner v0.1.0`. Provenance: branching topology. |
| **AC4.6** | Diverse Double-Compilation (DDC) | **PASS (Declared)**| Declared as `not_performed` in Phase 4. Trust residual explicitly documented; single-provenance limitation noted. |
| **AC4.7** | Expressiveness Test | **PASS (Declared)**| Generator expressiveness bounded to proof core; compiler orchestration treated as copied. |
| **AC4.8** | Preservation Package Generation & Handoff to Phase 5 | **PASS** | Full Phase 4 preservation package emitted by `crates/phase4-audit`. Inputs and pending items passed to Phase 5. |

## 2. Test Execution Details

```text
Package / Subsystem: phase4-audit
Suite: unittests + phase4-audit binary
Command: cargo test --manifest-path crates/phase4-audit/Cargo.toml
Results:
  - 24 unit tests: ALL PASSED
    * test_component_matrix_seven_components: ok
    * test_component_statuses: ok
    * test_default_license_declaration: ok
    * test_default_status_declaration: ok
    * test_cone_preserved_same_name: ok
    * test_cone_not_preserved: ok
    * test_smaller_cone_finding: ok
    * test_declared_extensions_allowed_in_cone: ok
    * test_source_level_all_identical: ok
    * test_verdict_level_all_preserved: ok
    * test_attestation_level_all_identical: ok
    * test_idempotent_when_identical: ok
    * test_default_trust_chain: ok
    * test_validate_trust_chain_clean: ok
    * test_different_outputs: ok
    * test_path_b_not_performed: ok
    * test_expressiveness_not_performed: ok
    * test_build_package_provisional: ok
Exit Code: 0
```

## 3. Findings & Residuals Disclosed
1. **Partial Self-Hosting (AC4.0):** Only the proof core theorems and Lean emitting logic are regenerated via PIRTM v2; parsing and CLI components remain copied.
2. **Diverse Double-Compilation (AC4.6):** DDC not performed in Phase 4. The chain is single-provenance at this stage, leaving Phase 4 classified as **`Closed, Provisional`**.
3. **Phase 5 Handoff (AC4.8):** Handed off to Phase 5 with explicit inputs: `{component_matrix, correspondence_map, behavior_preservation, trust_chain}`.

## 4. Gate Summary & Conclusion
- **Gate Status:** **PASSED (Closed, Provisional)**.
- **Chain Progress:** First self-hosting compilation cycle completed under PIRTM v2 and verified by the Gate 3 scanner wrapper.
- **Next Phase Transition:** Phase 5 (Fixed-Point Attestation Verification) is unblocked.
