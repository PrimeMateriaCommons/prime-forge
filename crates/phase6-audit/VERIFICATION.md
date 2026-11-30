# Phase 6 Rust audit — verification evidence

This is project-owned verification documentation. The universal Prism policy
files are not edited here. All commands were run from
`/run/media/multiplic/AGI/prismagi/mount/PRIME/crates` unless a working directory
is shown.

## What this does not say about the chain

These gates verify the judge; they do not supply a `Phase6Package` for the
current chain. No such versioned, content-addressed package was found or
supplied, so the current-chain verdict is `NOT_EVALUATED` — not `Absent`,
`Claimed`, or `Witnessed`. `Absent` requires a readable package with missing
evidence; with no package, `evaluate` was never invoked. The seven constructors
are a total partition of valid inputs, listed with the totality and trust
statements in `apps/phase6-verdict/PHASE6-VERIFICATION.md`. The 84-case replay
is sampled (of 3^22 possible projections), and the DDC it demonstrates is at
the verdict level only; generation-level DDC remains pending.

## Restored result

| Gate | Command | Result |
| --- | --- | --- |
| Type check | `cargo check -p phase6-audit --all-targets` | exit 0; `Finished dev profile`; no warnings or errors |
| Unit + integration | `cargo test -p phase6-audit` | exit 0; 37 unit tests and 15 integration tests passed; 0 failed |
| Projection agreement | `cargo test -p phase6-audit differential -- --nocapture` | `every_generated_case_agrees_with_its_projection ... ok` |
| All-witnessed rule | `cargo test -p phase6-audit differential::tests::partial_ddc_evidence_does_not_close_witnessed` | a partial DDC package closes `Claimed`; the same package with `witnessed_claimed` set closes `Failed` with `P6-WITNESSED-CLAIM-UNSUPPORTED` |
| Case generation | `cargo run --quiet -p phase6-audit --bin phase6-differential -- --json` | 84 deterministic cases, all 22 digits long, covering codes 0–6 |
| Prism replay | see `apps/phase6-verdict/PHASE6-VERIFICATION.md` | 84 generated cases replayed on the built holo with `divergenceCount: 0` |

The 15 integration tests include the required negative controls:
`unrecognized_package_format_is_cannot_read`, `unrecognized_pin_is_cannot_read_not_a_failure`,
`corrupt_body_digest_is_malformed_not_failed`,
`corrupt_evidence_digest_is_malformed_not_absent`,
`hidden_thompson_residual_is_absent_not_failed`,
`oscillation_labeled_fixed_point_fails`, `cross_tool_inconsistency_fails`,
`undeclared_cone_expansion_fails`, `divergent_record_terminates_without_finding`,
and `fully_witnessed_ddc_closes_witnessed`. Each assertion names the verdict
class and, where applicable, the `P6-*` check ID.

The purity gate is `verdict::tests::verdict_is_a_pure_function_of_package_and_config`:
two independently constructed but equal configurations produce byte-identical
serialized verdicts, the evidence map is a sorted `BTreeMap`, and the verdict
JSON contains no `timestamp` or `observed_at` field.

## Planted defect: malformed collapsed into failed

A defect was planted in a **copy** of the crate at
`/tmp/opencode/rust-defect/crates`: `abstraction.rs`'s
`verdict_from_digits` was changed from

```rust
} else if at(21) == 1 {
    5
```

to return `1` instead. This makes the projection disagree with the judge for a
corrupt digest while leaving the Rust evaluator itself unchanged.

Failing command:

```sh
cd /tmp/opencode/rust-defect/crates
cargo test -p phase6-audit differential
```

Diagnostic:

```text
---- differential::tests::every_generated_case_agrees_with_its_projection stdout ----
thread 'differential::tests::every_generated_case_agrees_with_its_projection' panicked at phase6-audit/src/differential.rs:51:5:
assertion `left == right` failed: case malformed-digest diverged: Rust=Malformed abstraction=1
  left: 1
 right: 5
test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 35 filtered out
```

Restored result: the authoritative crate was never modified; after the restore,
`cargo test -p phase6-audit differential -- --nocapture` passes, and the full
`cargo test -p phase6-audit` gate reports 37 + 15 passing tests.

## What the differential generator asserts before replay

Every generated case is produced by sealing an observation with the
judgment-free producer adapter, calling `evaluate`, projecting the package to
22 digits with `abstract_package`, and asserting `projection.code ==
evaluate.kind.as_code()` **before** the case is emitted. The generated suite
includes curated unrecognized-format, unrecognized-pin, malformed, absent,
failed, non-convergent, claimed, witnessed, partial-DDC and falsification
cases plus 64 seeded property cases. It asserts that all seven codes are
exercised. `ddc-partial-evidence` proves that an established non-injection
result alone cannot produce `Witnessed`; `ddc-partial-evidence-claimed` proves
that dressing that package as witnessed fails with
`P6-WITNESSED-CLAIM-UNSUPPORTED`.
