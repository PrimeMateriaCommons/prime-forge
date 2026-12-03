# ADR-0039: Transport Frame — Source, Content, Proof, Domain

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0035, ADR-0040, ADR-0041, ADR-0042, PIRTM Transport Adoption Plan

## Context

ADR-0034 established the layer distinction: `.pirtm` (source), `.av` (content), `.holo` (proof). Those are nouns — static layers. The missing piece was the verb: what connects them.

Transport is the verb. It is the process that moves the payload from origin to destination with proof attached. The frame makes the architecture dynamic rather than static:

| Element | Role in transport |
|---------|-------------------|
| `.pirtm` source | The origin's input — what the transport is of |
| `.av` content | The payload — what is transported |
| `.holo` proof | The bill of lading — what certifies the payload is what it claims |
| `.av` domain | The destination address — where the payload is resolved |
| Transport | The process that moves the payload from origin to destination with proof attached |

Shape: DNS → TLS → HTTP body, or IPFS CID → signed manifest → block. Each layer does one thing; transport connects them.

The frame unifies what the layer model described statically into a single process: origin → payload → bill of lading → destination.

## Decision

We adopt the transport frame as the architecture's process model:

- `.pirtm` is the origin — the source that produces the payload
- `.av` is the payload — the tensor results being transported
- `.holo` is the bill of lading — the attestation that certifies the payload
- `.av` domain is the destination address — where the payload is resolved
- Transport is the move — the process connecting origin to destination with proof attached

## Consequences

### Positive

- The three-layer model gains a process; pieces compose because transport connects them.
- The `.av` file spec sharpens: a transport record carrying origin, destination, payload, proof reference (ADR-0040).
- The domain resolution model sharpens: resolve to content, verify with proof (ADR-0042).
- File-type and domain-type claims are one naming regime with two registration tracks (ADR-0040, ADR-0041).

### Negative

- The frame is an argument, not evidence; every claim it enables still needs its track's residuals satisfied (ADR-0040–0024).
- Transport is specified as a frame, not implemented as runtime (implementation is a separate track: the PIRTM Transport Adoption Plan runtime track, `docs/PIRTM-transport-adoption-plan.md`).

### Neutral

- The chain's verdict remains `NOT_EVALUATED` — the transport frame does not advance chain evaluation.

## Compliance with Cross-phase Invariants

| Invariant | How This ADR Addresses It |
|-----------|---------------------------|
| 1. Tests are evidence | Completion criteria in ADR-0040–0024 are binary tests with checked-in evidence |
| 2. Every phase declares residual | See "Does Not Establish" below |
| 3. Chain verdict unchanged | Explicitly stated: transport frame ≠ chain evaluation |
| 4. Four-party structure | Unchanged; transport framing does not modify auditor structure |
| 5. Tool is not proof | Two-audit split (ADR-0009) applies to `.av` build vs verify |
| 6. Not-established list preserved | Explicitly enumerated below |
| 7. No template advance | Transport frame is separate from template P1–P11 preconditions |

## Does Not Establish

- Transport is implemented (the frame is specified; runtime implementation is tracked separately under `docs/PIRTM-transport-adoption-plan.md`).
- The `.av` domain is resolvable (domain-type track, governance deliverable).
- The file-type and domain-type tracks are one registration process (they are two tracks per ADR-0040/0023).

## References

- ADR-0034 — Layer Distinction
- ADR-0035 — `.av` Grammar Specification
- ADR-0040 — `.av` Transport Record File Type
- ADR-0041 — `.av` Domain Type
- ADR-0042 — Resolution Model: Resolve to Content, Verify with Proof
- PIRTM Transport Adoption Plan — `docs/PIRTM-transport-adoption-plan.md`

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial transport frame decision |

---