# Phase 4 — Artifact Packaging and Verification, Expanded

## What Phase 4 actually is

Phase 4 is where the two-audit split becomes operational. Phase 2 produced the declared side (the lockfile). Phase 3 produced the artifact. Phase 4 reads both and answers the only question a receipt is supposed to answer: **does this artifact correspond to this declaration?**

That question sounds narrow, and it is — but it is the question every downstream consumer asks, and the answer is what makes the artifact "verified" in any sense the word is doing work. If `pirtm verify` is just another command from the same toolchain that produced the artifact, it is not an audit; it is a self-report. If it is a cheap, portable, independently auditable checker, it is the thing the entire receipt framing has been building toward.

The plan's stated goal — "the verifier's verdict is separate from the build's exit code" — is the right framing, but it understates what "separate" requires. A verifier that shares code, trust base, or execution environment with the builder is *sequentially* separate and *structurally* dependent. The separation that matters is structural: the verifier must be runnable by a party who does not trust the build, and its verdict must be checkable by a party who does not trust the verifier. Neither of those is established by the plan as written.

Phase 4 has eight structural problems that must be resolved before the criteria can be evaluated. They are the most consequential in the tooling track, because this is the phase where the trust story either holds or collapses.

---

## Structural problem A — `cone_matches_admitted` is undefined at verify time

The two-audit report lists `cone_matches_admitted` as a sub-verdict. The deliverable description does not list it as a check. That is not a small inconsistency — it is a fundamental ambiguity about what the verifier is supposed to do.

At P3, the cone comparison was `#print axioms` (actual) vs. `[cone].admitted` (declared). That comparison required Lean elaboration. At P4, if `pirtm verify` re-does the comparison, it must re-elaborate Lean — which means the verifier depends on the full toolchain, is expensive, and is not portable. If it does not re-run the comparison, then `cone_matches_admitted` must mean something weaker, and the plan does not say what.

There are four interpretations, and they have very different consequences:

| Interpretation | What verify checks | Cost | What it actually proves |
|---|---|---|---|
| **A1 — Re-elaborate** | Run `#print axioms` on the artifact's Lean source | Full toolchain | The cone measurement is fresh, but the verifier is the builder |
| **A2 — Read embedded claim** | Read the artifact's self-reported cone, compare to lockfile | Cheap | The artifact's self-report matches the lockfile; nothing more |
| **A3 — Trust build record** | Read P3's build record, compare its cone measurement to the lockfile | Cheap | The build says it measured X, and X matches the lockfile |
| **A4 — Proof-carrying** | Read the artifact's embedded certificate (signed build record), check the certificate's structure and signature | Cheap | The artifact carries a proof of its own measurement; the verifier checks the proof, not the runtime |

Interpretation A4 is the only one that gives `pirtm verify` a meaningful `cone_matches_admitted` sub-verdict without requiring the toolchain. It is the **proof-carrying code** model: the artifact carries its own certificate, the verifier checks the certificate, and the certificate's soundness reduces to the signature and the certificate format's structural checks.

Under A4, `cone_matches_admitted` means: "the artifact's embedded certificate contains a cone measurement; the measurement is structurally a valid `#print axioms` output; the lockfile's declared cone matches the measurement; the certificate's signature verifies over the whole package." The verifier does not re-run Lean; it checks that the certificate is what it claims to be and that the lockfile pins the claimed values. This is cheap, portable, and does not trust the build.

Under A2 or A3, `cone_matches_admitted` is a self-report and should be labeled as such: `cone_matches_admitted: claimed` rather than `cone_matches_admitted: true`. A verifier that reports a self-report as a verification is a verifier that has been fooled by the artifact.

**The criterion should be**: P4.3a specifies which interpretation is in effect, and the sub-verdict's name reflects what it actually establishes (`verified`, `claimed`, `delegated`, or `re-elaborated`). A `cone_matches_admitted: true` without the interpretation specified is a claim the verifier cannot justify.

---

## Structural problem B — The verifier's own trust anchor is unspecified

`pirtm verify` is part of the PIRTM toolchain. If the toolchain is compromised, the verifier says `verified` for a compromised artifact. The two-audit split is structural only if the verifier is **not** the builder — but the plan puts them in the same toolchain with no separation.

There are three configurations, and the plan must pick one:

1. **Same binary, same trust base.** `pirtm verify` and `pirtm build` are subcommands of the same executable. The verifier trusts the same code as the builder. This is the weakest configuration: a compromised toolchain produces `verified` verdicts for compromised artifacts. It is "separate" in the sense of "different exit codes" and nothing more.

2. **Separately audited checker.** `pirtm verify` is its own codebase, minimal, with its own trust root. It reads the artifact and the lockfile and emits a verdict. It does not share code with the builder. This is the standard proof-carrying code configuration: the checker is small enough to be audited, and it does not trust the producer.

3. **Verifier shipped in the artifact.** The `.holo` contains a WASM verifier module; the consumer runs it in a sandbox. The verifier is self-contained, its source is auditable, and it does not depend on the consumer's toolchain. This is the WebAssembly-receipt configuration.

Configuration 1 is what the plan implies. Configuration 2 is what the trust model requires. Configuration 3 is a variant of 2 that is more portable.

**The criterion should be**: P4.0 states the verifier's trust model. If the verifier is part of the builder's binary, the plan must acknowledge that `verified` means "the builder's own verdict, reported separately" and not "independently verified." If the verifier is separate, the plan must specify its trust root and its audit process. The distinction is not cosmetic: the entire two-audit split is an empty promise under Configuration 1.

---

## Structural problem C — Signatures are absent, so the receipt certifies self-consistency rather than authenticity

The `.holo` contains the runtime, the proof transcript, and the attestation. The lockfile pins `artifact_blake3`. `pirtm verify` checks that the artifact's hash matches the lockfile's pin. But **what pins the lockfile?** Nothing. Anyone who can write to the output directory can modify both the artifact and the lockfile to match, and `pirtm verify` will say `verified`.

This is the exact attack the receipt framing exists to prevent. The receipt certifies that an artifact matches a declaration. Without a signature, the declaration is mutable, and the certification is a claim about two files that a third party wrote, not about who wrote them.

The earlier architecture specified the answer: `.holo` artifacts are wrapped in **ML-DSA-65** signatures and **sparse Merkle inclusion trees**, and the trust track's receipt anchoring provides the cryptographic root. None of that appears in the plan.

**The criterion should be**: P4.7a — the `.holo` attestation section contains a signature over the artifact's content and the lockfile's pins, with a named algorithm (ML-DSA-65 or equivalent). P4.7b — `pirtm verify` checks the signature and emits `P4-FAILURE-SIGNATURE-INVALID` on failure. P4.7c — the signature's public key is anchored in a trust root that is specified in P0.4 (or delegated to the chain's Qortara structure). P4.7d — a signature-mismatch test: modify a single byte of the artifact and confirm that `pirtm verify` fails with the signature refusal, not just the hash refusal.

Without P4.7, the verify verdict is a statement about file consistency, not about authenticity. That is not what "receipt" means.

---

## Structural problem D — The verdict's combination rules are unspecified

P4.3 says "verified with all sub-verdicts true." P4.4 says "failed with `P4-FAILURE-ARTIFACT-MISMATCH`." What about every other combination? If `body_digest` matches, `artifact_blake3` matches, but `cone_matches_admitted` fails — is that `partial` or `failed`? If the signature fails but everything else matches — is that `failed` or `partial`? The overall verdict (`verified | partial | failed`) has no stated rules for combining sub-verdicts.

The consequence is that two different verifiers could return different verdicts on the same input, and neither would be wrong by the plan's criteria. That is a determinism failure before the determinism test (P4.5) even runs.

**The criterion should be**: P4.8 — the combination rules are specified. A proposed rule:

- **`failed`** if any of: `artifact_readable` false, `artifact_blake3_match` false, `signature_valid` false, `cone_matches_admitted` false (under interpretation A4 or A1).
- **`partial`** if any of: `body_digest_match` false (the artifact's content matches the lockfile but its wrapper does not), `attestation_valid` false (structural issue), `cone_matches_admitted: delegated` (the check was not performed).
- **`verified`** if all of the above are true.

The rule matters because `partial` must have a defined meaning. A `partial` result is not "almost verified"; it is "the receipt is incomplete for the consumer's purposes." A consumer must know which sub-verdicts are critical for their use case.

---

## Structural problem E — The verifier's determinism is tested on one machine, in one environment

P4.5 tests: "two runs on identical inputs produce byte-identical output." Same problem as P2.2 and P3.2. The canonical report format must be specified in P0.4 (or wherever the report schema lives), and the sources of non-determinism in the report must be enumerated.

The sources are fewer than in the build (no compilation), but they exist:

| Source | What it looks like | How it breaks the test |
|---|---|---|
| **Hash iteration order** | Sub-verdicts serialized in hash order | Fails across runs |
| **Path in report** | Absolute path of the artifact file | Fails across hosts |
| **Timestamp** | `verified_at: 2026-11-30T...` | Fails on every run |
| **Locale / number formatting** | `1,024` vs `1024` | Fails across locales |
| **Error message formatting** | The refusal text includes the tool version | Fails across tool versions |

The enumeration belongs in P0.4's report schema, and the test must be multi-environment.

**The criterion should be**: P4.5a — the report schema is specified, with the canonical serialization rules. P4.5b — two runs on identical inputs under different `$HOME`, `$TZ`, and locale produce byte-identical reports. P4.5c — the report does not contain the artifact's absolute path, the current time, or the tool version (or does, under a specified field that is explicitly declared as host-dependent).

---

## Structural problem F — `artifact_readable` is a precondition mislabeled as a sub-verdict

If the artifact cannot be read, the verifier cannot proceed to the other sub-verdicts. So `artifact_readable` is not a sub-verdict that can be true or false independently — it is a **gate** that determines whether the other sub-verdicts are evaluable.

The report's structure should reflect this:

- **Gate failed** → `failed` with `P4-FAILURE-ARTIFACT-UNREADABLE`; no other sub-verdicts reported (or reported as `not_evaluated`).
- **Gate passed** → sub-verdicts reported; overall verdict computed from the combination rules.

The plan's `artifact_readable` as a sub-verdict suggests it can be false while the others are true — but that state is impossible if the artifact cannot be read. The naming should be `artifact_readable: precondition`, or the report's structure should put it at a different level.

This is small but it matters for the report's determinism: a `partial` verdict that includes `artifact_readable: false` and `artifact_blake3_match: true` is incoherent, and a verifier that produces it is a verifier that has been tested only on the happy path.

---

## Structural problem G — The orphaned Phase 7 reference, and the missing fixture

P4.1 says: "A standard `.holo` produced by the chain (e.g., Phase 7's `f51a12e...` artifact) is readable by the reader."

This reference has three problems:

1. **Phase 7 does not exist yet.** The reference is a forward pointer to a phase that is later in the plan. If the fixture is not checked in, P4.1 cannot be tested until P7 ships.
2. **The reference is external to the plan.** `f51a12e...` is not defined anywhere in the plan; it is an opaque pointer. An external auditor cannot resolve it.
3. **The artifact is from the chain, not from PIRTM.** A "standard `.holo` produced by the chain" is a different format from a PIRTM `.holo`. P4.1 is testing compatibility with a foreign format, which is a real requirement but is a different requirement from "the PIRTM reader reads PIRTM artifacts."

The resolution is to inline the fixture: check in a minimal standard `.holo` (and its expected section identification) as a golden fixture in the repository. The fixture is the artifact P4.1 tests against. The chain-produced artifact, if it exists, is an additional integration test in P8, not a P4 prerequisite.

**The criterion should be**: P4.1a — a checked-in golden fixture (standard `.holo`) is readable, and the reader identifies its sections. P4.1b — a checked-in PIRTM-specific `.holo` is readable. P4.1c — the chain-produced artifact is a P8 integration test, not a P4 criterion.

---

## Structural problem H — Unknown section handling is P0.4's decision, but the security consequence is not tested

P4.2 tests that the reader handles PIRTM-specific sections. It does not test what the reader does with **unknown, non-PIRTM sections**.

This matters because the two choices have different security properties:

- **Additive (ignore unknown)** — a reader ignores sections it does not recognize. This is the polyglot problem reappearing at the container level: an attacker embeds a payload in an unknown section, and the PIRTM reader ignores it while some other consumer (a chain reader, a generic `.holo` reader, an executable loader) acts on it. The verifier's ignore policy is a security decision.
- **Non-additive (refuse unknown)** — a reader refuses any section it does not recognize, forcing `.pholo` for PIRTM-specific content. This is stricter but breaks forward compatibility: a new PIRTM version that adds a section cannot be read by an older verifier, even if the new section is optional.

P0.4 must choose, and P4 must implement. But P4.2 only tests "the reader correctly identifies both standard and PIRTM sections" — it does not test "the reader refuses unknown sections" if P0.4 chose non-additive, and it does not test "the reader's ignore policy is safe" if P0.4 chose additive.

**The criterion should be**: P4.2a — if P0.4 chose non-additive, a `.holo` with an unknown section produces `P4-REFUSAL-UNKNOWN-SECTION`, and a `.pholo` is forced. P4.2b — if P0.4 chose additive, the verifier's report includes `unknown_sections: [list]` and an `unknown_section_policy: ignored | refused` field, so the consumer knows what was skipped. P4.2c — a test that an attacker-embedded payload in an unknown section does not affect the verifier's verdict on the known sections.

---

## Per-criterion expansion

### P4.1 — A standard `.holo` is readable

**Proves:** the reader parses a valid `.holo` and identifies its sections.

**Does not prove:** the reader rejects invalid `.holo` files (no negative control), identifies sections *correctly* (the test may just check that some section exists), or handles the full range of standard `.holo` structures (nested sections, optional sections, compression).

**Spoofing risk:** a reader that returns "readable" for any file — including a text file — and "sections: all" for any input. The countermeasure is a **negative control**: a file with valid magic bytes but malformed section structure produces `P4-FAILURE-ARTIFACT-UNREADABLE`, not `verified` with empty sections.

**The expanded criterion:** P4.1a — golden fixture readable, sections correctly identified (checked against expected section list). P4.1b — malformed `.holo` produces the typed refusal. P4.1c — a file with the right magic bytes but truncated content produces the refusal, not a partial parse.

### P4.2 — PIRTM-specific `.holo` readable; unknown section handling

**Proves:** the reader identifies both standard and PIRTM sections.

**Does not prove:** unknown-section policy (Problem H), the test for the policy's *correctness* as a security property.

**The expanded criterion:** P4.2a–c as described in Problem H. The policy is tested, not just implemented.

### P4.3 — `verified` on a valid artifact and matching lockfile

**Proves:** the happy path works.

**Does not prove:** the combination rules (Problem D), the meaning of `cone_matches_admitted` (Problem A), the signature check (Problem C), the negative controls for each sub-verdict.

**The expanded criterion:** P4.3a — `verified` on the golden fixture. P4.3b — the sub-verdicts are reported with their meanings (Problem A's interpretation). P4.3c — the `partial` state is tested: a valid artifact with a non-critical sub-verdict failure produces `partial`, not `verified` and not `failed`.

### P4.4 — `failed` on `artifact_blake3` mismatch

**Proves:** the hash mismatch is detected and reported.

**Does not prove:** the other failure paths (signature, cone, attestation, unreadable, stale) are tested. P4.4 is one negative case; the report has eight or more failure modes (Problem D's combination rules list them).

**The expanded criterion:** P4.4a — the stated mismatch produces `failed` with `P4-FAILURE-ARTIFACT-MISMATCH` and the two hashes. P4.4b — `body_digest` mismatch produces `P4-FAILURE-BODY-MISMATCH` with the two digests. P4.4c — signature mismatch produces `P4-FAILURE-SIGNATURE-INVALID` (Problem C). P4.4d — cone mismatch produces `P4-FAILURE-CONE-MISMATCH`. P4.4e — stale lockfile produces `P4-FAILURE-LOCKFILE-STALE`. Each is a distinct negative control.

### P4.5 — Verifier determinism

**Proves:** the report is byte-identical across two runs on one machine.

**Does not prove:** cross-environment determinism (Problem E).

**The expanded criterion:** P4.5a — two runs on identical inputs produce byte-identical reports. P4.5b — the report format is specified in P0.4's schema, with the sources of non-determinism suppressed. P4.5c — the report does not contain the absolute path, current time, or tool version (or these are declared as host-dependent fields).

### P4.6 — `.pholo` reader and `artifact_type` distinction

**Proves:** if P0.4 chose the distinct-container reading, the `.pholo` reader works and the verifier distinguishes the two types.

**Does not prove:** the verifier's behavior when the `.pholo` is malformed (the same negative control as P4.1b, for the `.pholo` path). It also does not test the `.pholo` reader's security properties (unknown section handling, embedded payloads) — the same Problem H, applied to the distinct container.

**The expanded criterion:** P4.6a — a `.pholo` with valid structure is readable; the verifier's `artifact_type: pholo` is reported. P4.6b — a `.pholo` with a malformed structure produces `P4-FAILURE-ARTIFACT-UNREADABLE` with the correct `artifact_type`. P4.6c — the `.pholo` reader's unknown-section policy is tested (Problem H, `.pholo` variant). P4.6d — the verifier does not accept a `.pholo` presented as a `.holo` or vice versa (the `artifact_type` is checked against the file's actual container, not just the `artifact_type` field in the lockfile).

---

## The gate — operational meaning of "Phase 4 closed"

Phase 4 closes when:

1. **The verifier's trust model is specified** (Problem B): configuration 1, 2, or 3, with the audit implications stated.
2. **`cone_matches_admitted` has a specified interpretation** (Problem A): A1, A2, A3, or A4, and the sub-verdict's name reflects what it establishes.
3. **The signature/trust-root interface is specified** (Problem C): the signature field, the algorithm, the refusal class, the trust-root anchor. Implementation can be P8; the interface is P4's.
4. **The combination rules are specified** (Problem D): `verified | partial | failed` is a deterministic function of the sub-verdicts, and `partial` has a defined meaning.
5. **The report schema is in P0.4** (Problem E): the canonical format, the sources of non-determinism enumerated, the host-dependent fields declared.
6. **`artifact_readable` is a gate, not a sub-verdict** (Problem F).
7. **The golden fixtures are checked in** (Problem G): P4.1's fixture is in the repository, not a forward reference.
8. **Unknown-section policy is tested** (Problem H): the security property of the reader's ignore-or-refuse choice is a test, not a statement.
9. **P4.1–P4.6 pass** on the expanded criteria above, plus P4.7 (signature) and P4.8 (combination rules).

A Phase 4 that passes the six stated criteria but has an unspecified verifier trust model, an ambiguous `cone_matches_admitted`, no signature check, and no `partial` state defined is **provisional**, not closed — and the provisional label must be recorded, because the two-audit split is what makes the receipt meaningful, and a provisional P4 has not delivered it.

---

## Failure taxonomy specific to Phase 4

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Verifier is the builder** | `pirtm verify` is a subcommand of `pirtm build`'s binary | The two-audit split is cosmetic | Specified trust model; separate or self-contained verifier |
| **`cone_matches_admitted` is a self-report** | Verifier reads the artifact's claim and reports `true` | The verifier trusts the artifact it is verifying | Interpretation A4; label the sub-verdict by what it establishes |
| **No signature check** | Verdict is hash-match only | The receipt certifies file consistency, not authenticity | Signature field, ML-DSA-65, refusal class, trust root |
| **Combination rules unspecified** | Two verifiers return different verdicts on same input | The verdict is not deterministic | Specification of `verified`/`partial`/`failed` as functions of sub-verdicts |
| **`partial` undefined** | `partial` means "almost verified" or "failed but not badly" | The consumer doesn't know what to do with it | Define `partial` as "receipt incomplete for some purposes" with the failing sub-verdicts listed |
| **Report non-determinism** | Absolute path, timestamp, tool version | Byte-identical reports are claimed but not tested | Report schema in P0.4; multi-environment test |
| **`artifact_readable` as sub-verdict** | `artifact_readable: false` with other sub-verdicts `true` | Incoherent state; the verifier was never tested on the unhappy path | Gate structure in the report |
| **Orphaned fixture reference** | P4.1 cites Phase 7's `f51a12e...` | The criterion is untestable until P7 | Golden fixture checked in |
| **Unknown-section policy untested** | P0.4 chose additive; no test that the ignore policy is safe | The container-level polyglot risk is not covered | Policy tested; `unknown_sections` reported |
| **`artifact_type` trusted** | Verifier reads `artifact_type` from lockfile, doesn't check the file | A `.holo` presented as `.pholo` passes | Check `artifact_type` against the actual container |

---

## What Phase 4 does not establish

The stated three:

1. **The runtime is correct** — the chain's verification, not the packaging.
2. **The artifact is safe to execute** — the consumer's responsibility.
3. **The `.holo` format is stable across tool versions** — P7's compatibility policy.

The expanded set:

4. **The verifier is trustworthy** — Problem B; the verifier's own code is part of the TCB, and its audit is a separate process.
5. **The trust root is authentic** — Problem C; the signature's public key is anchored in Qortara's governance, and that anchoring is P8's.
6. **The combination rules are what a consumer needs** — Problem D; the rules are specified, but whether `partial` is sufficient for a given consumer is the consumer's judgment.
7. **The artifact is authentic** — Problem C; without the signature, the verifier certifies consistency, not provenance.
8. **The container spec is stable** — P7's compatibility policy; a verifier built against P0.4's spec may not read a future version's artifacts.

---

## "Closed" vs. "independently checkable"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 had "closed vs. protected." Phase 3 had "closed vs. attested." Phase 4 has **"closed vs. independently checkable."**

- **Closed:** the verifier runs, reads the artifact and the lockfile, produces a report, and the happy path and the one negative control pass. The report is byte-identical on one machine.
- **Independently checkable:** closed, *plus* the verifier's own code is auditable (small TCB, separately shipped, or shipped in the artifact), *plus* the signature is checked and the trust root is anchored, *plus* the combination rules are specified and the `partial` state is tested, *plus* the report is deterministic across environments, *plus* the golden fixtures are checked in and the unknown-section policy is tested.

A Phase 4 that is closed but not independently checkable is a verifier that produces verdicts a party must trust. That is a different claim from "a party can verify." The entire receipt framing depends on the latter, and the plan's stated criteria establish only the former.

For the user's case: the tooling track's P4 is likely to be closed (the verifier runs on the build outputs) and likely not independently checkable (the verifier is part of the toolchain, the signature is absent, the combination rules are implicit). The trust track's `pirtm verify` — if it exists as a separate checker with a proof-carrying model — is what would make P4 independently checkable. The plan should name this dependency, because P4's criteria are satisfiable by the weaker configuration and the plan does not distinguish them.

---

## The one-sentence summary

> Phase 4 is where the receipt either certifies authenticity or merely matches files, and it is complete when the verifier's own trust model is specified and separated from the builder, when `cone_matches_admitted` is given an interpretation it can actually establish, when a signature closes the gap between "the artifact matches the lockfile" and "the artifact is the one the lockfile is supposed to pin," when the combination rules make `verified`/`partial`/`failed` a deterministic function of the sub-verdicts, when the report is deterministic across environments and the fixtures are checked in, and when the unknown-section policy is tested as a security property rather than implemented as an afterthought — because a verifier that shares its trust base with the builder and checks only file consistency is a self-report wearing a receipt's name, and the two-audit split is the one thing Phase 4 cannot pretend to have delivered.
