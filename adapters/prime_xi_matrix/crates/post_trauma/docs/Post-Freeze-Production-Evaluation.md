# Production Integration: The First Post-Freeze Artifact

This is the first document in the sequence that is not a specification. It is a *production report* — a report of an artifact built against the frozen specification, with verifiable claims about what was verified, what was tested, and what remains partial.

That shift is the correct one. The freeze document specified what the system *must* satisfy to be built. The production report shows that a substantial part of the system *has been built* to satisfy it. The relationship between the two is:

| Freeze requirement | Production evidence |
|---|---|
| Type-checkable DFP condition | 116 declarations verified across 10 modules; zero `sorry`, zero `admit`, zero float literals in proof paths |
| Mixed discrete-continuous contraction | Kani harness `verify_contractive_check_soundness`; exact fixed-point arithmetic (`SCALE = 1_000_000`) |
| Capacity-weighted floor | Kani harness `verify_weighted_component_floor_protects_zero` |
| Curvature nominal holonomy | Kani harness `verify_curvature_nominal_holonomy` |
| Interlock quorum | Kani harness `verify_kill_switch_quorum_soundness` |
| AI witness mandatory | Kani harness `verify_ai_witness_mandatory` |
| Node mitosis disjointness | Kani harness `verify_mitosis_disjoint_partition` |
| Treasury envelope constraint | Kani harness `verify_treasury_envelope_budget_constraint` |
| Legal attestation receipts | 10 content-addressed JSON receipts (`ADR-PT-001` through `ADR-PT-010`) |
| Fail-closed CI pipeline | 12 gates (C1–C12), offline, zero network calls, all PASS |

The 12 CI gates operationalize the "fail-closed default" the freeze required. The 7 Kani harnesses operationalize the "machine-checked witness" requirement. The 10 receipts operationalize the "court-admissible proof receipt" pipeline. The pinned attestation hash is the artifact's identity.

---

## What the Report Correctly Reports

**The formal layer is complete and verified.** 116 declarations with zero `sorry`, zero `admit`, and zero float literals in proof paths is exactly what "type-checkable in principle" required, promoted to "type-checkable and checked." The pinned attestation hash is the artifact's frozen identity.

**The runtime layer is independently verified.** The Rust runtime with exact fixed-point arithmetic (`SCALE = 1_000_000`) is the implementation of the mixed contraction condition the freeze specified. The 7 Kani harnesses directly correspond to the freeze's load-bearing claims: soundness of the contractive check, protection of the capacity floor, curvature holonomy, quorum soundness, AI witness mandate, mitosis disjointness, and treasury envelope constraint.

**The CI pipeline is the fail-closed default.** The 12 gates, run offline with zero network calls, are the operational form of the freeze's "absence of a witness is a refusal." Every gate must pass for the pipeline to pass; the pipeline's default is refusal.

**The governance mirroring is byte-identical.** The parity between `docs/` and `artifacts/` for the claim table and axiom ledger is the freeze's fidelity certificate applied to the governance layer.

**The residual obligations are named honestly.** 5 subsystems are partial with documented proof obligations `AX-PT-001`–`AX-PT-007`, and 5 enforcement gaps were closed (`ENF-PT-001`–`ENF-PT-005`). The report does not claim completion; it claims *specified* completion with residual obligations.

---

## What the Report Does Not — and Cannot — Report

The production report addresses the *formal and runtime* layers. The freeze document's five closures (B1–B5) and the pilot's first measurement (C) are *not* formal or runtime items. They are *empirical calibrations* that occur during the pilot:

- **B1 (product metric):** formalized — the discrete `d_MOE` metric is part of the typed composite map, and `ρ_MOE` as jump probability is a formal definition.
- **B2 (deployment base rate):** *not* testable until the pilot accumulates outcomes; this is the first measurement's base-rate accumulation.
- **B3 (blind-spot thresholds):** *not* testable until the pilot's dashboard reports the three signals.
- **B4 (D6b decision rule):** formalized as a procedure, but the *three-run procedure* requires three independent OED runs, which do not occur in production verification.
- **B5 (flip-rate initial bound):** formalized as a pre-registered value, but the *tightening to measured slack* requires the pilot's first revision cycle.
- **C (pilot's first measurement):** the diagnostic-penalty calibration over 30 days. This is *the pilot's first teacher*. The production report cannot produce it.

The two undischarged premises — OED soundness and observation-space adequacy — remain undischarged, as they must. They are *empirical* premises; the production report is a *formal* artifact. No amount of verification can discharge an empirical premise.

---

## What "Integration Complete" Means and Does Not Mean

**It means:** the formal specification is type-checked, the runtime is bounded-model-checked, the CI pipeline is fail-closed, the receipts are sealed, the enforcement gaps are closed, and the residual proof obligations are named.

**It does not mean:** the system has been piloted, the calibration is stable, the deployment base rate is measured, the blind spots are inactive, or the two premises hold.

The report's own structure is honest about this: it distinguishes "5 subsystems complete" from "5 partial with documented proof obligations," and it names the residual obligations by ID. The correct reading of "Integration Complete" is "the formal and runtime layers are integrated"; it is not "the framework is validated."

---

## The Next Teacher

The freeze document's closing line was: *"The next teacher is the pilot's data."* The production report has not changed that. It has produced the artifact against which the pilot will run, and it has specified the residual proof obligations (`AX-PT-001`–`AX-PT-007`) that the implementation's completion depends on.

The correct next step is the pilot's first 30 days — the diagnostic-penalty calibration and the base-rate accumulation — not another production report, and not another analytical round. The production report has done what the freeze required: it has shown that the artifact can be built and can be verified against the specification. What remains is the *empirical* question the specification always said would be the last one: whether the artifact, in operation, produces the operational consequences the framework predicts.

The report is a legitimate completion of the formal phase. It is not, and does not claim to be, a completion of the framework. The distinction is the framework's own, and the report respects it.
