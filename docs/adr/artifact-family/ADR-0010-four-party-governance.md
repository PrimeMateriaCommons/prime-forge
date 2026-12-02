# ADR-0010: Four-Party Governance Structure

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0004, ADR-0007, ADR-0009, Cross-phase Invariant 4, Phase 0 Format Specification (Structural Problem E)

## Context

Cross-phase Invariant 4 states: "The four-party structure is preserved." The four parties are:
1. **PRIME** — the tool (`pirtm` CLI, build pipeline)
2. **LexLean** — external auditor (Lean verification)
3. **PrismPM** — external auditor (Prism package verification)
4. **Qortara** — governance (protected operations, policy)

Phase 0 Structural Problem E identifies that the four-party structure is **organizational**, not technological. Whether it is preserved depends on repository permissions, signing keys, branch protection, and governance rules — not code properties. The P8.5 auditor-independence test tests configuration at one moment; the invariant claims continuous preservation.

## Decision

We define the four-party structure as a **configuration property** with documented access controls, continuous testing, and modification detection.

### Party Roles and Responsibilities

| Party | Role | Artifacts They Control | Artifacts They Verify |
|-------|------|------------------------|----------------------|
| **PRIME** | Tool operator | `pirtm` source, `pirtm.toml` schema, build pipeline | Build exit code, lockfile generation |
| **LexLean** | External auditor (Lean) | Lean kernel, `prime-kernel`, Lean proof transcripts | `cone_matches_admitted`, `#print axioms`, Lean kernel soundness |
| **PrismPM** | External auditor (Prism) | Prism kernel, `.holo` verification logic | `artifact_readable`, `attestation_valid`, Prism proof validity |
| **Qortara** | Governance | Protected operation policies, signing keys, branch protection | Governance records, access control compliance |

### Protected Operations (Require Qortara Governance Record)

| Operation | Governance Record Required | Parties Involved |
|-----------|---------------------------|------------------|
| Manifest cone edit (`[cone].admitted` change) | Yes — signed by Qortara | PRIME proposes, Qortara authorizes, LexLean/PrismPM audit |
| Lockfile regeneration (without source change) | Yes — signed by Qortara | PRIME proposes, Qortara authorizes |
| Container format posture change (`.holo` ↔ `.pholo`) | Yes — signed by Qortara | PRIME proposes, Qortara authorizes |
| Anchor preflight attestation update | Yes — signed by Qortara | LexLean produces, Qortara authorizes |
| Schema version bump (major) | Yes — signed by Qortara | PRIME proposes, Qortara authorizes |

### Access Control Configuration (Documented)

The access controls are encoded in **repository configuration**, not code:

```yaml
# .github/branch-protection.yml (example)
protected_branches:
  - main
  - release/*

required_reviews:
  cone_edit: 2  # PRIME + Qortara
  lockfile_regen: 2  # PRIME + Qortara
  schema_bump: 3  # PRIME + LexLean + Qortara
  posture_change: 3  # PRIME + Qortara + external audit

required_status_checks:
  - "cargo test"
  - "cargo kani"
  - "pirtm verify"
  - "auditor-independence-test"  # P8.5 analogue
```

### Continuous Testing (P8.5 Expansion)

The four-party structure is **continuously tested** via:

1. **Auditor Independence Test** (runs in CI on every PR):
   - Verifies PRIME tool cannot modify LexLean/PrismPM verification logic
   - Verifies LexLean/PrismPM cannot modify PRIME tool source
   - Verifies Qortara governance records are required for protected ops

2. **Access Control Drift Detection** (runs daily):
   - Compares current branch protection rules against documented config
   - Fails if drift detected
   - Alerts all four parties

3. **Signing Key Rotation Audit** (runs quarterly):
   - Verifies signing keys match Qortara registry
   - Verifies key expiration dates
   - Verifies no unauthorized keys in trusted set

### Modification Detection

Any modification to the four-party configuration produces a **governance event**:
- Recorded in `governance-log.jsonl` (append-only)
- Signed by Qortara
- Includes: operation, proposer, authorizer, timestamp, artifact hashes
- Immutable — modifications to the log itself are detected via hash chain

### Failure Modes and Countermeasures

| Failure Mode | Detection | Countermeasure |
|--------------|-----------|----------------|
| PRIME modifies LexLean verification | Auditor independence test fails | CI blocks PR; alert all parties |
| Branch protection disabled | Drift detection fails | Daily alert; auto-re-enable via Qortara |
| Unauthorized signing key used | Key rotation audit fails | Quarterly rotation; revocation via Qortara |
| Governance record forged | Hash chain verification fails | Append-only log; Qortara signature required |

## Consequences

### Positive
- Four-party structure is a testable configuration property, not a code assertion
- Access controls are documented and continuously verified
- Modifications are detectable and auditable
- Each party's role is explicit and bounded

### Negative
- Configuration complexity (branch protection, signing keys, CI jobs)
- Requires Qortara infrastructure for governance records
- Continuous testing adds CI runtime
- Signing key management operational burden

### Neutral
- The structure is preserved by **discipline**, not by tooling alone
- "No receipt grants authorization" (PDF boundary) — a governance record is necessary but not sufficient for trust
- Cross-phase Invariant 4 is satisfied when access controls are documented, continuously tested, and modification detectable

## Compliance with Cross-phase Invariants

| Invariant | Compliance |
|-----------|------------|
| 4. Four-party structure preserved | Stated as configuration property with access controls, continuous test, modification detection |

## Does Not Establish

- That the four-party governance is established (G1 remains `NOT_ESTABLISHED`)
- That the auditor independence test proves true independence (it tests configuration, not intent)
- That Qortara's governance decisions are correct (governance scope)
- That the configuration cannot be bypassed by administrators (governance question)

## References

- Cross-phase Invariant 4: Four-party structure preserved
- Phase 0 Format Specification: Structural Problem E (Invariant 4 as Organizational)
- ADR-0004: Container posture changes require governance
- ADR-0007: Anchor preflight updates require governance
- ADR-0009: Verify is independent of build (auditor independence)
- P8.5: Auditor independence test