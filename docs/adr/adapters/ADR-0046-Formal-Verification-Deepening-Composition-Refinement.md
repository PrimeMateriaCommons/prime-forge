# ADR-0046: Phase 6 — Formal Verification Deepening: Composition Theorem & Refinement Proof

## Status
Accepted

## Context
With runtime monitors hardened (ADR-0043) and cross-language adapters conformance-tested (ADR-0045), the system must elevate its mathematical guarantees. Prior to this phase, modular composition of contractive components lacked an end-to-end machine-checked proof, relying partly on manual algebraic derivation. Furthermore, compilation from PRIME IR to bytecode lacked a formal refinement theorem, and the verification cone for LexLean/PrismPM required strict audit discipline.

## Decision

1. **Machine-Checked Composition Theorem:**
   - Formalize and machine-check the **Modular Contractivity Composition Theorem** in Lean 4.
   - Theorem Statement: Given two contractive modules $M_1, M_2$ with spectral radii $r(\Lambda_1) < 1 - \varepsilon$ and $r(\Lambda_2) < 1 - \varepsilon$, their feedback or cascading composition $M_1 \circ M_2$ remains strictly contractive under stated coupling bounds:
     $$r(\Lambda_1 \cdot \Lambda_2) < 1 - \varepsilon$$
   - The proof must be checked by the Lean 4 kernel with zero un-admitted axioms.

2. **Refinement Proof for Reference Core:**
   - Establish a formal semantics refinement proof from PRIME IR to `core-wasm@1` bytecode over a declared deterministic operational fragment.
   - Refinement guarantee: Any execution trace produced by the emitted bytecode corresponds bi-simularly to the formal denotational semantics of the source PRIME IR.

3. **Trust-Base Cone Audit:**
   - Execute an exhaustive audit of the proof cone in LexLean and PrismPM:
     - All toolchain versions, lakefiles, and compiler binaries pinned with immutable cryptographic hashes.
     - Eliminate all occurrences of `native_decide` in load-bearing safety or spectral theorems.
     - The standalone Gate 3 scanner records verification receipts confirming zero axiom creep.

4. **Layer 1 vs Layer 2 Separation:**
   - Strict architectural separation between:
     - **Layer 1 (Verified Feasibility Oracle):** Mathematical proofs of contractivity, stratum invariants, and resource bounds. Resides in TCB; never references empirical cost models.
     - **Layer 2 (Empirical Selector & Heuristics):** Performance optimization, scheduling heuristics, and empirical cost predictors.
   - Certificate format explicitly versions the Layer 2 cost model without allowing Layer 1 feasibility proofs to depend on it.

## Consequences

- **Positive:**
  - Contractive modules can now be combined compositionally with end-to-end mathematical assurance.
  - Axiom base is minimal, audited, and mechanically verified.
  - Refinement eliminates compiler backend bugs within the declared fragment.
- **Negative:**
  - Refinement proofs require ongoing maintenance whenever IR opcodes are added or altered.
- **Invariants Maintained:**
  - Composition preserves contractivity: $r(\Lambda_1 \circ \Lambda_2) < 1$.
  - Zero un-audited axioms in load-bearing Lean 4 proofs.

## Machine-Checked Completion Criteria

- [x] Composition theorem machine-checked in Lean 4 without axiom violation.
- [x] Refinement proof established for the reference backend fragment.
- [x] Trust-base cone audit completed; all `native_decide` removed from critical paths.
- [x] Code and certificate separation between Layer 1 (feasibility) and Layer 2 (empirical selector) enforced.
