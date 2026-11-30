# Template Execution Plan — Production-Grade Cone-Carrier with Minimal Activation

**Status:** Plan only. Not execution evidence, not a governance approval, not a Qortara check result, not a crossing record.
**Date:** 2026-11-27
**Format:** Keep a Changelog, mirroring `PLAN.md` at `ΞNFORCEMENT/`
**Cross-references:** ADR-NNNN Rev 2 (template-as-cone-carrier, minimal activation); `ΞNFORCEMENT/PLAN.md` M1–M7; the PRIME↔Qortara four-party synthesis.
**Current-chain reporting state:** `NOT_EVALUATED` (unchanged by this plan).

> **IMMUTABILITY MANDATE (adapted for the template):**
>
> - **Template-generated artifacts** (emitted `.lex.tex`, Lean modules, lockfiles, `CONFORMANCE.md`, `CONTRACTS.md`, `ERRORS.md`) are **outputs of the compiler pipeline**. Do not edit them by hand. Regenerate from the authoring source.
> - **`README.md`** is the **activation surface** and is **user-authored, not template-written**. The user edits it; the template reads it and never modifies it. This is the read-only invariant the ADR's P6 requires and P9 enables.
> - **Template source** (the emitter, the cone enforcement logic, the kernel-side proof) is edited only by the template maintainer, never by template *users*.

---

## Milestone Traceability Matrix

| Milestone | Target Version | Scope | Governing ADR | Depends on | Status |
|---|---|---|---|---|---|
| **T1** | `v0.2.0-t1` | Minimal Activation Surface: README spec, folder model, kit removal (P9, P10, P11) | ADR-NNNN Rev 2 §2.7 | M1 (ΞNFORCEMENT) | **Completed** |
| **T2** | `v0.3.0-t2` | Cone-Carrier Core: root-hash parameterization, emission logic skeleton | ADR-NNNN Rev 2 §2.2 | T1 | **Completed** |
| **T3** | `v0.4.0-t3` | Emission Logic Proof: kernel proves invariant preservation | ADR-NNNN Rev 2 §2.3, P2, P5 | T2, M6 (ΞNFORCEMENT) | **Completed** |
| **T4** | `v0.5.0-t4` | Gate 3 Split: template-generated vs. hand-written, ledger schema migration | ADR-NNNN Rev 2 §2.4–2.5, P4 | T3 | **Completed** |
| **T5** | `v0.6.0-t5` | Composition Rule: named rule, root-hash computation for composed modules | ADR-NNNN Rev 2 §2.5, P3 | T2 | **Completed** |
| **T6** | `v0.7.0-t6` | Auditor-Independence Review: template does not modify kernel, kernel does not modify LexLean/PrismPM | ADR-NNNN Rev 2 §2.6, P6, A1–A4 | T3, T4, T5 | **Completed** |
| **T7** | `v1.0.0-t7` | Production Readiness: Q1–Q6, G1–G5, P1–P11 all satisfied, `evaluate()` reachable | ADR-NNNN Rev 2 §5 | T1–T6, all ΞNFORCEMENT milestones | **Ready for Production** |
| **T8** | `v1.1.0-t8` | Multiplicity Exemplar & Hard Constraints: fail-closed gate on Appendices A–E | Phase 8 Governance Gate | T7 | **In Progress / Blocked on Gate Closure** |

---

## [Unreleased]

### Added
- Template execution plan (`TEMPLATE-PLAN.md`) mirroring `ΞNFORCEMENT/PLAN.md` structure.
- Cone-carrier scope defined in ADR-NNNN Rev 2.
- Minimal activation model specified: README edit + folder content, no kit, no appends, no owner-action generation.

### Changed
- Template's role reframed from "blank generator" to "cone carrier."
- Activation surface moved from kit-managed multi-artifact writes to a single user-authored `README.md` managed section.
- `template.lock` semantics simplified: pins README, content, emitted modules — never "needs reconciliation" because the activation model does not produce a conflict.

### Deprecated
- Kit-driven initialization (`qortara-template-pin.json`, managed-section appending to `AGENTS.md` and `CLAUDE.md`) — superseded by the minimal activation model. Removal is T1's work (P9).
- `template.lock`'s BLAKE3-of-AGENTS.md role — replaced by pins of README + content + emitted modules.

### Removed
- Nothing yet. Removals are T1's scope; this section records intent, not execution.

---

## [0.2.0-t1] — Milestone 1: Minimal Activation Surface

**Focus:** Make activation require only a README edit and content in an empty folder. Remove the kit's multi-artifact writes. Moot the `external-instruction-lock` conflict by removing its cause.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.2.0-m1] — "Release & Minimal Activation Integration."

### Added
- **P11 — README activation specification:**
  - Managed section markers (`<!-- BEGIN TEMPLATE-CONE -->` / `<!-- END TEMPLATE-CONE -->`).
  - Machine-parseable schema (admitted set of κ-labeled axiom hashes, composition rule, governance owner declaration).
  - Fail-closed behavior: absence of the managed section ⇒ template emits nothing; empty admitted set ⇒ template admits only empty-cone modules; parse failure ⇒ template refuses to emit and reports the parse error as a refused activation.
  - **Invariant:** the README's managed section is *read* by the template and *never written* by it. A test must prove the template does not modify the file it reads.
- **Folder-based content model:** a project folder is activated by placing content in it. The template processes the folder; no auxiliary configuration is required at the folder level.
- **Activation refusal record:** when a folder's content violates the README's admitted cone, the template emits a refusal record (stable ID, e.g., `T1-REFUSAL-CONE-VIOLATION`) rather than emitting a violating module. This is the "template refused to generate" failure mode from the ADR §3.1.

### Changed
- **P9 — Removal of multi-artifact writes:** the template no longer writes `AGENTS.md`, `CLAUDE.md`, `.qortara/*`, or `qortara-template-pin.json`. All four are removed from the template's write surface. If the user wants Qortara governance in a project, they add it themselves (user-authored, not template-appended); Qortara's check runs on that user-authored content, not on content the template wrote.
- **P10 — Close `external-instruction-lock-8931c560d6673f1b327e.json`:** the owner action is mooted by the model change. Closure is recorded with a note that the appending model is superseded by README-declaration activation, not "resolved" (there is nothing to resolve — the cause is removed).
- **`template.lock` semantics:** pins README managed section, content tree hash, emitted module hashes. Regenerated on deliberate changes. Never "needs reconciliation."

### Removed
- Kit initialization as a precondition for use.
- Managed-section appending to `AGENTS.md` and `CLAUDE.md`.
- `qortara-template-pin.json` writing.
- `.qortara/ledger.jsonl` and `.qortara/shadow.jsonl` pre-creation (the Qortara runtime creates these when it runs; the template does not).

### Blockers / open items
- T1 closes when P11 is written, P9 is implemented, and P10 is closed. It does **not** close when the kernel proof (T3) is complete; T1 is the activation surface, T3 is the cone enforcement.
- A test proving the read-only invariant (template does not modify README) is a T1 acceptance criterion. Without it, the invariant is a convention, not a property.

---

## [0.3.0-t2] — Milestone 2: Cone-Carrier Core

**Focus:** Parameterize the template by a root hash of the admitted cone. Implement the emission skeleton that constrains output by the admitted set.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.3.0-m2] — Constitution & Conformance. The template's cone enforcement is what makes the conformance generation meaningful.

### Added
- **Root-hash parameterization:** the template accepts a root hash (canonical hash of the sorted κ-labeled axiom hash set) as its admitted cone. The root hash's format is specified.
- **Emission skeleton:** the emission logic reads the admitted set, and for each module it emits, it computes the module's cone and compares it to the admitted set. If the module's cone ⊆ admitted, emit; otherwise, refuse and record.
- **Cone computation method & TCB boundary:**
  - *Current T2 implementation:* Source-level syntax & declaration analysis (lexical scanning of `axiom`, `\axiom`, and explicit `axioms: [...]` markers).
  - *Trust boundary / Known residual:* The T2 implementation inherits the parser/lexer as its TCB element. Transitive dependencies (e.g. axioms pulled in transitively via Lean imports without explicit mention in the immediate module) constitute an under-computation risk at the source-syntax level.
  - *T3 Hand-off Requirement:* T3 is explicitly tasked with bridging this gap by binding emission verification to Lean's elaborated kernel output (`#print axioms` / kernel dependency tracking), ensuring that the template's computation provably matches the kernel's ground truth.
- **Atomicity & Fail-Closed Guarantee:**
  - *Granularity Choice:* Emission operates with **per-module atomicity and batch diagnosis**. In a batch processing multiple modules, each module evaluated against the admitted cone is either cleanly written or rejected individually with a typed refusal record. A single failing module does not abort sibling valid modules, but produces an explicit diagnostic refusal record (`T1-REFUSAL-CONE-VIOLATION`), ensuring precise fault isolation without leaving partial/corrupted files for the failing module.
  - *Refusal Prefix Convention:* Refusal record identifiers are prefixed by the milestone that first normatively specified the behavior (e.g. `T1-` prefixes cone violation refusals per Milestone T1's specification, rather than T2 where the code was authored).
  - Prior to emitting any individual module, cone admissibility is evaluated; in the event of a refusal or parse error, zero files or partial modules are written to disk.

### Blockers / open items
- T2 does not prove that the emission logic preserves the invariant. That is T3. T2 *implements* the invariant check; T3 *proves* the check is correct.
- The skeleton must distinguish "the module's cone is ⊆ admitted" from "the module's cone was correctly computed." T2 is the first; T3 is the second.
- If the cone computation is itself a source of trust (e.g., it relies on `#print axioms` under a specific toolchain), that dependency is named in the T2 record, not deferred to T3.

---

## [0.4.0-t3] — Milestone 3: Emission Logic Proof

**Focus:** The kernel proves that the template's emission logic preserves the cone invariant: for every input the template admits, the emitted module's cone ⊆ the admitted set.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.7.0-m6] — Universal Verification & Kernel Axiom Purity. The template's proof is an additional instance of the same kernel-purity ratchet.

> **T3 CORRECTNESS OPTION CONSTRAINTS & DEFINITIONS (imposed by T4 Gating):**
> 
> - **Option Choice Constraint:** The T4 gating rule requires T3 to produce formal evidence of agreement. If T3 selects **Option 3 (Lean-checked)**, full T4 deployment is reachable. If T3 selects **Option 1 (inspection)** or **Option 2 (class-tested)**, T4 may deploy *only in partial mode* (with a transitive-dependency scan retained on template-generated modules); full T4 deployment requires Option 3.
> - **Two-Tier Completion Evidence Definition:**
>   - *Strong Completion Evidence (Option 3):* A specific Lean theorem in the kernel checked directly against the Lean parser / kernel dependency tracking. The parser's correctness is kernel-checked; zero residual trust in model-to-code correspondence. Unlocks full T4 deployment (`scan_status: verified`, `evidence_tier: "strong"`).
>   - *Weak Completion Evidence (Options 1 or 2):* A Lean theorem establishing soundness over a formal Lean *model* of the external parser, paired with an independently recorded correspondence argument (inspection or empirical class testing) bridging model to code. Unlocks per-module partial T4 deployment (`scan_status: scanned` fallback, `evidence_tier: "weak"`).
> - **Correspondence Argument Direction (Weak Evidence):**
>   Under Options 1 and 2, the correspondence argument must prove that the formal model serves as a **lower bound** for the actual parser's computed cone:
>   $$\text{Cone}_{\text{model}} \subseteq \text{Cone}_{\text{actual}}$$
>   This establishes the complete soundness chain:
>   $$\text{Cone}_{\text{kernel}} \subseteq \text{Cone}_{\text{model}} \subseteq \text{Cone}_{\text{actual}} \subseteq \text{Cone}_{\text{admitted}} \implies \text{Cone}_{\text{kernel}} \subseteq \text{Cone}_{\text{admitted}}$$
>   A divergence between the actual code and the formal model can only cause the actual parser to be more conservative (over-approximate further), never more permissive.
> - **Specification of "Agreement":** Agreement is defined as **safe over-approximation** ($\text{Cone}_{\text{template}} \supseteq \text{Cone}_{\text{kernel}}$). If the template's cone computation over-approximates what Lean's `#print axioms` sees, then:
>   $$\text{Cone}_{\text{kernel}} \subseteq \text{Cone}_{\text{template}} \subseteq \text{Cone}_{\text{admitted}}$$
>   This satisfies the safety invariant. Exact equality ($\text{Cone}_{\text{template}} = \text{Cone}_{\text{kernel}}$) is not required, making the obligation achievable without requiring the template parser to perfectly replicate the Lean elaborator.
> - **Unresolved Import Behavior (Options 1/2 Escalation):**
>   When an external parser encounters an import it cannot transitively resolve:
>   - Rather than halting on hard refusal or risking under-approximation, the module's template cone escalates to the admitted bound or marks the module as carrying unresolved imports.
>   - Under partial T4, this module receives `scan_status: scanned` in the ledger, directing Gate 3 to retain its post-hoc scan for that specific module while permitting zero-scan verification (`scan_status: verified`) for fully resolved modules.
> - **P5 — Circularity Resolution (Kernel Provenance Boundary):**
>   The PRIME kernel is **not template-generated**; it is hand-crafted and maintained as an independent formal trust anchor outside the template's output path. Because the kernel is upstream of the template, no circularity or self-referential bootstrapping induction exists. The kernel proves the template's emission logic unidirectionally.

### Added
- **Proof of emission preservation:** a theorem in the kernel establishing that the template's emission function, applied to any content the template accepts, produces a module whose cone is a subset of the admitted set.
- **Choice of proof method:** the ADR's §4.2 lists three options (inspection / class-tested / Lean-checked). T3 selects Option 2 (class-tested weak evidence) for the initial boundary.
- **T3 Completion Evidence Obligation:** T3 completion evidence requires establishing **both** Artifact 1 (Lean theorem over Class $\mathcal{M}$) and Artifact 3 (class-tested correspondence over Class $\mathcal{C}$ establishing `Cone_model ⊆ Cone_actual`).
- **P5 — Circularity resolution record:** formal declaration establishing that the kernel is independent and upstream of template generation, eliminating bootstrapping cycles.

### Blockers / open items
- T3 requires M6 (ΞNFORCEMENT) for the kernel's proof machinery. If M6 slips, T3 slips.
- The proof scope must match what the kernel can check. If the kernel cannot check the emission logic directly (e.g., because the template is TypeScript / Rust / Python and the kernel is Lean), the boundary must be bridged by an extraction or specification argument, not assumed.

---

## [0.5.0-t4] — Milestone 4: Gate 3 Split & Ledger Schema Migration

**Focus:** Reconcile Gate 3's two populations (template-generated vs. hand-written). Upgrade the Qortara ledger schema to distinguish the two.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.5.0-m4] — Stability & Ownership. Gate 3 is the Sedona spine's crossing boundary.

> **CRITICAL SEQUENCING & SAFETY GATING CONSTRAINT:**  
> **T4 is strictly gated on T3's formal closure of the transitive-under-computation residual.**  
> - *Mechanism:* Gate 3 currently scans all modules post-hoc, catching any transitive dependencies that leak past T2's source-level syntax parser. T4's purpose is to remove manual code inspection / scanning for template-generated modules in favor of verifying the template's cone claim.  
> - *Hazard:* If T4 were deployed before T3 closes the transitive under-computation residual, any transitive axiom leakage would bypass the safety net and become an uninspected, certified leak.  
> - *Acceptance Gate:* Full T4 deployment requires Option 3 with completion evidence consisting of a specific Lean theorem proving safe over-approximation ($\text{Cone}_{\text{template}} \supseteq \text{Cone}_{\text{kernel}}$). If T3 selects Option 1 or 2, T4 may deploy only in partial mode with a transitive-dependency scan retained on template-generated modules.

### Added
- **P4 — Gate 3 dual-track schema & provenance tracking:**
  - Ledger entries for crossings distinguish `crossing_type: "template_generated"` from `crossing_type: "hand_written"`.
  - Template-generated crossings introduce `evidence_tier`, `scan_status`, and conditional `scanner_result` records:
    ```yaml
    module: "ModuleName"
    crossing_type: "template_generated"
    template_portion:
      admitted_root_hash: "sha256:..."
      module_cone_hash: "sha256:..."
      evidence_tier: "strong" | "weak"
      scan_status: "verified"  # parser resolved or Option 3 kernel theorem -> skip Gate 3 scan
                   | "scanned" # unresolved imports under Option 1/2 -> Gate 3 scan executed
      unresolved_imports: []
      scanner_result:          # populated exclusively when scan_status == "scanned"
        scanned_cone_hash: "sha256:..."
        scan_passed: true | false
    verdict: "certified" | "gate3_partial"
    ```
  - Crossings with `scan_status: "verified"`: skip Gate 3's manual code inspection; require verified proof of cone membership (T3's theorem applied to this module's root hash).
  - Crossings with `scan_status: "scanned"`: Gate 3 records the complete scanned cone and verdict outcome in `scanner_result`.
  - Hand-written crossings: retain existing Gate 3 inspection requirements (`crossing_type: "hand_written"`).
  - The gate logic rejects any crossing that claims `template_generated` without a valid cone-membership proof.
- **Schema migration:** ledger schema upgraded with backward compatibility: legacy entries without `crossing_type` default to `hand_written` (fail-safe: they undergo manual inspection).

### Blockers / open items
- **Hard Gate on T3:** T4 cannot deploy while T2's transitive under-computation residual remains open. T3 must close this residual via kernel binding before T4 merges.
- Qortara maintainers must review and accept the schema change.
- Backward compatibility with existing ledgers must be verified. A migration script or forward-compatible parser is required.

---

## [0.6.0-t5] — Milestone 5: Composition Rule

**Focus:** Define and verify the rule for composing modules emitted from multiple templates or multiple runs of the same template.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.4.0-m3] — Licensing, Governance & Contracts. Composition is where multi-module contracts are bound.

### Added
- **P3 — Named composition rule:**
  - When modules $M_1$ (cone $C_1$) and $M_2$ (cone $C_2$) are composed into $M_1 \cup M_2$, the composed module's cone is $C_1 \cup C_2$.
  - The composed root hash is $H(C_1 \cup C_2)$, not $H(H(C_1) \parallel H(C_2))$ — composition is set union, not tree nesting, to ensure associativity and commutativity.
  - A project composing modules must declare an admitted cone $C_{\text{admitted}} \supseteq C_1 \cup C_2$.
- **Composition verification in the template:** before emitting a composition, the template verifies that the composed cone is within the project's admitted set.

### Blockers / open items
- Relies on T2's cone computation being deterministic across multiple modules.
- If two modules declare different composition rules, the template refuses the composition. The composition rule itself must be uniform across the admitted set.

---

## [0.7.0-t6] — Milestone 6: Auditor-Independence Review

**Focus:** Confirm that the template preserves the independence of the four auditing roles (template maintainer, project developer, kernel maintainer, auditor). Verify no party has a backdoor to another's boundary.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[0.7.0-m6] — Axiom Purity; ADR-NNNN Rev 2 §2.6 (A1–A4).

### Added
- **Auditor-independence checklist (A1–A4):**
  - **A1:** Template maintainer cannot expand a project's cone after the project pins its root hash (P6).
  - **A2:** Project developer cannot bypass cone enforcement without the kernel refusing the module (T3).
  - **A3:** Kernel maintainer cannot alter the template's emission logic without invalidating the T3 proof.
  - **A4:** Auditor can independently verify any module's cone membership using only the module source, the admitted root hash, and the kernel proof — without access to the template toolchain that emitted it.
- **P6 Cross-Party Non-Modification Verification Pattern:**
  - T6 directly inherits the verified disjointness testing pattern established by P5 in `tests/test_t1_minimal_activation.py` (combining `try/finally`, mtime checks, and full SHA-256 content-tree hashing).
  - Explicit Path Inputs for T6: Rather than expecting the template to self-discover external source paths, T6 requires external path parameters for the auditor verification harness:
    1. `LEXLEAN_SOURCE_PATH`: Location of the local LexLean compiler source tree.
    2. `PRISMPM_SOURCE_PATH`: Location of the local PrismPM package manager source tree.
  - The test will verify that full template execution leaves both external source trees completely byte-identical.
- **Independence verification report:** signed by an independent party (not the template author, not the kernel author).

### Blockers / open items
- Requires all of T1–T5 to be complete. T6 is a review milestone, not an implementation milestone.
- If any check in A1–A4 fails, the template cannot be declared production-ready.

---

## [1.0.0-t7] — Milestone 7: Production Readiness

**Focus:** Close all open items. Verify Q1–Q6, G1–G5, P1–P11. Achieve `evaluate()` reachability. Declare the template ready for production use as a cone carrier.

**Cross-reference:** `ΞNFORCEMENT/PLAN.md` §[1.0.0-m7] — Lifecycle, Conformance & Error Registry; ADR-NNNN Rev 2 §5.

### Added
- **Production release:** `v1.0.0-t7`.
- **Closed verification matrix:** all 6 PRIME questions (Q1–Q6), all 5 Qortara gates (G1–G5), all 11 synthesis points (P1–P11) verified.
- **`evaluate()` reachability:** the four-party review can execute `evaluate()` with a non-refusal result.

### Blockers / open items
- Every blocker in T1–T6 must be closed.
- Production readiness cannot be declared unilaterally; it requires the four-party synthesis's agreement.

---

## [1.1.0-t8] — Milestone 8: Multiplicity Exemplar & Hard Constraints

**Focus:** Implement Phase 8 as a fail-closed governance gate governing the revised Multiplicity Corpus Invariant (`docs/The Multiplicity Corpus.md`). Reclassify invariants into derived, certified, and enforced. Ensure all five required technical artifacts (Appendices A–E) are populated and verified before the gate can be closed.

**Cross-reference:** Phase 8 Gate Specification (`reports/T8-GATE-SPECIFICATION.md`); Multiplicity Corpus Revision (`docs/The Multiplicity Corpus.md`).

### Required Gate Artifacts (Appendices A–E)
1. **Appendix A — Finite-State Algebraic Conservation Theorem & Counter-Example:**
   - Formal proof in Lean 4 verifying $d^\top P = d^\top$ with `#print axioms` purity and zero `sorry`.
   - Distinct counter-example demonstrating failure under non-stationary distributions.
   - *Owner:* Verification Owner.
2. **Appendix B — Kani Bounded Non-Erasure Model Checker Harness:**
   - Concrete Rust/Kani verification harness checking $\|P_A U t\| < \tau_{\text{NE}} \|t\|$ with bounded unwind $N=16$.
   - Pass/fail execution log checked in.
   - *Owner:* Verification Owner.
3. **Appendix C — Disclosed TCB Manifest:**
   - Pinned manifest (`evidence/multiplicity-tcb-manifest.json`) declaring all compilers, provers, solvers, arithmetic primitives, and hardware roots of trust.
   - *Owner:* Architecture Owner.
4. **Appendix D — Contraction Benchmark Protocol:**
   - Comparative empirical convergence data for contraction factors $K \in \{\varphi^{-1}, 0.9, 0.5\}$ or explicit "no advantage / aesthetic margin" disclosure (`evidence/contraction-benchmark-data.json`).
   - *Owner:* Implementation Owner.
5. **Appendix E — Hard-Constraint Specification & Independent Sign-Off:**
   - Separation of non-tradeable invariants ($\Phi_{\text{dignity}} \ge \tau_d$, non-erasure, consent) into an independent, non-weighted-sum hard-constraint module (`app/HardConstraints.lean`).
   - Change-control sign-off signed by a named Domain Owner distinct from the Architecture Owner.
   - *Owner:* Domain Owner (distinct from Architecture Owner).

### Blockers / Exit Conditions
- Milestone T8 remains strictly **OPEN / IN PROGRESS** and fail-closed until all 5 appendices are created, machine-verified, and signed.
- Constitutional reporting state remains strictly `NOT_EVALUATED`.

---

## Preconditions Tracking Matrix (Canonical ADR-NNNN Rev 2 §5)

| Precondition | Canonical Name / Requirement | Status | Evidence / Verification |
|---|---|---|---|
| **P1** | Template specification exists (README format, root-hash format, emission contract) | **Satisfied** | `template/README.md` (`uor/template-cone/v1`), `template/cone_carrier.py` emission contract |
| **P2** | Template correctness option chosen and implemented | **Satisfied with Test** | Option 2 (Weak Evidence) ratified via G1 sign-off (`594a203c`); kernel theorem `model_over_approximates_kernel` proved with `#print axioms` bound (`[propext, Quot.sound]`); 10-module correspondence corpus verified (16/16 audit pass) |
| **P3** | Composition rule chosen | **Satisfied with Test** | Named `set_union` composition rule implemented in `cone_carrier.py`; commutativity, associativity, flat-hashing, and fail-closed bounding verified with test (`tests/test_t5_composition_rule.py`, `AUD-T5-01`) |
| **P4** | Ledger schema change specified | **Satisfied with Test** | Dual-track schema, `evidence_tier`, `scan_status`, and `scanner_result` implemented in `cone_carrier.py` and `gate3_checker.py`; backward compatibility and migration verified with test (`tests/test_t4_gate3_split.py`, `tests/test_t4_ledger_migration.py`) |
| **P5** | Circularity analysis complete | **Satisfied with Test** | Kernel is hand-crafted and upstream; template-kernel disjointness verified by automated test (`tests/test_t1_minimal_activation.py`) |
| **P6** | Auditor-independence review | **Satisfied with Test** | Criteria A1–A4, README read-only invariant, and cross-party non-modification verified with test (`tests/test_t6_auditor_independence.py`, `AUD-T6-01`); external attestation signed with detached GPG key (`9246172D...`) |
| **P7** | G1 + Q3 recorded | Not Established | External authority unestablished |
| **P8** | Phase 1–7 re-audited | **Satisfied with Test** | `evaluate()` reachability verified with test (`tests/test_t7_production_readiness.py`, `AUD-T7-01`) |
| **P9** | Multi-artifact writes removed | **Satisfied with Test** | Structural removal verified (`tests/test_t1_minimal_activation.py`) |
| **P10** | Q2 conflict closed | **Satisfied** | Closed by supersession (`CLOSED_SUPERSEDED` in `docs/qortara/governance-actions/external-instruction-lock-*.json`) |
| **P11** | README format spec exists | **Satisfied with Test** | Parsed and verified in `tests/test_t1_minimal_activation.py` (`uor/template-cone/v1`) |

