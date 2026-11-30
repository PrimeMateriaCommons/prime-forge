# ADR-PT-010: Legal, Treasury, and Dignity Controls

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-004, ADR-PT-009

## Context

The post-trauma control plane governs real resources: legal entities, treasury disbursements, and human dignity. The corpus specifies a dual-entity legal wall, dual-control treasury, three-way viability, dignity impact assessment, and unconditional exit rights. These are currently narrative commitments. Production requires them to be represented as verifiable predicates that the gate and the treasury runtime cannot bypass.

## Decision

### 1. Dual-entity legal wall

Two entities are maintained:

```text
CivicEntity    : DUNA-like governance body
OperatorEntity : limited liability operating company
```

The wall is:

```text
CivicEntity.members ≠ OperatorEntity.shareholders
CivicEntity.assets ⊥ OperatorEntity.assets
CivicEntity.records ⊥ OperatorEntity.records
```

No asset, liability, or member record may be shared without a written arm's-length agreement recorded in `legal/`. The legal artifacts are project-local and versioned:

```text
legal/
├── civic/
├── operator/
├── intercompany/
└── receipts/
```

### 2. Treasury envelope

```text
Envelope = record
  period        : Scaled
  inflow        : Scaled
  committed     : Scaled
  discretionary : Scaled
  reserve_floor : Scaled
```

Rules:

```text
discretionary = max(0, inflow - committed - reserve_floor)
disbursement ≤ discretionary
reserve_floor ≥ 3 months of committed obligations
```

A disbursement above `$2,500` requires two distinct signatures. A disbursement above `$25,000` requires two signatures plus a board resolution hash.

### 3. Three-way viability

Every discretionary disbursement is scored on:

```text
Viability = (financial, operational, dignity)
```

Each dimension is `Scaled` in `[0,1]`. The disbursement is eligible only if:

```text
financial ≥ 0.50
operational ≥ 0.50
dignity ≥ 0.70
```

The minimum is used, not the average. A high financial score cannot compensate for a low dignity score.

### 4. Dignity impact assessment

A `DignityImpact` record contains:

```text
subjects_affected, severity, reversibility, consent_basis, mitigation, residual_risk
```

`residual_risk` must be `low` or `medium`; `high` is a veto. The assessment is signed by a steward who is not the disbursement beneficiary.

### 5. Exit rights

Every member has an unconditional exit right:

```text
exit(member) = true
exit_requires_no_approval
exit_preserves_accrued_balance
exit_does_not_trigger_penalty
```

Exit may not be conditioned on continued participation, confidentiality beyond trade secrets, or waiver of accrued claims. The treasury must settle accrued balances within `T_exit = 90 days`.

### 6. Distribution constraints

The following are prohibited:

```text
distribution_from_reserve_floor
distribution_before_committed_obligations
distribution_to_insider_without_arm_length_review
distribution_that_breaches_dignity_floor
```

These constraints are checked by the treasury runtime before any transfer is signed.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Treasury.lex.tex` | `Envelope`, `Disbursement`, dual-control |
| `src/Viability.lex.tex` | three-way score, minimum rule |
| `src/Dignity.lex.tex` | `DignityImpact`, veto, steward independence |
| `src/Legal.lex.tex` | entity wall predicates, arm's-length records |
| `src/Exit.lex.tex` | exit right, settlement bound |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `disbursement_requires_dual_signature` | amount > 2500 implies two distinct signers |
| `large_disbursement_requires_resolution` | amount > 25000 implies board hash |
| `reserve_floor_preserved` | accepted disbursement leaves reserve ≥ floor |
| `viability_minimum` | eligibility uses the minimum dimension |
| `dignity_veto` | `residual_risk = high` implies reject |
| `steward_independence` | dignity signer ≠ beneficiary |
| `exit_unconditional` | exit requires no approval |
| `exit_settlement_bound` | settlement within 90 days |
| `no_reserve_distribution` | distribution cannot draw below floor |
| `legal_wall_preserved` | no shared asset/record without agreement |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| Single signature > $2,500 | reject |
| No board hash > $25,000 | reject |
| Reserve floor breach | reject |
| Dignity score < 0.70 | reject |
| High residual risk | veto |
| Beneficiary signs dignity impact | reject |
| Exit conditioned on approval | reject |
| Settlement > 90 days | escalate and accrue penalty |

## Acceptance gate

ADR-PT-010 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `disbursement_requires_dual_signature`, `reserve_floor_preserved`, and `exit_unconditional` are discharged.
3. Negative tests cover single signature, reserve breach, dignity veto, beneficiary signature, and conditional exit.
4. Legal artifacts under `legal/` are linked by hash in the claim table.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. The claim table records treasury and dignity thresholds.

## Consequences

- **Positive:** Treasury and dignity constraints are enforced before signature, not after audit.
- **Positive:** Exit rights are unconditional and time-bounded.
- **Negative:** Dual-control and dignity review slow disbursements; the envelope must budget for that latency.
- **Negative:** The legal wall requires ongoing intercompany documentation.

## Traceability & artifact links

- Source specification: `Institutional Control vs Decentralized Topologies.tex`, legal and treasury sections.
- `The Political Economy of Composure.tex`, dignity and composure context.
- ADR-PT-004: gate `G5` authorization.
- ADR-PT-005: non-punitive separation.
- ADR-PT-009: evidence chain and claim table.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`ENF-PT-004`).
