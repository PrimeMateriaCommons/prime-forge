# Release Manifest & Governance Record: Production Cone-Carrier & Activation Framework

**Release Status:** Pre-Release / Proposal State (`NOT_EVALUATED`)  
**Specification Reference:** [`README.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/README.md) & [`ACTIVATION.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/ACTIVATION.md)  
**Governance Plan:** [`PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/PLAN.md)  
**Authority:** `NOT_ESTABLISHED` (G1 unmet — no authorized owner; decision-maker unestablished)  
**Date:** 2026-11-27  

> **Notice on Authority & Decision State:**  
> In accordance with `README.md` and `ACTIVATION.md` (Revision 2), this release specification records the architectural release criteria, artifact manifests, and verification invariants. No authority currently exists to move this record from Proposed to Accepted. The current-chain verdict remains `NOT_EVALUATED`. Proposed is not Accepted, and `NOT_EVALUATED` is not a verdict.

---

## 1. Minimal Activation Model Integration (§2.7 & §3.6)

Per [`ACTIVATION.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/ACTIVATION.md) (Revision 2), this release formally decouples the three previously conflated activation axes:

```
┌────────────────────────────────────────────────────────┐
│  1. Governance Activation:                             │
│     Declares authorizing steward in README.md          │
├────────────────────────────────────────────────────────┤
│  2. Structural Activation:                             │
│     Declares admitted cone root hash in README.md      │
├────────────────────────────────────────────────────────┤
│  3. Content Layer:                                     │
│     Pure files placed in folder without kit mutations  │
└────────────────────────────────────────────────────────┘
```

### 1.1 Structural Decoupling & Conflict Elimination
- **Legacy Defect (Mooted under Rev 2)**: Previously, initialization kits appended managed blocks to `AGENTS.md` and hashed post-append files with SHA-256 while `template.lock` pinned BLAKE3 digests, generating false owner-action locks (e.g., `external-instruction-lock-8931c560d6673f1b327e.json`).
- **Minimal Model**: Activation requires **only a README declaration and folder placement**. No kit execution, no managed-section file appends, no auto-generated owner actions, and no pin-file mismatches.
- **Enforcement Shift**: The README declares the cone root hash; the template enforces the cone on the content at generation time. Failure shifts from retrospective post-hoc scanning to prospective build-time rejection.

---

## 2. Invariant Chain & Document Hierarchy

The document lifecycle follows the verified production chain defined in [`PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/PLAN.md):

$$\text{RELEASE} \longrightarrow \text{ACTIVATION} \longrightarrow \text{CONSTITUTION} \longrightarrow \text{CONFORMANCE} \longrightarrow \text{LICENSES} \longrightarrow \text{GOVERNANCE} \longrightarrow \text{CONTRACTS} \longrightarrow \text{STABILITY} \longrightarrow \text{SECURITY} \longrightarrow \text{VERIFICATION} \longrightarrow \text{CHANGELOG} \longrightarrow \text{ERRORS}$$

### 2.1 Binding Specification
1. **Activation $\rightarrow$ Constitution & Conformance ([ADR-0002](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0002-activation-constitution-conformance-binding.md))**:
   - Activation invariants must satisfy Axiom $\Xi_m$ of [`Ξ-CONSTITUTION.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/Ξ-CONSTITUTION.md) (Neutrality as Frame Invariance, Silence as Ethical Default).
   - Claims must map cleanly into [`CONFORMANCE.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/CONFORMANCE.md) honesty tiers (`some-true`, `build`, `open`).
2. **Licenses $\rightarrow$ Governance & Contracts ([ADR-0003](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0003-license-governance-contracts-integration.md))**:
   - Permissive open-source terms ([`LICENSE`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/LICENSE)) operate in harmony with prime-lawful commons protections ([`Ξ-LICENSE`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/Ξ-LICENSE)).
   - Operational behavior is bounded by machine contracts in [`CONTRACTS.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/CONTRACTS.md) and [`GOVERNANCE/`](file:///run/media/multiplic/AGI/prismagi/mount/GOVERNANCE/).
3. **Contracts $\rightarrow$ Stability Ownership ([ADR-0004](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0004-stability-ownership-sedona-spine.md))**:
   - Stability verification is governed strictly by [`STABILITY_OWNERSHIP.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/STABILITY_OWNERSHIP.md) and executed by `sedona-spine/` / `pirtm-core-rs` Rust engine. Gate K halts unresolved couplings.
4. **Stability $\rightarrow$ Security Policy & Advisories ([ADR-0005](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0005-security-policy-and-advisories-ratchet.md))**:
   - Disclosure flows through [`SECURITY.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/SECURITY.md); vulnerabilities documented in [`SECURITY_ADVISORIES.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/SECURITY_ADVISORIES.md) must be lockstep-patched prior to release.
5. **Security $\rightarrow$ Universal Verification ([ADR-0006](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0006-universal-verification-axiom-purity.md))**:
   - Mandates local, in-process kernel verification per [`VERIFICATION.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/VERIFICATION.md).
   - Zero-leak allowlist ratchet ($N=0$) forbidding:
     $$\mathcal{F} = \{\text{propext}, \text{Quot.sound}, \text{Classical.choice}, \text{sorryAx}, *.native\_decide.ax\_*\}$$
6. **Verification $\rightarrow$ Changelog & Error Registry ([ADR-0007](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/docs/adr/ADR-0007-lifecycle-conformance-error-registry.md))**:
   - Accomplishments and capabilities logged in [`CHANGELOG.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/CHANGELOG.md).
   - All failure modes must map to valid diagnostic codes registered in [`ERRORS.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/ERRORS.md).

> **IMMUTABILITY MANDATE REMINDER:**  
> **DO NOT EDIT ANY MACHINE-GENERATED DOCUMENTS.**  
> Documents marked with generated headers (`CONFORMANCE.md`, `ERRORS.md`, `CONTRACTS.md`, `*.lock`) are outputs of automated compiler tasks. Manual edits to these files violate Rule R1 and will be refused by the gatekeeper.

---

## 3. Preconditions for Release Qualification (P1 – P11)

| Precondition | Focus Area | Requirement | Status | Verification Witness |
|---|---|---|---|---|
| **P1** | Template Spec | Specification of template emission, admission, and root-hash coverage | `Satisfied with Test` | `dist/template/README.md` (`uor/template-cone/v1`), `cargo xtask verify-template` |
| **P2** | Correctness Proof | Choice of emission proof method (inspection / class-tested / Lean-checked) | `Satisfied with Test` | `model/ConeModel.lean`, `model/MultiplicityConservation.lean` (0 sorry, 0 axioms) |
| **P3** | Composition Rule | Rule for cone composition (union / intersection / parameterized) | `Satisfied with Test` | `core/cone_carrier.py`, `tests/test_t5_composition_rule.py` (`set_union`) |
| **P4** | Ledger Schema | Specification of dual-portion ledger schema and migration path | `Satisfied with Test` | `core/gate3_checker.py`, `tests/test_t4_ledger_migration.py` |
| **P5** | Circularity Analysis | Method breaking kernel/template cycle (staged bootstrap / DDC AC4.6) | `Satisfied with Test` | `tests/test_t1_minimal_activation.py` (`test_p5_kernel_disjointness_invariant`) |
| **P6** | Auditor Independence | Proof that template does not mutate kernel, nor kernel mutate auditors | `Satisfied with Test` | `tests/test_t6_auditor_independence.py` (A1–A4 & cross-party trees verified) |
| **P7** | Authority Registration | G1 and Q3 owner registers established (acceptance gate) | `Pending Governance` | Awaiting G1 steward authority key signing |
| **P8** | Record Re-Audit | Re-audit of legacy Phase 1–7 records under new schema | `Pending Governance` | Awaiting G2 ledger re-attestation |
| **P9** | Template Mutation Removal | Template updated to remove multi-artifact writes (per ACTIVATION Rev 2) | `Satisfied with Test` | `scaffold/prism-default/`, read-only invariant enforced on `README.md` |
| **P10** | Conflict Closure | Closing the external-instruction-lock action mooted by minimal model | `Satisfied with Test` | `external-instruction-lock-8931c560d6673f1b327e.json` marked `CLOSED_SUPERSEDED` |
| **P11** | README Format Spec | Normative specification for README cone declaration syntax | `Satisfied with Test` | Managed `<!-- BEGIN TEMPLATE-CONE -->` syntax verified fail-closed |

### 3.1 Production Packaging Pipeline (Stage 4 / ADR-0011)
The production template distribution is compiled and packaged via `cargo xtask pack-template`:
- **NPM Package**: `dist/uor-prism-template-1.0.0.tgz`
- **HOLO Package**: `dist/uor-prism-template-1.0.0.holo`
- **Publication Index**: [`reports/PRODUCTION-RELEASE-PACKAGE.json`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME/template/reports/PRODUCTION-RELEASE-PACKAGE.json)

---

## 4. Current Verification State

```
Current-Chain Verdict: NOT_EVALUATED
(This state is neither Claimed, Witnessed, nor Impassable; it is the honest record of pending preconditions).
```
