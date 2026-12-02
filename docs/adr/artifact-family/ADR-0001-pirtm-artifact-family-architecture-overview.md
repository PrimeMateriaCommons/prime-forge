# ADR-0001: PIRTM Artifact Family Architecture Overview

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0002 through ADR-0015, Cross-phase Invariants, Phase 0 Format Specification

## Context

The PIRTM (PIRTM Intermediate Representation for Theorem Machinery) artifact family requires a production-grade implementation that integrates with the PRIME chain while maintaining strict architectural boundaries. The Cross-phase Invariants document establishes seven constitutional invariants that must be audited, not merely declared. The Phase 0 Format Specification identifies structural problems in format authority, grammar decisions, container security posture, schema validation, lockfile state management, and version policy.

The artifact family consists of:
- `.pirtm` — source files with controlled grammar
- `pirtm.toml` — human-authored manifest declaring project, cone, governance, build, dependencies
- `pirtm.lock` — generated, content-addressed lockfile with toolchain pins and artifact attestation
- `.holo` / `.pholo` — packaged runtime artifact containing compiled code, proof transcript, and attestation

## Decision

We adopt the following architectural premises as the foundation for all subsequent ADRs:

1. **Cargo Triple Analogy**: `.pirtm` + `pirtm.toml` + `pirtm.lock` mirrors `src/` + `Cargo.toml` + `Cargo.lock`. The manifest is human-authored; the lockfile is generated; the artifact is compiled.

2. **Cone-Carrier Architecture**: The admitted cone is declared in `pirtm.toml` (`[cone].admitted`); the resolved cone root hash is pinned in `pirtm.lock`. A manifest cone edit is a protected operation requiring governance record. A lockfile that disagrees with the manifest is `Malformed`.

3. **Receipt Framing**: `.holo` is both the packaged runtime and the receipt — it contains the compiled runtime, the proof transcript, and the attestation. `.pholo` is reserved for the case where PIRTM content requires a container structure a standard `.holo` reader cannot parse.

4. **Reproducible Builds**: Identical inputs (source + manifest + lockfile + toolchain pin) produce byte-identical artifacts. This is the lockfile's reason for existing.

5. **Fail-Closed Defaults**: Missing cone declaration → refuse to build. Missing lockfile → refuse to build (except `pirtm lock` mode). Malformed input → `Malformed` verdict, not best-effort parse.

6. **Two-Audit Split**: The tool's exit code ("build succeeded") is separate from the verifier's verdict ("lockfile valid, artifact reproducible, cone within admitted"). Both must be reported.

7. **Auditor Independence**: The tool that generates the artifact must not be modifiable by the parties that verify it. LexLean and PrismPM remain external auditors; they read `pirtm.lock` and the artifact, but they do not modify the tool.

## Consequences

### Positive
- Clear separation of concerns between tooling track (PIRTM toolchain) and trust track (LexLean/PrismPM/chain verification)
- Reproducibility is a testable property, not a claim
- Security posture is explicit in container format decision
- Governance boundaries are defined for protected operations

### Negative
- Requires disciplined implementation: every phase must produce test evidence, not descriptions
- Retrospective-normative Phase 0 means existing prototypes must be revised to conform
- Two-audit split doubles verification surface area

### Neutral
- The chain's verdict remains `NOT_EVALUATED` — completing PIRTM tooling does not advance the chain's evaluation
- Four-party structure (PRIME tool, LexLean, PrismPM, Qortara) must be continuously preserved via configuration, not code assertion

## Compliance with Cross-phase Invariants

| Invariant | How This ADR Addresses It |
|-----------|---------------------------|
| 1. Tests are evidence | All completion criteria in subsequent ADRs are binary tests with checked-in evidence |
| 2. Every phase declares residual | Each ADR includes explicit "Does Not Establish" section |
| 3. Chain verdict unchanged | Explicitly stated: PIRTM tooling ≠ chain evaluation |
| 4. Four-party structure | Defined as configuration property with access controls |
| 5. Tool is not proof | Two-audit split is architectural premise #6 |
| 6. Not-established list preserved | Explicitly enumerated in each ADR |
| 7. No template advance | PIRTM preconditions (Q1–Q12) are separate from template P1–P11 |

## References

- Cross-phase Invariants document (constitutional invariants)
- Phase 0 Format Specification (structural problems A–E)
- Template cone-carrier architecture (README cone declaration, P9, P11)