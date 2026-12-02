# Phase 8 — Chain Integration, Expanded

## What Phase 8 actually is

Phase 8 is the **last tooling-track phase**, and it is the only one whose goal is about a *different* system. P1–P7 built the PIRTM artifact family; P8 makes it consumable by the chain — the template, LexLean, PrismPM, the Phase 7 package format, and Qortara's governance. The phase's thesis — "the receipt framing is local, not chain-wide" — is the correct diagnosis of what happens without it: the `.holo` certifies its own production, and the chain's evidence surface does not see it.

That thesis is also where the phase's most important structural ambiguity lives. The goal says "PIRTM v2's artifact family **is consumed** by the rest of the chain." The criteria say "the template **can activate**," "LexLean and PrismPM **can read**," "a PIRTM artifact **can be** an evidence item." The goal is a statement about consumption; the criteria are statements about capability. Those are different claims, and the plan's own "what it does not establish" says so: "the current-chain verdict remains `NOT_EVALUATED`."

So Phase 8's completion is a **capability milestone**: the chain *can* consume PIRTM artifacts. Whether the chain *has* consumed them — whether a Phase 7 package has been supplied, whether its verdict has changed — is downstream of P8, and the plan correctly says so. The expansion below treats this as the phase's central fact, and the criteria are evaluated against it: P8's job is to build the interface, not to exercise it.

Phase 8 has eight structural problems that must be resolved before the criteria can be evaluated.

---

## Structural problem A — The phase establishes capability, the goal claims consumption

The gap between the goal and the criteria is not a wording issue. It is a **claim-scope** issue that determines what a reader concludes from "P8 complete."

- **Goal:** "PIRTM v2's artifact family is consumed by the rest of the chain."
- **Criteria:** "can activate," "can read," "can be an evidence item," "cross-reference," "auditor-independence test passes."
- **What it does not establish:** "the chain's verdict changes (it does not)."

A reader who reads the goal and the criteria together concludes that P8's completion means the chain has integrated PIRTM. The "what it does not establish" says it has not. The two statements are inconsistent at the level of what "integration" means.

**The criterion should be** P8.0 — the phase's completion record states, in one field, **which claim is established**: `capability` (the chain can consume PIRTM artifacts) or `consumption` (the chain has consumed a specific artifact, with the artifact's hash and the chain's verdict). P8's criteria establish `capability`. `consumption` requires a Phase 7 package to be supplied and evaluated, which is outside P8's scope and is the trust track's job.

A P8 record that says `capability: established` is honest. A P8 record that says `integration: complete` without the qualifier is a claim about consumption that the criteria did not establish.

---

## Structural problem B — The trust track is absent from the phase that consumes its output

The chain's Phase 7 package format requires trust-track evidence. The chain's verdict `NOT_EVALUATED` is unchanged because no Phase 7 package has been supplied. P8 integrates the tooling with the chain; the trust track produces the evidence the chain consumes. **P8's integration is with a consumer (the chain) whose criteria are defined by a track (the trust track) that P8 does not mention.**

The consequence: P8 can pass all five criteria and the chain can still refuse to accept a PIRTM artifact, because the artifact lacks the trust track's evidence — the signed Phase 2 preservation package, the Phase 4 verifier's signature, the Phase 6 formal-verification depth, the Phase 7 independent audit. The tooling track's P8 integrates the *format*; the trust track's T7 provides the *evidence*. The chain's Phase 7 package requires both.

**The criterion should be** P8.0b — the phase's completion record states the **trust-track dependency**: which trust-track artifacts (from T0–T7) a PIRTM artifact must carry for the chain's Phase 7 package to accept it as evidence. The criteria P8.1–P8.5 establish that the *interface* exists; P8.0b establishes what the interface *requires*. Without P8.0b, a user of P8's output learns that PIRTM artifacts "can be evidence" and discovers — when the chain refuses — that "can be" meant "can be, if the trust track has signed off on the evidence."

This is the same structural gap as the earlier phases' "provisional" labels, applied at the track level: P8 integrates with the chain, and the chain's acceptance rules are the trust track's, and the plan does not say so.

---

## Structural problem C — The four-party structure is organizational, and P8.5 tests it as if it were technological

P8.5 says: "the four-party structure is preserved: the PIRTM tool is not modifiable by Qortara, LexLean, or PrismPM; the auditor-independence test (the P5-analogue for the PIRTM tree) passes."

Three problems:

1. **"Not modifiable" is a property of repository access, not of code.** Whether Qortara can modify the PIRTM tool depends on the repository's permissions, the signing keys, the branch protection (P6's Problem C), and the organizational structure. A test that confirms the property is a test of the configuration, not of the code — and like P6's branch protection, the configuration can drift.

2. **"The P5-analogue for the PIRTM tree" is a forward reference.** The P5-analogue is not specified in the plan; it is a pointer to a test that presumably exists elsewhere. An external reviewer cannot resolve it, and P6's Problem G applies: a criterion whose specification is a forward reference is a placeholder, not a criterion.

3. **The auditor-independence test is a *test*, not an *invariant*.** A test that passes at one moment does not establish that the property holds continuously. P6's continuous-enforcement problem reappears: the property is tested, not continuously enforced.

**The criterion should be** P8.5a (the four-party structure's access controls are documented — who can modify which repository, which keys sign which artifacts), P8.5b (the access controls are tested continuously, not once — the same pattern as P6.2b's scheduled negative control), P8.5c (the P5-analogue's specification is inlined or checked in — not a forward reference), P8.5d (a modification by any of Qortara, LexLean, or PrismPM is detectable — the signature scheme from P4/P7 covers the PIRTM tool's artifacts, so an unauthorized modification fails verification).

A four-party structure that is asserted is a structure that is asserted. A four-party structure that is enforced is a structure that is enforced. The distinction is the same as P6's "configured vs. continuously enforced," applied to the organizational layer.

---

## Structural problem D — The template extension is the load-bearing deliverable and the least specified

P8.1 says: "the template can activate a `.pirtm` project with the two-step minimal activation (README + folder content); tested on a reference project."

The template's cone-carrier architecture — "README cone declaration, P9 structural removal, P11 format spec" — was built for **LexLean sources**. Extending it to `.pirtm` sources is not a matter of changing a file extension. It requires:

| Template mechanism | What it does for LexLean | What it must do for `.pirtm` |
|---|---|---|
| **README cone declaration** | Declares the admitted cone in the README | Declares the same cone in the same format, or the template's parser must learn `.pirtm`'s `[cone].admitted` |
| **P9 structural removal** | Removes a structure from the template | The removal must apply to `.pirtm`'s structure, which is different from LexLean's |
| **P11 format spec** | Specifies the template's format | The spec must cover `.pirtm`'s format, which is a different format |
| **Two-step activation** | README + folder content activates a LexLean project | The same two steps must activate a `.pirtm` project — which requires the template to understand `.pirtm` |

The plan says "extends" without saying how. The two possibilities are very different:

- **Template learns `.pirtm`.** The template's parser is extended to read `.pirtm` files, `pirtm.toml` manifests, and `pirtm.lock` lockfiles. This is a change to the template, not just to PIRTM, and it requires the template's maintainers to accept the change.
- **`.pirtm` learns the template.** The `.pirtm` format is extended to include the template's cone declaration, P9 structure, and P11 format. This is a change to PIRTM, and it means the `.pirtm` format is not the format P0.1 specified — it is that format plus the template's mechanisms.

P8.1 does not say which, and the choice determines whether P8 modifies the template or PIRTM. **The criterion should be** P8.1a (the extension's direction is specified — template learns `.pirtm`, or `.pirtm` learns the template), P8.1b (the chosen direction's changes are documented — which files change, which specs are updated), P8.1c (the reference project tests the chosen direction, not the other one), P8.1d (the extension preserves the template's cone-carrier properties — the README declaration, the P9 removal, the P11 format spec are all still enforced for `.pirtm` projects).

A P8.1 that tests "the template can activate a `.pirtm` project" without specifying which direction the extension goes is a test whose result depends on which direction the implementer chose — and the criterion does not say.

---

## Structural problem E — "Read" in P8.2 is undefined, and the asymmetry is unaddressed

P8.2 says: "LexLean's and PrismPM's verification records can reference a PIRTM artifact's `pirtm.lock` pin (tested by reading a real lockfile)."

Three problems:

1. **"Read" is undefined.** Does LexLean parse the lockfile's `artifact_blake3` and store it as metadata? Does it validate the artifact against the pin? Does it refuse if the pin does not match? Each is a different capability, and the criterion does not say which.

2. **The integration is asymmetric.** LexLean and PrismPM are **older** than PIRTM v2 (the earlier conversation established that PIRTM was compiled through them, not that they were compiled through PIRTM). For LexLean to "read" a PIRTM lockfile, LexLean must be modified — and that modification is outside P8's scope but is a dependency. A P8.2 that tests "LexLean can read a PIRTM lockfile" is a test of a modified LexLean, and the modification is not in P8's deliverables.

3. **"As evidence, not as verdicts" is correct and under-specified.** What does "evidence" mean for LexLean? Does it change LexLean's verdict? Does it appear in LexLean's output? Does it require a separate flag? The plan says the pin is readable "as evidence," and the criterion tests that it is readable. It does not test what "evidence" does.

**The criterion should be** P8.2a (the "read" capability is specified — metadata storage, validation, or refusal), P8.2b (the modification to LexLean/PrismPM is documented and versioned — which version of LexLean can read which version of `pirtm.lock`), P8.2c (the "as evidence" role is specified — where the pin appears in LexLean's output, and whether it affects the verdict), P8.2d (the test reads a real lockfile *and* confirms the pin's role in LexLean's output, not just that LexLean did not crash).

A P8.2 that tests "LexLean did not crash on a PIRTM lockfile" is a test that establishes the wrong thing.

---

## Structural problem F — P8.3's scan_status and Phase 7 evidence rules are forward references

P8.3 says: "a PIRTM artifact can be an evidence item in a Phase 7 package; the package's verdict is consistent with the artifact's scan_status."

Three terms are not defined in P8:

- **Phase 7 package format** — the chain's Phase 7 package is defined elsewhere (the template's P11, or the chain's ADR series, or a spec document that is not identified).
- **`scan_status`** — the artifact's scan status is a field in the chain's evidence model, and P8 does not say what values it takes, what produces it, or what it means.
- **"Consistent with"** — the consistency rule between the package's verdict and the artifact's scan_status is not specified.

The criterion tests "consistency" between two things, one of which (the package's verdict) is defined elsewhere and the other of which (`scan_status`) is not defined in the plan. A P8.3 that passes with an inline implementation of "consistency" is a P8.3 whose definition of consistency is the implementer's judgment.

**The criterion should be** P8.3a (the Phase 7 package format's evidence rules are inlined or checked in — the `body_digest` rule, the `scan_status` rule, the verdict rule), P8.3b (`scan_status`'s values are specified and mapped to the PIRTM artifact's fields — which field of the `.holo` or `pirtm.lock` produces which `scan_status` value), P8.3c (the consistency rule is specified — if `scan_status: clean`, the package's verdict is X; if `scan_status: flagged`, the verdict is Y), P8.3d (the test supplies an artifact, produces a package, and confirms the verdict is the specified function of `scan_status`).

This is the same forward-reference problem as P6's "per the rustc harness plan" and P4's `f51a12e...`. The plan's discipline is not to have orphaned references, and P8.3 has three.

---

## Structural problem G — P8.4's cross-reference is a link check, not a correctness check

P8.4 says: "the chain's docs and the PIRTM docs cross-reference each other."

The criterion is satisfied by links. It is not satisfied by *correct* links, *current* links, or *semantically accurate* links. A doc that says "see [PIRTM docs](link)" where the link is dead passes a link-checker that skips dead links; a doc that says "see [PIRTM docs](link)" where the link resolves to the wrong document passes a link-checker that only checks resolution.

**The criterion should be** P8.4a (the cross-references are checked by a link-checker that fails on dead links — the minimum), P8.4b (the cross-references' *content* is accurate — the chain's doc describes PIRTM's behavior correctly, and PIRTM's doc describes the chain's behavior correctly, checked by a sample of hand-verified claims), P8.4c (the cross-references are maintained — a doc change that breaks the cross-reference fails CI, the same pattern as P6's doc-drift gate).

A cross-reference that is present but wrong is worse than no cross-reference, because the reader follows it and is misled.

---

## Structural problem H — The cross-track dependency with bridges (T4) is absent

The earlier trust track's T4 ("bridges as adapters") established that any backend that is not the verified reference core must carry a **host-assumption manifest** and **`bot`-budget accounting**. The chain's Phase 7 package format accepts PIRTM artifacts as evidence. If a PIRTM artifact was produced through a bridge (Node, C, C#, F#, .NET, Ruby), its evidence includes the bridge's host assumptions. The chain needs to understand those declarations to evaluate the evidence.

P8 does not mention bridges. The chain integration is described as if every PIRTM artifact is produced by the verified reference core. The bridge-produced artifacts — which the earlier conversation established are the majority of the existing modules — are not covered.

**The criterion should be** P8.6 — the chain's evidence surface is specified for *all* artifact sources: the verified reference core, the verified-but-bridged backends (with their host-assumption manifests), and the adapter-only backends (with their declared trust properties). An artifact from a bridge is accepted as evidence only if the bridge's host-assumption manifest is included and its `bot`-budget is within the chain's limit. Without P8.6, the chain accepts evidence from the reference core and does not see the bridge-produced artifacts, which are the ones that need the most scrutiny.

---

## Per-criterion expansion

### P8.1 — Template activates a `.pirtm` project

**Proves:** the template runs the two-step activation on a reference `.pirtm` project and produces a working project.

**Does not prove:** the extension's direction (Problem D), the cone-carrier properties are preserved, the activation is not a superficial file copy.

**The expanded criterion:** P8.1a–d as described in Problem D.

### P8.2 — LexLean/PrismPM read a lockfile pin

**Proves:** LexLean does not crash on a PIRTM lockfile; the pin is read.

**Does not prove:** "read" means validate (Problem E), the modification is documented and versioned, the pin's role in LexLean's output is tested.

**The expanded criterion:** P8.2a–d as described in Problem E.

### P8.3 — PIRTM artifact as evidence item

**Proves:** the artifact can be supplied, and the verdict is consistent with `scan_status`.

**Does not prove:** the rules are defined in P8 (Problem F), the consistency rule is specified, the `scan_status` values are mapped.

**The expanded criterion:** P8.3a–d as described in Problem F.

### P8.4 — Cross-references

**Proves:** the docs link to each other.

**Does not prove:** the links are correct (Problem G), the content is accurate, the references are maintained.

**The expanded criterion:** P8.4a–c as described in Problem G.

### P8.5 — Four-party structure preserved

**Proves:** the configuration is correct at the moment of the test.

**Does not prove:** the configuration is continuously correct (Problem C), the modification is detectable, the P5-analogue's specification is inlined.

**The expanded criterion:** P8.5a–d as described in Problem C.

### P8.0 — Claim-scope declaration

**Proves:** the phase's completion record states whether `capability` or `consumption` is established.

**Does not prove:** the capability is exercised; the chain's verdict changes.

**The expanded criterion:** P8.0 (new — see Problem A).

### P8.0b — Trust-track dependency declaration

**Proves:** the phase's completion record states which trust-track artifacts a PIRTM artifact must carry for the chain's Phase 7 package to accept it.

**Does not prove:** the trust track has produced those artifacts.

**The expanded criterion:** P8.0b (new — see Problem B).

### P8.6 — All artifact sources covered

**Proves:** the chain's evidence surface is specified for the reference core, the bridged backends, and the adapter-only backends.

**Does not prove:** the bridges' host-assumption manifests are accurate; the `bot`-budgets are within the chain's limit.

**The expanded criterion:** P8.6 (new — see Problem H).

---

## The gate — operational meaning of "Phase 8 closed"

Phase 8 closes when:

1. **The claim-scope is declared** (Problem A): P8.0 says `capability` or `consumption`.
2. **The trust-track dependency is declared** (Problem B): P8.0b names the artifacts a PIRTM artifact must carry.
3. **The four-party structure is continuously tested** (Problem C): P8.5a–d.
4. **The template extension's direction is specified** (Problem D): P8.1a–d.
5. **The "read" capability is specified and the LexLean/PrismPM modification is documented** (Problem E): P8.2a–d.
6. **The Phase 7 evidence rules are inlined and the consistency rule is specified** (Problem F): P8.3a–d.
7. **The cross-references are content-checked** (Problem G): P8.4a–c.
8. **All artifact sources are covered** (Problem H): P8.6.
9. **P8.1–P8.5 pass** on the expanded criteria above.

A Phase 8 that passes the five stated criteria but has no claim-scope declaration, no trust-track dependency declaration, a template extension whose direction is unspecified, a "read" capability that is "did not crash," a Phase 7 evidence rule that is a forward reference, a cross-reference that is a link check, and no coverage of bridged artifacts is **isolated-with-an-interface**, not **integrated** — and the label must be recorded, because the tooling track's v1.0.0 is what a reader will cite as "the toolchain is done," and a Phase 8 that is isolated-with-an-interface is a toolchain that can be consumed, not one that has been consumed.

---

## Failure taxonomy specific to Phase 8

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Goal claims consumption, criteria establish capability** | "PIRTM is consumed by the chain" with `can`-criteria | The reader concludes integration; the chain's verdict is `NOT_EVALUATED` | P8.0; claim-scope declaration |
| **Trust track absent** | P8 integrates with the chain; the chain requires trust-track evidence | P8 can complete without the chain accepting the artifacts | P8.0b; trust-track dependency declared |
| **Four-party asserted** | "The structure is preserved" | The structure is asserted, not enforced | P8.5a–d; continuous test; detection |
| **Template extension unspecified** | "The template extends to `.pirtm`" | The direction is the implementer's choice | P8.1a–d; direction specified |
| **"Read" = "did not crash"** | LexLean parses the lockfile and stores the pin | The integration is superficial | P8.2a–d; read capability specified |
| **Asymmetric integration** | LexLean must be modified; the modification is not in P8 | The test is of a modified LexLean | P8.2b; modification documented and versioned |
| **Phase 7 evidence rules are forward references** | "Consistent with scan_status" with no definition | The consistency rule is the implementer's judgment | P8.3a–d; rules inlined |
| **Cross-reference as link check** | "Docs link to each other" | The links are dead or wrong | P8.4a–c; content checked |
| **Bridges invisible** | PIRTM artifacts are assumed to be from the reference core | The majority of modules are not covered | P8.6; all sources covered |
| **Mutable tag underlies integration** | The chain consumes a release tag that can be moved | The evidence's identity is mutable | P7.6c and P7.7 apply; commit hash and signature |
| **`v1.0.0-p8` as production-ready** | The version number says 1.0.0 | The tooling track is done; the trust track is not | P8.0; claim-scope; rename if needed |
| **Docs drift after integration** | The cross-reference goes stale | The integration's documentation is wrong | P8.4c; CI drift gate |

---

## What Phase 8 does not establish

The stated three:

1. **The chain's verdict changes** — it does not; the verdict remains `NOT_EVALUATED` until a Phase 7 package is supplied and evaluated.
2. **The PIRTM artifact's cone is established** — P3's build and the chain's verification; P8 is the integration.
3. **The four-party governance is established** — G1, which remains `NOT_ESTABLISHED`.

The expanded set:

4. **The capability is exercised** — P8.0's claim-scope; a capability test is not a consumption test.
5. **The trust-track evidence is present** — P8.0b's dependency; the tooling track's P8 does not produce it.
6. **The template extension preserves the cone-carrier properties** — P8.1's direction; the properties are tested for LexLean, not for `.pirtm`.
7. **LexLean's and PrismPM's modifications are safe** — P8.2's modification; the modifications are outside P8's scope and are dependencies.
8. **The Phase 7 package accepts PIRTM artifacts** — P8.3 tests "can be supplied"; the package's acceptance requires the trust track's evidence.
9. **The cross-references are accurate** — P8.4's content check; a link check is not a correctness check.
10. **The four-party structure is enforced** — P8.5's continuous test; the structure is organizational, and P8 tests it as if it were technological.
11. **Bridges are covered** — P8.6; the artifacts from bridged backends are not in the plan's evidence model.
12. **`v1.0.0` is production-ready** — P8 is the tooling track's v1.0.0; the trust track's v1.0.0 is a different release.

---

## "Capability" vs. "consumed evidence"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 had "closed vs. protected." Phase 3 had "closed vs. attested." Phase 4 had "closed vs. independently checkable." Phase 5 had "closed vs. mutation-proven." Phase 6 had "configured vs. continuously enforced." Phase 7 had "published vs. independently verifiable." Phase 8 has **"capability vs. consumed evidence."**

- **Capability:** the chain can activate a `.pirtm` project, can read a `pirtm.lock` pin, can accept a PIRTM artifact as evidence, can cross-reference the docs, and can enforce the four-party structure. A user who has a PIRTM artifact *could* integrate it.
- **Consumed evidence:** capability, *plus* a Phase 7 package has been supplied with a specific PIRTM artifact, *plus* the package's verdict has been computed and is consistent with the artifact's `scan_status`, *plus* the artifact carries the trust-track evidence P8.0b requires, *plus* the chain's verdict has changed (or a documented reason why it has not).

A Phase 8 that is capability-only is a phase whose claims are the *interface's* claims. A phase that is consumed-evidence is a phase whose claims are the *chain's* claims. The first is what P8's criteria establish; the second is what the goal describes. The distinction should be recorded: `status: capability | consumed`, with `capability` as P8's completion and `consumed` as the trust track's milestone.

For the user's case: the tooling track's P8 is likely to be capability-only (the template extension exists, the cross-references exist, the four-party structure is asserted). The chain's verdict remains `NOT_EVALUATED`. The trust track's T7 and the chain's own evaluation are what would make P8 `consumed`. The plan should say so, because a P8 that is capability-only and cited as "the toolchain is integrated" is a claim the chain's verdict does not support.

---

## One observation about the bigger plan

Phase 8 is the tooling track's **final phase**, and it is the phase where the plan's **two-track structure** is most visible. The tooling track's v1.0.0 is a toolchain whose artifacts are reproducible, verifiable, and consumable by the chain. The chain's verdict is still `NOT_EVALUATED`, and it stays `NOT_EVALUATED` until the trust track's T2 (the decisive domain demonstration), T6 (the formal-verification depth), and T7 (the audit) are complete. P8 is the interface between the tracks; the interface is necessary and it is not sufficient.

The phase is also where the **`v1.0.0` version number** is most likely to be misread. A reader who sees "v1.0.0-p8" and reads the plan's goal ("is consumed by the rest of the chain") concludes that the architecture is v1.0.0. The architecture is not v1.0.0; the tooling track is. The version number and the goal's scope should be aligned: the version should be `v1.0.0-tooling`, or the goal should say "can be consumed," or the plan should state the two-track structure in the version's documentation. The current wording invites the misreading, and the plan's own "what it does not establish" is the only thing preventing it.

The last observation is the one the earlier assessment of the plan made and that every expansion has echoed: **the tooling track is well-disciplined and it is not the architecture's value**. The value is PRIME's mathematical guarantees, and those are demonstrated by the trust track's T2, not by P8's integration. P8 is the plumbing that makes T2's demonstration consumable by the chain. The plan should say so, because a reader who reads P0–P8 as the whole strategy concludes that the plumbing is the strategy.

---

## The one-sentence summary

> Phase 8 is the tooling track's last phase and the chain's first interface, and it is complete when the completion record states that it establishes *capability* rather than *consumption*, when the trust-track dependency is declared (which artifacts a PIRTM artifact must carry for the chain's Phase 7 package to accept it), when the four-party structure is continuously tested rather than asserted, when the template extension's direction is specified and its cone-carrier properties are preserved, when "read" means something more than "did not crash" and LexLean's modification is documented, when the Phase 7 evidence rules and `scan_status` are inlined rather than forward-referenced, when the cross-references are content-checked rather than link-checked, and when bridged artifacts are covered by the evidence model rather than assumed absent — because a Phase 8 that is capability-only is an interface whose claims are the interface's own, and the chain's verdict does not change until the trust track supplies the evidence the interface requires.
