# Phase 0 — External Anchor, Expanded

## What "external" means

The anchor must be a fixed point that the chain cannot move. Three properties make it external:

- **External to generation.** It is not produced by anything downstream. Preflight is hand-written; §4 and §4b are hand-authored. Nothing in the PIRTM/LexLean/PrismPM chain can regenerate the anchor, because the anchor is what determines whether the chain is legitimate.
- **External to judgment.** The manifest is the judge, not the tools. LexLean's internal `ok` is a consistency claim, not a soundness claim. The anchor is what turns consistency into soundness by naming what's allowed.
- **External to the party running the experiment.** Reproducibility is what makes the anchor public. Anyone with the same pin can run the same probes and get the same cones. The attestation is a record of one such run, not a substitute for it — the anchor's authority comes from *being checkable*, not from being checked.

If any of the three fails, the anchor moves with the chain, and every downstream phase audits against a moving target.

## Per-criterion expansion

### AC0.1 — Preflight emits verbatim cones

**Proves:** the instrument works on the pin, and the cones are recorded as output rather than as summary.

**Does not prove:** the probe set is complete. The probes are hand-written, and a probe theorem that uses a construct avoiding a constant will under-measure that constant. The probe set is the *measurement device*, and its coverage is an assumption, not a theorem.

**Spoofing risks:** normalization ("it depends on `[propext, Quot.sound]`" without verbatim output), summarization (reporting "clean" without showing what was scanned), cherry-picking (running the clean probes, skipping the ones that would expose unknowns). The countermeasure is byte-identical verbatim output, archived, hash-stamped, with the raw log preserved.

**Residual:** a probe could be written in a way that avoids a constant the codebase actually uses. The example is `preflight_classical` returning `[Classical.choice]` — but if `preflight_classical_val` had been written with a decidability instance, the cone would be different. The probes measure what the probes exercise, not the environment in general.

**Pass condition:** verbatim output for every probe, archived under the attestation.

### AC0.2 — Negative controls reject

**Proves:** the scan fires on the constants it is looking for.

**Does not prove:** the scan doesn't over-fire. A scanner that rejects everything passes the negative controls and is useless. The negative controls are one leg of a three-point calibration:

| Leg | Test | What it proves |
|---|---|---|
| Measure | Preflight | The environment has the constants the policy names |
| Reject | TS-08 / TS-09 | The scan detects those constants on real modules |
| Accept | nat-add-zero, xRC1 with declared extension | The scan does not reject modules that should pass |

Without the accept leg, the scan could be `return reject` and pass AC0.2. Without the reject leg, the scan could be `return accept` and pass the accept leg. **The scan is calibrated only when all three fire correctly.**

**Spoofing risk:** negative controls constructed by the same party that built the scan. A scanner matching on the exact test string but not on real-world variants passes. The remedy is a negative control with a *different* macro shape or naming convention — one that exercises the pattern-match rule's generality, not just its specific instances.

**Residual:** the pattern `*.native_decide.ax_*` was derived from one observation on 4.32.2. A future pin could change the naming convention, and the negative control would still pass on the old naming while the new naming leaks.

### AC0.3 — §4 lists the empirical forbidden set with pattern rule

**Proves:** the policy is written down, not implicit.

**Does not prove:** the pattern rule is stable across pins or macro shapes. The 4.35 release note (`native_decide` no longer uses `Lean.ofReduceBool`) is the pin-specificity evidence. The pattern is a hypothesis about how the pin names its native-trust constants, and it is subject to the same drift as any other empirical fact.

**Residual:** the pattern could match unintended constants in a future pin. The scan should have an escape hatch: a pattern match that the tool doesn't recognize as a known native-trust form should escalate rather than reject silently. This distinguishes "reject for the right reason" from "reject because a pattern matched something we haven't seen before."

**Also under §4:** `Lean.trustCompiler` is `policy-only (unobservable_via_print_axioms)`. This is correctly noted, but it means the manifest's protection against compiler-trust expansion is not the scan — it is the policy "do not use `native_decide` in `\noaxioms` modules." The manifest should say so, and the runtime enforcement of that policy should be documented separately.

### AC0.4 — §4b mechanism defined

**Proves:** the escape valve exists. Modules can declare extensions; declarations are audited; `gate3_partial` is a distinct state from pass.

**Does not prove:** the declaration is nontrivial. A module can declare `policy: {axioms: [sorryAx]}` and pass LexLean's internal audit, and §4b would have to reject it — but if §4b accepts any declaration, the mechanism is vacuous.

**The real test (§4b non-vacuity):** a declared extension must itself be audited. `gate3_partial` is a flag, not a pass. A declaration of `[sorryAx]` should fail §4b; a declaration of `[propext, Quot.sound, Classical.choice]` (the xRC1 case) should trigger audit — what is the extension for, is it the minimal one, is the module PA-encodable without it. The residual risk is that `gate3_partial` becomes a customary state rather than an alert.

**This is where the architecture is most vulnerable.** The escape valve is what makes the system honest (not everything must be PA-clean), and it is what can turn measurement into ceremony (everything gets declared, nothing gets examined). The distinguishing feature is whether declarations are *challenged* — whether a declaration that isn't minimal for the theorem is rejected.

**Current state:** TS-08 and TS-09 exercise the rejection path for undeclared constants. They do not exercise the challenge path for over-declared extensions. That test is Phase 3 territory, but it is a Phase 0 concern because §4b's meaning is established here.

### AC0.5 — Content-addressed, reproducible

**Proves:** the anchor is a specific artifact, not a description. The attestation `977e3bfb…` identifies *this* preflight run.

**Does not prove:** cross-host reproducibility. The coverage set `{build_manifest, declarations, oleans, processes, host, toolchain}` includes `host`. Reproducibility is per-host. A second party on a different machine will get a different hash, even with the same toolchain and inputs.

**Residual risk 1 — silent pin drift.** If the pin is a nightly tag and the tag moves, the attestation would still reproduce on the new pin and the change would be invisible. The coverage set should include the *git SHA* of the Lean binary, not just `v4.32.2`. Same for LexLean and PrismPM — the binary hash `f943d51f…` is the right shape; it should be in the coverage set.

**Residual risk 2 — same-party verification.** The attestation is a record of one party's run. It is authoritative only if a second party can reproduce it. Until at least one independent reproduction exists, the anchor is *checkable*, not *checked*.

**Pass condition:** the attestation is published, the coverage set is explicit, the host-dependence is documented, and at least one independent reproduction is recorded (or the reason it cannot be is stated).

## The gate — operational meaning of "frozen"

"Frozen" means:

- **Every later phase references this exact artifact.** Phase 1, 2, 3, 4, 5, 6 all cite `977e3bfb…` as the anchor. If a later phase needs a different anchor, that's a new Phase 0 with a new attestation, not an in-place edit.
- **The allowed mutation is additive only.** New constants can be added to §4 when discovered. This is itself an audit event — the addition should be recorded with the discovery that produced it (which module, which probe, which pin), so the manifest has a git history, not just a state.
- **The forbidden mutation is in-place editing.** Reordering §4, changing pattern rules, removing constants — these are breaking changes that require a new Phase 0.

## Failure taxonomy (beyond the one stated)

The stated failure is "preflight output changes without a pin change." There are four more failure classes:

1. **Silent pin drift.** Pin changes, output happens to be the same, change goes unrecorded. Looks like no change; is an undocumented pin move. *(Countermeasure: git SHA in coverage set.)*
2. **Probe under-coverage.** The probe set is incomplete for some constant, and no later phase discovers it because no later phase tests for it. *(Countermeasure: probe set reviewed at each Phase 0; missing probes added as new ACs.)*
3. **Negative-control over-fitting.** The scan matches test strings but not real-world variants. *(Countermeasure: negative control with a different macro shape.)*
4. **§4b ceremonialization.** `gate3_partial` becomes the customary state; declarations are accepted without challenge. *(Countermeasure: declarations must be minimal-for-the-theorem, and over-declaration must be rejected.)*
5. **Anchor-by-attestation.** The attestation is cited as if it were the check; independent reproduction is never attempted. *(Countermeasure: at least one independent run recorded, or the inability to do so is documented.)*

## What Phase 0 does not establish

- **Probe-set completeness.** It measures what the probes exercise, not the environment in general.
- **Non-Lean-layer trust.** The daemon, WardMonitor, receipt, ZK system, and signing keys are not in the anchor. They are Phase 1's outside-scope register, and they are not Lean-cone-checkable.
- **Encoding-gap boundary.** Phase 0 measures the Lean layer. Whether PIRTM's admissibility conditions can be *encoded* in LexLean is Phase 2+.
- **Wrapper correctness.** The manifest is the specification; the wrapper (Phase 3) is the executor. Phase 0 defines what the wrapper must implement; it does not implement it.
- **Independence of the check.** One party's attestation is not an independent reproduction. The anchor is *checkable* by anyone; it is *checked* by the party who ran it, and that distinction is Phase 0's residual.

## "Substantially complete" — what the qualifier means

The ACs pass, the artifact exists at a known path, the attestation is published, the probes and negative controls are reproducible from the artifact alone. "Substantially" marks three open items:

1. **No independent reproduction is recorded.** The anchor is checkable but not yet checked by a second party.
2. **§4b non-vacuity is not demonstrated.** The rejection path is tested (TS-08/TS-09); the challenge path is not. This is Phase 3 territory, but its scope should be defined here.
3. **Negative-control over-fitting is not tested.** TS-08 and TS-09 use the exact constants the scan was built to detect. A control with a *different* `native_decide` invocation shape would test the pattern rule's generality rather than its specific instances.

These three do not block Phase 1 from proceeding. They do mean Phase 0 is frozen in the sense that its artifact is stable, not in the sense that it has been fully witnessed. That distinction should be preserved through the chain: every phase that cites the anchor should say whether it is referencing a *checked* anchor or a *checkable* one.
