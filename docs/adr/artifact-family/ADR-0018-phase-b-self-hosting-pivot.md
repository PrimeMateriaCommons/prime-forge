# ADR-0018: Phase B — The Self-Hosting Pivot

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0016, ADR-0017, ADR-0019, Phase 3 Manifest Wrapper, Phase B (The Prime Plan), Phase 2 Generate PIRTM

## Context

The Prime Plan Phase B: write the admissibility core in LexLean and compile it through PrismPM — the contractivity condition `‖G‖₁ < 1 − ε` and the conservation law as policy modules, not the whole runtime. This is the first time a checker is generated rather than an existing one measured.

Success criterion: the generated checker's axiom set matches the declared primes exactly. A delta is a finding about either the encoding or the generator.

Phase B also exposes the encoding gap: Phase A measured the trust base of three specific theorems; Phase B tests whether the general admissibility condition can be encoded. If it cannot, the coverage report (§7 from the manifest) lists exactly which operations fall outside the fragment.

## Decision

Phase B is implemented as the admissibility core written in LexLean, compiled through PrismPM, with the axiom set compared exactly against the declared primes. The gate is `provisional` until Phase 3b's wrapper re-audits the artifact (Two-Audit Split: LexLean's internal `ok` is consistency, not soundness — the Gate 3 verdict comes from the wrapper, not LexLean).

### Entry gate

- Phase A closed (ADR-0017): `staircase.json` published, xRC1 ambiguity resolved.
- Phase 3a Gate 3 wrapper exists and is validated against nat-add-zero, xRC1, TS-08, TS-09 (the audit instrument must exist before the artifact it audits — Resolution A from the Phase 3 expansion).

### Deliverables

1. `core/admissibility.lex.tex` — the admissibility core in LexLean: contractivity condition and conservation law as policy modules.
2. `core/generated-checker/` — compiled through PrismPM.
3. `drift/phaseB/axiom-delta.json` — generated checker's axiom set vs declared primes:

```json
{
  "declared_primes": ["constant", ...],
  "generated_axioms": ["constant", ...],
  "exact_match": true | false,
  "delta": ["constant"] | [],
  "delta_finding": "string | null"
}
```

4. `drift/phaseB/coverage-report.json` — §7 from the manifest: operations outside the fragment, if the general admissibility condition cannot be encoded.

### Tests

1. Generated checker builds under LexLean × PrismPM; `lexlean: ok` per module recorded separately from `gate3` verdict (ADR-0009 two-audit split).
2. Axiom-set equality: byte-sorted `generated_axioms == declared_primes`; any delta is a finding recorded in `axiom-delta.json`.
3. Coverage report enumerates operations outside the fragment — do not silently narrow the fragment.
4. Encoding-gap finding: if the general condition cannot be encoded, the coverage report names the operations outside the fragment; Phase C/D scope is set from this report.

### Exit gate

- `axiom-delta.json` shows exact match, or a declared delta finding (encoding or generator).
- `coverage-report.json` published.
- Gate marked `provisional` (gate3_verdict: pending) until Phase 3b re-audit.

### What Phase B does not establish

- The generator is trust-preserving in general (that is Phase D's cone-audit of the first generated artifact).
- Behavior refinement between the Lean theorem and any Rust evaluator (refinement gap — Phase 1's outside-scope register names it).
- Soundness of the runtime (the wrapper audits Lean theorems, not runtime behavior).
- That Phase B's gate is final: it is `provisional` until Phase 3b's wrapper re-audits it.

## Consequences

### Positive
- First generation step is auditable: the instrument (wrapper) precedes the artifact, avoiding Phase 3's "reject blind" problem.
- The axiom-set equality test makes the success criterion mechanical, not impressionistic.
- The coverage report converts an encoding failure into a scoped finding rather than a silent narrowing.

### Negative
- Phase 3a must be built before Phase B's artifact can be finally audited; Phase B runs `provisional` in the interim.
- The coverage report's completeness depends on the manifest's §7 enumeration; missing operations are a residual.

### Neutral
- If the general admissibility condition cannot be encoded, Phase B does not fail — it produces the coverage-report finding and the fragment boundary becomes explicit (ADR-0016's declared-extension model absorbs out-of-fragment operations as declared extensions).

## References

- The Prime Plan: Phase B — The self-hosting pivot
- Phase 3 Manifest Wrapper: Problems A–E, AC3.0–AC3.9 (wrapper as TCB, two-audit split, non-vacuity)
- Phase 2 Generate PIRTM: AC2.0–AC2.7 (scope declaration, cone preservation, controls, behavior preservation, outside-scope register)
- ADR-0007: Cone admissibility bounded by anchor preflight
- ADR-0009: Two-audit split
- ADR-0016: Foundational ceiling — option (a) declared extensions
- ADR-0017: Phase A measurement closure
