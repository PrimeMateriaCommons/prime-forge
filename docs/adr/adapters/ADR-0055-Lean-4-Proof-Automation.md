# ADR-0055: Lean 4 Proof Automation — Aesop, omega, and LLM-Assisted Search

## Status
Proposed — entry gate for Phase 3 of SQD formalization

## Context
The SQD.lean skeleton was filled by hand (4 sorrys + 1 tautology). The four proofs (c_sqd_injectivity, q_sqd_feasibility, union_bound_error, governance_invariant) are now closed with basic tactics, but future proof obligations (additional SQD invariants, new domain lemmas, residual closure) will require more automation. Lean 4's tactic ecosystem provides layered automation that keeps the kernel as the sole trust anchor.

## Decision

1. **omega for arithmetic goals.** All fixed-point integer arithmetic (feasibility bounds, error accumulations, guard-band comparisons) should be discharged by `omega` (Cooper-style, verified). This replaces manual `decide`/`omega` chains and handles `Nat`/`Int`/`BitVec`/`Fin` uniformly.

2. **simp with @[simp] lemmas for constant scaling.** Tag the SQD scaling constants (`SCALE`, `B`, `LAMBDA_GUARD`, `HALF_CELL`) and their relationships as `@[simp]` lemmas so that `simp` normalizes constant expressions automatically. Use `simp only` to avoid performance degradation on large files.

3. **Aesop for lemma search.** Install Aesop (`require aesop from git`) and tag domain lemmas with `@[aesop]`. Use `aesop?` to discover applicable rule sets. Rules use phases (safe/norm/unsafe) and priorities. Built-in normalization runs `simp_all`.

4. **LLM assistance is advisory only.** Lean Copilot and external agentic tools may generate candidate scripts, but the final term must be kernel-checked. Names that claim "Lean proved X" require the correspondence residual to be closed explicitly — automation does not close it.

5. **Zero-Mathlib constraint preserved.** Automation stays within Lean 4 core + Aesop. No Mathlib dependency. The trusted set is: kernel, `omega`, `simp`, `decide`, `bv_decide`, Aesop.

6. **bv_decide for bit-vector reasoning.** If fixed-point representations migrate to `BitVec` or `Fin`, use `bv_decide` (SAT-based, proof-producing via LRAT) instead of `omega`.

## Consequences
- **Positive:** Future proofs shorter; arithmetic goals close automatically; Aesop explores lemma combinations.
- **Negative:** Aesop can slow interactive checking on large files; prefer local rule sets.
- **Invariant:** The kernel remains the sole trust anchor. Automation produces terms; it does not replace verification.

## Machine-Checked Completion Criteria
- [ ] Aesop installed in `multiplicity-lexlean` or a dedicated lean project.
- [ ] At least one `@[simp]` lemma for SQD constants tagged.
- [ ] At least one proof discharged by `omega` alone (replacing the manual chain).
- [ ] `aesop?` run on a residual goal and a "Try this" suggestion recorded.

## Does Not Establish
- Lean↔Rust correspondence (still requires explicit bridge or claim retirement).
- Soundness of Aesop itself (it is untrusted search; only the kernel-checked term counts).
- Performance guarantees for large proof files.

## References
- Lean 4 proof automation map (provided 2026-12-11)
- ADR-0053 (SQD v2 integration)
- ADR-0054 (hardening documentation)
