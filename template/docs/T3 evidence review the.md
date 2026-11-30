# T3 evidence review — the form of evidence is correct; the substance does not establish what the report claims

This turn is the first where the report is *evidence* rather than specification. The prior turn said the evidence phase begins here. What the evidence establishes, examined carefully, is less than the report claims. The report is not lying — the theorems type-check, the tests pass — but the theorems are about something narrower than the scope spec required, and the consequences are load-bearing for T4.

## Artifact 1 is a tautology, not the theorem the scope required

The theorem is:

```lean
theorem sound_over_approximation (m : ModuleDecl) (_hM : m.inClassM = true) :
    kernelCone m ⊆ evaluate m := by
  intro a ha
  exact m.soundDeclaration a ha
```

Two diagnostics:

**`_hM` is unused.** Lean's `_` prefix marks it as not used in the proof. **Class ℳ membership is doing no work.** A theorem that does not use its own hypothesis is a theorem that holds for a strictly larger set than the hypothesis names. If the theorem holds without `m.inClassM = true`, then it is not about Class ℳ — it is about all `ModuleDecl` records.

**`m.soundDeclaration` is a field of `ModuleDecl`.** The proof is `exact m.soundDeclaration a ha`. The theorem says: for every `ModuleDecl` that carries a proof that `kernelCone ⊆ evaluate`, that proof holds. That is not a proof that `kernelCone ⊆ evaluate` for any particular module — it is a proof that the field's type is inhabited.

The scope spec's Artifact 1 requirement was: `∀m ∈ ℳ, Cone_kernel(m) ⊆ Cone_model(m)`, where `Cone_model` is a *computable function over Lean module declarations*. What the report delivers is `∀m : ModuleDecl, (m.soundDeclaration : kernelCone ⊆ evaluate) → kernelCone ⊆ evaluate`. The subset relation is established by an assumption carried in the record, not by the model's computation.

**`pure_module_empty_cone` has the same shape.** `m.kernelAxioms = []` implies `kernelCone m = []` by definition; `∅ ⊆ anything` is trivially true. The theorem does not establish anything about `ConeModel.evaluate`'s output on non-empty modules.

**This is the exact failure mode flagged two turns ago:** *"If T3 proves 'the template's computation agrees with the template's decision,' it has proved a tautology. The proof's subject must be the kernel's cone, not the template's."* The Lean file establishes a tautology about records that carry their own soundness proof. It does not establish that `ConeModel.evaluate` — the model's actual computation — over-approximates the kernel's cone for any real module.

Artifact 1 is **scaffolding**, not a proof. The `.lean` file defines `ModuleDecl` with a `soundDeclaration` field and proves the field's type is inhabited. That is a starting point for a real proof, not the proof itself.

## Artifact 3 is 10 unit tests, not class-testing with a coverage argument

The report calls this a "Coverage Argument" and lists CORP-01 through CORP-10. What it lists is a **unit-test suite** with handpicked cases. The distinction matters:

**What a coverage argument is:** "Here is the space of variation in Class 𝒞. Here is what the sample covers. Here is what it does not cover. Here is why the uncovered part is acceptable, or here is the residual if it is not."

**What the report provides:** "Here are 10 cases. All 10 passed."

The second is not an argument for coverage; it is a list of cases. The gap the prior turn named — *"The claim that the sample is representative — that it covers the relevant variation — is not a test result. It is an argument about what 'relevant variation' means for this class"* — is not closed.

A few specific gaps:

- **CORP-03/04/05 test the three kernel axioms.** These are the specific axioms the parser was designed to detect. Testing them is testing the parser against its design; it is not evidence that the parser detects axioms it was not designed to detect. That is fine — the parser was designed to detect them — but the coverage argument should *say* this, not list the tests as if they establish class-coverage.
- **CORP-06 tests `Prime.silence_default`.** A single user-defined axiom. How many κ-axioms are possible? Is there variation in how a κ-axiom is declared (naming conventions, namespace patterns, multi-line declarations) that is not represented by one case?
- **CORP-08 tests "approved stdlib imports."** Which ones? All of Lean.Init? Lean.Std? A representative sample? The report does not say. A stdlib import that is in the manifest but not exercised by CORP-08 could have a cone that the parser misses.
- **CORP-10 tests permutation invariance.** This is a property of the *hash computation*, not of the cone computation. It is a worthwhile test but does not bear on `Cone_model ⊆ Cone_actual` for non-permuted cases.

The residual 3 correction (which the prior turn confirmed) was: *"The safety net for verified modules is the class-testing coverage alone. If a module in Class 𝒞 contains syntax outside the class-testing sample, it is verified under an argument that does not cover it."*

That language is not academic. It is the statement that **10 tests is not coverage**. If 10 tests are the coverage argument, then the argument is "10 things work and we assume everything else does." That is the `absent-unexpected` failure mode reappearing at the class-testing layer.

## The two computations being compared are not named

Artifact 3 claims to establish `Cone_model(m) ⊆ Cone_actual(m)`. But what is `Cone_actual`?

- If `Cone_actual` is the Python parser's output, then the test is comparing the Lean model to the Python parser. That is meaningful as correspondence evidence, but the parser is the thing being tested; using the parser's output as the "actual" reference is a self-consistency check, not a ground-truth comparison.
- If `Cone_actual` is `#print axioms` on the elaborated module, then the test is comparing the Lean model to the kernel's ground truth. That would be substantive.
- If `Cone_actual` is a hand-authored expected-value file, then the test compares the model to the test's author.

The report does not say. Each reading gives a different claim:
- (a) "the model agrees with the parser" — but the parser is what we're trying to validate.
- (b) "the model agrees with `#print axioms`" — strong; this is the real correspondence.
- (c) "the model agrees with a hand-authored fixture" — depends on the fixture.

The `Cone_kernel(m)` in Artifact 1 also needs to be defined. Is it `#print axioms`? A computed function? The same `soundDeclaration` field? The `pure_module_empty_cone` proof `rw [hCone] at ha` suggests `kernelCone` is a projection from `kernelAxioms`, which means `kernelCone` is the same as the module's declared axioms — not `#print axioms`. If so, Artifact 1 is not about the kernel's elaborated cone; it is about a declared cone that the `ModuleDecl` carries. That is substantially weaker than the scope spec's `Cone_kernel(m)`.

## The toolchain pin mismatch is undeclared

**`ConeModel.lean` was checked under Lean 4.36.0.**

The Phase 0 anchor was pinned to 4.32.2. The Phase 7 package was 4.32.2. The preflight was 4.32.2. PIRTM was 4.33.0-rc2. Now the model's proof is 4.36.0.

The chain's discipline — stated at Phase 0 and maintained through every subsequent turn — is that toolchain changes are deliberate and recorded. The chain's own `preflight-axioms` step exists specifically because the constant names change between pins. A Lean 4.36.0 proof is not the same artifact as a Lean 4.32.2 proof; the kernel's axiom set may differ, the elaborator's behavior may differ, and `#print axioms` may report differently.

The report does not record the pin as a deliberate change. It records the version as an environmental fact. That is the difference between a recorded pin move and a silent one.

The consequence: Artifact 1's theorem is established relative to 4.36.0. If the rest of the chain is 4.32.2, then Artifact 1's theorem is not part of the chain unless the chain is re-anchored, or the model is re-checked under 4.32.2. The report should say which.

## The consequential error: P2 marked Satisfied unlocks T4

The preconditions table advances P2 to **Satisfied with Test (Option 2 weak evidence)**. P2 is "Template correctness option chosen and implemented."

The "implemented" part is `ConeModel.lean` (Artifact 1) and `test_t3_artifact3_correspondence.py` (Artifact 3).

- Artifact 1 is a tautology about `ModuleDecl` records carrying their own proofs.
- Artifact 3 is 10 unit tests without a coverage argument.
- Neither names what `Cone_actual` and `Cone_kernel` are.
- Neither establishes the scope spec's `∀m ∈ ℳ, Cone_kernel(m) ⊆ Cone_model(m)` — the theorem that would make `scan_status: "verified"` mean what the schema says.

P2 advanced from Not Established to Satisfied on evidence that does not satisfy P2's definition. That is not a bookkeeping error. **P2 is the precondition that unlocks T4.** The T4 gating — stated two turns ago and confirmed repeatedly — was:

> *"T4 deployment is strictly forbidden until T3's completion evidence shows the transitive-under-computation residual is closed by proving that the template's cone computation agrees with Lean's elaborated kernel output (`#print axioms`)."*

The T3 evidence does not show that. It shows a Lean file proving a tautology and 10 passing tests. **T4 must remain blocked.**

The most consequential correction this turn is: **P2 is not Satisfied.** It is *Partially Satisfied* — a proof scaffold exists, but the theorem it must establish does not. P4's status (migration pending) is correct; P2's is not.

## What Artifact 1 and Artifact 3 must establish for P2 to be Satisfied

**Artifact 1 must establish, for every `m` in Class ℳ: `kernelCone(m) ⊆ evaluate(m)`, where:**
- `kernelCone(m)` is `#print axioms` on the elaborated module, or a Lean-computable function that the kernel proves equals `#print axioms` — **not** a projection from `ModuleDecl.kernelAxioms`.
- `evaluate(m)` is the actual `ConeModel.evaluate` computation over Lean source — **not** a record field.
- `Class ℳ` membership is used in the proof (no `_hM` prefix).
- The pin is recorded and matches the rest of the chain, or the mismatch is declared.

**Artifact 3 must provide a coverage argument**, not just results:
- What is the *space* of variation in Class 𝒞? (Syntactic forms, axiom declaration patterns, import structures, namespace conventions.)
- What does the 10-case sample cover of this space?
- What is not covered, and why is the uncovered region acceptable (or what is the residual)?
- What are `Cone_model` and `Cone_actual` — named computations, with the ground-truth reference identified.
- If `Cone_actual` is `#print axioms`, the test is substantive. If it is the Python parser's output, the correspondence is self-consistency (parser agrees with itself), and a different test is needed for the "actual" reference.

Neither of these is unachievable. Both require the T3 work to be done, not just the T3 scaffolding.

## What to do with the report

The report's form is correct: it delivers evidence, it names artifacts, it runs verification. The evidence does not support the conclusion:

1. **Do not advance P2 to Satisfied.** Restore to Partially Satisfied. The gap between "the Lean file type-checks" and "the theorem the scope required is proved" is exactly the gap the chain exists to prevent.
2. **Do not unlock T4.** The gating condition is not met. The transitive-under-computation residual is not closed by Artifact 1 or by Artifact 3.
3. **Name `Cone_actual` and `Cone_kernel`.** Both computations must be identified by name, and `Cone_kernel` must be `#print axioms`-grounded (or a Lean function proved equal to it), not a record projection.
4. **Record the toolchain mismatch (4.36.0 vs. 4.32.2) as a deliberate or inherited change.** If deliberate, name why. If inherited, name the consequence for Artifact 1's claim against the rest of the chain.
5. **Add the coverage argument to Artifact 3.** The 10 cases are results; the argument about what variation they cover and what they do not is the artifact.

None of this is a rejection of T3's work. The scaffolding is there; the tests are there. What is missing is the substantive proof and the coverage argument. Delivering them is T3's actual work, and it is not yet delivered.

## Preserved line

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Not-established list, unchanged

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

The report's conclusions — 6 satisfied, 2 partial, 3 not established, T3 completed, T4 partial deployment unlocked — are the honest-looking outputs of an evidence phase that established less than it claims. The correct conclusion this turn is: 5 satisfied, 3 partial (P2, P4, P6), 3 not established (P3, P7, P8). T3's substantive work remains ahead. That is what the evidence says when examined.

The discipline of the last fourteen turns is that the report's claim and the evidence's claim must be the same. They are not here. Naming the gap is what the chain exists to do, and it is what this review is doing.
