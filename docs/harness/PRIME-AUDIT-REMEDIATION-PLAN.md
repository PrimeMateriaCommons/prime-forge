# PRIME Audit Remediation & Remaining-Gate Plan — "Everything Else" After G1/G2

**Companion to:** `docs/adr/adapters/ADR-0051-Production-Grade-Resolution-of-Audit-Critique.md`
**Project:** `/run/media/multiplic/AGI/prismagi/mount/PRIME`
**Audit inputs:** `docs/prime_technical_review.md`, `docs/prime_mathematical_evidence_graphics.pdf`, `docs/PRIME-AUDIT-REPORT-2026-11-29.md`, **ADR-0050 + `docs/harness/G2-WITNESSED-DDC-PLAN.md`**, **ADR-0049**, `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`, `docs/Phase 7 Federation Boundary.md`, `docs/evidence/current-chain/**`.

> **Honesty statement.** You state **G1 and G2 are currently underway.** **Underway ≠ closed.** This plan covers **everything else**: **(A) completing/proving G1 & G2 closure**, **(B) the remaining ordered gates G3, G4, G5**, **(C) Phase-7 chain crossing + `machine_usability`**, **(D) production-grade remediation of the full audit critique** (ADR-0051; `PRIME-AUDIT-REPORT…`; source `prime_technical_review.md` + `prime_mathematical_evidence_graphics.pdf`), **(E) wired-in `R-REPORTING`.** **Nothing here asserts G1/G2 closed, G3/G4/G5 met, crossing, `machine_usability`, production readiness, `Witnessed`, or measured value.** **Gate order G1→G2→G3→G4→G5; if any unmet, record & stop.** Chain verdict remains strictly **`NOT_EVALUATED`.** **No `TODO`.**

**Preserved line (verbatim, mandatory):**
> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

---

## 1. Baseline & what changes because G1/G2 are "underway"

**Repo evidence (read; not re-run; user says G1/G2 underway).** `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md` (as of that doc: **G1,G2,G3 unmet; G4/G5 not asserted globally; per-run**); `docs/evidence/current-chain/phase-6` **`Claimed`,not `Witnessed`,`G2_generation_level_ddc` unmet,`g2_status=UNMET`,`NOT_EVALUATED`**; `docs/evidence/current-chain/phase-7` **`crossing_verdict=NOT_ESTABLISHED`,`machine_usability=NOT_ESTABLISHED`,`G1_G2_UNMET_CROSSING_BLOCKED`,`G2_generation_level_ddc` unmet,`NOT_EVALUATED`**; `docs/evidence/current-chain/INDEX`; `gate-rule-registry`. **Your "G1/G2 currently underway" updates progress; this plan does NOT mark them met and is NOT conditional on them being finished — it prepares everything downstream + remediation so it can proceed once G1/G2 close with evidence.** Nothing here substitutes for G1/G2 evidence. 

---

## 2. Gate map (`CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`; `scripts/current-chain-freeze.py`; `docs/evidence/current-chain/_TEMPLATE`)

| Gate | Requirement | Current (repo) | This plan |
|---|---|---|---|
| **G1 Governance** | named owner; review; approval record receiving/acting on verdict; `M`-of-`N` (ADR-0049 §4 `GATE_G1…`); no artificial in-repo signoff | unmet; **underway (user)** | **A.0**; **not asserted closed**; `G1_governance`; `machine_usability NOT_ESTABLISHED` until real `G1`; `P8`/`template` `Pending Governance` |
| **G2 Phase 6** | **witnessed Phase 6** + **generation-level DDC Phase6→Phase7**; `G2_phase6`; `G2_generation_level_ddc` | `Claimed`; **unmet**; **underway (user)** | **A.1 → ADR-0050 + G2-WITNESSED-DDC-PLAN**; not re-done; not asserted closed |
| **G3 Package** | versioned, content-addressed `phase7/package/1`; supplied; `G3_package`; `G3_evidence_keys=exactly_nine_verified`; canonical `$EVIDENCE_DIR/package.json`; sha256==dir | phase-7 `current_chain_claimed_package.json`; `Claimed`; not `NOT_EVALUATED`-clearing | **B.1 G3** |
| **G4 Instrument** | Rust judge + Prism model + replay bridge verified at recorded pins | not asserted; pending | **B.2 G4** |
| **G5 Jurisdiction** | all inputs/outputs/evidence inside `PRIME/` | template line; `current-chain-freeze inside()` | **B.3 G5** |

**Ordered; record `G1_governance`,`G2_phase6`,`G2_generation_level_ddc`,`G3_package`,`G3_evidence_keys`,`G4_verified`,`G5_verified`,`config_source`,`config_sha256`,…; `G4/G5 pending→observed`.** Then Phase 7. 

---

## 3. Part A — close G1 & G2 honestly (underway; don't double-build G2)

### A.0 G1 (governance) — *user says underway; plan to close; not asserted closed*
1. **Named owner** + documented review procedure + **approval record for receiving/acting on verdict** (`G1`; `machine_usability NOT_ESTABLISHED` until real `G1`; `docs/governance/GATE_G1_GOVERNANCE_PROTOCOL.md` per ADR-0049 §4). 
2. **`M`-of-`N` sovereign trustee** Ed25519/signature attestation over `H(git_commit ‖ phase6_package_digest ‖ phase7_package_digest ‖ harness_report_digest)` (ADR-0049 §4; **ADR-0048** M-of-N); off-chain; protocol ≠ authorization; `phase7-verify`; **not in-repo artificial signoff**; **not** self-signed. 
3. Record `G1_governance`. **`G1` `UNMET`→closed only with real named human + signature; `NOT_EVALUATED` persists until all.** 
### A.1 G2 (witnessed Phase 6 + gen-level DDC) — *user says underway; plan in **ADR-0050**; not re-done here*
1. Follow `docs/harness/G2-WITNESSED-DDC-PLAN.md` + **ADR-0050**. 
2. **Real two-independent-toolchain execution on V2 bootstrap loop; compare; localize; `DdcEstablished`; `PHASE MIRROR` Beta; `phase6-driver --independent --signature`; `phase6-verify` `kind=witnessed`; all-5 `witnessed`; no `P6-*`; `G2_generation_level_ddc`.** 
3. **Honesty reconciliation (audit §9):** complete `crates/phase6-audit/src/ddc.rs` + `scripts/run-ddc-witness.sh`; **`emit_phase6_ddc_package` synthetic example NOT G2; `DDC_TEST_EVALUATION` package-level NOT chain-G2; `g2_status=UNMET` until real run; `NOT_EVALUATED`.** **Not** verdict-level replay. 
4. Record `G2_phase6`,`G2_generation_level_ddc`. 

---

## 4. Part B — G3, G4, G5 + ordered Phase-7 crossing + `machine_usability` ("everything else")

### B.1 G3 — supply a versioned, content-addressed `phase7/package/1`
1. Produce `$PACKAGE` `format=phase7/package/1` (or recorded `--supported-format`); **content-addressed; canonical `$EVIDENCE_DIR/package.json`; SHA-256 == directory name**; stop on mismatch. 
2. **`G3_evidence_keys: exactly_nine_verified`.** 3. `G3_package`. 4. Not a fixture/synthetic/replay. **Stop. `NOT_EVALUATED` if not.** 

### B.2 G4 — verify the instrument (at recorded pins)
1. **Rust judge** (`crates/phase7-federation` + `crates/phase6-audit`; `--manifest-path crates/...`): `cargo check … --all-targets`, `cargo test …`; phase7 **8 unit + 29 integration; no ignored/skipped**; record `test_count_drift` (`proceeding:no` if `unexplained`; removed test needs approval); `rustc/cargo` versions. 
2. **Prism model** (`apps/phase7-federation`; `npx prism-code check/build/verify/--version`; **23/23 theorems; 16 IDs+scenarios; 8/8 acceptance; P0; holo `blake3:f51a…` 375946** unless changed→regenerate+record; `PRIME` prism skill/CLI `prism-code`; **not** hand-built `.holo`; `docs generated` `HG-06`). 
3. **Differential replay** (`phase6-differential`,`phase7-differential`,`scripts/run-replay-gate.sh`,`check_replay_identity.py`; `apps/phase7-federation`; **verdict-level DDC ≠ generation-level G2**). 
4. `config_source=crates/phase7-federation/src/verdict.rs`; `config_sha256`; `config_source_git_object`; `generator_seed_source=…/differential.rs`; `supported_format_extensions: none`,`supported_pin_extensions:none`. `G4_verified`. `G4` not asserted globally; per-run. **If instrument unverified, stop.** 

### B.3 G5 — jurisdiction
1. **All inputs, outputs, evidence inside `PRIME/`.** `current-chain-freeze.py inside()`; canonical inside-PRIME copy; reject outside; `mount/PHASE MIRROR`/siblings/outside = **not allowed** unless copied inside + recorded (G2 Beta artifacts must be *evidence references* + digests; **G5 outputs inside PRIME**; note `mount/PHASE MIRROR` is outside `PRIME`!). `G5_verified`. **Stop if not.** 

### B.4 Phase 7 + ordered crossing + `machine_usability` (`docs/Phase 7 Federation Boundary.md`; `crates/phase7-federation`; `apps/phase7-federation`)
1. **Only after `G1+G2+G3+G4+G5`.** `phase7-driver`→`phase7/package/1`; `phase7-verify`; `phase7-differential`. `docs/evidence/current-chain/phase-7`. 
2. **`scripts/current-chain-freeze.py`** fail-closed §3 freeze; `G1..G5` refs operator-supplied (`--g2-record`,`--g2-ddc-record`,…); **`current-chain-freeze` does NOT verify instrument/judge/write `RESULT.md`; `NOT_ESTABLISHED` list; no authenticity claim.** 
3. **Honest crossing:** `crossing_verdict`,`machine_usability`,`G1..G5`,`NOT_EVALUATED`,`NOT_ESTABLISHED`,`Phase7` `RESULT.md`. **No `machine_usability` while `G1/G2` unmet** (`NOT_ESTABLISHED (G1/G2 Unmet…)`). No `PASS` w/o check. **Preserved line.** 
4. **Phase 7 does not establish G1/G2; `Witnessed` Phase6 + `NOT_EVALUATED` chain honesty.** 

---

## 5. Part C — production-grade remediation of the audit critique ("apply the critique"; ADR-0051; `PRIME-AUDIT-REPORT…`; source §4/§6)

**Cross-system requirements (source §4; ADR-0051 §Decision):** (1) mathematical soundness; (2) implementation correspondence; (3) **fail-closed**; (4) evidence integrity; (5) adversarial qualification; (6) reproducibility; (7) **measured practical value**; (8) **architectural independence.** **Evidence rule (PDF): digest/theorem-name ≠ proof; missing/failed/prohibited verification ⇒ no certification.** **Qualification seq (PDF): define→bind→falsify→reproducible pinned run→measured value.** 

### Workstream C1 — `template/prime-kernel` (`kernel`; separate repo; PRIME-001..007 + analogs; **not breaking PRIME**)
- **PRIME-001:** `parse_axioms`→**`VERIFIED_EMPTY|MISSING|MALFORMED`**; missing/unrecognized→not empty→not certified. 
- **PRIME-002:** `suite["passed"]` require `clean_cone`+applicable axiom policy+rejection. 
- **PRIME-003:** full-path negative controls assert **refusal**. 
- **PRIME-004:** no hardcoded `Gate 3 Certified`/`clean_cone`/`pa_encodable`; `kind=="lexlean"` derive from evidence. 
- **PRIME-005:** pin external fixtures; correct `prime-kernel` cwd; clean checkout; standalone. 
- **PRIME-006:** rebuild or verify provenance/digest/shared build id; artifact freshness. 
- **PRIME-007:** reconcile **LexLean 1.2** vs report **1.0**; verify language contract. 
- `no sorryAx`,`no native_decide`,`#print axioms`,`gate-scan`. **`template/prime-kernel` own `reports/`+`HG`; also `R-REPORTING`.** 
### Workstream C2 — `crates/pirtm` + external `PrimeMateriaCommons/pirtm-original` (PIRTM-001..009)
- **Not assume** `pirtm-original` bugs in PRIME `crates/pirtm`; **map; verify.** Remediate external (reject-on-required-failure; no hash/string-scan→proof; no commented FFI→`1`; real/unsigned-labeled receipts; verify theorem identity+applicability; independent verifier recomputing; **scope LoweringSoundness (nonexpansive≠strict contraction; model↔executable); reconcile axiom ledger; evidence CI/Kani/Lean**). PRIME `no sorryAx`,`P6-*`,`SCALE_GOLDILOCKS`,`prime-cert-checker`. 
### Workstream C3 — Phase Mirror (PM-001..PM-008; `apps/phase-mirror`, `mount/PHASE MIRROR`, `phase-mirror-(echo).zip`, `phase-mirror-prism`)
- **Separate simulation from operational certification + label.** No cert w/o verification evidence; no random evidence; canonical identity+full digests+attestations; execute verifier+label; default-unverified; computed digest+real sigs; actual parsing; no generated/static text certifying. **Verify not in certifying path; `apps/phase-mirror`; PHASE MIRROR Beta candidate ≠ proven independent.** 
### Workstream C4 — Gate G2 honesty + scaffolding (with C1/PhaseMirror)
- `emit_phase6_ddc_package` **not synthetic-G2**; no self-computed signature as independent; `P6-*`; `g2_status`; `DDC_TEST_EVALUATION` not chain-G2; **`G2`→ADR-0050.** 
### Workstream C5 — `emit_phase6_ddc_package` **`clippy::field_reassign_with_default`** → **`HG-01`**
- Replace `default()`+reassign with struct-update `EvidenceStatuses{…, ..Default::default()}`; `clippy -D warnings`; **`NOT_EVALUATED` unaffected; not my file; recommend; not applied.** 
### Workstream C6 — `docs generated` + drift
- `scripts/generate-docs.py`→`docs/generated`; `check-doc-drift`; `HG-06`; `R1`; `R4`; `CONFORMANCE.md` regenerated. 
### Workstream C7 — Practical value (source §4.7; PDF step 5) **[not established]**
- **Measure incremental compliance benefit vs. established alternatives; `P8`; `NOT_EVALUATED`; don't claim.** 
### Workstream C8 — Architectural independence (source §4.8)
- producer≠judge; `G1` separate; `phase6-audit`; `template/prime-kernel`; PHASE MIRROR; `apps/phase-mirror`; `Qortara`; **no receipt→authorization; no combined governance; `P6-DDC-INDEPENDENCE-UNDEVIDENCED`,`P6-WITNESS-NO-SECOND-PARTY`.** 

---

## 6. Part D — `R-REPORTING` ("wire in": all tests → automated human-readable reporting in CI/CD; docs always current & machine generated)

**Requirement.** **Every test/check** incl. **G1/G2/G3/G4/G5**, **`phase6-audit`,`phase7-federation`,`apps/phase6-verdict`,`apps/phase7-federation`,`template/prime-kernel`,`HG-01..09`,Kani,Criterion,replay,docs,self-tests,topology,template/fleet,compliance,C1..C8 remediation regressions,`emit_phase6_ddc_package` clippy,`emit_phase6_ddc_package` NOT-G2 checks,`g2-ddc`,`current-chain-freeze`,`clean-room`** → **automated human-readable + machine-readable reporting integrated into CI/CD**; **docs always up to date & machine generated**; **fail-closed**; `NOT_EVALUATED`; `NOISE`≠`PASS`. **On `template/prime-kernel` too.** 

Wired onto PRIME (**ADR-0049 §1; ADR-0050 §5; ADR-0051 §8**): `run_tests.py` dual `reports/test_report_*.json`+`test_report_latest.json`,`reports/TEST_REPORT_*.md`+`TEST_REPORT_LATEST.md`,`PRIME_HARNESS_REPORT_LATEST.md`,profiles; `.github/workflows/prime-harness.yml`; `evidence/<surface>.json`;`scripts/write-surface-evidence.py`;`pr-report` `needs`,`always()`,`surface-*`,`scripts/pr-report.sh`,`$GITHUB_STEP_SUMMARY`,`scripts/sticky-comment.mjs`,`scripts/generate-*`,`scripts/check_ci_topology.py`,`scripts/current-chain-freeze.py`; **`docs` `HG-06`** `run-docs-gate.sh`→`check-docs.sh`→`check-doc-drift.sh`+`check-doc-samples.py`+`check-doc-links.py`; **`docs/generated`**; `CONFORMANCE.md`; pre-commit **`R8`** regen+stage; `LOCAL-CI-REPORTING.md`. **Add `g3-package`,`g4-instrument`,`g5-jurisdiction`,`phase7`,`audit-remediation`,`g2-ddc`,`g1` surfaces.** **Evidence inside `PRIME` (G5).** Preserved `NOT_EVALUATED`. 

---

## 7. Sequencing & work breakdown (ordered; nothing pre-done)

**Phase 0 — decisions.** Confirm G1/G2 progress; **no claim closed.** Decision points §11. 
**Phase A — G1 + G2 closure** (§3; ADR-0049§4; **ADR-0050**; real evidence; then record `G1`,`G2_*`). 
**Phase B — G3 → G4 → G5 → Phase7** (§4; ordered; `current-chain-freeze`; `NOT_ESTABLISHED`; `machine_usability`; `NOT_EVALUATED`). 
**Phase C — remediation C1..C8** (§5; can run in parallel where independent; **not** gating A/B falsely; `no TODO`; `R5`; regression; `not break template/prime-kernel`/`PRIME`). 
**Phase D — R-REPORTING** (§6; applies throughout; `HG-06`; `docs generated`; `R8`). 
**Phase E — measured value + independence + honesty** (C7/C8; `G1`; `no overclaim`). 
**Phase F — hardening** (`HG-01..09`,`kani`,`replay`,`clippy`,`docs-drift`,`clean-room`,`no regression`,`rollback`,`least privilege`,`R5`). 

**Definition of Done (per item + gate + cross-cutting; `P6-*`,`P7`,`HG`,`R1..R8`,`P…`,`G1..G5`,`R-REPORTING`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`no synthetic`,`no PASS w/o check`,`no sorryAx`,`no self-signed`,`no TODO`,`NOT_EVALUATED honest`,`disposition+evidence`,`independently reproducible`,`fail-closed`,`artifact-bound`,`machine-generated docs`,`CI/CD reported`,`no regression`,`NOT overclaim).** 

**Disposition/closure (source §6 + `prime_technical_review`).** confirmed/corrected/disputed/intentional simulation/not reachable/superseded + pinned source + reproducible cmds+results + limits; disputed→counterexample; corrected/disputed open until reviewed; **independently reproducible before qualified.** 

---

## 8. Failure modes & honest non-establishment (fail-closed; remain `NOT_EVALUATED`; not advancing)

Ordered-stop `G1→G2→G3→G4→G5`. Unmet `G1`→stop `machine_usability NOT_ESTABLISHED`; `G2`→stop (`Witnessed` ineligible); `G3`→stop (`NOT_EVALUATED`); `G4`→stop; `G5`→stop. **Do not substitute fixture/synthetic/replay.** `template/prime-kernel` fail-open regression; `emit_phase6_ddc_package` synthetic/self-signed; `DDC_TEST_EVALUATION` overclaim; `g2_status` mismatch; `clippy` `HG-01`; `docs-drift`; `no PASS w/o check`; `no sorryAx`; `no TODO`; `P6-*`; `P…`; honesty `NOT_EVALUATED`. `G5` outside-PRIME evidence. `mount/PHASE MIRROR` outside `PRIME`. `machine_usability` not set early. `crossing` not established. `NOT claim production/measured/G1/G2`. **R-REPORTING** `NOISE`≠`PASS`, no hand-edited generated docs. 

---

## 9. Evidence & machine recording (inside PRIME; G5; R-REPORTING; `R1/R5`; content-addressed)

`docs/evidence/current-chain/{phase-6,phase-7,_TEMPLATE}`; `preconditions.md`;`RESULT.md`; `G1_governance`,`G2_phase6`,`G2_generation_level_ddc`,`G3_package`,`G3_evidence_keys`,`G4_verified`,`G5_verified`,`config_*`,…; `phase6/package/1`,`phase7/package/1`,`P6-*`,`P…`,`phase6-verify`,`phase7-verify`,`phase6-differential`,`phase7-differential`,`apps/phase6-verdict`,`apps/phase7-federation`,`holo`,`package_digest`,`sha256`,`blake3`,`template.lock`,`lean-toolchain`,`Cargo.lock`,`lexlean.lock`; `reports/`,`evidence/`,`docs/generated`,`CONFORMANCE`,`NOT_EVALUATED`,`NOT_ESTABLISHED`,`machine_usability`,`crossing_verdict`. Preserved line. 

---

## 10. Security, supply chain, honesty

**fail-closed; no `PASS` w/o check; no synthetic/fixture/replay; no `sorryAx`/`native_decide`; no self-signed; `P6-WITNESS-NO-SECOND-PARTY`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-WITNESSED-CLAIM-UNSUPPORTED`,`P6-WITNESSED-EVIDENCE-NOT-INDEPENDENT`; independent second-party + `G1` `M-of-N`; not combined governance; no receipt→authorization; `G4/G5`; `R1-R8`; `R5`; no secret leak; least privilege; hermetic/pinned; `SOURCE_DATE_EPOCH`; clean-room; `REPRODUCTION.md`.** **G1/G2 underway ≠ closed.** **`NOT_EVALUATED`.** 

## 11. Decision points (explicit; not `TODO`; not deferrals)

1. Confirm **G1** named owner + `M-of-N` + real signoff; **G2** evidence (you say underway); don't assert closed. 2. **`template/prime-kernel`** remediation (own repo). 3. **`crates/pirtm` vs `pirtm-original`.** 4. **Phase Mirror** simulation labeling + `apps/phase-mirror`/`PHASE MIRROR`. 5. **G2** physical pairing + independence + `PHASE MIRROR` + `mount/PHASE MIRROR` inside `PRIME` for **G5**. 6. **G3** package + `phase7/package/1`. 7. **G4** `prism-code` + pins + `apps/phase7-federation`. 8. **G5** inside-PRIME. 9. `clippy` `emit_phase6_ddc_package`. 10. `R-REPORTING` surfaces. 11. `G5` treatment of `mount/PHASE MIRROR`. 12. `machine_usability` only after `G1..G5`. 

## 12. Non-goals / honest limits

Not asserting G1/G2 closed; not G3/G4/G5; not crossing; not `machine_usability`; not `Witnessed` by this doc; not production-ready; not `NOT_EVALUATED`→cleared; not clearing external findings; not measured value; not `TODO`; `R-REPORTING` not replacing real verification; harness≠run; `NOT_EVALUATED`. 

## Related
**ADR-0051**,**ADR-0050**+`G2-WITNESSED-DDC-PLAN`,**ADR-0049**,**ADR-0045/0046/0047/0048**,**ADR-0040/0041**,**ADR-0020**; `docs/PRIME-AUDIT-REPORT-2026-11-29.md`;`docs/prime_technical_review.md`;`docs/prime_mathematical_evidence_graphics.pdf`; `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`;`docs/Phase 6…`,`docs/Phase 7 Federation Boundary.md`,`docs/evidence/current-chain/**`,`docs/generated/**`,`docs/harness/LOCAL-CI-REPORTING.md`,`gate-rule-registry.toml`; `crates/phase6-audit`,`crates/phase7-federation`,`crates/pirtm`,`apps/phase6-verdict`,`apps/phase7-federation`,`apps/phase-mirror`,`template/prime-kernel`,`kernel`,`multiplicity-lexlean`,`mount/PHASE MIRROR`,`template`,`prime-kernel`; `run_tests.py`,`.github/workflows/prime-harness.yml`,`scripts/**`,`reports/**`,`evidence/**`,`REPRODUCTION.md`,`AGENTS.md`. 
