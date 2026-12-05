# ADR-0055: `content_hash` Semantics — Canonical Content Bytes

**Status:** Proposed  
**Date:** 2026-12-04  
**Supersedes:** None  
**Related:** ADR-0035 (`.av` header), ADR-0036 (`av.lock` attestation), ADR-0038 (named residual), ADR-0054 (`pirtm build` hashes), ADR-0040 (origin/destination mapping)

## Context

ADR-0035's `.av` header defines `content_hash` as "SHA-256 of canonical content bytes" but never states **which bytes**. ADR-0038 names this as a residual:

> `content_hash` semantics are unspecified: ADR-0035's header defines `content_hash` as a 64-hex field but does not state what bytes it hashes (tensor block only? composite of header+tensors+meta?). If it hashes only the tensor block, the content-address claim is strong; if composite, the destination field's meaning is weaker.

Empirically, the checked-in `docs/adr/artifact-family/corpus/av/positive/reference.av` header carries:

```
content_hash = ced56822c9d903538dd01523d781a41ec601c9c2f942a286d8fd3adbcacbb11d
```

But:
- whole-file SHA-256 = `c641dc120ecb31ba96426bf2021f9eeb9ed4352c1f919fa3555193838c01a3e2`
- tensor-block-only SHA-256 = `0532f8b3796f580f0eacfb6f5f9fd615540ed72a379b62658d4a201271e00082`

None match the header value, so the header `content_hash` is currently **unverifiable** against any defined byte range. This blocks criterion 6 (reproducibility) and the verifier path (criterion 5): `verify_av` recomputes `content_hash` from `.av` bytes and compares to `av.lock`, but without a canonical byte range the comparison has no defined meaning.

## Decision

We pin `content_hash` semantics to the **canonical serialization of the tensor block only**:

```
content_hash = SHA-256( canonical_bytes( tensor_block ) )
```

The tensor block is the section between the `tensors:` header line and the `meta:` header line (exclusive of both section markers), serialized with the exact bytes as they appear in the `.av` file (canonical form: the section's raw bytes, no re-serialization). Rationale:

- **Strong content-address claim**: hashing only the tensor block makes `content_hash` a pure function of the payload, independent of header/metadata/trailer noise (timestamps, provenance strings). Two `.av` files with identical tensor blocks but different timestamps share the same `content_hash`.
- **`destination` mapping (ADR-0040)**: `content_hash` is the content's address / `destination`. An address should identify the payload, not the envelope.
- **`source_pirtm_hash` and `holo_hash` already carry the other two pins** (source traceability and proof binding), so `content_hash` does not need to be composite.

We add a corpus test in `crates/prime-av-parser/tests/content_hash.rs` that parses `reference.av`, extracts the tensor-block bytes, computes SHA-256, and asserts it equals the header's `content_hash` field (`ced568…`). Until that test passes, the checked-in `reference.av` header value must be regenerated to match the pinned semantics (or the semantics adjusted to match a verified byte range — this ADR selects tensor-block-only and requires the corpus to conform).

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `content_hash` = SHA-256 of canonical tensor-block bytes | `content_hash.rs` asserts header value equals SHA-256 of `reference.av` tensor-block bytes |
| 2 | `pirtm build` (ADR-0054) computes `content_hash` over the same byte range | `reproducibility_av.rs` (ADR-0054) builds twice and asserts identical `content_hash` in both outputs |
| 3 | `pirtm verify --av` (ADR-0037) recomputes `content_hash` over the same byte range | `verify_av.rs` extended: recompute over tensor-block bytes, compare to `av.lock` |

## Consequences

### Positive
- `content_hash` is now a defined, testable property; criterion 6 and criterion 5 comparisons have meaning.
- Content-addressing is stable under header/metadata edits (timestamps, provenance), which is desirable for an address.

### Negative
- `content_hash` no longer covers the header, metadata, or trailer; edits to those sections do not change `content_hash`. Integrity of the whole file is the verifier's job (criterion 5 compares `holo_hash` and lockfile state separately).
- The checked-in `reference.av` header `content_hash` must be regenerated to equal SHA-256 of its tensor-block bytes (`0532f8…` per current measurement), or the corpus regenerated. This is a one-time data fix, not a semantic change.

### Neutral
- `source_pirtm_hash` (SHA-256 of `.pirtm` source bytes) and `holo_hash` (SHA-256 of `.holo` bytes) semantics are unchanged and already whole-file hashes of their respective artifacts.

## Does Not Establish
- That the tensor block is the "right" canonicalization for all PIRTM tensor operations (completeness residual).
- That `content_hash` prevents all content-proof mismatch (the two-layer pin with `holo_hash` in `av.lock` is the binding mechanism; `content_hash` is the address half).

## References
- ADR-0035 — `.av` header and `content_hash` field
- ADR-0036 — `av.lock` attestation section (`content_hash`, `holo_hash`)
- ADR-0038 — named residual (`content_hash` semantics unspecified)
- ADR-0040 — `content_hash` = `destination` mapping
- ADR-0054 — `pirtm build` computes `content_hash`

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-04 | Pinned `content_hash` = SHA-256 of canonical tensor-block bytes; corpus test required |
