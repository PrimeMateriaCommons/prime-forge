# ADR-0037: `.av` Verifier Path and Reproducibility Test

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0035, ADR-0036, ADR-0009 (two-audit split), ADR-0012 (verdict taxonomy)

## Context

The `.av` content layer requires a verifier path: `pirtm verify` must be able to read `.av` content and confirm that the associated `.holo` proves it, with the verdict derived (per the phase7-verify standard, not asserted). It also requires a reproducibility test: the same `.pirtm` source, compiled to `.av`, produces byte-identical content.

## Decision

### Verifier path

`pirtm verify --av file.av --proof file.holo` performs:

1. Recompute `content_hash` from `.av` bytes; compare to `av.lock`'s pinned `content_hash`. Mismatch → `Malformed`.
2. Recompute `holo_hash` from `.holo` bytes; compare to `av.lock`'s pinned `holo_hash`. Mismatch → `Malformed`.
3. Verify the `.holo` proof transcript attests that this `content_hash` came from the `source_hash` recorded in `.av`. Failure → `Invalid`.
4. Return a derived verdict in the five-state taxonomy (ADR-0012): `Absent`, `Claimed`, `Witnessed`, `Impassable`, or `Malformed`. The verdict is never hardcoded; it is computed by the judge.

The tool that builds `.av` and the judge that verifies it are separate code paths (two-audit split, ADR-0009). The judge is not required to be an independent auditor — that is a declared residual (see below).

### Reproducibility test

The same `.pirtm` source, manifest, lockfile, and toolchain pin, compiled twice, produces byte-identical `.av` content. This is the lockfile's reason for existing on the content track (mirroring ADR-0001 premise #4).

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 5 | Verifier path implemented | `pirtm verify --av file.av --proof file.holo` returns a derived verdict |
| 6 | Reproducibility proven | Same `.pirtm` → byte-identical `.av` across two builds |

## Consequences

### Positive

- Content and proof are verified together: the two-layer pin in `av.lock` is checked atomically.
- The verdict is derived, not asserted — consistent with the fix report's standard ("the report is correct when the headline is earned, not asserted").

### Negative

- The verifier judge is not established as an independent auditor (residual; see ADR-0034 consequence).
- Reproducibility is tested for the initial tensor block set only; completeness is a declared residual.

## Does Not Establish

- The verifier is independent of the builder (trust model is a declared residual).
- `.av` reproducibility holds for all PIRTM tensor operations (completeness is a declared residual).

## References

- ADR-0009 — two-audit split
- ADR-0012 — verdict taxonomy
- ADR-0034 — layer distinction, existence-vs-purpose distinction
- ADR-0035 — `.av` grammar
- ADR-0036 — `av.lock` two-layer pin

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial verifier path and reproducibility test |

---