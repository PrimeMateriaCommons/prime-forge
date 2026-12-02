# ADR-0020: Phase D — Generate the First Backend

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0016, ADR-0018, ADR-0019, ADR-0021, Phase D (The Prime Plan), Phase 2 Generate PIRTM, Phase 4 Generate LexLean

## Context

The Prime Plan Phase D: pick the smallest target — a tensor expression language, or a finite-state contract language — and generate a compiler from the verified core. The generated compiler inherits the core's trust base. Audit the generated artifact's cone and compare to the core's:

- Match: the generator is trust-preserving.
- Delta: the generator introduced something the core didn't require, and that's a defect in the generator.

This is the first artifact that is neither a measurement nor a policy module — the mission's actual product.

The foundational ceiling decision (ADR-0016, option (a)) is upstream of Phase D: it determines whether the generated compiler's non-PA constants are declared extensions or a re-baselining, which determines what the generator's success criterion is.

## Decision

Phase D generates a compiler for the smallest target (tensor expression language or finite-state contract language) from the verified core, then audits the generated artifact's cone against the core's cone. Match/Delta classification is explicit; a Delta is a generator defect and blocks progression until fixed.

### Entry gate

- Phase C closed (ADR-0019): `witness/schema.json` published, synthetic rejects validated.
- ADR-0016 foundational ceiling decision in effect (option (a): PA policy layer + declared extensions).

### Deliverables

1. `backend/tensor-expression-lang/` (or `backend/finite-state-contract-lang/`) — generated compiler from the verified core.
2. `drift/phaseD/cone-audit.json` — generated artifact's cone vs core's cone:

```json
{
  "generated_compiler": "backend/tensor-expression-lang",
  "core_cone": ["constant"] | ...,
  "generated_cone": ["constant"] | ...,
  "classification": "Match | Delta",
  "delta": ["constant"] | [],
  "delta_finding": "string | null",
  "theorem_mapping": { "v1_theorem": "v2_theorem" } | ...
}
```

3. `drift/phaseD/generator-attestation.json` — content-addressed; references core attestation and the Phase 0 anchor.

### Tests

1. Cone comparison audit (AC2.2 discipline): for every theorem in core ∩ generated, `cone_generated(T) ⊆ cone_core(T) ∪ declared_extensions`. Bidirectional mapping of removed/added/substituted theorems (theorem mapping — renamed/restated theorems are substitutions, not removal+addition).
2. Match/Delta: `classification: "Match"` means cone preservation (trust-preserving generator). `classification: "Delta"` means the generator introduced a requirement the core did not have — a generator defect, recorded and fixed before proceeding (no silent deltas).
3. Smaller-cone finding: a generated cone *smaller* than the core's is a finding, not automatically a pass (it may mean a weakened theorem that proves less).
4. Generated compiler is the mission's first non-measurement, non-policy artifact.

### Exit gate

- `cone-audit.json` classifies Match or Delta.
- If Delta: the generator defect is recorded, fixed, and the audit re-run; progression to Phase E is blocked until Match.
- `generator-attestation.json` published and reproducible under `{toolchain, host}`.

### What Phase D does not establish

- The generator is trust-preserving in general (single artifact; generality is a residual declared here).
- Federation consumability (Phase E).
- The license boundary (Prime Materia / Ξ-License vs MIT/Apache) — must be resolved before generated artifacts are distributed; see ADR-0021.
- Soundness of the generated compiler's output (cone preservation is about trust base, not semantics).

## Consequences

### Positive
- First artifact that is the mission's actual product, with an explicit trust-preservation test.
- Match/Delta makes the generator's trust behavior mechanical: any undeclared expansion is a defect.
- The generator-attestation chains the artifact to the core and the anchor (provenance, AC2.4 discipline).

### Negative
- Cone preservation is necessary but not sufficient (a generated artifact can preserve the cone and change behavior — behavior preservation is AC2.6 discipline, deferred to the corpus level; Phase D's scope is cone).
- A single Match does not generalize; the generator's trust-preservation in general remains a declared residual.

### Neutral
- The choice of tensor expression language vs finite-state contract language is the "smallest target" decision; either satisfies Phase D. The decision is recorded in `cone-audit.json`'s `generated_compiler` field.

## References

- The Prime Plan: Phase D — Generate the first backend
- Phase 2 Generate PIRTM: AC2.2 (cone preservation, theorem mapping), AC2.3 (expansion declared), AC2.4 (attestation package), AC2.6 (behavior preservation)
- Phase 4 Generate LexLean: AC4.2 (correspondence map), AC4.3 (behavior at three levels), AC4.8 (preservation package, handoff)
- ADR-0007: Cone admissibility bounded by anchor preflight
- ADR-0009: Two-audit split
- ADR-0016: Foundational ceiling — option (a) declared extensions
- ADR-0019: Phase C reject witness
- ADR-0021: Phase E federation boundary
