# ADR-0057: Repo-Root CI Gate Artifacts — `chain-verdict.txt` and `tooling-completion.json`

**Status:** Proposed  
**Date:** 2026-12-04  
**Supersedes:** None  
**Related:** ADR-0012 (Invariant 3, `chain-verdict.txt`), ADR-0011 (Invariant 3 audit, `tooling-completion.json`), ADR-0013 (CI gates), PIRTM .av Adoption Plan (Invariant 3), Cross-phase Invariants (Invariant 3)

## Context

ADR-0012 (Verdict Taxonomy) CI Enforcement requires:
- `chain-verdict.txt` in repo root must contain exactly `NOT_EVALUATED`.
- CI job `check-chain-verdict` fails if the file contains any other value.
- Tooling track completion recorded in `tooling-completion.json` (separate file).

ADR-0011 (Cross-phase Invariant Audit Framework) requires the same two artifacts at repo root.

Neither `chain-verdict.txt` nor `tooling-completion.json` exists in the working tree (verified by search; ADR-0053 and ADR-0042 reference them but neither file is present). Therefore the `check-chain-verdict` CI gate cannot pass as documented, and Invariant 3 (chain verdict unchanged) has no enforced artifact.

The `.av` adoption explicitly preserves Invariant 3: `.av` tooling completion is tooling-track state (`Claimed`), not chain-track state. It must be recorded in `tooling-completion.json`, not in `chain-verdict.txt`.

## Decision

We create the two repo-root artifacts:

### `chain-verdict.txt`
Contains exactly `NOT_EVALUATED` (no trailing whitespace beyond a single newline). This is the chain-track verdict and never changes as a result of `.av` tooling work.

### `tooling-completion.json`
Records tooling-track completion separately, keyed by ADR/criterion:

```json
{
  "schema_version": 1,
  "updated": "2026-12-04",
  "chain_verdict": "NOT_EVALUATED",
  "tooling_track": {
    "av_adoption": {
      "status": "Claimed",
      "criteria": {
        "1_grammar": "test-passing",
        "2_av_toml_schema": "test-passing",
        "3_av_lock_state_machine": "test-passing",
        "4_mime_type": "declared",
        "5_verifier_path": "test-passing",
        "6_reproducibility": "blocked-ADR-0054",
        "7_uniqueness": "structure-complete-claim-residual",
        "8_novelty": "structure-complete-claim-residual"
      },
      "evidence": [
        "crates/pirtm/tests/verify_av.rs",
        "crates/pirtm/tests/uniqueness.rs",
        "crates/pirtm/tests/novelty.rs",
        "crates/pirtm/tests/reproducibility.rs",
        "crates/prime-av-parser/src/lib.rs",
        "crates/prime-av-lockfile/tests/",
        "crates/prime-av-transport/src/lib.rs"
      ],
      "residuals": [
        "ADR-0054: pirtm build subcommand (criterion 6)",
        "ADR-0055: content_hash semantics",
        "ADR-0056: uniqueness/novelty claims residual",
        "ADR-0058: pirtm parser trailing-token fix (HG-02 gating)"
      ]
    }
  },
  "trust_track": {
    "status": "NOT_EVALUATED",
    "evaluation_queue_position": null,
    "witnessed": false,
    "witness_attestation": null
  }
}
```

### CI enforcement
Add a `check-chain-verdict` job (per ADR-0013 gate `chain-verdict`) that:
1. Reads `chain-verdict.txt`.
2. Fails if content != exactly `NOT_EVALUATED`.
3. Confirms `tooling-completion.json` exists and is valid JSON with `chain_verdict == "NOT_EVALUATED"`.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `chain-verdict.txt` exists at repo root, contains exactly `NOT_EVALUATED` | CI job `check-chain-verdict` reads file and asserts exact content |
| 2 | `tooling-completion.json` exists at repo root, valid JSON, `chain_verdict == "NOT_EVALUATED"` | CI job asserts file presence, JSON validity, chain_verdict field |
| 3 | `.av` tooling completion recorded in `tooling-completion.json` (tooling track only) | CI job asserts `tooling_track.av_adoption.status` present |

## Consequences

### Positive
- Invariant 3 has an enforced artifact, not just a declaration.
- Tooling-track completion (`.av` adoption) is recorded separately from chain-track verdict (`NOT_EVALUATED`), preserving the two-track structure (Invariant 4, Invariant 3).
- CI gate fails on any attempt to advance `chain-verdict.txt` away from `NOT_EVALUATED`.

### Negative
- `tooling-completion.json` must be maintained as `.av` criteria change state; it is a governance artifact, not auto-generated.
- The `check-chain-verdict` CI job must be wired into the repo's CI config (`.github/workflows/`).

### Neutral
- The chain's verdict remains `NOT_EVALUATED`; `.av` tooling does not advance chain evaluation (Invariant 3).
- `tooling-completion.json` records `.av` status as `Claimed` (tooling track made a claim), consistent with ADR-0012's taxonomy.

## Does Not Establish
- That the chain has evaluated the `.av` artifacts (`chain-verdict.txt` stays `NOT_EVALUATED`).
- That `tooling-completion.json` is complete for all tooling tracks (`.av` is one track among many).
- That CI is actually wired (CI job addition is a separate operational step).

## References
- ADR-0012 — Verdict Taxonomy (CI Enforcement section)
- ADR-0011 — Cross-phase Invariant Audit Framework (chain-verdict.txt, tooling-completion.json)
- ADR-0013 — Production Grade CI/CD Gates (`chain-verdict` gate)
- ADR-0015 — Chain Integration Without Verdict Advancement
- Cross-phase Invariants — Invariant 3 (chain verdict unchanged)
- PIRTM .av Adoption Plan — "Current-chain verdict: NOT_EVALUATED"

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-04 | Proposed repo-root `chain-verdict.txt` + `tooling-completion.json` + `check-chain-verdict` CI job |
