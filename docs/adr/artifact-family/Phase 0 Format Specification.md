# Phase 0 — Format Specification, Expanded

*Note on disambiguation: this is the toolchain Phase 0 from the Production-Grade PIRTM plan, not the anchor Phase 0 from the bootstrap chain. They share a name but answer different questions. The anchor Phase 0 measures the Lean environment; the toolchain Phase 0 specifies the artifact formats. They interact (see Structural Problem E) but they are not the same gate.*

---

## What Phase 0 is actually doing

The stated goal is "before any code, the formats must be specified." That framing is a proxy for the real claim, and the proxy is wrong in a way that matters.

The real claim is: **the specification is normative.** When the specification and the implementation disagree, the implementation changes — not the specification. A specification is authoritative not because it was written first, but because it is the thing implementers are measured against.

The "before any code" framing conflates chronology with authority. In practice:

- Code written before the spec is a prototype. If the spec disagrees with it, the code is replaced.
- Code written after the spec is an implementation. If the spec disagrees with it, the code is fixed.
- Code written alongside the spec is a negotiation. The spec wins only if the team treats it as authoritative.

The user has code — PIRTM compiled through LexLean × PrismPM, bridges to Node/C#/F#/.NET/Ruby, prototype `.elf` output. Phase 0 is therefore **retrospective and normative**: it specifies what the formats should be, the existing code is measured against the specification, and where they disagree the code changes. That is the only coherent reading of a Phase 0 that is being written after Phase 2 has already been run.

If the retrospective reading is not adopted — if the existing code is treated as the de facto specification — then Phase 0 is documentation, not specification, and every downstream phase's "normative" claim is a fiction. That is the first thing the Phase 0 record must state explicitly:

> **Phase 0 framing.** This Phase 0 is retrospective and normative. The existing implementations are prototypes. Where the specification and the prototypes disagree, the prototypes are revised. A Phase 0 record that does not state this framing has not decided what kind of document it is.

---

## Structural problem A — The grammar decision determines class 𝒞

The `.pirtm` grammar choice — Controlled Natural Language vs. structured syntax — is not a stylistic preference. It determines the shape of **class 𝒞**, the class of admissible cone declarations, and therefore the shape of the cone-carrier architecture itself.

| Grammar | Class 𝒞 shape | Machine-extractable | Human-auditable | Embeddable in proofs |
|---|---|---|---|---|
| CNL | Sentences in a controlled vocabulary | Requires parsing (nontrivial) | Yes | Maybe, if the vocabulary maps to Lean terms |
| Structured (TOML/JSON) | Typed structures with defined schemas | Trivially | Requires reading schema | No, unless the schema maps to Lean terms |
| Hybrid (structured + CNL annotations) | Structured core + natural-language comments | Core is extractable; annotations are not | Partially | Only the core |

The cone-carrier architecture — the `[cone].admitted` field in `pirtm.toml` — requires the cone declaration to be both **machine-extractable** (so the builder can compute the cone root hash) and **human-auditable** (so a reviewer can read what was admitted). These requirements pull in opposite directions:

- Structured syntax gives extractability at the cost of auditability. A reader sees `admitted = ["propext", "Quot.sound"]` and has to know what those constants mean.
- CNL gives auditability at the cost of extractability. A reader sees "admit the principle of propositional extensionality and quotient soundness" and the parser has to map the sentence to constants.
- Hybrid is the compromise, but it introduces a two-layer problem: the structured core and the natural-language layer can disagree, and the disagreement has to be resolved by a rule that Phase 0 must specify.

The decision has to be recorded **with its consequences**, not just its choice:

> **P0.1a (class 𝒞 determination).** The grammar decision names class 𝒞 — the set of admissible `[cone].admitted` values — and specifies: (a) how a cone declaration is extracted from the manifest, (b) how a human audits it, (c) what happens when the extraction and the audit disagree, (d) whether the declaration is embeddable in Lean theorem statements. A grammar decision that does not name class 𝒞 leaves the cone-carrier architecture unspecified, and every downstream cone operation is ad hoc.

The current plan mentions class 𝒞 parenthetically ("see the template's cone-carrier work") without making it an acceptance criterion. It should be P0.1a, because the grammar spec is incomplete without it.

---

## Structural problem B — The `.holo`/`.pholo` decision is a fork with downstream consequences

The decision is framed as a binary: additive `.holo` or distinct `.pholo`. The consequences are not symmetric, and they are not just format questions.

**Additive `.holo`:**

- Standard `.holo` readers ignore PIRTM sections (assuming they ignore unknown sections, which the spec must confirm — see P0.4's test).
- PIRTM readers consume the sections.
- The artifact is displayable by standard tools **and** executable by PIRTM tools.
- Cost: a `.holo` that contains a PIRTM payload is indistinguishable, to a standard reader, from a `.holo` that does not. A consumer who trusts the standard reader to "display the image" is also trusting it not to execute the payload — and the standard reader has no obligation to know the payload exists.

**Distinct `.pholo`:**

- Standard readers reject the artifact (unknown format).
- PIRTM readers consume it.
- The artifact is clearly a PIRTM artifact, not a standard one.
- Cost: `.pholo` is a new format with its own reader, its own version policy, its own compatibility matrix, and its own trust story. It cannot be consumed by standard tools at all.

The choice is not a format preference. It is a **security posture**:

- Additive `.holo` is **polyglot by design** — the artifact is simultaneously a standard image and a PIRTM runtime, and the standard reader's ignorance of the PIRTM section is the same parser-divergence property that the polyglot literature calls an attack surface. That is fine if you want the artifact to travel through standard pipelines; it is not fine if you want the standard pipeline to be a trust boundary.
- Distinct `.pholo` is **single-format by design** — the artifact is a PIRTM artifact and nothing else. It cannot hide inside a standard pipeline. That is fine if PIRTM artifacts are expected to be handled by PIRTM-aware systems; it is not fine if they need to pass through standard image pipelines.

The Phase 0 decision should be recorded as a **security-posture decision**, not a format decision:

> **P0.4a (posture).** The `.holo`/`.pholo` decision names the security posture it adopts: (a) polyglot — the artifact is a standard image and a PIRTM runtime simultaneously, and the standard reader's ignorance of the PIRTM section is accepted as a parser-divergence property; or (b) single-format — the artifact is a PIRTM artifact that standard readers reject, and the inability to hide inside standard pipelines is accepted as a compatibility cost. The posture determines the trust boundary: polyglot artifacts require the consumer to distrust the standard reader; single-format artifacts require the consumer to distrust the PIRTM reader.

The current plan records the decision as P0.4 without naming the posture. That leaves the trust boundary implicit, which is the exact failure mode the architecture is designed to prevent.

---

## Structural problem C — "Validates against a reference example" does not test a schema

P0.2 and P0.3 say the schema "validates against a reference example, and fails on a missing required field (tested)." That is a **smoke test**, not a schema test. A schema that accepts one example and rejects one missing field has been tested for exactly two things: the reference example, and that one missing field. It has not been tested for:

- **Coverage:** every required field is actually required. A schema that marks a field optional that should be required passes P0.2 and fails at P3, when the build pipeline encounters a manifest without the field.
- **Negative coverage:** every malformed input is rejected with a typed error. A schema that accepts `[cone].admitted = "propext"` (string) when it should be `["propext"]` (array) passes P0.2 and fails at P1, when the validator silently coerces.
- **Combination coverage:** every valid combination of optional fields is valid; every invalid combination is rejected. A schema that accepts `[build]` without `[toolchain]` and rejects `[toolchain]` without `[build]` passes P0.2 and fails at P2, when the lockfile generator needs both.
- **Boundary coverage:** empty arrays, maximum lengths, special characters, Unicode. A schema that accepts `admitted = []` passes P0.2 and fails at P1, when the cone root hash of the empty set is computed differently than expected.

The binary criterion should be replaced with a coverage criterion:

> **P0.2a (schema coverage).** The `pirtm.toml` schema has a **negative test corpus** — at minimum one test per required field (missing → rejected), one test per optional field (present-and-valid → accepted; present-and-invalid → rejected with typed error), and one test per field-type (wrong type → rejected). The corpus is checked into the repository and run on every schema change. "Validates against a reference example" is a necessary condition; the corpus is the sufficient one.

The same applies to P0.3 (`pirtm.lock`). The lockfile has additional state-dependent required fields (see Problem D below), so its corpus must include lockfiles in each state.

---

## Structural problem D — The lockfile has state-dependent required fields

`pirtm.lock` is **generated, not authored**, and it has fields whose required-ness depends on the lockfile's state:

| Field | Before build | After build |
|---|---|---|
| `[lock]`, `[project]`, `[toolchain]` | Required | Required |
| `[[dependencies]]` | Required (possibly empty) | Required |
| `[attestation].artifact_blake3` | **Absent** | **Required** |
| `[attestation].artifact_type` | **Absent** | **Required** |
| `[attestation].body_digest` | **Absent** | **Required** |

A schema that marks `artifact_blake3` as required always will reject a valid pre-build lockfile. A schema that marks it as optional always will accept a post-build lockfile that is missing its artifact pin. Neither is correct.

The schema must specify the lockfile's **state machine**:

> **P0.3a (lockfile states).** The `pirtm.lock` schema distinguishes at least three states: `pre-build` (no artifact pin), `post-build` (artifact pin present), and `stale` (artifact pin present but manifest changed since lock). Each state has its own required-field set, and the validator reports the state as part of the lockfile's parse result. A lockfile whose fields are inconsistent with its state (e.g., `artifact_blake3` present in `pre-build`, or absent in `post-build`) is `Malformed`.

This is the lockfile's equivalent of the `.holo`/`.pholo` state machine, and it is more consequential because the lockfile is the input to every build. A lockfile that passes P0.3's smoke test but is in the wrong state fails at P3 with a confusing error, and the user's response is to regenerate the lockfile — which may mask the underlying problem.

---

## Structural problem E — Toolchain Phase 0 depends on anchor Phase 0

The `[cone].admitted` field is the manifest's cone declaration. The admitted cone is measured against the anchor's preflight — the set of constants the anchor can observe. If the manifest admits a constant the anchor cannot observe, the admission is vacuous: it is declared but not measurable.

This means **toolchain Phase 0's `[cone]` schema cannot be complete without the anchor Phase 0's preflight result.** The set of admissible values for `[cone].admitted` is bounded by what the anchor can measure. A schema that permits `admitted = ["any_axiom"]` is not a schema; it is a comment field.

The dependency should be recorded:

> **P0.2b (cone admissibility).** The `[cone].admitted` field's admissible values are bounded by the anchor Phase 0's preflight result. A value that the anchor cannot observe is rejected as `UnobservableExtension` — it may be declared in prose, but it cannot be an admitted cone member. The anchor's attestation hash is recorded in the `pirtm.toml` schema's documentation so that a manifest's cone declaration can be traced to the anchor that bounded it.

This is the interaction between the two Phase 0s: the anchor determines what is measurable; the manifest schema determines what is declarable; the intersection is the admissible cone. Without the interaction, the manifest can declare anything, and the anchor's measurement is a check on a subset that may not include the declarations.

---

## Per-criterion expansion

### P0.1 — `.pirtm` grammar specification

**Proves:** there is a grammar (EBNF or equivalent), examples for every syntactic form, and a document that implementers can check against.

**Does not prove:** the grammar is **unambiguous** (every input has one parse), **complete** (every valid program is parseable), or **implementable** (P3's parsing work may find the grammar is not LL(k) or LR(k) and requires a more complex parser). These are P3's scope, but the grammar spec should state which parser class it targets so P3's work is scoped.

**Spoofing risks:**

- A grammar that is actually a **list of forms** ("comments, declarations, axiom markers, imports, composition") without production rules. The list is not a grammar; it is a table of contents.
- A grammar that omits **error forms** — what a malformed `.pirtm` looks like, and which parse errors are expected. The grammar must specify not just what is valid but what the boundaries of validity are.
- A grammar that omits **literals, operators, precedence, associativity, and scoping rules** — the mechanical parts that make a grammar implementable.

**Residual:** "examples for every syntactic form" is a coverage claim, and coverage is not countable. The grammar spec should include a **conformance corpus** — a set of `.pirtm` sources, each of which exercises a specific grammatical feature, with expected parses. The corpus is the evidence that the grammar is implemented, not just specified.

### P0.2 — `pirtm.toml` schema

Covered by Problems B and C above. The smoke test is insufficient; the corpus is the criterion.

**Additional residual:** the schema must specify **which fields are protected operations** — the manifest cone edit is a protected operation (per the plan's architectural premises), so the schema should mark `[cone].admitted` as a field whose change requires a governance record. The schema is not just a type specification; it is a **change-control specification** for protected fields.

### P0.3 — `pirtm.lock` schema

Covered by Problem D above. The state machine is the criterion.

**Additional residual:** the lockfile's **canonical serialization** is a Phase 0 concern, not a Phase 2 invention. P2.2 requires byte-identical lockfiles, which requires canonical serialization, which requires the schema to specify the canonical form: sorted keys, sorted arrays, normalized whitespace, normalized line endings. If P0.3 does not specify canonicalization, P2.2 is testing an implementation detail rather than a schema property.

### P0.4 — `.holo`/`.pholo` container decision

Covered by Problem B above. The posture is the criterion, not just the choice.

**Additional residual:** the decision must be **tested against the actual `.holo` reader**. "PIRTM sections are additive" is a claim about what a standard `.holo` reader does with unknown sections. If the reader errors on unknown sections, the claim is false and `.pholo` is forced. The Phase 0 record should include a test: a `.holo` with a PIRTM section, run through the standard reader, with the result recorded. Without the test, the decision is a guess about the reader's behavior.

### P0.5 — Versioning policy

**Proves:** there is a policy, and a compatibility matrix exists.

**Does not prove:** the policy is **specific enough to be tested**. "Major bump permits breaking changes" is a label, not a policy. The policy must specify:

- **What counts as breaking:** schema field removal, grammar form removal, required field addition, semantics change to an existing field. Each is a distinct class of break, and each requires a different migration path.
- **What counts as additive:** new optional field, new grammar form that does not conflict with existing forms, new value for a field whose type is open. Additive changes are minor bumps.
- **What counts as a patch:** bug fix with no schema change, no grammar change, no semantics change.
- **What the deprecation window is:** how many releases an old edition is supported after a new one is released. Named, not implied.
- **What the migration path is:** for each breaking change, a `pirtm migrate` command that upgrades an old artifact to the new edition, tested against a corpus of old-edition inputs.

**Spoofing risk:** a version policy that says "major = breaking" without defining breaking. Every bump is then a judgment call, and the compatibility matrix is a record of past judgments, not a policy.

**Residual:** the migration corpus has no source at Phase 0. It can be generated synthetically (downgrade a current-edition artifact to an old edition, then test migration) or accumulated from real old editions as they are released. The Phase 0 record should specify which.

### P0.6 — Schema artifacts checked into the repository

**Proves:** the schemas exist as files, not as prose.

**Does not prove:** the schemas are **used** in CI. A schema checked in but not run against the reference example is a document, not a test. The criterion should be: the schema is run on every commit, against the reference example (must pass) and the negative corpus (must fail with typed errors).

**Additional residual:** the schema artifacts should be **versioned with the specification**. A schema change is a version bump, and the schema's version must be recorded in the schema file itself (e.g., `$schema: pirtm.toml/v1`) so a reader can tell which edition a schema validates.

---

## The gate — operational meaning of "Phase 0 closed"

Phase 0 closes when:

1. **P0.1** — grammar spec exists, with production rules and a conformance corpus (not just a list of forms).
2. **P0.1a** — class 𝒞 is named, and the grammar decision's consequences for extraction, auditability, and embeddability are recorded.
3. **P0.2** — `pirtm.toml` schema exists, with a negative test corpus and a change-control specification for protected fields.
4. **P0.2a** — the corpus is run on every schema change, and both the reference example and the negative corpus pass.
5. **P0.2b** — cone admissibility is bounded by the anchor's preflight, and the anchor's attestation is recorded.
6. **P0.3** — `pirtm.lock` schema exists, with the three-state machine and canonical serialization specified.
7. **P0.4** — the `.holo`/`.pholo` decision is recorded with its security posture, and it is tested against the actual `.holo` reader.
8. **P0.5** — the version policy specifies breaking/additive/patch classes, deprecation window, and migration path; the compatibility matrix is recorded.
9. **P0.6** — all schema artifacts are checked in, versioned, and run in CI.

The gate has two states:

- **`closed`** — all of the above pass, and the schemas are used in CI. This is the operational gate.
- **`draft`** — the schemas exist but the corpus is not complete, the posture is not tested, or class 𝒞 is not named. A draft Phase 0 can proceed to Phase 1's parser work, but Phase 1's validator work is provisional until Phase 0 closes.

A Phase 0 marked `closed` on the smoke test alone is not closed; it is a draft with a mislabeled gate.

---

## Failure taxonomy specific to Phase 0

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Chronology as authority** | "The code exists, so the code is the spec" | Phase 0 is documentation, not specification | State the retrospective-normative framing explicitly |
| **Grammar as table of contents** | Forms listed, no production rules | The grammar is not implementable | Conformance corpus with expected parses |
| **Class 𝒞 unnamed** | The cone declaration's shape is not specified | The cone-carrier architecture is ad hoc | P0.1a; name the extraction, audit, and embeddability rules |
| **Posture unnamed** | `.holo` chosen without naming polyglot risk | The trust boundary is implicit | P0.4a; name the posture and its consequence |
| **Smoke test as schema test** | One reference example, one missing field | The schema's coverage is unknown | Negative test corpus, one test per field and per type |
| **Lockfile state ignored** | `artifact_blake3` required always or optional always | Pre-build and post-build lockfiles are both misclassified | P0.3a; three-state machine |
| **Canonicalization deferred** | P2.2 tests byte-identical lockfiles with no canonical form specified | Byte-identity is an implementation detail, not a schema property | Specify canonical serialization in P0.3 |
| **Cone unobservability** | Manifest admits a constant the anchor cannot see | The admission is vacuous | P0.2b; bound admissibility by preflight |
| **Version policy as label** | "Major = breaking" without defining breaking | Every bump is a judgment call | Specify breaking/additive/patch classes and migration path |
| **Schema in repo, not in CI** | Schema file exists; no test runs it | The schema is a document, not a test | P0.6; schema run on every commit |
| **`.holo` decision untested** | "Additive" assumed without testing the reader | The decision is a guess about reader behavior | Test against the actual reader |
| **Deprecation unspecified** | Old editions supported "for a while" | Users cannot plan migrations | Named deprecation window |

---

## What Phase 0 does not establish

- **That the grammar is implementable.** That is P3's parser work. Phase 0 specifies what the grammar is; P3 demonstrates it can be parsed.
- **That the schemas are complete.** That is P5's fuzzing work. Phase 0 specifies the schemas and a negative corpus; P5 fuzzes them against generated inputs.
- **That the `.holo` reader tolerates PIRTM sections.** That is P4's reader work. Phase 0 tests one decision against one reader; P4 builds the reader that actually consumes the sections.
- **That the version policy is adopted by any tool.** That is P3+ implementation. Phase 0 writes the policy; P7 enforces it.
- **That the schemas are the right schemas.** Phase 0 specifies what the formats are; whether they are the *correct* formats for the artifact family's purposes is a design question that no AC can settle.
- **That the retrospective-normative framing is honored.** Phase 0 states the framing; whether the existing prototypes are actually revised to conform is a governance question, not a specification question. The first test is P1: does the parser accept the prototype's `.pirtm` sources, or does it reject them? If it rejects them, the prototype is revised, not the grammar.

---

## "Closed" vs. "witnessed"

Phase 0 can close without being witnessed. The two states:

- **`closed, unwitnessed`** — the artifacts exist, the corpus is run, the gate passes. This is the likely state for a first Phase 0.
- **`closed, witnessed`** — the artifacts exist, and at least one external party has reproduced the conformance corpus and the negative test corpus. This is the state that makes the specification authoritative in a way that "self-produced" does not.

The distinction matters because the specification's authority comes from being checkable by anyone, not from being checked by its author. A schema that validates in the author's CI and nowhere else is a local convention, not a specification. The Phase 0 record should say which state it is in.

---

## The one-sentence summary of Phase 0

> Phase 0 specifies the formats — `.pirtm` grammar with class 𝒞, `pirtm.toml` schema with a negative corpus and cone admissibility bounded by the anchor, `pirtm.lock` schema with a three-state machine and canonical serialization, `.holo`/`.pholo` decision with its security posture, and version policy with testable breaking/additive/patch classes — and it is complete when the specification is normative (the prototypes are revised to match it), the corpus is run in CI, and the gate is marked `closed` or `draft` with the distinction stated, because a Phase 0 that is documentation with a specification's label is the failure mode the plan exists to prevent.
