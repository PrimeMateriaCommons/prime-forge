# Current-Chain Verification Instructions

**Status:** Instruction set only. It is not execution evidence, not a governance approval, and not a crossing record.

**Date:** 2026-11-26

**Production boundary:** run and record everything inside `PRIME/`. Canonical evidence belongs under `docs/evidence/current-chain/<package-sha256>/`. Do not write current-chain evidence into a parent repository, an external governance tree, or a machine-local cache.

**Non-negotiable reporting state:**

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

This header applies until a `RESULT.md` is written for a supplied package. Once `RESULT.md` exists, the `chain_verdict` in that file supersedes this header for that package's evaluation. The crossing and not-established lists remain `NOT_ESTABLISHED` regardless.

---

## 1. Hard preconditions

These gates are ordered. If any gate is unmet, record the gate result and stop. Do not substitute a fixture, a synthetic package, or a replay result for a missing gate.

| Gate | Required record | Failure action |
| --- | --- | --- |
| G1 Governance | Named owner, review procedure, and approval record for receiving and acting on a verdict | Stop. `machine_usability: NOT_ESTABLISHED`. |
| G2 Phase 6 | A witnessed Phase 6 result, including generation-level DDC for the Phase 6-to-Phase 7 bridge | Stop. `Witnessed` is ineligible. |
| G3 Package | A versioned, content-addressed `phase7/package/1` package supplied for the current chain | Stop. `NOT_EVALUATED` remains canonical. |
| G4 Instrument | Rust judge, Prism model, and replay bridge verified at their recorded pins | Stop. Do not judge with an unverified instrument. |
| G5 Jurisdiction | All inputs, outputs, and evidence stored inside `PRIME/` | Stop. Do not publish evidence from an uncontrolled tree. |

As of this document, G1, G2, and G3 are unmet. G4 and G5 are **not asserted globally**: each run must establish and record them in `preconditions.md` and `RESULT.md` as described below. These instructions are a runbook for the future, not a claim that verification has been performed.

---

## 2. Input and config contract

The judge accepts only a concrete `FederationPackage`:

- `format` must be `phase7/package/1`, unless an explicit, recorded `--supported-format` extension is supplied.
- `body_digest` must equal the canonical SHA-256 digest of `body`; otherwise the result is `Malformed`.
- Every pin in the body must be understood under `VerifyConfig`; otherwise the result is `Unreadable`.
- The evidence map must contain **exactly** these nine labels, no more and no fewer:
  `pin_map`, `recheck_protocol`, `witness_format`, `receipt_trust`, `license_boundary`, `revocation_plan`, `transparency_status`, `cross_pin_results`, `federation_attestation`.

  The judge ignores extra evidence keys and reports a missing canonical key as `Absent`. This runbook is stricter: extra keys are rejected as schema drift before judging; missing keys are rejected before judging rather than being allowed to reach the `Absent` path.
- `body.license_declaration` must be present and complete; otherwise the license evidence is `absent` and the verdict can be `Absent`.
- License values are checked token-level against the corrected Phase 4 premise, not as legal titles:
  - generator and artifact must contain `pmc/ξ`;
  - source must contain `pmc/ξ`, or `mit`/`apache` under `legacy_pending` or `hybrid`;
  - `relicensed` source must contain `pmc/ξ`.

The producer adapter is not a verifier. It has no `verify()` method. `phase7-driver` only seals an observation; `phase7-verify` is the only judging path through `evaluate(&package, &config)`.

### Config source

`phase7-verify` does **not** accept a `--config` flag. It constructs `VerifyConfig::default()` internally and extends it only with repeatable `--supported-format` and `--supported-pin` flags. Any such extension must be recorded in `preconditions.md`; otherwise the defaults below apply:

```json
{
  "source": "phase7_federation::VerifyConfig::default()",
  "supported_formats": ["phase7/package/1"],
  "supported_pin_shas": [
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    "cccccccccccccccccccccccccccccccccccccccc",
    "dddddddddddddddddddddddddddddddddddddddd",
    "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
  ]
}
```

This JSON is written to `$EVIDENCE_DIR/config.json`; `config_sha256` is the SHA-256 of that serialized file. It is an evidence record of the defaults, not an input file passed to the judge. The source blob that defines the default (`crates/phase7-federation/src/verdict.rs`) is recorded separately as `config_source_sha256` and `config_source_git_object`, so a reader can both recompute the serialized hash and diff the declaring source at the recorded `git_head`.

---

## 3. Freeze the workspace

From the PRIME root:

```sh
set -euo pipefail

PRIME_ROOT="$(pwd)"
[ -f "$PRIME_ROOT/crates/Cargo.toml" ] \
  && [ -f "$PRIME_ROOT/apps/phase7-federation/PHASE7-SUPPLEMENT.md" ] \
  || { echo "not at PRIME root"; exit 1; }

PACKAGE="/absolute/path/inside/PRIME/to/package.json"
case "$PACKAGE" in
  "$PRIME_ROOT"/*) ;;
  *) echo "package is outside PRIME"; exit 1 ;;
esac
[ -f "$PACKAGE" ] || { echo "package missing: $PACKAGE"; exit 1; }

PKG_SHA="$(sha256sum "$PACKAGE" | awk '{print $1}')"
EVIDENCE_DIR="$PRIME_ROOT/docs/evidence/current-chain/$PKG_SHA"
mkdir -p "$EVIDENCE_DIR/replay"

cp "$PACKAGE" "$EVIDENCE_DIR/package.json"
[ "$(sha256sum "$EVIDENCE_DIR/package.json" | awk '{print $1}')" = "$PKG_SHA" ] \
  || { echo "copied package digest mismatch"; exit 1; }

git rev-parse HEAD > "$EVIDENCE_DIR/git-head.txt"
sha256sum "$PACKAGE" > "$EVIDENCE_DIR/package.sha256"

cat > "$EVIDENCE_DIR/config.json" <<'JSON'
{
  "source": "phase7_federation::VerifyConfig::default()",
  "supported_formats": ["phase7/package/1"],
  "supported_pin_shas": [
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    "cccccccccccccccccccccccccccccccccccccccc",
    "dddddddddddddddddddddddddddddddddddddddd",
    "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
  ]
}
JSON
sha256sum "$EVIDENCE_DIR/config.json" > "$EVIDENCE_DIR/config.sha256"
sha256sum "$PRIME_ROOT/crates/phase7-federation/src/verdict.rs" \
  > "$EVIDENCE_DIR/config-source.sha256"
git hash-object "$PRIME_ROOT/crates/phase7-federation/src/verdict.rs" \
  > "$EVIDENCE_DIR/config-source.gitsha"

python3 - "$EVIDENCE_DIR/package.json" <<'PY'
import json, sys
expected = sorted([
    "pin_map",
    "recheck_protocol",
    "witness_format",
    "receipt_trust",
    "license_boundary",
    "revocation_plan",
    "transparency_status",
    "cross_pin_results",
    "federation_attestation",
])
with open(sys.argv[1], "r", encoding="utf-8") as handle:
    data = json.load(handle)
keys = sorted(data.get("evidence", {}).keys())
if keys != expected:
    missing = sorted(set(expected) - set(keys))
    extra = sorted(set(keys) - set(expected))
    sys.exit(f"evidence key drift: missing={missing} extra={extra}")
PY
```

The original `$PACKAGE` may sit anywhere inside PRIME; the canonical copy is `$EVIDENCE_DIR/package.json` and its SHA-256 must equal the directory name. If that equality fails, stop.

Record in `$EVIDENCE_DIR/preconditions.md`:

```text
G1_governance: <approval reference>
G2_phase6: <witnessed Phase 6 reference>
G2_generation_level_ddc: <reference>
G3_package: <package path and SHA-256>
G3_evidence_keys: exactly_nine_verified
G4_verified: pending
G5_verified: pending
config_source: <config.json>
config_sha256: <from config.sha256>
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: <from config-source.sha256>
config_source_git_object: <from config-source.gitsha>
generator_seed_source: crates/phase7-federation/src/differential.rs
supported_format_extensions: none
supported_pin_extensions: none
```

After §4 completes, replace `G4_verified: pending` and `G5_verified: pending` with the observed tool versions and the absolute PRIME path confirmation.

---

## 4. Verify the instrument

### 4.1 Rust judge

From `PRIME/crates`:

```sh
cargo check -p phase7-federation --all-targets \
  > "$EVIDENCE_DIR/cargo-check.log" 2>&1

cargo test -p phase7-federation \
  > "$EVIDENCE_DIR/cargo-test.log" 2>&1
```

Required observations:

- `cargo check` exits 0 with no errors.
- `cargo test` reports 8 unit tests and 29 integration tests passing.
- No test is ignored or skipped.

If the counts differ from the frozen reference, record `rustc --version`, `cargo --version`, and this exact drift record in `preconditions.md`:

```text
test_count_drift:
  expected: "8 unit / 29 integration"
  observed: "<N unit> / <N integration>"
  reason: one_of(
    "new test added by commit <sha>",
    "test removed by commit <sha>",
    "toolchain change <version>",
    "unexplained"
  )
  proceeding: yes | no
```

`proceeding: no` is mandatory when `reason` is `unexplained`. A removed test is not an improvement: proceed on `test removed` only when the removal itself has a recorded approval reference in `preconditions.md`; otherwise set `proceeding: no`.

### 4.2 Prism model

From `PRIME/apps/phase7-federation`:

```sh
npx prism-code check --json > "$EVIDENCE_DIR/prism-check.json"
npx prism-code build > "$EVIDENCE_DIR/prism-build.log" 2>&1
npx prism-code verify > "$EVIDENCE_DIR/prism-verify.log" 2>&1
npx prism-code --version > "$EVIDENCE_DIR/prism-code-version.txt"
```

Required observations:

- 23 of 23 theorems proved.
- 16 registered IDs and 16 scenarios with zero violations.
- 8 of 8 acceptance vectors pass.
- Level `P0`.
- Holo address remains `blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`, 375946 bytes, unless an embedded LexLean model, ID register, contract, or acceptance vector changed. If it changed, record the change and regenerate deliberately; do not silently reuse the old artifact.

### 4.3 Differential replay

From `PRIME/crates`, then `PRIME/apps/phase7-federation`:

```sh
cd "$PRIME_ROOT/crates"
cargo run -q -p phase7-federation --bin phase7-differential -- --recording \
  > "$EVIDENCE_DIR/replay/history.json"

cd "$PRIME_ROOT/apps/phase7-federation"
npx prism-code replay "$EVIDENCE_DIR/replay/history.json" \
  --image app/.prism/build/phase-7-federation-boundary.holo \
  --statement docs/phase7-replay-statement.json --json \
  > "$EVIDENCE_DIR/replay/replay.json"
```

Required observations:

| Observation | Required value | Host-conditional? | Runtime-conditional? |
| --- | --- | --- | --- |
| Events | 90 | No | No |
| Verdict-code coverage | All seven codes | No | No |
| `divergenceCount` | 0 | No | No |
| Generator seed | frozen: `0x5eed_1234_5678_9abc_u64.wrapping_add(index)` + fixed LCG in `differential.rs::generate_cases()` | No | No |
| Recording SHA-256 | `9b7888cd98a0abfce77f84ddc2ff1e1e4d6f72bd1a2f91c09d670ab558c168be` | **No** | No |
| History digest | `sha256:ec6073b2e92f9206909adaaac7e4229b09e9d923dd76a0c5172e0cddcc47edff` | No | Yes |
| Statement scope | `90 sampled cases, all seven codes covered` | No | No |

Regime (a) applies: the seed is frozen in source. `crates/phase7-federation/src/differential.rs::generate_cases()` uses `0x5eed_1234_5678_9abc_u64.wrapping_add(index)` for 64 property cases with a fixed LCG (`lcg()`); there is no `/dev/urandom`, clock, or process-local RNG. Record `generator_seed_source: crates/phase7-federation/src/differential.rs` in `preconditions.md`. Because the seed is frozen, reproducibility of the recording is a condition of the hash check: the frozen SHA-256 applies only while that seed source is unchanged at the recorded `git_head`. If the generator changed, record the change and treat the hash as superseded rather than as a failed replay.

The generator emits only `application`, `schema`, and hex `request`/`response` events; it contains no hostname, timestamp, path, or other host-derived field. With the seed frozen, the recording SHA-256 is run-independent as well as host-independent. The in-toto statement records `runtime.version` (`prism-code` 0.11.1 at the frozen reference), so if `prism-code --version` differs, record the drift and do not compare the statement digest to the frozen value. Replay divergence must still be zero.

Replay is verdict-level DDC only. It does not establish generation-level DDC, receipt soundness, consumer verifier correctness, license legality, or a crossing.

---

## 5. Judge the supplied package

From `PRIME/crates`. Do not pass `--config`; use the recorded defaults from §2.

```sh
VERDICT_STATUS=0
cargo run -q -p phase7-federation --bin phase7-verify -- \
  --package "$EVIDENCE_DIR/package.json" \
  --g1-approval "$EVIDENCE_DIR/g1-approval.json" \
  --trusted-governance-public-key "$EVIDENCE_DIR/trusted-governance-ed25519.pub" \
  > "$EVIDENCE_DIR/verdict.json" \
  2> "$EVIDENCE_DIR/verdict.stderr" || VERDICT_STATUS=$?
echo "$VERDICT_STATUS" > "$EVIDENCE_DIR/verdict.exit"

python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["kind"])' \
  "$EVIDENCE_DIR/verdict.json" > "$EVIDENCE_DIR/verdict-kind.txt"
```

Rules:

- `g1-approval.json` must be a detached, signed `prime/governance-approval/1`
  record for the exact bytes of `package.json`. The public-key file must contain
  the authorized owner's 32-byte Ed25519 key as lowercase hex. Its binding to
  the named owner must be established through an authoritative governance
  register, not inferred from the approval record itself.
- The signature covers the compact UTF-8 JSON payload exposed by
  `phase7_federation::governance::g1_signing_payload`: the package file SHA-256,
  owner, authority, invoked review procedure, UTC review timestamp, decision,
  and trusted-key fingerprint. See `crates/phase7-federation/README.md` for the
  exact field order and schema.
- Never store or commit the private signing key. If the owner has not signed,
  do not invoke the judge or record a successful G1 result; G1 remains unmet.
- Do not pass `--supported-format` or `--supported-pin` unless the extension is recorded in `preconditions.md`.
- Do not pipe stdout into a tool that rewrites or normalizes the JSON. The stdout JSON is the verdict record.
- stderr contains the verdict name, sentence, and findings; retain it but do not treat it as the machine record.
- Do not run `phase7-driver` on the chain package as a substitute for judging.
- Exit-code capture uses `|| VERDICT_STATUS=$?` (not `set +e`). This keeps the `set -e` from §3 in force for the whole runbook except the single judged command, so failure exits 1 and 2 are recorded rather than aborting the script before capture.
- Exit code 0 is necessary but not sufficient. The `kind` field in `verdict.json` distinguishes `Claimed` from `Witnessed`. Only `Witnessed` is necessary, not sufficient, for a crossing under §7.

---

## 6. Interpret the result

The selector priority is fixed:

```text
unreadable > malformed > absent > failed > impassable > witnessed > claimed
```

Five adjacent relations are kernel-checked dominance theorems. `witnessed > claimed` is definitional because `claimed` is the final `else` branch. No pairwise-enumeration claim is made.

| Exit | Verdict | Meaning | Reporting action |
| ---: | --- | --- | --- |
| 2 | `Unreadable` | Format or pin not understood | Report `Unreadable`; do not infer a chain property. |
| 1 | `Malformed` | Canonical body or evidence digest corrupt | Report `Malformed`; do not repair input silently. |
| 1 | `Absent` | Required evidence missing, including an incomplete Phase 4 declaration | Report the finding IDs, including `P7-ABSENT-LICENSE-DECLARATION` when applicable. |
| 1 | `Failed` | A recorded claim was falsified, including a token-level PMC/Ξ mismatch | Report the finding IDs, including `P7-LICENSE-DECLARATION-MISMATCH` when applicable. |
| 1 | `Impassable` | License step mapped impassable and declared | Report impassable; do not treat as a crossing. |
| 0 | `Claimed` | Readable, un-falsified package with no witnessed second-party re-check | Report `Claimed`; crossing remains `NOT_ESTABLISHED`. |
| 0 | `Witnessed` | Readable package satisfying the witnessed core | Report `Witnessed`; crossing still requires §7. |

Exit 0 does **not** mean a boundary was crossed. It only means a closed verdict was reached.

---

## 7. Do not collapse verdict into crossing

A `Witnessed` verdict is necessary but not sufficient for a real crossing. A crossing requires independent establishment of:

- consumer verifier correctness;
- receipt soundness;
- license legality;
- revocation reach;
- actual consumer-side execution of the re-check.

None of these is established by `evaluate()`, by the replay, or by this instruction set.

Record:

```text
crossing_verdict: NOT_ESTABLISHED
```

until each item above has its own evidence reference in `$EVIDENCE_DIR/crossing.md`.

---

## 8. Completion record

When all gates and steps complete, write `$EVIDENCE_DIR/RESULT.md` containing:

```text
package_sha256: <PKG_SHA>
body_digest: <from package.json>
git_head: <from git-head.txt>
config_source: docs/evidence/current-chain/<PKG_SHA>/config.json
config_sha256: <from config.sha256>
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: <from config-source.sha256>
config_source_git_object: <from config-source.gitsha>
G4_verified: <yes: rustc/cargo and prism-code versions>
G5_verified: <yes: PRIME_ROOT path confirmation>
verdict_kind: <from verdict-kind.txt>
verdict_exit: <0, 1, or 2>
finding_ids: <comma-separated, or none>
replay_divergence_count: 0
prism_code_version: <from prism-code-version.txt>
holo_blake3: <recorded address>
holo_regenerated: <yes/no, with reason>
machine_usability: <ESTABLISHED only if G1 is recorded; otherwise NOT_ESTABLISHED>
crossing_verdict: NOT_ESTABLISHED
chain_verdict: <VerdictKind, never NOT_EVALUATED after a real invocation>
```

If no package was supplied or `evaluate()` was never invoked, do not write `RESULT.md`. Keep:

```text
chain_verdict: NOT_EVALUATED
crossing_verdict: NOT_ESTABLISHED
machine_usability: NOT_ESTABLISHED
```

---

## 9. What this instruction set does not authorize

It does not authorize or establish:

- a governance approval;
- a witnessed Phase 6;
- generation-level DDC;
- a real second-party boundary crossing;
- receipt soundness;
- consumer verifier correctness;
- license legality;
- revocation reach;
- holo regeneration without an embedded-input change;
- conversion of `NOT_EVALUATED` into any verdict without a supplied package.

The not-established list remains:

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No revocation reach. No generation-level DDC.

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**
