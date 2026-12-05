# ADR-0042: Resolution Model — Resolve to Content, Verify with Proof

**Status:** Accepted (documented — criteria satisfied by existing `prime-av-transport` behavior that predates this ADR; no new code)  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0039, ADR-0040, ADR-0041, ADR-0012 (verdict taxonomy)

## Context

If `something.av` is a destination, what does it resolve to? The transport frame (ADR-0039) gives a clean answer:

> Resolve to content, verify with proof.

The domain resolves to the `.av` content (the payload's address), and the `.holo` proves the content is what it claims. This is the DNS → TLS shape: DNS resolves to an IP, TLS proves the server is who it claims. Same two-step: address, then proof.

## Decision

We adopt the two-step resolution model:

### Step 1 — Resolve

The `.av` domain resolves to the `.av` content's address (the payload's location). The resolution yields the content hash from the `.av` file's `destination` field.

### Step 2 — Verify

The `.holo` proof carrier proves the content is what it claims: the content whose hash matches the `origin` field in the `.av` file, attested by the `.holo`'s proof transcript.

## Verification Path

Three fields, one verification path:

| Field | Role in verification |
|-------|---------------------|
| `origin` | Source hash — traceability back to the `.pirtm` family pin |
| `destination` | Content address — where the payload is resolved |
| `proof_reference` | The `.holo`'s hash — the proof that content matches origin |

A consumer resolves `something.av` to its content, then verifies that the `.holo` attests the content came from the source named in `origin`. The verdict is derived (computed by the judge), not asserted — consistent with the phase7-verify standard (ADR-0012 verdict taxonomy).

## Evidence: criteria-to-tests mapping

ADR-0042's criteria are satisfied by `prime-av-transport` behavior that predates this ADR. The ADR documents existing behavior rather than specifying new work. The 3 tests in `crates/prime-av-transport/src/lib.rs` were written for ADR-0039's frame and exercise the verify half; they incidentally cover both ADRs' criteria.

| Criterion | Test that exercises it | What the test checks |
|-----------|----------------------|----------------------|
| 1 (resolution semantics: two-step resolve-then-verify documented) | `rejects_origin_payload_and_proof_mismatches` | `verify_against_av` rejects origin, payload, and proof mismatches — the verify step's three-field check |
| 2 (resolver interoperability: consumer verification path documented) | `constructs_and_verifies_valid_transport_frame` | `verify_against_av` accepts a valid frame and returns `TransportVerdict { content_hash, origin_hash, holo_hash }` + `verify_lockfile` enforces `PostBuild` state |

### Resolve vs. verify

`verify_against_av` is the **verify** half: it takes content (payload) and proof (holo hash) and confirms the proof certifies the content against the origin. It does **not** take an address and find content — that is the **resolve** half, which is ADR-0041's domain-type scope (address → content lookup). The resolve half is not implemented in `prime-av-transport`; it is the next ADR's deliverable.

### Status label

This ADR is `documented` (records behavior the crate already had), not `specified-and-implemented` (criteria drove new work). The distinction matters for phase tracking: a documented ADR is a retrospective, not a phase criterion.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | Resolution semantics specified | Two-step resolve-then-verify documented |
| 2 | Resolver interoperability story | Consumer verification path documented |

## Consequences

### Positive

- The resolution model is implementable by a resolver: two deterministic steps.
- A consumer can verify independently: content at `destination` is verified by `proof_reference`, traced to `origin`.

### Negative

- The resolver itself is not specified here (implementation is a separate track).
- The `.holo` proof carrier's internal structure is assumed valid (verification of `.holo` internals is ADR-0037's verifier path).

## Does Not Establish

- The `.av` domain is actually resolvable (requires resolver deployment).
- The resolver correctly implements the two-step model (implementation correctness is tested separately).
- The `.holo` proof is valid for all content (`.holo` verification is ADR-0037).

## References

- ADR-0039 — Transport Frame
- ADR-0040 — `.av` Transport Record File Type
- ADR-0041 — `.av` Domain Type
- ADR-0012 — Verdict Taxonomy
- ADR-0037 — `.av` Verifier Path and Reproducibility Test

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial resolution model decision |

---