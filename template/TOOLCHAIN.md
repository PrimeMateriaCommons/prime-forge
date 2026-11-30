# Toolchain Plane (ADR-PML-057)

One monorepo toolchain authority, with documented per-package deltas.

## Root pin

The repository-root `lean-toolchain` (`leanprover/lean4:v4.34.0-rc2`) is the
single alignment target. Any `lake`/`lean` invocation at the monorepo root, and
the `toolchain-plane` cross-pin job (Section below), run under the root pin.

Every package `lean-toolchain` file must either equal the root pin (delta `0`)
or declare a recorded delta against it. A pin that is neither is a plane
violation: `scripts/check_lake_toolchain.sh` and `scripts/toolchain-plane.py
--check` both refuse it.

## Recorded deltas

| Package | Pin | Relationship to root pin |
| :--- | :--- | :--- |
| `packages/Foundry` | `leanprover/lean4:v4.34.0-rc2` | delta `0` (same plane; Foundry formal core is authored and CI-gated here) |
| `packages/Foundry/packages/LexLean` | `leanprover/lean4:v4.32.1` | delta `-2` (LexLean `SPEC.md` §8.2 / `CF-14` require exactly 4.32.1; the pin is normative, see `packages/Foundry/packages/LexLean/README.md`) |
| `packages/Foundry/packages/PrismPM` | `leanprover/lean4:v4.32.1` | delta `-2` (PrismPM verification harness is pinned to the LexLean plane) |

Derived pins inside a package (fixtures, examples, generated projects) are
inventoried by `scripts/toolchain-plane.py` and must match their package's
declared pin; a fixture that pins anything else is recorded as
`undeclared-pin` and is a gate failure.

## Skeleton guard

`scripts/check_lake_toolchain.sh` reproduces the PATH-shadowing failure class
that previously broke `lake test`: the first `lake`/`lean` on PATH must answer
the pin its project declares. The monorepo guard checks the root pin against
the resolved binaries and asserts the declared package pins exist via elan.
Failure means a stale standalone binary is on PATH before the pinned
toolchain.

## Cross-pin attestation (data, non-normative)

`scripts/toolchain-plane.py --refresh` elaborates every LexLean example
generated module under the *root* pin (4.34.0-rc2) and records per-module
pass/failure and a `#print axioms` diff against the same module elaborated
under the LexLean-pinned plane (4.32.1). Output is committed to
`state/toolchain-plane.json` and consumed by the Foundry ADR ledger
(`packages/Foundry/docs/adr/README.md`).

This job produces *evidence about* the 4.32.1 plane while running from the
4.34 plane. It does NOT weaken LexLean's `SPEC.md` §8.2 rejection of any
non-4.32.1 verification environment; it never claims a LexLean verdict beyond
the recorded delta.

## Gate

`scripts/toolchain-plane.py --check` recomputes the light-resolution fields
(root pin, resolved binaries, package inventory) and fails when the recorded
`state/toolchain-plane.json` digest differs from the actual resolution. The
heavy cross-pin elaboration runs only on `--refresh`.