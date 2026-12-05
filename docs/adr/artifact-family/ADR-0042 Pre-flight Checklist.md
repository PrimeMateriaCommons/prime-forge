# ADR-0042 Pre-flight Checklist, Assessed

## Target

ADR-0042 — Resolution Model: Resolve to Content, Verify with Proof (two-step resolve-then-verify). Pre-flight for committing the ADR's documentation of existing behavior.

## Checks

| ID | Criterion | Status | Evidence (test) |
|----|-----------|--------|-----------------|
| 1 | Resolution semantics specified (two-step resolve-then-verify documented) | PASS — documented | `TransportFrame::verify_against_av` (verify step) + `TransportFrame::verify_lockfile` (post-build gate); `TransportVerdict { content_hash, origin_hash, holo_hash }`. The resolve step (address → content) is ADR-0041's domain-type scope, NOT in this crate. |
| 2 | Resolver interoperability story (consumer verification path documented) | PASS — documented | `verify_against_av` + `verify_lockfile` + `TransportVerdict`; consumer path = verify half. Resolve half deferred to ADR-0041. |

## Tests

`cargo test -p prime-av-transport` → 3 passed, 0 failed:
- `constructs_and_verifies_valid_transport_frame` → criterion 2 (verify path)
- `rejects_invalid_hashes_and_empty_fields` → input validation
- `rejects_origin_payload_and_proof_mismatches` → criterion 1 (verify step, three-field check)

These 3 tests predate ADR-0042 and were written for ADR-0039's frame; they exercise the verify half and incidentally cover both ADRs' criteria. The resolve half is not tested in this crate.

## ADR status

Documented, not specified-and-implemented: `prime-av-transport` predates ADR-0042; the ADR records existing behavior. Chain verdict: Witnessed (derived), NOT_EVALUATED preserved.

## Earned-closure conditions (uncommitted residuals)

1. `crates/prime-av-parser/` and `crates/prime-av-lockfile/` are untracked (`??`).
2. Working tree carries 57 modified tracked files incl. 19 governance files.
3. PartialEq/Eq removal and `verify_lockfile` wiring are uncommitted decisions.
4. This checklist is itself untracked (`??`).

## Next work

ADR-0041 (`.av` Domain Type) — the resolve step's implementation track, since ADR-0042's verify half is satisfied by existing code.
