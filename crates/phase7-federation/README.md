# phase7-federation

A deterministic, producer-independent judge for **Phase 7 — Federation
Boundary** (AC7.0–AC7.8). The crate implements the policy in
`docs/Phase 7 Federation Boundary.md`: it classifies a supplied, versioned,
content-addressed federation package from the package alone. **It never crosses
a pin, contacts a consumer, resolves a license or regenerates a chain.**

## The boundary

| Component | Role | Judgment |
| --- | --- | --- |
| `ExternalObservationProducer`, `PackageProducer` | Producer adapter. Seals observations from an external crossing run into a package. | None. There is deliberately no `verify()` method, not even a convenience one. |
| `FederationPackage` | The only input to the judge: format version, canonical body, content digest, nine evidence items, pin map, protocol, witnesses, declarations and attestation. | Data only. |
| `evaluate(&package, &config)` | The judge. Recomputes every AC7 falsifier and returns one explicit verdict, assessment and honest sentence. | Yes. Pure: package and verifier config only. |
| `abstract_package`, `verdict_from_digits` | Projection onto the 35-ternary-digit alphabet the Prism app enumerates. | Mirrors the judge; asserted equal on every generated case. |

The judge performs no filesystem, environment, network or clock access. The
`phase7-verify` binary may *read a file* to obtain the package; that host-side
I/O is outside `evaluate`. Serialization is canonical: fixed struct field order,
`BTreeMap` evidence keys, `P7-*` findings in AC order, and no timestamp fields.
The body carries Phase 4's `license_declaration`; a missing or incomplete
declaration is `Absent` with `P7-ABSENT-LICENSE-DECLARATION`. A declaration that
declares generator or artifact licenses other than PMC/Ξ is `Failed` with
`P7-LICENSE-DECLARATION-MISMATCH`. The judge checks declaration presence,
completeness and consistency with the corrected Phase 4 premise, not license
legality.

## Seven verdicts, not a success flag

`VerdictKind` has seven distinct constructors and is exhaustively matched:

| Constructor | Code | Meaning |
| --- | ---: | --- |
| `Unreadable` | 0 | Unknown schema version or pin: no verdict was reached. |
| `Failed` | 1 | A federation claim was contradicted by the package. |
| `Claimed` | 2 | Readable, complete boundary; no second-party crossing witnessed. |
| `Witnessed` | 3 | Phase 6 witnessed, all evidence witnessed and a distinct consumer re-check established. |
| `Malformed` | 4 | Corrupt body or evidence digest. Not `Absent`, not `Failed`. |
| `Absent` | 5 | Required evidence missing. Not `Malformed`, not `Failed`. |
| `Impassable` | 6 | A mapped license boundary was declared impassable; no crossing occurred. |

`Unreadable` is not `Fail`; `Malformed` is not `Absent`; `Impassable` is not a
silent crossing. A `claimed` field does not exist on `Witnessed`, and a consumer
must pattern-match to learn anything.

Every falsification check has a stable `P7-*` ID in `checks.rs`; those IDs are on
the verdict's `findings`. Pins must be 40-character git SHAs, never version
strings. The producer adapter has no judgment method, including in a federated
run where the same package is tagged by a chain, a re-check pipeline or a
consumer witness.

## Evidence and the crossing

Each of the nine required evidence items carries `witnessed`, `claimed`, or
`absent`: pin map, re-check protocol, witness format, receipt trust, license,
revocation, transparency, cross-pin results and federation attestation.

A `Witnessed` verdict is not a receipt count. It requires:

- Phase 6 status witnessed;
- all nine items witnessed;
- a complete pin-boundary map with a named re-check per artifact;
- a second-party executable re-check and a distinct consumer witness;
- declared residual trust and declared trust assumptions for every receipt type;
- a mapped, passable license boundary;
- cross-pin revocation with a bounded replay window and explicit transparency;
- at least two distinct, explained cross-pin verdicts; and
- a federation attestation linked to the Phase 6 attestation, with no silent
  trust transfer, blind re-check, receipt-as-proof or stale pin re-use.

An impassable license step is answered `license impassable`, not crossed. The
judge does not decide whether a license grants a redistribution right; it only
checks that the boundary was mapped and the impassability declared.

## Binaries

```sh
cargo run -p phase7-federation --bin phase7-driver -- \
  --observation observation.json --producer-id pipeline-q \
  --host-class host-class-test --output package.json

cargo run -p phase7-federation --bin phase7-verify -- \
  --package package.json \
  --g1-approval g1-approval.json \
  --trusted-governance-public-key trustee-ed25519.pub

# One line per generated case: name, 35-ternary-digit vector, expected verdict text.
cargo run -p phase7-federation --bin phase7-differential -- --json

# A prism/history/1 recording for the built Prism holo.
cargo run -p phase7-federation --bin phase7-differential -- --recording
```

`phase7-driver` only produces; `phase7-verify` only judges. A `Witnessed`
sentence names the artifact, birth pin, consumer pins, consumers, protocol,
verdicts, receipt trust assumptions and statuses, license boundary, revocation
status and the retained Thompson residual. It never says merely "it crossed".

## G1 governance approval

`phase7-verify` requires a detached `prime/governance-approval/1` record and a
trusted Ed25519 public key. The record binds the SHA-256 of the exact package
file bytes, the named owner and authority, the invoked review procedure, the
UTC review time, the approval decision, and the SHA-256 fingerprint of the
trusted public key. The Ed25519 signature covers the compact UTF-8 JSON payload
returned by `governance::g1_signing_payload`, whose ordered fields are
`domain`, `package_sha256`, `owner_name`, `authority`, `review_procedure`,
`reviewed_at_utc`, `decision`, and `public_key_sha256`. The domain is
`prime-phase7-g1-approval/v1`.

The approval JSON carries `signature_ed25519` as 64-byte lowercase hex. The
public-key file contains the 32-byte Ed25519 key as lowercase hex. The verifier
rejects a missing, mismatched, malformed, or invalid approval before evaluating
the package. A valid signature proves control of the key over that package and
statement; it does not by itself prove that the key belongs to an authorized
governance owner. The public key must be authenticated and registered through
the applicable governance authority, not trusted merely because it accompanies
the approval record. Private keys must never be placed in the repository.

The signature covers the raw package file SHA-256, not `body_digest`. Any byte
change to the package therefore requires a new review and signature. Until an
authorized owner's public key and signature are supplied and verified, G1
remains unmet.

## What this does not establish

Verifying this judge is not the same as crossing a boundary. No concrete
Phase 7 package for the current chain has been supplied, and the Phase 6
witnessed precondition is unestablished, so the chain verdict is
`NOT_EVALUATED`. The seven constructors form a total partition of valid inputs;
the replay suite is sampled (90 of 3^35 possible 35-ternary-digit projections),
not exhaustive;
and the demonstrated DDC is verdict-level only. Generation-level DDC, receipt
soundness, consumer verifier correctness, license legality and governance
approval are not established by this crate.

See [VERIFICATION.md](VERIFICATION.md) for the Rust gates and planted defects,
and `../../apps/phase7-federation/PHASE7-VERIFICATION.md` for the Prism model,
theorem cone, replay bridge and current-chain statement.

## Verification

```sh
cargo check -p phase7-federation --all-targets
cargo test -p phase7-federation
```
