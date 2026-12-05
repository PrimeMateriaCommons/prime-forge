# ADR-0036: `av.toml` Schema and `av.lock` State Machine

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0035, ADR-0006 (lockfile precedent), ADR-0008 (version policy precedent)

## Context

ADR-0006 established the three-state lockfile machine (`pre-build` / `post-build` / `stale`) and canonical serialization. ADR-0008 established testable breaking/additive/patch version classes. `.av.toml` and `.av.lock` mirror those patterns for the content track.

## Decision

### `av.toml` — human-authored manifest

```toml
[content]
name = "example-content"
version = "1.0.0"
source = "example.pirtm"

[cone]
admitted = ["Quot.sound", "propext"]

[governance]
owner = "governance/owner-manifest.json"
review_procedure = "G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1"

[build]
toolchain = "pirtm-toolchain-v1"
lockfile = "av.lock"
```

### `av.lock` — generated, content-addressed lockfile

The lockfile implements the three-state machine (`pre-build` / `post-build` / `stale`):

| State | Meaning | Transition |
|-------|---------|------------|
| `pre-build` | Lockfile declares intent; content not yet built | `pirtm build` → `post-build` |
| `post-build` | Content built; hashes pinned | source or holo edit → `stale` |
| `stale` | Lockfile disagrees with source or proof | `pirtm lock` → `pre-build` |

The lockfile pins two hashes in a **two-layer pin**:
- `content_hash` — SHA-256 of the canonical `.av` content bytes.
- `holo_hash` — SHA-256 of the associated `.holo` proof carrier.

A `.av.lock` that disagrees with either hash is `Malformed`.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 2 | `av.toml` schema declared | Schema parses a sample manifest without error |
| 3 | `av.lock` state machine specified | State machine transitions tested: pre-build→post-build→stale→pre-build |

## Does Not Establish

- `av.lock` is complete for all governance properties (governance extension is a declared residual).
- The two-layer pin prevents all forms of content-proof mismatch (it pins hashes; it does not verify the semantic relationship between content and proof).

## References

- ADR-0006 — lockfile state machine precedent
- ADR-0008 — version policy precedent
- ADR-0034 — layer distinction and two-layer pin
- ADR-0035 — `.av` grammar

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial `av.toml` schema and `av.lock` state machine |

---