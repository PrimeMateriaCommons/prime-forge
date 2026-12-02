# ADR-0009: Two-Audit Split (Build vs Verify)

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0004, ADR-0006, Phase 0 Format Specification, Cross-phase Invariant 5

## Context

Cross-phase Invariant 5 states: "The tool is not the proof." The toolchain verifies that the artifact matches the manifest and the lockfile. It does not prove the artifact's runtime is correct; that is the chain's verification (LexLean/PrismPM).

Phase 0 Structural Problem F identifies that Invariant 5 is load-bearing but underspecified: what does "the tool's verdict" mean? P4's two-audit report has sub-verdicts and an overall verdict. The invariant does not say what `verified` means. If `verified` means "the artifact matches the lockfile," the invariant holds. If `verified` is read as "the artifact is correct," the invariant is violated by the reader's interpretation.

## Decision

We enforce a strict **two-audit split** with explicitly specified verdict meanings.

### Audit 1: Build (`pirtm build`)

**Scope**: Compilation correctness — did the source compile to an artifact matching the lockfile?

**Exit Codes**:
- `0` — Build succeeded, artifact emitted, lockfile updated with attestation
- `1` — Validation failure (schema, cone, lockfile drift) — typed refusal
- `2` — Compilation failure — typed refusal
- `3` — Cone violation — `P3-REFUSAL-CONE-VIOLATION`
- `4` — Internal error — bug report

**What Build Does NOT Claim**:
- Artifact runtime correctness
- Proof validity (that's LexLean/Lean kernel)
- Security properties

### Audit 2: Verify (`pirtm verify`)

**Scope**: Artifact integrity — does the artifact match its receipt?

**Input**: Artifact (`.holo`/`.pholo`) + `pirtm.lock`

**Sub-verdicts** (all must be true for `verified`):

| Sub-verdict | Check | Meaning |
|-------------|-------|---------|
| `artifact_readable` | Container parses, sections identified | Format is well-formed |
| `body_digest_match` | Computed body digest = lockfile `body_digest` | Runtime payload unchanged |
| `artifact_blake3_match` | Computed BLAKE3 = lockfile `artifact_blake3` | Entire artifact unchanged |
| `cone_matches_admitted` | Actual cone (from `#print axioms`) ⊆ declared cone | No unauthorized axioms |
| `attestation_valid` | Attestation signature verifies, timestamps valid | Receipt is authentic |

**Overall Verdicts**:

| Verdict | Condition | Meaning |
|---------|-----------|---------|
| `verified` | All 5 sub-verdicts true | Artifact matches receipt; cone within admitted |
| `partial` | `artifact_readable` + subset of others true | Some checks pass; artifact may be damaged |
| `failed` | Any sub-verdict false with typed refusal | Artifact does not match receipt |

**Critical**: `cone_matches_admitted` uses the **actual elaborated cone** (from Lean `#print axioms` on the built artifact), not the declared cone. This is the differential check that catches cone violations the build might miss.

### Verdict Meaning Specification (Required by Invariant 5)

| Verdict | Means | Does NOT Mean |
|---------|-------|---------------|
| `build: 0` | Compilation succeeded; artifact emitted; lockfile consistent | Artifact is correct; proofs are valid; runtime is safe |
| `verify: verified` | Artifact bytes match lockfile; cone ⊆ admitted; attestation valid | Artifact runtime is correct; proofs are valid; no bugs in artifact |
| `verify: partial` | Some integrity checks pass; others fail | Artifact is "mostly OK" — treat as failed for trust decisions |
| `verify: failed` | Artifact does not match its receipt | Build was malicious; treat as compromised |

### Reporting Format

Both audits produce **machine-readable JSON** and **human-readable Markdown**:

```json
{
  "tool": "pirtm",
  "version": "0.3.0",
  "audit": "build",
  "exit_code": 0,
  "artifact": "project.holo",
  "lockfile": "pirtm.lock",
  "timestamp": "2026-11-30T17:00:00Z",
  "sub_verdicts": null
}
```

```json
{
  "tool": "pirtm",
  "version": "0.3.0",
  "audit": "verify",
  "verdict": "verified",
  "artifact": "project.holo",
  "lockfile": "pirtm.lock",
  "timestamp": "2026-11-30T17:00:00Z",
  "sub_verdicts": {
    "artifact_readable": true,
    "body_digest_match": true,
    "artifact_blake3_match": true,
    "cone_matches_admitted": true,
    "attestation_valid": true
  }
}
```

### Consumer Responsibility

The **consumer** (chain, deployment, user) must:
1. Run `pirtm verify` independently (not trust `pirtm build` exit code)
2. Check `verify.verdict == "verified"` before trusting artifact
3. Understand that `verified` ≠ runtime correctness (that's chain verification)
4. Feed `pirtm.lock` + artifact to LexLean/PrismPM for chain verification

## Consequences

### Positive
- Clear separation: build = compilation; verify = integrity
- Verdict meanings are explicit and documented
- Consumer cannot confuse build success with artifact trustworthiness
- Chain verification (LexLean/PrismPM) consumes `pirtm.lock` + artifact, not build exit code

### Negative
- Two commands required for full assurance
- `cone_matches_admitted` requires Lean environment for `#print axioms` (heavy dependency for verify)
- `partial` verdict is dangerous if misinterpreted — must be treated as failed

### Neutral
- Build exit code `0` + Verify `verified` = minimum bar for artifact acceptance
- Verify can be run by anyone with artifact + lockfile (no source needed)
- Attestation validity includes timestamp checks (replay protection)

## Compliance with Cross-phase Invariants

| Invariant | Compliance |
|-----------|------------|
| 5. Tool is not proof | Explicit: build ≠ verify; verify ≠ chain verification; verdict meanings specified |

## Does Not Establish

- That the artifact's runtime is correct (chain verification scope)
- That the proofs are valid (Lean kernel / LexLean scope)
- That the artifact is safe to execute (consumer responsibility)
- That the two-audit split is sufficient for all threat models (threat model scope)

## References

- Cross-phase Invariant 5: The tool is not the proof
- Phase 0 Format Specification: Structural Problem F (Invariant 5 Underspecified)
- ADR-0004: Container format affects `artifact_readable` and `artifact_type`
- ADR-0006: Lockfile provides `body_digest`, `artifact_blake3`, `artifact_type`
- P3.3: Build refuses cone violations
- P4.3/P4.4: Verify sub-verdicts tested