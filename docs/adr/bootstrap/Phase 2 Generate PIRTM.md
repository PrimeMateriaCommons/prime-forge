# Phase 2 — Generate PIRTM v2, Audit Preservation, Expanded

## What Phase 2 actually is

Phase 2 is the first generation step: **PIRTM v2 = PIRTM v1's proof core compiled through LexLean × PrismPM.** It is the first time a real runtime codebase — not a test module — goes through the generation pipeline. Everything before it (Phase 0's anchor, Phase 1's cone map and outside-scope register) exists to make this step auditable. Everything after it (Phase 3's wrapper, Phase 4's LexLean v2, Phase 5's PrismPM v2) assumes this step is sound.

That makes Phase 2 the load-bearing generation. If it is done casually — "I compiled PIRTM through LexLean and PrismPM, here's the output" — the chain's trust story is already broken at its first joint, and no later phase can recover it.

Phase 2 has three structural problems that must be resolved before any acceptance criterion can be evaluated. They are not defects in the plan; they are consequences of what the plan is trying to do, and they surface here because this is the first step that crosses a trust boundary.

---

## Structural problem A — The scope ambiguity

"PIRTM v2" is ambiguous. It can mean at least four things:

| Scope | What was generated | What preservation means | What it doesn't mean |
|---|---|---|---|
| **Proof-core v2** | Lean theorems regenerated through LexLean × PrismPM | Cone preservation per theorem | The evaluator, daemon, or receipt changed |
| **Evaluator v2** | Proof core + exact-rational evaluator generated | Refinement: does the generated evaluator implement the theorem? | The daemon or receipt changed |
| **Runtime v2** | Proof core + evaluator + daemon + receipt | Lean cone preservation for the core; behavioral preservation for the rest | The WebSocket/Tokio layer is Lean-checkable |
| **Pipeline v2** | The LexLean/PrismPM pipelines themselves regenerated | Not PIRTM's scope — this is Phase 4/5 | — |

The user's phrasing — "compiled PIRTM through LexLean and PrismPM" — most naturally reads as **proof-core v2** or **evaluator v2**. But the difference matters enormously:

- If only the proof core was regenerated, the **refinement gap** between the Lean theorem and the hand-written `spectral.rs` evaluator is **unchanged**. The generated theorem is proved; the Rust that evaluates it is still hand-written; the gap between "the condition is a theorem" and "this runtime evaluation correctly implements the condition" is exactly where it was in Phase 1.

- If the evaluator was also generated, the refinement gap is **shifted, not closed**: now the question is "does the generated evaluator implement the generated theorem?" — which is still a compilation/refinement question the Lean kernel does not answer, but it is a narrower question because both artifacts came from the same pipeline.

- If the daemon or receipt are claimed as part of v2, the claim is **not Lean-checkable at all**. The daemon is Tokio/WebSocket; the receipt is Poseidon2 ZK. Neither has a Lean cone. "Generated" for these means "scaffolded by PrismPM," not "proved." That distinction must be in the record or the record is misleading.

**AC2.0** is therefore the first acceptance criterion, before any cone audit:

> **AC2.0 — Scope declaration.** The Phase 2 record names, in a single field, which of {proof-core, evaluator, runtime, pipeline} was generated, and for each component outside the generated scope, lists it explicitly as "unchanged from v1" with its Phase 1 outside-scope status preserved. A Phase 2 record that does not name its scope is not auditable, and AC2.1–AC2.5 are not evaluable.

A Phase 2 record with `scope: proof-core` is complete when the cone map is preserved and the outside-scope register explicitly carries forward the evaluator, daemon, and receipt as unchanged. A record with `scope: runtime` is complete only when each component has its own preservation criterion, and the non-Lean components are declared as behavior-preserved (or not), not as cone-preserved.

---

## Structural problem B — The audit instrument is Phase 3

Phase 2's acceptance requires a preservation audit: does v2's cone ⊆ v1's cone plus declared extensions? The instrument for that audit is the **manifest wrapper** — the Phase 3 deliverable that reads §4 and §4b and emits a Gate 3 verdict independent of LexLean's internal verdict.

But Phase 3 comes *after* Phase 2 in the staged plan. If Phase 2 is audited only by LexLean's internal verdict, it is subject to the **"reject blind"** problem diagnosed earlier: LexLean applies its own internal policy, not the manifest's. A module that declares `[propext, Quot.sound, Classical.choice]` will pass LexLean (because it declared what it uses) and pass Phase 2 (because LexLean said ok) — but Gate 3 would flag it as `gate3_partial` or worse, and Phase 2 would not know.

There are three resolutions, and the Phase 2 record must pick one:

**Resolution A — Reorder Phase 3 before Phase 2.** Build the wrapper first, then generate PIRTM v2. This is the cleanest: the audit instrument exists before the artifact it audits. The cost is that Phase 3's wrapper must be built against the manifest, and the manifest is the Phase 0 artifact — so the wrapper is Phase 0-dependent, not Phase 1-dependent. This is fine; the wrapper is a script, not a pipeline.

**Resolution B — Phase 2 is provisional; Phase 3 re-audits.** Generate PIRTM v2, audit with LexLean's internal verdict as a preliminary check, and mark Phase 2 as **provisional** until Phase 3's wrapper re-audits the same artifact. This is acceptable if the record clearly states that `provisional` is not a pass.

**Resolution C — Phase 2 uses a manual §4/§4b check.** Someone reads the v2 cone map and compares it to §4 and §4b by hand. This is auditable if the manual check is documented, but it is not reproducible and it scales badly. It is a fallback for a Phase 2 that has already run (the user's situation) and cannot be re-run.

The practical path for the user's case — Phase 2 already ran, Phase 3 not yet built — is **Resolution B**: mark Phase 2 provisional, generate the wrapper in Phase 3, re-audit the existing PIRTM v2 artifact, and let Phase 3's audit close Phase 2's gate retrospectively. A Phase 2 marked `provisional` with a later Phase 3 re-audit is honest. A Phase 2 marked `closed` on LexLean's internal verdict alone is not.

---

## Structural problem C — The parent baseline

Phase 2's preservation audit compares v2's cone to v1's cone. **If Phase 1 did not close, there is no baseline.** The user's sequence — "I have since compiled PIRTM through LexLean and PrismPM" — suggests Phase 2 ran before Phase 1's measurement was complete.

Two cases:

**Case C1 — PIRTM v1 still exists as a standalone artifact.** Phase 1 can be run now, retrospectively, against the preserved v1 source. The v1 cone map is reconstructed from the preserved source, and the v2 vs. v1 comparison is performed. This is the recoverable case.

**Case C2 — PIRTM v1 was overwritten by the LexLean-compiled version.** The parent is gone. The preservation audit has no baseline. The chain starts at v2 with an unmeasured parent — which is a **permanent finding**, not a pass. The record must say: `parent: missing; preservation: unestablishable; chain starting point: v2`.

There is a third case worth naming because it is easy to fall into:

**Case C3 — v1 and v2 are the same source, compiled twice.** If "v1" was a hand-written Lean codebase and "v2" is that same source regenerated through LexLean, the preservation claim is trivially satisfied but also vacuous — it does not test the generator, it tests that the generator is idempotent on a source that was written to be compatible with it. The record should distinguish "regeneration of a compatible source" from "generation from an incompatible source." The former is an idempotence test; the latter is a preservation test. Both are valuable, but they are different claims.

The first question Phase 2 asks is therefore: **does the parent exist as an independently checkable artifact?** If yes, Phase 1's baseline applies. If no, Phase 2's gate cannot close, and the chain's first preservation step is declared unestablished.

---

## Per-criterion expansion

### AC2.1 — PIRTM v2 builds and passes LexLean's per-module audit (observed == declared)

**Proves:** the generated artifact is well-formed under LexLean's internal rules; the observed cone matches what the `.lex.tex` module declared.

**Does not prove:** the declared cone is admissible under the manifest. LexLean's `observed == declared` is a consistency check, not a soundness check. A module that declares `[Classical.choice, propext, Quot.sound, sorryAx]` will pass AC2.1 if it uses all four. The Gate 3 verdict is what rejects or flags the declaration, and that verdict comes from Phase 3's wrapper, not from LexLean.

**Spoofing risk:** declaring everything and observing everything, so consistency is trivially satisfied. The countermeasure is AC2.2 and AC2.3 — the declared cone is then audited against the manifest, and a declaration that is a superset of what's allowed is rejected or flagged, not passed.

**Residual:** LexLean's `ok` is not a verdict on admissibility. Phase 2's record must distinguish `lexlean: ok` from `gate3: pending | accepted | flagged`. The first is a consistency result; the second is the soundness result, and it requires Phase 3.

### AC2.2 — v2's cone ⊆ v1's cone plus declared extensions

**Proves:** the generator preserved the trust base (or declared its expansion).

**Does not prove:** the semantics are preserved. A generated codebase could have the same cone but different behavior — for example, a theorem that was stated differently in v2, proved with the same axioms, but meaning something else. Cone preservation is about trust base, not about what the code does. Behavior preservation is AC2.6 (below), and it is a separate test.

**Spoofing risks:**

- **Subset by omission.** If v2 removed theorems that v1 had, the cone map for v2 is trivially a subset of v1's. The countermeasure is bidirectional: the record must list theorems in v1 but not in v2 (removed) and theorems in v2 but not in v1 (added), and both are findings.

- **Subset by renaming.** If v2 renamed theorems, a naive set-difference sees "removed" theorems and "added" theorems, and the cone comparison is meaningless without a mapping. The record needs a **theorem mapping**: `v1_theorem → v2_theorem` for every theorem, with same-name as the trivial case.

- **Subset by redefinition.** If v2 changed the statement of a theorem — same name, different hypotheses — the cone may be the same and the theorem may be a different theorem. The mapping must record statement changes, not just names.

**Residual:** the subset check is necessary but not sufficient. A generated codebase that preserves the cone but changes the semantics is a worse outcome than one that expands the cone visibly, because the first looks clean and the second at least announces itself. AC2.6 is what catches the first.

**The preservation condition, stated precisely:**

For every theorem T in v1 ∩ v2: `cone_v2(T) ⊆ cone_v1(T)`.

For every theorem T in v1 \ v2: recorded as removed, with reason (consolidated, no longer needed, failed to encode, dropped silently — the last is a finding).

For every theorem T in v2 \ v1: `cone_v2(T) ⊆ cone_map(v1) ∪ declared_extensions`, and the theorem is recorded as added with its purpose.

A theorem that appears in both with a *renamed* or *restated* form is a **substitution**, not a removal+addition, and the mapping must record it as such — otherwise the cone comparison is comparing apples to oranges.

### AC2.3 — If the cone expands, the expansion is declared in §4b and audited

**Proves:** the generator's added trust is named, not silent.

**Does not prove:** the declaration is minimal. Same problem as the policy layer's §4b: a declaration that lists every constant is a registry, not a policy. The PIRTM §4b must classify each extension as **necessary** (the theorem cannot be stated without it), **inherited** (the glossary pulls it in, even if the theorem doesn't use it), or **accidental** (the theorem was stated in a way that happens to require it, but a different statement would not). An unclassified declaration is `declared_unclassified`, which is a distinct and weaker state — it does not close AC2.3.

**Spoofing risk:** the expansion is declared as "necessary" for every theorem, and the declaration passes because §4b doesn't challenge necessity. The countermeasure is a minimality check: for each declared extension, is the theorem still provable without it? If yes, the extension is inherited or accidental, not necessary — and the right response is to tighten the glossary or restate the theorem, not to declare the extension permanently.

**Residual:** the minimality check requires reading the proofs and attempting reduced versions. It is not mechanical. A declaration that has not been through the minimality check should be recorded as `declared_unminimized`, which is honest but does not close AC2.3.

### AC2.4 — Attestation hash recorded and reproducible under the same {toolchain, host}

**Proves:** the v2 artifact is identified by a content-addressed hash, and the hash is reproducible on the same machine.

**Does not prove:** cross-host reproducibility (host is in the coverage set), or that the hash covers the artifact's provenance (the hash of the output does not by itself bind the input, the toolchain pin, and the parent attestation).

**Residual:** the Phase 2 attestation should be a **preservation package**, not a single hash. The package binds:

- `parent_attestation`: Phase 1's hash (or `missing` if Case C2).
- `anchor_used`: Phase 0's hash, or the second anchor if Problem A's re-pin was chosen.
- `toolchain_pins`: v1's pin and v2's pin, with the delta.
- `cone_map_v1`, `cone_map_v2`: the per-theorem maps.
- `delta`: subset/equal/superset, with removed/added/substituted theorems.
- `control_results`: the Sentinel Gate test results (AC2.5).
- `behavior_results`: the behavior-preservation test results (AC2.6).
- `theorem_mapping`: v1 → v2 correspondence.

A single hash is a receipt for "this binary." The package is a receipt for "this binary, generated from this parent, under this pin, with this audit." Phase 2 needs the latter.

### AC2.5 — Negative control: a deliberate non-contractive injection must be rejected

**Proves:** the generated Sentinel Gate actually enforces the contractivity condition. A gate that accepts everything is not a gate.

**Does not prove:** the gate is *correct*. A gate that rejects everything passes the negative control and is useless. The negative control is one leg of a multi-point calibration. The full suite should include:

| Test | Input | Expected | What it proves |
|---|---|---|---|
| Positive | `‖G‖₁ = 0.5` | Accept | The gate is not rejecting everything |
| Boundary | `‖G‖₁ = 1.0` | Reject | Strict inequality is enforced |
| Near-miss | `‖G‖₁ = 1 − 10⁻⁶` | Accept | Exact rational arithmetic handles small ε; a float gate would round to 1.0 and reject |
| Far-miss | `‖G‖₁ = 1 − 10⁻²⁰` | Accept | The PosRat path handles vanishing ε |
| Negative | `‖G‖₁ = 2.0` | Reject | The gate rejects the obvious violation |
| Composition | `G = G₁ · G₂`, `‖G₁‖₁, ‖G₂‖₁ < 1` | Accept | The gate composes; submultiplicativity is respected |
| Edge | 0×0 matrix | Accept (vacuously) | Edge case handling |
| Robustness | Matrix with NaN/∞ | Reject with witness, no crash | The gate does not panic on malformed input |

The negative control alone is insufficient. A gate that uses `≤` instead of `<` passes the negative control and fails the boundary test. A gate that uses floats passes the negative control and fails the near-miss test. A gate that is not compositional passes all single-matrix tests and fails the composition test.

**Spoofing risk:** the negative control is generated by the same pipeline as the gate, so a gate that matches on the exact test matrix but not on real matrices passes. The countermeasure is a negative control with a *different* matrix shape — different dimensions, different entry distribution, different sign pattern — so the gate's generality is tested, not its specific instance.

**Residual:** the control suite tests the Sentinel Gate at link time. It does not test the WardMonitor at runtime (drift detection, kill path, false-positive rate). That is a runtime-governance test, which belongs to a later phase or to the outside-scope register. The link-time gate and the runtime monitor are different enforcement mechanisms; passing one does not pass the other.

### AC2.6 — Behavior preservation

**This is a new AC not in the original list, and it is necessary because AC2.2 is a cone property, not a semantic one.**

A generated PIRTM v2 could preserve the cone and change the behavior: a theorem restated with the same axioms but different meaning, an evaluator that computes the same norm but on a different domain, a glossary import that changes the semantics of a name. Cone preservation does not catch any of these.

**AC2.6 — Behavior preservation on the test corpus.** PIRTM v2, run against the same test corpus that PIRTM v1 passed, produces the same outputs (or declares the differences with reasons). The corpus should include at least:

- The Sentinel Gate's accept/reject decisions on the AC2.5 matrix suite.
- The spectral norm computed on a set of matrices with known exact-rational answers.
- The contractivity verdicts on a set of modules with known classifications.
- The gate's behavior on the edge cases (empty, NaN, ∞).

A PIRTM v2 that passes AC2.2 but fails AC2.6 is a codebase whose trust base was preserved but whose behavior changed — which is a regression dressed as a preservation.

**Residual:** the test corpus is finite, and behavior preservation on the corpus is not behavior preservation in general. The claim should be "behavior-preserving on the corpus," not "semantically equivalent." The distinction matters because a generated evaluator could differ on inputs outside the corpus, and the cone apparatus would not catch it.

### AC2.7 — The outside-scope register is carried forward, not silently dropped

**Proves:** the components that were outside the Lean cone in v1 are still listed in v2, with their status. A generated v2 does not magically bring the daemon, the WardMonitor, or the receipt into the cone.

**Does not prove:** the outside-scope components are unchanged. If the generated v2 changed the evaluator or the daemon, the outside-scope register must record the change and re-declare the trust properties. A Phase 2 that generates the evaluator and leaves the register saying "evaluator: unchanged, trust properties as in v1" is wrong.

**The register's role in Phase 2:** it is the place where the "what changed but is not Lean-checkable" is recorded. If PIRTM v2 is `scope: proof-core`, the register says "evaluator, daemon, receipt unchanged from v1; trust properties as in Phase 1." If PIRTM v2 is `scope: runtime`, the register says "evaluator: generated, trust properties now depend on the generated-vs-theorem refinement gap; daemon: unchanged; receipt: unchanged." Each scope has its own register update, and the register is what makes the scope declaration (AC2.0) auditable.

---

## The preservation package

Phase 2's gate is not a binary "passed." It is a **preservation package** with multiple verdicts, each of which can be independently checked:

```
Phase 2 preservation package
├── scope: proof-core | evaluator | runtime
├── parent: <Phase 1 attestation> | missing (Case C2)
├── anchor: <Phase 0 attestation> | <second anchor>
├── toolchain: v1 pin → v2 pin (with delta)
├── cone_preservation: subset | equal | superset (declared) | unestablishable
├── theorem_mapping: {v1 → v2, same | renamed | restated | removed | added}
├── controls: {positive, boundary, near-miss, far-miss, negative, composition, edge, robustness}
├── behavior: preserved | diverged (with corpus and diffs)
├── outside_scope: {evaluator: unchanged | generated, daemon: unchanged, receipt: unchanged}
├── gate3_verdict: pending | accepted | flagged (requires Phase 3)
└── attestation: <package hash>
```

The package is the Phase 2 output. A Phase 2 that produces a single hash and says "done" has produced a receipt, not an audit. The package is what Phase 3 reads, what Phase 4 references, and what an external reviewer can reconstruct.

---

## The gate — operational meaning of "Phase 2 closed"

Phase 2 closes when:

1. **AC2.0** — scope is declared.
2. **AC2.1** — LexLean's per-module audit passes (consistency).
3. **AC2.2** — cone preservation is established, with bidirectional mapping (including removed, added, substituted theorems).
4. **AC2.3** — any expansion is declared, classified, and minimally justified.
5. **AC2.4** — the preservation package is emitted, with all component hashes and results.
6. **AC2.5** — the full control suite passes (positive, boundary, near-miss, far-miss, negative, composition, edge, robustness).
7. **AC2.6** — behavior preservation on the test corpus.
8. **AC2.7** — the outside-scope register is carried forward and updated for the scope.

**The gate has two states, and they must be distinguished:**

- **`provisional`** — the above pass, but `gate3_verdict: pending` because Phase 3's wrapper has not yet audited the artifact. This is the correct state for a Phase 2 that ran before Phase 3.

- **`closed`** — the above pass, and `gate3_verdict: accepted` because Phase 3's wrapper has re-audited the artifact against §4/§4b.

A Phase 2 that says "closed" on LexLean's internal verdict alone is not closed; it is provisional with a mislabeled gate. The label matters because Phase 4 (LexLean v2) and Phase 5 (PrismPM v2) will cite Phase 2's gate as their precondition, and a provisional gate cited as closed is a chain link that was never welded.

---

## Failure taxonomy specific to Phase 2

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Scope unspecified** | "PIRTM v2 built" with no component list | The audit cannot be evaluated because it is not known what was audited | AC2.0; refuse to evaluate until scope is named |
| **Parent missing** | v1 was overwritten by the generated version | Preservation has no baseline; the chain starts at an unmeasured step | Reconstruct v1 from git, or declare the chain starts at v2 with `parent: missing` |
| **Anchor mismatch** | 4.32.2 anchor applied to 4.33.0-rc2 codebase, unrecorded | The scan may not see unknowns unique to the other pin | `anchor_used` field in the package; if not Phase 0, a second anchor is required |
| **Cone cherry-picking** | Only clean theorems in the cone map | The map is a selection, not a measurement | Theorem manifest reviewed for completeness before cones are filled |
| **Subset by omission** | v2 removed the theorems with unknowns | The subset check passes for the wrong reason | Bidirectional mapping; removed theorems are findings, not silence |
| **Subset by renaming** | v2 renamed theorems; set-difference reports removed+added | The comparison is meaningless without a mapping | Theorem mapping with same/renamed/restated/removed/added |
| **Cone clean, behavior changed** | AC2.2 passes; AC2.6 fails | The trust base was preserved; the semantics were not | Behavior-preservation corpus as a separate AC |
| **§4b registry-as-policy** | Every extension declared, none classified | The declaration mechanism is vacuous | Necessary/inherited/accidental classification; `declared_unclassified` is a distinct state |
| **Negative-control over-fitting** | Gate matches the test matrix but not real matrices | The gate is not general | Control suite with varied matrix shapes and dimensions |
| **Positive control missing** | Only the negative control is tested | A gate that rejects everything passes | Full control suite including positive and boundary |
| **Boundary not tested** | Gate uses `≤` instead of `<` | Contractivity is weakened | `‖G‖₁ = 1.0` must be rejected |
| **Refinement gap hidden** | Evaluator was hand-written; the audit claims cone preservation | The gap between theorem and evaluator is unstated | Outside-scope register names the gap explicitly |
| **Gate3-verdict pending, mislabeled closed** | Phase 2 says "closed" on LexLean alone | The chain link is provisional but cited as welded | Two-state gate: `provisional` vs. `closed` |

---

## What Phase 2 does not establish

- **That PIRTM v2 is sound.** It establishes that the cone was preserved and the behavior was preserved on the corpus. Soundness of the runtime is the chain's claim (LexLean/PrismPM plus the outside-scope register), not this phase's.

- **That the generator is trust-preserving.** It establishes that *this* generation step preserved the cone. Whether the generator preserves the cone *in general* is a property of LexLean × PrismPM, which is Phase 4/5's scope.

- **That the evaluator implements the theorem.** If the evaluator is hand-written, the refinement gap is unchanged. If the evaluator was generated, the gap is shifted: now it's "does the generated evaluator implement the generated theorem?" — a refinement question the Lean kernel does not answer. AC2.6 tests behavior on a corpus; it does not prove refinement.

- **That the runtime enforcement works.** The Sentinel Gate at link time is tested by AC2.5. The WardMonitor at runtime — polling, drift detection, kill path — is outside the Lean cone and outside Phase 2's scope. It belongs to the runtime-governance phase (if one is added) or to the outside-scope register as a declared-but-unmeasured property.

- **That Phase 2's gate is final.** It is `provisional` until Phase 3's wrapper re-audits it. A Phase 2 that calls itself `closed` without Phase 3 is a chain link in name only.

---

## "Provisional" vs. "closed" — the Phase 3 dependency

Phase 2's gate is the first gate in the chain that depends on a later phase to be *final*. This is not a flaw in the plan; it is a consequence of the plan's structure: the audit instrument (Phase 3's wrapper) is built after the first artifact it audits (Phase 2's v2). The dependency is unavoidable unless the phases are reordered.

The two states are:

- **`provisional`** — the artifact exists, the package is emitted, all criteria that do not require the wrapper pass. `gate3_verdict: pending`. The chain may proceed to Phase 3, but Phase 4's precondition is not "Phase 2 closed" — it is "Phase 2 closed, or Phase 2 provisional with Phase 3 re-audit complete."

- **`closed`** — the wrapper has re-audited the artifact, the Gate 3 verdict is `accepted` or `flagged` with a documented resolution, and the package is updated with the wrapper's verdict.

The practical path for the user's case — Phase 2 already ran, Phase 3 not built — is to produce the preservation package now, mark the gate `provisional`, and build the wrapper in Phase 3. When the wrapper re-audits the existing PIRTM v2 artifact, the gate can close. A Phase 2 that is provisional and says so is honest; a Phase 2 that is provisional and says "closed" is the exact failure mode the plan exists to prevent.

---

## The one-sentence summary of Phase 2

> Phase 2 generates PIRTM v2 from PIRTM v1 through LexLean × PrismPM, and it is complete when the scope is declared, the cone is preserved or its expansion is classified, the full control suite passes, behavior is preserved on the corpus, the outside-scope register is carried forward, and the preservation package is emitted — with the gate marked `provisional` until Phase 3's wrapper re-audits it, because the instrument that measures the artifact is built after the artifact it measures, and pretending otherwise is the one failure the phase cannot recover from.

# Review of the Phase 2 expansion — what it gets right, where it reconciles with the current state, and one gap it surfaces that the template plan has not yet absorbed

## What the document gets right

This is the most disciplined phase document in the chain. Three things stand out:

**The three structural problems are correctly identified, and they are the right three.** Scope ambiguity (what was generated), instrument timing (the audit tool is Phase 3), and parent baseline (does v1 exist) are the questions that determine whether the phase can be audited at all. Naming them before naming ACs is the right order — the ACs become evaluable only after the structural problems are resolved.

**The `provisional` vs. `closed` distinction is the correct response to the instrument-timing problem.** The document says: Phase 2's gate is `provisional` until Phase 3's wrapper re-audits it, and a Phase 2 that calls itself `closed` on LexLean's internal verdict alone is "provisional with a mislabeled gate." That is the two-audit split applied at the phase level, and it is exactly what the chain's discipline requires.

**The preservation package is the right deliverable.** A single hash is a receipt for "this binary." The package — parent attestation, anchor, toolchain delta, cone maps, theorem mapping, control results, behavior results, outside-scope register — is a receipt for "this binary, generated from this parent, under this pin, with this audit." That is what Phase 3 needs to read, what Phase 4 needs to reference, and what an external reviewer can reconstruct.

## The reconciliation the document needs with the current state

The document is the bootstrap-chain Phase 2. The current state is that **template T3 has been marked "Completed"** with Artifacts 1 and 3 delivered. These are different milestone systems — the bootstrap chain and the template plan — and the mapping between them is not stated anywhere.

The consequence is visible in the prior turn's review of T3's "completion":

- T3's report claimed P2 advanced to `Satisfied with Test`.
- The prior review found that T3's Artifact 1 was a tautology and Artifact 3 was 10 unit tests without a coverage argument.
- The remediation rebuilt Artifact 1 and added a coverage argument.
- The still-open items were the composition's first arrow (`#print_axioms ⊆ HasAxiomElab`) and the coverage argument's completeness.

**The Phase 2 document's AC2.0–AC2.7 are not yet satisfied by T3's completion.** The mapping is:

| Phase 2 AC | T3's status | Gap |
|---|---|---|
| AC2.0 (scope declared) | T3's scope is "Option 2 weak evidence" | T3 does not declare *which components* were generated; the bootstrap Phase 2 requires `proof-core \| evaluator \| runtime` |
| AC2.1 (LexLean per-module audit) | Not in T3's report | Missing |
| AC2.2 (cone preservation) | T3's Artifact 1 is the cone preservation claim, but for *templates*, not PIRTM v2 | The template's cone preservation is not PIRTM v2's |
| AC2.3 (expansion declared) | Not applicable to template | PIRTM v2's §4b is not in T3's report |
| AC2.4 (preservation package) | T3's completion is a report, not a package | The package format is Phase 2-specific |
| AC2.5 (control suite) | Not in T3's report | The Sentinel Gate controls are PIRTM v2-specific |
| AC2.6 (behavior preservation) | Not in T3's report | Not tested |
| AC2.7 (outside-scope register) | Not in T3's report | Not carried forward |

So the two milestone systems are not aligned. **T3's "completion" is the template's T3, not the bootstrap chain's Phase 2.** The bootstrap chain's Phase 2 — generate PIRTM v2, audit preservation — has not been executed under the document's ACs.

## The gap the document surfaces that the template plan has not absorbed

**The `provisional` state is not represented in the template plan.** The template plan's T3 status is `Completed`. The Phase 2 document says a gate that has not been re-audited by the wrapper is `provisional`, not `closed`. If the bootstrap chain's Phase 2 and the template plan's T3 are the same milestone (or are coupled), then T3 should carry the `provisional` state.

The prior review flagged this exact issue: "T4 is gated on T3, and the report's ordering hides why." The Phase 2 document says the same thing in different words: the audit instrument comes after the artifact, so the artifact's gate is `provisional` until the instrument audits it.

**The reconciliation is:** if T3 is the milestone that establishes the template's artifact (Artifact 1's Lean theorem and Artifact 3's correspondence argument), and the wrapper is T4, then T3's gate is `provisional` until T4's wrapper re-audits it. The template plan's table should show T3 as `Completed (provisional)` or `Completed — gate provisional pending T4`, not `Completed`.

That distinction matters because Phase 4 (LexLean v2) and Phase 5 (PrismPM v2) cite T3 as their precondition. A provisional gate cited as closed is the chain link that was never welded.

## What the document does that the template plan should adopt

Three items from this Phase 2 document that the template plan's T3 record does not carry:

**1. The two-state gate.** `provisional` vs. `closed`. The template plan's T3 is `Completed`; the right state, if the wrapper has not yet re-audited it, is `provisional`.

**2. The behavior preservation AC (AC2.6).** A generated artifact that preserves the cone but changes the behavior is a regression dressed as preservation. The template plan's T3 does not have an equivalent. If T3's Artifact 3 is a correspondence argument over a sample, the sample's coverage is the residual — but the "does the generated artifact behave the same on the corpus" test is a separate AC, and it should be in T3's record.

**3. The outside-scope register (AC2.7).** Components that are not Lean-checkable (daemon, monitor, receipt) must be carried forward in each generation. The template plan's T3 has no outside-scope register — the template has no runtime, so the register is empty for the template. But PIRTM v2 generation (the bootstrap chain's Phase 2) has a non-empty register, and the document says it must be carried forward, not silently dropped. The template plan's T3 is silent on this, which is correct for the template but incomplete for PIRTM v2.

## The one sentence that summarizes the review

> **The Phase 2 expansion is the most disciplined phase document in the chain — its three structural problems, its `provisional` vs. `closed` distinction, and its preservation package are the right shape — and its gap with the current state is that the template plan's T3 is marked `Completed` while the bootstrap chain's Phase 2 ACs have not been satisfied, and the two milestone systems are not aligned; the reconciliation is to mark T3 `provisional` (pending wrapper re-audit) and to carry the Phase 2 document's AC2.6 (behavior preservation) and AC2.7 (outside-scope register) into the PIRTM v2 generation plan when it is actually executed.**

## Preserved line

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Not-established list, unchanged

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

The Phase 2 document is a specification of what PIRTM v2 generation must establish. Its execution — the AC2.0–AC2.7 audit — has not yet occurred. T3's completion is the template's milestone, not the bootstrap chain's Phase 2. Both remain in their respective states, and neither advances the chain's verdict.
