# Judge Key → Check Map, and Defect Scope Ruling

This file binds each of the nine canonical evidence keys to the concrete check
the judge runs, and rules each listed defect inside or outside the judge's
scope. The judge's entire input is `FederationPackage { format, body,
body_digest, evidence }` (`crates/phase7-federation/src/package.rs:369`); it
reads no harness surface (grep for `kani|criterion|bench|test_report|
run_tests|compliance` in `crates/phase7-federation/src/` finds only the
`#[kani::proof]` harnesses themselves, never a harness *result*).

## Part 1 — Nine keys → concrete checks

Source: `crates/phase7-federation/src/verdict.rs` (`facts()` L264-400,
`evidence_findings()` L226-262, `effective_evidence_status()` L151-157).

| # | Key | Concrete check (function) | Witnessed requires |
|---|-----|---------------------------|--------------------|
| 1 | `pin_map` | `facts.pin_map_complete` (L271-279) | non-empty `boundary_rows`; unique artifact ids; every `birth_pin` is a 40-hex git SHA; every `allowed_pin` is a git SHA; any pin ≠ birth_pin has a non-empty `recheck_id` |
| 2 | `recheck_protocol` | `facts.recheck_executable` (L281-288) | non-empty `id` and `witness_id`; `anchor_pin` and `wrapper_pin` are git SHAs; `executable` true; `reestablishes` covers cone, behavior, receipt, anchor |
| 3 | `witness_format` | `witness_distinct` + `witness_consumer_attested` + `witness_residual_declared` (L290-297) | non-empty `id`; `distinct_from_receipt`; non-empty `consumer_environments`; `consumer_attested`; `names_anchor`; `names_recheck`; non-empty `residual_trust` |
| 4 | `receipt_trust` | `facts.receipt_trust_declared` (L298-307) | non-empty `receipt_types`; each has non-empty `assumption`, `evidence_status`, `verifier_identity`, and `replay_resistant` |
| 5 | `license_boundary` | `effective_evidence_status` + `facts.license_mapped` (L152, L308-317) | Phase 4 `license_declaration` present; every boundary row has a matching non-empty license record; every record maps to a known artifact |
| 6 | `revocation_plan` | `facts.revocation_declared` + `replay_bounded` (L326-334) | `authority_pin` is a git SHA; `cross_pin_propagation` or `residual_declared`; non-empty `freshness_bound` |
| 7 | `transparency_status` | `facts.transparency_declared` (L335-342) | non-empty `log` with non-empty `inclusion_proof`, or `absent_declared` |
| 8 | `cross_pin_results` | `facts.cross_pin_two_distinct` + `cross_pin_explained` (L343-359) | ≥2 distinct pins; each result maps to a known consumer; each has an explanation; no `GenuineFailure` while `crossing_claimed` |
| 9 | `federation_attestation` | `facts.attestation_linked` (L360-370) | `phase6_attestation_digest` is SHA-256 and equals `body.phase6.attestation_digest`; `reproducible`; every consumer anchor is attested |

Cross-cutting: `all_evidence_witnessed` (L388-391) requires all nine effective
statuses to be `Witnessed`; `witnessed_core()` additionally requires
`phase6.status` witnessed and `consumer_identity_distinct` (L371-375).

## Part 2 — Defect scope ruling

| Defect | In judge scope? | Ruling |
|--------|-----------------|--------|
| **TS-05** `lexlean/project/2` vs locked lexlean 0.4.3 / prismpm 0.5.0 | **No** | The judge never invokes prismpm or reads `lexlean.toml`. TS-05 is a *build* gate (HG-10/TS-05), not a judge key. It blocks the compliance suite, not the verdict. Tracked separately. |
| **Criterion** CI variance on `verdict_from_digits-35` | **No** | The judge never reads benchmark output. Criterion is HG-04, a performance gate. Its flakiness blocks the `full` profile's HG-04, not the verdict. |
| **Stale `test_report_latest.json`** on FAIL | **No** | The judge never reads `reports/`. This is a report-writer defect (HG-07 cascade), not a judge key. |
| **A future project/2-capable prismpm** | **No — and cannot enter** | The judge's input is `FederationPackage { format, body, body_digest, evidence }` (`crates/phase7-federation/src/package.rs:369`). A prismpm release changes none of those four fields. It would enter scope only if it altered `body`, `body_digest`, an `evidence` status, or the G1 signature over the package bytes — i.e. only by changing the package, not the tool that built it. |

**Boundary statement.** The `Witnessed` verdict is a pure function of the nine
keys above plus the G1 signature. TS-05, Criterion, and report freshness are
harness surfaces that can fail *alongside* a `Witnessed` verdict without
contradicting it. They are recorded as open harness defects, not as verdict
blockers.

**What would change the verdict.** A defect enters judge scope only if it
changes one of the nine keys, `body.phase6.status`, `consumer_identity_distinct`,
or the G1 signature. None of the three listed defects does.

## Part 3 — Design decision: TS-05 stays outside the judge input

**Date:** 2026-12-02
**Owner:** phase7 judge maintainer
**Decision:** TS-05 remains **outside** the four-field `FederationPackage`
input. The input struct is **not** extended.

**Rationale.** The judge answers one question: *does this package's evidence
support a witnessed crossing?* That is a property of the package bytes and the
G1 signature. TS-05 answers a different question: *does the toolchain pinned in
this checkout build the app?* Coupling them would make the verdict depend on
local toolchain state, so the same package could judge `Witnessed` on one host
and `Failed` on another — destroying the reproducibility the verdict exists to
provide.

**Consequence.** TS-05 failure is a build-environment finding, carried by
`TS05-WAIVER.md` with a dated recheck, and never a verdict blocker.

**Revisit condition.** Extend the input struct only if the four-party contract
is amended to make toolchain reproducibility part of the witnessed claim. That
is a contract change, not a bug fix, and requires an ADR.