# The Prime Plan — Implementation Plan

Maps The Prime Plan's phases A–E to concrete, sequentially-gated implementation work. Each phase lists: entry gate, deliverables, tests, exit gate, and what it does **not** establish (per repo convention: every phase declares its residual).

## Ground rules (from AGENTS.md / ADR-0001)

- R1 Single Source: the model (`*.lex.tex`, `model/*.toml`) is the single source for claims and generated behavior; `CONFORMANCE.md` is regenerated, never hand-authored.
- R4 No Deferrals: no stubs, `TODO`, `FIXME`, or disabled feature flags.
- R8 Gate Pre-Commit: every commit passes `run_tests.py --profile fast` (HG-01..HG-10).
- Chain verdict stays `NOT_EVALUATED` (ADR-0012/ADR-0015): completing this plan does not advance the chain's verdict.
- Trusted Computing Base: every non-Lean artifact (wrapper, generator, attestation) is declared as TCB with its assumptions.

---

## Phase A — Close measurement on the fragment you care about

**Entry gate:** Phase 0 anchor published and hash-stamped (attestation `977e3bfb…` referenced as `anchor_used`); PIRTM v1 source exists as an independently checkable artifact (reconstruct from git history if overwritten — see Phase 2 Case C).

**Deliverables:**
1. `drift/measurement/staircase.json` — the trust-base staircase, per condition: what each requires, which are PA-clean, which are declared extensions.
2. Four runs, in order:
   - `C1-Q` — Elementary C1 over ℚ, constructive witness `u = -t`, no linear-algebra machinery.
   - `C1-zmod5` — first PA-encodable case; expected pass with empty non-PA extension (first (a)-pass data point on a non-trivial domain).
   - `C1-S₃` — non-commutative; two-sidedness of "equal and opposite" substantive.
   - `C3` — composition closure; the property backend generation depends on.
3. `drift/measurement/xRC1-comparison.json` — C1-Q cone vs xRC1 cone; attributes xRC1's classical cone to spectral machinery vs ℚ.

**Tests:**
- Each run produces verbatim axiom output (`#print axioms` pattern-matched against the empirical forbidden set), archived byte-identical, hash-stamped.
- Negative controls: a probe whose cone contains a §4-forbidden constant must be rejected (TS-08/TS-09 class).
- Accept control: nat-add-zero / xRC1-with-declared-extension passes.
- Residual recorded per run: probe-under-coverage, silent pin drift, negative-control over-fit.

**Exit gate:** `staircase.json` exists, all four runs archived, the xRC1 ambiguity resolved (ℚ is the source, or spectral machinery is). The run resolves which — either is a finding.

**Does not establish:** probe-set completeness; non-Lean-layer trust (daemon, WardMonitor, receipt); encoding-gap boundary (Phase 2+).

---

## Phase B — The self-hosting pivot

**Entry gate:** Phase A closed (staircase published). Phase 3a Gate 3 wrapper exists and is validated against nat-add-zero, xRC1, TS-08, TS-09 (wrapper must exist before the artifact it audits — Resolution A from Phase 3 doc).

**Deliverables:**
1. `core/admissibility.lex.tex` — the admissibility core written in LexLean: contractivity condition `‖G‖₁ < 1 − ε` and the conservation law as policy modules (not the whole runtime).
2. `core/generated-checker/` — compiled through PrismPM.
3. `drift/phaseB/axiom-delta.json` — the generated checker's axiom set vs the declared primes, exactly matched; any delta is a finding about the encoding or the generator.
4. `drift/phaseB/coverage-report.json` — §7 from the manifest: operations that fall outside the fragment (if the general admissibility condition cannot be encoded).

**Tests:**
- Generated checker builds under LexLean × PrismPM; `lexlean: ok` per module is recorded separately from `gate3` verdict (Two-Audit Split, ADR-0009).
- Axiom-set equality test: `generated_axioms == declared_primes` (byte-sorted).
- Coverage report enumerates operations outside the fragment.
- Encoding-gap finding: if the general condition cannot be encoded, the coverage report lists exactly which operations fall outside — do not silently narrow the fragment.

**Exit gate:** `axiom-delta.json` shows exact match (or a declared delta finding); `coverage-report.json` published; gate marked `provisional` until Phase 3b re-audit.

**Does not establish:** the generator is trust-preserving in general (that's Phase D's audit); behavior refinement between Lean theorem and Rust evaluator (refinement gap); soundness of the runtime.

---

## Phase C — Operationalize the witness

**Entry gate:** Phase B's generated checker exists; Phase 3 wrapper validates its modules.

**Deliverables:**
1. `witness/schema.json` — reject-witness schema with the `prime_signature` field: `extraction_method`, `delta`, `reject_no_extractable_signature`.
2. `sieve/` — the sieve that inspects the arithmetic structure of failed dependency cones (only works if the witness carries the signature).
3. `drift/phaseC/synthetic-rejects.json` — validation against three synthetic rejects:
   - deliberately non-contractive matrix;
   - composition of two contractive operators that should close;
   - case where the encoding is partial.
4. Each synthetic reject produces a witness with a populated `delta` or `reject_no_extractable_signature`, **never** an empty `delta` with `extraction_method ≠ "none"`.

**Tests:**
- For each synthetic reject: witness emitted; `delta` populated OR `reject_no_extractable_signature`; invariant `!(delta == empty && extraction_method != "none")`.
- Rejects are structural, not forensic: the witness names the structural assumption violated.
- Witness determinism: byte-identical on repeated runs under same `{wrapper_version, host, input_hashes}`.

**Exit gate:** all three synthetic rejects pass the invariant; `witness/schema.json` is the contract for Phase D's generated compiler.

**Does not establish:** runtime soundness; that the sieve catches every structural violation (bounded by probe coverage); the daemon/WardMonitor/receipt (outside-scope register from Phase 1).

---

## Phase D — Generate the first backend

**Entry gate:** Phase C witness schema published; foundational ceiling decision (ADR-0016) made — option (a) PA policy layer + per-domain declared extensions, or option (b) stronger foundation. This decision determines the generator's success criterion.

**Deliverables:**
1. `backend/tensor-expression-lang/` (or finite-state contract language — smallest target) — generated compiler from the verified core.
2. `drift/phaseD/cone-audit.json` — generated artifact's cone vs core's cone: Match (trust-preserving) or Delta (defect in the generator).
3. `drift/phaseD/generator-attestation.json` — content-addressed, references core attestation and anchor.

**Tests:**
- Cone comparison audit: for every theorem in core ∩ generated, `cone_generated(T) ⊆ cone_core(T) ∪ declared_extensions`; bidirectional mapping of removed/added/substituted theorems (theorem mapping, AC2.2 style).
- Match/Delta classification is explicit; a Delta is a generator defect, not an acceptance.
- The generated compiler is the first artifact that is neither a measurement nor a policy module — the mission's actual product.

**Exit gate:** cone-audit.json classifies Match or Delta; if Delta, the generator defect is recorded and fixed before proceeding (no silent deltas).

**Does not establish:** the generator is trust-preserving in general (single artifact); federation consumability (Phase E); license boundary resolved (must be resolved before distribution — see ADR-0021).

---

## Phase E — Establish the federation boundary

**Entry gate:** Phase D artifact exists (generated compiler). Foundational ceiling decision (ADR-0016) made — the consumption constraint depends on whether the artifact is PA-clean or carries a declared extension.

**Deliverables:**
1. `federation/pin-boundary-map.json` — every artifact, its birth pin, the pins it is consumable under, the re-check required at each crossing.
2. `federation/re-check-protocol.md` — what is re-checked, under which pin, what the resulting attestation covers; consumer executes from spec alone.
3. `federation/license-boundary.md` — Prime Materia / Ξ-License vs MIT/Apache split resolved **before** distribution; maps every artifact to license; impassable boundaries declared.
4. `federation/consumer-witness-format.json` — consumer-side witness distinct from producer's receipt, signed/attested by consumer's verifier, names residual trust carried.
5. `federation/revocation-rollback.md` — revocation propagates across pins; replay refused.

**Tests:**
- Consumption constraint: no artifact consumed by a differently-pinned component without re-check at the boundary (AC7.1 class test).
- Cross-pin behavior test: artifact re-checked under at least two distinct consumer pins; every verdict explained by the pin-boundary map (AC7.7).
- Receipt trust declaration: every receipt type (Poseidon2 ZK, SHA-256 contractivity) has a declared trust assumption and evidence status (AC7.3).
- Revocation: a revocation under pin A detectable by a consumer under pin B without trusting pin A's live metadata (AC7.5).

**Exit gate:** pin-boundary map complete; re-check protocol executable by a second party; license boundary mapped; at least two cross-pin re-checks performed and explained; federation attestation published.

**Does not establish:** consumer's verifier is correct (only that re-check was performed under it); receipt soundness (only trust assumptions declared); Thompson residual from Phase 6 (if applicable); federation completeness (only declared crossings are auditable).

---

## Cross-phase gating summary

| Phase | Entry depends on | Exit produces | Chain verdict |
|-------|-----------------|---------------|---------------|
| A | Phase 0 anchor | staircase.json, xRC1 comparison | NOT_EVALUATED |
| B | Phase A closed + Phase 3a wrapper | axiom-delta.json, coverage-report.json | NOT_EVALUATED |
| C | Phase B generated checker | witness/schema.json, sieve | NOT_EVALUATED |
| D | Phase C witness + ceiling decision | cone-audit.json, generated compiler | NOT_EVALUATED |
| E | Phase D artifact + ceiling decision | pin-boundary map, re-check protocol, license boundary | NOT_EVALUATED |

**The foundational ceiling decision (ADR-0016) is upstream of Phase D** — it gates whether the generated compiler is a declared extension (option a) or a re-baselining (option b), which determines what the generator's success criterion even is.

**Residual chain:** every phase publishes a "Does Not Establish" list; residuals are declared, not hidden. The chain's verdict remains `NOT_EVALUATED` until a versioned, content-addressed Phase 7 package is supplied and evaluated (ADR-0015).
