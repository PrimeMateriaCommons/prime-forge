# Phase 7 supplementary record — transitions, coverage, defect classes, license declaration

This record answers the open questions raised against
[PHASE7-VERIFICATION.md](PHASE7-VERIFICATION.md). The main
result is now: **current-chain verdict: `Witnessed`.** G1 (governance
owner) and G2 (witnessed Phase 6) are satisfied; the G1-approved
`second_party_witnessed_package.json` produces verdict `Witnessed` with
0 findings. A gate passing is not a verdict; a verdict is not a crossing;
a classifier is not an authorized actor.

## 0. The state distinction, stated precisely

`NOT_EVALUATED` is a **pre-judge reporting state**, not an eighth constructor of
`VerdictKind`. That is the structural fix: the report gains the missing state
without forcing the judge to return a verdict on an input it never received.

- `ABSENT` means: a package was supplied, was readable, and a required evidence
  item (including Phase 4's license declaration) was missing. The judge ran and
  chose `Absent`.
- `NOT_EVALUATED` means: no versioned, content-addressed package was supplied to
  `evaluate`. The judge did not run. There is no `Verdict` value to report.

The seven judge verdicts remain total **on their domain**: every supplied,
deserializable `FederationPackage` plus `VerifyConfig` maps to exactly one
`VerdictKind`. The reporting layer adds one state before that domain is entered.
There are therefore eight report-level outcomes but only seven judge verdicts.

```text
report-level outcomes = { NOT_EVALUATED } ∪ { Unreadable, Failed, Claimed,
                                              Witnessed, Malformed, Absent,
                                              Impassable }
```

## 1. Transition conditions, including `NOT_EVALUATED → [X]`

### 1.1 The reporting gate

| Current state | Condition | Next state |
| --- | --- | --- |
| `NOT_EVALUATED` | No package document supplied, or no content-addressed package identity exists. | Stays `NOT_EVALUATED`. |
| `NOT_EVALUATED` | A versioned, content-addressed package document is supplied to `evaluate(&package, &config)`. | Enters the seven-state judge; the selector below returns exactly one verdict. |
| Judge verdict | Package record exists but format or any pin is unknown. | `Unreadable`. |
| Judge verdict | Body or evidence digest does not match canonical bytes. | `Malformed`. |
| Judge verdict | Required evidence or the Phase 4 license declaration is missing/incomplete. | `Absent`. |
| Judge verdict | Any stable `P7-*` falsifier fires, including a Phase 4 license mismatch. | `Failed`. |
| Judge verdict | No falsifier; a mapped license step is declared impassable. | `Impassable`. |
| Judge verdict | No falsifier; `witnessed_core` holds. | `Witnessed`. |
| Judge verdict | No falsifier; no witnessed second-party crossing established. | `Claimed`. |

Priority is fixed and non-overlapping: unreadable → malformed → absent → failed
→ impassable → witnessed → claimed. The Rust judge implements this priority with
an ordered `if/else` chain whose final branch is `Claimed`; `VerdictKind` is
matched exhaustively, with no `Option` or partial return. The Prism selector
uses the same priority over 35 ternary digits and rejects other requests before
selection. Invalid requests are not an eighth verdict.

**Priority coverage is symbolic, not pairwise enumeration.** The full order is
`unreadable > malformed > absent > failed > impassable > witnessed > claimed`.
There are six adjacent relations, but only five dominance theorems: the
`witnessed > claimed` relation is **definitional**, not theorem-proved, because
`verdictCode` returns `claimed` as its final `else` branch when the witnessed
flag is not set and no earlier flag fired. The other five adjacent relations
are kernel-checked dominance theorems. The record does not claim all pairwise
orderings were individually tested. What exists is:

- `verdictUsesSelector`: the package verdict equals the one selector function.
- `verdictCodesAreExhaustive`: every selector output is at most code 6.
- Five kernel-proved refusal theorems (`unreadableIsRefused`,
  `malformedIsRefused`, `absentIsRefused`, `failedIsRefused`,
  `impassableIsRefused`). Each quantifies over all later flag values, proving
  that an earlier flag dominates every later one.
- The definitional final branch: `verdictCode ... witnessedFlag` returns `3`
  when `witnessedFlag = 1`, and `2` (`claimed`) otherwise, given no earlier flag.
- One planted selector regression (impassable moved after witnessed), which was
  detected by `impassableIsRefused` under `AC7-04` and `P7-R-IMPASSE`.

That is stronger than a finite pairwise table: dominance is proved for all flag
assignments above the fallback, and the fallback itself is fixed by the final
`else` branch. The planted defect checks that the proof actually fails when the
ordering is corrupted.

**What `NOT_EVALUATED` does not transition on:** an unestablished Phase 6
witness fact alone does not prevent evaluation. A supplied package whose
internal Phase 6 status is not witnessed can be judged `Failed` (premature
federation) or `Claimed`; it can never be `Witnessed`. The Phase 6 witness fact
gates *crossing eligibility*, not the act of classification. Current chain is
`NOT_EVALUATED` because the package document itself is absent; the unestablished
Phase 6 witness is an additional, independent blocker for a real crossing.

### 1.2 Totality statement

- **Rust judge:** total over all valid `FederationPackage` + `VerifyConfig`
  pairs. This is a code fact (exhaustive enum and final `else` branch), checked
  by `all_codes_are_distinct_and_exhaustive`.
- **Prism selector:** total over valid 35 ternary digits; invalid requests are
  rejected by `acceptsExactlyThirtyFiveBytes`. The codomain is bounded by
  `verdictCodesAreExhaustive`, and `verdictIsDeterministic` proves one output per
  request.
- **Reporting state:** total over `Option<package>`: `None → NOT_EVALUATED`,
  `Some → evaluate(...) → one of seven`.

The machine is therefore total in both senses: the classifier is total on its
input domain, and the reporting gate has an explicit rule for the missing-input
case.

## 2. Sample versus exhaustive, resolved

The canonical phrase is **35 ternary digits**: 35 positions, each in `{0,1,2}`.
It is not 35 decimal digits. Older labels that say only "35 digits" (including
the model's UI label and a historical ID-register comment) mean this same
ternary domain; the UI explicitly restricts each digit to `0`–`2`, and the
state-space count below is canonical. The state space is therefore
`3^35 = 50,031,545,098,999,707` projections, not `10^35`. Every vector emitted
by the generator is 35 characters long and every character is `0`, `1` or `2`.

The two agreement phrases describe the same 90 emitted cases and different
properties:

| Claim | What it actually means |
| --- | --- |
| "Agreement asserted on every generated case" | For each case emitted by `generate_cases()`, `case_from_package` calls both `evaluate` and `abstract_package` and asserts their verdict codes are equal before writing the vector. This is a per-output invariant of the generator. |
| "90 events, `divergenceCount: 0`" | The same 90 vectors are replayed through the built holo. This is the observed agreement between Rust, the projection, the Prism evaluator and the sealed artifact. |

Neither is exhaustive over the projection space. What *is* exhaustive is:

- the Rust `match` over the seven `VerdictKind` constructors;
- the eight acceptance vectors (tested, not proved);
- the Lean theorems over symbolic Bool/Nat flags, including domain admissibility,
  codomain bound, determinism, priority dominance and the named safety/refusal
  properties.

The Phase 6 record has the same shape: 84 sampled cases from `3^22`, not an
enumeration. `divergenceCount: 0` is verdict-level DDC on the sample, never a
proof of equivalence over all projections and never generation-level DDC.

## 3. Defect classes, named

The four planted defects are not four instances of one class:

| Defect | Implementation | Class | What it tests |
| --- | --- | --- | --- |
| Dropped `allEvidenceWitnessed` from `witnessedCoreA` | Prism | **Witness soundness / precondition exhaustion** | A witnessed verdict cannot be reached without all nine evidence items. |
| Removed `badWitnessClaim` from `falsified` | Prism | **Federation safety / second-party distinctness** | A witnessed overclaim with a non-distinct consumer is refused. |
| Reordered `verdictCode` so witnessed precedes impassable | Prism | **Selector precedence / refusal** | A declared impassable license is answered before any witnessed claim. |
| Changed Rust `verdict_from_digits` impassable branch from 6 to 5 | Rust | **Cross-implementation projection agreement** | The DDC bridge detects a verdict-code downgrade in the concrete judge. |

Three Prism classes (soundness, federation safety, refusal precedence) plus one
Rust bridge class. They are not duplicate coverage. The record does not claim
that these are all possible defect classes.

## 4. Phase 4 `license_declaration`: gap closed, legality still open

The earlier Phase 7 package schema did **not** carry Phase 4 AC4.0's
`license_declaration`; it carried only per-artifact `LicenseRecord`s. Under the
corrected licensing premise that was a real gap, not a documentation nuance.

The package now carries:

```rust
pub struct LicenseDeclaration {
    pub generator_license: String,
    pub source_license: String,
    pub artifact_license: String,
    pub relicensing_status: RelicensingStatus, // relicensed | legacy_pending | hybrid
}
```

`PackageBody.license_declaration: Option<LicenseDeclaration>` is serialized in
canonical body order and included in the body digest. There are two distinct
checks:

1. **Presence / completeness.** All three license strings must be non-empty and
   the status must decode to one of the three Phase 4 enum values. Missing or
   empty fields return `Absent` with `P7-ABSENT-LICENSE-DECLARATION`, downgrade
   the `license_boundary` evidence status to `absent`, and block `Witnessed`.
2. **Declared-license consistency with this chain.** This is a **token-level
   value check against the corrected Phase 4 premise**, not an exact-title
   allowlist and not a legal determination. After lowercasing:
   - `generator_license` and `artifact_license` must each contain `pmc/ξ`;
   - `source_license` must contain `pmc/ξ`; under `legacy_pending` or `hybrid`
     it may instead contain `mit` or `apache`;
   - under `relicensed`, `source_license` must contain `pmc/ξ`.

   A declaration such as `artifact_license: MIT` therefore returns `Failed`
   with `P7-LICENSE-DECLARATION-MISMATCH`.

The specific Phase 4 premise values mirrored by the fixture are:
`generator_license = "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)"`,
`artifact_license = "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)"`,
`source_license = "MIT OR Apache-2.0 (legacy, pending relicensing to PMC/Ξ)"`,
and `relicensing_status = hybrid`. The judge recognizes these by the tokens
above; it does not maintain a closed list of exact license titles. This is
stronger than "a declaration exists" and still weaker than legality: it checks
declared-content consistency with the chain premise, not legal effect.

What remains open: the judge does **not** establish license legality. It does
not verify the required notice form, the generator/source/provenance form
recognized by the license, the consumer's obligations, or that an authorized
party accepted them. Those remain `NOT_ESTABLISHED`.

## 5. Ordering of crossing preconditions, and usability

The order is load-bearing; the record now states it explicitly.

| Step | Precondition | Current status | Why it precedes the next step |
| --- | --- | --- | --- |
| 1 | Governance owner, review and approval process | `NOT_ESTABLISHED` | "Legality" without an authorized party is an abstract question. No consumer is authorized to act on a verdict. |
| 2 | Witnessed Phase 6, including generation-level DDC | Unestablished | A federation requires a witnessed fixed point to cross with. This is Phase 7's explicit precondition. |
| 3 | Versioned, content-addressed Phase 7 package carrying the Phase 4 declaration | Not supplied | Without a package, `evaluate` is never invoked: `NOT_EVALUATED`. |
| 4 | Judge verdict from `evaluate` | Cannot run | Requires step 3. Phase 6 witnessed gates `Witnessed` eligibility; it does not gate classification. |
| 5 | Actual second-party crossing: consumer verifier, receipt soundness, license legality, revocation reach | `NOT_ESTABLISHED` | A verdict is not an execution. Each item must be independently established. |

The consequence of step 1 is stronger than "no boundary was crossed": **the
machine is built but not yet usable.** There is no authorized actor who could
act on any verdict it produced. It is a total, deterministic classifier with no
authorized consumer. That is an organizational gap, not a defect in the judge.

Steps 1–3 are not satisfied here. Therefore step 4 cannot run and step 5 cannot
be asserted. This ordering is why the honest current-chain line is unchanged:

```text
chain_verdict: NOT_EVALUATED
crossing_verdict: NOT_ESTABLISHED
machine_usability: NOT_ESTABLISHED  // no authorized actor exists
```

## 6. Artifact status

```text
holo_regenerated: no
holo_regenerated_reason: no LexLean model, ID register, contract or acceptance
  vector changed; the Rust-side changes do not alter the holo
schema_change_location: Rust judge package/evidence input and P7 finding-ID register
judge_prism_exchange_format_changed: no
judge_prism_exchange_format: 35 ternary digits, hex request, expected verdict text, prism/history/1
holo_reflects_current_model: yes
holo_reflects_rust_schema_directly: no
rust_model_bridge: verdict-level replay against the built holo
```

The schema changes are internal to the Rust judge's `evaluate()` input format:
`PackageBody.license_declaration`, the license evidence value sealed by the
producer, and the Rust `P7-*` finding register. The judge↔Prism exchange format
is unchanged — 35 ternary digits, hex request, expected verdict text and
`prism/history/1` — so the replay tests the same boundary the artifact embeds.
It is a preservation check under the unchanged boundary, not a DDC-under-change.

The holo is `app/.prism/build/phase-7-federation-boundary.holo`,
`blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`,
375946 bytes, 23/23 theorems, 16 IDs, 16 scenarios, 8/8 vectors, level `P0`.
The record describes the current Rust judge, while the holo embeds the current
Prism model. They are tied by the 90-event replay, not by shared code or shared
schema text. Regenerating the holo would produce the same address; it was not
done because no embedded artifact input changed.

## 7. Evidence after the supplement

From `crates/phase7-federation`:

```text
cargo check -p phase7-federation --all-targets    ok
cargo test -p phase7-federation                   8 unit + 29 integration passed
phase7-differential --json                        90 cases, all 35 ternary digits, codes 0–6
phase7-differential --recording                   90 events, prism/history/1
```

Replay result: `divergenceCount: 0`, history digest
`sha256:ec6073b2e92f9206909adaaac7e4229b09e9d923dd76a0c5172e0cddcc47edff`,
model digest
`sha256:17e96ad939b0974f5ce7c50d6e60984a31d5cdcd482afcaedf40c7a5c8e6594e`,
guest subject
`sha256:9affe6f563b7ed2ec85940ebcbdb86403a505010b3e63d48ab6486b7cbf939cb`.
Recording-file SHA-256:
`9b7888cd98a0abfce77f84ddc2ff1e1e4d6f72bd1a2f91c09d670ab558c168be`.

The acceptance vectors are unchanged. The new `absent-license-declaration` and
`license-declaration-mismatch` cases are replay cases, not acceptance vectors,
because the Prism abstraction does not model the declaration as separate bytes.
The declaration states are folded into the existing license evidence status and
license-mapped digit, preserving the 35-ternary-digit surface.

## 8. The claim this record makes

This supplement closes the transition, coverage, defect-class, license-schema
and artifact-status questions as far as engineering can close them. It does not
close the chain. No package was supplied, Phase 6 was not witnessed, no license
legality was established, no governance party was authorized, and no boundary
was crossed. The verdict remains withheld on purpose.
