# PIRTM Transport Adoption Plan

**Status:** Draft — awaiting review  
**Date:** 2026-12-03  
**Repository:** /run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/  
**Series:** ADR-0039 through ADR-0042 (artifact-family subdirectory)  
**Builds on:** ADR-0034 (Layer Distinction), PIRTM .av Adoption Plan

## Core Claim

Architectural Vectors (`.av`) is proposed as the **content-transport layer** of the architecture:

- A **transport record** file type (`.av` + `av.toml` + `av.lock`) carrying origin, destination, payload, and proof reference
- A **domain type** (`.av`) for addressing PIRTM content
- A **resolution model** that resolves to content and verifies with proof

The claim is recorded as **proposed**, with the file-type residuals in the tooling track and the domain-type residuals in a governance track. The claim becomes earned when both tracks' residuals are satisfied.

## Transport Frame

The layer model (source / content / proof) was static. Transport makes it dynamic:

| Element | Role in transport |
|---------|-------------------|
| `.pirtm` source | The origin's input — what the transport is of |
| `.av` content | The payload — what is transported |
| `.holo` proof | The bill of lading — what certifies the payload is what it claims |
| `.av` domain | The destination address — where the payload is resolved |
| Transport | The process that moves the payload from origin to destination with proof attached |

Shape: DNS → TLS → HTTP body, or IPFS CID → signed manifest → block. Each layer does one thing; transport connects them.

The `.av` file becomes a **transport record**, not just a content container:

| Field | What it carries |
|-------|-----------------|
| Origin | Source hash (the `.pirtm` family's pin) |
| Destination | Content's address (the hash or the `.av` domain) |
| Payload | The tensor results |
| Proof reference | The `.holo`'s hash, or the `.holo` itself |

A `.av` file carrying only the payload is a content container with a name that promises more than it delivers.

## Resolution Model

`something.av` resolves to content, verified with proof:

1. **Resolve**: the domain resolves to the `.av` content's address (the payload's location)
2. **Verify**: the `.holo` proves the content is what it claims — the content whose hash matches the origin field in the `.av` file

Three fields, one verification path: origin + destination + proof reference.

## Dual Claim: One Naming Regime, Two Registration Tracks

The file-type claim and the domain-type claim are conceptually one naming regime but operationally two registration tracks:

| Track | What is registered | Authority | Process | Completion criteria |
|-------|-------------------|-----------|---------|---------------------|
| File-type | `.av` extension + MIME type | IANA media types / file-extension convention | Spec + MIME declaration + verifier path | ADR-0040 criteria 1–4 |
| Domain-type | `.av` gTLD or territory domain | ICANN gTLD process / territory sponsorship | Governance action + registry operator + resolution semantics | ADR-0041 criteria 1–4 |

The transport frame connects the two tracks; it does not collapse them. Neither is a tooling-track deliverable for the other.

## Completion Criteria (binary, tested)

| ID | Track | Criterion | Test |
|----|-------|-----------|------|
| 1 | File-type | `.av` transport record format specified | Spec parses a sample transport record without error |
| 2 | File-type | `av.toml` schema declares origin/destination fields | Schema parses a sample manifest |
| 3 | File-type | `av.lock` pins origin hash + holo hash | Lockfile two-layer pin tested |
| 4 | File-type | MIME type declared | `application/vnd.architectural-vectors+...` registered in spec |
| 5 | File-type | Verifier path implemented | `pirtm verify --av file.av --proof file.holo` returns derived verdict |
| 6 | File-type | Reproducibility proven | Same source → byte-identical `.av` transport record |
| 7 | Domain-type | Registration path specified | gTLD application or territory sponsorship documented |
| 8 | Domain-type | Registry operator named | Operator entity and responsibilities declared |
| 9 | Domain-type | Resolution semantics specified | Two-step resolve-then-verify documented |
| 10 | Domain-type | Resolver interoperability story | Consumer verification path documented |

## Evidence Standard

Per the plan's thesis: "a specification is a claim, and a test is the evidence." Every criterion has a binary test with checked-in evidence. The transport frame is the argument; the two tracks are the evidence.

## Does Not Establish

- The chain's verdict (`NOT_EVALUATED` unchanged — Invariant 3).
- `.av` is actually unique or novel (carried over from ADR-0038; declared residuals).
- The domain-type track is implemented (it is a governance track deliverable, not tooling).
- The `.av` domain is actually resolvable (requires ICANN/territory action).
- Transport is implemented as runtime (this plan specifies the frame; implementation is a separate track).

## References

- ADR-0034 — Layer Distinction (`.av` content layer, `.holo` proof layer)
- ADR-0035 — `.av` Grammar Specification
- ADR-0036 — `av.toml` Schema and `av.lock` State Machine
- ADR-0037 — `.av` Verifier Path and Reproducibility Test
- ADR-0038 — `.av` Uniqueness and Novelty Claims as Evidence
- PIRTM .av Adoption Plan — `docs/PIRTM-av-adoption-plan.md`
- Cross-phase Invariants document

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 0.1.0 | 2026-12-03 | Initial plan |

---

## Current-chain verdict: `NOT_EVALUATED`

This plan specifies the transport frame; it does not advance the chain's verdict.