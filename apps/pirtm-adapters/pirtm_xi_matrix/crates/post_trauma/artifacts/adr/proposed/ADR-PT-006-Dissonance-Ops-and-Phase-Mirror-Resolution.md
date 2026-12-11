# ADR-PT-006: Dissonance Ops and Phase Mirror Resolution

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-004, ADR-PT-005

## Context

The corpus specifies a Dissonance Ops loop for converting operational friction into structural learning. The loop is described as five steps: detect, localize, name, redesign, and verify. Without a formal ticket schema and closure rule, the loop degrades into unverified narrative. Production requires that every closure carry a proof receipt and that recurrence be measured rather than asserted.

## Decision

### 1. Ticket schema

```text
Ticket = record
  id            : Hash
  opened_at     : Scaled
  opened_by     : Agent
  severity      : Severity
  signal        : SignalRef
  affected      : List Agent
  hypothesis    : Hash
  owner         : Agent
  lever         : Lever
  due_at        : Scaled
  state         : TicketState
  closure       : Option ClosureProof
```

```text
Severity = S1 | S2 | S3 | S4
TicketState = Open | Triaged | InProgress | Resolved | Reopened | Closed
```

`S1` is safety-critical (15-minute triage, 24-hour resolution), `S2` is 1-hour triage / 72-hour resolution, `S3` is 1-day / 14-day, `S4` is 1-week / 90-day.

### 2. Five-step loop

| Step | Output | Machine check |
| :--- | :--- | :--- |
| Detect | `SignalRef` with timestamp and source | signal is on-tree and hash-linked |
| Localize | affected agents, triads, channels | non-empty affected set |
| Name | hypothesis hash and plain-language label | label is not a person-blame term |
| Redesign | `Lever` with owner, metric, horizon | owner is distinct from opener for S1/S2 |
| Verify | `ClosureProof` | proof verifies and metric moved in declared direction |

A ticket cannot skip a step. `state` advances only through the declared order; `Reopened` returns to `Triaged`, not to `Open`.

### 3. Closure rule

`Closed` requires:

```text
closure = some p ∧ verify(p) = true ∧ p.metric = lever.metric
```

The closure proof may be:

- a LexLean verification receipt for a structural change;
- a signed metric window showing the declared movement;
- a Kani harness result for a runtime fix;
- a human attestation plus post-hoc verification for a safety action.

A narrative-only closure is rejected. The opener cannot self-close an `S1` or `S2` ticket; a distinct steward must sign.

### 4. Recurrence index

For a signal class `k` over a window `W`:

```text
recurrence(k, W) = count(closed tickets of class k in W) / max(1, count(distinct levers in W))
```

If `recurrence ≥ 2`, the loop escalates to a structural review and the ticket cannot be closed with the same lever. If `recurrence ≥ 3`, the affected subsystem enters `Yellow` until a new lever is verified.

### 5. Anti-gaming rules

```text
no_self_close_S1_S2
no_close_without_proof
no_close_with_unchanged_metric
no_reopen_without_new_signal
no_owner_equals_opener_S1_S2
no_blame_label
```

A ticket that violates any rule is `Rejected(closure_rule)` and remains open. The rules are theorem obligations, not review guidelines.

### 6. Phase Mirror linkage

Every `S1`/`S2` closure emits a Phase Mirror record:

```text
mirror_record = (ticket_id, signal, hypothesis, lever, proof_hash, recurrence)
```

The record is appended to the project-local evidence log and is mirrored to `artifacts/`. The Phase Mirror record is the audit trail that lets a later reviewer reconstruct why the system changed.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Dissonance.lex.tex` | `Ticket`, `Severity`, `TicketState` |
| `src/Loop.lex.tex` | five-step transition relation |
| `src/Closure.lex.tex` | `ClosureProof`, closure rule, anti-gaming |
| `src/Recurrence.lex.tex` | recurrence index, escalation |
| `src/Mirror.lex.tex` | Phase Mirror record and append-only log |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `ticket_requires_owner` | every non-Open ticket has an owner |
| `loop_order` | state advances only through declared steps |
| `closure_requires_proof` | `Closed` implies a verified `ClosureProof` |
| `no_self_close_S1_S2` | opener ≠ closer for S1/S2 |
| `no_close_without_metric` | closure proof metric equals lever metric |
| `recurrence_escalates` | recurrence ≥ 2 forbids same lever |
| `reopen_requires_signal` | `Reopened` implies a new signal |
| `no_blame_label` | label predicate excludes person-blame terms |
| `mirror_record_complete` | every S1/S2 closure emits all six fields |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| No owner assigned | ticket cannot leave `Open` |
| Closure without proof | `Rejected(closure_rule)` |
| Metric unchanged | `Rejected(closure_rule)` |
| Same lever recurs | escalation; `Yellow` at ≥3 |
| Opener self-closes S1 | `Rejected(closure_rule)` |
| Blame label | label rejected; ticket reopened |
| Reopen without signal | `Rejected(reopen_rule)` |

## Acceptance gate

ADR-PT-006 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `closure_requires_proof` and `no_self_close_S1_S2` are discharged.
3. Negative tests cover narrative-only closure, unchanged metric, self-close, and blame label.
4. A recurrence scenario with the same lever twice is rejected and escalated.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. The Phase Mirror record schema is documented in the claim table.

## Consequences

- **Positive:** Closure becomes evidence-bearing and reproducible.
- **Positive:** Recurrence is measured, so repeated fixes cannot masquerade as progress.
- **Negative:** Proof-bearing closure is slower than narrative closure; S1/S2 staffing must reflect that.
- **Negative:** The anti-gaming label check is lexical and must be maintained as a reviewed list.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, Dissonance Ops and Phase Mirror sections.
- `Governance_Control_Plane.tex`, Phase Mirror slides.
- ADR-PT-004: Yellow/Red interlock and pause path.
- ADR-PT-005: capacity signal source.
- ADR-PT-009: evidence log and receipt chain.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`ENF-PT-003`).
