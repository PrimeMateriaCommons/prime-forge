# ADR-0012: Verdict Taxonomy and NOT_EVALUATED Semantics

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0009, ADR-0011, Cross-phase Invariants (Verdict section), Invariant 3

## Context

The Cross-phase Invariants document identifies that the final verdict `NOT_EVALUATED` is asserted by negation ("not the other four") rather than defined positively. The five-state taxonomy (`Absent`, `Claimed`, `Witnessed`, `Impassable`, `NOT_EVALUATED`) is not defined in the document, so a reader cannot tell whether `NOT_EVALUATED` is a good state, a bad state, or a neutral state.

This ADR defines the verdict taxonomy positively with each state's semantics and relationships.

## Decision

We define a **five-state verdict taxonomy** with explicit semantics, relationships, and transition rules.

### Verdict State Definitions

| State | Definition | Axis | Producer |
|-------|------------|------|----------|
| **`Absent`** | The artifact does not exist in the chain's evidence store | Existence | Chain (auto) |
| **`Claimed`** | A claim has been made about the artifact (tooling track supplied it) | Claim status | Tooling track |
| **`Witnessed`** | An external party has attested the artifact (independent reproduction) | Attestation status | External auditor |
| **`Impassable`** | The chain has evaluated the artifact and rejected it | Evaluation result | Chain (evaluation) |
| **`NOT_EVALUATED`** | The chain has not yet evaluated the artifact | Evaluation status | Chain (default) |

### State Relationships

```
                    ┌─────────────────┐
                    │     Absent      │
                    └────────┬────────┘
                             │ artifact supplied
                             ▼
                    ┌─────────────────┐
                    │     Claimed     │◄──────────────────┐
                    └────────┬────────┘                   │
                             │ external audit             │ re-evaluation
                             ▼                            │
                    ┌─────────────────┐                   │
                    │    Witnessed    │                   │
                    └────────┬────────┘                   │
                             │ chain evaluation           │
              ┌──────────────┴──────────────┐             │
              ▼                             ▼             │
    ┌───────────────────┐          ┌─────────────────┐   │
    │    Impassable     │          │  NOT_EVALUATED  │───┘
    └───────────────────┘          └─────────────────┘
```

### Key Distinctions (Positive Definitions)

#### `NOT_EVALUATED` vs `Absent`
- **`Absent`**: Artifact does not exist → chain *cannot* evaluate (precondition failure)
- **`NOT_EVALUATED`**: Artifact exists → chain *has not* evaluated (process state)
- **Compatibility**: An artifact can be `Claimed` and `NOT_EVALUATED` simultaneously; `Absent` and `NOT_EVALUATED` are mutually exclusive

#### `NOT_EVALUATED` vs `Claimed`
- **`Claimed`**: Tooling track has made a claim (supplied artifact + lockfile + build report)
- **`NOT_EVALUATED`**: Chain has not run its evaluation
- **Compatibility**: `Claimed` is a tooling-track state; `NOT_EVALUATED` is a chain-track state; they are orthogonal

#### `NOT_EVALUATED` vs `Witnessed`
- **`Witnessed`**: External auditor has independently reproduced and attested
- **`NOT_EVALUATED`**: Chain has not evaluated (regardless of witness)
- **Compatibility**: A `Witnessed` artifact is still `NOT_EVALUATED` until chain runs evaluation

#### `NOT_EVALUATED` vs `Impassable`
- **`Impassable`**: Chain evaluated → rejected (terminal negative)
- **`NOT_EVALUATED`**: Chain has not evaluated (pending)
- **Compatibility**: Same axis (chain evaluation); `Impassable` is terminal, `NOT_EVALUATED` is initial

### State Transitions

| From | To | Trigger | Evidence Required |
|------|-----|---------|-------------------|
| `Absent` | `Claimed` | Tooling track supplies artifact | `pirtm.lock`, artifact, build report |
| `Claimed` | `Witnessed` | External auditor reproduces | Auditor attestation, reproduction log |
| `Claimed` | `NOT_EVALUATED` | Chain evaluation queued | Evaluation queue entry |
| `Witnessed` | `NOT_EVALUATED` | Chain evaluation queued | Evaluation queue entry |
| `NOT_EVALUATED` | `Impassable` | Chain evaluation completes → reject | Evaluation report with `failed` verdict |
| `NOT_EVALUATED` | `Claimed` | Re-evaluation (new artifact version) | New `pirtm.lock`, artifact, build report |
| `Impassable` | `Claimed` | New artifact version supplied | New `pirtm.lock`, artifact, build report |

### Verdict Metadata

Every verdict carries metadata:

```json
{
  "verdict": "NOT_EVALUATED",
  "artifact_id": "sha256:...",
  "lockfile_hash": "sha256:...",
  "tooling_track": {
    "status": "Claimed",
    "build_report": "sha256:...",
    "verify_report": "sha256:..."
  },
  "trust_track": {
    "status": "NOT_EVALUATED",
    "evaluation_queue_position": 3,
    "witnessed": false,
    "witness_attestation": null
  },
  "timestamp": "2026-11-30T17:00:00Z",
  "chain_version": "v0.8.0-p8"
}
```

### Chain Evaluation Process

The chain's evaluation (which changes `NOT_EVALUATED` → `Impassable` or `Claimed` → `Witnessed`) requires:

1. **Versioned, content-addressed Phase 7 package** supplied
2. **LexLean verification** of Lean proofs in artifact
3. **PrismPM verification** of `.holo` attestation
4. **Qortara governance check** on protected operations
5. **Chain verdict** recorded with evidence

### NOT_EVALUATED Is Neutral

`NOT_EVALUATED` is **neither good nor bad** — it is the default state meaning "the chain's evaluation process has not yet run." It does not imply:
- The artifact is broken (that's `Impassable`)
- The artifact is untrustworthy (that's a separate assessment)
- The tooling track failed (tooling track may be `Claimed` or `Witnessed`)

### CI Enforcement

- `chain-verdict.txt` in repo root must contain exactly `NOT_EVALUATED`
- CI job `check-chain-verdict` fails if file contains any other value
- Tooling track completion recorded in `tooling-completion.json` (separate file)
- No phase ADR may claim the chain verdict has changed

## Consequences

### Positive
- Verdict taxonomy is explicitly defined, not asserted by negation
- State relationships are clear and auditable
- `NOT_EVALUATED` semantics are positive (process state) not negative
- Chain evaluation is a distinct, auditable process

### Negative
- Requires discipline to maintain separate tooling/trust track states
- Chain evaluation process must be implemented (not just declared)
- Metadata schema must be versioned and maintained

### Neutral
- The five states are exhaustive and mutually exclusive on their respective axes
- `NOT_EVALUATED` is the initial state for all new artifacts
- Invariant 3 (chain verdict unchanged) is satisfied by keeping `chain-verdict.txt` = `NOT_EVALUATED`

## Compliance with Cross-phase Invariants

| Invariant | Compliance |
|-----------|------------|
| 3. Chain verdict unchanged | `chain-verdict.txt` = `NOT_EVALUATED` enforced in CI |
| 6. Not-established list preserved | No phase claims crossing, witnessed Phase 6, etc. |

## Does Not Establish

- That the chain evaluation process exists (P8 / future scope)
- That `Witnessed` will ever be achieved (depends on external auditors)
- That `Impassable` artifacts are permanently rejected (re-evaluation permitted)
- That the taxonomy is complete for all possible chain states (extensible)

## References

- Cross-phase Invariants: Verdict section (expanded)
- ADR-0009: Two-audit split verdicts (build/verify vs chain)
- ADR-0011: Invariant 3 audit (chain verdict check)
- Invariant 3: Chain verdict unchanged