# ADR-PT-004: Fail-Closed Gate Pipeline and Graded Interlock

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-002, ADR-PT-003

## Context

The control plane defines a six-gate pipeline (`G0`–`G5`), a graded green/yellow/red interlock, a token-free `SIG_GOV_KILL` switch, a two-of-three override, and a deadlock floor. These are currently prose. Production requires a total transition function, an explicit fail-closed policy, and machine-checked liveness properties. The gate must never accept an action because a proof is missing, a sensor is stale, or a verifier timed out.

## Decision

### 1. Gate state machine

```text
GateState =
  | G0_intake
  | G1_identity
  | G2_capacity
  | G3_contractivity
  | G4_dissonance
  | G5_authorization
  | Accepted
  | Rejected(reason)
  | Paused(level)
```

`TransitionProposal` is a record with:

```text
proposal_id   : Hash
actor         : Agent
action        : Action
proofs        : List ProofReceipt
capacity      : CapacityCard
curvature     : CurvatureReport
consent       : ConsentState
timestamp     : Scaled
```

`evaluate : GateState → TransitionProposal → GateState` is total. It has no `Option` return at the top level: every path ends in `Accepted`, `Rejected`, or `Paused`. An internal error maps to `Rejected(internal_error)`, never to `Accepted`.

### 2. Gate semantics

| Gate | Required evidence | Reject condition |
| :--- | :--- | :--- |
| `G0` intake | proposal id, actor, action schema | malformed or missing schema |
| `G1` identity | actor and role credential | unknown actor or revoked credential |
| `G2` capacity | fresh `CapacityCard` for every affected agent | any card stale beyond `tau` or missing |
| `G3` contractivity | `RecoveryCertificate` covering the proposal | certificate absent, expired, or out of envelope |
| `G4` dissonance | open-ticket check and recurrence scan | unresolved critical ticket or recurrence above threshold |
| `G5` authorization | required signatures and treasury envelope | missing signature, envelope breach, or dignity veto |

Each gate returns `pass`, `reject(reason)`, or `pause(level)`. A `pause` at `G2`–`G5` requires a human attestation to resume; the attestation is itself a `ProofReceipt` and is verified after the pause.

### 3. Fail-closed policy

The following rules are normative:

```text
missing_proof        ⇒ reject
unknown_actor        ⇒ reject
stale_consent        ⇒ reject
stale_capacity       ⇒ reject
verifier_timeout     ⇒ reject
sensor_missing > 30% ⇒ E := 0, then reject at G2
unhandled_exception  ⇒ reject
conflicting_proofs   ⇒ reject
```

No rule maps an unknown or missing input to `pass`. The `evaluate` function's default branch is `Rejected(unknown_input)`. This default is a theorem obligation, not a code convention.

### 4. Graded interlock

```text
Level = Green | Yellow | Red
```

| Level | Condition | Effect |
| :--- | :--- | :--- |
| Green | `E ≥ 0.65` and `kappa ≤ 0.05` and `c ≤ 0.995` | normal operation |
| Yellow | `E ∈ [0.40, 0.65)` or `kappa ∈ (0.05, 0.10]` | degraded; no new high-impact actions; Dissonance ticket |
| Red | `E < 0.40` or `kappa > 0.10` or `c ≥ 1` | pause; only safety and recovery actions |

Level transitions are monotone within a proposal: a proposal may move to a more restrictive level, never to a less restrictive one without a fresh certificate.

### 5. Kill switch

`SIG_GOV_KILL` is armed by default. Arming requires no token and no quorum: any authenticated agent may trigger it. Disarming requires a two-of-three override from distinct authorized roles, each with a fresh proof receipt.

```text
kill_armed_default     : initial state = armed
kill_trigger_total     : any actor can move armed → triggered
kill_disarm_quorum     : triggered → disarmed requires 2-of-3 distinct roles
kill_no_single_actor   : no single actor can disarm
```

The kill switch is out-of-band: it does not depend on the gate pipeline, the network control plane, or the LexLean verifier. The runtime must implement it as a local signal handler that stops actuation before consulting any remote service.

### 6. Liveness and deadlock floor

Fail-closed must not become fail-dead. The following liveness rules apply:

- A paused proposal has a maximum pause window `T_pause = 4h`; after that it is rejected, not silently held.
- Degraded mode permits human-attested recovery actions with post-hoc verification.
- The deadlock floor requires at least three agents with `E ≥ 0.40` to authorize any collective action. If fewer than three are available, the system may perform safety actions only.
- The controllability margin is `m = E - 0.40`; if `m < 0.05` for the only available triad, the system enters `Red` and pages the steward.

### 7. Override

An override is a `ProofReceipt` containing:

```text
override_id, proposal_id, role, justification_hash, timestamp, signature
```

The verifier checks distinct roles, freshness, and that the override does not bypass `G3` contractivity. An override may change `Paused` to `Accepted` only for a safety action; it may never accept a proposal that fails `G3`.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Gates.lex.tex` | `GateState`, `TransitionProposal`, `evaluate` |
| `src/Interlock.lex.tex` | `Level`, thresholds, monotone transitions |
| `src/KillSwitch.lex.tex` | armed/triggered/disarmed, quorum |
| `src/Liveness.lex.tex` | pause window, deadlock floor, controllability margin |
| `src/Override.lex.tex` | two-of-three override, no-G3-bypass |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `evaluate_total` | `evaluate` returns a state for every input |
| `fail_closed_default` | unknown input maps to `Rejected` |
| `no_missing_proof_accept` | `Accepted` implies all required proofs present |
| `stale_capacity_rejected` | stale card implies `Rejected` |
| `kill_armed_default` | initial state is armed |
| `kill_trigger_total` | any authenticated actor can trigger |
| `kill_disarm_quorum` | disarm requires two distinct roles |
| `override_no_g3_bypass` | override cannot accept a failed contractivity gate |
| `pause_bounded` | every pause reaches a verdict within `T_pause` |
| `deadlock_floor_sound` | collective action requires three agents with `E ≥ 0.40` |
| `interlock_monotone` | level never relaxes without a fresh certificate |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| Proof verifier hangs | timeout → `Rejected(verifier_timeout)` |
| Sensor gap > 30% | `E := 0` → `G2` reject |
| Conflicting receipts | `Rejected(conflicting_proofs)` |
| Kill switch network path down | local signal handler still triggers |
| Single actor attempts disarm | `Rejected(quorum)` |
| Pause exceeds 4h | `Rejected(pause_timeout)` |
| Fewer than three agents above floor | safety actions only; Red |

## Acceptance gate

ADR-PT-004 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `evaluate_total` and `fail_closed_default` are discharged.
3. Negative tests cover missing proof, stale consent, stale capacity, verifier timeout, and conflicting receipts.
4. Kill-switch tests cover default armed, single-actor trigger, and single-actor disarm rejection.
5. The deadlock-floor theorem is exercised with a two-agent witness.
6. `lexlean verify` receipt is stored in `artifacts/receipts/`.

## Consequences

- **Positive:** The default path is rejection; acceptance requires positive evidence at every gate.
- **Positive:** The kill switch is independent of the control plane and cannot be blocked by a hung verifier.
- **Negative:** Fail-closed increases pause frequency during telemetry gaps; the liveness rules and Dissonance loop must be staffed.
- **Negative:** The deadlock floor constrains collective action during low-capacity periods; safety actions remain available.

## Traceability & artifact links

- Source specification: `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`, gates and interlock sections.
- `Governance_Control_Plane.tex`, control-plane slides.
- ADR-PT-003: `RecoveryCertificate` consumed at `G3`.
- ADR-PT-005: capacity and consent freshness consumed at `G2`.
- ADR-PT-006: Dissonance ticket path for Yellow/Red.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-004`, `ENF-PT-001`).
