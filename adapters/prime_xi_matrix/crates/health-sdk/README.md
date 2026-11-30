# health-sdk

ZK consent SDK for Multiplicity: builds a Groth16-compatible consent witness (Poseidon commitment + nullifier), encodes public signals, and packs proofs for on-chain verification. Exposed to JavaScript through `wasm-bindgen`.

**Current status: ❌ Broken — does not compile.** The manifest fails to parse, the declared path dependency `../alp` does not exist on this tree, and two crates used by `src/lib.rs` are not declared in `Cargo.toml`. Nothing in this crate is currently buildable or testable. See [Build blockers](#build-blockers-p0) and [Verification status](#verification-status).

> Provenance: `src/lib.rs` is byte-identical to `Phase Mirror/assets/foundry/crates/health-sdk/src/lib.rs` (verified with `diff`, exit 0). This module appears to be an extracted copy that did not carry its workspace, sibling crate, or dependency declarations with it.

---

## Contents

- [Layout](#layout)
- [What it does](#what-it-does)
- [Public API](#public-api)
- [Data flow](#data-flow)
- [Build blockers (P0)](#build-blockers-p0)
- [Proof debt and simulation](#proof-debt-and-simulation)
- [Verification status](#verification-status)
- [Tests](#tests)
- [Reproducing the failures](#reproducing-the-failures)
- [Remediation checklist](#remediation-checklist)

---

## Layout

```
health-sdk/
├── Cargo.toml     # 15 lines; workspace-inherited fields, 7 dependencies
├── README.md      # this file
└── src/
    └── lib.rs     # 575 lines: types, conversions, consent core, WASM bindings, 5 tests
```

No `tests/`, no `examples/`, no `build.rs`, no wasm-pack/npm packaging config, no CI workflow referencing this crate (`.github/` contains only community templates).

---

## What it does

The crate implements a consent proof pipeline over BN254:

| Concern | Function | Location |
|---|---|---|
| Field modulus `P` (BN254 scalar field) | `P_MOD` | `src/lib.rs:7` |
| Consent commitment `Poseidon(Poseidon(purpose,scope), Poseidon(provider,patient), Poseidon(expiry,delta), secret)` | `compute_consent_commitment` | `src/lib.rs:251` |
| Nullifier `Poseidon(secret, provider_pk)` | `compute_nullifier` | `src/lib.rs:258` |
| Witness JSON + public signals | `to_witness` | `src/lib.rs:262` |
| Deterministic 10-element public signal ordering | `encode_public_signals` | `src/lib.rs:298` |
| Groth16 `pi_a`/`pi_b`/`pi_c` → Solidity calldata `{pA,pB,pC,pub}` | `pack_for_contract` | `src/lib.rs:313` |

Public signal order (fixed, 10 elements): `purpose_id, scope_hash, provider_pk, patient_pk, expiry_epoch, now_epoch, delta_bound, consent_commitment, consent_root, nullifier`.

Supporting conversions:

- `parse_str_to_u256` (`src/lib.rs:51`) — decimal or `0x`-hex string → `U256`; decimal path reduces mod `P` via `mul_mod`/`add_mod`.
- `u256_to_decimal_string` (`src/lib.rs:101`) — base-10 export by 64-bit limb division.
- `js_to_u256` (`src/lib.rs:72`) and `get_field_*` helpers (`src/lib.rs:118`–`208`) — JS → Rust coercion for numbers, strings, arrays, and `toString()` fallbacks.
- `parse_consent_params` (`src/lib.rs:210`) — JS object → `ConsentParams`; `nowEpoch` defaults to wall-clock (`src/lib.rs:220`–`229`).

---

## Public API

### Rust

| Item | Kind | Line |
|---|---|---|
| `ConsentParams` | struct (private inputs incl. `consent_secret`, Merkle path) | `src/lib.rs:14` |
| `ConsentPublicSignals` | struct (`Serialize`/`Deserialize`) | `src/lib.rs:29` |
| `ConsentWitnessAndPub` | struct (`witness: serde_json::Value`, `pub_signals`) | `src/lib.rs:43` |
| `parse_str_to_u256`, `js_to_u256`, `u256_to_decimal_string` | conversion fns | `src/lib.rs:51`, `:72`, `:101` |
| `compute_consent_commitment`, `compute_nullifier` | core fns | `src/lib.rs:251`, `:258` |
| `to_witness`, `encode_public_signals` | core fns | `src/lib.rs:262`, `:298` |
| `pack_for_contract` | core fn | `src/lib.rs:313` |

### WASM / JS exports

| `js_name` | Rust fn | Line | Behaviour today |
|---|---|---|---|
| `encodePublicSignals` | `wasm_encode_public_signals` | `src/lib.rs:367` | Returns `BigInt[]` of 10 hex-parsed values |
| `computeConsentCommitment` | `wasm_compute_consent_commitment` | `src/lib.rs:383` | Real Poseidon commitment; `_poseidon_fn` argument is accepted and **ignored** |
| `computeNullifier` | `wasm_compute_nullifier` | `src/lib.rs:392` | Real Poseidon nullifier; `_poseidon_fn` ignored |
| `toWitness` | `wasm_to_witness` | `src/lib.rs:401` | Real witness + public signals; `_poseidon_fn` ignored |
| `proveConsent` | `wasm_prove_consent` | `src/lib.rs:409` | ⚠️ **Returns a hard-coded mock proof** |
| `verifyConsent` | `wasm_verify_consent` | `src/lib.rs:425` | ⚠️ **Returns `true` for any non-null proof** |
| `packForContract` | `wasm_pack_for_contract` | `src/lib.rs:433` | Real calldata packing with shape validation |
| `buildAndProve` | `wasm_build_and_prove` | `src/lib.rs:450` | Real witness/public signals + ⚠️ **mock proof** |

---

## Data flow

```
JS params object
   └─ parse_consent_params (src/lib.rs:210)
        ├─ compute_consent_commitment (251)  ─┐
        ├─ compute_nullifier (258)            ├─ Poseidon over multiplicity_alp::hash::U256
        └─ to_witness (262)                   ─┘
             ├─ witness JSON  (decimal strings, pathElements/pathIndices)
             └─ pub_signals   (10 × U256)
                  ├─ encode_public_signals (298) → BigInt[]
                  └─ pack_for_contract (313)     → {pA, pB, pC, pub}   [after proving]
```

Merkle membership (`consent_root`, `path_elements`, `path_indices`) is passed through to the witness verbatim; no Merkle root recomputation exists in this crate.

---

## Build blockers (P0)

Each item below was reproduced on this tree; the first one halts `cargo` before any compilation begins.

| # | Blocker | Evidence |
|---|---|---|
| 1 | **Workspace inheritance cannot resolve.** `Cargo.toml:2-6` inherits `version`, `authors`, `edition`, `license` from `workspace.package`, but the root `Cargo.toml` defines no `[workspace.package]` (it defines only `[workspace]`, `[patch.crates-io]`, and a member list). `health-sdk` is also absent from the root member list (`Cargo.toml:3-10`). | `error: failed to parse manifest ... inheriting `edition` from workspace root manifest's `workspace.package.edition` ... not defined` |
| 2 | **Path dependency `../alp` does not exist.** `Cargo.toml:15` declares `multiplicity-alp = { path = "../alp" }`; there is no `Multiplicity/alp` directory. | `ls: cannot access '.../Multiplicity/alp': No such file or directory` |
| 3 | **Required module is not on this tree.** `src/lib.rs:5` imports `multiplicity_alp::hash::{poseidon_hash, U256}`. Repo-wide search for `pub fn poseidon_hash` / `pub struct U256` finds no crate exposing a `hash` module with that signature; the only `multiplicity-alp` crates on tree (`.../ataraxia/crates/alp`, `.../the-commander/crates/alp`) expose `UnitIdentity`/`PETCVector`/`GraphemeDecomposer`, not Poseidon or `U256`. | `grep -rn "pub fn poseidon_hash\|pub struct U256" --include=*.rs` → no matching `multiplicity-alp` definition |
| 4 | **Undeclared crates.** `src/lib.rs:55` calls `hex::decode`; `src/lib.rs` references `js_sys::*` 24 times. Neither `hex` nor `js_sys` appears in `Cargo.toml:8-15`. | `grep -c "hex::" src/lib.rs` → 1; `grep -c "js_sys::"` → 24; `grep -c "anyhow\|thiserror" src/lib.rs` → 0 |
| 5 | **Unused declared deps.** `anyhow` and `thiserror` (`Cargo.toml:10-11`) have zero references in `src/lib.rs`. | count → 0 |

`U256` API surface this file requires (unverifiable until an `alp` provider exists): `zero`, `is_zero`, `from_u64`, `from_big_endian`, `mul_mod`, `add_mod`, `to_hex`, and the public `.0` 4×`u64` limb field (`src/lib.rs:109-112`).

---

## Proof debt and simulation

Per Phase Mirror zero-tolerance for simulation (`AGENTS.md`), these are logged as open proof debt — they are **not** production paths and must not be presented as such:

| ID | Location | Issue |
|---|---|---|
| `HS-MOCK-01` | `src/lib.rs:411-420` | `proveConsent` returns a constant JSON proof (`pi_a: 1111111111 …`) instead of running a prover against `_wasm_path`/`_zkey_path`. |
| `HS-MOCK-02` | `src/lib.rs:455-464` | `buildAndProve` emits the same constant proof alongside otherwise-real witness/public signals. |
| `HS-MOCK-03` | `src/lib.rs:426-431` | `verifyConsent` performs no cryptographic check: it returns `Ok(true)` for any non-null `proof` and `public_signals`, ignoring `_vkey`. This is an acceptance oracle with no soundness. |
| `HS-FLT-01` | `src/lib.rs:76-78`, `:124-126` | JS numbers are coerced `f64 as u64` / `f64 as u64` — lossy for any value above 2^53, including epoch and `delta_bound` fields. |
| `HS-FLT-02` | `src/lib.rs:222-229` | `now_epoch` falls back to `std::time::SystemTime::now()` when `nowEpoch` is omitted. Reproducibility of the witness then depends on wall clock; on `wasm32-unknown-unknown` this call site is a panic risk (not yet exercised — the crate does not compile). |
| `HS-MERKLE-01` | `src/lib.rs:231-232`, `:278-279` | `path_elements`/`path_indices` are forwarded to the witness unchecked; this crate never recomputes `consent_root`, so membership correctness rests entirely on the external circuit. |

---

## Verification status

| Claim | Status | Evidence |
|---|---|---|
| Manifest parses / crate compiles | ❌ Broken | Blocker 1 reproduced; `cargo check` stops at manifest parse |
| Path dependency resolves | ❌ Broken | Blocker 2 (`../alp` absent) |
| `multiplicity_alp::hash` available on tree | ❌ Broken | Blocker 3 (no provider crate) |
| Declared deps sufficient | ❌ Broken | Blocker 4 (`hex`, `js_sys` undeclared) |
| Unit tests pass | ⏳ Cannot run | 5 tests exist (`src/lib.rs:487`, `:496`, `:505`, `:529`, `:559`) but the crate never reaches compilation |
| Commitment / nullifier logic | ⚠️ Partial — on tree, untested | `src/lib.rs:251-260`, mirrored from the Foundry copy |
| Public signal encoding | ⚠️ Partial — on tree, untested | `src/lib.rs:298-311` |
| Contract packing | ⚠️ Partial — on tree, untested | `src/lib.rs:313-363` with shape validation only |
| Real proof generation | ❌ Broken / simulated | `HS-MOCK-01`, `HS-MOCK-02` |
| Real proof verification | ❌ Broken / simulated | `HS-MOCK-03` |
| WASM package buildable | ❌ Broken | No `wasm-pack`/npm config, and blockers 1-4 apply to `wasm32-unknown-unknown` too |
| CI coverage | ❌ None | `.github/` has no workflows; root `Makefile` has no `health-sdk` target |

---

## Tests

Five unit tests are present in `src/lib.rs:483-575`:

| Test | Line | Covers |
|---|---|---|
| `test_u256_to_decimal_string` | `src/lib.rs:487` | Round-trip for `1234567890` and zero |
| `test_parse_str_to_u256` | `src/lib.rs:496` | Decimal and `0x49ca` hex parsing |
| `test_compute_commitment_and_nullifier` | `src/lib.rs:505` | Non-zero, distinct commitment vs. nullifier |
| `test_to_witness_and_signals` | `src/lib.rs:529` | Field propagation into `pub_signals`; 10-element encoding; `encoded[9] == nullifier` |
| `test_pack_for_contract` | `src/lib.rs:560` | `pA`/`pB`/`pC`/`pub` mapping from a synthetic proof |

None of them can be executed until the P0 blockers are cleared. Note that `test_compute_commitment_and_nullifier` asserts only non-zero/distinct outputs — it does not pin a known Poseidon vector, so it would not catch a change in hash parameters.

---

## Reproducing the failures

```bash
cd health-sdk
cargo check --offline
# error: failed to parse manifest at `.../health-sdk/Cargo.toml`
#   Caused by: error inheriting `edition` from workspace root manifest's
#              `workspace.package.edition`
#   Caused by: `workspace.package.edition` was not defined

ls ../alp
# ls: cannot access '../alp': No such file or directory
```

---

## Remediation checklist

Ordered by what unblocks compilation first:

1. **Provide the field/hash substrate.** Either add `multiplicity-alp` (or an equivalent crate) at `../alp` exposing `hash::{poseidon_hash, U256}` with the API listed above, or repoint `Cargo.toml:15` to an existing on-tree provider. Blockers 2 and 3 are the same decision.
2. **Fix the manifest.** Add `[workspace.package]` keys (or literal `edition`/`version`/`license` fields) and add `"health-sdk"` to the root `Cargo.toml` member list.
3. **Declare missing deps:** `hex`, `js_sys`; drop unused `anyhow`/`thiserror`.
4. **Pin Poseidon test vectors** so `test_compute_commitment_and_nullifier` becomes a regression guard rather than a smoke test.
5. **Eliminate simulation (`HS-MOCK-01..03`)** — wire `proveConsent` to a real prover, and make `verifyConsent` either call a real verifier or be removed/renamed so no caller can mistake it for a check.
6. **Replace lossy coercions (`HS-FLT-01`)** with string/`BigInt` parsing for all field elements above 2^53.
7. **Add packaging and CI:** `wasm-pack build`, a crate-level `cargo test -p health-sdk` job, and a CI workflow entry.

Related on-tree records: `Phase Mirror/.../docs/adr/accepted/ADR-MIG-001-rust-package-migration.md` (packages `health-sdk` as `crates/health-sdk` + WASM), `Agency/Legacy/OPEN_CORE_MANIFEST.md` (describes `health-sdk` as "Operational vital signs instrumentation" — note this description does not match the consent-ZK implementation in `src/lib.rs`).

---

*Status of every claim in this file is reproducible from the commands above against the current tree. Last analysed: 2026-10-12.*
