# ADR-0034: Layer Distinction — `.av` Content Layer, `.holo` Proof Layer

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** ADR-0001 premise #3 (Receipt Framing)  
**Related:** ADR-0001, ADR-0009, ADR-0012, PIRTM .av Adoption Plan, Cross-phase Invariants

## Context

ADR-0001 premise #3 states that `.holo` is "both the packaged runtime and the receipt — it contains the compiled runtime, the proof transcript, and the attestation." This conflates two layers: the content being proved and the proof of that content.

The Layer Distinction resolves the ambiguity:

- `.holo` is the **proof carrier** — the envelope, the attestation, the thing a verifier reads. It is the TLS certificate / in-toto attestation / signed manifest layer.
- `.av` is the **content** — the PIRTM tensor results that the proof is about. It is the response body / the block / the computation layer.
- `.pirtm` is the **source** — the CNL / tensor calculus notation that produces the content.

The pipeline is:

```
.pirtm source → .av content → .holo proof
```

Three stages, three file types, three layers. `.av` is not a competitor to `.holo`; it is the layer `.holo` certifies. This is architecturally sound in a way the earlier readings (source / artifact / both) were not, because it is a pipeline rather than a taxonomy of readings.

## Decision

We adopt the three-layer model:

| Layer | File type | Role | Proof |
|-------|-----------|------|-------|
| Source | `.pirtm` + `pirtm.toml` + `pirtm.lock` | PIRTM source | Source cone |
| Content | `.av` + `av.toml` + `av.lock` | Tensor results, addressed by content hash | Content hash |
| Proof | `.holo` | Attestation that content came from source | Proof transcript + attestation |

ADR-0001 premise #3 is superseded. `.holo` is the proof carrier only; `.av` is the content it certifies. ADR-0001 premise #1 (Cargo Triple) gains a sibling: `.av` + `av.toml` + `av.lock` mirrors the content track.

`.av.lock` implements a **two-layer pin**: content hash + associated `.holo` hash, binding content and proof in one lockfile — stronger than `.holo` alone.

## Consequences

### Positive

- The need for a separate `.av` type follows from the architecture, not preference: content and proof are distinct layers, so content needs its own type.
- The static/dynamic tension is resolved with one distinction: `.holo` alone is a static registry of fixed proofs; `.holo` + PIRTM is a computing universe whose content is addressed statically but computes dynamically. Existence vs. purpose: `.holo` can be realized without PIRTM (it can carry a C program), but what is unfulfilled without PIRTM is `.holo`'s purpose as the proof carrier for PIRTM content — not its existence as a proof carrier.
- The two-layer pin in `.av.lock` binds content and proof together, which `.holo` alone cannot do.

### Negative

- Requires revising ADR-0001 premise #3 and all downstream ADRs that treat `.holo` as both runtime and receipt.
- `.av` introduces a new file type into the artifact family; all tooling that enumerates artifact types must be updated.
- The uniqueness and novelty claims for PIRTM content (see ADR-0038) are empirical claims requiring evidence, not premises.

### Neutral

- The chain's verdict remains `NOT_EVALUATED` — completing the `.av` layer does not advance chain evaluation.
- `.holo` can exist without PIRTM carrying non-PIRTM content; that is outside this architecture's purpose and is not established here.

### Process Fix

The `.av` docs are not hand-corrected assertions that can silently recur. Each claim in this series has a binary completion criterion (ADR-0035–0020, criteria 1–8) with checked-in evidence, and each ADR carries an explicit "Does Not Establish" section. The wrongness that produced the Phase-6 `claimed` vs `WITNESSED` mismatch — hand-written docs diverging from machine-readable evidence — cannot recur here because every `.av` claim is traceable to a test, and every test's absence is declared rather than implicit.

This is the process fix the review's residual #3 names: the docs are claims, and the tests are the evidence. The claim-with-test structure (especially ADR-0038 for uniqueness and novelty) is the prevention mechanism; without it, the next hand-written doc would be wrong by the same hand-correction cycle.

| Invariant | How This ADR Addresses It |
|-----------|---------------------------|
| 1. Tests are evidence | Completion criteria in ADR-0035–0020 are binary tests with checked-in evidence |
| 2. Every phase declares residual | See "Does Not Establish" below |
| 3. Chain verdict unchanged | Explicitly stated: `.av` adoption ≠ chain evaluation |
| 4. Four-party structure | Unchanged; `.av` tooling does not modify the four-party auditor structure |
| 5. Tool is not proof | Two-audit split (ADR-0009) applies to `.av` build vs verify |
| 6. Not-established list preserved | Explicitly enumerated below |
| 7. No template advance | `.av` is separate from template P1–P11 preconditions |

## Does Not Establish

- `.av` is unique among tensor-result formats (requires ADR-0038 evidence).
- `.av` is novel among file types (requires ADR-0038 evidence).
- The proof layer is a "runtime" without PIRTM — it is a registry without PIRTM.
- `.holo` carrying non-PIRTM content is a valid use of this architecture (outside purpose).

## References

- ADR-0001 — premise #3 superseded, premise #1 extended
- ADR-0009 — two-audit split
- ADR-0012 — verdict taxonomy
- PIRTM .av Adoption Plan — `docs/PIRTM-av-adoption-plan.md`
- Cross-phase Invariants document

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial decision |

---