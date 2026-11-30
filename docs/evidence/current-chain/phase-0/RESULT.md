# Phase 0 — External Anchor Completion & Verification Result

> **CANONICAL RESULT RECORD**
> **PHASE:** Phase 0 — External Anchor
> **CRITERIA:** AC0.1, AC0.2, AC0.3, AC0.4, AC0.5
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_0_ESTABLISHED
Phase 0 Status: COMPLETE_AND_FROZEN
Gate Status: PASSED
Residual Risk: CHECKABLE (Host-dependent reproducibility declared)
```

## Acceptance Criteria Verification Summary

| Criteria | Description | Result | Evidence / Details |
| :--- | :--- | :--- | :--- |
| **AC0.1** | Preflight emits verbatim cones for all probes | **PASS** | `Preflight.lean` executed under pinned Lean 4.32.2. Verbatim cones recorded in `preflight_20261123T060225.log`. No normalization or summarization. |
| **AC0.2** | Negative controls reject with witnesses; 3-point calibration | **PASS** | Negative controls TS-08 (`*.native_decide.ax_*`) and TS-09 (`sorryAx`) rejected with witnesses. Positive controls (`nat-add-zero`, `xRC1`, `TextRequest`) accept/certify as expected. |
| **AC0.3** | Manifest §4 lists empirical forbidden set & pattern rule | **PASS** | Manifest `policy.toml` lists `sorryAx` (always forbidden), pattern rules `*.native_decide.ax_*`, and regime-forbidden axioms (`Classical.choice`, `propext`, `Quot.sound`). Pattern variants match; non-matching lookalikes pass. |
| **AC0.4** | §4b mechanism defined & audited | **PASS** | Minimal declared extensions supported with classification (`necessary`). Non-minimal declarations challenged/rejected; over-broad `sorryAx` declarations rejected; undeclared constants escalated to unknown. |
| **AC0.5** | Content-addressed, reproducible anchor | **PASS** | Fixed point attestation `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1` stored under `.lexlean/verified/`. Binary hashes and toolchain git commits recorded. |

## Verification Execution Log

```text
Package / Subsystem: gate-scanner
Suite: integration_test.rs + unittests
Command: cargo test --manifest-path crates/gate-scanner/Cargo.toml
Results:
  - Unit tests: 10 passed, 0 failed
  - Integration tests: 14 passed, 0 failed
    * test_nat_add_zero_certified: ok
    * test_xrc1_gate3_partial: ok
    * test_text_request_gate3_partial: ok
    * test_ts08_rejected_native_decide: ok
    * test_ts09_rejected_sorry_ax: ok
    * test_lexlean_ok_scanner_rejected: ok
    * test_ac36_non_minimal_declaration: ok
    * test_ac36_over_broad_always_forbidden_cannot_be_declared: ok
    * test_ac36_under_declaration_unknown_escalated: ok
    * test_ac37_unknown_constant_escalation: ok
    * test_ac38_lookalike_does_not_match: ok
    * test_ac38_variant_pattern_matches: ok
    * test_over_broad_declaration: ok
    * test_verdict_separation: ok
Exit Code: 0
```

## Completion & Attestation Identity

```text
attestation_id: 977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1
attestation_path: packages/prime-project-management/packages/lexlean/examples/nat-add-zero/.lexlean/verified/977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1/attestation.json
policy_file: crates/gate-scanner/policy.toml
probe_file: REPOS/prime-kernel/test/Preflight.lean
lean_pin: 4.32.2 (commit f3b06c705e6c85f5314019d5d3baab0fec5b580c)
lexlean_pin: 0.4.3 (hash f943d51f5684760c8a904156904823058a7f2d94281373fc5d59454659bf023c)
chain_anchor_status: FROZEN
```

## Next Phase Transition
- **Phase 0:** Complete and established.
- **Phase 1 Gate Status:** Ready to measure PIRTM v1's Lean proof core cone under its own pin and produce the PIRTM §4b and outside-scope register.
