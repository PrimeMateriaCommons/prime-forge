# Phase 6 — CI/CD Integration, Expanded

## What Phase 6 actually is

Phase 6 is the phase that turns every prior phase's criteria into **enforced gates**. P1–P5 produced artifacts and tests; P6 makes a PR that violates them unmergeable. The phase's thesis — "tests exist but do not gate; docs drift; discipline is a convention, not a property" — is the correct diagnosis of what happens without it.

But the phase's stated goal hides a structural issue that every prior expansion has surfaced and that P6 is the first phase where it becomes load-bearing: **P6 gates on P1–P5, and P1–P5 are provisional.** A CI job that runs `cargo test` is a job that gates on whatever the tests happen to assert, which — per P5's expansion — may be the implementation's self-agreement rather than an independent oracle. A CI job that runs `pirtm verify` is a job that gates on whatever P4's verifier establishes, which — per P4's expansion — may be file consistency rather than authenticity. The gate is only as strong as the criterion it enforces, and P6's job list is a list of *commands*, not a list of *properties*.

That is not a criticism of P6's design; it is a description of where the phase sits. P6's job is to make the toolchain's claims *enforced*. It cannot make them *true*. The plan needs to say so, and the criteria need to distinguish "the check is configured" from "the check establishes what it is supposed to establish."

Phase 6 has eight structural problems that must be resolved before the criteria can be evaluated.

---

## Structural problem A — The gates gate on provisional phases, and the plan does not say so

P1–P5's expansions (this conversation) added criteria that the stated plans do not include: P1's stale-vs-malformed split, P2's protection interface, P3's three operation verdicts, P4's signature and combination rules, P5's independent oracle and mutation testing. Those expansions are the trust track's requirements; the tooling plan's stated criteria are the floor.

P6's required-check list is derived from the stated criteria, not the expanded ones. A PR that passes P6's checks is a PR that satisfies the tooling track's *stated* criteria. It may fail the trust track's *expanded* criteria, and P6 will not catch it.

**The criterion should be** P6.0 — the required-check list is explicitly tagged with which phase's criteria each job enforces, and whether the enforcement is against the *stated* criterion or the *expanded* criterion. A job that enforces `cargo test` is enforcing P5's stated criterion; a job that enforces `cargo test --features mutation` is enforcing P5's expanded criterion. The plan should state which is in effect and record the gap.

This matters because the two audiences are different. A PR reviewer reading the CI summary sees "all checks green" and concludes the PR is safe. If the checks are the stated floor, "green" means "satisfies the floor," not "satisfies the trust model." The CI summary should say which.

---

## Structural problem B — The required-check list is a bag of commands, not a set of properties

The list has ten entries: `cargo check`, `cargo clippy`, `cargo test`, `cargo kani`, `cargo bench`, golden files, property tests, fuzzing, cross-platform, `pirtm lock --check`, `pirtm verify`. Several of these are *tools*, not *properties*:

| Entry | What it runs | What property it establishes | What property it does not establish |
|---|---|---|---|
| `cargo check` | Type checking | The code compiles | The code is correct |
| `cargo clippy` | Lints | The code passes the lint set | The lints are the right ones |
| `cargo test` | Unit + integration | The tests pass | The tests test the right thing (P5's oracle problem) |
| `cargo kani` | Bounded model checking | The harnesses pass | The harnesses cover the properties (Kani's coverage problem) |
| `cargo bench` | Benchmarks | The benchmarks run | The benchmarks are stable (variance problem) |
| Golden files | Diff | The output matches the expected output | The expected output is correct (P5's oracle problem) |
| Property tests | Property assertions | The properties hold on the generated inputs | The generator produces representative inputs (P5's generator problem) |
| Fuzzing | Fuzzer | No crashes in 10 minutes | No wrong answers; the corpus is representative (P5's Problem E) |
| Cross-platform | Build + compare | Two platforms agree | The declared host-dependent fields are the *only* ones (P5's Problem D) |
| `pirtm lock --check` | Lockfile parity | The lockfile matches the manifest | The lockfile is protected (P2's Problem F) |
| `pirtm verify` | Verifier | The artifact matches the lockfile | The artifact is authentic (P4's Problem C) |

The list is a **coverage claim**, and the claim is "these commands running green means the toolchain is correct." That claim is true only if each command establishes the property its name suggests. Most of them do not.

**The criterion should be** that the CI summary reports, per job, **what the job establishes and what it does not**, so the reviewer knows which claims are supported by the green check and which are not. A `cargo test: pass` line is a claim about tests; a `cargo test: pass (establishes: unit + integration correctness; does not establish: oracle independence)` line is a claim about what the tests establish. The second is what a reviewer needs.

---

## Structural problem C — Branch protection is a configuration, not an enforcement

P6.1 says: "all required checks are branch protection rules." P6.2 says: "a PR with a failing test cannot merge (verified by a deliberate-failure branch)."

Branch protection is a **setting**, and settings can be:

- **Bypassed by administrators.** GitHub, GitLab, and most CI systems allow admins to merge with failing checks (or to disable the protection rule). The criterion tests that the rule exists, not that the rule holds for admins.
- **Bypassed by force-push** to the protected branch (if force-push is not disabled).
- **Bypassed by direct commit** to the protected branch (if direct push is not disabled).
- **Bypassed by merge queue** if the queue is configured to allow out-of-band merges.
- **Silently disabled** by a misconfiguration that is not tested (the rule was correct when it was set, and someone changed it).

P6.2's negative control — a deliberate-failure branch that is confirmed not to merge — is a **one-time test**. It verifies the configuration is correct at the moment the test is run. It does not verify that the configuration *remains* correct, that administrators cannot bypass it, or that the merge queue is not a hole.

**The criterion should be** P6.2a (one-time negative control: the deliberate-failure branch is blocked — the current criterion), P6.2b (continuous negative control: a scheduled CI job pushes a deliberately failing branch to a test repository and confirms it is blocked — the configuration is tested, not just set), P6.2c (bypass audit: the list of users and roles that can bypass the rules is documented, the bypasses are logged, and the log is reviewed on a schedule), P6.2d (direct-commit and force-push are disabled on the protected branches, tested by a scheduled job that attempts both and confirms they are rejected).

A branch protection rule that exists but can be bypassed is a rule that has been trained to be ignored. The plan should distinguish "configured" from "enforced."

---

## Structural problem D — The docs-as-code gate tests regeneration, not correctness

P6.3 says: "a PR that changes a schema without regenerating the docs fails the doc gate (verified by a deliberate-drift branch)." The gate is a diff: the regenerated doc is compared against the checked-in doc, and a non-empty diff fails.

The gate catches **drift** — a doc that is out of date with the schema. It does not catch **wrongness** — a doc that is up to date with the schema but describes the schema incorrectly. A schema change that is regenerated into the doc, and a doc that is regenerated from a wrong schema, both pass the gate.

This is the oracle problem (P5's Problem A) reappearing at the documentation layer. The doc generator is the implementation; the doc is the output; the diff is the test. A generator that produces the wrong doc passes the test because the doc matches the generator's output.

**The criterion should be** P6.3a (regeneration: the doc matches the generator's output — the current criterion), P6.3b (doc correctness: the doc is checked against the schema's *semantics*, not just the schema's text — a hand-verified subset of the doc is tested against the spec, and a doc that misdescribes a field's type or a field's requiredness fails the check), P6.3c (code samples: the code samples in the doc are executed, and their output is checked against the doc's claim — the current plan mentions this but does not make it a criterion).

A doc that is current but wrong is worse than a doc that is stale and wrong, because the current doc looks authoritative.

---

## Structural problem E — The PR comment has no schema, no producer, and no evidence status

P6.5 says: "the PR comment is updated on each push (sticky comment, not a new comment per push)." The deliverable says: "one sticky comment per PR with a four-section summary (verification, performance, agreement, documentation)."

Three problems:

1. **The four sections have no specified content.** What goes in "verification"? What goes in "agreement"? A comment with the headers and no content passes the "sticky comment" criterion and provides no information.
2. **The producer is unspecified.** Is the comment generated by the CI pipeline from the actual job results, or is it a summary that a reviewer or a maintainer writes? If the latter, it is a claim, not a report. If the former, the format and the data source must be specified.
3. **The evidence status is unspecified.** A comment that says "verification: pass" is a claim about the CI jobs. Is it generated from the jobs' actual status, or from a template that was filled in? The plan says "per the rustc harness plan's pattern" — an external document — and does not inline the pattern.

**The criterion should be** P6.5a (the comment is generated by the CI pipeline, from the actual job results, not by hand), P6.5b (the four sections have specified content — what each section contains, in what format, from which job), P6.5c (the comment includes provenance: commit hash, CI run ID, toolchain pin), P6.5d (a PR whose comment was not generated by CI fails the gate — the comment is evidence, not decoration).

A sticky comment that is generated by hand is a comment that can say anything. The plan's "per the rustc harness plan's pattern" is a forward reference to a document that may or may not be checked in. The pattern should be inlined in P6's spec.

---

## Structural problem F — The time budget has no enforcement and no derivation

P6.6 says: "CI runs in a time budget (declared) and the budget is honored (measured)."

"Declared" — by whom? Is the number a P0 decision, a P6 decision, or an environment-specific configuration? The plan does not say.

"Honored (measured)" — measured by whom, and what happens when it is exceeded? Is the PR blocked? Is the CI run flagged? Is the budget raised? The plan does not say.

A time budget without an enforcement rule is a **metric**, not a criterion. A metric that is recorded but not acted on is a metric that has been trained to be ignored.

**The criterion should be** P6.6a (the budget is derived from a stated basis — e.g., "the 95th percentile of the last 30 days of CI runs, plus 10% headroom" or "the developer's stated target"), P6.6b (the budget is enforced by a specified rule — e.g., "a PR whose CI exceeds the budget is flagged with `P6-WARN-TIME-BUDGET` and requires reviewer approval; a PR whose CI exceeds 2× the budget is blocked"), P6.6c (the enforcement is tested — a deliberately slow CI run is flagged or blocked, as specified), P6.6d (the budget is reviewed and updated on a stated schedule — a budget that was set once and never revised is a budget that is not aligned with the codebase's growth).

---

## Structural problem G — The Kani integration and the bench gate are forward references to external documents

Two entries in the required-check list are forward references:

- `cargo kani --workspace (per the rustc harness plan's Kani integration)`
- `cargo bench (focused subset, with 95% CI lower bound gating per the rustc harness plan)`

"Per the rustc harness plan" is a pointer to a document that the plan does not inline, does not check in, and does not identify by path or hash. An external reviewer cannot resolve it. A CI job whose specification is "per the other document" is a job whose specification is undefined from the plan's perspective.

The same forward-reference problem appears in P4.1's `f51a12e...` and P0's `ADR-NNNN Rev 2`. The plan's discipline is not to have orphaned references, and these are orphaned.

**The criterion should be** P6.7 — every required check's specification is either inlined in the plan or referenced by a checked-in artifact (a path, a hash, or a spec document in the repository). A check whose specification is a forward reference is not a check; it is a placeholder for a check.

---

## Structural problem H — The cross-track dependency is unstated

P6 is the **tooling track's** CI. The trust track (T0–T7, from the earlier phased plan) has its own gates: the Phase 0 anchor's preflight, the TrustTrack Phase 2's preservation package, the Phase 6 formal-verification depth, the Phase 7 audit. None of those appear in P6's required-check list.

That is correct — the trust track's gates are not tooling-track CI jobs — but the plan does not say so. A reader of P6 sees "all checks green" and concludes the toolchain is verified. The toolchain is CI-green; it is not trust-attested. The distinction matters because:

- **P4's verifier** checks file consistency; it does not check authenticity (P4's Problem C). A P6-gated PR that changes the verifier's combination rules passes P6 and does not pass the trust track's audit.
- **P5's tests** pass on the stated corpus; they do not pass mutation testing (P5's Problem H). A P6-gated PR that weakens a test passes P6 and fails the trust track's mutation gate.
- **P3's build** is reproducible on one host (P3's Problem C); it is not reproducible cross-host. A P6-gated PR that changes the build script passes P6 and fails the trust track's cross-host gate.

**The criterion should be** P6.8 — the CI summary distinguishes "tooling track: green" from "trust track: pending | attested | failed," so a reader knows which claim the green check supports. A PR that is tooling-green and trust-pending is a PR whose claims are the tooling track's, not the whole architecture's.

---

## Per-criterion expansion

### P6.1 — All required checks are branch protection rules

**Proves:** the rules are configured.

**Does not prove:** the rules are enforced (Problem C), the rules cannot be bypassed, the rules cover the *expanded* criteria (Problem A).

**The expanded criterion:** P6.1a (the rules are configured — the current criterion), P6.1b (the rules cannot be bypassed by administrators, tested by a scheduled attempt — Problem C), P6.1c (the rules are protected against force-push and direct-commit, tested — Problem C), P6.1d (the rules are tested continuously, not just once — Problem C), P6.1e (the rules cover the stated criteria; the gap to the expanded criteria is recorded — Problem A).

### P6.2 — A PR with a failing test cannot merge

**Proves:** one deliberate-failure branch was blocked at the moment the test was run.

**Does not prove:** the configuration is continuously correct; the bypass paths are closed; the test covers the other ten jobs (Problem C).

**The expanded criterion:** P6.2a (one-time negative control — the current criterion), P6.2b (continuous negative control — a scheduled job pushes a deliberately failing branch and confirms it is blocked), P6.2c (bypass audit — the bypass list is documented and logged), P6.2d (direct-commit and force-push tests).

### P6.3 — Schema change without doc regeneration fails

**Proves:** the doc diff catches drift.

**Does not prove:** the doc is correct (Problem D), the doc's code samples are executable, the doc's descriptions match the schema's semantics.

**The expanded criterion:** P6.3a (drift — the current criterion), P6.3b (correctness — a hand-verified subset of the doc is checked against the spec), P6.3c (code samples are executed and their output is checked against the doc's claim).

### P6.4 — Manifest change without lockfile regeneration fails

**Proves:** `pirtm lock --check` catches a stale lockfile.

**Does not prove:** the lockfile is protected (P2's Problem F), the lockfile is the *authoritative* lockfile (not a regenerated one), the check distinguishes stale from malformed from toolchain-mismatch (P2's Problem E).

**The expanded criterion:** P6.4a (stale → block — the current criterion), P6.4b (malformed → block with a distinct refusal — P2's Problem E), P6.4c (toolchain-mismatch → block with a distinct refusal — P2's Problem E), P6.4d (a lockfile that was regenerated by an unauthorized party is flagged, not just a lockfile that is stale — P2's Problem F).

### P6.5 — PR comment is sticky

**Proves:** the comment persists across pushes.

**Does not prove:** the comment is generated by CI (Problem E), the comment has content (Problem E), the comment is evidence.

**The expanded criterion:** P6.5a (sticky — the current criterion), P6.5b (CI-generated), P6.5c (four sections have specified content), P6.5d (provenance — commit, run ID, toolchain).

### P6.6 — CI runs in a time budget

**Proves:** the budget is declared and the CI's duration is measured.

**Does not prove:** the budget has an enforcement rule (Problem F), the budget is derived from a stated basis, the enforcement is tested.

**The expanded criterion:** P6.6a (declared and measured — the current criterion), P6.6b (derivation basis specified), P6.6c (enforcement rule specified), P6.6d (enforcement tested), P6.6e (budget reviewed on a schedule).

### P6.7 — Every required check's specification is inlined or checked in

**Proves:** no check is a forward reference to an external, unreachable document.

**Does not prove:** the inlined spec is correct; the spec captures the property the check should establish.

**The expanded criterion:** P6.7 (new — see Problem G).

### P6.8 — CI summary distinguishes tooling-track status from trust-track status

**Proves:** a reader can tell which claim the green check supports.

**Does not prove:** the trust track's status is evaluated by CI; it is evaluated by the trust track's own pipeline.

**The expanded criterion:** P6.8 (new — see Problem H).

---

## The gate — operational meaning of "Phase 6 closed"

Phase 6 closes when:

1. **Every required check is a property, not a command** (Problem B): the CI summary states what each job establishes and what it does not.
2. **The gates gate on the stated criteria, and the gap to the expanded criteria is recorded** (Problem A): P6.0's tagging is in place.
3. **Branch protection is enforced, not just configured** (Problem C): P6.1a–e, P6.2a–d.
4. **The docs gate tests correctness, not just regeneration** (Problem D): P6.3a–c.
5. **The PR comment is CI-generated with a specified schema** (Problem E): P6.5a–d.
6. **The time budget has an enforcement rule and a derivation** (Problem F): P6.6a–e.
7. **No required check is a forward reference** (Problem G): P6.7.
8. **The CI summary distinguishes tooling-track from trust-track status** (Problem H): P6.8.
9. **P6.1–P6.6 pass** on the expanded criteria above.

A Phase 6 that passes the six stated criteria but has a one-time branch-protection test, a PR comment generated by hand, a time budget that is measured but not enforced, and a required-check list that gates on provisional criteria is **configured**, not **continuously enforced** — and the configured label must be recorded, because P7's release process and P8's chain integration will cite "P6 is green" as their precondition, and a configured-not-enforced P6 is a precondition that has not been demonstrated.

---

## Failure taxonomy specific to Phase 6

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Gates on provisional criteria** | All checks green; expanded criteria unverified | The green check is a floor, not the trust model | P6.0 tagging; gap recorded in CI summary |
| **Commands as properties** | `cargo test: pass` with no stated claim | The reviewer doesn't know what the green means | CI summary states what each job establishes |
| **Branch protection bypassed** | Admin merges with failing checks | The rule exists but doesn't hold | P6.1b–d; bypass audit; continuous negative control |
| **One-time negative control** | The deliberate-failure test ran once, months ago | The configuration could have drifted | Continuous negative control (P6.2b) |
| **Docs diff tests drift, not correctness** | A regenerated wrong doc passes | Current ≠ correct | P6.3b–c; spec-checked subset; executed samples |
| **PR comment by hand** | A reviewer writes "verification: pass" | The comment is a claim, not a report | P6.5a–d; CI-generated with provenance |
| **Time budget not enforced** | CI takes 45 minutes; budget was 20; nobody acts | The budget is a metric | P6.6a–e; enforcement rule; tested |
| **Forward-reference checks** | "per the rustc harness plan" | The check's spec is unreachable | P6.7; inline or check in |
| **Trust-track silence** | "All checks green" with no trust-track status | The reader concludes the whole architecture is verified | P6.8; distinguish the two tracks |
| **Stale-rule test** | The rule was tested at setup, not since | The test is about the past, not the present | Continuous testing |
| **Comment section emptiness** | Four headers with no content | The comment is a template | Specified content per section |

---

## What Phase 6 does not establish

The stated three:

1. **CI infrastructure is available in all environments** — a documented requirement, not a CI check.
2. **Tests catch all regressions** — P5's coverage residual.
3. **Branch protection cannot be bypassed by administrators** — a governance question, not a CI question.

The expanded set:

4. **The checks establish their properties** — Problem B; a green check is a claim about the command, not the property.
5. **The gates gate on the expanded criteria** — Problem A; the gates gate on the stated floor.
6. **The branch protection is continuously enforced** — Problem C; the configuration is tested once, not continuously.
7. **The docs are correct** — Problem D; the docs are current.
8. **The PR comment is evidence** — Problem E; the comment is a report.
9. **The time budget is an operating constraint** — Problem F; the budget is a metric.
10. **The trust track is integrated** — Problem H; P6 is the tooling track's CI.

---

## "Configured" vs. "continuously enforced"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 had "closed vs. protected." Phase 3 had "closed vs. attested." Phase 4 had "closed vs. independently checkable." Phase 5 had "closed vs. mutation-proven." Phase 6 has **"configured vs. continuously enforced."**

- **Configured:** the rules are set, the checks are listed, the PR comment template exists, the time budget is recorded. A PR with a failing check is blocked *if* the configuration is correct and *if* nobody with bypass privileges merges it.
- **Continuously enforced:** configured, *plus* the rules are tested on a schedule, *plus* the bypass paths are closed or audited, *plus* the PR comment is CI-generated with provenance, *plus* the time budget has an enforcement rule that has been tested, *plus* the CI summary distinguishes tooling-track from trust-track status.

A Phase 6 that is configured but not continuously enforced is a CI system whose discipline is a convention. The convention holds until it doesn't — a new admin, a merge-queue misconfiguration, a manual override during an incident — and when it doesn't, the failing PR merges and the toolchain's discipline is retroactively a claim.

For the user's case: the tooling track's P6 is likely to be configured (the jobs exist) and likely not continuously enforced (the branch protection is set once, the negative controls are one-time, the time budget is measured but not enforced). The trust track's CI (or the chain's CI) is where continuous enforcement would live. The plan should name the dependency, because a P6 that is configured and cited as enforced is a precondition P7 and P8 will trust without evidence.

---

## One observation about the bigger plan

P6 is the **last tooling-track phase before release**. P7 versions, P8 integrates. The CI integration is the gate that everything downstream trusts. If P6 is configured-but-not-enforced, P7 releases a version whose gates are conventions, and P8 integrates a toolchain whose claims are stated but not continuously tested.

The phase is also where the plan's discipline becomes visible to the outside world. An external reviewer reads P6's CI summary and concludes the toolchain is disciplined. A reviewer who discovers the branch protection was bypassed during the last release, or that the time budget was exceeded for months without action, or that the PR comment was generated by hand, concludes the toolchain's discipline was performed rather than practiced. The difference between those two reviewers' conclusions is the difference between configured and continuously enforced, and it is the difference Phase 6 exists to make.

---

## The one-sentence summary

> Phase 6 is where the toolchain's claims become gates, and it is complete when every required check is specified as the property it establishes rather than the command it runs, when the gates are tagged with which criteria they enforce (stated or expanded) so the green check is a claim with a scope, when branch protection is continuously tested against bypass rather than configured once, when the docs gate tests correctness rather than regeneration, when the PR comment is CI-generated with provenance rather than hand-written, when the time budget has an enforcement rule and a derivation, when no check is a forward reference to an unreachable document, and when the CI summary distinguishes the tooling track's green from the trust track's pending — because a gate that is configured but not continuously enforced is a convention wearing a gate's name, and the phases that depend on Phase 6 will trust the gate as if it were enforced.
