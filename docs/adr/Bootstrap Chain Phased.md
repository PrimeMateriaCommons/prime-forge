# Bootstrap Chain — Phased Plan with Acceptance Criteria

**Chain:** PIRTM v1 → (LexLean × PrismPM) → PIRTM v2 → LexLean v2, PrismPM v2 → fixed point.

**Invariant:** every generation step preserves the cone or declares its expansion in §4b. The manifest and the preflight are the external anchor; the generated tools are not.

---

## Phase 0 — External anchor *(status: substantially complete)*

**Goal:** freeze the measurement instrument so it does not move when the chain moves.

**Acceptance criteria:**
- **AC0.1** — Preflight runs on the pinned toolchain and emits verbatim cones for all probes. *(Done.)*
- **AC0.2** — Negative controls TS-08 / TS-09 reject as expected, with witnesses. *(Done.)*
- **AC0.3** — Manifest §4 lists the empirical forbidden set including the `*.native_decide.ax_*` pattern-match rule. *(Done.)*
- **AC0.4** — §4b mechanism defined: declared extension, audited, `gate3_partial`. *(Done.)*
- **AC0.5** — Preflight is content-addressed and reproducible. *(Done — attestation `977e3bfb…`.)*

**Gate:** Phase 0 is frozen. Later phases reference it; they do not modify it, except to add newly discovered constants as new §4 entries.

**Failure:** if preflight output changes without a pin change, the anchor is unstable and every downstream audit is untrustworthy.

---

## Phase 1 — Measure PIRTM v1's cone

**Goal:** establish the runtime's starting trust base before it generates anything.

**Procedure:** run the preflight against PIRTM v1's Lean proof core under its own pin. Extract `#print axioms` for the Sentinel Gate theorems, WardMonitor theorems, and receipt-anchoring theorems. Record verbatim.

**Acceptance criteria:**
- **AC1.1** — Cone for each PIRTM v1 theorem recorded verbatim, no normalization.
- **AC1.2** — PIRTM-side extensions declared in a PIRTM §4b (separate file from the policy manifest's §4b).
- **AC1.3** — Any constant in the cone not in §4 and not in the declared extension is recorded as `unknown` and escalated.
- **AC1.4** — The daemon, WardMonitor, and receipt are explicitly listed in an **outside-scope register** — the parts of the runtime that are not Lean-cone-checkable and whose trust properties must be declared separately.

**Gate:** PIRTM v1 has a measured cone, declared extensions, and an outside-scope register.

**Failure:** if AC1.3 fires, Phase 1 does not close — the unknown is escalated to the manifest as a new declared extension or a new forbidden constant. If PIRTM v1 has no accessible Lean proof core, Phase 1 cannot start; the chain's first stage is missing.

---

## Phase 2 — Generate PIRTM v2, audit preservation

**Goal:** first generation step. PIRTM v2 = PIRTM v1's proof core compiled through LexLean × PrismPM.

**Acceptance criteria:**
- **AC2.1** — PIRTM v2 builds and passes LexLean's per-module audit (observed == declared).
- **AC2.2** — PIRTM v2's cone is a subset of PIRTM v1's cone plus declared extensions. No new primes.
- **AC2.3** — If the cone expands, the expansion is declared in §4b and audited — not silently accepted.
- **AC2.4** — Attestation hash for PIRTM v2 recorded and reproducible under the same `{toolchain, host}`.
- **AC2.5** — **Negative control:** a version of PIRTM v2 with a deliberate non-contractive injection must be rejected by the generated Sentinel Gate. A gate that does not reject is not enforcing.

**Gate:** PIRTM v2 preserves the cone (or declares its expansion) and its gate rejects the synthetic violation.

**Failure modes:**
- Cone expansion without declaration → the generator added trust; the step fails.
- LexLean audit fails on PIRTM v2 → the `.lex.tex` encoding is wrong, not the tool. Fix the encoding.
- Gate accepts the synthetic violation → generation is vacuous; the gate is decorative.

---

## Phase 3 — Manifest wrapper *(give the tools eyes)*

**Goal:** the "reject blind" fix. A Gate 3 scanner that reads the manifest and emits a verdict **separate from LexLean's internal verdict**.

**Procedure:** build a wrapper that runs after LexLean's output, pattern-matches against §4, reads §4b from module metadata, emits a witness with the prime signature, and reports a Gate 3 verdict distinct from LexLean's.

**Acceptance criteria:**
- **AC3.1** — Wrapper classifies nat-add-zero (`certified`), TextRequest (`gate3_partial`), xRC1 (`gate3_partial`) correctly.
- **AC3.2** — Wrapper rejects TS-08 and TS-09 with the matched constant in the witness.
- **AC3.3** — Wrapper emits byte-identical witnesses for repeated runs on the same input.
- **AC3.4** — Wrapper's verdict is independent of LexLean's — a module may be LexLean `ok` and Gate 3 `gate3_partial`, and both are recorded.
- **AC3.5** — Wrapper **does not modify LexLean.** It reads its output. No fork.

**Gate:** the wrapper is the manifest's executor. Phase 2 is re-audited through the wrapper, not just through LexLean.

**Failure:** if §4b metadata is not exposed by LexLean, the wrapper cannot enforce the declaration and Phase 3 fails — fix metadata exposure before Phase 4.

---

## Phase 4 — Generate LexLean v2

**Goal:** first self-hosting step. LexLean v2 = LexLean v1's source (which is a LexLean model, by the template-applied-to-itself property) compiled through PIRTM v2.

**Acceptance criteria:**
- **AC4.1** — LexLean v2 builds and passes the **wrapper's** Gate 3 audit, not PIRTM v2's internal verdict.
- **AC4.2** — LexLean v2's cone is a subset of LexLean v1's cone plus declared extensions.
- **AC4.3** — **Behavior preservation:** LexLean v2 compiles the test corpus (nat-add-zero, TextRequest, xRC1) with identical verdicts to LexLean v1.
- **AC4.4** — **Idempotence:** LexLean v2, when used to re-generate PIRTM's proof core, produces output byte-identical to PIRTM v2. *(This is the fixed-point test.)*
- **AC4.5** — LexLean v2's attestation recorded separately from v1's.

**Gate:** LexLean v2 is cone-preserving, behavior-preserving on the corpus, and idempotent on re-generation.

**Failure modes:**
- Behavior divergence → the generator (PIRTM v2) introduced a semantic change. Escalate; do not proceed.
- Cone expansion without declaration → same as Phase 2.
- Idempotence fails → the chain is not stable; the drift must be localized before PrismPM v2 is generated.

---

## Phase 5 — Generate PrismPM v2

**Goal:** final generation step. PrismPM v2 = PrismPM v1's source compiled through PIRTM v2.

**Acceptance criteria:** identical to Phase 4 (AC5.1–AC5.5), with "LexLean" replaced by "PrismPM."

**Gate:** PrismPM v2 is cone-preserving and behavior-preserving.

**Additional failure mode:** PrismPM v2 is the build tool that will generate everything downstream. A defect in PrismPM v2 propagates backward into the whole chain. If AC5.2 or AC5.3 fails, roll back and do not use PrismPM v2 as a generator.

---

## Phase 6 — Close the loop, or don't

**Goal:** determine whether the chain is at a fixed point or has localized drift.

**Two outcomes:**
- **Fixed point:** PIRTM v2 + LexLean v2 + PrismPM v2 regenerates to byte-identical outputs. The chain is stable and self-hosting.
- **Drift:** each regeneration produces slightly different output. This is normal in bootstrapping; the question is whether the drift is cone-preserving and whether it can be localized.

**Acceptance criteria:**
- **AC6.1** — If fixed point: each regeneration is byte-identical, reproducibility confirmed under the same `{toolchain, host}`.
- **AC6.2** — If drift: the drift is localized to a stage, and that stage's cone is preserved despite the drift.
- **AC6.3** — In either case, the **manifest is the external judge**, not the generated tools.

**Gate:** the chain is at a fixed point, or has localized drift with a known defect.

---

## Phase 7 — Federation boundary

**Goal:** define how the generated tools are consumed across pins.

**Acceptance criteria:**
- **AC7.1** — Re-check protocol defined: what is re-checked, under which pin, with what attestation.
- **AC7.2** — License boundary resolved: Prime Materia / Ξ-License vs MIT/Apache split, at the generated-artifact boundary.
- **AC7.3** — Consumption constraint enforced: no artifact consumed across pins without re-check.

**Gate:** the chain can be deployed, not just built.

---

## Cross-phase invariants

1. **The manifest is the judge, not the tools.** Every generation step is audited externally — by the wrapper and the manifest — not by the tools that produced the step.
2. **No silent cone expansion.** Every expansion is a §4b declaration.
3. **Negative control at every phase.** A phase that only tests the happy path is untested.
4. **Staged, not simultaneous.** Phase N+1 starts only after Phase N's gate is passed.
5. **Outside-scope register is maintained.** The daemon, WardMonitor, receipt, and any other non-Lean-checkable component are listed in every phase's audit, not just Phase 1's.

---

## What is still open in current state

I cannot verify from this conversation which of the following are already done:

- Phase 1: has PIRTM v1's cone been measured? *(The user says PIRTM was compiled through LexLean × PrismPM — that is Phase 2, but Phase 1's measurement of v1 may not have been done first.)*
- Phase 3: does the manifest wrapper exist, or is LexLean still judging with its own internal policy?
- Phase 2 AC2.5: has the generated Sentinel Gate been negative-controlled against a synthetic violation?
- Phase 4 AC4.4 / Phase 6: has the idempotence check been attempted?

Those four are the ones I would confirm before treating the chain as staged rather than simultaneous. The rest of the plan assumes they will be done in order; if Phase 2 was run before Phase 1, the chain has a stage whose cone was never measured against its parent — which is the exact failure mode the plan is designed to prevent.
