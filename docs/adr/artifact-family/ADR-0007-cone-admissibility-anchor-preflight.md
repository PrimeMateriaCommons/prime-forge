# ADR-0007: Cone Admissibility Bounded by Anchor Preflight

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0003, ADR-0006, Phase 0 Format Specification (Structural Problem E)

## Context

The `[cone].admitted` field in `pirtm.toml` is the manifest's cone declaration. The admitted cone is measured against the **anchor's preflight** — the set of constants the anchor can observe. If the manifest admits a constant the anchor cannot observe, the admission is vacuous: it is declared but not measurable.

Phase 0 Structural Problem E establishes that toolchain Phase 0's `[cone]` schema cannot be complete without the anchor Phase 0's preflight result. The set of admissible values for `[cone].admitted` is bounded by what the anchor can measure.

## Decision

The `[cone].admitted` field's admissible values are **bounded by the anchor Phase 0's preflight result**. A value that the anchor cannot observe is rejected as `UnobservableExtension` — it may be declared in prose, but it cannot be an admitted cone member.

### Anchor Preflight Interface

The anchor (Lean environment measurement) produces a **preflight attestation** containing:

```json
{
  "anchor_version": "v0.1.0",
  "preflight_hash": "sha256:...",
  "observable_constants": [
    "propext",
    "Quot.sound",
    "Classical.choice",
    ...
  ],
  "observable_axioms": [
    "axiom_1_hash",
    "axiom_2_hash",
    ...
  ],
  "kernel_version": "lean4:v4.12.0",
  "timestamp": "2026-11-30T17:00:00Z"
}
```

### Admissibility Check

When validating `pirtm.toml`, the validator:

1. Loads the anchor's preflight attestation (pinned by hash in `pirtm.toml` or `pirtm.lock`)
2. For each entry in `[cone].admitted`:
   - Extracts the axiom constant (κ-label)
   - Checks if κ ∈ `observable_constants`
   - If not → **refusal**: `P0-REFUSAL-UNOBSERVABLE-EXTENSION` with the κ-label and preflight hash

### Schema Integration

The `pirtm.toml` schema includes a reference to the anchor attestation:

```toml
[cone]
admitted = ["propext", "Quot.sound"]
# Anchor attestation that bounds admissibility:
anchor_attestation = "sha256:abc123..."  # hash of preflight attestation
```

### Cone Root Hash Computation

The cone root hash (pinned in `pirtm.lock`) is computed **only over admitted constants that pass the admissibility check**:

```
cone_root_hash = H(sort([κ for κ in admitted if κ ∈ observable_constants]))
```

If any admitted constant fails the check, the hash is not computed and the build is refused.

### Negative Test (Required)

| Test | Input | Expected |
|------|-------|----------|
| `unobservable-axiom.toml` | `admitted = ["NonExistentAxiom"]` | `P0-REFUSAL-UNOBSERVABLE-EXTENSION` |
| `mixed-observable.toml` | `admitted = ["propext", "NonExistentAxiom"]` | `P0-REFUSAL-UNOBSERVABLE-EXTENSION` (fails fast) |
| `empty-admitted.toml` | `admitted = []` | Valid (empty cone is allowed) |

## Consequences

### Positive
- Manifest cone declarations are grounded in measurable reality
- Vacuous admissions are caught at validate time, not build time
- Anchor preflight hash provides traceability from manifest to measurement
- Cone root hash is meaningful (only over observable constants)

### Negative
- Requires anchor preflight to run before `pirtm.toml` validation (ordering constraint)
- Preflight attestation must be pinned and available (distribution concern)
- `UnobservableExtension` refusal may surprise users who expect "declare anything"

### Neutral
- The anchor's preflight is a **separate Phase 0** (anchor Phase 0) — this ADR defines the interface, not the anchor implementation
- Empty admitted cone is valid (zero trusted axioms)
- Prose declarations outside `[cone].admitted` are unconstrained (documentation only)

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.2b | Cone admissibility bounded by anchor preflight; anchor attestation recorded in schema |

## Does Not Establish

- That the anchor's preflight is correct (anchor Phase 0 scope)
- That the anchor's observable constants are complete (Lean kernel scope)
- That the cone root hash matches the actual elaborated cone (P3 build scope — this is *declared* cone vs *actual* cone)

## References

- Phase 0 Format Specification: Structural Problem E (Toolchain Phase 0 Depends on Anchor Phase 0)
- ADR-0003: Class 𝒞 definition (admissible values shaped by grammar)
- ADR-0006: Cone root hash in lockfile
- Cross-phase Invariant 5: Tool is not the proof (anchor measurement is separate from tool validation)