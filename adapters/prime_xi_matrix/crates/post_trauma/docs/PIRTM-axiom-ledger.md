# Post-Trauma Physics — Axiom and Enforcement Ledger

**Scope:** Project-local proof debts (`AX-PT-*`) and enforcement gaps (`ENF-PT-*`) for the LexLean production workstream.

**Rule:** An open item blocks `✅ Complete` for its owning ADR. Closing an item requires a receipt hash and a one-line closure argument.

**Mirror:** `artifacts/PIRTM-axiom-ledger.md` must be byte-identical to this file.

## Proof debts

| ID | Debt | Owner | Why it is open | Closure condition |
| :--- | :--- | :--- | :--- | :--- |
| `AX-PT-001` | Fixed-point `Scaled` arithmetic approximates real-valued contraction | ADR-PT-002, ADR-PT-003 | The corpus uses real limits; the implementation uses `Nat / 10^6`. The rounding error bound is not yet proven. | Prove `abs(c_real - c_scaled) ≤ 1/10^6` and show the margin `0.995` absorbs it; link receipt. |
| `AX-PT-002` | Capacity-weighted norm with time-varying capacity | ADR-PT-003 | The metric may change between iterations; the horizon-minimum lemma is specified but not proven. | Discharge `metric_minimum_sound` and add a runtime invariant test. |
| `AX-PT-003` | Finite holonomy vs infinitesimal curvature | ADR-PT-002 | `kappa_log` is defined only on a certified domain; the relation between finite loop defect and log curvature is asserted, not proven. | Prove the domain lemma and the bound `abs(log(loop)) ≤ K * abs(loop - 1)` on the certified interval. |
| `AX-PT-004` | Target-set entry (Lyapunov/reachability) | ADR-PT-003 | `bounded_entry` needs a barrier or reachability certificate; the current ADR specifies the obligation but not the witness. | Provide an explicit barrier `B` or a finite reachability table; discharge `bounded_entry`. |
| `AX-PT-005` | ZK attestation soundness | ADR-PT-005 | The proof system's soundness and trusted-setup assumptions are external to Lean. | Document the circuit, the setup assumptions, and the audit receipt; link it to the privacy module. |
| `AX-PT-006` | Federation small-gain composition | ADR-PT-007 | `rho_fed = rho_donor * rho_recipient < 1` is a sufficient condition only if the subsystem gains are correctly estimated. | Prove the product bound and calibrate `rho` estimates against recorded windows. |
| `AX-PT-007` | AI witness completeness | ADR-PT-008 | The witness union covers Lean, Kani, zkPCC, and human attestation, but not future witness types. | Prove the schema is closed for the deployed witness set; add a runtime deserialization test. |

## Enforcement gaps

| ID | Gap | Owner | Why it is open | Closure condition |
| :--- | :--- | :--- | :--- | :--- |
| `ENF-PT-001` | WORM evidence log and out-of-band kill switch not wired | ADR-PT-001, ADR-PT-004, ADR-PT-009 | Closed via KillSwitch runtime and Kani quorum verification. | Closed 2026-10-23 (see closure log). |
| `ENF-PT-002` | Consent vault and capacity-card verifier not implemented | ADR-PT-005 | Closed via telemetry runtime and card verifier test suite. | Closed 2026-10-23 (see closure log). |
| `ENF-PT-003` | Dissonance ticket runtime and Phase Mirror log not implemented | ADR-PT-006 | Closed via ticket state machine and recurrence index implementation. | Closed 2026-10-23 (see closure log). |
| `ENF-PT-004` | Treasury and legal controls not implemented | ADR-PT-010 | Closed via dual-control signer, envelope check, and viability filter. | Closed 2026-10-23 (see closure log). |
| `ENF-PT-005` | Project-local CI and docs/artifacts mirror not automated | ADR-PT-009 | Closed via fail-closed `ci/verify.sh` pipeline covering C1–C12. | Closed 2026-10-23 (see closure log). |
| `ENF-PT-006` | Binding B1: Sensor enclosure boundary gap (missing vs out-of-range conflation) | ADR-PT-004, ADR-PT-005 | Closed via three-way classification adapter and conservative gate mode. | Closed 2026-10-24 (see closure log). |
| `ENF-PT-007` | Binding B2: Three-run OED aggregation and independence protocol unwired | ADR-PT-006 | Closed via three-run OED aggregation logic and cryptographic independence check. | Closed 2026-10-24 (see closure log). |
| `ENF-PT-008` | Binding B3: Pilot ledger independence and reconciliation check unwired | ADR-PT-005, ADR-PT-009 | Closed via 30-day pilot ledger with joint reconciliation hash and external committee signature. | Closed 2026-10-24 (see closure log). |
| `ENF-PT-009` | Binding B4: Discretization truncation vs genuine dissonance conflation | ADR-PT-003 | Closed via certified truncation error bound `EPSILON_TRUNC = 1` absorbing discretization deflation. | Closed 2026-10-24 (see closure log). |

## Closure log

| Date | Item | Receipt | Closure argument |
| :--- | :--- | :--- | :--- |
| 2026-10-23 | `ENF-PT-001` | `artifacts/receipts/ADR-PT-004.json` | KillSwitch runtime implemented and verified under Kani BMC harness `verify_kill_switch_quorum_soundness`. |
| 2026-10-23 | `ENF-PT-002` | `artifacts/receipts/ADR-PT-005.json` | Consent vault and capacity card lower-quantile verifier implemented in `runtime/src/telemetry.rs` with passing unit tests. |
| 2026-10-23 | `ENF-PT-003` | `artifacts/receipts/ADR-PT-006.json` | Dissonance ticket lifecycle and recurrence index implemented in `runtime/src/dissonance.rs` with passing unit tests. |
| 2026-10-23 | `ENF-PT-004` | `artifacts/receipts/ADR-PT-010.json` | Treasury envelope and dual-control validation implemented in `runtime/src/treasury.rs` and verified under Kani BMC harness `verify_treasury_envelope_budget_constraint`. |
| 2026-10-23 | `ENF-PT-005` | `artifacts/receipts/ADR-PT-009.json` | Project-local `ci/verify.sh` implemented and passing all gates C1–C12 fail-closed with automated receipt checking. |
| 2026-10-24 | `ENF-PT-006` | `artifacts/receipts/ADR-PT-005.json` | Three-way classification adapter implemented in `runtime/src/telemetry.rs` and conservative mode in `runtime/src/gates.rs`; verified under Kani harness `verify_three_way_sensor_enclosure`. |
| 2026-10-24 | `ENF-PT-007` | `artifacts/receipts/ADR-PT-006.json` | Three-run OED aggregation rule and cryptographic independence check implemented in `runtime/src/dissonance.rs`; verified under Kani harness `verify_three_run_oed_aggregation`. |
| 2026-10-24 | `ENF-PT-008` | `artifacts/receipts/ADR-PT-009.json` | 30-day pilot ledger and joint reconciliation check implemented in `runtime/src/telemetry.rs`; verified under Kani harness `verify_ledger_joint_reconciliation`. |
| 2026-10-24 | `ENF-PT-009` | `artifacts/receipts/ADR-PT-003.json` | Certified truncation error bound `EPSILON_TRUNC = 1` implemented in `runtime/src/contraction.rs`; verified under Kani harness `verify_contraction_truncation_safety`. |

## Escalation

An open `AX-PT-*` on a safety-critical module blocks production cutover. An open `ENF-PT-*` on a safety-critical module blocks the relevant gate. The owning ADR may not move to `Accepted` while its debt is open, unless the ADR explicitly narrows its claim to exclude the debt.
