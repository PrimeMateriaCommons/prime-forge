# Current-chain tooling status

This page records development tooling for the approved
`docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md` runbook. It is engineering
documentation, not current-chain evidence and not an execution record.

## Pre-judge package structural check

Added `crates/phase7-federation/bin/phase7-package-check.rs` and registered it
in `crates/phase7-federation/Cargo.toml`.

```sh
cd PRIME/crates
cargo run -q -p phase7-federation --bin phase7-package-check -- \
  --package /absolute/path/inside/PRIME/package.json
```

The tool validates only:

- `format == phase7/package/1`;
- `body_digest` equals `compute_digest(&body)`;
- the evidence map contains exactly the nine canonical labels.

It emits `phase7/package-check/1` JSON, including `package_sha256`,
`evaluator_invoked: false`, and named `errors`. Exit codes:

| Exit | Meaning |
| ---: | --- |
| `0` | structure passes |
| `1` | structural failure named in `errors` |
| `2` | package unreadable/unparseable |

It **never** calls `evaluate()`, never writes a verdict, and never writes a
`RESULT.md`. Four unit tests cover the canonical fixture, body-digest tamper,
evidence-key missing/extra drift, and format drift.

**Instrument test-count note:** those four tests are attached to the
`phase7-package-check` binary target, so a later G4 run will observe 12 unit
tests instead of the runbook's frozen 8. That is a permitted "new test added by
commit <sha>" drift, not a removal. The drift must be recorded in
`preconditions.md` at that run with the then-current commit; this tooling
change does not itself establish or alter G4.

## Fail-closed §3 freeze helper

Added `scripts/current-chain-freeze.py`.

```sh
cd PRIME
python3 scripts/current-chain-freeze.py \
  --package /absolute/path/inside/PRIME/package.json \
  --g1-record docs/evidence/current-chain-refs/g1.md \
  --g2-record docs/evidence/current-chain-refs/g2.md \
  --g2-ddc-record docs/evidence/current-chain-refs/g2-ddc.md
```

It implements only §3 of the runbook:

1. verifies the PRIME root markers;
2. requires the package and all three gate reference files to exist inside
   `PRIME/`;
3. runs `phase7-package-check` before any canonical write;
4. creates `docs/evidence/current-chain/<package-sha256>/`;
5. copies the package and writes `git-head.txt`, `package.sha256`,
   `config.json`, `config.sha256`, `config-source.sha256`,
   `config-source.gitsha`, and `preconditions.md`;
6. writes `freeze-report.json` with `status: frozen_preconditions_only`.

The script stages every record in a temporary directory inside
`docs/evidence/current-chain/` and publishes it as
`docs/evidence/current-chain/<package-sha256>/` only after all required files
exist. The staging directory is removed on any failure. It stops before a
canonical write when the root markers are absent, the package is outside PRIME,
a gate reference is missing or outside PRIME, the package fails structural
checking, the copied digest disagrees, or the evidence directory already
exists. It never writes a verdict, invokes `evaluate()`, or creates
`RESULT.md`.

Gate reference files are **operator-supplied**. The script records their paths
but does not validate authenticity, satisfy G1/G2, or establish phase history.

## What is not implemented yet

The freeze helper deliberately stops before:

- §4 instrument verification (Rust, Prism, replay);
- G4/G5 observation and replacement of their `pending` values;
- §5 judge invocation;
- §6 verdict interpretation;
- §8 `RESULT.md` generation;
- `crossing.md` or any crossing establishment.

Those steps remain future work and must stay fail-closed. No synthetic package,
replay fixture, or local harness report may substitute for a supplied
`phase7/package/1` artifact.

## Tests

`python3 scripts/test-current-chain-freeze.py -v` checks that missing root
markers, outside-PRIME packages, outside-PRIME gate references, and missing
gate references all stop before any evidence directory is created. It also
checks that template rendering fills observed values while leaving G4/G5
`pending`.

See `SELF-TEST-RECORDS.md` for the broader fail-then-pass harness register.

## Boundary statement

```text
Current-chain verdict: NOT_EVALUATED
crossing_verdict: NOT_ESTABLISHED
machine_usability: NOT_ESTABLISHED
G1 (governance): unmet
G2 (Phase 6 + gen-level DDC): unmet
G3 (versioned package): unmet
G4 / G5: pending per-run establishment
```

Nothing in this tooling establishes a verdict, a governance approval, a
witnessed Phase 6, generation-level DDC, license legality, receipt soundness,
consumer verifier correctness, revocation reach, or a real boundary crossing.
