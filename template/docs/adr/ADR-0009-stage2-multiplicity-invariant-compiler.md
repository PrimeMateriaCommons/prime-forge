# ADR-0009: Stage 2 — Multiplicity Invariant Compiler (Phase 8 Formal Integration)

- **Status**: Proposed
- **Date**: 2026-11-28
- **Milestone**: M8-Stage2 (Version 0.8.2-s2)
- **Scope**: `docs/The Multiplicity Corpus.md`, `model/`, `harnesses/`
- **Deciders**: Formal Methods Steward, Cryptographic Auditor, Kernel Architect

## Context
Under ADR-0008, the template distribution becomes a generated artifact. However, an unconstrained code generator risks introducing silent regressions, dropped proof obligations, or unauthorized axiom leaks. 

Phase 8 (`docs/The Multiplicity Corpus.md`, `reports/T8-GATE-SPECIFICATION.md`) defines the formal physics and algebraic conservations of the system across Appendices A through E. These principles can be operationalized directly into the template compiler pipeline as formal invariant constraints.

## Decision
Incorporate Phase 8 formal constraints into the compiler engine:
1. **Injective Projection & Non-Erasure (Appendix B)**:
   - Treat the template generation process as an algebraic projection $\Pi: \mathcal{H}_{\text{parent}} \to \mathcal{H}_{\text{template}}$.
   - Formalize a non-erasure predicate ensuring every declared claim in `model/ids.toml` requiring template coverage is mapped injectively into the generated client model without semantic truncation.
   - Implement a bounded Kani harness (`harnesses/non_erasure_kani/`) asserting that code-generation updates satisfy $\|P_A U t\| \ge \tau_{\text{NE}} \|t\|$.
2. **Axiom Cone Conservation (Appendix A)**:
   - Prove via Lean 4 (`model/MultiplicityConservation.lean`) that the generated template strictly maintains the empty-set SHA-256 fail-closed admitted cone default (`Cone_kernel ⊆ Cone_admitted = {}`) in compliance with Axiom $\Xi_m$.
3. **Disclosed TCB Manifest Generation (Appendix C)**:
   - Automatically synthesize a machine-readable Trusted Computing Base (TCB) manifest for the emitted template, explicitly enumerating pinned toolchains (Lean 4, Mathlib, rustc, LLVM) and stripping parent internal harnesses (`sedona-spine/`, `compliance-verification/`).
4. **Hard Constraints Ratchet (Appendix E)**:
   - Enforce non-tradeable invariants: zero `sorry`, zero forbidden axioms ($\mathcal{F} = \{\text{propext}, \text{Quot.sound}, \text{Classical.choice}, \text{sorryAx}, *.native\_decide.ax\_*\}$), and strict read-only preservation over user-facing `README.md`.

## Completion Criteria
- [ ] `model/MultiplicityConservation.lean` compiles without `sorry` and proves cone conservation.
- [ ] Kani non-erasure harness passes with bound $N=16$.
- [ ] Compiler emits canonical TCB manifest (`tcb-manifest.json`) in the release payload.
- [ ] Gate 3 invariant $\text{Cone}_{\text{kernel}} \subseteq \text{Cone}_{\text{admitted}}$ verified on all emitted scenarios.

## Consequences
- **Positive**: Template generation is mathematically certified against semantic erasure, proof-dropping, and axiom contamination.
- **Negative / Residual**: Compiler execution requires the Lean 4 kernel and Kani verifier to be present in the verification environment.
