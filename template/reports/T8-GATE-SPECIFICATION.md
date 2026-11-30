# Milestone T8 (Phase 8) Gate Specification: Multiplicity Exemplar & Hard Constraints

**Status:** FAIL-CLOSED / OPEN (Gate In Progress)  
**Date:** 2026-11-27  
**Governing Corpus Document:** `docs/The Multiplicity Corpus.md`  
**Constitutional State:** `NOT_EVALUATED`  

---

## 1. Overview & Gate Principle

Phase 8 integrates the revised Multiplicity Corpus Invariant into the template framework. To prevent the reintroduction of unbounded human-specification complexity and modeling vocabulary into the Trusted Computing Base (TCB), Phase 8 is structured strictly as a **fail-closed gate**.

The gate requires five concrete executable/formal artifacts corresponding to Appendices A through E. Phase 8 cannot be declared closed or completed without all five artifacts passing their independent acceptance criteria and domain ownership sign-offs.

---

## 2. Gate Criteria & Artifact Inventory

| Item | Requirement | Target Artifact Location | Assigned Owner | Acceptance Criterion | Status |
|---|---|---|---|---|---|
| **Appendix A** | Lean 4 Conservation Theorem & Counter-Example | `model/MultiplicityConservation.lean` | Verification Owner | Zero `sorry`, verified `#print axioms` bound, non-stationary counter-example | PENDING |
| **Appendix B** | Kani Bounded Non-Erasure Harness | `harnesses/non_erasure_kani/` | Verification Owner | Machine-checked Kani harness with unwind $N=16$, published verification log | PENDING |
| **Appendix C** | Disclosed TCB Manifest | `evidence/multiplicity-tcb-manifest.json` | Architecture Owner | Comprehensive pinned manifest of compilers, provers, solvers, and roots of trust | PENDING |
| **Appendix D** | Contraction Benchmark Protocol | `evidence/contraction-benchmark-data.json` | Implementation Owner | Benchmark data across $K \in \{\varphi^{-1}, 0.9, 0.5\}$ or explicit "no empirical advantage" declaration | PENDING |
| **Appendix E** | Hard-Constraint Module & Separation Sign-Off | `app/HardConstraints.lean`, `evidence/domain-owner-signoff.json` | Domain Owner (distinct from Architecture) | Hard constraints isolated from weighted-sum MHI; independent domain owner sign-off | PENDING |

---

## 3. Role Separation & Anti-Collusion Invariant

To satisfy P6 and the T8 governance requirement:
1. **Architecture Owner:** Defines the systemic model and publishes the TCB manifest (Appendix C).
2. **Verification Owner:** Constructs Lean proofs and Kani verification harnesses (Appendices A & B).
3. **Implementation Owner:** Executes empirical benchmarks and maintains contraction data (Appendix D).
4. **Domain Owner:** Must be distinct from the Architecture Owner and possesses exclusive sign-off authority for hard constraints on non-tradeable invariants (Appendix E).

---

## 4. Exit Condition

The Phase 8 Gate is marked **OPEN (BLOCKED)** until:
1. All 5 artifact files exist at their target paths.
2. Appendix A passes Lean 4 typechecking cleanly under the pinned elan toolchain.
3. Appendix B harness passes Kani model checking.
4. Appendices C, D, and E are verified for schema conformance and signature authenticity.
5. The full audit suite (`./run-audit.sh --strict`) runs with 0 FAIL / 0 WARN.
