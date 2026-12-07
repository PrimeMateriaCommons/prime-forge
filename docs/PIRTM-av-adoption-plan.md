# PIRTM .av Adoption Plan

**Status:** Draft — awaiting review
**Date:** 2026-12-03
**Repository:** /run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/
**Series:** ADR-0034..ADR-0040 (artifact-family subdirectory)

## Core Claim

Adopt `.av` as the PIRTM content file type, distinct from `.holo` (proof carrier) and `.pirtm` (source). The three form a pipeline:

```
.pirtm source → .av content → .holo proof
```

`.av` is not a competitor to `.holo`; it is the layer `.holo` certifies.

## Three-Layer Model

| Layer | File type | Role | Proof |
|-------|-----------|------|-------|
| Source | .pirtm + pirtm.toml + pirtm.lock | PIRTM source (CNL / tensor calculus notation) | Source cone |
| Content | .av + av.toml + av.lock | Tensor results, addressed by content hash | Content hash |
| Proof | .holo | Attestation that content came from source | Proof transcript + attestation |

Each layer does one thing: address, prove, content. No layer substitutes for another.

## What Adoption Changes

ADR-0001 premise #3 (Receipt Framing) is superseded: `.holo` is no longer "both the packaged runtime and the receipt." `.holo` becomes the proof carrier only; `.av` is the content it certifies.

ADR-0001 premise #1 (Cargo Triple) gains a sibling: `.av` + `av.toml` + `av.lock` mirrors the content track, parallel to `.pirtm` + `pirtm.toml` + `pirtm.lock` for the source track.

`.av.lock` implements a two-layer pin: content hash + associated `.holo` hash, binding content and proof in one lockfile — stronger than `.holo` alone.

## Completion Criteria (binary, tested)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `.av` grammar specified in spec | Spec exists, parses sample `.av` without error |
| 2 | `av.toml` schema declared | Schema parses sample manifest |
| 3 | `av.lock` state machine specified | State machine transitions tested (pre-build/post-build/stale) |
| 4 | MIME type declared | `application/vnd.pirtm.av+...` registered in spec |
| 5 | Verifier path implemented | `pirtm verify --av file.av --proof file.holo` returns derived verdict |
| 6 | Reproducibility proven | Same `.pirtm` → byte-identical `.av` across two builds |
| 7 | Uniqueness claim evidenced | PIRTM result vs closest other-stack equivalent, side by side |
| 8 | Novelty claim evidenced | Novelty stated as claim + test, not asserted description |

## Evidence Standard

Per the plan's thesis: "a specification is a claim, and a test is the evidence." Every criterion above has a binary test with checked-in evidence. Claims #7 and #8 (uniqueness, novelty) are **not** asserted as descriptions — they are stated as claims with accompanying tests.

## Does Not Establish

- The chain's verdict (`NOT_EVALUATED` unchanged — Invariant 3).
- `.holo` can carry non-PIRTM content without PIRTM (true, but outside this architecture's purpose).
- `.av` is unique or novel until criteria #7 and #8 pass.
- The proof layer is a "runtime" without PIRTM — it is a registry without PIRTM, per the existence-vs-purpose distinction.

## References

- ADR-0001 (superseded premise #3; premise #1 extended)
- ADR-0009 (two-audit split — applies to `.av` build vs verify)
- ADR-0012 (verdict taxonomy — `.av` verify verdicts use five-state taxonomy)
- Cross-phase Invariants document
- Phase 0 Format Specification

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 0.1.0 | 2026-12-03 | Initial plan |

---

## Current-chain verdict: `NOT_EVALUATED`

This plan specifies the `.av` adoption; it does not advance the chain's verdict.