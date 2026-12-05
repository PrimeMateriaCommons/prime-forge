# ADR-0054: `.av` Reproducibility — `pirtm build` Subcommand and Two-Build Test

**Status:** Proposed  
**Date:** 2026-12-04  
**Supersedes:** None  
**Related:** ADR-0037 (criterion 6), ADR-0035, ADR-0036, ADR-0034, PIRTM .av Adoption Plan (criterion 6), ADR-0040 (criterion 6 residual)

## Context

PIRTM `.av` Adoption Plan criterion 6 (reproducibility): "Same `.pirtm` → byte-identical `.av` across two builds."

The `pirtm` CLI (`crates/pirtm/bin/pirtm.rs`) exposes only `Check`, `Digest`, `Verify` — there is **no `build` subcommand**. The existing reproducibility test (`crates/pirtm/tests/reproducibility.rs`) asserts `seal_hex` determinism on a CRMF digest, not two `.av` builds. Therefore criterion 6 is not merely unproven — it is **untestable** with current tooling.

Without a `build` step that emits `.av` + `av.toml` + `av.lock`, there is no reproducibility property to measure, and the lockfile's stated reason for existing (byte-identical artifacts from identical inputs, ADR-0001 premise #4) cannot be demonstrated on the content track.

## Decision

We add a `pirtm build` subcommand to the `pirtm` CLI that compiles a `.pirtm` source into a `.av` content artifact with its `av.toml` manifest and `av.lock` lockfile:

```
pirtm build --source file.pirtm --manifest av.toml --lockfile av.lock --output file.av
```

Behavior:
- Parses the `.pirtm` source (existing `LatexParser` path).
- Emits `.av` content per the ADR-0035 grammar (header `av: PIRTM-AV <version> <content_hash> <holo_hash> <source_pirtm_hash>`, tensor block, metadata, trailer).
- `content_hash` = SHA-256 of the canonical `.av` content bytes (semantics pinned by ADR-0055).
- `source_pirtm_hash` = SHA-256 of the `.pirtm` source bytes.
- `holo_hash` = zeros (unattested) unless `--proof file.holo` is supplied, in which case it is SHA-256 of the `.holo`; `av.lock` is written in `pre-build` state when unattested, `post-build` when attested (ADR-0036 state machine).
- Writes `av.toml` per ADR-0036 schema and `av.lock` per ADR-0036 schema.
- Exit codes follow ADR-0009: `0` success, `1` validation failure, `2` compilation failure, `3` cone violation, `4` internal error.

We add an integration test `crates/pirtm/tests/reproducibility_av.rs` that builds the same `.pirtm` source twice (independent processes / independent `PrimeRegistry` instances) and asserts byte-identical `.av` output. This is the test that earns criterion 6.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 6a | `pirtm build` subcommand exists and emits `.av` + `av.toml` + `av.lock` | `cargo run -p pirtm -- build --source ...` exits 0 and produces all three files |
| 6b | Two builds of the same `.pirtm` produce byte-identical `.av` | `reproducibility_av.rs` asserts byte-identical output across two builds |
| 6c | `av.lock` state reflects attestation | `pre-build` when no `--proof`, `post-build` when `--proof` given |

## Consequences

### Positive
- Criterion 6 becomes testable and earnable.
- `build` and `verify` remain separate code paths (two-audit split, ADR-0009): build emits; verify recomputes and compares.
- `av.lock` state machine (ADR-0036) is exercised by build output.

### Negative
- Build output `.av` is unattested (`holo_hash` zeros, `pre-build` lock) until a proof is supplied; reproducibility of the *proof-bound* artifact requires the verifier path (criterion 5), which is separate.
- `build` does not invoke Lean or the chain; it produces the content artifact only. Soundness is the trust track's scope (Invariant 5).

### Neutral
- The chain's verdict remains `NOT_EVALUATED` (Invariant 3); `build` is tooling-track capability, not chain advancement.

## Does Not Establish
- That `.av` content is semantically correct (build = compilation, not verification).
- That reproducibility holds for all PIRTM tensor operations (completeness residual; the test covers the initial tensor block set via the grammar).
- That the builder is independent of the verifier (two-audit split is structural, not a claim of organizational independence — ADR-0009/ADR-0034).

## References
- ADR-0037 — criterion 6 (reproducibility)
- ADR-0035 — `.av` grammar
- ADR-0036 — `av.toml` schema, `av.lock` state machine
- ADR-0001 premise #4 — reproducible builds
- ADR-0009 — two-audit split (build vs verify)
- ADR-0055 — `content_hash` semantics (pins what `build` hashes)
- ADR-0040 — criterion 6 residual (pirtm HG-02 gating)

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-04 | Proposed `pirtm build` subcommand and two-build reproducibility test |
