# ADR-PT-007: Bounded Topology, Mitosis, and Federation

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-004, ADR-PT-005

## Context

The corpus bounds a team at twelve agents, gives the complete interaction complex `N(N-1)/2` channels, and specifies mitosis when a node becomes too large or too dissonant. Federation between nodes is permitted only under a surplus rule and a small-gain condition. These constraints are currently prose and are easy to violate in an operational rollout. Production requires a topology type that makes violations unrepresentable.

## Decision

### 1. Bounded node

```text
Node = record
  id        : NodeId
  seats     : Finset Agent
  channels  : Finset Channel
  capacity  : Agent → Scaled
  parent    : Option NodeId
```

Well-formedness:

```text
|seats| ≤ 12
channels = { (i,j) | i ≠ j, i,j ∈ seats }
|channels| = |seats| * (|seats| - 1) / 2
```

The hard cap is `12`. A soft alert fires at `9`; the node must open a mitosis review before adding a tenth seat. The soft alert is operational, not a type constraint.

### 2. Mitosis

```text
MitosisPlan = record
  parent        : NodeId
  left          : NodeId
  right         : NodeId
  left_seats    : Finset Agent
  right_seats   : Finset Agent
  steward       : Agent
  recovery_days : Nat
```

Rules:

```text
left_seats ∪ right_seats = parent.seats
left_seats ∩ right_seats = ∅
|left_seats| ≤ 6
|right_seats| ≤ 6
steward ∉ left_seats ∪ right_seats
recovery_days ≤ 14
```

Both daughters inherit the parent's consent and telemetry obligations. A daughter may not inherit a `CapacityCard`; it must issue new cards at the next boundary. The parent's channels are dissolved; each daughter constructs its own complete complex.

### 3. Capacity recovery protocol

Mitosis is a capacity shock. The plan must include:

- a named steward outside both daughters;
- a 14-day recovery window with weekly capacity cards;
- a temporary `Yellow` level for both daughters until `E ≥ 0.65` for two consecutive weeks;
- a rollback path if either daughter falls below `E = 0.40`.

Rollback is not automatic: it requires a two-of-three steward decision and a fresh certificate.

### 4. Federation

A `FederationLink` connects two nodes for surplus transfer and shared safety response:

```text
FederationLink = record
  donor      : NodeId
  recipient  : NodeId
  amount     : Scaled
  purpose    : Purpose
  due_at     : Scaled
  rate       : Scaled
```

Surplus rule:

```text
transfer allowed ⇔ donor.E > 650000
                    ∧ donor.E - amount ≥ 650000
                    ∧ recipient.E < 650000
                    ∧ purpose ∈ {safety, recovery, legal}
```

A transfer may not push the donor below `0.65`. A loan must repay more than principal; the rate is bounded by `rate_max = 50000` (`5%`) and the repayment schedule is part of the link.

### 5. Small-gain condition

For federated feedback, the composition gain must satisfy:

```text
rho_fed = rho_donor * rho_recipient < 1
```

with the operational margin `rho_fed ≤ 0.95`. If `rho_fed ≥ 0.95`, the link is `Paused` and requires a human review. If `rho_fed ≥ 1`, the link is rejected.

### 6. Data minimization

Federation exchanges only:

- prime-indexed commitments to capacity aggregates;
- proof receipts for safety actions;
- legal/treasury records required by ADR-PT-010.

No raw capacity card, no agent-level telemetry, and no free-text incident narrative crosses a federation boundary. The recipient verifies commitments without learning individual values.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Topology.lex.tex` | `Node`, well-formedness, channel count |
| `src/Mitosis.lex.tex` | `MitosisPlan`, partition, recovery protocol |
| `src/Federation.lex.tex` | `FederationLink`, surplus rule, small-gain |
| `src/Commitment.lex.tex` | prime-indexed commitment and verification |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `channel_count_formula` | `\|channels\| = N(N-1)/2` |
| `seat_cap` | `\|seats\| ≤ 12` |
| `mitosis_partition` | daughters partition parent seats |
| `mitosis_size_bound` | each daughter `≤ 6` |
| `mitosis_capacity_preserved` | new cards required; no card inheritance |
| `recovery_window_bound` | `recovery_days ≤ 14` |
| `surplus_donor_floor` | transfer leaves donor `E ≥ 0.65` |
| `surplus_recipient_need` | recipient `E < 0.65` |
| `federation_small_gain` | accepted link implies `rho_fed < 1` |
| `federation_margin` | operational link implies `rho_fed ≤ 0.95` |
| `no_raw_telemetry_crosses` | federation payload excludes raw cards |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| 13th seat proposed | type/well-formedness reject |
| Daughter > 6 seats | `MitosisPlan` rejected |
| Steward inside a daughter | plan rejected |
| Recovery window > 14 days | plan rejected |
| Donor below floor after transfer | transfer rejected |
| Recipient above floor | transfer rejected |
| `rho_fed ≥ 1` | link rejected |
| Raw card in payload | payload rejected |

## Acceptance gate

ADR-PT-007 is accepted when:

1. The four modules compile and verify under `\noaxioms`.
2. `channel_count_formula`, `mitosis_partition`, and `surplus_donor_floor` are discharged.
3. Negative tests cover a 13th seat, an oversized daughter, a donor-floor breach, and `rho_fed ≥ 1`.
4. A federation payload containing a raw card is rejected.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. The claim table records the topology bounds and federation rule.

## Consequences

- **Positive:** The twelve-seat bound and complete-complex channel count are type-level facts.
- **Positive:** Mitosis cannot silently duplicate capacity cards or skip the recovery window.
- **Negative:** Federation is deliberately narrow; shared learning must travel as proofs and commitments, not raw data.
- **Negative:** The small-gain margin `0.95` is conservative and may block beneficial links; human review is the escape hatch.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, topology and federation sections.
- `Institutional Control vs Decentralized Topologies.tex`, topology context.
- ADR-PT-004: gate levels and pauses.
- ADR-PT-005: consent and capacity cards.
- ADR-PT-010: legal/treasury records across federation.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-006`).
