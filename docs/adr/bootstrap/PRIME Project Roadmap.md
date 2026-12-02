# PRIME Project Roadmap — Consolidated State

**Status:** Project record. Not execution evidence, not a governance approval, not a Qortara check result, not a crossing record.
**Date:** 2026-12-01
**Scope:** All work discussed to date, consolidated into done / partial / not-started.
**Current-chain verdict:** `NOT_EVALUATED` (unchanged by this document).

---

## 1. Executive summary

The project has three layers in different states:

- **The verification chain** (Phase 0 → Phase 7) is **built and validated as an instrument**, with a single external verdict: `NOT_EVALUATED`, because no Phase 7 package has been supplied and evaluated. The chain's own gates pass; its consumer-facing verdict is withheld.
- **The template** (T1–T3) is **built and remediated**, with T3 in `provisional` state pending T4's wrapper re-audit. T4–T7 are not started.
- **PIRTM the language** (rustc integration, polyglot adapters, modified kernel with witness-carrying rejects) is **built** per the user's report, with the chain's verification as an optional specialization rather than a prerequisite.

The single largest gap is not code. It is **G1 (governance owner)** — the authority that would act on any verdict the chain produces. Without G1, the chain is an instrument with no authorized consumer, and every verdict it can produce is a measurement rather than an authorization.

---

## 2. What is done (with evidence)

### 2.1 Verification chain — Phase 0–7

| Deliverable | Evidence | Status |
|---|---|---|
| **Phase 0 preflight** | Pinned Lean 4.32.2; empirical forbidden set `{propext, Quot.sound, Classical.choice, sorryAx}` + pattern `*.native_decide.ax_*`; `Lean.trustCompiler` policy-only; `Lean.ofReduceBool` superseded on 4.32.2 | Done |
| **Phase 0 negative controls** | TS-08 (`native_decide` under `\noaxioms`) → `rejected`; TS-09 (`sorryAx`) → `rejected` | Done |
| **Phase 0 attestation** | `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`, content-addressed | Done |
| **Phase 1-1 (nat-add-zero)** | Verbatim `'LexLeanExample.Main.add_zero' does not depend on any axioms`; audit record `{observed: [], result: ok}` | Done |
| **Phase 6 verdict machine** | 21 Lean theorems; 22-digit ternary Prism projection; 7 verdicts; pure `evaluate()`; 89–90 case replay, 0 divergence; `NOT_EVALUATED` as pre-judge state | Done |
| **Phase 7 federation boundary** | 23 Lean theorems; 35-ternary-digit abstraction; 7 verdicts total; `P7-ABSENT-LICENSE-DECLARATION`, `P7-LICENSE-DECLARATION-MISMATCH`; `machine_usability: NOT_ESTABLISHED`; holo `f51a12e1...` | Done |
| **Phase 7 supplement** | Transition rules; pairwise dominance theorems (5 + definitional); toolchain re-anchored; artifact-unchanged declared | Done |

### 2.2 Template — T1–T3

| Deliverable | Evidence | Status |
|---|---|---|
| **T1 minimal activation** | `README.md` `uor/template-cone/v1`; kit removed; multi-artifact writes removed (P9); `external-instruction-lock-8931c560...` → `CLOSED_SUPERSEDED` (P10); full-run read-only invariant `fdc15cde...` | Done |
| **T2 cone-carrier core** | `cone_carrier.py`; `ConeModel.lean`; `stdlib-manifest.json`; class 𝒞 parser with transitive ambient-instance rejection; `reason_class` in refusal records | Done |
| **T3 Artifact 1** | `ConeModel.lean` rebuilt without tautology: inductive `ModuleAST`, recursive `evaluateAST`, `HasAxiomElab`, `model_over_approximates_kernel` structural induction | Done (provisional) |
| **T3 Artifact 3** | `test_t3_artifact3_correspondence.py`; 10 CORP cases; 5-dimension variation space; coverage argument in `ARTIFACT-3-COVERAGE-ARGUMENT.md` | Done (provisional) |
| **T3 completion evidence** | Both artifacts delivered; T4 gating rule named | **Provisional** — see §3.1 |

### 2.3 Prime-kernel repository

| Deliverable | Evidence | Status |
|---|---|---|
| **Stock Lean 4.32.2 authority** | `prime-kernel` repo; TCB cone `[propext, Quot.sound, Classical.choice]`; `funext` constructively derived; preflight probe cones published | Done |
| **Gate 3 scan rule** | Literal + pattern + policy-only classification | Done |
| **C1 dual-carrier rational** | `lexlean.std.rat@1.0.0` with `rat.*` (classical) and `frac.*` (choice-free); 5-domain fixtures (Z/5Z `[]`, S3 `[]`, Frac `[propext]`, Rat classical); 5/5 passing | Done |
| **C1 finding** | Classical cone is intrinsic to `Init.Data.Rat`'s GCD normalization, not rational arithmetic in general | Done |

### 2.4 PIRTM the language

| Deliverable | Evidence | Status |
|---|---|---|
| **PIRTM v1 → v2 via LexLean × PrismPM** | User reports complete (~2 weeks ago) | Done (per user) |
| **rustc integration** | PIRTM v2 embedded in rustc; single workflow | Done (per user) |
| **Polyglot adapters** | Python, Ruby, Lua, Scheme, JS through the rustc backend | Done (per user) |
| **Modified kernel with witness-carrying rejects** | User describes; not yet in the `prime-kernel` repo | Done (per user) |
| **PIRTM artifact family spec** | `.pirtm` / `pirtm.toml` / `pirtm.lock` → `.holo` (default) or `.pholo` (conditional); `.pcrates` dropped; lockfile pins `artifact_blake3` + `artifact_type` | Specified (not built) |

---

## 3. What is partial (with residuals)

### 3.1 T3 gate — provisional

**What is done:** Artifacts 1 and 3 delivered.

**What is not:**
- **Composition's first arrow:** `#print_axioms ⊆ HasAxiomElab` — the theorem proves `HasAxiomElab → evaluateAST`, but not that `HasAxiomElab` models every axiom `#print axioms` reports.
- **Coverage argument's completeness:** the 5-dimensional space is claimed exhaustive of the parser's `in_class_c = true` cases; no test asserts this.

**State:** T3 is `provisional`, not `closed`. T4 is blocked on T3's residual closure.

### 3.2 Template preconditions — partial

| Precondition | Status | Residual |
|---|---|---|
| **P1** (template spec exists) | Satisfied | — |
| **P2** (correctness) | **Partially Satisfied** | Same as T3 residuals |
| **P3** (composition rule) | Not established | T5 |
| **P4** (ledger schema) | **Partially Satisfied** | Schema specified; Phase 1–7 migration pending |
| **P5** (circularity) | Satisfied (test) | Kernel not template-generated; disjointness tested with SHA-256 |
| **P6** (auditor-independence) | **Partially Satisfied** | README verified; LexLean/PrismPM deferred to T6 |
| **P7** (G1 + Q3) | Not established | External |
| **P8** (re-audit) | Not established | T4 |
| **P9–P11** | Satisfied (test) | — |

### 3.3 Phase 2 (bootstrap chain) — not executed under its own ACs

Phase 2's expansion document (AC2.0–AC2.7) specifies what PIRTM v2 generation must establish. It has not been executed under those ACs. The user's two-week work is a **PIRTM v2 build**, not a Phase 2 preservation audit.

**What is missing:**
- AC2.0 (scope declaration)
- AC2.2 (cone preservation per theorem, bidirectional mapping)
- AC2.3 (§4b classification: necessary / inherited / accidental)
- AC2.4 (preservation package)
- AC2.5 (full control suite, not just negative)
- AC2.6 (behavior preservation on corpus)
- AC2.7 (outside-scope register carried forward)

### 3.4 PIRTM the language — three residuals

| Residual | What it is | Status |
|---|---|---|
| **Accept-path equivalence** | Modified kernel's accept path must be equivalent to stock Lean 4.32.2 (per `prime-kernel` repo) | Not established |
| **Witness format correspondence** | Witness format must map to `prime-kernel`'s forbidden surface (literal + pattern + policy-only) | Not established |
| **Artifact-format translation** | rustc output → `.holo`/`.pholo` format | Not established |
| **Polyglot translation faithfulness** | Python/etc. → PIRTM IR is a trust point | Not established |

### 3.5 AC4.7 — reframed

**Prior status:** "PIRTM→LexLean generation pipeline isn't executable as code; test spec encoded but `parses_correctly=false`."

**Reframed:** PIRTM is a language. Its parser parses PIRTM source; the `.lex.tex` test asked it to parse LexLean's grammar, which it does not implement. `parses_correctly=false` is correct. **LexLean/PrismPM v2 is an optional verification specialization, not the source of PIRTM code.**

**Residual:** if the chain's verification is to be applied to PIRTM programs, the cone-format correspondence and artifact-format translation are the bridges. Neither is built.

---

## 4. What is not started

### 4.1 Template milestones

| Milestone | Scope | Precondition |
|---|---|---|
| **T4** — Gate 3 split | Dual-track ledger; template-generated skip scan; hand-written scanned | T3 residuals closed |
| **T5** — composition rule | Union / intersection / parameterized | T2, T3 |
| **T6** — auditor-independence | Cross-party non-modification (LexLean, PrismPM trees) | T4, T5 |
| **T7** — production readiness | P1–P11 all satisfied; `evaluate()` reachable | All of T1–T6 + G1/G2/G3 |

### 4.2 PIRTM artifact family (P0–P8)

| Phase | Scope | Status |
|---|---|---|
| **P0** — Format specification | `.pirtm` grammar, `pirtm.toml`, `pirtm.lock`, `.holo`/`.pholo`, versioning | Not started |
| **P1** — Schema validation | Parsers, validators, fail-closed, refusal records | Not started |
| **P2** — Lockfile generation | `pirtm lock`, deterministic, offline | Not started |
| **P3** — Build pipeline | `pirtm build`, artifact emission, cone verification | Not started |
| **P4** — Artifact packaging | `.holo`/`.pholo` readers, `pirtm verify`, two-audit split | Not started |
| **P5** — Test infrastructure | Golden, property, fuzz, differential, benchmarks | Not started |
| **P6** — CI/CD integration | Required checks, docs-before-merge | Not started |
| **P7** — Release process | Semver, migration, compatibility | Not started |
| **P8** — Chain integration | Template `.pirtm` activation; LexLean/PrismPM consume `pirtm.lock` | Not started |

### 4.3 ΞNFORCEMENT milestones

| Milestone | Scope | Status |
|---|---|---|
| **M1** — Release & minimal activation | Release-side refactor | Done (per T1 report) |
| **M2** — Constitution & conformance | ADR-0002 | Done (per T2/M2 report) |
| **M3–M7** | Licenses, stability, security, universal verification, error registry | Not started |

### 4.4 Qortara gates

| Gate | Status |
|---|---|
| **Q1** — CLI installed and pinned | Not installed |
| **Q2** — `template.lock` conflict | Mooted by T1 (CLOSED_SUPERSEDED) |
| **Q3** — Owner register | `NOT_ESTABLISHED` |
| **Q4** — Checks executed | Not run |
| **Q5** — Journals runtime-only | Preserved (empty) |
| **Q6** — Lifecycle gate re-runs | Not applicable |

### 4.5 Chain gates

| Gate | Status |
|---|---|
| **G1** — Governance owner | `NOT_ESTABLISHED` |
| **G2** — Witnessed Phase 6 | Unestablished |
| **G3** — Supplied Phase 7 package | Not supplied |
| **G4** — Instrument verified per run | Per-run |
| **G5** — All inputs inside `PRIME/` | Per-run |

### 4.6 Auditor-independence gates

| Gate | Status |
|---|---|
| **A1** — LexLean pinned, no PRIME-local fork | Named; verification pending |
| **A2** — PrismPM acceptance logic checked by LexLean | Named; verification pending |
| **A3** — Qortara governance over LexLean/PrismPM | Not established |
| **A4** — No PRIME/Qortara modification of auditors without review | Not established |

---

## 5. Architectural decisions locked today

| # | Decision | Consequence |
|---|---|---|
| **D1** | PIRTM is a language; rustc is its host | Chain verification is an optional specialization, not a prerequisite |
| **D2** | LexLean/PrismPM v2 is optional verification for PIRTM programs | AC4.7 reframed: PIRTM parser parses PIRTM, not `.lex.tex`; `parses_correctly=false` is correct |
| **D3** | Modified kernel throws witnesses on reject; `prime-kernel` repo is stock authority | Accept-path equivalence, witness correspondence, artifact translation are the three residuals |
| **D4** | PIRTM artifact family: `.pirtm` / `pirtm.toml` / `pirtm.lock` → `.holo` (default) / `.pholo` (conditional) | `.pcrates` dropped; lockfile pins `artifact_blake3` + `artifact_type` |
| **D5** | Four-party structure: PRIME, Qortara, LexLean, PrismPM | rustc backend is PRIME-side; auditors remain external |
| **D6** | Qortara collaboration at L1 only | Shared namespaced vocabulary; auditor independence preserved |
| **D7** | `\noaxioms` means PA-derivable | Forbidden set: 3 kernel axioms + 2 `native_decide` trust + `sorryAx`; `funext` derived |
| **D8** | T4 gated on T3 residual closure | Not on T3 "completion" |
| **D9** | Provisional vs. closed gate states | T3 is provisional pending T4 wrapper re-audit |
| **D10** | `NOT_EVALUATED` is a pre-judge state, not an eighth verdict | Judge's verdicts are total on supplied packages; `NOT_EVALUATED` is a reporting state |

---

## 6. Open decisions

| # | Decision | What it determines |
|---|---|---|
| **O1** | `#print_axioms ⊆ HasAxiomElab` — establish or declare? | T3 closure; T4 unblocking |
| **O2** | 5-dimension completeness — test or expand? | Coverage argument's soundness |
| **O3** | `.holo` additive sections or `.pholo` distinct container? | P0.4; P4 reader design |
| **O4** | Modified kernel's accept-path equivalence to stock — prove or scope? | Gap 1 closure |
| **O5** | Witness format spec — who owns it, what's its schema? | Gap 2 closure |
| **O6** | rustc → `.holo` translation — build or scope out? | Gap 3 closure |
| **O7** | Polyglot translation faithfulness — test or declare? | Polyglot trust declaration |
| **O8** | G1 governance owner — who? | Every verdict's authorizability |

---

## 7. What `NOT_EVALUATED` means now

The chain's verdict is `NOT_EVALUATED` because:

- No versioned, content-addressed Phase 7 package has been supplied for evaluation.
- G1 (governance owner), G2 (witnessed Phase 6), and G3 (supplied package) are unmet.
- `machine_usability: NOT_ESTABLISHED` — no authorized actor exists to act on any verdict the chain could produce.

The chain is an **instrument**. It is built, validated, and has produced measurements (Phase 0's forbidden set, Phase 1-1's `[]` cone, Phase 6/7's 0-divergence replay, the prime-kernel's C1 finding). It has not produced a **verdict** because no one has supplied a package to be judged and no one is authorized to act on the judgment.

---

## 8. The not-established list (full)

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach. No PIRTM→LexLean generation pipeline as executable code.

**Added today:**

- The modified kernel's accept-path equivalence to stock Lean 4.32.2.
- The witness format's correspondence to `prime-kernel`'s forbidden surface.
- The artifact-format translation from rustc output to `.holo`/`.pholo`.
- The polyglot translation's faithfulness (Python/etc. → PIRTM IR).
- The template's `#print_axioms ⊆ HasAxiomElab` composition arrow.
- The 5-dimension coverage argument's completeness.
- The `.holo`/`.pholo` container decision.
- T3's gate as `provisional`, not `closed`.
- Phase 2's AC2.0–AC2.7 as unexecuted.

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

---

**The one-sentence roadmap:**

> *The instrument is built (Phase 0–7, T1–T3, prime-kernel, PIRTM the language per user report), the residuals are named (T3's two seams, P2/P4/P6, the three modified-kernel gaps, the Phase 2 ACs, the PIRTM artifact family P0–P8), and the verdict is withheld (`NOT_EVALUATED`) because the governance owner (G1) does not exist to act on any verdict the instrument could produce — so the next milestone is not more code, it is the authority that makes the code's output actionable.*
