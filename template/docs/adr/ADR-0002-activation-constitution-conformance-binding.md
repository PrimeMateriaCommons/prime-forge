# ADR-0002: Milestone 2 — Binding Activation to Constitutional Core and Conformance Register

- **Status**: Proposed
- **Date**: 2026-11-27
- **Milestone**: M2 (Version 0.3.0-m2)
- **Scope**: `ACTIVATION.md`, `Ξ-CONSTITUTION.md`, `CONFORMANCE.md`
- **Deciders**: Formal Methods Steward, Constitutional Gatekeeper

## Context
Activation of a project without constitutional constraints exposes the system to unbounded semantic recursion and ethical non-compliance. `Ξ-CONSTITUTION.md` defines the supreme prime-lawful basis and Seven Ethical Invariants (Neutrality as Frame Invariance, Truth as Recursive Ground, Silence as Ethical Default, etc.). `CONFORMANCE.md` provides the machine-verifiable ID register.

## Decision
Bind minimal activation directly to constitutional and conformance checks:
1. **Constitutional Invariant Check**: Project activation must declare conformity with Axiom $\Xi_m$, ensuring that when uncertainty arises, silence/inaction is the default.
2. **Non-Machine-Generated Conformance Audit**: Relate conformance verification claims to the honest three-level ontology (`some-true`, `build`, `open`) without hand-editing machine-generated conformance tables.
3. **Rejection of Uncertified Cones**: Any activation whose cone violates frame invariance or lacks a mapped row in the formal register must fail closed at generation time.

## Consequences
- **Positive**: Formal alignment between philosophical/constitutional mandates and machine-checked build gates.
- **Negative / Residual**: Hand-written components must maintain explicit constitutional compliance claims; cannot override or alter machine-generated `CONFORMANCE.md`.

## Verification Artifacts & Test Mapping
- **Design-Time Commitment**: Axiom $\Xi_m$ (Frame Invariance and Silence as Ethical Default) is established as a design-time architectural invariant of the minimal activation model. The system defaults to non-emission / silence whenever uncertainty, unadmitted axioms, or missing parameters arise.
- **Empirical Test Boundary**: Verified by `template/tests/test_t2_cone_carrier.py` (`test_default_empty_set_emission_skeleton`, `test_parameterized_admitted_cone_emission`, `test_failure_edges_and_atomicity`), which asserts that:
  1. Default or ambiguous states produce silent refusal (`T1-REFUSAL-CONE-VIOLATION`) without emitting or side-effecting.
  2. Emitted modules report their honest conformance tier (`build` vs `some-true`) without manual mutation of `CONFORMANCE.md`.
  3. Formal proof of $\Xi_m$ invariant preservation under Lean 4 kernel semantics remains deferred to Milestone T3 / M6.
