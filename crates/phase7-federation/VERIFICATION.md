# Phase 7 Rust audit — verification evidence

This is project-owned verification documentation. All commands below were run
from `/run/media/multiplic/AGI/prismagi/mount/PRIME/crates` unless a working
directory is shown. The authoritative concrete judge is this crate; the
authoritative finite projection is `apps/phase7-federation/app/src/Phase7.lex.tex`.

## What this does not say about the chain

These gates verify the judge; they do not supply a `FederationPackage` for the
current PRIME chain. No versioned, content-addressed Phase 7 package was found
or supplied, and the required witnessed Phase 6 precondition is
`NOT_ESTABLISHED`. Therefore the current-chain verdict is `NOT_EVALUATED`, not
`phase7 absent`, `boundary claimed` or `crossing witnessed`. `Absent` requires a
readable package with a missing evidence item; with no package, `evaluate` was
never invoked. The seven constructors are a total partition of valid inputs;
the 90-case replay is sampled from 3^35 possible 35-ternary-digit projections,
and the DDC it
demonstrates is at the verdict level only. Generation-level DDC remains
pending. See `../../apps/phase7-federation/PHASE7-SUPPLEMENT.md` for the
explicit transition rules and the Phase 4 `license_declaration` gap closure.

No gate here establishes that an artifact crossed a pin boundary. A
`Witnessed` verdict would require an actual second-party re-check, two distinct
explained cross-pin verdicts, all nine evidence items witnessed, and a linked
consumer attestation. It would still assume the correctness of the consumer
verifier and retain the Phase 6 Thompson residual.

## Restored gates

| Gate | Command | Result |
| --- | --- | --- |
| Type check | `cargo check -p phase7-federation --all-targets` | exit 0; `Finished dev profile`; no errors |
| Unit tests | `cargo test -p phase7-federation --lib` | 8 passed; 0 failed |
| Integration tests | `cargo test -p phase7-federation --test falsification` | 29 passed; 0 failed |
| Full test suite | `cargo test -p phase7-federation` | 8 unit + 29 integration passed; 0 failed |
| Case generation | `cargo run -q -p phase7-federation --bin phase7-differential -- --json` | 90 deterministic cases; all 35 ternary digits; all seven codes present |
| Rust ↔ Prism replay | commands below | 90 events; `divergenceCount: 0` |

The case generator histogram over verdict codes is:

```text
Counter({5: 49, 1: 18, 0: 18, 4: 2, 2: 1, 3: 1, 6: 1})
```

Every generated case calls both `evaluate` and `abstract_package` and refuses
to emit a vector when they disagree. The rejection is an assertion, not a
documented convention.

## Purity and producer boundary

`evaluate(&FederationPackage, &VerifyConfig)` is the only judge. It reads only
the supplied package and verifier configuration. There is no filesystem,
environment, network, clock or timestamp access in the judgment path; all
host-side file I/O lives in the `phase7-driver` and `phase7-verify` binaries
before or after `evaluate`.

`ExternalObservationProducer` and `PackageProducer` seal observations. There is
deliberately **no `verify()` method**, not even a convenience one. The test
`producer_only_seals_and_never_judges` enforces that boundary at compile time by
using only producer methods. The same package is judged identically regardless
of producer, host class, chain tag, re-check pipeline or consumer tag.

Serialization is canonical: fixed struct field order, `BTreeMap` evidence keys,
`P7-*` findings in the order emitted by `ac7.rs`, and no timestamps. Pins are
40-character lowercase git SHAs, never version strings. Unknown schema versions
and unknown pins are `Unreadable`; corrupt body or evidence digests are
`Malformed`; missing required evidence is `Absent`.

## Seven-way partition

`VerdictKind` is exhaustively matched in `verdict.rs`; the test
`all_codes_are_distinct_and_exhaustive` checks the seven codes.

| Code | Constructor | Meaning |
| ---: | --- | --- |
| 0 | `Unreadable` | Unknown format version or pin: no verdict was reached. |
| 1 | `Failed` | A recorded federation claim was contradicted by the package. |
| 2 | `Claimed` | Readable, complete boundary; no second-party crossing witnessed. |
| 3 | `Witnessed` | Phase 6 witnessed, all evidence witnessed and a distinct consumer re-check established. |
| 4 | `Malformed` | Corrupt body or evidence digest. Not `Absent`, not `Failed`. |
| 5 | `Absent` | Required evidence missing. Not `Malformed`, not `Failed`. |
| 6 | `Impassable` | A mapped license boundary was declared impassable. No crossing occurred. |

There is no `claimed` field on `Witnessed`; a consumer must pattern-match to
learn anything. The `Witnessed` sentence is built dynamically from the package
body and names the artifact, birth pin, consumer pins, consumers, protocol,
verdicts, receipt trust assumptions and statuses, license boundary, revocation
status and retained Thompson residual. It never says merely "it crossed".

Every falsification check has a stable `P7-*` ID in `src/checks.rs`; uniqueness
and prefixing are enforced by `checks::tests::every_id_is_prefixed_and_unique`.
Phase 4's `license_declaration` is required in `PackageBody`; a missing or
incomplete declaration returns `Absent` with `P7-ABSENT-LICENSE-DECLARATION`,
downgrades the license evidence status to `absent` and blocks `Witnessed`. A
declaration that is present but declares an artifact or generator license other
than PMC/Ξ returns `Failed` with `P7-LICENSE-DECLARATION-MISMATCH`. The judge
checks presence, completeness and declared-license consistency with the
corrected Phase 4 premise, not license legality. The exact token rule is in
`../../apps/phase7-federation/PHASE7-SUPPLEMENT.md`, section 4.

## Integration negative controls

The 29 integration tests in `tests/falsification.rs` include, among others:

- `unrecognized_format_is_unreadable` and `unrecognized_pin_is_unreadable`;
- `corrupt_body_digest_is_malformed` and
  `corrupt_evidence_digest_is_malformed`;
- `absent_evidence_is_absent_not_failed`;
- `silent_trust_transfer_is_falsified`, `blind_recheck_is_falsified`,
  `receipt_as_kernel_proof_is_falsified`, `pin_drift_is_not_portability`;
- `premature_federation_is_falsified` and
  `witnessed_claim_without_a_witnessed_phase6_is_falsified`;
- `undeclared_impassable_license_is_falsified`,
  `declared_impassable_license_boundary_is_a_verdict_not_a_silent_step`;
- `absent_phase4_license_declaration_is_absent_not_claimed`,
  `incomplete_phase4_license_declaration_is_absent_not_witnessed` and
  `phase4_license_declaration_mismatch_is_falsified`;
- `revocation_island_is_falsified`, `unbounded_replay_window_is_falsified`,
  `hidden_transparency_absence_is_falsified`;
- `license_record_for_an_unknown_artifact_is_falsified`,
  `unexplained_cross_pin_verdict_is_falsified`,
  `witness_that_is_only_a_receipt_is_falsified`; and
- `evaluation_is_pure_and_has_no_timestamps`.

These are negative controls against collapsing distinct verdicts into a single
success/failure bit.

## Replay bridge

The replay is load-bearing evidence, not a documentation example:

```sh
cd /run/media/multiplic/AGI/prismagi/mount/PRIME/crates
cargo run -q -p phase7-federation --bin phase7-differential -- --recording \
  > /tmp/opencode/phase7-history.json

cd /run/media/multiplic/AGI/prismagi/mount/PRIME/apps/phase7-federation
prism-code replay /tmp/opencode/phase7-history.json \
  --image app/.prism/build/phase-7-federation-boundary.holo \
  --statement docs/phase7-replay-statement.json --json
```

The recording uses schema `prism/history/1`, application
`Phase 7 federation boundary`, 90 events, and reports `divergenceCount: 0`.
Recording-file SHA-256:
`9b7888cd98a0abfce77f84ddc2ff1e1e4d6f72bd1a2f91c09d670ab558c168be`.
Replay history digest from the in-toto statement:
`sha256:ec6073b2e92f9206909adaaac7e4229b09e9d923dd76a0c5172e0cddcc47edff`.
Model digest reported by replay:
`sha256:17e96ad939b0974f5ce7c50d6e60984a31d5cdcd482afcaedf40c7a5c8e6594e`.
Guest digest subject:
`sha256:9affe6f563b7ed2ec85940ebcbdb86403a505010b3e63d48ab6486b7cbf939cb`.
The built holo is
`app/.prism/build/phase-7-federation-boundary.holo`,
`blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`,
375946 bytes. `holo_regenerated: no`: no embedded model input changed, and the
judge↔Prism exchange format is unchanged, so replay tests the same boundary
rather than a DDC-under-change. See
`../../apps/phase7-federation/PHASE7-SUPPLEMENT.md`, section 6.

This establishes verdict-level DDC only: a Rust-generated package, its Rust
verdict, its 35-ternary-digit projection, the Prism evaluator and the built holo agree
on the sample. It does not establish generation-level DDC, a real crossing,
receipt soundness, license legality, consumer verifier correctness or governance
approval.

## Planted defects

Each defect was planted in a **copy** under `/tmp/opencode`; the authoritative
crate was not modified for the Rust defect and the authoritative Prism app was
not modified for the Prism defects.

### 1. Rust projection downgraded impassable to absent

In `/tmp/opencode/phase7-rust-defect`, `verdict_from_digits` was changed so the
impassable branch returned code `5` instead of `6`.

Failing command: `cargo test -p phase7-federation differential`.

Diagnostic:

```text
assertion `left == right` failed: license-impassable:
  Rust judge and finite projection disagree (Impassable vs code 5)
  left: 5
 right: 6
test result: FAILED. 0 passed; 3 failed; 0 ignored; 0 measured; 5 filtered out
```

Restored result: the authoritative full test suite passes 8 + 26 tests.

### 2. Prism: dropped all-evidence condition

In `/tmp/opencode/phase7-defects/drop-all-evidence`, `witnessedCoreA` was changed
to omit the `allEvidenceWitnessed` conjunct. `prism-code check --json` failed
with 22/23 theorems proved and one contract violation:
`Phase7.witnessedVerdictNeedsAllWitnessed` was not proved by Lean's kernel.

### 3. Prism: weakened consumer-witness enforcement

In `/tmp/opencode/phase7-defects/weaken-consumer-witness`, `badWitnessClaim` was
removed from `falsified`. `prism-code check --json` failed with 22/23 theorems
proved and one contract violation:
`Phase7.witnessedClaimNeedsAllWitnessed` was not proved by Lean's kernel.

### 4. Prism: downgraded selector precedence

In `/tmp/opencode/phase7-defects/downgrade-selector`, `verdictCode` was changed
so `witnessedFlag` returned code 3 before `impassableFlag` returned code 6.
`prism-code build --json` failed with 22/23 theorems proved and two contract
violations naming `Phase7.impassableIsRefused` under `AC7-04` and
`P7-R-IMPASSE`.

Restored Prism result for all three defects: 23/23 theorems, 16 IDs, 16
scenarios, 0 contract violations and 8/8 acceptance vectors. See
`../../apps/phase7-federation/PHASE7-VERIFICATION.md` for the full diagnostics
and theorem cone.

## Open items

- No concrete current-chain Phase 7 package was supplied; chain verdict is
  `NOT_EVALUATED`.
- The Phase 6 witnessed precondition is unestablished; Phase 7 witnessed cannot
  be inferred from this report.
- Governance owner, review and approval remain `NOT_ESTABLISHED`.
- The `qortara` CLI is not installed, so no `qortara` check was run.
- Generation-level DDC, receipt soundness, license legality, consumer verifier
  correctness and governance approval are outside the machine.
- All changes are uncommitted; PRIME is not a git repository. Nothing here is a
  pull request, merge, deployment or approval.
