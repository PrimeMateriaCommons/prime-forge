# Gate G2 Resolution Plan — `Claimed` → `Witnessed` via Diverse Double-Compiling (DDC) + Automated Machine-Generated Reporting

**Companion to:** `docs/adr/adapters/ADR-0050-Gate-G2-Witnessed-Diverse-Double-Compiling.md`
**Project:** `/run/media/multiplic/AGI/prismagi/mount/PRIME`
**Scope:** **Gate G2 only.** Not G1 (governance), not G3 (package), not chain crossing.

> **Honesty statement.** This is a plan, not a result. **Gate G2 is `UNMET`.** Phase 6 today is `Claimed`. **A DDC harness is the instrument; it is not the run.** Nothing below asserts that two independent toolchains have executed, that outputs agree, or that `verdict_kind: Witnessed` has been recorded. **G2 remains `UNMET` until the execution run in §6 exists and is machine-recorded.** G1 remains separate. The chain verdict remains strictly `NOT_EVALUATED`. Facts below are read from PRIME source/docs; anything not yet verified is marked **Decision required** or **to verify**, never claimed.

**Preserved line (verbatim, mandatory on all outputs):**
> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Wired-in requirement: R-REPORTING — all tests → automated human-readable reporting in CI/CD; docs always up to date & machine generated

Per user direction + ADR-0049 §1 + `docs/harness/LOCAL-CI-REPORTING.md`, **every test and check in this plan** (and across PRIME) **must** be **connected to automated human-readable reporting integrated into the CI/CD pipeline**, emitting **machine-readable + human-readable** artifacts, with **documentation always up to date and machine generated**, never hand-edited, **fail-closed on drift**. See **§9** for concrete wiring. **No test may be excluded; skipped = `NOISE`, never `PASS`.**

---

## 1. Objective, gate text, success condition

**Objective.** Resolve Gate G2 using **industry best practices** on top of PRIME's existing `phase6-audit` producer/judge boundary, with **all tests wired to automated human-readable machine-generated CI/CD reporting**.

**Gate (authoritative).**
> **Gate G2: Advance Toward Witnessing (Mechanism Specified; Run Pending)** — **`UNMET`.** *A DDC harness is the instrument that makes a dual-toolchain verification run possible. It is not the run itself.* Phase 6 `Claimed` (3 contiguous iterations, host class `host-class-test`, byte-identical). Thompson compiler-injection residual explicitly declared **un-kernel-checked**. **Requirement:** **Two independent toolchains must actually execute on the V2 bootstrap loop, their outputs compared and found to agree (or divergences localized), and the evaluation machine-recorded with `verdict_kind: Witnessed`.** Until that execution run exists, **G2 `UNMET`.**

**PRIME's stronger reading (must also satisfy).** `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md` G2 = "**A witnessed Phase 6 result, including generation-level DDC for the Phase 6-to-Phase-7 bridge**"; record `G2_phase6` + **`G2_generation_level_ddc`**; `CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS` "Replay is verdict-level DDC only… not generation-level"; `crates/phase6-audit/README` "demonstrated DDC is verdict-level only"; phase-7 evidence `G2_generation_level_ddc` unmet. **So: generation-level DDC, incl. Phase 6→Phase 7 bridge.** The user's wording is a precise subset; both must hold. Not a fixture/synthetic/replay substitute. **G1/G2/G3 ordered; G1 separate; `NOT_EVALUATED` until G1+G2+G3+G4+G5.**

**Success condition (all machine-checkable; all under R-REPORTING).**
1. **Two independent toolchains** (§4), **documented independence evidence** sha256, `scope.second_pipeline == thompson.pipeline_id`, not self, **not replay-only**, not sharing relevant TCB, **named**.
2. **Both actually execute on the V2 bootstrap loop** (§3) independently → outputs.
3. **Outputs compared & agree OR divergences localized** (§5); `P6-*` findings empty; no unclassified; `DifferenceClass`; `ClassifiedDifference`; `DifferenceClassification`; host-normalization witness; `CrossToolConsistency` AC6.3; stability + cleanliness + non-injection; `ConvergenceClass::FixedPoint`; `termination`.
4. **Machine-recorded `verdict_kind: Witnessed`** (§6): `VerdictKind::Witnessed`, `kind="witnessed"`, code 4; `ThompsonMode::DdcEstablished`; residual removed; `non_injection_established=true`; **all 5 evidence `Witnessed`**; `independent=true`; sha256 `signature`; `thompson.second_party_signature` sha256; `phase6-driver --independent --signature`; `phase6-verify`; `apps/phase6-verdict`; `phase6/package/1`; content digest; canonical; inside `PRIME` (G5); `G2_phase6`; **`G2_generation_level_ddc`**; recorded in generated reports/evidence/docs. **Producer ≠ judge. Not self-signed.**
5. **R-REPORTING satisfied** (§9); docs machine-generated & current; docs-drift green; `NOT_EVALUATED` preserved.

**Non-goals.** Does not close **G1**; **G3**; **G4**; **G5**; does not establish **total trustworthiness**; does not remove **outside-scope** trust; does not claim `Witnessed` before run; does not hand-edit generated docs; does not require claiming `clang`/`mrustc`/`gccrs`/Cranelift are present.

---

## 2. Current state (read from PRIME; not re-run here)

- Phase 6 `Claimed`: `docs/evidence/current-chain/phase-6/{RESULT.md,phase6_verdict.json,current_chain_phase6_package.json,preconditions.md}`; `kind=claimed`,`code=3`,`findings=[]`,`evidence_status` all `claimed`,`stability_established=true`,`cleanliness_established=true`,`non_injection_established=false`,`computed_convergence=fixedpoint`,`supported_notion=byte`,`iteration_count=3`,host `host-class-test`,`non_injection_residual=DECLARED_ASSUMPTION`,`gate_status=CLAIMED_ESTABLISHED (Witnessed Pending Independent Second-Party DDC)`,`non_injection_basis="residual declared; non-injection not established"`; `convergence_notion=byte`; pin-set sha256; `package_digest`; AC6.0–AC6.10 PASS; Kani `proofs.rs` 16 harnesses; 37+15 tests; `NOT_EVALUATED`.
- Mechanism specified: **ADR-0049 §3** (Proposed) `crates/phase6-audit/src/ddc.rs` + `scripts/run-ddc-witness.sh`; **two disjoint toolchains**; semantic-identity/byte-equivalence; agreement run "evidentiary basis to address… Thompson compiler injection residual… `Claimed`→`Witnessed`." **Run pending.** 
- **DDC scaffolding in working tree (pre-existing, untracked/uncommitted; NOT mine; NOT proof of G2).** `crates/phase6-audit/src/ddc.rs` (`DdcToolchainProfile`,`DdcArtifactComparison`,`DdcWitnessEvaluation`,`is_witnessed()=overall_agreement && second_party_signature.is_some()`; Alpha=PRIME in-tree; **Beta=PHASE MIRROR**; not wired into `evaluate()`); `pub mod ddc` in `lib.rs`; `scripts/run-ddc-witness.sh` (stages `evidence/ddc/ddc_toolchain_profile.json`; Beta `/mount/PHASE MIRROR`; `phase-mirror-prism/tools.lock`; **`run_state=DDC_HARNESS_PREPARED_EXECUTION_STAGED`,`g2_status=UNMET`; no execution/compare/`phase6-verify`; no `DdcEstablished`/`Witnessed`**); `crates/phase6-audit/examples/emit_phase6_ddc_package.rs` (**synthetic `Witnessed`-shaped package; hardcoded hashes; self-computed signature; `#[example]`; NOT a real dual-toolchain run**); `apps/phase-mirror`; `mount/PHASE MIRROR/phase-mirror-prism`. 
- **Constructed `Witnessed` ≠ G2.** `docs/evidence/current-chain/phase-6/ddc_witnessed_phase6_package.json` + `docs/evidence/current-chain/phase-6/DDC_TEST_EVALUATION.md`. **I ran `phase6-verify` (`cargo run --manifest-path crates/phase6-audit/Cargo.toml --bin phase6-verify -- --package docs/evidence/current-chain/phase-6/ddc_witnessed_phase6_package.json`): `kind=witnessed`,`code=4`,`findings=[]`,5 witnessed,`non_injection_established=true`,`package_digest=140b4f5c2bc08a1e4900eabeba5aeaeb26ba319913e8623753566499c9feb6d5`,`pipeline=phase-mirror-pipeline`.** Judge-accepts-well-formed `DdcEstablished` ≠ two independent toolchains actually executed on V2 bootstrap + outputs compared + divergences localized; **not a fixture/synthetic/replay substitute**; `phase6-audit` README verifying judge≠judging chain; **`g2_status=UNMET`; `G2_generation_level_ddc` unmet; `NOT_EVALUATED`.** `DDC_TEST_EVALUATION.md`'s "Gate G2 holds witnessed evaluation evidence" is **not** chain-level G2; **G2 `UNMET`.** This plan does not claim it. 
- **`docs/generated` currently stale** (`check-doc-drift.sh` FAILS because `phase6-audit::ddc` etc. present vs committed generated docs); per R-REPORTING regenerate `scripts/generate-docs.py` → `docs/generated`. 
- **Pipeline Beta candidate:** **PHASE MIRROR** `/mount/PHASE MIRROR`, `phase-mirror-prism`, `apps/phase-mirror`, `phase-mirror-pipeline`, `phase-mirror-prism` pin `e28ca2f396219b1e4f9e6982db7c8b677b7b7875`. **Candidate ≠ proven independence; not asserted PHASE MIRROR regenerates PRIME V2 + compares; `P6-DDC-INDEPENDENCE-UNDEVIDENCED`,`P6-WITNESS-NO-SECOND-PARTY`.**
- Judge ready: `crates/phase6-audit`. `PACKAGE_FORMAT="phase6/package/1"`. `evaluate()`. `VerdictKind`. `EvidenceStatus`. `ThompsonMode`. `DifferenceClass`. `ConvergenceClass`. `CrossToolConsistency`. `ClassifiedDifference`. `DifferenceClassification`. `IndependenceEvidence`. `ThompsonDeclaration`. `EvidenceItem`. `Provenance`. `PhaseAnchors`. `ScopeDeclaration`. `TripleSnapshot`. `IterationRecord`. `ManifestVerdict`. `OutsideScopeRegister`. `TerminationRecord`. `DeliverableClaim`. `EvidenceStatuses`. `RegenerationObservation`. `ExternalObservationProducer`. `PackageProducer`. `observation_digest`. canonical JSON. `RESIDUAL_TEXT="the chain is at a manifest-conforming fixed point; non-injection is assumed, not established"`. `checks::* P6-*`. `phase6-driver`,`phase6-verify`,`phase6-differential`. `apps/phase6-verdict`. **Verdict-level DDC only today.** 
- Reporting ready: **ADR-0049 §1**; `run_tests.py` HG-01…HG-09 `fast/full/ci/report-only` dual JSON+MD `reports/`; `.github/workflows/prime-harness.yml`; `scripts/pr-report.sh`; `write-surface-evidence.py`; `generate-local-report.py`; `generate-pr-report.py`; `sticky-comment.mjs`; `check_ci_topology.py`; `$GITHUB_STEP_SUMMARY`; `evidence/*.json`; `docs` gate `run-docs-gate.sh`→`check-docs.sh`→`check-doc-drift.sh`+`check-doc-samples.py`+`check-doc-links.py`; `docs/generated/*`; `CONFORMANCE.md` regenerated; pre-commit `R8` regenerate+stage `TEST_REPORT_LATEST.md`/`test_report_latest.json`/`PRIME_HARNESS_REPORT_LATEST.md`; `LOCAL-CI-REPORTING.md`; `NOISE`≠`PASS`. 
- Supply chain ready: **ADR-0047** SLSA-L3/in-toto/SBOM/pinned/hermetic/clean-room; **ADR-0048** M-of-N; **ADR-0045/0046/0041/0040**; `gate-rule-registry.toml`; `REPRODUCTION.md`; `evidence/`. 
- G1 unmet; `G2_generation_level_ddc` unmet; `NOT_EVALUATED`. 
- **Environment fact (this mount):** `rustc`/`cargo`, `gcc`, `lean`/`lake`/`elan`, `ocaml`, `node`, `bun`, `python3` present; **`clang`,`mrustc`,`gccrs`,`rustc_codegen_cranelift` NOT installed.** Rust in CI `1.99.1`; reproduction doc suggests `1.82.0+`; Lean `v4.12.0`. **(to verify at provisioning.)**

---

## 3. V2 bootstrap loop definition (what must run twice, independently)

"V2 bootstrap loop" = PRIME **V2 self-hosting regeneration** (`docs/Phase 6 Fixed Point Convergence.md`; ADR-0049 V2: PIRTM v2, LexLean v2, PrismPM v2; `prism-code`). **Mutual recursion, not a pipeline.** 

- **AC6.1 Iteration 1:** generate **PIRTM v3 = LexLean v2 × PMC|Ξ v2** applied to PIRTM source; record attestation, cone map, behavioral corpus, pins.
- **AC6.4 iterate** until triple stable or budget exhausted: `(PIRTM*, LexLean*, PMC|Ξ*)`; `PIRTM*` generates `LexLean*`,`PMC|Ξ*`; `LexLean* × PMC|Ξ*` generates `PIRTM*`. **Converge `ConvergenceClass::FixedPoint`**; **convergence budget** (current 3; typical 2–3; **record**; `P6-BUDGET-EXCEEDED`; `non_convergent`; `AC6.10`).
- **Fixed-point notion declared** (byte / semantic / cone / behavioral; current **byte** under host class `host-class-test`; `AC6.0`,`AC6.2`,`AC6.8`); **host class**; **pin set** (40-char git SHA; `P6-PIN-NOT-GIT-SHA`; pin-set sha256); **manifest version** + **AC6.6 Gate-3 conformance** (§4∪§4b; `P6-GATE3-REJECTED`…); **`AC6.3` cross-tool consistency**; **`AC6.5`**; **`AC6.7`**; **`AC6.9`**; **`AC6.10`**.
- **AC6.3 note:** `lexlean_from_pirtm_hash==lexlean_from_lexlean_hash`; `pmc_from_pirtm_hash==pmc_from_pmc_hash`. **AC6.3 is *within* a pipeline; it is NOT DDC. DDC = independent *second pipeline* re-generating outputs (§4).**
- **G5:** inputs/evidence inside `PRIME`.
- **Output to compare (§5):** regenerated triple artifacts + attestations + cone maps + behavioral corpus + `CrossToolConsistency`, per pipeline, per round; final fixed-point triple; `package_digest`.
- **Pipeline B must independently reproduce the same defined outputs from pinned source; not merely re-read pipeline A's package.**

**Pipeline A / Pipeline B execution.** Each pipeline runs §3 end-to-end in its own **hermetic** environment (§7), from **pinned source**, emitting `RegenerationObservation` (not verdicts). A and B **do not share relevant compiler TCB**; A's output is not fed as trusted input to B's generation (B regenerates from source); no shared signing key; no shared cache that could correlate errors (or document it); results compared by §5. (Detailed `docs/harness/G2` runner in §6.)

---

## 4. Two independent toolchains — selection, independence, provisioning

**Requirement.** Two **independent** toolchains; **not** the chain judging itself; **not** re-judging/replaying the same package (**generation-level**, not **verdict-level**); `scope.second_pipeline` named `== thompson.pipeline_id`; **`independence_evidence[]` sha256**; `P6-DDC-PIPELINE-UNDECLARED`, `P6-DDC-INDEPENDENCE-UNDEVIDENCED`, `P6-DDC-EVIDENCE-DIGEST-INVALID`, `P6-DDC-NOT-WITNESSED`, `P6-WITNESS-NO-SECOND-PARTY`; producer≠judge; not self-signed; **not** shared relevant TCB.

**Independence must be evidenced**, dimension-by-dimension (recorded; sha256; second-party reviewed). At minimum document: distinct **compiler implementation**; distinct **backend/codegen**; distinct **build system/orchestration**; distinct **dependency source**; distinct **bootstrap seed**; distinct **provenance/signing key**; distinct **execution sandbox/host class** (or justify); what **is** shared (e.g. same pinned PRIME *source*, same manifest, same Lean **kernel**, same output *format*, same hardware, same pinned *library* versions) and argue shared items are **not** relevant TCB for the injection claim; **who** is independent (**Decision required**: named independent second party vs. independent in-repo pipeline; "second-party" per `P6-WITNESS-NO-SECOND-PARTY`); second-party **review** of independence. **No `P6-CLAIMED-EVIDENCE-MISLABELED`.**

**Candidate pairings (RECOMMENDED, to provision & evidence; NOT asserted available; verify; Decision required which).** **PRIME's own scaffolding names Alpha=PRIME in-tree, Beta=PHASE MIRROR** (`crates/phase6-audit/src/ddc.rs`; `scripts/run-ddc-witness.sh`; `mount/PHASE MIRROR/phase-mirror-prism`; `phase-mirror-pipeline`; `tools.lock`; `apps/phase-mirror`; `emit_phase6_ddc_package.rs`). **Candidate ≠ proven independence ≠ executed run; `g2_status=UNMET`.** Follow **ADR-0049 §3**:
- **Toolchain Alpha (Pipeline A):** upstream `rustc` **LLVM** backend (pinned `rust-toolchain.toml`; CI `1.99.1` / repro `1.82.0+`; `rust-src`) + **Lean 4 C-emitter + `clang`** (+ `gcc`); PRIME V2 self-hosting (`PIRTM/LexLean/PMC|Ξ`, `prism-code`); `lake build`; upstream `leanprover/lean4:v4.12.0`. 
- **Toolchain Beta (Pipeline B), diverse:** one of —
  - **`mrustc`** (alternate Rust compiler; classic rustc self-bootstrap diversity) producing pipeline B; or
  - **Cranelift** backend `rustc_codegen_cranelift` (same `rustc` frontend, **diverse backend**; *weaker* than full compiler diversity — record honestly); or
  - **`gccrs`** / hermetic **GCC** Rust frontend; or **full-source-bootstrap** `stage0`/`live-bootstrap`/`tinycc` seed + GCC; or
  - **Cross-language independent reimplementation**: `multiplicity-lexlean`, `template/prime-kernel`, `kernel`, `adapters/prime_lexicon_lean_verifier` (Lean backend), PRIME **C** reimplementations (`c-pirtm`, `c-pirtm-lexlean`, `crates/pirtm` vs C) — **only if documented as independent & not sharing relevant TCB.**
- **`gcc` + `rustc`** both-present baseline is **not** automatically "two independent toolchains" **for this loop** unless pipeline B genuinely regenerates PRIME V2 outputs independently with documented independence; **assert nothing.**
- **Kernel-checked anchor** (§8): **Lean 4 kernel** + `prime-kernel` + `prime-cert-checker`; no `sorryAx`/`native_decide`; `#print axioms`; `gate-scan`; verified `phase6-audit` + `apps/phase6-verdict`. **DDC + kernel checking are complementary; do not conflate.**

**Provisioning (plan).** Hermetic container(s); pinned; offline; no network; reproducible base; `SOURCE_DATE_EPOCH`; `rust-toolchain.toml`; `lean-toolchain`; `template.lock`; `Cargo.lock`; production locks **R6**; `cargo vendor`; separate sandboxes per pipeline; **separate signing keys**; least privilege. **In THIS mount, `clang`,`mrustc`,`gccrs`,`rustc_codegen_cranelift` are not installed → provision hermetic pipeline B OR select an in-repo independent pipeline; verify `command -v`; record.** **Nothing provisioned is claimed done.**

---

## 5. Comparison & divergence localization (agree OR localize)

Compare pipeline A vs B (and AC6.3 within each), per round & final:
- **byte identity**; **semantic identity**; **cone identity**; **behavioral identity** on corpus; attestation/digest equality; `DifferenceClass`; **normalization**.
- **`DifferenceClass`:** `byte_identical`, `host_normalized`, `cone_expanded_declared`, `cone_expanded_undeclared`, `behavioral_drift`. **Only** `byte_identical` / `host_normalized`(+witness) / `cone_expanded_declared`(+witness; manifest-validated) acceptable; **`cone_expanded_undeclared` ⇒ `P6-CONE-EXPANSION-UNDECLARED`; `behavioral_drift` ⇒ `P6-BEHAVIORAL-DRIFT`; unclassified ⇒ `P6-UNCLASSIFIED-DIFFERENCE`.**
- **Localize divergence:** which artifact/tool (`pirtm`/`lexlean`/`pmc_psi`; `tool`), which `field`, which `round`, `witness`, `justification`; `classified_differences`; `DifferenceClassification`; `ClassifiedDifference`; AC6.3 `classified_differences`; `P6-LEXLEAN-PATH-INCONSISTENT`,`P6-PMC-PATH-INCONSISTENT`. **No silent accept; no unclassified; not "rescue a PIRTM-only fixed point."**
- **Host vs semantic:** `host_normalized` requires `normalization_witness` (`P6-NORMALIZATION-WITNESS-MISSING`); **host-class-relativity** (`P6-SCOPE-HOST-MISMATCH`,`P6-EVIDENCE-HOST-MISMATCH`,`P6-HOST-CLASS-UNDECLARED`); `FALSE_BYTE_IDENTICAL`/`BYTE_CLAIM_CONTRADICTED`.
- **Convergence classification** (`AC6.5`): `fixed_point`/`convergent_not_yet`/`oscillatory`/`divergent`/`chaotic`/`non_convergent`; recorded; `P6-OSCILLATION-LABELED-FIXED`,`P6-NONCONVERGENCE-NOT-RECORDED`,`P6-NO-FIXED-POINT-SUPPORTED`,`P6-CLAIMED-NOTION-UNSUPPORTED`,`P6-CLASSIFICATION-MISMATCH`. **Oscillation/divergence/unbudgeted = failure, not delay.**
- **Cross-tool AC6.3** both pipelines. **Manifest AC6.6.** **`P6-*` findings must be empty for `Witnessed`.**
- Divergence ⇒ **not `Witnessed`**; `Failed`/`DeclaredNonConvergence`; **R5** register; **fail-closed**; remain `Claimed`/`NOT_EVALUATED`; Phase 7 blocked.

---

## 6. Execution run & machine recording (`verdict_kind: Witnessed`)

**Runner (scaffolding per ADR-0049 §3 + working-tree `ddc.rs`/`run-ddc-witness.sh`; complete it; harness≠run; `g2_status=UNMET` today; synthetic `emit_phase6_ddc_package` example ≠ run).** `scripts/run-ddc-witness.sh` + `crates/phase6-audit/src/ddc.rs`. Steps:
1. **Freeze scope (AC6.0):** notion; host class(es); pin set (40-char SHAs; pin-set sha256); manifest version; convergence budget; `scope.second_pipeline`; `second_party`. 
2. **Pipeline A** run §3 hermetic → `RegenerationObservation` A. **Pipeline B** (independent §4) run §3 hermetic → `RegenerationObservation` B. **Not** replay; **not** re-judge same package. 
3. **Compare** §5 → `CrossToolConsistency`; `DifferenceClassification`; `ClassifiedDifference`; resolve/localize; produce combined `RegenerationObservation` for DDC. 
4. **Thompson (AC6.7) `DdcEstablished`:** `thompson.mode=ddc_established`; `thompson.pipeline_id == scope.second_pipeline`; `thompson.independence_evidence[]` sha256; `thompson.second_party_signature` sha256; `thompson.status=witnessed`; `thompson.provenance.independent=true`; `thompson.provenance.signature` sha256; `thompson.digest` matches; **no residual simultaneously** (`P6-DDC-RESIDUAL-CONFLATION`,`P6-RESIDUAL-WITH-DDC-SIGNATURE`,`P6-NON-INJECTION-OVERCLAIMED`,`P6-RESIDUAL-NOT-DECLARED`; canonical `RESIDUAL_TEXT` removed). 
5. **Evidence statuses → `witnessed`** for **all five** (`EvidenceStatuses`); payloads; `item_digest`; independent; signatures; not `claimed`/`absent`; `P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-EVIDENCE-ITEM-ABSENT`,`P6-WITNESSED-CLAIM-UNSUPPORTED`. 
6. **Anchors (AC6.9):** `phase0_anchor`,`phase1_parent_register`,`phase2_package`,`phase4_package`,`phase5_package` sha256; `phase1_parent_register`; **outside-scope register** `digest`+`entry_count>0` (`P6-OUTSIDE-SCOPE-REGISTER-*`); not `P6-PREMATURE-PHASE6`. 
7. **Claim:** `witnessed_claimed`; `non_injection_claimed` consistent; `stability_claimed`; no `P6-NON-INJECTION-OVERCLAIMED`. **`termination`:** `ConvergenceClass::FixedPoint`,`iteration_count`,`budget_exhausted`,`termination_recorded`,`P6-TERMINATION-NOT-RECORDED`,`P6-EXHAUSTED-BUDGET-FIXED-POINT-CLAIM`, etc. 
8. **Seal producer:** `cargo run -p phase6-audit --bin phase6-driver -- --observation <ddc-observation.json> --producer-id <independent-pipeline-id> --host-class <H> --independent --signature <second-party-sha256> --output package.json`. **Producer only; no verdict.** 
9. **Judge (separate, not producer):** `cargo run -p phase6-audit --bin phase6-verify -- --package package.json`. Require **no findings**, `kind=witnessed`,`code=4`,`claims.non_injection_established=true`,`stability_established`,`cleanliness_established`, `all five witnessed`, `computed_convergence=fixedpoint`,`package_digest`,`delivery_sentence`. **`apps/phase6-verdict`** Prism kernel re-verification. **`phase6-differential`.** 
10. **Machine-record** (§9) `verdict_kind: Witnessed` (+ `kind:"witnessed"`); `G2_phase6`; **`G2_generation_level_ddc`**; G2 status; preserved `NOT_EVALUATED` (chain still needs G1/G3/G4/G5); inside `PRIME`. 
11. **(PRIME chain G2)** generation-level DDC **Phase 6→Phase 7 bridge** (not only AC6.3); `G2_generation_level_ddc`. `docs/CURRENT-CHAIN…` `scripts/current-chain-freeze.py` (`--g2-record`,`--g2-ddc-record`). 

**Ordering:** `Unreadable`→`Malformed`→`Absent`→`Failed`→`DeclaredNonConvergence`→(`Witnessed`>`Claimed`); **any `P6-*` ⇒ not `Witnessed`.** **Fail-closed.** 

---

## 7. Industry best practices applied (reference list; all wired into steps above)

- **Diverse Double-Compiling (DDC).** Ken **Thompson**, *Reflections on Trusting Trust* (1984); **David A. Wheeler**, *Countering Trusting Trust through Diverse Double-Compiling*. Mitigates compiler-injection (Thompson) residual. Two independent pipelines; compare; not a harness alone; **generation-level**, not verdict-level replay.
- **N-version programming / independent reimplementation / cross-checking.**
- **Reproducible Builds.** reproducible-builds.org; **bit-for-bit**; `SOURCE_DATE_EPOCH`; normalize; deterministic; pinned; strip; `sha256`/BLAKE3 content addressing; `host-normalization witness`; **byte vs semantic vs cone vs behavioral**; host-class-relativity; `PRIME` `reports sha256`, `template.lock`, `lexlean.lock`.
- **Hermetic builds / sandbox / no network.** Bazel/Nix/Guix; pinned toolchains (`rust-toolchain.toml`,`lean-toolchain`,`Cargo.lock`); production locks **R6**; `cargo vendor`.
- **Full-source bootstrap / staged bootstrap / binary transparency.** `stage0`, `live-bootstrap`, `tinycc`, `mrustc`, `gccrs`, `gcc`; rebuild-from-source; binary transparency; **clean-room** `REPRODUCTION.md` + **ADR-0047**; `REPRODUCTION.md`.
- **Verified compilation / small trusted kernel / reduced TCB.** **de Bruijn criterion**; **CompCert**; **CakeML**; **seL4**; **certifying compilers**; **proof-carrying code**; **translation validation**; **verified kernel**; **Lean 4 kernel** (`#print axioms`, no `sorryAx`, no `native_decide`, upstream, `gate-scan`); PRIME **`prime-kernel`**,`kernel`,`prime-cert-checker`,`multiplicity-lexlean`,`apps/phase6-verdict`,`phase6-audit` Kani `proofs.rs`, **ADR-0041/0046**; **honest scope**: Witnessed≠total trust; outside-scope.
- **Formal verification & model checking.** Lean; **Kani** bounded model checking (`HG-03`, `scripts/run-kani-gate.sh`, `proofs.rs`, ADR-TH-0003); `prime-cert-checker`; AC6.*; `apps/phase6-verdict`; `gate-rule-registry.toml`.
- **Differential testing / conformance / fuzzing / mutation / falsifiability.** **ADR-0045**; `phase6-differential`; **differential replay identity `HG-05`** `scripts/run-replay-gate.sh`; **but verdict-level ≠ generation-level**; `wasm-smith`,`AFL++`,`libFuzzer`,`Csmith`; golden vectors; `gate-rule-registry.toml` mutation recipes; rejected witnesses `min_rejected_witnesses_per_control`; `FX-*`,`W-*`; Kani `proofs`; `apps/phase6-verdict`; "check counts only if it could have shown claim wrong"; **`P6-*`**.
- **Fail-closed.** `VerdictKind`; `EvidenceStatus`; `MALFORMED_IDS`/`ABSENT_IDS`; no silent accept; `NOT_EVALUATED`; `NOISE`≠`PASS`; **R4/R5**; `current-chain-freeze`; `G1..G5` ordered.
- **Supply-chain integrity / attestation.** **SLSA Build L3** (hermetic, pinned, non-falsifiable builder; **ADR-0047**); **in-toto**; **Sigstore/Cosign**; **SBOM SPDX 3.0 + CycloneDX**; provenance; content addressing; **append-only transparency**; **Certificate Transparency** pattern; **NIST SSDF**; **S2C2F**; **SOC2/NIST RMF** (ADR-0040); **ADR-0048**; second-party signature sha256; **M-of-N** (G1); producer≠judge; not self-signed; `P6-WITNESS-NO-SECOND-PARTY`,`P6-CLAIMED-EVIDENCE-MISLABELED`; `gate-rule-registry.toml`.
- **Machine-recorded evidence.** canonical JSON; `phase6/package/1`; `evidence/`; `docs/evidence/`; `reports/`; sha256; `package_digest`; `P6-*`; inside `PRIME` (G5).
- **Honest reporting.** `Claimed`≠`Witnessed`; `Absent`≠`Malformed`≠`Failed`; `Unreadable`; `non_injection_established`; `evidence_status`; `claims`; `delivery_sentence`; **residual not hidden**; `NOT_EVALUATED`; **R1/R2/R4**; **no hand-edited PASS**; `NOISE`≠`PASS`.
- **R-REPORTING** (§9). 

---

## 8. Kernel-checked anchor & the "Thompson compiler injection residual, un-kernel-checked" point

The gate notes the Thompson residual is **un-kernel-checked**. Industry responses:
- **DDC (this plan)** reduces it *empirically* (independent pipelines agree; `P6-WITNESS-NO-SECOND-PARTY`, independence evidence, second-party signature). **G2's requirement is exactly this.** 
- **Kernel-checked verification** reduces it *logically* where available: **Lean 4 kernel** + PRIME **`prime-kernel`** + **`prime-cert-checker`** + **no `sorryAx`/`native_decide`** + `#print axioms` + `gate-scan` + **verified `phase6-audit`** (Kani `proofs.rs`) + **`apps/phase6-verdict`** Prism kernel; `template/model` Lean; `multiplicity-lexlean`. 
- **Honest scope:** **DDC ≠ proof of non-injection in all senses; `Witnessed` ≠ total trustworthiness; non-injection ≠ no other assumptions;** `docs/Phase 6…` "even a witnessed fixed point is not a witnessed trust result"; **outside-scope** register retained; **this plan does not claim to make the compiler kernel-checked beyond DDC + existing kernel checks.** It **records** the previously-un-kernel-checked assumption as now *addressed by DDC* for the injection claim (`ThompsonMode::DdcEstablished`, `non_injection_established=true`) **while preserving outside-scope honesty.** (`P6-DDC-RESIDUAL-CONFLATION`.) 

---

## 9. R-REPORTING — wire ALL tests to automated human-readable reporting in CI/CD; docs always current & machine generated

**Requirement (user + ADR-0049 §1).** **Every test/check** (existing `HG-01…HG-09`, `cargo check/clippy`, unit+integration, Kani, Criterion, replay, docs, self-tests, topology, template/fleet, **AND new G2/DDC tests + run evidence**) **connected to automated human-readable reporting integrated into CI/CD**; **machine-readable + human-readable**; **docs always up to date & machine generated**; **fail-closed**; no `TODO` (**R4**); no hand-edited status; `NOISE`≠`PASS`; `NOT_EVALUATED` preserved.

**Concrete wiring in PRIME (extend; don't bypass):**
1. **Single source (R1).** Models (`*.lex.tex`,`model/*.toml`,`prism.toml`) → generated artifacts; `CONFORMANCE.md` **regenerated**; **`docs/generated/*`** machine-generated; docs **not** hand-authored. 
2. **Dual emission.** `run_tests.py` dual **JSON + GFM Markdown** `reports/test_report_*.json`+`test_report_latest.json`, `reports/TEST_REPORT_*.md`+`TEST_REPORT_LATEST.md`, `PRIME_HARNESS_REPORT_LATEST.md`. New G2/DDC `evidence/g2-ddc.json` + `reports/G2_*`. 
3. **CI/CD `prime-harness.yml`.** `check`+`test` first parallel; `kani`,`bench`,`replay`,`docs`; **`pr-report` `needs` all; `always()`.** Each job `evidence/<surface>.json`; `scripts/write-surface-evidence.py`; `if-no-files-found: error`; upload artifacts. **Add `g2-ddc` job** (hermetic two-toolchain; emits `evidence/g2-ddc.json`,`package.json`,`verdict`,`reports`,`docs`,`G2_generation_level_ddc`; `surface-g2-ddc`) **when implemented**; **`pr-report` `needs` includes it**; `surface-*` download. **No `PASS` if not run; `NOISE`.** 
4. **Consolidated human-readable.** `scripts/pr-report.sh` four-section; `run_tests.py --profile report-only`; **`$GITHUB_STEP_SUMMARY`**; **one sticky PR** `scripts/sticky-comment.mjs` (`pull-requests: write`); artifact **`prime-local-reports`**; `reports/`. 
5. **Local parity + pre-commit.** `LOCAL-CI-REPORTING.md`; same gate scripts; **`R8`** pre-commit (`.githooks`,`install-hooks.sh`,`just test-fast`=`run_tests.py --profile fast`) **regenerate & stage `reports/TEST_REPORT_LATEST.md`,`test_report_latest.json`,`PRIME_HARNESS_REPORT_LATEST.md`.** 
6. **Docs always current.** **`docs`/`HG-06`** `scripts/run-docs-gate.sh`→`check-docs.sh`→`check-doc-drift.sh`+`check-doc-samples.py`+`check-doc-links.py`; regenerate `docs/generated/*`; `CONFORMANCE.md`; **fail CI on drift/broken sample/broken link**; `scripts/check_ci_topology.py`. 
7. **G2 machine evidence → reports + docs.** `RegenerationObservation`,`phase6/package/1`,`phase6-verify` `kind`,`P6-*`,`evidence_status`,`claims`,`package_digest`,`DifferenceClass`,`ClassifiedDifference`,`IndependenceEvidence`,`second_party_signature`,`G2_generation_level_ddc`,`verdict_kind: Witnessed`,`delivery_sentence`; `docs/evidence/current-chain/phase-6`,`phase-7`; `evidence/g2-ddc.json`; `apps/phase6-verdict`; `docs/generated`. **Human report generated FROM machine evidence.** 
8. **Pre-commit `R8`.** `HG-01..HG-09`; `python3 run_tests.py --profile fast`; no commit without generated reports staged. 
9. **Honesty.** preserved `NOT_EVALUATED`; `NOISE`≠`PASS`; `Claimed`≠`Witnessed`; no PASS without executed check; `Absent`/`Malformed`/`Failed`; `R5`. 

---

## 10. Work breakdown / phases / sequencing / acceptance

> No `TODO`; **Decision required** items are explicit gates, not deferrals. Nothing marked done; **no `Witnessed` claimed.** Each step's tests obey **R-REPORTING (§9).**

### Phase 0 — Decisions & freeze (before any code)
- **Decision required:** `second_party` (named independent party OR independent in-repo pipeline; what "second-party" means; who signs). 
- **Decision required:** **physical pairing** (Alpha/Beta; §4; verify `command -v`; provision hermetic; **not** assert `clang`/`mrustc`/`gccrs`/Cranelift present). 
- **Decision required:** `scope.second_pipeline` **name**. 
- **Decision required:** **signing** mechanism (`sha256` now; Sigstore/Cosign/in-toto for SLSA-L3; separate keys; `M-of-N` interaction with **G1**, separate). 
- **Decision required:** `host class(es)`; `pin set` (+ `rust-toolchain`,`lean-toolchain`,`template.lock`,`Cargo.lock`); `manifest version`; `fixed-point notion` (byte target; record); `convergence budget` (3); `G5` inside-PRIME evidence layout; `PRIME` commit. 
- **Read-only:** confirm `CURRENT-CHAIN…` G1..G5; `G2`+`G2_generation_level_ddc` currently `unmet`. 
- **Acceptance:** written decisions; no `P6-SCOPE-*`; pinned; hermetic plan; `R-REPORTING` plan. 

### Phase 1 — Build the DDC witness harness (instrument; ADR-0049 §3)
- Complete `crates/phase6-audit/src/ddc.rs` + `scripts/run-ddc-witness.sh` (**scaffolding present**; `g2_status=UNMET`; not wired into `evaluate`; `run-ddc-witness.sh` currently only stages); wire `DdcWitnessEvaluation`→`DdcEstablished`→`phase6-driver`→`phase6-verify`. **Do NOT claim G2 from `emit_phase6_ddc_package` synthetic example / `DDC_TEST_EVALUATION.md` / verdict-level replay.**
- Hermetic; two pipelines; independent provisioning; reproducible; canonical; no network; `SOURCE_DATE_EPOCH`. 
- Generate `RegenerationObservation` A/B; run §3; compare §5; localize; `DdcEstablished`; evidence; statuses; produce `phase6/package/1` via `phase6-driver --independent --signature`; **never judge**; separate `phase6-verify`. 
- **Tests** (`cargo test`, Kani where applicable; **R5**; mutation `gate-rule-registry`): independence required; `P6-DDC-PIPELINE-UNDECLARED`; `P6-DDC-INDEPENDENCE-UNDEVIDENCED`; `P6-DDC-EVIDENCE-DIGEST-INVALID`; `P6-WITNESS-NO-SECOND-PARTY`; `P6-DDC-NOT-WITNESSED`; `P6-CLAIMED-EVIDENCE-MISLABELED`; `P6-DDC-RESIDUAL-CONFLATION`; `P6-RESIDUAL-WITH-DDC-SIGNATURE`; `P6-UNCLASSIFIED-DIFFERENCE`; `P6-CONE-EXPANSION-UNDECLARED`; `P6-BEHAVIORAL-DRIFT`; `P6-LEXLEAN-PATH-INCONSISTENT`; `P6-PMC-PATH-INCONSISTENT`; `P6-OSCILLATION-LABELED-FIXED`; `P6-NONCONVERGENCE-NOT-RECORDED`; **not replay-only**; harness alone ⇒ not `Witnessed`. 
- **Wire R-REPORTING (§9)** for all new tests; add `scripts/run-ddc-witness.sh` to `run_tests.py`; `docs generated`. 
- **Acceptance:** harness verified; **not** `Witnessed` by itself; `NOT_EVALUATED`. 

### Phase 2 — Pipeline A regeneration (V2 bootstrap loop)
- §3 hermetic pinned; converge; AC6.0–6.10; `CrossToolConsistency`; manifest; `RegenerationObservation` A; **not verdict.** 
- **Tests + R-REPORTING.** **Acceptance:** `FixedPoint` within budget; classified; host class; pins; (A alone ⇒ `Claimed`, not `Witnessed`). 

### Phase 3 — Pipeline B independent regeneration (V2 bootstrap loop)
- Independent §4; hermetic; pinned; **not** re-read A as trusted; not re-judge; same source; same defined outputs; `RegenerationObservation` B. 
- **Tests + R-REPORTING.** **Acceptance:** B independently converges; independence evidenced. 

### Phase 4 — Compare A vs B; localize divergences (§5)
- byte/semantic/cone/behavioral; `DifferenceClass`; classified+justified; host-normalization; `CrossToolConsistency`; `P6-*` empty. **Tests + R-REPORTING.** **Acceptance:** agree OR localized; none unclassified; `P6-*` none. 

### Phase 5 — Assemble witnessed package; producer ≠ judge
- `DdcEstablished`; `scope.second_pipeline==pipeline_id`; independence evidence; `second_party_signature`; `independent`; signatures; digests; anchors; outside-scope; `termination`; all 5 `witnessed`. **`phase6-driver --independent --signature`.** `phase6/package/1`. **Tests + R-REPORTING.** 

### Phase 6 — Judge; machine-record `verdict_kind: Witnessed`; G2 evidence
- separate `phase6-verify`; no findings; `kind=witnessed`/`verdict_kind: Witnessed`; code 4; `claims`; `evidence_status`; `package_digest`; `delivery_sentence`; `apps/phase6-verdict`; `phase6-differential`. 
- Record `G2_phase6`; **`G2_generation_level_ddc`** (Phase6→Phase7); inside `PRIME`; content-addressed; `docs/evidence/current-chain/phase-6`,`phase-7`; **R-REPORTING**; preserved `NOT_EVALUATED`. `scripts/current-chain-freeze.py`. **Acceptance = §1 success condition.** 

### Phase 7 — Independent second-party reproduction + chain prerequisites (not G2-closure-blocking for `verdict_kind`, but required for chain `machine_usability`)
- Clean-room re-run; `REPRODUCTION.md`; verify `phase6-verify` reproduces `kind=witnessed` from package alone. **G4** instrument pins verified; **G5** evidence inside `PRIME`. **G1** separate. Then G3/G4/G5 & Phase 7 per `CURRENT-CHAIN…`. **`NOT_EVALUATED` until all.** 

### Phase 8 — Hardening & continuous assurance
- CI `g2-ddc` recurring; Kani; docs-drift; `run_tests.py` full; `HG-01..09`; `R5`; `R8`; regression on pin/toolchain/manifest change (re-test); `phase6-differential` regression; `apps/phase6-verdict`. 

---

## 11. Failure modes & divergence localization (fail-closed; remain `Claimed`/`NOT_EVALUATED`; not `Witnessed`)

- **Not actually two independent toolchains** / shared relevant TCB / self-pipeline / **replay-only (verdict-level)** ⇒ **not G2**. 
- **Outputs disagree** & can't localize/classify ⇒ `Failed`/`DeclaredNonConvergence`; **`P6-UNCLASSIFIED-DIFFERENCE`,`P6-CONE-EXPANSION-UNDECLARED`,`P6-BEHAVIORAL-DRIFT`,`P6-LEXLEAN-PATH-INCONSISTENT`,`P6-PMC-PATH-INCONSISTENT`,`P6-CROSS-TOOL-*`,`P6-FALSE-BYTE-IDENTICAL`,`P6-BYTE-CLAIM-CONTRADICTED`,`P6-NORMALIZATION-WITNESS-MISSING`,`P6-STALE-DIFFERENCE-CLASSIFICATION`.** 
- **Stably dirty** / manifest nonconformance ⇒ `P6-GATE3-*`,`P6-OVER-DECLARED-SECTION4B`,`P6-ACCIDENTAL-SECTION4B`,`P6-CLEANLINESS-CLAIM-CONTRADICTED`. 
- **Cross-tool inconsistency.** 
- **Oscillation/divergence/chaos/non-convergence/budget** ⇒ `DeclaredNonConvergence`,`P6-OSCILLATION-LABELED-FIXED`,`P6-NONCONVERGENCE-NOT-RECORDED`,`P6-BUDGET-EXCEEDED`,`P6-NONCONVERGENCE-WITHOUT-BUDGET`,`P6-BUDGET-EXHAUSTED-WITHOUT-TERMINATION`,`P6-EXHAUSTED-BUDGET-FIXED-POINT-CLAIM`,`P6-TERMINATION-NOT-RECORDED`,`P6-NO-FIXED-POINT-SUPPORTED`. 
- **Host-local** / undeclared host / pin mismatch / pin-not-SHA ⇒ `P6-*`,`P6-SCOPE-HOST-*`,`P6-EVIDENCE-HOST-MISMATCH`,`P6-PIN-*`,`P6-SCOPE-*`. 
- **Thompson hidden** / residual missing / overclaim / residual-conflation / signature-missing ⇒ `P6-THOMPSON-ABSENT`,`P6-RESIDUAL-NOT-DECLARED`,`P6-NON-INJECTION-OVERCLAIMED`,`P6-DDC-RESIDUAL-CONFLATION`,`P6-RESIDUAL-WITH-DDC-SIGNATURE`,`P6-DDC-PENDING...`,`P6-WITNESS-NO-SECOND-PARTY`. 
- **Evidence not witnessed / unsigned / not independent / mislabeled / absent / digest mismatch** ⇒ `P6-DDC-NOT-WITNESSED`,`P6-WITNESS-NO-SECOND-PARTY`,`P6-WITNESSED-EVIDENCE-NOT-INDEPENDENT`,`P6-CLAIMED-EVIDENCE-MISLABELED`,`P6-EVIDENCE-ITEM-ABSENT`,`P6-EVIDENCE-DIGEST-MISMATCH`,`P6-MALFORMED-*`,`P6-PARENT-ANCHOR-INVALID`,`P6-OUTSIDE-SCOPE-REGISTER-*`,`P6-WITNESSED-CLAIM-UNSUPPORTED`,`Malformed`,`Absent`. 
- **DDC pipeline undeclared / independence unevidenced.** 
- **Premature Phase 6** ⇒ `P6-PREMATURE-PHASE6`. 
- **Unreadable** ⇒ `Unreadable`. **Malformed body** ⇒ `Malformed`. 
- **Missing generation-level DDC** ⇒ `G2_generation_level_ddc` unmet. 
- **Missing G1** ⇒ chain `NOT_EVALUATED`. **`NOISE`≠`PASS`.** **No `PASS` where check didn't run.** 
- **R-REPORTING violated** (test not wired; docs drift; hand-edited; generated doc stale; `PASS` unbacked) ⇒ **fail-closed; `docs`/`HG-06`; `R4`.** 
- **Rollback:** remain `Claimed` + declared residual (or `NOT_EVALUATED`); `R5` register; don't proceed Phase 7; `current-chain-freeze` not run; preserved `NOT_EVALUATED`. 

---

## 12. Evidence & machine recording (inside PRIME; content-addressed; R-REPORTING)

- `docs/evidence/current-chain/phase-6/` & `phase-7/`; new `docs/evidence/current-chain/phase-6/ddc/` (**or** `evidence/g2-ddc/`); `evidence/g2-ddc.json`. 
- Pipeline A/B `RegenerationObservation`; combined; `phase6/package/1` package; `phase6-verify` verdict JSON `kind=witnessed`; `apps/phase6-verdict` output; `P6-*`; `evidence_status`; `claims`; `package_digest`; `delivery_sentence`. 
- `independence_evidence[]` sha256; `second_party_signature`; `provenance`; pin set; host class(es); manifest; convergence; difference classifications; `G2_generation_level_ddc`; `G2_phase6`. 
- CI artifacts `surface-*`,`prime-local-reports`,`reports/`,`evidence/`,`$GITHUB_STEP_SUMMARY`,sticky,`docs/generated`. 
- Preserved `NOT_EVALUATED`. No secrets. **R5/R6.** 

---

## 13. Security & supply chain (industry; SLSA/in-toto/Sigstore; least privilege)

Hermetic; no network; pinned; production locks **R6**; `cargo vendor`; separate sandboxes; **separate keys**; `SOURCE_DATE_EPOCH`; reproducible; **clean-room**; **SLSA-L3**; **in-toto**; **Sigstore/Cosign**; **SBOM**; provenance; **append-only transparency**; **second-party signature sha256**; **M-of-N (G1)**; **producer≠judge**; **not self-signed**; **no `P6-CLAIMED-EVIDENCE-MISLABELED`/`P6-WITNESS-NO-SECOND-PARTY`**; **no secret leakage**; `phase6-driver` only produces; `phase6-verify` only judges; `G5` inside-PRIME; `G4` verified instrument; **`apps/phase6-verdict`**; `prime-kernel`; `prime-cert-checker`. **R-REPORTING evidence is not secret-bearing.** 

---

## 14. Verification & harness integration (`run_tests.py`, `prime-harness.yml`, `HG`, docs)

- `cargo test -p phase6-audit -p phase7-federation`; `cargo check --workspace --all-targets`; `cargo clippy -D warnings …`; `scripts/run-kani-gate.sh`; `scripts/run-replay-gate.sh`; `scripts/run-docs-gate.sh`. 
- `python3 run_tests.py --profile full|ci|fast|report-only`. 
- `python3 run_tests.py --profile fast` pre-commit. 
- **`scripts/run-ddc-witness.sh`** + `crates/phase6-audit/src/ddc.rs` (**scaffolding present; complete + real run; `g2_status=UNMET`**); `phase6-driver`/`phase6-verify`; `apps/phase6-verdict`; `crates/phase6-audit/examples/emit_phase6_ddc_package.rs` (synthetic example; NOT G2); `apps/phase-mirror`.
- `scripts/pr-report.sh`; `write-surface-evidence.py`; `generate-*`; `sticky-comment.mjs`; `check_ci_topology.py`; `current-chain-freeze.py`. 
- `HG-01..HG-09`. **R-REPORTING §9.** 

---

## 15. Acceptance checklist (G2; machine-checkable; nothing pre-checked)

**G2 success (§1):**
- [ ] Mechanism: `ddc.rs` + `run-ddc-witness.sh`. 
- [ ] **Two independent toolchains** named; **documented independence evidence** sha256; `scope.second_pipeline==thompson.pipeline_id`; not self; **not replay-only**; not shared relevant TCB; **named second party**. 
- [ ] **Both actually executed on V2 bootstrap loop** independently (§3), hermetic pinned, `FixedPoint`, budget, host class, pins, manifest, AC6.*. 
- [ ] **Compared; agree OR divergences localized**; `DifferenceClass`; no unclassified; `CrossToolConsistency`; `P6-*` empty; host-norm witness. 
- [ ] `ThompsonMode::DdcEstablished`; residual removed; `non_injection_established=true`. 
- [ ] `thompson.status=Witnessed`+`independent`+`provenance.signature`+`second_party_signature` sha256. 
- [ ] **All five `EvidenceStatus::Witnessed`**; digests; anchors; outside-scope; `termination`. 
- [ ] `phase6-driver --independent --signature`; `phase6/package/1`; `phase6-verify` **`kind=witnessed`/`verdict_kind: Witnessed`,code 4**,no findings,`claims`,`evidence_status`,`package_digest`,`delivery_sentence`; `apps/phase6-verdict`; producer≠judge; not self-signed. 
- [ ] **Machine-recorded** inside `PRIME`; content-addressed; reproducible; `G2_phase6`; **`G2_generation_level_ddc`**; **Phase 6→Phase 7 bridge**; **`verdict_kind: Witnessed`.** 
- [ ] **R-REPORTING (§9)**; dual JSON+MD; `evidence/*`; `pr-report`; `$GITHUB_STEP_SUMMARY`; sticky; `reports/`; `NOT_EVALUATED`; `NOISE`≠`PASS`; docs machine-generated; docs-drift green; `HG-01..09`. 
- [ ] **`NOT_EVALUATED`** chain until **G1+G2+G3+G4+G5**; **G1 separate**; **no claim total trustworthiness**. 
- [ ] **G2 was `UNMET` until this run; still not claimed by this document.** 

---

## 16. Decision points (explicit; not `TODO`; not deferrals of *this* requirement)

1. Named **independent second party** / independent pipeline + **second-party signing**. 
2. **Physical pairing** (§4; **not** assert `clang`/`mrustc`/`gccrs`/Cranelift installed; provision hermetic B or in-repo independent pipeline; verify). 
3. `scope.second_pipeline` **name**. 
4. **Signing** (`sha256` → Sigstore/Cosign/in-toto SLSA-L3; key separation; `M-of-N` with G1). 
5. `host class(es)`, `pin set`, `manifest version`, `fixed-point notion`, `convergence budget`, `G5` layout. 
6. **PRIME commit & clean tree.** 
7. Whether to **additionally** strengthen the **un-kernel-checked** Thompson assumption with verified-compilation (§8) **beyond** required DDC (record; don't overclaim). 

## 17. Non-goals / honest limits
Not G1/G3/G4/G5; not chain crossing; not `machine_usability`; not total trustworthiness; not removing outside-scope; not claiming `clang`/`mrustc`/`gccrs`/Cranelift installed; not claiming a run occurred; not hand-editing generated docs; not verdict-level-only DDC; not `PASS` where not run. `NOT_EVALUATED`. **G2 `UNMET` until §15 + machine-recorded `verdict_kind: Witnessed`.**

## Related
ADR-0050; ADR-0049; ADR-0047; ADR-0048; ADR-0045; ADR-0046; ADR-0041; ADR-0040; `docs/Phase 6 Fixed Point Convergence.md`; `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`; `docs/harness/LOCAL-CI-REPORTING.md`; `docs/harness/CURRENT-CHAIN-TOOLING.md`; `crates/phase6-audit/**`; `apps/phase6-verdict/**`; `run_tests.py`; `.github/workflows/prime-harness.yml`; `scripts/**`; `gate-rule-registry.toml`; `docs/evidence/current-chain/**`; `docs/generated/**`; `REPRODUCTION.md`; AGENTS R1–R8; `CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS`.
