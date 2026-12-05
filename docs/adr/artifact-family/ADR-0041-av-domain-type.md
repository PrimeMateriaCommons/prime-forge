# ADR-0041: `.av` Domain Type — Governance Track

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0039, ADR-0040, ADR-0042

## Context

The transport frame (ADR-0039) names `.av` as the destination address domain. Registering a domain type is not a file-extension convention; it is a governance action with a registry operator and resolution semantics. The file-type track and the domain-type track are conceptually one naming regime but operationally two registration processes:

| Track | What is registered | Authority | Process |
|-------|-------------------|-----------|---------|
| File-type | `.av` extension + MIME type | IANA media types / file-extension convention | Spec + MIME declaration + verifier path (ADR-0040) |
| Domain-type | `.av` gTLD or territory domain | ICANN gTLD process / territory sponsorship | Governance action + registry operator + resolution semantics (this ADR) |

The transport frame connects the two tracks; it does not collapse them.

## Decision

We adopt `.av` as a domain type for addressing PIRTM content, registered through:

- **Registration path**: gTLD application (ICANN) or territory sponsorship, as applicable
- **Registry operator**: a named operator entity with declared responsibilities
- **Resolution semantics**: the two-step model defined in ADR-0042 — resolve to content, verify with proof

The domain-type track is a governance track deliverable, parallel to the trust track. It is not a tooling-track deliverable.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | Registration path specified | gTLD application or territory sponsorship documented |
| 2 | Registry operator named | Operator entity and responsibilities declared |
| 3 | Resolution semantics specified | Two-step resolve-then-verify documented (ADR-0042) |
| 4 | Resolver interoperability story | Consumer verification path documented |

## Consequences

### Positive

- The dual claim (file type + domain) is explicitly one naming regime with two tracks, preventing the error of treating them as one process.
- The domain is treated as a governance action, which matches the architecture's four-party structure (PRIME tool, LexLean, PrismPM, Qortara).

### Negative

- The domain-type track depends on external authorities (ICANN / territory) whose timelines and requirements are outside this architecture's control.
- Registration success is not guaranteed by this ADR; it declares the path, not the outcome.

## Does Not Establish

- The `.av` domain is actually registered (depends on external authority).
- The `.av` domain is actually resolvable (requires resolver implementation and deployment).
- The registry operator is empowered (declaration is not delegation).

## References

- ADR-0039 — Transport Frame
- ADR-0040 — `.av` Transport Record File Type
- ADR-0042 — Resolution Model: Resolve to Content, Verify with Proof

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial domain-type decision |

---