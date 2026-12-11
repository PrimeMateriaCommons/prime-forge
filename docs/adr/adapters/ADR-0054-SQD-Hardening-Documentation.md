# ADR-0054: SQD v2 Hardening Documentation Pass

## Status
Accepted — closes Phase 1–4 of SQD v2 integration.

## Context
The verified backend (`prime-forge`) is sealed. This ADR documents three hardening boundaries so that no consumer mistakes placeholder artifacts for production guarantees.

## Decision

1. **CSL vs ALP separation.** `gate-decide::decide()` is the **CSL-only** path (ethics/intent: operator atlas, entropy budget). `gate-decide::verify_alp_gate()` is the **separate** quantum enforcement point (constants parity, empty `unstable` array, TPM quote). They are called in sequence: CSL first, ALP second. Neither is invoked by `decide()`.

2. **`tpm_quote` is a placeholder.** The field is validated for non-emptiness and must not equal `"synthetic"`. Real TPM 2.0 Attestation Key (AK) signature verification over PCRs is **not yet wired**. The field is labelled as a placeholder until hardware attestation is integrated.

3. **`sqd.lean` is a skeleton.** All five proof obligations (`c_sqd_injectivity`, `q_sqd_feasibility`, `boundary_consistency`, `union_bound_error`, `governance_invariant`) contain `sorry`. They are **not** compiled or used by any crate. The differential fuzzer (`crates/sqd/tests/differential_fuzz.rs`, 1,000,000 iterations) is the current evidence. Do not claim the Lean proofs are verified.

## Consequences
- No runtime behavior changes.
- Consumers (prime-server, sovereign-workstation) rely on the CLI exit code, not on Lean artifacts.
- Future work: wire real TPM 2.0 quotes; fill Lean proofs; publish differential fuzzing as a CI gate.

## Does Not Establish
- TPM hardware attestation (placeholder only).
- Lean proof soundness (skeleton with `sorry`).
- Formal verification of the Rust extraction (fuzzer is evidence, not proof).
