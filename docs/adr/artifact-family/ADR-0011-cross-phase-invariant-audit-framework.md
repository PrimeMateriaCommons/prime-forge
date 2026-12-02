# ADR-0011: Cross-Phase Invariant Audit Framework

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001 through ADR-0010, Cross-phase Invariants document (Structural Problems A–H)

## Context

The Cross-phase Invariants document identifies seven structural problems (A–H) where invariants are **declared but not audited**. The plan's thesis is "tests are the evidence," but the invariants themselves are not tested. This ADR establishes an audit framework that makes each invariant testable.

## Decision

We implement a **per-invariant audit record** for each of the seven invariants, with:
1. The test that confirms the invariant
2. Where the audit evidence lives
3. What a violation looks like
4. The phase responsible for the audit

### Invariant Audit Records

#### Invariant 1: Tests Are the Evidence
> "Every phase's completion criteria are tests, not descriptions."

**Audit**: Per-phase classification of each criterion as `test`, `description`, or `assertion`, with tests' evidence checked in.

| Phase | Criterion | Classification | Evidence Location |
|-------|-----------|----------------|-------------------|
| P0 | P0.1 Grammar spec exists | `description` | `docs/grammar.md` |
| P0 | P0.2a Negative corpus runs in CI | `test` | `.github/workflows/schema-validation.yml` + corpus artifacts |
| P1 | P1.1 Parser emits AST | `test` | `tests/parser/golden/*.pirtm` + CI log |
| P2 | P2.2 Byte-identical lockfiles | `test` | `tests/lockfile/reproducibility/` + CI log |
| P3 | P3.3 Cone violation refused | `test` | `tests/build/cone-violation/` + CI log |
| P4 | P4.3 Verify returns `verified` | `test` | `tests/verify/golden/` + CI log |
| P5 | P5.3 Fuzzing 10 min/PR | `test` | `.github/workflows/fuzzing.yml` + corpus |
| P6 | P6.1 Required checks = branch protection | `test` | `.github/branch-protection.yml` + audit |
| P7 | P7.1 Semver policy enforced | `test` | `.github/workflows/release.yml` + matrix |
| P8 | P8.1 Template activates `.pirtm` | `test` | `tests/integration/template-activation/` |

**Violation**: Any phase criterion classified as `description` or `assertion` without a corresponding `test` with checked-in evidence.

**Responsible**: Each phase owner; audited in P6 CI integration.

#### Invariant 2: Every Phase Declares Its Residual
> "Each phase names what it does not establish."

**Audit**: Comparison of each phase's declared residual against external review findings.

**Process**:
1. Each phase ADR includes explicit "Does Not Establish" section
2. External review conducted at phase closure
3. Review findings appended to phase's residual
4. Updated residual checked into repository

**Violation**: Phase closes without external review, or review findings not appended to residual.

**Responsible**: Phase owner + external reviewer; audited in P6.

#### Invariant 3: Chain Verdict Unchanged
> "The plan does not advance `NOT_EVALUATED`."

**Audit**: Post-phase check that chain verdict is still `NOT_EVALUATED`, with tooling track completion recorded separately.

**Implementation**:
- `chain-verdict.txt` file in repository root: contains `NOT_EVALUATED`
- CI job `check-chain-verdict` verifies file content on every commit
- Tooling track completion recorded in `tooling-completion.json` (separate from verdict)

**Violation**: `chain-verdict.txt` contains anything other than `NOT_EVALUATED`.

**Responsible**: P8 (chain integration); audited continuously.

#### Invariant 4: Four-Party Structure Preserved
> "PRIME-side tool, external auditors, Qortara governance."

**Audit**: Continuous access-control test (ADR-0010).

**Implementation**: See ADR-0010 for auditor independence test, drift detection, key rotation audit.

**Violation**: Any access control drift, unauthorized modification, or auditor independence test failure.

**Responsible**: Qortara (governance); audited continuously.

#### Invariant 5: Tool Is Not the Proof
> "The tool verifies consistency; the chain verifies soundness."

**Audit**: Statement of what each tool verdict means, and check that no phase's record cites a tool verdict as a soundness claim.

**Implementation**: See ADR-0009 for verdict meaning specification. CI job `check-verdict-claims` scans phase records for prohibited phrases:
- "build success proves correctness" → violation
- "verify verified means artifact is correct" → violation
- "tool verdict = chain verdict" → violation

**Violation**: Any phase record cites tool verdict as soundness claim.

**Responsible**: P4 (artifact packaging); audited in P6.

#### Invariant 6: Not-Established List Preserved
> "The plan makes none of eight named claims."

**Audit**: Per-phase record confirming none of the eight claims was made.

**Eight Claims**:
1. No crossing (chain evaluates Phase 7 package)
2. No witnessed Phase 6
3. No governance authorization
4. No license legality claim
5. No receipt soundness claim
6. No consumer verifier correctness claim
7. No generation-level DDC
8. No revocation reach

**Implementation**: Each phase ADR includes "Does Not Establish" section mapping to these eight. CI job `check-not-established` verifies no phase claims any of the eight.

**Violation**: Any phase record claims one of the eight.

**Responsible**: All phases; audited in P6.

#### Invariant 7: No Phase Advances Template P2/P4/P6
> "Two tracks separate; coupling in P8."

**Audit**: Specification of what "advance" means, and check that P8's extension does not satisfy template's preconditions for template's sources.

**Definition of "Advance"**: A phase **advances** a template precondition if it satisfies the template's precondition for the **template's own sources** (not for `.pirtm` sources).

**Implementation**: 
- Template preconditions (P1–P11) documented in `template-preconditions.md`
- PIRTM preconditions (Q1–Q12) documented in `pirtm-preconditions.md`
- CI job `check-track-separation` verifies no PIRTM phase satisfies a template precondition for template sources

**Violation**: Any PIRTM phase satisfies a template precondition for template sources.

**Responsible**: P8 (chain integration); audited in P8.

### Audit Evidence Repository Structure

```
audit-evidence/
├── invariant-1-tests-are-evidence/
│   ├── phase-classifications.csv
│   └── evidence-index.json
├── invariant-2-residuals/
│   ├── phase-residuals/
│   └── external-reviews/
├── invariant-3-verdict/
│   ├── chain-verdict.txt
│   └── tooling-completion.json
├── invariant-4-four-party/
│   ├── access-controls.yml
│   ├── auditor-independence-test.log
│   └── drift-detection.log
├── invariant-5-tool-not-proof/
│   ├── verdict-meanings.md
│   └── claim-scan.log
├── invariant-6-not-established/
│   ├── phase-claims.csv
│   └── claim-scan.log
└── invariant-7-no-template-advance/
    ├── template-preconditions.md
    ├── pirtm-preconditions.md
    └── track-separation-check.log
```

### Gate: Invariants Established

The invariants are **established** (not merely declared) when:

1. ✅ Each invariant has an audit record with test, evidence location, violation definition
2. ✅ Each phase's criteria classified as test/description/assertion; assertions minimized
3. ✅ Each phase's residual reviewed externally; reviewer findings appended
4. ✅ Invariant 3 stated in preamble (this ADR) and in not-established list
5. ✅ Invariant 4 stated as configuration property with continuous test
6. ✅ Invariant 5's verdict meanings specified (ADR-0009)
7. ✅ Each not-established item has a path (what would establish it, where it lives)
8. ✅ Invariant 7's "advance" defined; P8 extension explicitly not an advance
9. ✅ Preconditions table dependency-ordered with six-state statuses
10. ✅ Verdict taxonomy defined (ADR-0012)

## Consequences

### Positive
- Invariants become testable properties, not declarations
- Audit evidence is checked in and versioned
- Violations are detectable in CI
- Framework scales to new invariants

### Negative
- Significant audit infrastructure to maintain
- External review requirement adds process overhead
- Six-state precondition tracking adds complexity

### Neutral
- The framework itself must be audited (meta-audit)
- "Declared vs. audited" distinction is the core contribution

## References

- Cross-phase Invariants: Structural Problems A–H
- ADR-0009: Verdict meanings (Invariant 5)
- ADR-0010: Four-party structure (Invariant 4)
- ADR-0012: Verdict taxonomy (Invariant 3, 6)
- ADR-0015: Track separation (Invariant 7)