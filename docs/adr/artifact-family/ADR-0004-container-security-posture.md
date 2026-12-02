# ADR-0004: Container Security Posture (.holo vs .pholo)

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0009, Phase 0 Format Specification (Structural Problem B)

## Context

The `.holo`/`.pholo` container decision is framed as a binary format choice, but the Phase 0 Format Specification identifies it as a **security posture decision** with asymmetric consequences:

- **Additive `.holo`**: PIRTM sections are additive to standard `.holo`; standard readers ignore unknown sections; artifact is both displayable by standard tools and executable by PIRTM tools. Risk: polyglot artifact where standard reader's ignorance of PIRTM section is a parser-divergence attack surface.
- **Distinct `.pholo`**: Standard readers reject the artifact; PIRTM readers consume it; artifact is clearly a PIRTM artifact. Cost: new format with own reader, version policy, compatibility matrix, trust story; cannot pass through standard pipelines.

The choice determines the trust boundary and must be tested against the actual `.holo` reader behavior.

## Decision

We adopt **additive `.holo` with explicit polyglot posture** as the default, with `.pholo` reserved for escalation.

### Security Posture: Polyglot by Design

The artifact is simultaneously a standard image and a PIRTM runtime. The standard reader's ignorance of the PIRTM section is **accepted as a parser-divergence property**. This means:

1. **Trust boundary**: Consumers must distrust the standard reader for PIRTM artifacts — the standard reader displays the image but does not validate the PIRTM payload
2. **Verification requirement**: PIRTM verification (`pirtm verify`) is mandatory for any consumer relying on the PIRTM payload
3. **Attack surface acknowledgment**: The polyglot property is documented as a known attack surface, not an accident

### Escalation to `.pholo`

`.pholo` is used **only when**:
- PIRTM content requires container structure that a standard `.holo` reader cannot parse (e.g., nested sections, non-standard encoding)
- The additive approach would violate `.holo` format invariants
- A security review determines the polyglot risk is unacceptable for a specific deployment

### Mandatory Test (P0.4 Requirement)

The decision **must be tested against the actual `.holo` reader**:

```
Test: A `.holo` with PIRTM-specific sections, run through the standard reader
Expected: Standard reader succeeds, ignores unknown sections, displays standard content
If standard reader errors on unknown sections → .pholo is forced
```

The test result is recorded in the Phase 0 record.

### Artifact Type Field

Every `.holo`/`.pholo` artifact carries `artifact_type` in its attestation:
- `artifact_type: holo` — additive, polyglot
- `artifact_type: pholo` — distinct, single-format

The verifier (`pirtm verify`) distinguishes these and reports `artifact_type` in its verdict.

## Consequences

### Positive
- Artifacts travel through standard pipelines (CI, registries, deployment tools)
- Single default format reduces tooling complexity
- Explicit posture makes trust boundary auditable
- Escalation path exists for high-security contexts

### Negative
- Polyglot attack surface is real and must be communicated to consumers
- Standard reader ignorance means PIRTM payload can be stripped/ignored without detection by standard tools
- `.pholo` escalation creates format fragmentation

### Neutral
- The posture is a **configuration property**, not a code property — it can be changed per-deployment via policy
- Verification is mandatory regardless of artifact type (two-audit split, ADR-0009)
- Version policy (ADR-0008) applies to both formats

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.4 | Decision recorded with security posture + tested against actual `.holo` reader |

## Does Not Establish

- That the `.holo` reader tolerates PIRTM sections (tested in P0.4, not established as universal truth)
- That the polyglot posture is appropriate for all deployments (deployment-specific risk decision)
- That `.pholo` format is fully specified (only reserved; specified on demand)

## References

- Phase 0 Format Specification: Structural Problem B (Container Decision is Security Posture)
- ADR-0001: Receipt framing premise
- ADR-0009: Two-audit split (verification mandatory regardless of container)
- Cross-phase Invariant 4: Four-party structure preserved (Qortara governance applies to posture changes)