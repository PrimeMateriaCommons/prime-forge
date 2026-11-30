# Phase 2 — Generate PIRTM v2, Audit Preservation, Expanded

## What Phase 2 actually is, and what the current state is

Phase 2 is the first **generation** step: PIRTM v1's proof core compiled through LexLean × PrismPM, producing PIRTM v2. It is the point at which the chain stops measuring and starts producing — and the point at which "the runtime is inside the instrument" stops being a claim about a specification and becomes a claim about an artifact.

The current state, from the user's report, is: **the generation happened.** PIRTM was compiled through LexLean × PrismPM. What has *not* happened is the audit. The artifact exists; the verification of the artifact does not. Phase 2's gate is about the second, not the first. "I compiled PIRTM through the pipeline" and "the compiled PIRTM is a cone-preserving regeneration of PIRTM v1" are different claims, and only the first is currently established.

That gap is Phase 2's actual work. The generation step is done; the preservation step is what remains.

## The four structural problems Phase 2 surfaces

### Problem A — "PIRTM v2" is ambiguous, and the ambiguity changes the audit

"PIRTM v2" could mean three different things, and each has a different preservation claim:

| Scope | What "v2" is | What preservation means |
|---|---|---|
| **Proof core only** | The Lean theorems regenerated from `.lex.tex`; the Rust evaluator (`spectral.rs`), daemon (`pirtmd`), and receipt emitter remain hand-written | Cone preservation is meaningful; the runtime is still outside scope |
| **Proof core + evaluator** | The Lean theorems *and* the exact-rational norm computation are generated; the daemon remains hand-written | Cone preservation is still meaningful; the refinement gap between the theorem and its Rust implementation is *shifted*, not closed — it is now "generated Rust implements Lean theorem" instead of "hand-written Rust implements Lean theorem" |
| **Whole runtime** | Proof core, evaluator, daemon scaffolding, and receipt emission all regenerated | Cone preservation covers only the Lean part; the daemon and receipt have no Lean cone; they are scaffolded, not proved |

The **first line of the Phase 2 record** should be `scope: proof_core | proof_core_plus_evaluator | whole_runtime`. Every subsequent AC's meaning depends on it. A cone-preservation audit on "the whole runtime" that only checks the Lean theorems is an audit of 10% of the artifact under a name that implies 100%.

**Failure mode:** reporting "PIRTM v2 preserved the cone" when the daemon and receipt were regenerated but never audited, because they have no cone to preserve. The `scope` field makes this a finding, not a silence.

### Problem B — The audit instrument is Phase 3, but Phase 2 needs it

Phase 2's ACs include "passes the wrapper's Gate 3 audit." The wrapper is Phase 3. The staged plan has Phase 2 before Phase 3. **This is a circular dependency.**

Two resolutions, and the choice should be made explicitly before Phase 2's audit is attempted:

- **(a) Reorder: build the wrapper first, then audit PIRTM v2.** The wrapper is a script — it can be built and validated against nat-add-zero, xRC1, and TS-08/09 without PIRTM v2 existing. The wrapper's ACs (AC3.1–AC3.5) reference existing modules; they do not reference PIRTM v2. So building the wrapper first is feasible. Phase 2 then audits against a validated instrument.
- **(b) Provisional Phase 2, official re-audit in Phase 3.** Phase 2 produces a preservation package using LexLean's internal verdict plus manual reading. Phase 3's wrapper re-audits it and either confirms or corrects. Phase 2's gate is labeled `provisional` until Phase 3 closes.

Option (a) is cleaner and removes the "phase that re-does a previous phase" pattern. Option (b) preserves the original numbering but introduces a phase that changes a prior phase's outcome. Given that the wrapper is cheap and doesn't depend on Phase 2's output, **(a) is the better recommendation.**

**The practical consequence:** since the generation already happened, Phase 2's audit is still pending — it's just pending on the wrapper (now Phase 2a) being built first. The compile artifact sits waiting for its audit instrument.

### Problem C — The parent baseline has to exist

Phase 2's preservation claim is "v2's cone ⊆ v1's cone + declared extensions." That comparison requires **v1's cone map** — which is Phase 1's deliverable.

If Phase 1 has not closed, Phase 2's preservation audit has no baseline. The comparison is against `null`, and any cone is "preserved" vacuously.

**This is the "ordering problem" from Phase 1, now biting Phase 2.** The user compiled PIRTM through LexLean × PrismPM — that's Phase 2 — but if Phase 1 was not run first, the parent was never measured. The preservation claim is unanchored.

Three cases:
- **Phase 1 closed before Phase 2:** Phase 2's audit proceeds normally.
- **Phase 1 not run, v1 artifact still exists:** Phase 1 can be run retrospectively; Phase 2's audit is anchored after the fact.
- **Phase 1 not run, v1 overwritten by v2:** the parent is gone, and the preservation claim cannot be established. The chain's first step is unauditable.

**The first field of Phase 2's record after `scope:` should be `parent_attestation: <hash>`.** If there is no parent attestation, Phase 2 is not an audit — it is a measurement of an artifact against itself.

### Problem D — Specification faithfulness is a hidden dependency

This is the one the manifest does not name, and it is the one that matters most for the chain.

PIRTM v2 is generated from a **`.lex.tex` specification**. That specification is a new artifact that did not exist for v1. It may omit a theorem, weaken a statement, or add a stronger claim. If it does, the generated v2 will not match v1 — **not because the generator is wrong, but because the specification was wrong.**

The chain of trust is: `v1 Lean → .lex.tex spec → v2 Lean`. Each arrow is a translation, and each translation can lose information. LexLean's compiler verifies the second arrow (the spec is compiled correctly); no automated check verifies the first (the spec faithfully encodes v1).

**This is the encoding gap from earlier phases, now concrete.** The manifest's §7 coverage report was designed to name it. Phase 2 should carry the coverage report as a deliverable, with two additional columns:

- `spec_faithful_to_v1`: `yes` / `partial` / `no` / `unverified`
- `spec_gap_note`: for `partial` or `no`, what was lost

A specification that omits a v1 theorem is a finding. A specification that weakens a v1 theorem (e.g., `∀` replaced by a specific case) is a finding. A specification that adds a claim v1 did not make is a finding — the generator can prove the new claim, but the new claim is not a preservation of v1, it is an addition.

**The scope of "faithful" is important:** `partial` is legitimate if it is declared. A `.lex.tex` encoding of "the contractivity theorems" that does not attempt to encode "the CRDT convergence proofs" is a partial specification, and the preservation claim is `partial_spec_declared`, not `failed`. What is illegitimate is an undeclared partial specification — claiming full preservation when only a fragment was encoded.

### Problem E — Cone preservation and behavior preservation are different claims

The manifest's AC2.2 is cone preservation. AC2.5 is the Sentinel Gate negative control. These are different checks:

- **Cone preservation:** v2's axiom dependencies are a subset of v1's. Mechanical; checked per theorem.
- **Behavior preservation:** v2 rejects/accepts the same inputs as v1. Semantic; checked per test case.

A generated v2 could preserve the cone and change the behavior (a new proof of the same theorem under the same cone can still have a bug in the runtime implementation, if the evaluator was regenerated). Or it could change the cone while preserving the behavior (a new proof of the same theorem that uses a different axiom set — this is what AC2.3 catches).

**Both are preservation claims, and both need auditing.** The manifest names the first and the negative control (a part of the second), but does not name behavior preservation as a general AC.

## Per-criterion expansion

### AC2.0 — Scope and parent declared

**What it requires:**
- `scope:` one of `proof_core | proof_core_plus_evaluator | whole_runtime`.
- `parent_attestation:` Phase 1's attestation hash, or `none` with the reason.
- `anchor_used:` Phase 0's attestation hash, or a second preflight hash (if v1's pin differs from Phase 0's).
- `spec_source:` path to the `.lex.tex` spec, its hash, and its commit.

**What it proves:** the audit is anchored. The artifact being audited has a named parent and a named instrument.

**What it does not prove:** that the anchor is checkable, or that the parent's cone is valid. Those are Phase 0 and Phase 1's claims, and Phase 2 references them rather than re-establishing them.

**Failure:** missing `parent_attestation` is not an audit — it is a measurement without a baseline. Missing `scope` makes every subsequent AC's meaning ambiguous.

### AC2.1 — v2 builds and passes LexLean's per-module audit

**What it requires:** v2 builds under the pinned toolchain, and LexLean's `observed == declared` audit passes for each module.

**What it proves:** internal consistency. The module declares a policy and the observed cone matches it.

**What it does not prove:** that the declared policy is *allowed*. That is what the wrapper (Phase 2a / Phase 3) checks, against §4 and §4b. LexLean `ok` is a consistency claim, not a soundness claim — the point from earlier phases.

**Failure:** if LexLean's audit fails on a v2 module, the `.lex.tex` encoding is wrong (the theorem and its declared policy don't match). Fix the encoding, not the tool.

### AC2.2 — Cone preservation, per theorem

**What it requires:**
- **Correspondence map:** `v1_theorem → v2_theorem`, with `same_name | renamed | split | merged | removed | added` status for each.
- **Per-theorem comparison:** for each `same_name` or `renamed` pair, `cone_v2 ≤ cone_v1` (set subset).
- **Removed:** each v1 theorem with no v2 counterpart, with reason.
- **Added:** each v2 theorem with no v1 counterpart, with `cone_v2 ⊆ cone_v1 ∪ declared_extensions` required.
- **`scope` restricted:** if `scope = proof_core`, only the Lean theorems are in the comparison; the daemon and evaluator are Phase 1's register, not Phase 2's cone map.

**What it proves:** the generated core has not expanded the trust base.

**What it does not prove:** that the theorems mean the same thing. A renamed theorem with the same cone could still be a different theorem (e.g., a weakened version). The correspondence map records the *claim* of correspondence; the spec-faithfulness check (AC2.6) is what substantiates it.

**Spoofing risks:**
- **Silent omission:** v2 omits a v1 theorem entirely and does not record it as `removed`. This is why `removed` is a first-class status, not a gap.
- **Renamed-as-unchanged:** a renamed theorem that actually encodes a different claim is recorded as `renamed` and the difference is not noted. The correspondence map should include a one-line semantic note per renamed pair.
- **Scope drift:** the comparison includes only the theorems that happen to be in the correspondence map, silently dropping others. The correspondence map should be built from v1's theorem manifest (Phase 1's deliverable), not from v2's.

### AC2.3 — Expansion declared

**What it requires:** any theorem in v2 whose cone is not a subset of its v1 counterpart (or, for added theorems, is not a subset of `cone_v1 ∪ declared_extensions`) is declared in PIRTM's §4b with a classification (`necessary | inherited | accidental`) and audited.

**What it proves:** no silent cone expansion.

**What it does not prove:** the expansion is justified. A `necessary` declaration is a claim; it should be minimal for the theorem. An `inherited` declaration is a candidate for tightening the glossary, not a permanent state. An `accidental` declaration is a candidate for rewriting the theorem, not for declaration.

**Failure:** an expansion declared as `necessary` when the constant was added by an unused glossary import is a misclassification. The declaration is present, but it's wrong.

### AC2.4 — Attestation and reproducibility

**What it requires:** a preservation package with the following coverage set:
- Phase 1's attestation (parent).
- Phase 0's attestation (anchor) or the second preflight's attestation.
- v1's cone map (or a reference to Phase 1's).
- v2's cone map.
- The correspondence map (AC2.2).
- The delta (per-theorem changes).
- The control suite results (AC2.5).
- The behavior preservation corpus results (AC2.6).
- Toolchain pins (v1's and v2's, and their delta).
- Host (with the same host-dependence caveat as Phase 0).

**What it proves:** the preservation claim is a specific artifact, reproducible under `{toolchain_v1, toolchain_v2, host, v1_artifact, v2_artifact, spec}`.

**What it does not prove:** cross-host reproducibility. Like Phase 0, this is per-host.

**Failure:** a preservation package that omits the correspondence map is not reproducible by a third party — they would have to reconstruct the correspondence themselves, and the claim "preserved" would depend on their reconstruction.

### AC2.5 — Sentinel Gate control suite

The manifest's AC2.5 is a negative control. The negative control alone is insufficient; a gate that rejects everything passes it. The suite needs **four** tests:

| Test | Input | Expected | What it proves |
|---|---|---|---|
| **Positive** | `‖G‖₁ = 0.5` (strictly contractive) | Accept | The gate is not `return reject` |
| **Boundary** | `‖G‖₁ = 1` exactly | Reject (strict `<`) | The gate implements the strict inequality, not `≤` |
| **Near-miss** | `‖G‖₁ = 1 − 10⁻⁶` | Accept | Exact-rational arithmetic handles small ε (float would round to 1.0) |
| **Negative** | `‖G‖₁ = 2` | Reject | The manifest's original control |

Plus, if `scope` includes the evaluator:

| Test | Input | Expected | What it proves |
|---|---|---|---|
| **Composition** | `G₁ · G₂`, both contractive | Accept | The gate composes (the C3 theorem in action) |
| **Malformed** | NaN, empty matrix, dimension mismatch | Reject with witness, no crash | Structural robustness |

**What it proves:** the generated gate implements the condition it was generated from.

**What it does not prove:** the condition is the right condition (that's the policy layer's claim), or that the runtime enforces it continuously (that's the daemon's role, and the daemon is outside scope).

**Spoofing risk:** the negative control uses a `sorry` injection rather than a real spectral violation. A `sorry` injection tests the *scanner* (Phase 0), not the *gate* (Phase 2). The negative control must be a real matrix with a real `‖G‖₁ > 1`.

### AC2.6 — Spec faithfulness and behavior preservation

**What it requires:**
- **Spec coverage:** the §7 coverage report, with `spec_faithful_to_v1` and `spec_gap_note` columns populated per operation.
- **Behavior preservation corpus:** nat-add-zero, xRC1, TextRequest, and PIRTM's own test cases; v2's output recorded alongside v1's, with differences flagged.
- **Declared partial specs:** if the spec is `partial`, the omitted fragments are listed, and the preservation claim is `partial_spec_declared`, not `full`.

**What it proves:** v2 does what v1 did on the tested corpus, and the specification gap is declared.

**What it does not prove:** v2 does what v1 did *everywhere* — a corpus is finite, and a behavioral difference outside the corpus is invisible. Behavior preservation is testable, not provable, without a full refinement proof. This is a real limitation of the claim, and it should be stated.

**Failure:** a behavior divergence (v2 accepts something v1 rejected, or vice versa) is a finding. It is not automatically a failure — v2 might fix a bug — but the divergence should be recorded with the case, the inputs, and the outputs, and the question "is this a fix or a regression?" should be answered explicitly.

## The gate — operational meaning of "closed"

Phase 2 closes when:

- **Scope and parent are declared** (AC2.0). If `parent_attestation: none`, Phase 2 is not an audit; it is a measurement, and the gate fails for that reason alone.
- **The wrapper exists and has been validated** (Problem B resolution). If the audit instrument is LexLean's internal verdict, Phase 2 is `provisional`.
- **Cone preservation holds per theorem** (AC2.2), with the correspondence map as the first-class deliverable.
- **Expansions are declared and classified** (AC2.3).
- **The preservation package is reproducible under `{toolchain_v1, toolchain_v2, host, v1_artifact, v2_artifact, spec}`** (AC2.4).
- **The control suite passes all four (or six) tests** (AC2.5).
- **Spec faithfulness is declared, with `partial` declared as `partial`** (AC2.6).

## Failure taxonomy specific to Phase 2

1. **Missing parent.** Phase 1 did not close before Phase 2, and v1 was overwritten. The preservation claim is unanchored. *(Countermeasure: reconstruct from git; or declare the chain starts at v2 with an unmeasured parent.)*
2. **Ambiguous scope.** "PIRTM v2 preserved" is true of the proof core and false of the runtime, and the report does not distinguish. *(Countermeasure: AC2.0 `scope:` field.)*
3. **Circular audit.** Phase 2 audited with LexLean's internal verdict, which is the "reject blind" problem one level up. *(Countermeasure: wrapper precedes Phase 2's audit, or Phase 2 is labeled provisional.)*
4. **Correspondence-map omission.** v2 omits a v1 theorem and records it neither as `removed` nor as `merged`, so the omission is invisible. *(Countermeasure: correspondence map built from v1's manifest, not v2's.)*
5. **Cone expansion undeclared.** v2's cone is a superset of v1's, but the expansion is not in §4b. *(Countermeasure: AC2.3, with the wrapper as the auditor.)*
6. **§4b registry-as-policy.** Expansions are declared but not classified as necessary/inherited/accidental. *(Countermeasure: `declared_unclassified` is a state, not a pass.)*
7. **Negative-control over-fit.** The Sentinel Gate test uses a `sorry` injection rather than a real violation, so the gate's actual behavior on spectral inputs is untested. *(Countermeasure: the four-test suite in AC2.5.)*
8. **Spec-faithfulness silence.** The `.lex.tex` spec omits a v1 theorem and the omission is not recorded. *(Countermeasure: AC2.6 coverage report.)*
9. **Behavior divergence unflagged.** v2 accepts something v1 rejected, and the difference is not recorded. *(Countermeasure: behavior preservation corpus, with divergences recorded as findings.)*
10. **Silent cleaner cone.** v2's cone is *smaller* than v1's — which sounds good, but could be a measurement artifact (v2's theorem is weaker than v1's, so it proves less and needs fewer axioms). *(Countermeasure: smaller cone is a finding too, not automatically a pass.)*

## What Phase 2 does not establish

- **That the runtime is sound.** The daemon, WardMonitor, and receipt are outside scope unless `scope = whole_runtime`, and even then they have no Lean cone. Their trust properties are Phase 1's register.
- **That the spec is faithful everywhere.** Spec faithfulness is checked against v1's manifest and the behavior corpus, not proved.
- **That the refinement gap is closed.** If the evaluator was regenerated, the gap is shifted from "hand-written Rust implements Lean theorem" to "generated Rust implements Lean theorem." The gap remains; only its provenance changes.
- **That the wrapper is correct.** Phase 2 uses the wrapper; Phase 3 validates it. A bug in the wrapper passes Phase 2 and is caught (or not) in Phase 3.
- **That the pin delta is benign.** If v1 and v2 are on different pins (4.33.0-rc2 → 4.32.2 or the reverse), the cone comparison is across pins, and the anchor is one of them. The cross-pin comparison is a federation-boundary claim, and it should be labeled as such.

## "Closed" vs "provisional"

Two states, and the difference matters for Phase 3:

- **Closed, provisonal:** the preservation package exists, the cones are compared, but the audit was performed with LexLean's internal verdict rather than the wrapper. Phase 3 re-audits and either confirms or corrects.
- **Closed, wrapped:** the preservation package exists, and the wrapper audited it. Phase 3 validates the wrapper itself.

The difference is not in the artifact — both are PIRTM v2 — but in the audit's independence from the tool that produced the artifact. A provisional close is a legitimate state; it just needs to be labeled, because a provisional close cited as a full close is exactly the "trust claimed, not measured" pattern the whole architecture was built to prevent.
