# ADR-0006: Milestone 6 — Universal Verification and Kernel Axiom Purity Ratchet

- **Status**: Proposed
- **Date**: 2026-11-27
- **Milestone**: M6 (Version 0.7.0-m6)
- **Scope**: `VERIFICATION.md`, `prime-kernel/`, `universal-closure/`
- **Deciders**: Formal Methods Steward, Kernel Custodian

## Context
`VERIFICATION.md` mandates that all verification is executed in-process through `prism-code` / `prismpm` / Lean 4 without containers or network dependencies. Furthermore, ADR-087 and empirical kernel probes enforce that forbidden axioms (`sorryAx`, `Classical.choice`, `propext`, `Quot.sound`, and `*.native_decide.ax_*`) must not leak into certified builds.

## Decision
Enforce the zero-leak axiom purity ratchet across the verification boundary:
1. **In-Process Kernel Proofs**: Model checks must evaluate constructive Lean proofs in-process, asserting honest axiom usage.
2. **Sorry-Free Allowlist Ratchet**: Enforce $N=0$ allowlist ratchets (`.sorry-allowlist`); occurrences of `sorry` or `admit` block certification immediately.
3. **Two-Audit Separation**: Maintain distinct separation between LexLean's internal consistency checks and Gate 3 external soundness verdicts.

## Consequences
- **Positive**: Cryptographically and formally sound mathematical claims.
- **Negative / Residual**: Any proof gap halts promotion; no placeholder proofs permitted.
