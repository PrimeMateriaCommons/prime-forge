# phase6-audit

A deterministic, producer-independent judge for **Phase 6 — Fixed Point /
Convergence** (AC6.0–AC6.10). The crate implements the policy in
`Phase 6 Fixed Point Convergence.md`: it classifies a supplied, versioned,
content-addressed package from the package alone. **It never regenerates the
chain.**

## The boundary

| Component | Role | Judgment |
| --- | --- | --- |
| `ExternalObservationProducer`, `PackageProducer` | Producer adapter. Seals observations from an external regeneration run into a package. | None. There is deliberately no `verify()` method, not even a convenience one. |
| `Phase6Package` | The only input to the judge: format version, canonical body, content digest, five evidence items. | Data only. |
| `evaluate(&package, &config)` | The judge. Recomputes every AC falsifier and returns one explicit verdict. | Yes. Pure: package and verifier config only. |
| `abstract_package`, `verdict_from_digits` | Projection onto the 22-digit alphabet the Prism app enumerates. | Mirrors the judge; checked against it on every generated case. |

The judge performs no filesystem, environment, network or clock access. The
`phase6-verify` binary may *read a file* to obtain the package; that host-side
I/O is outside `evaluate`. Serialization is canonical: fixed struct field order,
`BTreeMap` evidence keys, `P6-*` findings in AC order, and no timestamp fields.

## Seven verdicts, not a success flag

`VerdictKind` has seven distinct constructors and is exhaustively matched:

| Constructor | Code | Meaning |
| --- | ---: | --- |
| `Unreadable` | 0 | Unknown schema version or pin: no verdict was reached. |
| `Failed` | 1 | A claim was contradicted by the package. |
| `DeclaredNonConvergence` | 2 | Termination was recorded without a fixed point. |
| `Claimed` | 3 | Manifest-conforming fixed point; non-injection *declared*, not established. |
| `Witnessed` | 4 | Fixed point with independent DDC, second-party witness and all evidence witnessed. |
| `Malformed` | 5 | Corrupt body or evidence digest. Not `Absent`, not `Failed`. |
| `Absent` | 6 | Required evidence missing. Not `Malformed`, not `Failed`. |

`Unreadable` is not `Fail`; `Malformed` is not `Absent`. A `claimed` field does
not exist on `Witnessed`, and a consumer must pattern-match to learn anything.

Every falsification check has a stable `P6-*` ID in `checks.rs`; those IDs are on
the verdict's `findings`, and `MALFORMED_IDS` / `ABSENT_IDS` drive the priority
above. Pins must be 40-character git SHAs, never version strings.

## Per-item evidence

Each of the five required evidence items carries `witnessed`, `claimed`, or
`absent`. Thompson `absent` is a residual that was not observed and therefore
fails; Thompson `claimed` is an allowed declared residual and closes `Claimed`,
not `Witnessed`. DDC closes `Witnessed` only with pipeline independence,
independence evidence, a second-party signature and all five items witnessed.

## Binaries

```sh
cargo run -p phase6-audit --bin phase6-driver -- \
  --observation observation.json --producer-id pipeline-q \
  --host-class host-class-test --output package.json

cargo run -p phase6-audit --bin phase6-verify -- --package package.json

# One line per generated case: name, 22-digit vector, expected verdict text.
cargo run -p phase6-audit --bin phase6-differential -- --json

# A prism/history/1 recording for the built Prism holo.
cargo run -p phase6-audit --bin phase6-differential -- --recording
```

`phase6-driver` only produces; `phase6-verify` only judges. The producer is
never the judge, including in a federated run where the same package is tagged
by a chain, a DDC pipeline, or a second-party witness.

Verifying this judge is not the same as judging the chain: no concrete
Phase 6 package for the current chain has been supplied, so the chain verdict
is `NOT_EVALUATED`. The seven constructors form a total partition of valid
inputs; the replay suite is sampled, not exhaustive; and the demonstrated DDC
is verdict-level only. See `VERIFICATION.md` and
`../../apps/phase6-verdict/PHASE6-VERIFICATION.md` for the trust declaration.

## Verification

See [VERIFICATION.md](VERIFICATION.md) for the Rust gates, the planted defects,
their exact diagnostics, and the restored results. The Prism side and the
Rust ↔ Prism replay are recorded in
`../../apps/phase6-verdict/PHASE6-VERIFICATION.md`.
