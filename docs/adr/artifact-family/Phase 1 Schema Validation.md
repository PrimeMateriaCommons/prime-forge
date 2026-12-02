# Phase 1 — Schema Validation, Expanded

## What Phase 1 actually is

Phase 1 is the **fail-closed boundary**. Before it, the formats are specifications — documents that describe what a `.pirtm`, `pirtm.toml`, or `pirtm.lock` is supposed to look like. After it, the formats are *enforced* — the tool refuses to process anything that does not match, and the refusal is the diagnostic.

That is a deliberate inversion of the default. Most parsers are permissive: they accept what they can, recover from what they can't, and best-effort through the rest. The result is that a malformed input becomes a *possible* valid input, and the ambiguity propagates into every downstream phase. A fail-closed parser turns malformed input into a *typed refusal*, and the refusal is the product: it names what failed, where, and why, so the user's remediation is unambiguous.

The opening sentence of the goal — "Malformed input is `Malformed`, not best-effort parse" — is therefore the most important design decision in the phase, and it is the one most likely to be quietly reversed by convenience. Every acceptance criterion below is in service of that decision.

Phase 1 has four structural problems that must be resolved before the criteria can be evaluated. They are not defects in the plan; they are consequences of what the phase is trying to enforce, and they surface here because this is the first phase that turns specs into code.

---

## Structural problem A — The declared cone is not the actual cone, and the canonicalization is shared

P1.4 computes a **cone root hash** from `pirtm.toml`'s `[cone].admitted`. That hash is stored in `pirtm.lock` (P2.4) and compared against the **actual cone** at build time (P3.3). But the actual cone — what the compiled Lean actually depends on — is measured by `#print axioms` in the trust track, not by P1.4.

The two are different computations on different artifacts:

| | Declared cone (P1.4) | Actual cone (trust track) |
|---|---|---|
| Input | `[cone].admitted` in the manifest | `#print axioms` on the compiled Lean |
| Output | A canonical hash of the declaration | A per-theorem set of axiom names |
| Produced by | P1.4's canonicalizer | Trust-track Phase 1's measurement |
| Consumed by | P2.4 (lockfile), P3.3 (build check) | P3.3 (build check) |

**P1.4 does not establish that the declared cone matches the actual cone.** It establishes that the declared cone has a *stable, deterministic hash*. The agreement is P3.3's job. That boundary is correct — P1.4 cannot measure the compiled Lean; it can only hash the declaration.

But the boundary has a load-bearing dependency: **the canonicalization P1.4 uses must be the same canonicalization P3.3 uses.** If P1.4 normalizes `«propext»` to `propext` and P3.3 does not, the comparison compares apples to oranges. If P1.4 strips whitespace and P3.3 preserves it, the hash matches the declaration but not the measurement. The canonicalization is the shared instrument, and a bug in it becomes a false agreement or a false disagreement at P3.3 — neither of which is caught until a real divergence (or a real agreement) is misclassified.

**The canonicalization must therefore be specified once, in P0.3, and used by both P1.4 and P3.3.** P1.4 tests the implementation; P3.3 consumes its output. The two phases cite the same spec, and the spec is a P0 deliverable, not a P1 invention.

---

## Structural problem B — The refusal taxonomy is incomplete, and P1.6 will force the discovery

P1.5 names four reason classes: `malformed`, `absent`, `semantic_violation`, `parser_limitation`. The four are a starting point. They are not exhaustive, and the criterion that forces the incompleteness to surface is P1.6 — "0 untyped errors."

The right test for a refusal taxonomy is **remediation-distinctness**: two failures with the same `reason_class` should have the same remediation, and two failures with different remediations should have different classes. The four stated classes fail that test at several points:

| State | Current class | Actual remediation | Needs its own class? |
|---|---|---|---|
| Lockfile stale (manifest changed) | `semantic_violation` or `malformed` | "Run `pirtm lock`" | **Yes** — `stale` |
| Edition not supported by this tool | `semantic_violation` | "Use a different tool version or migrate" | **Yes** — `unsupported_edition` |
| TOML key appears twice | `malformed` (if strict) | "Remove the duplicate" | Maybe — `duplicate` |
| Value is syntactically valid but too large (e.g., 10⁶ cone entries) | `semantic_violation` | "Reduce the size" | Maybe — `unbounded` |
| Input could be parsed two ways (relevant for CNL grammar) | `parser_limitation` | "Disambiguate" | Maybe — `ambiguous` |
| Unknown field (strict schema) | `malformed` | "Remove the field" | Depends on schema policy |

P1.6's "0 untyped errors" is what forces the gap into the open: if a fuzzer produces a failure that does not fit the four classes, that is a **finding**, and the response is to add the class by documented decision — not to throw out the input or to force-fit it into `malformed`.

**The class set is a versioned artifact.** A class added in Phase 1 does not retroactively change Phase 0's spec; it extends it, with a record of the discovery (which fuzz input, which axis, which remediation). The taxonomy grows by decision, not by accident.

The other half of the taxonomy is **precedence**. A single input can fail multiple ways — malformed TOML *and* a missing cone, but you cannot know about the cone because the TOML did not parse. The refusal that fires is the one the user can act on. The precedence rules should be:

1. **Syntax** before structure (cannot validate fields you cannot parse).
2. **Structure** before semantics (a well-formed document with the wrong values is a different problem from a malformed document).
3. **Semantics** before policy (a valid declaration that violates a policy is a policy problem, not a parse problem).
4. **Staleness** last (the lockfile must be well-formed and semantically valid before it can be judged stale).

A refusal that reports "missing cone" when the real problem is "malformed TOML" is a *diagnostic failure* — it sends the user to the wrong file. The precedence rules are what prevent it, and they belong in P1.5's spec, not in the implementation's ad hoc ordering.

---

## Structural problem C — Stale is not Malformed

P1.3 says: "a lockfile whose `[project].manifest_hash` does not match the current `pirtm.toml` produces `Malformed`." That conflates two different states:

- **Stale** — the lockfile is well-formed and structurally valid, but the manifest changed after the lockfile was generated. The lockfile is out of date. Remediation: `pirtm lock`. Exit code: 1 (drift). This is the **normal state after a manifest edit**.
- **Malformed** — the lockfile is syntactically invalid or structurally inconsistent (missing field, non-hex hash, schema violation). The lockfile is corrupt. Remediation: regenerate or investigate. Exit code: 2 (error).

A stale lockfile is not an error — it is the expected intermediate state between `pirtm.toml` change and `pirtm lock`. Calling it "Malformed" makes the normal workflow produce a *corruption* error, which is both misleading and wrong. It also propagates:

- **P2.5** (`pirtm lock --check`) would exit non-zero with a "malformed" diagnostic when the correct behavior is "stale, regenerate."
- **P3.4** (refuse on stale lock) would refuse with `P3-REFUSAL-MALFORMED-LOCK` instead of `P3-REFUSAL-STALE-LOCK`, and the remediation in the error message would be wrong.
- **CI integration (P6)** would treat a normal manifest edit as a red build until the lockfile is regenerated — which is correct behavior, but with the wrong *reason*, which matters when the developer is debugging the CI failure.

The correct refusal is `P1-REFUSAL-STALE-LOCK`, with class `stale`, remediation "run `pirtm lock`," and a distinct exit code. This is a real design error in the stated P1.3, and it is cheapest to fix now — after P2 and P3 are built around the wrong refusal, fixing it is a refactor across three phases.

---

## Structural problem D — Canonicalization is one-axis

P1.4's test is **permutation-invariance**: the same admitted set in different order produces the same root hash. That covers one axis. It does not cover the others, and the canonicalization must be **total** (every valid declaration has exactly one canonical form) and **injective up to intended equivalence** (two declarations that are *intended* to be the same have the same hash; two that are *intended* to be different do not).

The under-specified axes:

| Axis | Question | Required behavior | Test |
|---|---|---|---|
| **Ordering** | Does `[A, B]` hash the same as `[B, A]`? | Yes — it is a set, not a list | P1.4 (permutation) |
| **Duplicates** | Does `[A, A]` hash the same as `[A]`? | Yes — dedupe before hashing | P1.4b (dedupe) |
| **Whitespace** | Does `[ A , B ]` hash the same as `[A,B]`? | Yes — strip after parsing | P1.4c (whitespace) |
| **Unicode normalization** | Does `Classical.choıce` (dotless i) hash the same as `Classical.choice`? | No — different identifiers; but the *normalization form* (NFC/NFD) must be fixed and documented | P1.4d (Unicode) |
| **Lean name escaping** | Does `«propext»` hash the same as `propext`? | Yes — they are the same name in Lean's syntax | P1.4e (escaping) |
| **Hash function** | Is it BLAKE3, SHA-256, something else? | Must be named in the spec | P0.3 / P1.4f |
| **Encoding** | Length-prefixed? Delimiter-separated? UTF-8? | Must be specified; the encoding is part of the hash's meaning | P0.3 / P1.4f |

The permutation test is necessary but not sufficient. P1.4 should be expanded to a **canonicalization spec** (a P0.3 deliverable) plus a **property test per axis**. The spec is the artifact; P1.4 tests the implementation. The permutation test is one of six, not the whole of P1.4.

---

## Structural problem E — Error locations are present, not accurate

P1.1 says: "an invalid file produces a typed refusal with the error location." **Presence is tested; accuracy is not.** A refusal with a wrong location is *worse* than no location, because it sends the user to the wrong place and they conclude the parser is broken.

Line/column off-by-one errors are the most common parser bug — the parser reports the position *after* the offending token, or the start of the enclosing construct rather than the specific failure. The test that catches this is a **known-bad corpus**: a small set of invalid inputs with expected line/column locations, checked against the parser's actual output. P1.1 as written tests that a location exists; P1.1 expanded tests that the location is *correct*.

The same applies to the error message: a refusal that says "invalid token at 3:14" without naming the token is less diagnostic than one that says "expected `]`, found `,` at 3:14." The message is part of the refusal, not an afterthought.

---

## Per-criterion expansion

### P1.1 — The `.pirtm` parser

**Proves:** a valid `.pirtm` file parses to a well-formed AST; an invalid file produces a typed refusal with the error location.

**Does not prove:** the parser is *complete* for all `.pirtm` sources (that is P5's fuzzing and P3's integration); the parser's semantic checks are correct (that is P3's build); the AST is *correct* (that is the AST schema, below); the location is accurate (Problem E).

**Spoofing risk — the error-node AST.** A parser that accepts everything and returns "AST with an error node" for invalid input passes "valid → AST" and fails "invalid → refusal." The negative control is the key: a known invalid input must produce a *typed refusal*, not an AST. The criterion as written catches this if the test suite includes the negative control; it does not catch it if the suite only tests the happy path.

**Spoofing risk — the malformed AST.** A parser that returns a well-formed AST for a valid file passes the "parses" test; but if the AST itself is malformed (missing fields, wrong nesting), the downstream phases fail in unpredictable ways. The AST schema should be its own artifact, and the parser's output should *validate against the AST schema* as part of P1.1, not as a downstream check.

**Residual:** the parser's error *message* is not specified. A refusal that names the token and the expected alternatives is more diagnostic than one that does not, but P1.1 only requires a typed refusal with a location. The message quality is a P1 quality concern, not a P1.1 criterion, but it should be tested (see the known-bad corpus, Problem E).

### P1.2 — The `pirtm.toml` validator

**Proves:** a valid manifest validates; each of the four named cases (missing `[project]`, missing `[cone]`, invalid `[cone].composition`, malformed TOML syntax) produces a distinct typed refusal.

**Does not prove:** the four named cases are exhaustive. The schema may have ten required fields; P1.2 as written tests four. The remaining six are untested.

**The "each of" list is a sample, not the surface.** The criterion should be **generated from the schema**: for every required field in P0.2's schema, a missing-field test; for every typed field, a malformed-value test. The refusal matrix is (field × missing/malformed), and it is generated from the schema, not hand-listed. The four named cases are what the sample looks like, not the whole of the coverage.

**Residual:** the schema itself may be incomplete (P0.2's job). P1.2 tests the implementation of the schema; it does not test that the schema captures what the manifest is *for*. That is P0's scope.

### P1.3 — The `pirtm.lock` validator

**Proves:** a valid lockfile validates; a lockfile whose `[project].manifest_hash` does not match the current manifest produces a typed refusal.

**The stale-vs-malformed problem (Problem C) means the criterion is currently wrong.** The correct criterion splits into two:

- **P1.3a** — A structurally valid lockfile validates.
- **P1.3b** — A structurally invalid lockfile (missing field, non-hex hash, schema violation) produces `P1-REFUSAL-MALFORMED-LOCK`.
- **P1.3c** — A structurally valid lockfile whose `manifest_hash` does not match the current manifest produces `P1-REFUSAL-STALE-LOCK` (class `stale`), not `Malformed`.

**Does not prove:** the lockfile's *semantic consistency with the artifact* — a lockfile with a well-formed `artifact_blake3` that does not match any built artifact passes P1.3 and fails P4.4. The boundary is: P1 validates the lockfile *as a document*; P3 and P4 validate it *as a receipt for a build*.

### P1.4 — Cone root hash determinism

**Proves:** the canonicalization is permutation-invariant.

**Does not prove:** the canonicalization is total, injective, Unicode-stable, escaping-stable, or duplicate-collapsing (Problem D). The permutation test is one of six axes; the others are P1.4's expansion.

**The criterion should be:** the canonicalization spec exists (P0.3), the implementation is property-tested per axis (ordering, duplicates, whitespace, Unicode, escaping, hash function, encoding), and the implementation is the *same function* P3.3 uses for the declared-vs-actual comparison (Problem A).

**Residual:** the canonicalization is correct for the spec, but the spec itself may not capture the *intended* equivalence. If the spec says "normalize to NFD" but the measurement uses NFC, the canonicalization is correct by its own spec and wrong for the comparison. The spec and the measurement must agree on the normalization form, and that agreement is a P0.3 concern that P1.4 inherits.

### P1.5 — `reason_class` on every refusal

**Proves:** every refusal carries a class from {`malformed`, `absent`, `semantic_violation`, `parser_limitation`}.

**Does not prove:** the four classes are exhaustive (Problem B), or that the precedence rules are correct (Problem B). The criterion as written is a *type check* — every refusal has a `reason_class` field — not a *completeness check*.

**The criterion should be:**

- Every refusal carries a `reason_class`.
- The classes are **remediation-distinct** (two failures with the same class have the same remediation; two failures with different remediations have different classes).
- The precedence rules are specified and tested (syntax before structure, structure before semantics, semantics before policy, staleness last).
- The class set is a versioned artifact; new classes are added by documented decision, not by ad hoc extension.

### P1.6 — Property testing against a fuzzing corpus

**Proves:** 1,000 generated inputs produce 0 panics and 0 untyped errors.

**Does not prove:** the corpus is representative (grammar-generated inputs test the parser against its own spec, not against real-world inputs); the fuzzer runs long enough (1,000 is a floor, not a target); the coverage is measured (branch coverage of the parser and validators is the real signal); the validators are *correct* (fuzzing finds crashes, not wrong answers — wrong answers are property tests).

**The criterion should be:**

- **Grammar-fuzzing:** inputs generated from the P0.1 grammar, minimum 1,000 per CI run, 0 panics, 0 unclassified errors.
- **Real-world corpus fuzzing:** a checked-in corpus of hand-written inputs (hand-edited TOMLs, BOM-prefixed files, CRLF line endings, tabs vs spaces, comments with Unicode, deeply nested tables, very long lines), run on every commit.
- **Differential fuzzing:** the same inputs through a reference TOML parser (`toml` crate, `tomlkit`, etc.); discrepancies are findings (PIRTM stricter is acceptable if documented; PIRTM looser is a bug).
- **Coverage measurement:** branch coverage of the parser and validators, reported per commit; the threshold is a P1 decision, not a P6 one.
- **Corpus growth:** the fuzzing corpus grows with each CI run; the committed corpus is the union of all runs.

**Residual:** fuzzing finds crashes and panics, not wrong answers. A validator that accepts everything and returns "valid" passes the "0 panics" test and fails the property tests. The property tests (round-trip, invariant) are what catch wrong answers; the fuzzer is what catches crashes. Both are needed.

---

## The gate — operational meaning of "Phase 1 closed"

Phase 1 closes when:

1. **The schema is enforced** (P1.1–P1.3, with the stale-vs-malformed split).
2. **The refusal taxonomy is remediation-distinct and precedence-ordered** (P1.5, expanded).
3. **The canonicalization is specified per-axis and tested per-axis** (P1.4, expanded, with the shared-spec dependency on P3.3).
4. **The error locations are accurate, not just present** (P1.1, with the known-bad corpus).
5. **The fuzzing corpus includes grammar-generated and real-world inputs** (P1.6, expanded).
6. **The edition-mismatch case is classified** (Problem B, `unsupported_edition`).

A Phase 1 that passes the six stated criteria but has an incomplete taxonomy, a one-axis canonicalization, a stale-vs-malformed conflation, or grammar-only fuzzing is **provisional**, not closed. The distinction matters because P2 (lockfile generation) and P3 (build pipeline) depend on the refusal classes and the canonicalization — a provisional Phase 1 that is cited as closed propagates the incompleteness into the build.

---

## Failure taxonomy specific to Phase 1

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Parser accepts everything** | "valid → AST" passes; "invalid → refusal" fails | The parser is a pretty-printer | Negative control: known invalid must refuse |
| **Parser returns error-node AST** | "parses" passes; AST is malformed | The parser defers errors to the consumer | AST schema; parser output validates against it |
| **Location off-by-one** | Refusal has a location; it points to the wrong line | The user is sent to the wrong place | Known-bad corpus with expected locations |
| **Taxonomy incomplete** | Fuzzer finds a failure with no class | The four classes are not exhaustive | "0 unclassified errors"; classes grow by documented decision |
| **Taxonomy non-remediation-distinct** | Two failures with the same class need different fixes | The class is a label, not a diagnosis | Remediation-distinctness test |
| **Precedence wrong** | "Missing cone" reported when TOML is malformed | The user is sent to the wrong file | Precedence rules: syntax before structure before semantics before policy |
| **Stale = Malformed** | Normal manifest edit produces "corruption" | The normal workflow reports an error as corruption | `P1-REFUSAL-STALE-LOCK`; distinct exit codes |
| **Canonicalization one-axis** | Permutation passes; duplicate/Unicode/escaping tests fail | The hash is not a receipt for the declaration | Per-axis tests; spec in P0.3 |
| **Canonicalization ≠ measurement** | P1.4 hash is deterministic; P3.3 comparison is apples-to-oranges | The lockfile certifies a declaration the kernel does not see | Shared canonicalization spec; P1.4 and P3.3 cite the same P0.3 artifact |
| **Edition mismatch unclassified** | First edition bump produces "untyped" error | The compatibility policy is not implemented | `unsupported_edition` class; P0.5 policy implemented in P1 |
| **Grammar-fuzzed only** | 1,000 inputs all syntactically valid | The parser is tested against its spec, not against users | Real-world corpus (hand-edited TOMLs, BOM, CRLF, tabs) |
| **Fuzzing too short** | 1,000 inputs is the whole run | Crashes are found by users, not CI | Time-based fuzzing; corpus growth; coverage measurement |
| **Differential silence** | No comparison against reference TOML parser | Divergences from the reference are invisible | Differential fuzzing; discrepancies documented |

---

## What Phase 1 does not establish

The stated three:

1. **Parser correctness for all sources** — P5's fuzzing and P3's integration.
2. **Cone root hash agreement with the kernel's actual cone** — P3's build pipeline; P1.4 computes the *declared* cone, not the *actual* cone.
3. **Validator performance** — P6's benchmarks.

The expanded set:

4. **Refusal taxonomy completeness** — the four classes are a starting point; P1.6's "0 unclassified errors" is what discovers the gaps, and the discovery is a Phase 1 finding, not a Phase 2+ concern.
5. **Canonicalization correctness on axes other than ordering** — the permutation test is one of six; the others are P1.4's expansion, not a Phase 2 concern.
6. **Semantic validation of the declaration** — P1 validates that the declaration is *structurally* valid (a set of strings). It does not validate that the declaration is *semantically* the right cone — that is P3.3 (declared vs actual) and the trust track (is the actual cone the right one?).
7. **Error location accuracy** — presence is tested; accuracy is a Phase 1 quality criterion, not a Phase 2 concern.
8. **Edition handling** — the compatibility policy is P0.5; the validators implement it, and the edition-mismatch refusal is Phase 1's.
9. **The AST schema** — P1.1 requires a well-formed AST, but the AST schema is a P0.1 deliverable. P1.1 tests the parser's output against it; it does not establish that the AST schema captures what the parser is *for*.

---

## "Closed" vs "closed and fuzzed"

Phase 0 had the "closed vs witnessed" distinction: a closed Phase 0 with an unwitnessed attestation was honest; a closed Phase 0 cited as witnessed was not. Phase 1 has an analogous distinction: **closed vs closed and fuzzed**.

- **Closed:** the six criteria (expanded) pass on the *stated* corpus — grammar-generated inputs, the named missing-field cases, the permutation test.
- **Closed and fuzzed:** the criteria pass on a *real-world corpus* — hand-edited TOMLs, BOM-prefixed files, CRLF line endings, tabs vs spaces, comments with Unicode, deeply nested tables — plus differential comparison against a reference TOML parser.

A Phase 1 that is closed but not fuzzed is a parser that handles the grammar and has never seen what users write. That is the exact failure mode the phase exists to prevent, and the distinction should be recorded in the phase's gate: `status: closed | closed_and_fuzzed`, with `closed` being the minimum and `closed_and_fuzzed` being the target.

---

## Connection to the trust track

The tooling-track P1.4 and the trust-track Phase 1 (measure PIRTM v1's cone) are the two sides of the same audit:

- **Tooling P1.4** computes the *declared* cone hash from the manifest.
- **Trust-track Phase 1** measures the *actual* cone from `#print axioms`.
- **Tooling P3.3** compares them at build time.

The canonicalization is the shared instrument. If P1.4's canonicalization and the trust-track measurement disagree on normalization, the comparison at P3.3 is invalid — and neither side is wrong by its own spec. The shared spec is a P0.3 artifact, and P1.4 and the trust track must both cite it.

The connection also runs the other way: the refusal classes P1 produces are the classes P3's build check inherits. A `stale` lockfile refused at P1 is the same `stale` state P3.4 refuses at build; if P1 calls it `malformed` and P3 calls it `stale`, the two phases disagree on the same file. The taxonomy is a cross-phase contract, not a P1-local decision.

---

## The one-sentence summary

> Phase 1 is the fail-closed boundary — every input validated, every failure typed, every refusal diagnostic — and it is complete when the taxonomy covers the states that are *not* malformed (stale, unsupported edition), the canonicalization is per-axis and shared with the measurement, the error locations are accurate and not just present, and the fuzzing corpus includes what people write, not just what the grammar generates — because a validator that fails closed on the grammar but not on the user is a validator that fails open at exactly the moment it matters.
