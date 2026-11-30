# ADR-0051: Production-Grade Resolution of the PRIME Audit Critique via Industry Best Practices

## Status
Proposed

> This ADR specifies *how* the PRIME preliminary technical review / audit critique is to be **applied** to reach **production-grade resolution**, using **industry best practices**. **It does not itself close any finding, advance any gate, or assert production readiness.** Gate **G2 `UNMET`**; chain **`NOT_EVALUATED`**; source findings remain **open pending maintainer response** until §Machine-Checked evidence exists. **No `PASS`/`Witnessed`/`closed` without executed, machine-recorded, independently reproducible evidence.**

**Preserved line (verbatim, mandatory):**
> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Context

### Inputs (the critique)
1. **`docs/prime_technical_review.md`** — *Preliminary technical review and remediation register* (PRIME Kernel / PIRTM Original / Phase Mirror; 2026-11-29; preliminary; open for maintainer response; **24 findings: 10 Critical + 13 High + 1 Medium**; pinned upstream; no intentional-misrepresentation/AI claim; severity conditional on operational reliance; **§4 cross-system qualification (1–8); §5 proposed direction; §6 closure**). 
2. **`docs/prime_mathematical_evidence_graphics.pdf`** — 3-page visual companion (findings at a glance; **evidence-chain breaks**; **PDF p.2 evidence rule**; **proposed collaboration boundary**; **qualification sequence**; **maintainer response**). 
3. **`docs/PRIME-AUDIT-REPORT-2026-11-29.md`** — PRIME project audit synthesizing (1)+(2) with **PRIME disposition**, **what was actually executed**, **what was not verified**, **PRIME-specific findings**, **recommendations**; produced under **`check-docs` clean**. 
4. **Related PRIME context.** **ADR-0050** (Gate G2 `Witnessed` DDC + `R-REPORTING`; `docs/harness/G2-WITNESSED-DDC-PLAN.md`); **ADR-0049** (production-grade V2 harnesses + dual reporting + G2 + G1); **ADR-0045/0046/0047/0048**; **ADR-0040/0041**; `docs/Phase 6…`,`docs/CURRENT-CHAIN…`,`docs/harness/LOCAL-CI-REPORTING.md`,`docs/evidence/current-chain/**`,`docs/generated/**`,`gate-rule-registry.toml`,`AGENTS.md R1–R8`, `NOT_EVALUATED`, `Claimed`/`Witnessed`, `G1..G5`, `phase6-audit`, `apps/phase6-verdict`, `template/prime-kernel`, `multiplicity-lexlean`, `apps/phase-mirror`, `mount/PHASE MIRROR`, `crates/pirtm`.

### The critique, distilled (what must be resolved to production grade)
**Cross-system requirements (source §4).** (1) **Mathematical soundness** (precise properties/assumptions/obligations); (2) **Implementation correspondence** (executable satisfies model); (3) **Fail-closed behavior** (**missing/failed/malformed verification evidence must NEVER produce successful certification**); (4) **Evidence integrity** (independently verifiable artifact-bound receipts + clear provenance); (5) **Adversarial qualification** (reject invalid/tampered/prohibited-axiom/unavailable-tooling); (6) **Reproducibility** (pinned, clean env, inspectable records); (7) **Practical value** (meaningful compliance + measured benefit vs. alternatives); (8) **Architectural independence** (separate governance / verification / artifact-acceptance).
**Evidence rule (PDF p.2).** *A digest identifies content; a theorem name identifies a claim; neither alone proves a specific executable satisfies the claim.* 
**Qualification sequence (PDF p.3).** **1 Precisely define property + assumptions → 2 Bind proof to actual artifact → 3 Falsify invalid + tampered cases → 4 Pinned clean-environment reproducible run → 5 Measured incremental value.**
**Source findings.** PIRTM-001..009; PRIME-001..007; PM-001..PM-008 (§4 register; dispositions in `PRIME-AUDIT-REPORT…`; external vs in-tree distinction).
**PRIME-specific findings (from my audit; §Context of `PRIME-AUDIT-REPORT…`).** 
- `template/prime-kernel` (`kernel`; separate repo) **fail-open analogs to PRIME-001..004**: `parse_axioms` returns `[]` on unrecognized output; missing → **VERIFIED_EMPTY indistinguishable**; `if len(cone)==0: gate3="Gate 3 Certified"`; hardcoded `clean_cone=true`,`pa_encodable=true`,`gate3`,`tcb_tier` for `kind=="lexlean"`; `suite["passed"]=all_fixtures_pass and sla_ok` **not requiring `clean_cone`/applicable axiom policy**; negative-control depth (PRIME-003); standalone `prime-kernel` external fixture / CI cwd (PRIME-005); artifact freshness/shared build identity (PRIME-006); **LexLean 1.2 vs report 1.0** (PRIME-007); `no sorryAx`/`native_decide`. 
- **PRIME Gate G2 DDC scaffolding is synthetic/staged with an honesty conflict** (see ADR-0050): `crates/phase6-audit/src/ddc.rs`, `scripts/run-ddc-witness.sh`, `crates/phase6-audit/examples/emit_phase6_ddc_package.rs`, `docs/evidence/.../ddc_witnessed_phase6_package.json`, `docs/evidence/.../DDC_TEST_EVALUATION.md`, `apps/phase-mirror`, `mount/PHASE MIRROR`. `emit_phase6_ddc_package` constructs a `Witnessed`-shaped package (synthetic; hardcoded sha256; **self-computed `second_party_signature`**; `witnessed_claimed`; all-5-`witnessed`; `DdcEstablished`; `second_pipeline=phase-mirror-pipeline`; `#[example]`); `phase6-verify` returns `kind=witnessed`; **but** `phase6-audit` verifying-judge≠judging-chain; `g2_status=UNMET`; `run_state=DDC_HARNESS_PREPARED_EXECUTION_STAGED`; `G2_generation_level_ddc` unmet; `NOT_EVALUATED`; **no synthetic/fixture/replay substitution**; `DDC_TEST_EVALUATION` "Gate G2 holds witnessed evaluation evidence" is **package-level, not chain-G2**; **`P6-WITNESSED-CLAIM-UNSUPPORTED`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-WITNESS-NO-SECOND-PARTY`,`P6-WITNESSED-EVIDENCE-NOT-INDEPENDENT`,`P6-DDC-INDEPENDENCE-UNDEVIDENCED`.** `gate` **G2 `UNMET`.** 
- **Pre-existing `clippy::field_reassign_with_default`** in untracked `crates/phase6-audit/examples/emit_phase6_ddc_package.rs:102-103` breaks `clippy -D warnings` (`HG-01`); `cargo check` ok; **not applied; user-owned.** 
- **Pre-existing `docs/generated` drift**; **regenerated**; `check-doc-drift` clean; keep `HG-06`. 
- `cargo run -p …` → `--manifest-path crates/phase6-audit/Cargo.toml`. 
- `HG-10 7/9`,`NOISE`,`fast`. 
**Already-strong PRIME baseline.** `phase6-audit` pure fail-closed `VerdictKind`/`EvidenceStatus`,`P6-*`,`AC6.*`,`producer≠judge`,recompute,`item_digest`,canonical,no-clock,no `sorryAx`,`P6-PREMATURE-PHASE6`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-WITNESSED-CLAIM-UNSUPPORTED`,`P6-WITNESS-NO-SECOND-PARTY`,`P6-WITNESSED-EVIDENCE-NOT-INDEPENDENT`,`P6-EVIDENCE-DIGEST-MISMATCH`,`P6-UNREADABLE…`,`P6-MALFORMED…`,`P6-ABSENT…`,`P6-FAILED…`,`P6-DECLARED-NON-CONVERGENCE`, ordering, `kani proofs`,`phase6-differential`, `apps/phase6-verdict`; `prime-kernel`+`prime-cert-checker`; `gate-rule-registry` falsification/mutation; ADR-0045 conformance/fuzzing; ADR-0047 SLSA/in-toto/SBOM/pinned/hermetic/clean-room; ADR-0049 §1 dual reporting + `docs` drift + `docs generated` + `HG-01..09`; `R-REPORTING`. 
**But:** `template/prime-kernel` harness lacks those; `phase6-audit` **`emit_phase6_ddc_package` synthetic `Witnessed`** vs `g2_status=UNMET`/`NOT_EVALUATED` conflict; **`G2`/`G1`/`G3`/`G4`/`G5` unmet**; **`NOT_EVALUATED`**; **measured value not established**; **PRIME `phase6-audit` ≠ `template/prime-kernel` ≠ `crates/pirtm` ≠ Phase Mirror.** 

### Why "production grade resolution"
The source is explicitly preliminary; "production grade" here = **engineering + verification rigor + honest closure**, **not** a claim of operational certification. Resolving the critique = **apply it**: remediate fail-open evidence paths, bind proofs to artifacts, make missing/failed/prohibited verification fail closed, make evidence independently verifiable + reproducible + adversarially tested, separate simulation from certification, **machine-record**, **wire all tests to CI/CD reporting**, keep docs generated/current, and **honestly disposition + close** each finding with a reproducible counterexample-or-refusal proof — **while preserving `NOT_EVALUATED`/`Claimed`/gate honesty.**

## Decision

Adopt **production-grade, evidence-bound, fail-closed remediation of the audit critique** built on **industry best practices**, **on top of PRIME's existing honesty + `phase6-audit` + `prime-kernel` + reporting substrate**, with **automated human-readable machine-generated reporting connected to all tests and integrated into CI/CD**. Concrete schedule: **`docs/harness/PRIME-AUDIT-REMEDIATION-PLAN.md`.** **ADR-0050 governs Gate G2 `Witnessed` DDC specifically; this ADR governs applying the *entire* critique to production grade; both reinforce.** **No part claims closure.**

### 1. Fail-closed verification (never certify on missing/failed/prohibited evidence) — NIST SP 800-53 CA/SI; source §4.3; PDF p.2; `phase6-audit`
- **Safe default:** `Unreadable`/`Malformed`/`Absent`/`Failed`/`DeclaredNonConvergence`; no fallback→success; no `PASS` w/o executed check; no `NOISE`→`PASS`; `NOT_EVALUATED`. 
- **Fix `template/prime-kernel`:** `parse_axioms`→**`VERIFIED_EMPTY|MISSING|MALFORMED`**; missing/unrecognized→**not empty→not certified**; **no hardcoded** `Gate 3 Certified`/`clean_cone`/`pa_encodable`; `suite["passed"]` require `clean_cone`+applicable axiom policy+rejection; `lexlean` kind derive from evidence; no `clean_cone` bypass. 
- **No synthetic/fixture/replay/false-evidence substitution;** no `native_decide`/`sorryAx`; prohibited axioms; unavailable tooling ⇒ refuse. 

### 2. Evidence integrity & artifact binding (digest/theorem-name ≠ proof) — PDF p.2; source §4.4; `phase6-audit` AC6.9; SLSA/in-toto; `template.lock`
- Bind verification **to actual artifact + inputs + outputs**; canonical digests sha256/BLAKE3; `item_digest`,`body_matches_digest`; `P6-*`; **not string-scan/hash→proof; not keyword→cert; not constant digest; not `DummyProof`; not `P6-PARENT-ANCHOR-INVALID`; `P6-EVIDENCE-DIGEST-MISMATCH`; `P6-CLAIMED-EVIDENCE-MISLABELED`.** Real provenance; `reproducible`; `G4`; `G5`. 

### 3. Independent verification & validation (IV&V) + reduce TCB + verified compilation — source §4.8; `phase6-audit` producer≠judge; ADR-0041; `prime-cert-checker`
- **Producer ≠ judge**; judge recomputes from package alone; canonical; `phase6-verify` separate; `apps/phase6-verdict`. **Second-party independent reproduction; clean-room;** **DDC** (ADR-0050). **Kernel-checked where possible:** Lean 4 kernel,`prime-kernel`,`no sorryAx`,`#print axioms`,`gate-scan`,`prime-cert-checker`,Kani; **honest scope** (`Witnessed`≠total trust; outside-scope; `AC6.7`). **Not assume PIRTM-original/Phase-Mirror/`template/prime-kernel` share PRIME's rigor.** **de Bruijn criterion; CompCert; CakeML; small trusted kernel.** 

### 4. Reproducible Builds / hermetic / clean-room / supply-chain (SLSA/in-toto/Sigstore/SBOM; source §4.6; ADR-0047/0048; PRIME-005/006; `REPRODUCTION.md`)
- **Pinned 40-char SHA**, `Cargo.lock`,`template.lock`,`lexlean.lock`,`rust-toolchain`,`lean-toolchain`,`prism.toml`,`SOURCE_DATE_EPOCH`,`cargo vendor`, hermetic sandbox/no network, `SOURCE…`, `clean-room`, `rebuild from source`, `docs generated`+`docs-drift`. **No `P6-PIN-NOT-GIT-SHA`,`P6-PIN-*`.** **Artifact freshness + shared build identity** (`rebuild or digest`; `G4`). **Standalone `template/prime-kernel` + correct `prime-kernel` cwd + clean checkout + pin external fixtures** (PRIME-005/006). **LexLean version contract reconcile** (PRIME-007). **`template/prime-kernel` separate repo: remediate independently; don't break PRIME.** 
- **SLSA Build L3; in-toto; Sigstore/Cosign; SBOM SPDX+CycloneDX; signed; content-addressed; append-only transparency;** `R6`; `R5`. **`P6-WITNESS-NO-SECOND-PARTY`,`P6-CLAIMED-EVIDENCE-MISLABELED`; no self-signed; not `emit_phase6_ddc_package` synthetic self-signed.** 

### 5. Mathematical soundness + implementation correspondence + formal methods (source §4.1/4.2; `no sorryAx`; `phase6-audit`; `template/prime-kernel`; `crates/pirtm`)
- Precise properties+assumptions+obligations; `open`/`build`/`some-true` (**R2**); reconcile axiom ledgers (PIRTM-008; `#print axioms`; no `sorryAx`; `gate-scan`); `gate-rule-registry`; **not assume `LoweringSoundness` scope** (PIRTM-007: nonexpansive≠strict contraction; model↔executable); not conflate; **implementation correspondence**: translation validation; `P6-*`,`AC6.*`,`SCALE_GOLDILOCKS`,`contractivity`,`ConeManifest`,ADR-0045; `phase6-audit` verified; **verify `crates/pirtm` separately; `pirtm-original` external not assumed.** 
- **Lean 4 / Kani / formal** (`HG-03`; `scripts/run-kani-gate.sh`; `apps/phase6-verdict`; `template/prime-kernel`; `gate-scan`; `prime-cert-checker`). 

### 6. Adversarial qualification & testing (source §4.5; `gate-rule-registry`; ADR-0045; `HG-02/03/05/07`; `P6-*`)
- **Differential testing; N-version; conformance; golden; translation validation; mutation; rejected witnesses; `FX-*`,`W-*`,`min_rejected_witnesses_per_control`; `HG-05` replay; `phase6-differential`; `phase6-audit` 15+37+Kani; ADR-0045 differential fuzzing (`wasm-smith`,`AFL++`,`libFuzzer`,`Csmith`); `HG-07` self-tests.** **Full-path negative controls assert REFUSAL** (not just detection; PRIME-003); invalid/tampered/prohibited/unavailable. **`P6-*`.** **Falsifiability ("check counts only if it could have shown claim wrong").** 

### 7. Honest reporting + audit trail + disposition + no silent acceptance (source §6; PRIME R1/R2/R4/R5; `P6-*`; `NOT_EVALUATED`)
- **R1 single source; `CONFORMANCE.md` regenerated. R2. R4 no `TODO`. R5 failure register. `NOT_EVALUATED`. `Claimed`≠`Witnessed`. `NOISE`≠`PASS`. `Absent`≠`Malformed`≠`Failed`≠`Unreadable`. no `PASS` w/o check. no `P6-RESIDUAL-*`/`P6-NON-INJECTION-OVERCLAIMED`/`P6-DDC-RESIDUAL-CONFLATION`.** **Separate simulation from operational certification + label** (PM; `phase-mirror`). 
- **Disposition (source §6).** Per finding: **confirmed/corrected/disputed/intentional simulation/not reachable/superseded** + pinned source + reproducible commands+results + remaining limits; disputed→counterexample/enforcement path; **corrected/disputed open until evidence reviewed; correction independently reproducible before "qualified."** 
- **Reconcile honesty conflicts** (§Context G2 scaffolding; `PM-*`; `PIRTM-*`; `DDC_TEST_EVALUATION`). **`g2_status`,`NOT_EVALUATED`,`verdict_kind` accurate.** 

### 8. Automated human-readable reporting connected to ALL tests + integrated into CI/CD; documentation always up to date & machine generated (**R-REPORTING**; user requirement; ADR-0049 §1; ADR-0050 §5; `R1/R4/R8`)
**Requirement.** **Every test/check** — incl. **remediation regression tests** + **audit re-scan** + **`template/prime-kernel`** + **`phase6-audit`** + **G2/DDC** + **all existing `HG-01..09`** — **connected to automated human-readable reporting integrated into CI/CD; machine-readable + human-readable; docs always current & machine generated; fail-closed drift; `NOT_EVALUATED`; `NOISE`≠`PASS`.** Wired onto existing PRIME: `run_tests.py` dual JSON+GFM `reports/`; `.github/workflows/prime-harness.yml`; `evidence/*.json`; `scripts/write-surface-evidence.py`; `pr-report` `needs all`,`always()`; `scripts/pr-report.sh`; `$GITHUB_STEP_SUMMARY`; `scripts/sticky-comment.mjs`; `scripts/generate-local-report.py`/`generate-pr-report.py`; `scripts/check_ci_topology.py`; **`docs` `HG-06`** `run-docs-gate.sh`→`check-docs.sh`→`check-doc-drift.sh`+`check-doc-samples`+`check-doc-links`; `scripts/generate-docs.py`→`docs/generated`; `CONFORMANCE.md` regenerated; pre-commit **`R8`** regenerates+stages `TEST_REPORT_LATEST.md`/`test_report_latest.json`/`PRIME_HARNESS_REPORT_LATEST.md`; `docs/harness/LOCAL-CI-REPORTING.md`. **`template/prime-kernel` remediation must also feed/not break `R-REPORTING`.** Add `audit-remediation` + `g2-ddc` surfaces. 

### 9. Production-grade "Definition of Done" + closure + no regression + rollback + observability (CMMI/SSDLC/V&V; `R1..R8`; `P6-*`; `G1..G5`)
- Per finding + cross-cutting: implemented; **fail-closed proven**; artifact-bound; `no sorryAx`; `no synthetic`; reproducible clean pinned; independently verified; adversarial tested; `P6-*`/regression green; `HG-01..09`; `R-REPORTING`; docs generated; **`NOT_EVALUATED` honest**; **G1..G5 honest**; **no overclaim.** **Disposition + evidence recorded.** 
- **No regression** (`HG-*`,`phase6-differential`,`gate-scan`,`check-doc-drift`,`template`/`apps`,`clippy`,`kani`,`replay`); **rollback**; **least privilege**; **observability** (reports/evidence); **`HG-01` fix `emit_phase6_ddc_package`.** 
- **No `TODO`.** 

### 10. Proposed collaboration boundary (source §5 + PDF p.3; NOT change; no gate advancement)
**PRIME/PIRTM = optional external mathematical evidence provider;** scoped property + assumptions + artifact identity + verification receipt; **independent evidence check** (provenance, proof scope, input binding, rejection behavior); **Qortara retains policy, authority, governance disposition, release; no receipt grants authorization, overall compliance, or automatic release; not combined governance; candidate, not commitment; `G1`; `NOT_EVALUATED`.** 

## Consequences

### Positive
- Concrete production-grade remediation path; **fail-closed**; **artifact-bound**; **reproducible**; **independently verified**; **adversarially tested**; **honest disposition/closure**; **`template/prime-kernel` fixed**; **G2 scaffolding honesty reconciled** (ADR-0050); **`emit_phase6_ddc_package` clippy + synthetic-not-G2**; **`docs generated` current**; **R-REPORTING**; **no overclaim**; **`NOT_EVALUATED` preserved.** 

### Negative / Trade-offs
- **Cost/latency**: rigorous verification, reproducibility, independent re-verification, second-party signing, hermetic envs, CI time, reporting, closure evidence. 
- **Cross-repo**: `template/prime-kernel` (own git), `pirtm-original`, `prime-kernel`, `phase-mirror-(echo)`, `mount/PHASE MIRROR`, `apps/phase-mirror`, Qortara boundary; maintainer closure. 
- **Not** delivered: actual remediation execution, real `G2`, `G1`, `machine_usability`, production readiness, measured value, hosted-CI proof, external findings cleared. **Explicit Decision points; no `TODO`.** 
- **Honest scope:** production-grade **process + evidence**, **not** assertion that PRIME is production-certified or that audit findings are closed. 

### Invariants Maintained (PRIME + this ADR)
1. Preserved verbatim `Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.` 
2. **R1/R2/R4/R5/R6/R8.** **`CONFORMANCE.md` regenerated; `docs generated`; docs-drift.** 
3. **Fail-closed; no `PASS` w/o check; no synthetic/fixture/replay; `NOISE`≠`PASS`; `Claimed`≠`Witnessed`; `Absent`/`Malformed`/`Failed`/`Unreadable`/`DeclaredNonConvergence`.** **`P6-*`.** 
4. **producer≠judge; no self-signed; `P6-WITNESS-NO-SECOND-PARTY`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-WITNESSED-CLAIM-UNSUPPORTED`,`P6-WITNESSED-EVIDENCE-NOT-INDEPENDENT`.** 
5. **`no sorryAx`,`no native_decide`,`#print axioms`,`gate-scan`.** **Witnessed≠total trust; outside-scope.** 
6. **`G1..G5`; `G2` `UNMET` (ADR-0050); `G2_generation_level_ddc`; `NOT_EVALUATED`.** **`NOT_EVALUATED` until all.** 
7. **R-REPORTING.** **Disposition/closure evidence; no silent accept; no `TODO`; no overclaim; source findings open pending maintainer + reproducible evidence.** **Boundary (no receipt→authorization; `G1`).** 

## Machine-Checked Completion Criteria

**This ADR (documentation; none claims closure):**
- [x] Critique sourced (`prime_technical_review.md`,`prime_mathematical_evidence_graphics.pdf`,`PRIME-AUDIT-REPORT-2026-11-29.md`,ADR-0049/0050,…); **24** + cross-system(1–8) + evidence rule + qualification seq + disposition + boundary; PRIME baseline + PRIME-specific gaps. 
- [x] **Industry best practices named & mapped** (fail-closed; evidence integrity/artifact binding; IV&V; verified compilation/de Bruijn/CompCert/CakeML/small kernel; reproducible/hermetic/clean-room; **SLSA/in-toto/Sigstore/SBOM**; NIST SP800-53/800-218/SSDF; **SSDLC**; **V&V**; formal methods Lean/Kani; differential/conformance/mutation/falsifiability/adversarial/fuzzing; honesty/audit trail/disposition; **R-REPORTING**; no-overclaim). 
- [x] **R-REPORTING** wired; **no `TODO`; `NOT_EVALUATED`; `G1..G5`; `G2`/ADR-0050; `R1..R8`.** 
- [x] Honest scope; no claim closure/production. 

**Closure (NOT claimed; evidenced per finding + `PRIME-AUDIT-REMEDIATION-PLAN.md`, not by this ADR):**
- [ ] `template/prime-kernel` **PRIME-001..007** fixed (fail-closed `VERIFIED_EMPTY`; no hardcoded `Gate3`; `passed` requires `clean_cone`; `lexlean`; full-path refusal; standalone `kernel`+CI; artifact freshness; LexLean contract; `no sorryAx`). 
- [ ] **PIRTM-001..009** (external `pirtm-original` + verify `crates/pirtm`). 
- [ ] **PM-001..PM-008** (+`apps/phase-mirror`,`mount/PHASE MIRROR`,`phase-mirror-(echo)`; separate simulation). 
- [ ] `emit_phase6_ddc_package` **clippy**; **not synthetic-G2**; **G2 `Witnessed` real run** (**ADR-0050**); `g2_status`; `DDC_TEST_EVALUATION` honest. 
- [ ] `docs generated` current; `check-doc-drift`; `HG-01..09`. 
- [ ] Cross-system **1–8**; **fail-closed**; **artifact-bound**; **reproducible**; **IV&V**; **adversarial**; **measured value**; **independence**. 
- [ ] **R-REPORTING**; **disposition/closure**; **no `PASS` w/o evidence**; **`NOT_EVALUATED`→ honest**; **`G1`+`G2`+`G3`+`G4`+`G5`** before chain `machine_usability`. 

## Related
- `docs/prime_technical_review.md`; `docs/prime_mathematical_evidence_graphics.pdf`; **`docs/PRIME-AUDIT-REPORT-2026-11-29.md`**; **`docs/harness/PRIME-AUDIT-REMEDIATION-PLAN.md`**. 
- **ADR-0050** (+ `docs/harness/G2-WITNESSED-DDC-PLAN.md`); **ADR-0049**; **ADR-0045**; **ADR-0046**; **ADR-0047**; **ADR-0048**; **ADR-0040/0041**; **ADR-0020**; `docs/Phase 6…`,`docs/CURRENT-CHAIN…`,`docs/harness/LOCAL-CI-REPORTING.md`,`docs/evidence/current-chain/**`,`docs/generated/**`,`gate-rule-registry.toml`. 
- `crates/phase6-audit/**`,`apps/phase6-verdict/**`,`apps/phase7-federation/**`,`template/prime-kernel/**`,`kernel`,`multiplicity-lexlean`,`apps/phase-mirror`,`mount/PHASE MIRROR`,`crates/pirtm`,`template/prime-kernel`,`prime-kernel`. 
- `run_tests.py`,`.github/workflows/prime-harness.yml`,`.githooks`,`scripts/**`,`reports/**`,`evidence/**`,`REPRODUCTION.md`,`REPRODUCIBLE…`,`AGENTS.md`. 
- `PrimeMateriaCommons/pirtm-original`,`PrimeMateriaCommons/prime-kernel`,`phase-mirror-(echo).zip`,`Qortara`. 
