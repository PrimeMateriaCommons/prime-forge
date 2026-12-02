# Phase 7 — Release Process, Expanded

## What Phase 7 actually is

Phase 7 is where the toolchain's **discipline becomes legible to the outside world**. Every prior phase's claims are internal: the tests pass, the gates are green, the build is reproducible, the verifier is deterministic. P7's claims are external: a user downloads version `1.2.3`, reads the changelog, consults the compatibility matrix, and expects the version number to mean something.

That makes P7 the phase where the plan's discipline is most visible and most vulnerable. A green CI run that nobody outside the project reads is a green CI run. A version number that a user reads is a public claim. If the number is arbitrary — if `1.2.3 → 1.3.0` can include a breaking change, or `2.0.0` can be a bug fix — the user's trust in every other phase's discipline is retroactively weakened.

The plan's stated goal — "a version bump has a defined meaning" — is the phase's thesis, and it is also its most under-specified requirement. **A defined meaning requires a definition, and the definition requires a detector, and the detector requires rules that are specified per format.** None of those are in the plan. P7.1 says "a major bump without a breaking change fails CI" as if "breaking change" were a property the CI can observe. It is not; it is a property the CI must compute from a schema diff, and the schema diff's rules are the definition.

Phase 7 has eight structural problems that must be resolved before the criteria can be evaluated. They are not defects in the plan; they are the consequences of trying to make a version number mean something, and they surface here because this is the first phase where the meaning is consumed by someone who did not write the code.

---

## Structural problem A — Breaking-change detection is unspecified, and "breaking" is undefined per format

P7.1's enforcement requires a detector: a tool that reads two versions of the schema and decides whether the change between them is breaking. The plan names the *consequence* (major bump without breaking → fail; minor bump with breaking → fail) and not the *detector*.

The detector's rules are the definition of "breaking," and they differ by format:

| Change | `.pirtm` grammar | `pirtm.toml` schema | `pirtm.lock` schema | `.holo` container |
|---|---|---|---|---|
| **Add optional field** | Minor (new form) | Minor (backward-compatible) | Minor (reader ignores) | Minor (additive section) |
| **Add required field** | Major (breaks old sources) | Major (breaks old manifests) | Major (breaks old lockfiles) | Major (breaks old readers) |
| **Remove optional field** | Major (breaks old sources that use it) | Major (breaks old manifests) | Major (breaks old lockfiles) | Depends on P0.4's unknown-section policy |
| **Remove required field** | N/A (already required) | N/A | N/A | N/A |
| **Tighten constraint** | Major (some old sources become invalid) | Major (some old manifests become invalid) | Major | Major |
| **Relax constraint** | Minor (more sources are valid) | Minor (more manifests are valid) | Minor | Minor |
| **Rename field** | Major (breaks old sources) | Major (breaks old manifests) | Major (breaks old lockfiles) | Major (breaks old readers) |
| **Reorder fields** | Depends on grammar (positional vs. named) | Minor (TOML is unordered) | Major (if canonical serialization depends on order) | Depends on reader |
| **Change field's type** | Major | Major | Major | Major |
| **Change default value** | Minor if old default was valid; major if not | Minor if old default was valid; major if not | Major if the lockfile's semantics change | Depends |
| **Add optional section** | Minor | Minor | Minor | Minor (if additive policy) |
| **Add required section** | Major | Major | Major | Major |

The table is a **definition**, and P7.1's enforcement requires it to be specified, tested, and cited by the detector. The plan does not have the table; it has the consequence. A detector that is written without the table will have an implicit table — the implementer's judgment — and the implicit table will disagree with the user's expectation at exactly the cases that matter (reordering, default values, unknown-section policy).

**The criterion should be** P7.1a (the breaking-change definition is specified per format, in P0.3 or a new P0.x artifact), P7.1b (the detector implements the definition, and each row of the table has a test that confirms the detector's verdict), P7.1c (the detector's verdict is recorded in the release artifact — "the change between 1.2.3 and 1.3.0 is classified as minor, with these schema diffs"), P7.1d (the CI job that enforces semver runs the detector and fails on a mismatch between the version bump and the detector's classification).

Without P7.1a, semver enforcement is a human judgment dressed as a CI check. The human judgment may be correct; the CI check is not doing the work.

---

## Structural problem B — The migration corpus has no source

P7.3 says: "migration tooling exists for at least one major version bump; tested against a corpus of old-edition inputs."

**Where do the old-edition inputs come from?**

At the moment of the first major bump, the toolchain has produced inputs under the old edition — but the corpus must be *checked in* to be tested against, and the checked-in inputs must be *real*, not synthetic. There are three sources, and each has a problem:

1. **Archived from previous releases.** The corpus is the set of `.pirtm` files, `pirtm.toml` files, and `pirtm.lock` files that were shipped or generated by previous releases. The problem: at the first major bump, there are no previous releases to archive from — the project is making its first release. The corpus is empty.
2. **Synthesized by downgrading current inputs.** The corpus is generated by taking current-edition inputs and applying the reverse of every change in the changelog. The problem: synthetic downgrades may not be representative — they may omit the legacy patterns that real old-edition inputs use, and they may include patterns that no real input ever had. The migration passes on the synthetic corpus and fails on the first real input it sees.
3. **Hand-written representative inputs.** The corpus is a small set of hand-authored inputs that exercise the old edition's features. The problem: it is not the same as "inputs that were actually in the wild," and it requires someone who remembers the old edition's corner cases.

The plan's criterion is untestable until the source is chosen, and the choice interacts with the release cadence: if the project has been releasing for a year, the archived corpus exists; if this is the first release, it does not.

**The criterion should be** P7.3a (the corpus source is specified — archived, synthesized, or hand-written), P7.3b (the corpus is checked in with its provenance — which release, which input, which corner case), P7.3c (the migration's correctness is defined — "the migrated input passes validation" is weaker than "the migrated input is semantically equivalent to the original under the new edition's semantics," and the plan must say which), P7.3d (the corpus grows with each release — a new release adds its inputs to the corpus, and the corpus's size is bounded by curation).

A migration that passes on a synthetic corpus and fails on a real input is a migration that has been tested against the wrong thing. The source of the corpus is the phase's most important unsaid decision.

---

## Structural problem C — The compatibility matrix is published, not generated

P7.4 says: "the compatibility matrix is published with each release." Published means "exists in the release artifact." It does not mean "verified."

A matrix that says "edition 1.0 × edition 1.1 × tool 2.0 → supported" is a claim unless the toolchain actually tests that combination. The matrix's cells must be **generated from test results**, not written by hand:

- **Supported** means: a test that uses edition 1.0's manifest, edition 1.1's lockfile, and tool 2.0 runs and produces the expected output.
- **Unsupported** means: a test that uses the combination fails with the expected refusal.
- **Untested** means: the cell is empty, and the release should say so rather than assume supported.

A hand-written matrix will be optimistic — every cell says "supported" — because the maintainer who wrote it believes the tool should handle every combination. A generated matrix will be honest — some cells are untested, and the matrix says so.

**The criterion should be** P7.4a (the matrix is generated from a test suite, not written by hand), P7.4b (each cell has a test that confirms the cell's verdict), P7.4c (the matrix distinguishes "supported," "unsupported," and "untested"), P7.4d (the test suite is part of the CI, so the matrix cannot drift from the tests).

The matrix is the artifact a user consults before upgrading. A matrix that says "supported" for an untested combination is a matrix that has transferred the user's risk to the user, without telling them.

---

## Structural problem D — The deprecation policy has no clock

P7.5 says: "the deprecation policy is published (how many releases an old edition is supported)."

"How many releases" is not a unit of time. A project that releases monthly supports an old edition for three months; a project that releases yearly supports it for three years. The policy needs a **clock**, and the clock must be specified in absolute time, not release count:

- **Release count** — "the previous two editions are supported" — is the policy's shape.
- **Wall-clock duration** — "the previous two editions are supported, or for at least 12 months after the new edition's release, whichever is longer" — is the policy's duration.
- **The consequence of expiry** — does the tool refuse to run on an unsupported edition? Warn? Still work but not support it? The policy says how long, not what happens after.

A deprecation policy without a clock is a policy that a slow release cadence can extend indefinitely. A policy without a consequence is a policy that has no effect on the user's behavior.

**The criterion should be** P7.5a (the policy specifies both release count and wall-clock duration), P7.5b (the policy specifies the consequence of expiry — refusal, warning, or best-effort, and the consequence is tested), P7.5c (the policy's expiry is computed from the release artifact's metadata, not from the maintainer's memory), P7.5d (a scheduled CI job checks that no currently-shipped edition is past its expiry without a stated reason).

A deprecation policy that says "three releases" and never checks whether the third release has occurred is a policy that exists in the documentation and not in the toolchain.

---

## Structural problem E — The release artifact is unsigned

P7's release artifact contains the tool binary, schemas, examples, changelog, and matrix. **None of it is signed.**

A consumer who downloads the release from the project's website cannot verify that it came from the maintainers. An attacker who compromises the website, the CI system, or a mirror can substitute the binary, the schemas, and the matrix, and the consumer has no way to tell. The version number is a claim that the *name* of the release matches its content, and the name is mutable.

This is P4's Problem C reappearing at the release layer. P4 established that the artifact's signature is absent; P7 establishes that the *release's* signature is absent. The two are different:

- **Artifact signature** — the `.holo` is signed by the build. P4's Problem C.
- **Release signature** — the release artifact (binary + schemas + examples + changelog + matrix) is signed by the maintainers. P7's.

The release signature is what makes "version 2.0.0" trustworthy. Without it, the version number is a filename.

**The criterion should be** P7.7a (the release artifact is signed with a named scheme — Sigstore, GPG, ML-DSA-65, or the trust track's scheme), P7.7b (the signature covers the binary, schemas, examples, changelog, and matrix — not just the binary), P7.7c (the public key is anchored in a trust root that is specified — the project's website, the chain's Qortara structure, or a key server), P7.7d (the signature is verifiable by a `pirtm verify-release` command or by the release artifact's own documentation), P7.7e (a signature-tampering test: modify one byte of one artifact and confirm the signature fails).

A release that is reproducible but unsigned is a release whose reproducibility benefits the maintainers and not the consumers.

---

## Structural problem F — Release reproducibility has no clean-room procedure

P7.6 says: "a release can be reproduced from its changelog entry and the tagged commit."

"Reproduced" is doing a lot of work. The procedure requires:

1. **A clean environment** — fresh machine, pinned toolchain, no cache, no network (or specified network).
2. **A specified toolchain pin** — the same Lean, Rust, Kani, and schema generator versions the release was built with.
3. **A specified build command** — the exact command, with the exact environment variables.
4. **A specified comparison** — byte-identical, or specified-similar, and the comparison's criteria are stated.
5. **A specified verifier** — who runs the comparison, and how the result is reported.

The plan does not specify any of these. A user who wants to reproduce the release has to guess the environment, the toolchain, the command, and the comparison. The reproducibility claim is untestable without the procedure.

**The tag's mutability is also unaddressed.** A git tag can be moved. If the release is reproducible from the tag, and the tag is moved, the reproducibility claim is about the tag's *current* content, not the tag's *original* content. The fix is to record the commit hash in the release artifact (not just the tag name) and to sign the release artifact (Problem E), so the tag's content is attested.

**The criterion should be** P7.6a (the clean-room procedure is specified in the release artifact's documentation), P7.6b (the toolchain pin is recorded in the release artifact, not just in the CI configuration), P7.6c (the commit hash is recorded in the release artifact, not just the tag name), P7.6d (a reproducibility test — a second party rebuilds from the procedure and compares), P7.6e (the tag's content is attested by the signature from P7.7, so a moved tag is detectable).

A release that is "reproducible" without a procedure is a release whose reproducibility is a claim about the maintainers' environment, not about the users'.

---

## Structural problem G — Changelog completeness is not testable

P7.2 says: "the changelog is kept current; each release's entry is complete (added / changed / deprecated / removed / fixed / security)."

"Complete" is not testable by a checker. A human reviewer reads the changelog and decides whether it is complete; the criterion is a CI check, and CI cannot decide completeness.

There are three testable proxies, and the plan must pick at least one:

1. **Category presence** — the changelog has all six categories, even if some are empty (the empty category is explicit, not omitted). The check is: for every release, all six categories are present as headers. This catches the omission of a category, not the omission of an entry within a category.
2. **PR linkage** — every changelog entry links to a PR, and every merged PR that changes a schema, a behavior, or a security property has a changelog entry. The check is: a CI job compares the merged PRs' labels (or the diff's touched files) against the changelog entries. A PR with a `breaking-change` label and no changelog entry fails.
3. **Diff-derived entries** — the changelog's entries are derived from the diff between the previous release and this release (the detector from Problem A provides the diff). The check is: the changelog's entries match the detector's classification.

None of these is complete in the human sense, and each catches a different class of omission. The right answer is all three, or a stated subset with the residual named.

**The criterion should be** P7.2a (all six categories present per release), P7.2b (every merged PR that changes a schema, behavior, or security property has a changelog entry — checked by CI), P7.2c (the changelog's entries are consistent with the breaking-change detector's classification — a "major" release has at least one "changed" or "removed" entry, a "security" entry exists if any PR was labeled security), P7.2d (a residual is named: the human reviewer's judgment of completeness is not replaced by the checks).

A changelog that passes the three checks and omits a security fix because the fix's PR was labeled "bug" is a changelog that has been tested against the wrong thing. The checks catch the mechanical omissions; the human reviewer catches the semantic ones. The plan should say both are required.

---

## Structural problem H — The version policy omits prerelease, security releases, and the cross-track dependency

P7's version policy is "MAJOR.MINOR.PATCH." Semver also defines prerelease versions (`-alpha`, `-beta`, `-rc`), and the plan does not mention them.

The gaps:

1. **Prerelease versions.** A `-rc1` is a release candidate; the version policy must say what it permits. A `-rc` is usually code-frozen (only bug fixes); an `-alpha` is not. The policy should specify: a prerelease version can change the API, but a change from `-rc1` to `-rc2` is a patch-level change, and a change from `2.0.0-rc1` to `2.0.0` is the finalization (no change to the code, just the suffix). Without this, a maintainer can ship a breaking change in a `-rc2` and the version number does not reflect it.
2. **Security releases.** A security fix that is not backward-compatible is a major bump. But waiting for the next major release is not an option for a security fix. The policy must specify a security release path: a patch release on every supported line, with the breaking change confined to the new major, and the old line's fix being a workaround that is itself a patch. The policy is a *process*, not a *number*.
3. **The cross-track dependency.** P7 is the tooling track's release. The trust track's release (the audited toolchain, the SLSA attestation, the independent audit from T7) is a separate artifact. A tooling-track release that is semver-correct is not the same as a trust-track release that has been externally audited. The plan should say which is being released: the tooling track's release artifact, or the whole architecture's. If the former, the release artifact should say so; if the latter, the trust track's gates must be part of P7's release criteria.

**The criterion should be** P7.8a (the version policy specifies prerelease semantics — what `-alpha`, `-beta`, `-rc` permit), P7.8b (the version policy specifies the security release path — how a non-backward-compatible security fix is shipped), P7.8c (the release artifact states which track it is — tooling, trust, or both — and the criteria it satisfies), P7.8d (a release that claims the trust track's criteria is checked against the trust track's gates, not just P7's).

A version policy that omits prerelease and security releases is a policy that works for the happy path and fails the moment the project needs it.

---

## Per-criterion expansion

### P7.1 — Semver enforced

**Proves:** a version bump that disagrees with the detector's classification fails CI.

**Does not prove:** the detector's classification is correct (Problem A), the definition of "breaking" is specified per format, the detector's verdict is recorded in the release artifact.

**The expanded criterion:** P7.1a–d as described in Problem A.

### P7.2 — Changelog current and complete

**Proves:** the changelog has an entry for this release.

**Does not prove:** the entry is complete (Problem G), the categories are present, the PRs are linked, the detector's classification is consistent with the changelog.

**The expanded criterion:** P7.2a–d as described in Problem G.

### P7.3 — Migration tested

**Proves:** the migration tool runs on a corpus and produces valid output.

**Does not prove:** the corpus is representative (Problem B), the migration's correctness is defined (Problem B), the corpus grows with each release.

**The expanded criterion:** P7.3a–d as described in Problem B.

### P7.4 — Matrix published

**Proves:** the matrix exists in the release artifact.

**Does not prove:** the matrix is generated from tests (Problem C), the cells are verified, the matrix distinguishes supported from untested.

**The expanded criterion:** P7.4a–d as described in Problem C.

### P7.5 — Deprecation policy published

**Proves:** the policy exists.

**Does not prove:** the policy has a clock (Problem D), the policy has a consequence, the policy is checked.

**The expanded criterion:** P7.5a–d as described in Problem D.

### P7.6 — Release reproducible

**Proves:** the release can be rebuilt from the tag, under some procedure.

**Does not prove:** the procedure is specified (Problem F), the tag's mutability is addressed, the comparison is verifiable by a third party.

**The expanded criterion:** P7.6a–e as described in Problem F.

### P7.7 — Release signed

**Proves:** the release artifact carries a signature that covers its contents, anchored in a trust root.

**Does not prove:** the signing key is not compromised; the trust root is authentic; the consumer checks the signature.

**The expanded criterion:** P7.7a–e as described in Problem E, plus a stated residual: the trust root's authenticity is a governance question, not a P7 check.

### P7.8 — Version policy complete

**Proves:** the policy covers the cases the project will encounter.

**Does not prove:** the policy is followed; the trust track's gates are met.

**The expanded criterion:** P7.8a–d as described in Problem H.

### P7.0 — Release artifact's spec is inlined or checked in

**Proves:** the release artifact's format is specified, not implied.

**Does not prove:** the spec is correct.

**The expanded criterion:** P7.0 — the release artifact's contents, format, and version fields are specified in the plan or in a checked-in document (the P6.7 pattern, applied to P7).

---

## The gate — operational meaning of "Phase 7 closed"

Phase 7 closes when:

1. **The breaking-change definition is specified per format** (Problem A): P7.1a.
2. **The detector implements the definition and each row has a test** (Problem A): P7.1b.
3. **The detector's verdict is recorded in the release artifact** (Problem A): P7.1c.
4. **The migration corpus source is specified and checked in** (Problem B): P7.3a–b.
5. **The migration's correctness is defined** (Problem B): P7.3c.
6. **The matrix is generated from tests and distinguishes supported from untested** (Problem C): P7.4a–d.
7. **The deprecation policy has a clock and a consequence** (Problem D): P7.5a–d.
8. **The release artifact is signed** (Problem E): P7.7a–e.
9. **The clean-room reproducibility procedure is specified and tested** (Problem F): P7.6a–e.
10. **The changelog's completeness has testable proxies** (Problem G): P7.2a–d.
11. **The version policy covers prerelease, security releases, and the cross-track dependency** (Problem H): P7.8a–d.
12. **P7.1–P7.6 pass** on the expanded criteria above.

A Phase 7 that passes the six stated criteria but has a hand-written compatibility matrix, an unsigned release artifact, a synthetic migration corpus, a deprecation policy without a clock, a changelog that a human reviewer has to verify, and a version policy that omits prerelease and security releases is **published**, not **independently verifiable** — and the published label must be recorded, because P8's chain integration will cite the release artifact as its input, and a published-not-verifiable release is an input whose integrity the chain cannot check.

---

## Failure taxonomy specific to Phase 7

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Breaking-change detector missing** | Semver enforcement is a human judgment | The version number is a claim, not a computed property | P7.1a–d; detector with per-format rules |
| **Breaking-change definition implicit** | The detector's rules are the implementer's judgment | The definition disagrees with the user's expectation at the cases that matter | P7.1a; the table is specified in P0.3 |
| **Migration corpus empty** | "Tested against a corpus" with no corpus checked in | The migration is tested against nothing | P7.3a–b; corpus source specified |
| **Synthetic corpus unrepresentative** | The corpus is generated by downgrading current inputs | The migration passes on synthetic inputs and fails on real ones | P7.3b–c; hand-verified subset; growth with releases |
| **Matrix hand-written** | Every cell says "supported" | The matrix is a claim, not a test result | P7.4a–d; generated from tests; "untested" cell |
| **Deprecation policy without a clock** | "Three releases" with no wall-clock duration | A slow release cadence extends the policy indefinitely | P7.5a–b; release count and wall-clock duration |
| **Deprecation policy without a consequence** | "Supported for three releases" but the tool still runs after | The policy has no effect on the user's behavior | P7.5b–c; consequence specified and tested |
| **Unsigned release** | The binary can be swapped on the website | The version number is a filename | P7.7a–e; signature with a named scheme |
| **Reproducibility without a procedure** | "Reproducible from the tag" with no procedure | The claim is about the maintainers' environment, not the users' | P7.6a–e; clean-room procedure |
| **Mutable tag** | The tag is moved; reproducibility is about the current content | The claim is not about the original content | P7.6c; commit hash recorded; signed |
| **Changelog untestable** | "Complete" is a human judgment | CI cannot enforce it | P7.2a–d; category presence, PR linkage, detector consistency |
| **Prerelease unaddressed** | A breaking change in `-rc2` is not a major bump | The version number does not reflect the change | P7.8a; prerelease semantics |
| **Security release unaddressed** | A non-backward-compatible security fix waits for the next major | The fix is delayed | P7.8b; security release path |
| **Cross-track silent** | "Released 2.0.0" with no statement of which track | The reader concludes the trust track is released | P7.8c; the artifact states its track |

---

## What Phase 7 does not establish

The stated three:

1. **The release is secure** — the threat model's scope; the signature (P7.7) closes part of this, not all of it.
2. **Consumers will migrate** — adoption, not release.
3. **The release process is followed by all maintainers** — governance; P7.7's signature makes bypass detectable, not impossible.

The expanded set:

4. **The breaking-change definition is correct** — P7.1a specifies it; whether the specification matches the user's expectation is a judgment.
5. **The migration corpus is representative** — P7.3a–b; the source is specified, the coverage is not.
6. **The matrix is complete** — P7.4a–d; the tested cells are verified, the untested cells are honest.
7. **The deprecation policy is enforced** — P7.5d; the scheduled CI job checks, but the consequence depends on the tool's behavior.
8. **The signature's trust root is authentic** — P7.7c; the root is anchored, but the anchoring is a governance question.
9. **The reproducibility procedure is correct** — P7.6a–e; the procedure is specified and tested, but the testing is one party's.
10. **The changelog's completeness is semantic** — P7.2d; the proxies catch the mechanical omissions, not the semantic ones.
11. **The version policy is followed** — P7.8; the policy is complete, the enforcement is P7.1's.
12. **The trust track is released** — P7.8c; the tooling track's release is not the trust track's.

---

## "Published" vs. "independently verifiable"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 had "closed vs. protected." Phase 3 had "closed vs. attested." Phase 4 had "closed vs. independently checkable." Phase 5 had "closed vs. mutation-proven." Phase 6 had "configured vs. continuously enforced." Phase 7 has **"published vs. independently verifiable."**

- **Published:** the release artifact exists with a version number, a changelog entry, a compatibility matrix, a deprecation policy, and a reproducibility claim. A user can download it and read the documentation.
- **Independently verifiable:** published, *plus* the release artifact is signed and the signature is anchored in a trust root, *plus* the compatibility matrix is generated from tests rather than written by hand, *plus* the changelog's entries are consistent with the breaking-change detector's classification, *plus* the reproducibility procedure is specified and a second party has reproduced the release, *plus* the version policy covers prerelease and security releases and states which track is being released.

A Phase 7 that is published but not independently verifiable is a release whose claims are the maintainers' claims. The claims may be correct; the phase's job is to make them verifiable by someone who does not trust the maintainers.

For the user's case: the tooling track's P7 is likely to be published (the release exists) and likely not independently verifiable (the signature is absent, the matrix is hand-written, the migration corpus is synthetic). The trust track's release — the audited toolchain, the SLSA attestation, the independent audit from T7 — is the artifact that would make the claims verifiable. The plan should name the dependency, because a P7 that is published and cited as verifiable is a release whose claims P8 will trust without evidence.

---

## One observation about the bigger plan

P7 is the phase where the plan's discipline becomes **legible**, and it is the phase where the legibility is most likely to be mistaken for verification. A user who reads a signed release, a generated matrix, and a changelog consistent with the detector's classification concludes the toolchain is disciplined. That conclusion is correct only if the signature's trust root is authentic, the matrix's tests are representative, and the changelog's proxies catch the semantic omissions. None of those is established by P7's criteria; all of them are established by the trust track's audit.

The phase is also where the plan's **version number** becomes a public claim. A version number that means "major: breaking, minor: additive, patch: fix" is a claim about the *change*, not about the *artifact*. The artifact's trustworthiness is P4's, the release's authenticity is P7's, and the version's meaning is P7.1's. The three are separate, and a user who reads "2.0.0" and concludes "the artifact is trustworthy" is conflating them. The plan's documentation should say which claim each field supports.

---

## The one-sentence summary

> Phase 7 is where the toolchain's claims become legible to users who did not write the code, and it is complete when the version number's meaning is computed by a detector whose breaking-change definition is specified per format, when the migration corpus has a named source and the migration's correctness is defined, when the compatibility matrix is generated from tests rather than written by hand, when the deprecation policy has a clock and a consequence, when the release artifact is signed and the signature covers all of its contents, when the reproducibility procedure is specified and a second party has reproduced the release, when the changelog's completeness has testable proxies, and when the version policy covers prerelease and security releases and states which track is being released — because a release that is published but not independently verifiable is a version number that has been written down, not a version number that means something, and the phases that depend on Phase 7 will cite the version as if the meaning had been computed.
