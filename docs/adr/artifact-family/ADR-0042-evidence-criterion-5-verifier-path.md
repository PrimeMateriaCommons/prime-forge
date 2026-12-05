# ADR-0042 Evidence — Deployment-Readiness Criterion 5 Criteria-to-Tests Mapping

**Date:** 2026-12-04  
**Related:** ADR-0042-resolution-model, ADR-0037 (`.av` Verifier Path), ADR-0012 (Verdict Taxonomy), `docs/PIRTM-av-deployment-readiness-plan.md` (criterion 5)

## Purpose

This document maps deployment-readiness plan **criterion 5** ("verifier path") to its six tests in `crates/pirtm/tests/verify_av.rs`, so that criterion 5's claim — "`verify_av` recomputes both hashes, compares to `av.lock`, returns derived five-state verdict" — is supported by tests, not assertions.

This evidence document is separate from `ADR-0042-resolution-model.md`, which maps ADR-0042's own two criteria (resolution semantics, resolver interoperability) to `prime-av-transport` tests. Deployment-readiness criterion 5 concerns `pirtm::verify::verify_av` in the `pirtm` crate, a different domain and code path.

## Criterion 5 (deployment-readiness plan)

> `pirtm verify --av/--proof/--lock` in `bin/pirtm.rs`; `verify_av` recomputes both hashes, compares to `av.lock`, returns derived five-state verdict (`Witnessed`/`Malformed`/`Absent`) — six tests pass.

## Criteria-to-tests mapping

| ID | Sub-criterion | Test | What the test checks |
|----|---------------|------|----------------------|
| 5a | Derived verdict: both hashes match | `valid_av_and_holo_returns_witnessed` | `verify_av` returns `Witnessed` when `content_hash` and `holo_hash` both match the lockfile |
| 5b | Content-hash mismatch → `Malformed` | `content_hash_mismatch_returns_malformed` | `verify_av` returns `Malformed` when `content_hash` in lockfile does not match recomputed hash |
| 5c | Holo-hash mismatch → `Malformed` | `holo_hash_mismatch_returns_malformed` | `verify_av` returns `Malformed` when `holo_hash` in lockfile does not match recomputed hash |
| 5d | Missing `.av` → `Absent` | `missing_av_returns_absent` | `verify_av` returns `Absent` when the `.av` file does not exist |
| 5e | Missing `.holo` → `Absent` | `missing_holo_returns_absent` | `verify_av` returns `Absent` when the `.holo` file does not exist |
| 5f | Missing `av.lock` → `Malformed` | `missing_lock_returns_malformed` | `verify_av` returns `Malformed` when `av.lock` does not exist |

## Five-state verdict taxonomy (ADR-0012)

`crates/pirtm/src/verify.rs` defines `VerifyVerdict`:

| Verdict | Meaning |
|---------|---------|
| `Absent` | No evidence available (file missing) |
| `Claimed` | Claim made but not yet verified |
| `Witnessed` | Verified by the judge |
| `Impassable` | Cannot be verified (structural blocker) |
| `Malformed` | Structurally invalid (hash mismatch, schema violation) |

The six tests exercise four of the five states (`Witnessed`, `Malformed`, `Absent` ×3 paths); `Claimed` and `Impassable` are reachable states in the type but are not exercised by these six tests — they arise from other verification paths (partial evidence, structural blockers) not covered by this test set.

## Test structure

All six tests in `crates/pirtm/tests/verify_av.rs` follow the same pattern:

1. Build a temp directory with `.av`, `.holo`, and `av.lock` files (or omit one for the missing-file cases).
2. Compute SHA-256 of present files.
3. Write `av.lock` with a matching or deliberately mismatched `content_hash`/`holo_hash`.
4. Call `verify_av(av_path, holo_path, lock_path)`.
5. Assert the returned `VerifyVerdict` matches the expected state.

The recompute-then-compare logic is in `crates/pirtm/src/verify.rs`:
- `verify_av` recomputes SHA-256 of `.av` bytes → compares to lockfile's `content_hash`
- `verify_av` recomputes SHA-256 of `.holo` bytes → compares to lockfile's `holo_hash`
- The verdict is derived from the comparison results, never hardcoded

## What the tests establish (and do not)

**Established:** `verify_av` returns the correct derived verdict for all six combinations of file presence and hash match/mismatch. The verdict is computed from evidence, not asserted.

**Not established:** `Claimed` and `Impassable` verdict states are not exercised by these six tests. The `.holo` proof transcript verification (step 3 of the verifier path, comment in `verify.rs` line 3-7) is documented but not separately tested in this file. Content-address correctness (whether SHA-256 of the tensor block is the right `content_hash`) is pinned by ADR-0055 and verified externally against the corpus fixture, not by these unit tests.

## Status

Criterion 5 is **structure-complete**: all six tests pass, the criteria-to-tests mapping is documented here. The mapping closes the residual noted in `docs/PIRTM-av-deployment-readiness-plan.md` ("Criteria-to-tests mapping for criterion 5 is outstanding (ADR-0042 evidence document, next in order)").
