# Phase 3 — Manifest Wrapper, Expanded

## What Phase 3 is, and why it exists

Phase 3 is the answer to "LexLean and PrismPM reject blind." The tools have their own internal notion of acceptable axioms — LexLean checks `observed == declared`, PrismPM checks its own pipeline policy — but neither reads the manifest. When a module declares `[propext, Quot.sound, Classical.choice]` as an extension, LexLean's audit returns `ok` because observed matches declared. The manifest's judgment — that this is `gate3_partial`, not `certified` — is not applied by either tool.

Phase 3 builds the executor: a **Gate 3 Scanner** that reads LexLean's output, applies the manifest's §4 and §4b, and emits a verdict that is *separate* from LexLean's. The two verdicts are the two-audit architecture made operational:

| Audit | Question | When | Output |
|---|---|---|---|
| LexLean internal | `observed == declared`? | Per module, during compilation | `ok` / `fail` |
| Gate 3 Scanner | `declared ⊆ allowed` AND `observed ⊆ allowed`? | Post-compilation, against manifest | `certified` / `gate3_partial` / `rejected` / `unknown_escalated` |

The wrapper does not modify LexLean. It reads its output. The point is not to make LexLean smarter; it is to give the manifest an executor without forking the tools.

## The ordering problem Phase 3 must solve before it solves anything else

Phase 2's audit needs the wrapper. Phase 3 builds the wrapper. That is a circular dependency, and it must be resolved explicitly before the rest of Phase 3 is meaningful.

The resolution is to split Phase 3 into two sub-phases that are not in the stated order:

- **Phase 3a — build and validate the wrapper against existing modules.** nat-add-zero, xRC1, TS-08, TS-09 exist. The wrapper can be built and tested against them without PIRTM v2 existing. This is where the wrapper's correctness is established.
- **Phase 3b — apply the wrapper to PIRTM v2.** This is Phase 2's audit, performed with the validated instrument from 3a.

In the chain's actual order, **3a precedes Phase 2, and 3b is Phase 2's completion.** The numbering is nominal; the staging is real. If the wrapper is built after Phase 2's audit was performed by LexLean alone, Phase 2 is `provisional` until 3b re-audits it.

## The five structural problems Phase 3 surfaces

### Problem A — Metadata dependency: what does the wrapper need to read?

The wrapper's correctness depends on a **structured output contract** from LexLean. If LexLean emits a human-readable audit line (`'X' depends on axioms: [propext, ...]`), the wrapper parses prose, and prose parsing is fragile. If LexLean emits a structured JSON audit record (which the reports show it does — `LexLeanAudit...Scales.process.json`), the wrapper reads structure, and structure parsing is robust.

The wrapper's **input surface** should be declared as a first-class artifact:

- **Observed cone:** from LexLean's structured audit output.
- **Declared policy:** from the same output, or from the module's `.lex.tex` header (the `policy: {axioms: [...]}` block).
- **Declared extension (§4b):** from the module's `.lex.tex` if the declaration is in source, or from a separate manifest file if it is external.
- **Theorem name:** from the audit output.
- **Module identity and hash:** from the audit output or the build manifest.

If any of these is not structurally available, the wrapper has to parse source, and source parsing becomes the wrapper's trust anchor — a fragile one.

**Failure mode:** the wrapper reads source via regex, LexLean changes its source format between versions, the wrapper silently fails to find the declaration, and the module is classified as `no_declaration` rather than `declared`. The classification is wrong for a mechanical reason, and the error looks like a finding.

### Problem B — Enforcement point: where does the verdict apply?

A wrapper that emits `gate3_partial` but does not prevent consumption is a **report**, not a **gate**. The verdict has to be enforced at a named point, and there are three candidates:

| Enforcement point | What it prevents | What it doesn't prevent |
|---|---|---|
| **CLI** | A user running `lexlean build` sees the verdict and decides | A user who ignores the verdict; an automated pipeline that doesn't check |
| **PrismPM build** | A module with `gate3_partial` cannot be packaged into an artifact | A module that bypasses PrismPM |
| **Federation boundary** | A packaged artifact with a `gate3_partial` core cannot be consumed across pins | An artifact consumed within the same pin |

The right answer is **all three, layered**:

- The CLI reports the verdict (visibility).
- PrismPM refuses to package `rejected` modules, and tags `gate3_partial` artifacts with a provenance record (default-deny for hard failures, tag-and-continue for partial).
- The federation boundary refuses cross-pin consumption of `gate3_partial` artifacts without re-check (Phase 7's protocol).

**Failure mode:** the wrapper reports `gate3_partial` and PrismPM packages it, and the artifact ships with no provenance of the partial state. The consumer receives a `gate3_partial` artifact that looks identical to a `certified` one. Enforcement exists in the report but not in the pipeline.

### Problem C — The wrapper is a new trust anchor

The wrapper is not generated, not proved, and not part of the Lean kernel. It is a script — Python, or Rust, or whatever reads the audit JSON. It becomes part of the Trusted Computing Base.

This is legitimate, but it must be **declared**, the same way Phase 1 declared the outside-scope register. The wrapper's trust declaration should state:

- **What the wrapper depends on:** the audit output format (structured JSON), the manifest (§4/§4b text), the module metadata format.
- **What could make it wrong:** a malformed audit output silently parsed, an unrecognized constant not in §4 classified as `unknown` instead of `escalated`, a §4b declaration with a non-minimal extension accepted as `gate3_partial`.
- **What evidence exists:** the classification table passing all known modules, the negative controls firing, the pattern match tested with variants and lookalikes.
- **What it does not cover:** the daemon, the runtime, the receipt — the wrapper audits Lean theorems, not runtime behavior.

The wrapper is **Phase 1's register's peer**: the runtime layer declared what it could not prove; the wrapper declares what it can and cannot do. Both are non-Lean artifacts that must be named.

**Failure mode:** the wrapper becomes the only check. LexLean's internal audit is bypassed or ignored because "the wrapper says it's fine." The two-audit architecture collapses to one audit, and the one audit has no proof that it is correct. The rule is: **LexLean's `ok` is necessary and insufficient; the wrapper's `certified` is necessary and insufficient; both must be present.**

### Problem D — Testing the tester

If the wrapper is the instrument, what validates the wrapper? The answer is a three-part test that does not require a second wrapper:

- **Known-good modules pass.** nat-add-zero (`certified`), xRC1 (`gate3_partial`, declared extension), TextRequest (`gate3_partial`, declared extension). These are modules whose correct verdict is known from the manifest's own rules.
- **Known-bad modules fail.** TS-08 (`rejected`, `*.native_decide.ax_*`), TS-09 (`rejected`, `sorryAx`). These are modules whose correct verdict is known from the manifest's forbidden list.
- **Differential test against LexLean.** For each test module, `LexLean_ok ∧ scanner_certified` or `LexLean_ok ∧ scanner_gate3_partial` should be *consistent*. If LexLean says `fail` and the scanner says `certified`, one of them is wrong.

This is a bounded validation, not a proof of correctness. The wrapper can be wrong on modules the test suite does not cover. That is why the wrapper's trust declaration (Problem C) lists its assumptions — the validation establishes confidence, not certainty.

### Problem E — Classification requires knowing what a constant means in context

`Classical.choice` in a module with `policy: {"kind": "none"}` is a violation. `Classical.choice` in a module with `policy: {"kind": "allow", "axioms": ["Classical.choice"]}` is a declared extension. The wrapper must know *which regime applies* to the module.

The regimes are:

- **`\noaxioms`** — the module is asserting it is PA-encodable; any §4-forbidden constant in the observed cone is a hard failure.
- **`allow` with declared axioms** — the module is declaring its extension; the wrapper checks `declared ⊆ §4b-allowed-for-this-module-kind` and `observed == declared`.
- **`allow` without declared axioms** — ambiguous; either a misconfigured module or a module in a regime not yet defined. Should be classified `config_incomplete`, not `certified`.

The regime is read from the module's declared policy (the `policy: {kind: ...}` block). If LexLean does not expose `kind` in its structured output, the wrapper must read the `.lex.tex` source. This is Problem A, now with a specific field.

**Failure mode:** the wrapper treats every module as `\noaxioms` regardless of its declared kind. Then xRC1, which declares `allow` with extensions, is classified as `rejected` rather than `gate3_partial`. The classification is wrong, and it is wrong in the direction of over-rejection — which is safer than under-rejection but corrupts the audit's usefulness.

## Per-criterion expansion

### AC3.0 — Wrapper declared as TCB

**What it requires:**
- Wrapper source published at a known path, hash-stamped.
- Wrapper's input surface documented (what fields it reads, from which files).
- Wrapper's trust declaration written: depends-on, could-be-wrong, evidence, does-not-cover.
- Wrapper's version pinned; downstream phases reference the version.

**What it proves:** the wrapper is a declared trust anchor, not a silent one.

**What it does not prove:** the wrapper is correct. That is AC3.1–3.6.

**Failure:** a wrapper used downstream without a published hash is an unnamed trust anchor. Its behavior on edge cases is invisible, and its errors propagate as facts.

### AC3.1 — Classification correctness on known modules

**What it requires:** the wrapper produces the expected verdict for each of the test modules:

| Module | Expected LexLean | Expected scanner | Regime |
|---|---|---|---|
| `nat-add-zero` (Main.add_zero) | `ok` | `certified` | `\noaxioms`, cone `[]` |
| `xRC1` (Scales.xRC1) | `ok` | `gate3_partial` | `allow` with `[propext, Quot.sound, Classical.choice]` |
| `TextRequest` (dispatch) | `ok` | `gate3_partial` | `allow` with classical extension |
| TS-08 (negative control native) | `fail` or `ok` with native_decide in cone | `rejected` | `\noaxioms`, cone contains `*.native_decide.ax_*` |
| TS-09 (negative control sorry) | `fail` or `ok` with sorryAx in cone | `rejected` | `\noaxioms`, cone contains `sorryAx` |

**What it proves:** the wrapper implements the manifest correctly on the tested set.

**What it does not prove:** the wrapper generalizes to modules not in the test set. This is a bounded validation.

**Spoofing risk:** the test set is constructed by the wrapper's author, who can choose test cases that pass. Countermeasure: the test set should include cases that *distinguish* the wrapper from a simpler alternative — e.g., a module that is `LexLean ok` but should be `scanner rejected` (because declared policy is `[sorryAx]`), which the simpler "return LexLean's verdict" implementation would get wrong.

### AC3.2 — Negative controls with witness

**What it requires:** for TS-08 and TS-09, the wrapper emits a witness containing the matched constant, the module name, the regime, and the expected vs. observed classification.

**What it proves:** the wrapper rejects for the right reason, not by accident.

**Spoofing risk:** the wrapper rejects everything and passes the negative controls. The positive tests (AC3.1) catch this — nat-add-zero must be `certified`, not `rejected`.

### AC3.3 — Determinism

**What it requires:** repeated runs on the same input produce byte-identical witnesses. Attestation of the wrapper's run is content-addressed and reproducible under the same `{wrapper_version, host, input_hashes}`.

**What it proves:** the wrapper's verdict is a function of its input, not of its run.

**Failure:** a wrapper that normalizes output differently on different runs (ordering, whitespace, floating-point formatting) makes cross-run comparison impossible, and the preservation package (Phase 2's AC2.4) becomes non-reproducible.

### AC3.4 — Independence from LexLean's verdict

**What it requires:** the wrapper records both verdicts separately (LexLean internal, scanner). A module that is `LexLean ok` and `scanner gate3_partial` is a valid record; a report with a single verdict is incomplete.

**What it proves:** the two-audit architecture is preserved. The wrapper does not collapse LexLean's verdict into its own.

**Failure mode:** the wrapper treats LexLean's `ok` as a sufficient condition and only checks for §4b declarations on LexLean `fail` modules. This inverts the logic — the wrapper's job is to check the `ok` modules against the manifest, not to double-check the `fail` modules.

### AC3.5 — No modification of LexLean

**What it requires:** the wrapper is a post-processor. It does not patch LexLean, fork it, or wrap it in a way that changes its behavior. Its input is the audit output; its output is the scanner verdict.

**What it proves:** the wrapper is auditable independently of LexLean. A bug in the wrapper does not affect LexLean's behavior, and a bug in LexLean does not affect the wrapper's reading — except through the audit output.

**Failure mode:** the wrapper is built as a LexLean plugin (via `rustc_interface`-style hooks) rather than a post-processor. The plugin's behavior is now entangled with LexLean's build, and a LexLean upgrade can silently change the plugin's behavior. This is the "perma-nightly" problem one level down.

### AC3.6 — §4b non-vacuity test

This is the one the manifest's AC3 list does not name, and it is the most important.

**What it requires:** three test cases that distinguish non-vacuous §4b from vacuous §4b:

| Test | Declaration | Expected scanner | What it proves |
|---|---|---|---|
| **Over-broad declaration** | `[sorryAx, propext, Quot.sound, Classical.choice]` | `rejected` (declared extension contains a §4-forbidden constant) | §4b cannot be a bypass |
| **Non-minimal declaration** | `[propext, Quot.sound]` for a theorem whose cone is `[Quot.sound]` | `gate3_partial` with `over_declared` flag | §4b is audited, not just accepted |
| **Under-declaration** | `[Quot.sound]` for a theorem whose cone is `[propext, Quot.sound]` | `rejected` (observed ⊄ declared) — but this is a LexLean failure, not a scanner failure; the scanner should note it | The scanner is not a substitute for LexLean's internal audit |

The first two are the scanner's tests. The third is a cross-check that the scanner does not paper over a LexLean failure.

**What it proves:** §4b is a filter, not a rubber stamp.

**Failure:** if the scanner accepts over-broad declarations, §4b is ceremonial. A module that declares "everything forbidden" and passes is the end of the manifest's usefulness.

### AC3.7 — Unknown constant escalation

**What it requires:** a constant that is neither in §4 nor in the module's declared §4b extension is classified `unknown_escalated`, with the constant named in the witness. It is not `certified` (it may be safe) and not `rejected` (it may be a new §4 entry needed).

**What it proves:** the scanner does not silently accept unknowns, and does not silently reject them either. It surfaces them for the manifest to incorporate.

**Failure:** a scanner that treats unknowns as `rejected` is safer than one that treats them as `certified`, but both are wrong. The correct behavior is escalation, and the escalation must be visible.

**Spoofing risk:** the scanner is looking for the 4.32.2 §4 set, but the module was built under 4.33.0-rc2, and a constant unique to 4.33.0-rc2 is not in §4. The scanner classifies it as `unknown_escalated`, which is correct — but if the escalation is ignored (the finding is not acted on), the unknown persists through the chain.

### AC3.8 — Pattern stability

**What it requires:**
- **Variant name test:** a `native_decide` invocation with a different theorem name emits a pattern-matching constant (`X._native.native_decide.ax_2_3`). The scanner matches.
- **Lookalike test:** a user theorem named `foo_native_decide_ax_1` (which is not a real trust axiom) is not matched. The scanner distinguishes.
- **Missing-constant test:** a module that should have a native constant but doesn't (e.g., `by decide` instead of `by native_decide`) is `certified`, not `rejected`.

**What it proves:** the pattern is not over-fit to the specific test instance and not under-fit to the general class.

**Failure:** the pattern `*.native_decide.ax_*` matches `foo_native_decide.ax_bar` in a user theorem name. This is unlikely but possible; the scanner should require the pattern to appear in the context of the `native_decide` tactic (which the audit output records), not just in any string.

### AC3.9 — Enforcement point declared

**What it requires:** the wrapper's verdict is enforced at a named point. The report specifies which of CLI / PrismPM build / federation boundary is the gate, and what happens at each.

**What it proves:** the wrapper is a gate, not a report.

**Failure:** the wrapper is a report with no enforcement. Every module passes through; `rejected` modules are packaged anyway. The verdict is visible but not effective.

## The gate — operational meaning of "closed"

Phase 3 (specifically 3a, the wrapper's validation) closes when:

- **The wrapper is declared as a trust anchor** (AC3.0), with published source, hash, input surface, and trust declaration.
- **The classification table passes** for all test modules (AC3.1), including the §4b non-vacuity tests (AC3.6).
- **The negative controls fire with witnesses** (AC3.2).
- **Determinism holds** (AC3.3).
- **Both verdicts are recorded separately** (AC3.4).
- **The wrapper is a post-processor, not a plugin** (AC3.5).
- **Unknowns are escalated, not silently resolved** (AC3.7).
- **Pattern stability is tested** with variant and lookalike (AC3.8).
- **Enforcement is at a named point** (AC3.9).

Phase 3b (applying the wrapper to PIRTM v2) closes when Phase 2's AC2.1–AC2.6 pass under the wrapper's verdict, and Phase 2 is relabeled from `provisional` to `closed, wrapped`.

## Failure taxonomy specific to Phase 3

1. **Metadata dependency unresolved.** LexLean's audit output does not structurally expose the declared policy or regime, and the wrapper parses source. Fragile; a source format change breaks the wrapper silently. *(Countermeasure: declare the input surface as a first-class contract; if LexLean must be modified to expose the fields, that's a Phase 3 sub-task, not a workaround.)*
2. **Advisory-only wrapper.** Verdicts are emitted but not enforced; `rejected` modules are packaged anyway. *(Countermeasure: AC3.9, named enforcement point.)*
3. **Wrapper as sole check.** LexLean's internal `ok` is ignored because "the scanner said certified." The two-audit architecture collapses. *(Countermeasure: AC3.4, both verdicts recorded.)*
4. **Over-broad declaration accepted.** A module declares `[sorryAx, ...]` and passes as `gate3_partial`. *(Countermeasure: AC3.6, §4b non-vacuity test.)*
5. **Pattern over-fit.** The scanner matches `native_decide.ax_1_1` specifically, not the class. A future pin changes the naming and the scanner is silent. *(Countermeasure: AC3.8, variant test.)*
6. **Pattern under-fit.** The scanner matches `foo_native_decide.ax_bar` in a user theorem name, producing a false positive. *(Countermeasure: AC3.8, lookalike test.)*
7. **Wrapper becomes perma-fragile.** It is built as a plugin, coupled to LexLean internals, and every LexLean upgrade risks breaking it. *(Countermeasure: AC3.5, post-processor architecture.)*
8. **Unknown silently absorbed.** An unknown constant is classified as `certified` because it was not recognized as forbidden. *(Countermeasure: AC3.7, escalation.)*
9. **Wrapper's trust declaration is empty.** The wrapper is published but its assumptions are not stated, so downstream phases treat it as unconditional. *(Countermeasure: AC3.0, trust declaration.)*
10. **Wrapper's verdict over-read.** A module classified `certified` by the scanner is treated as "runtime-sound" even though the wrapper audits Lean theorems, not the daemon. *(Countermeasure: AC3.0 trust declaration names `does_not_cover`.)*

## What Phase 3 does not establish

- **That PIRTM v2 is preserved.** That is Phase 2's claim, and Phase 3 only provides the instrument that audits it. A closed Phase 3 does not close Phase 2.
- **That the manifest is complete.** The scanner applies the manifest's rules; if a rule is missing (e.g., a constant that should be forbidden but isn't listed), the scanner accepts it. The manifest's completeness is a Phase 0 claim, and the scanner inherits its gaps.
- **That the wrapper is correct.** The wrapper is tested against known modules; it is not proved. Its correctness on modules outside the test set is an assumption, and it is declared as one.
- **That the runtime is sound.** The daemon, WardMonitor, and receipt remain outside scope. The wrapper audits Lean; the runtime's trust properties are Phase 1's register.
- **That the chain is audited.** The wrapper is the instrument for Phases 2, 4, and 5. A bug in the wrapper propagates to every downstream preservation claim. This is why the wrapper's version must be pinned and cited in each downstream phase.

## "Closed," "witnessed," and "enforced"

Three states Phase 3 can be in, and the difference matters:

- **Closed:** the wrapper exists, passes its tests, and is declared. The verdict is emitted.
- **Witnessed:** an independent party has run the wrapper on the same inputs and reproduced the verdicts. Like Phase 0's "checked vs. checkable," this is the external confirmation.
- **Enforced:** the verdict is acted on at a named point. A `rejected` module cannot be packaged; a `gate3_partial` artifact is tagged in its provenance.

A Phase 3 that is closed and witnessed but not enforced is an instrument that measures but does not govern. A Phase 3 that is enforced but not witnessed is a gate whose verdict is trusted but not independently checked. The manifest's own standard — trust measured, not claimed — requires all three.

**The single most important thing Phase 3 can get wrong:** building a wrapper that is correct on the test set and wrong on the class. The test set is bounded; the class is not. The wrapper's trust declaration is what acknowledges this gap, and the pattern-stability test (AC3.8) is what narrows it. But no test set makes the wrapper proved, and the chain's downstream phases must carry the wrapper's assumptions as their own.
