# Cross-phase Invariants, Expanded

## What this document actually is

The Cross-phase invariants document is the plan's **constitution**. Every other phase document describes what a phase will do; this one describes the rules that hold across every phase, the preconditions they establish, and — most importantly — the claims the plan does *not* make. It is the document a reviewer consults when they want to know whether the plan's discipline is real, and the document a reader consults when they want to know what the plan is not claiming.

Its brevity is deliberate. Seven invariants, twelve preconditions, eight not-established items, one verdict. The document is short because it is doing one thing: stating the plan's constraints. It is not doing the thing every other phase document does — describing a phase's deliverables, criteria, and residuals.

That single-purpose scope is also the document's central vulnerability. The plan's thesis, stated in the first invariant, is: **"a specification is a claim, and a test is the evidence."** The invariants document is a specification. Its tests are the phases' completion criteria. And the phases' completion criteria are not all tests — several are descriptions ("the schema exists," "the doc cross-references the other doc"), and the invariants themselves are not tested at all. The document that establishes test-as-evidence does not test itself.

That is the through-line of every structural problem below. The document's honesty is real — its "what this plan does not establish" section is the most careful section in the entire plan — and honesty is not the same as auditability. A claim that is honestly declared and never tested is a claim whose violation is a matter of interpretation.

The document has seven structural problems that must be resolved before its invariants can be relied on.

---

## Structural problem A — The invariants are declared, not audited

The seven invariants are statements about how the phases behave. None of them is associated with a test that confirms the behavior.

| Invariant | What it says | What would audit it |
|---|---|---|
| 1. Tests are the evidence | Phase criteria are tests, not descriptions | A per-phase classification of each criterion as `test` or `description`, with the tests' evidence checked in |
| 2. Every phase declares its residual | Each phase names what it does not establish | A comparison of each phase's declared residual against an external review's findings |
| 3. The chain's verdict is unchanged | The plan does not advance `NOT_EVALUATED` | A post-phase check that the verdict is still `NOT_EVALUATED`, with the tooling track's completion recorded separately |
| 4. The four-party structure is preserved | PRIME-side tool, external auditors, Qortara governance | A continuous access-control test (P8.5's expansion, Problem C) |
| 5. The tool is not the proof | The tool verifies consistency; the chain verifies soundness | A statement of what each tool verdict *means*, and a check that no phase's record cites a tool verdict as a soundness claim |
| 6. The not-established list is preserved | The plan makes none of eight named claims | A per-phase record that confirms none of the eight claims was made |
| 7. No phase advances the template's P2/P4/P6 | The two tracks are separate; the coupling is in P8 | A specification of what "advance" means, and a check that P8's extension does not satisfy the template's preconditions for the template's sources |

The plan's thesis is "tests are the evidence." The invariants are not tested. That is the document's foundational inconsistency, and it is the one that every other problem below inherits.

**The criterion should be** a per-invariant audit record: for each of the seven, the document states how the invariant is audited, where the audit lives, and what a violation looks like. An invariant without an audit is a declaration, not an invariant.

---

## Structural problem B — Invariant 1 is false for the plan's own phases

Invariant 1 says: "Every phase's completion criteria are tests, not descriptions." Several of the plan's criteria are descriptions:

- **P0.1** — "the `.pirtm` grammar specification exists as a normative document." That is a description of a document's existence; it is not a test of the document's correctness.
- **P0.4** — "the `.holo`/`.pholo` container decision is recorded." A decision recorded is not a decision tested.
- **P0.5** — "versioning policy is recorded." Same.
- **P4.4** — "the reader correctly identifies its sections." "Correctly" is a test if there is a spec to compare against, and P4's expansion (Problem G) showed the spec is P0.4's, not P4's.
- **P8.4** — "the chain's docs and the PIRTM docs cross-reference each other." A cross-reference that resolves is a description; a cross-reference that is *accurate* is a test (Problem G).
- **P8.5** — "the four-party structure is preserved." A structure asserted is a description; a structure continuously tested is a test (Problem C).

The invariant should distinguish three categories:

| Category | Definition | Example |
|---|---|---|
| **Description** | A statement about an artifact's existence or content; auditable by inspection | "The spec exists" |
| **Test** | A statement whose satisfaction is observable by a third party who does not trust the implementer | "The parser rejects a known-invalid input with a specific refusal" |
| **Assertion** | A statement whose satisfaction requires trusting the implementer's judgment | "The structure is preserved" |

The plan's criteria are a mix. Invariant 1 should say: **every phase's criteria are classified as description, test, or assertion, and the assertions are minimized.** A phase whose criteria are mostly assertions has not established much, however many criteria it has.

---

## Structural problem C — Invariant 2 is satisfied in form and violated in substance

Invariant 2 says: "Every phase declares its residual." The plan's phases do declare their residuals — each has a "what Phase N does not establish" section. The invariant is formally satisfied.

But the residuals are incomplete. Every expansion in this conversation found residuals the plan's sections do not name:

| Phase | Plan's declared residual | Expansion's additional residual |
|---|---|---|
| P1 | Parser correctness; cone hash agreement; performance | Taxonomy completeness; canonicalization axes; stale-vs-malformed split |
| P2 | Artifact pin; dependency graph coverage; cross-platform reproducibility | Partial-receipt schema; determinism enumeration; pin sufficiency; bootstrap; five-state `--check`; protection interface |
| P3 | Compiler correctness; runtime behavior; production safety | Three operation verdicts; atomicity model; lockfile mutation; cone cache; build-script sandbox |
| P4 | Runtime correctness; execution safety; format stability | Verifier trust model; `cone_matches_admitted` interpretation; signature; combination rules; golden fixtures; unknown-section policy |
| P5 | Real-world input coverage; benchmark meaning; adversarial correctness | Oracle independence; coverage measurement; differential dependencies; cross-platform feasibility; continuous fuzzing; negative-test discipline; mutation testing |
| P6 | Infrastructure availability; regression coverage; admin bypass | Gates on provisional criteria; commands-as-properties; continuous branch-protection testing; docs correctness; PR-comment schema; time-budget enforcement; forward references; trust-track status |
| P7 | Release security; adoption; maintainer compliance | Breaking-change detector; migration corpus source; generated matrix; deprecation clock; signed release; clean-room procedure; changelog proxies; version-policy completeness |
| P8 | Chain verdict; cone establishment; governance establishment | Claim-scope; trust-track dependency; four-party continuous test; template extension direction; read capability; Phase 7 evidence rules; cross-reference correctness; bridge coverage |

The pattern is consistent: **the plan's declared residuals are the ones the implementer knows about; the expansions' residuals are the ones an external reviewer would find.** Invariant 2 is satisfied if the residual is the implementer's; it is violated if the residual is the reviewer's.

**The criterion should be** that each phase's residual is compared against an external review's findings, and the residual is updated to include the reviewer's findings. A phase that declares only its known residual has declared the residual it could see, not the residual that exists.

---

## Structural problem D — Invariant 3 is stated at the bottom of the plan, where readers may not reach it

Invariant 3 says: "The chain's verdict is unchanged." It is the plan's most important claim and the one most likely to be misread — a reader who reads P0–P8 as the whole strategy naturally concludes that the chain's verdict changes when P8 completes, because P8 is the chain integration phase and its goal says "the artifact family is consumed by the rest of the chain."

The invariant is correct and it is stated in the wrong place. It belongs in the plan's preamble, next to the claim-scope declaration (P8's Problem A), not in a section titled "what this plan does not establish" at the bottom of the document. A reader who reads P8's goal and stops has read "is consumed" and has not read "does not advance the verdict."

**The criterion should be** that Invariant 3 appears twice: in the preamble, as a claim-scope declaration ("this plan establishes the tooling track's capability; the chain's verdict is unchanged"), and in the not-established list, as the detailed statement. A claim about what the plan does not do is a claim that must be visible before the reader forms the wrong conclusion.

---

## Structural problem E — Invariant 4 is organizational, and the document treats it as technological

Invariant 4 says: "The four-party structure is preserved." The four parties are PRIME (the tool), LexLean (external auditor), PrismPM (external auditor), and Qortara (governance).

The structure is organizational. Whether it is preserved depends on repository permissions, signing keys, branch protection (P6's Problem C), and the governance rules. The document asserts the structure as if it were a property of the code, and it is a property of the configuration.

The P8.5 auditor-independence test is a test of the configuration at one moment. The invariant is a claim about the configuration continuously. The two are different, and the document does not distinguish them.

**The criterion should be** that Invariant 4 is stated as a configuration property, with the access controls documented (P8.5a), the controls continuously tested (P8.5b), and the modification detectable (P8.5d). An invariant that is asserted is a convention; an invariant that is continuously tested is a property.

---

## Structural problem F — Invariant 5 is the load-bearing one and the least specified

Invariant 5 says: "The tool is not the proof." The toolchain verifies that the artifact matches the manifest and the lockfile. It does not prove the artifact's runtime is correct; that is the chain's verification.

The invariant is the two-audit split, stated as a cross-phase rule. It is correct, it is important, and it is *underspecified in the way that matters*. What does "the tool's verdict" mean? P4's two-audit report has sub-verdicts (`artifact_readable`, `body_digest_match`, `artifact_blake3_match`, `cone_matches_admitted`, `attestation_valid`) and an overall verdict (`verified`, `partial`, `failed`). The invariant does not say what `verified` *means*.

If `verified` means "the artifact matches the lockfile," the invariant holds. If `verified` is *read* as "the artifact is correct," the invariant is violated by the reader's interpretation, not by the tool's claim. The tool did not claim correctness; the citation did. The invariant's job is to prevent the citation, and the plan's documentation should state what each verdict means.

**The criterion should be** that each tool verdict's meaning is specified in P4's expansion (Problem A's interpretation A1–A4), and that the plan's documentation states it in the same terms. A `verified` verdict that a consumer reads as a correctness claim is the invariant's violation, and the fix is the consumer's documentation, not the tool's behavior.

---

## Structural problem G — Invariant 6's list is honest and not actionable

Invariant 6 says: "The not-established list is preserved." The list has eight items. The invariant says the plan makes none of those claims.

The list is honest. It is also not actionable: for each item, the document says what is not established and does not say what *would* establish it. That omission matters because "not established" is a statement about the current state, and a reader who wants the item established has no path.

For each item, the expansion should name what would establish it and where it lives:

| Not-established item | What would establish it | Where it lives |
|---|---|---|
| **No crossing** | The chain's evaluation of a Phase 7 package | The chain's own evaluation; P8 supplies the package |
| **No witnessed Phase 6** | Continuous enforcement (P6's expansion) plus external audit | P6's expansion and the trust track's T7 |
| **No governance authorization** | Qortara's check on a protected operation | P2's expansion (Problem F) and Qortara's governance |
| **No license legality claim** | A legal review of the license boundary | P7's expansion (Problem H) and outside counsel |
| **No receipt soundness claim** | P4's signature plus the trust track's receipt anchoring | P4's expansion (Problem C) and the trust track's T6 |
| **No consumer verifier correctness claim** | P4's verifier being independently checkable plus the trust track's audit | P4's expansion (Problem B) and T7 |
| **No generation-level DDC** | (Undefined in the plan — the term is not defined) | Wherever the term is defined |
| **No revocation reach** | A key-revocation mechanism in P4/P7's signature scheme plus the trust track's governance | P4/P7's expansions and T7 |

The list's value is that it says what the plan does *not* claim. The list's gap is that it does not say what *would* claim it, and a reader who wants the claim has no path.

---

## Structural problem H — Invariant 7's "advance" is undefined, and the tension with P8 is unaddressed

Invariant 7 says: "No phase advances P2/P4/P6 of the template." The template's preconditions are P1–P11; PIRTM's are Q1–Q12; the two are separate.

P8's deliverables say the template's mechanisms are extended to `.pirtm`. That extension is *arguably* an advance of the template's P2 (README cone declaration), P9 (structural removal), and P11 (format spec), because the extension is a change to the template's mechanisms, even if it is for a new format. The invariant says "no advance," and P8's deliverable says "extends," and the two are in tension.

The tension is resolvable if "advance" is defined as **"satisfies the template's precondition for the template's own sources."** The extension satisfies the template's precondition for `.pirtm` sources, which is a different claim. The invariant holds because the template's P2 is about the template's sources, and P8's extension is about `.pirtm` sources.

But the definition is not in the document. A reader who reads P8's "extends the template's mechanisms" and Invariant 7's "no phase advances the template's P2/P4/P6" sees two claims in tension, and the document does not resolve it.

**The criterion should be** that Invariant 7's "advance" is defined, and that P8's extension is explicitly stated as *not* an advance of the template's preconditions for the template's sources. The two are separate; the document should say so.

---

## The preconditions table, expanded

The Q1–Q12 table is a checklist. Its problems:

**Problem 1 — The dependencies are not shown.** Q7 depends on Q5 and Q6; Q12 depends on all of them. The table is flat, so a reader cannot see which preconditions are blocked by earlier ones.

**Problem 2 — The status is binary.** "Not started" is not a state; it is the absence of a state. A precondition could be:

| State | Meaning |
|---|---|
| **Not started** | No work has begun |
| **In progress** | Work has begun, not yet satisfying the criterion |
| **Implemented** | The criterion is satisfied by an implementation, not yet tested |
| **Tested** | The implementation passes the phase's tests |
| **Tested and witnessed** | The tests pass and an external party has reproduced the result |
| **Failed** | The implementation was tested and the criterion is not satisfied |

The table collapses these into "Not started," which means a precondition that is "implemented but not tested" is indistinguishable from one that has not begun. The status should be a six-state value, not a binary.

**Problem 3 — The preconditions don't cover the expansions.** The expansions in this conversation added criteria the preconditions don't name: P1's stale-vs-malformed split, P2's protection interface, P3's three-verdict reporting, P4's signature and combination rules, P5's independent oracle and mutation testing, P6's continuous enforcement, P7's signed release, P8's claim-scope and trust-track dependency. Each is a precondition the table doesn't have, and each is a precondition the phases' *stated* criteria don't require.

**Problem 4 — The satisfaction criteria are the stated ones, not the expanded ones.** Q5 says "Schema validation implemented and fuzzed." A phase that satisfies P1's *stated* criteria satisfies Q5. A phase that satisfies P1's *expanded* criteria satisfies Q5 and also Q5b, Q5c, Q5d, which the table doesn't have. The table is a floor, not a target.

**The expanded table** should have a column for the expanded criteria, a column for the dependency, and a state column with six values. The table is the plan's readiness checklist, and a checklist with four problems is a checklist whose "all green" is a claim about the checklist, not about the plan.

---

## The not-established list, expanded

The eight-item list is the plan's honesty. Its gaps:

- **It does not say what would establish each item.** The table above (Problem G) fills this in.
- **It does not say which phase (if any) is responsible.** Some items are the tooling track's (P4's signature), some are the trust track's (T6's receipt anchoring, T7's audit), some are outside both (legal review).
- **It includes an undefined term** ("generation-level DDC"). The list should say what the term means or remove it.
- **It does not say what a violation looks like.** "No crossing" is a claim; a crossing would be a Phase 7 package with an evaluated verdict. The list should say what would count as a violation so the invariant is testable.

The list's value is that it says what the plan does not claim. The list's gap is that it doesn't say what would make each claim true, and a claim without a path is a claim whose absence is permanent.

---

## The verdict, expanded

The final line: **`NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

The five states are a taxonomy. The taxonomy is not defined in the document, and the semantics of `NOT_EVALUATED` are asserted by negation ("not the other four") rather than defined positively.

The distinctions that matter:

- **`NOT_EVALUATED` vs. `Absent`** — `Absent` means the artifact does not exist; `NOT_EVALUATED` means the chain has not evaluated it, which may or may not be because the artifact is absent. The distinction is between "the chain cannot evaluate" and "the chain has not evaluated."
- **`NOT_EVALUATED` vs. `Claimed`** — `Claimed` means a claim has been made about the artifact; `NOT_EVALUATED` means the chain has not evaluated it. A `Claimed` artifact is one the tooling track has supplied; a `NOT_EVALUATED` artifact is one the chain has not yet looked at. The two are compatible: an artifact can be `Claimed` and `NOT_EVALUATED` at the same time, and the verdict is the state of the *chain's evaluation*, not the artifact's state.
- **`NOT_EVALUATED` vs. `Witnessed`** — `Witnessed` means an external party has attested the artifact; `NOT_EVALUATED` means the chain has not evaluated it. A `Witnessed` artifact is still `NOT_EVALUATED` until the chain runs its evaluation.
- **`NOT_EVALUATED` vs. `Impassable`** — `Impassable` means the chain has evaluated the artifact and rejected it; `NOT_EVALUATED` means the chain has not evaluated it. The two are on the same axis (the chain's evaluation), and the distinction is the state of that evaluation.

The taxonomy's problem is that the terms are not defined in the document, so a reader who doesn't know the chain's verdict model cannot tell whether `NOT_EVALUATED` is a good state, a bad state, or a neutral state. The document's own final line says it is *not* the other four, and the four are not defined either.

**The criterion should be** that the verdict taxonomy is inlined or checked in, with each state's semantics specified and each state's relationship to the others described. A verdict whose semantics are asserted by negation is a verdict whose meaning is the reader's interpretation.

---

## The gate — operational meaning of "the invariants are established"

The invariants are established when:

1. **Each invariant has an audit** (Problem A): the per-invariant audit record exists, with the test that confirms it and the violation that would fail it.
2. **Each phase's criteria are classified** (Problem B): description, test, or assertion, with assertions minimized.
3. **Each phase's residual is reviewed** (Problem C): the reviewer's findings are added to the declared residual.
4. **Invariant 3 is stated in the preamble** (Problem D): the claim-scope is visible before the reader forms the wrong conclusion.
5. **Invariant 4 is stated as a configuration property** (Problem E): access controls documented, continuously tested, modification detectable.
6. **Invariant 5's verdict meanings are specified** (Problem F): what `verified` means, and what it does not mean.
7. **Each not-established item has a path** (Problem G): what would establish it, where it lives.
8. **Invariant 7's "advance" is defined** (Problem H): the two tracks are separate, and P8's extension is explicitly stated as not an advance of the template's preconditions for the template's sources.
9. **The preconditions table is dependency-ordered with six-state statuses** (the table's expansion).
10. **The verdict taxonomy is defined** (the verdict's expansion).

A document whose invariants are declared but not audited is a document whose discipline is a convention. The plan's phases are where the invariants would be enforced; the document's job is to say how. It does not.

---

## Failure taxonomy specific to the invariants

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Invariants not audited** | Seven invariants, no tests | The invariants are declarations | Per-invariant audit record |
| **Descriptions as tests** | "The spec exists" as a test | The criterion is a description | Classification; assertions minimized |
| **Residuals incomplete** | The plan's residual is the implementer's | The reviewer's residual is undeclared | External review of each phase's residual |
| **Invariant 3 at the bottom** | "Unchanged" in the not-established section | The reader missed it | Preamble statement; claim-scope |
| **Invariant 4 as a code property** | "The structure is preserved" as if it were a test | The structure is a configuration, not a property | Access controls; continuous test |
| **Invariant 5 undefined** | `verified` is a verdict without a meaning | The reader interprets it as correctness | Verdict meanings specified |
| **Not-established items pathless** | "No crossing" with no path to a crossing | The item is permanently absent | Path for each item |
| **Invariant 7 undefined** | "No advance" vs. "extends the template" | The two claims are in tension | Define "advance"; state the separation |
| **Preconditions flat** | Q1–Q12 by phase, no dependencies | The checklist cannot be sequenced | Dependency-ordered table |
| **Status binary** | "Not started" is six states | The state is the absence of a state | Six-state status |
| **Verdict by negation** | `NOT_EVALUATED` is "not the other four" | The four are undefined | Taxonomy inlined |
| **Stated criteria as the floor** | Q5 = P1's stated criteria | The expanded criteria are not preconditions | Expanded table |
| **Undefined term in the list** | "Generation-level DDC" | The term is not defined | Define or remove |

---

## What this document does not establish

The document's own "what this plan does not establish" is the plan's most careful section. Its gaps:

1. **It does not establish that the invariants are tested** — Problem A.
2. **It does not establish that the criteria are tests** — Problem B.
3. **It does not establish that the residuals are complete** — Problem C.
4. **It does not establish that the preconditions are dependency-ordered** — the table's expansion.
5. **It does not establish that the not-established items have paths** — Problem G.
6. **It does not establish the verdict taxonomy** — the verdict's expansion.
7. **It does not establish that the four-party structure is continuously preserved** — Problem E.
8. **It does not establish what `verified` means** — Problem F.
9. **It does not establish what "advance" means** — Problem H.
10. **It does not establish that the tooling track's completion is a claim about capability, not consumption** — P8's Problem A, restated at the invariants level.

The document's honesty is real. The document's discipline is a claim. The two are different, and the plan's thesis — "tests are the evidence" — is the thing the document itself has not practiced.

---

## "Declared" vs. "audited"

Every prior expansion has a "closed vs. X" distinction. The invariants document has **"declared vs. audited."**

- **Declared:** the seven invariants are stated, the twelve preconditions are listed, the eight not-established items are named, and the verdict is recorded. A reader can read the document and understand the plan's constraints.
- **Audited:** declared, *plus* each invariant has a test that confirms it, *plus* each phase's criteria are classified as description/test/assertion, *plus* each phase's residual is compared against an external review, *plus* the preconditions are dependency-ordered with six-state statuses, *plus* each not-established item has a path, *plus* the verdict taxonomy is defined.

A document that is declared but not audited is a document whose constraints are stated and whose violations are a matter of interpretation. The document's own thesis is that tests are the evidence. The document has not applied the thesis to itself.

For the user's case: the invariants are declared (the document exists, the list is honest, the verdict is recorded) and not audited (the invariants are not tested, the residuals are incomplete, the preconditions are flat, the verdict is undefined). The document's "what this plan does not establish" is the closest thing to an audit — and it is the plan's own, not an external reviewer's.

---

## One observation about the bigger plan

The Cross-phase invariants document is the plan's **constitution**, and it is the document that most needs the discipline the plan preaches. Every other phase document is a phase's claim; this document is the claim about the claims. If the document's invariants are declared but not audited, the phases' claims are claims about claims that are not tested, and the plan's thesis — "a specification is a claim, and a test is the evidence" — is a specification whose test is missing.

The document is also the place where the plan's two-track structure should be most visible. The invariants say the chain's verdict is unchanged, the tool is not the proof, and no phase advances the template's preconditions. Those three together are the two-track structure in miniature: the tooling track is separate from the trust track, and the chain's verdict is the trust track's, not the tooling track's. The document states the separation and does not show it as a diagram or a table. A reader who wants to understand the two-track structure has to reconstruct it from the invariants, and the reconstruction is the reader's, not the document's.

The last observation is the one every expansion has made and the one the plan's own closing paragraph — "No crossing. No witnessed Phase 6. No governance authorization..." — is trying to prevent: **the document's honesty is its strongest feature and its weakest enforcement**. The plan says what it does not establish; the plan does not say how each not-established item would be established, and a list without paths is a list whose items are permanently absent.

---

## The one-sentence summary

> The Cross-phase invariants document is the plan's constitution, and it is complete when every invariant has an audit rather than a declaration, when every phase's criteria are classified as description, test, or assertion, when every phase's residual is compared against an external review, when Invariant 3 is stated where the reader will see it before forming the wrong conclusion, when Invariant 4 is a configuration property that is continuously tested rather than a code property that is asserted, when Invariant 5 specifies what each tool verdict means, when Invariant 7 defines "advance" and resolves the tension with P8's extension, when the preconditions table is dependency-ordered with six-state statuses, when each not-established item has a path, and when the verdict taxonomy is defined rather than asserted by negation — because a document whose thesis is "tests are the evidence" and whose invariants are not tested is a document whose discipline is a claim about itself, and the plan's constitution is the one document the plan cannot afford to have declared rather than audited.
