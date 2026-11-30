# ADR-NNNN: Integrating the PRIME Kernel with the Template as a Cone-Carrier

**Status:** Proposed. **NOT accepted.**
**Date:** 2026-11-26
**Author:** NOT_ESTABLISHED (G1 unmet — no authorized owner)
**Decision-maker:** NOT_ESTABLISHED (G1 unmet — no authority exists to accept this ADR)
**Supersedes:** none
**Superseded by:** none
**Related:** the template-as-cone-carrier design discussion; the PRIME↔Qortara four-party synthesis; Phase 0 preflight manifest; Phase 4 trust-chain declaration.

> **A note on status.** This ADR is proposed by a party with no authority to accept it. The PRIME owner register is `NOT_ESTABLISHED`, and there is no recorded decision process by which this ADR could become accepted. Recording the ADR in its current form is the correct action: it declares the decision that *would* be made, the alternatives rejected, and the preconditions for acceptance — while making explicit that no one currently has the authority to move it from Proposed to Accepted. This mirrors the current-chain verdict's discipline: `NOT_EVALUATED` is not a verdict, and Proposed is not Accepted.

---

## 1. Context

### 1.1 The kernel

The PRIME kernel at `PRIME/kernel/` contains the verified verification stack:

- `kernel/lean/` — the LexLean application (`TextRequest`), producing a 1,923-byte WASM guest and a `.holo` container, with 6 acceptance vectors and bit-level conformance.
- `kernel/test/` — the Phase 0 manifest review, `Preflight.lean` (kernel-axiom probes), and the negative-control suite (TS-08 `native_decide`, TS-09 `sorryAx`).
- `Lean Kernel Axioms Analysis.tex` — the theoretical layer, including the empirical forbidden set for the pinned 4.32.2 toolchain and the Gate 3 scan rules.

The kernel is the *measurement instrument* that the rest of the chain uses: it defines the empirical forbidden set (`propext`, `Quot.sound`, `Classical.choice`, `sorryAx`, pattern `*.native_decide.ax_*`), runs the negative controls, and provides the two-audit split (LexLean's internal consistency vs. Gate 3's soundness check).

### 1.2 The template

The template — `UOR-Foundation/template`, referenced in the conversation as the scaffold that "LexLean is the template applied to itself" — is the 31-file scaffold that emits `.lex.tex` models, Lean workspaces, and lockfiles. It currently emits *unconstrained* modules: the module's cone is whatever the source produces, and Gate 3 scans the result post-hoc.

The template is a blank generator. That is its current design property, and it is also its current weakness: the cone constraint is enforced *after* generation, not *during* it.

### 1.3 The problem the ADR addresses

Under the current architecture, the chain's correctness claim depends on Gate 3 scanning every module after it is produced. The scan is load-bearing: a missed constant is a soundness failure, and the scan is a separate artifact that must itself be audited (Phase 3). The `absent-as-expected` vs. `absent-unexpected` ambiguity — the scanner did not find the constant, or the scanner did not look for it — is unresolved for every module the scanner processes.

The design discussion proposed putting the cone *inside* the template: parameterize the template by a root hash (or sorted set of κ-labeled axiom hashes), so the template can only emit modules whose cones are subsets of that set. This is the "hybrid that keeps axiom granularity while making the bound structural" — the template becomes a cone-carrier, and Gate 3's role shifts from first-check to verification-of-already-enforced-invariant.

### 1.4 The ambiguity in "integrating the prime-kernel with the template"

The phrase could mean at least three distinct things:

| Reading | What it would mean | Which is being decided here |
|---|---|---|
| **A — Template-as-cone-carrier, kernel provides proofs** | The template is parameterized by the admitted cone (root hash); the kernel contains the proof that the template's emission logic preserves the cone invariant. Gate 3 verifies the invariant, or scans hand-written content. | **This ADR selects A.** |
| **B — Template generates the kernel** | The kernel's own source is generated from the template, making the kernel a template-applied-to-itself at one more layer. | Rejected as premature — see §7.2. |
| **C — Template and kernel share a common cone resource** | The cone is external to both, and both reference it. | Rejected as weaker than A — see §7.3. |

This ADR decides **A**. B and C are listed as alternatives and rejected with reasons.

---

## 2. Decision

**Adopt Option A: the PRIME kernel provides the proofs that the template's emission logic preserves the cone invariant; the template is parameterized by a root hash of the admitted cone; Gate 3's role shifts from first-check to verification-of-already-enforced-invariant for template-generated modules, and retains the scan for hand-written and external content.**

Specifically:

1. **The template is parameterized by a root hash.** The root hash is the canonical hash of the sorted set of κ-labeled axiom hashes that constitute the admitted cone. The template's admitted cone is whatever the root hash names; the template has no other source of admitted axioms.

2. **The template's emission logic is proved to preserve the invariant.** The claim "for every input in the admitted cone, the emitted module's cone ⊆ admitted cone" is a theorem in the kernel. The choice of proof method (inspection / class-tested / Lean-checked) is a separate decision, named in §4 as a precondition.

3. **Gate 3's role splits.**
   - For template-generated modules: Gate 3 verifies that the module is template-generated, that its template's root hash is the current admitted root hash, and that the kernel's proof of the emission logic is current. If yes, the module is `certified` (or `gate3_partial` with the declared extension, if the template's admitted cone is itself a declared extension of a stricter policy).
   - For hand-written modules: Gate 3 retains the scan (the Phase 0 forbidden-set check plus the pattern match for `*.native_decide.ax_*`).

4. **The ledger schema grows.** Each module's row becomes: `{module, template_portion: {root_hash, cone}, handwritten_portion: {scanned_cone}, composite_cone, verdict}`. The `composite_cone` is `template_portion.cone ∪ handwritten_portion.scanned_cone`, and the verdict is `certified` iff `composite_cone ⊆ admitted ∪ declared_extensions`.

5. **Hand-written content remains scanned.** No module bypasses Gate 3 by virtue of being partially template-generated. The template's guarantee applies to the template's output; the hand-written portion is scanned as before.

6. **The auditors remain external.** The kernel proves the template's correctness claim; the template does not modify the kernel; LexLean and PrismPM remain auditors of the kernel and the generated output, not part of the template-kernel integration surface. This is the auditor-independence constraint from the four-party synthesis, applied to this specific integration.

---

## 3. Rationale

### 3.1 The failure mode shifts from retrospective to prospective

Under the current architecture, a missed constant is discovered *after* the artifact exists. Downstream artifacts may already reference it. The cost of the failure is on the consumer.

Under the template-as-cone-carrier architecture, the failure mode is "template refused to generate." The artifact does not exist; the failure is at build time. The cost is on the producer. This is the same cost-shift as compile-time vs. runtime memory safety: the check moves to where it is cheap.

### 3.2 The `absent-as-expected` / `absent-unexpected` ambiguity collapses for the generated surface

Currently, "the axiom is not in the ledger" has two readings. Under the template, "the axiom is not in the module's cone" has exactly one reading for the generated portion: the module did not use it. This is a semantic improvement, not a naming one.

### 3.3 The root hash makes cone tampering visible

The cone is a sorted set of hashes; the root hash is content-addressed. Changing the cone changes the root hash, which breaks every reference to it. The cone cannot be "quietly edited" — it can only be replaced, and the replacement is visible in every artifact that referenced the old one.

This is the same discipline as the Phase 7 `body_digest`: a mismatch is `Malformed`, not a warning. The template inherits the discipline.

### 3.4 The kernel is the right source of truth for the proofs

The kernel already contains the preflight and the negative controls. The kernel is the thing that *measures* cones; asking it to *prove* that the template preserves cones is a natural extension of its role. Option C (a shared external cone resource) would require a third artifact with its own authority question; Option A reuses the kernel's existing authority.

### 3.5 The auditors remain external

The template's correctness claim is proved by the kernel. The kernel is audited by LexLean and PrismPM (the chain the kernel is part of). The template is audited by Gate 3 for hand-written content. At no point does the template modify the kernel, or the kernel modify LexLean or PrismPM. The auditor-independence constraint is preserved.

---

## 4. Consequences

### 4.1 Positive consequences

- **Gate 3's load-bearing surface shrinks.** The scanner now handles hand-written and external content only; the template-generated surface is structurally constrained.
- **The failure is prospective.** A module that would violate the cone fails at generation, not at scan.
- **The ledger schema preserves provenance.** `template_portion` vs. `handwritten_portion` records which part of the cone came from which source.
- **The kernel's role expands in a bounded way.** The kernel is the source of truth for the template's correctness claim, not for arbitrary code.
- **The composition rule is a named decision.** Union, intersection, or parameterized composition is a first-class design decision, and the ADR requires it to be chosen.

### 4.2 Negative consequences and residuals

- **The template becomes a TCB element.** Whoever authors or signs the template controls which cone is admitted. A fork of the template can carry a different cone. The root hash makes this visible, but it does not prevent it. This is the same residual as any signing authority.
- **The template's emission logic must be proved.** If the proof is not Lean-checked, the template is a smaller TCB than the current scanner but not zero TCB. The residual is *smaller*, not *eliminated*.
- **Toolchain upgrades force a re-issue.** A Lean upgrade that re-labels axioms forces a re-issue of the template's proof. The re-issue is a change to the kernel's proof and the template's parameterization; it is not a change to the template's source, but it is a change to the artifact.
- **The composition rule is a new decision surface.** Union preserves the invariant; intersection does not. The choice determines whether the architecture is compositional.
- **The ledger schema change is a breaking change.** Existing records (Phase 1–7) do not carry `template_portion` / `handwritten_portion`; they will need a migration or an explicit "pre-schema" classification.
- **Circularity risk.** The kernel proves the template; the template generates modules that the kernel scans. This is a two-way dependency that must be broken by staged bootstrapping (the kernel is proved before the template is used as a generator) or by diverse double-compilation (Phase 4's AC4.6). The ADR names this risk; it does not close it.

### 4.3 What the ADR does not change

- **The current-chain verdict remains `NOT_EVALUATED`.** This ADR is a design decision about the template architecture. It does not supply a package, does not invoke `evaluate()`, and does not alter the not-established list.
- **G1, G2, G3, Q1–Q4, and A1–A4 remain unmet.** The ADR does not advance any gate.
- **The four-party structure is unchanged.** The template is a PRIME artifact; Qortara's governance over the template's protected work is separate; LexLean and PrismPM remain external auditors.
- **The two-audit split is preserved.** Gate 3 still emits a verdict separate from LexLean's internal `ok`; the template's structural constraint adds a third state (generated-clean) but does not collapse the two-audit architecture.

---

## 5. Preconditions for acceptance

This ADR cannot move from Proposed to Accepted until each of the following is satisfied. Each is a separate artifact, and each has its own acceptance criteria.

| # | Precondition | Status |
|---|---|---|
| P1 | **Template specification exists.** What the template emits, what it admits, what the root hash covers. | Not established |
| P2 | **Template correctness option is chosen** (inspection / class-tested / Lean-checked) **and implemented.** | Not established |
| P3 | **Composition rule is chosen** (union / intersection / parameterized) **and the root-hash computation for composed modules is specified.** | Not established |
| P4 | **Ledger schema change is specified**, with migration strategy for Phase 1–7 records. | Not established |
| P5 | **Circularity analysis is complete**, with the bootstrapping or DDC method that breaks the two-way dependency between kernel and template. | Not established |
| P6 | **Auditor-independence review** confirms that the template does not modify the kernel, and that the kernel does not modify LexLean or PrismPM. | Not established |
| P7 | **G1 (owner) and Q3 (Qortara owner register) are recorded**, so that the ADR has a decision-maker with authority. | Not established |
| P8 | **Existing Phase 1–7 records are re-audited** against the new schema, with the template/hand-written split declared per record. | Not established |

P7 is the gate that blocks the ADR's *acceptance*, not its *drafting*. The ADR is recorded as Proposed precisely because P7 is unmet. The other seven preconditions are the technical and architectural work required before P7 can be meaningfully exercised.

---

## 6. The ambiguity preserved

The ADR selects Option A. It does not eliminate B or C as future possibilities:

- **Option B (template generates the kernel)** becomes viable *after* A is accepted and working, because A establishes the template-as-cone-carrier that B would need as a foundation.
- **Option C (shared cone resource)** remains viable if a future architecture needs a cone independent of both kernel and template. A and C are compatible; the ADR does not preclude C.

The reason A is selected now, and B and C are not, is that A is the smallest change that delivers the structural-invariant property. B and C are larger changes that would be justified by their own ADRs once A's residuals are known.

---

## 7. Alternatives considered

### 7.1 Status quo: keep Gate 3 as a post-hoc scan

**Rejected** because it leaves the `absent-as-expected` / `absent-unexpected` ambiguity unresolved, keeps the failure mode retrospective, and makes the scanner's completeness the chain's load-bearing claim.

### 7.2 Option B: template generates the kernel

**Rejected as premature.** The kernel is currently the measurement instrument; making it template-generated requires the template to be correct first, which is what Option A establishes. B is a *successor* to A, not an alternative to it. Drafting B as the ADR would be an overclaim: it would assert that the template can generate the kernel before the template's emission logic has been proved.

### 7.3 Option C: shared cone resource

**Rejected as weaker than A.** A shared external cone resource requires a third artifact with its own authority and its own correctness claim. Option A reuses the kernel's existing authority and correctness claim. C is a reasonable future evolution if the cone needs to be shared across multiple templates or multiple kernels; it is not the right first step.

### 7.4 Move the cone entirely into Lean (no template enforcement)

**Rejected** because it eliminates the template's multi-language nature. The template's value is that it emits `.lex.tex`, Lean, and lockfiles across languages. Moving the cone entirely into Lean would make every emitted artifact a Lean artifact, which is a larger change with its own consequences not addressed by this ADR.

### 7.5 Root hash only, without template enforcement

**Rejected** because it preserves the post-hoc scan. A root hash that is not enforced by generation is a *label*, not a *constraint*. Option A's contribution is that the root hash is *enforced* by generation, and Gate 3 verifies the enforcement rather than performing it.

---

## 8. What this ADR does not establish

This ADR does not establish:

- A Qortara check result, governance approval, or owner authorization.
- A Phase 6 witnessed result or generation-level DDC.
- A Phase 7 verdict or boundary crossing.
- License legality, receipt soundness, consumer verifier correctness, or revocation reach.
- That the template's emission logic is correct (that is P2, an open precondition).
- That the composition rule preserves the invariant (that is P3, an open decision).
- That the ledger migration is complete (that is P4, an open decision).
- That the circularity is broken (that is P5, an open analysis).
- That the ADR is accepted (that requires P7 and G1).

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

---

## 9. References

- `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md` — the runbook this ADR's outputs would eventually feed.
- `apps/phase7-federation/PHASE7-SUPPLEMENT.md` — the record of the current-chain state and the not-established list.
- `PRIME/kernel/Lean Kernel Axioms Analysis.tex` — the kernel's forbidden-set and Gate 3 specification.
- `PRIME/kernel/test/Preflight.lean` — the empirical probe that established the forbidden set.
- The PRIME↔Qortara four-party synthesis — the auditor-independence constraint that P6 operationalizes.
- The template-as-cone-carrier design discussion — the rationale for Option A.

---

## 10. Decision record

| Field | Value |
|---|---|
| ADR number | NNNN (next available in the ADR series index; the index records the assignment) |
| Status | **Proposed — NOT accepted** |
| Decision-maker | **NOT_ESTABLISHED** (G1 unmet) |
| Author | **NOT_ESTABLISHED** (G1 unmet) |
| Preconditions met | 0 of 8 |
| Preconditions blocking acceptance | P7 (owner) is the acceptance gate; P1–P6, P8 are the technical prerequisites |
| Date proposed | 2026-11-26 |
| Date accepted | — |
| Date superseded | — |

---

**The single sentence that summarizes this ADR's status:**

> *This ADR proposes that the kernel prove the template preserves the cone invariant, that the template be parameterized by a root hash, and that Gate 3 verify the invariant for generated modules while continuing to scan hand-written ones — but no one currently has the authority to accept it, and none of its preconditions are met.*
