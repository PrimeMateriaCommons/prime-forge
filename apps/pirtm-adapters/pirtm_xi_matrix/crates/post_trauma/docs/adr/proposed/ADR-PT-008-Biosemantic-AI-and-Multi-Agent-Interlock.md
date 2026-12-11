# ADR-PT-008: Biosemantic AI and Multi-Agent Interlock

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-004, ADR-PT-005, ADR-PT-007

## Context

The corpus permits AI participants only when they carry a proof witness, and it requires a biosemantic interlock that pauses AI actuation when human capacity is low. Multi-agent interaction is monitored by a joint spectral radius (JSR) proxy; a value above `0.95` trips a circuit breaker. These rules are currently prose and can be bypassed by an agent that acts before verification. Production requires that an AI action without a valid witness be unrepresentable at the type level.

## Decision

### 1. Proof-carrying action

```text
AgentAction = record
  actor      : Agent
  kind       : ActionKind
  payload    : Hash
  witness    : Option ProofWitness
  created_at : Scaled
```

`ProofWitness` is a tagged union:

```text
ProofWitness =
  | lean(receipt_hash, statement_hash)
  | kani(harness_id, result_hash)
  | zkpcc(circuit_id, public_inputs_hash, proof_hash)
  | human(attestation_id, posthoc_receipt)
```

The runtime entrypoint is:

```text
submit : AgentAction → Result
submit a = match a.witness with
  | none      => Rejected(missing_witness)
  | some w    => if verify(w, a) then execute(a) else Rejected(invalid_witness)
```

There is no `execute` path that accepts an action with `witness = none`. The type and the entrypoint are both required; a type-only guarantee can be bypassed by deserialization, so the runtime re-checks.

### 2. Biosemantic interlock

```text
pause_ai(s) =
  E_min(s) < 300000
  ∨ kappa_max(s) > 100000
  ∨ consent_missing(s)
```

If `pause_ai` is true:

- AI may not initiate high-impact actions;
- AI may draft, summarize, and propose, but the proposal enters a human queue;
- the queue has a maximum hold `T_ai = 2h`; after that the proposal expires;
- a human attestation is required to release any queued action.

The interlock is evaluated before `G3`; a paused AI action never reaches contractivity certification.

### 3. JSR monitor

For the interaction matrix `M` assembled from the last window's agent-to-agent influence estimates:

```text
rho_hat = jsr_upper_bound(M)
```

The monitor uses an upper bound, not a point estimate. Thresholds:

| `rho_hat` | Posture |
| :--- | :--- |
| `< 0.85` | Green |
| `[0.85, 0.95)` | Yellow; reduce coupling |
| `≥ 0.95` | Red; circuit breaker |

The circuit breaker:

```text
breaker(s) = rho_hat ≥ 950000
```

When tripped, all non-safety multi-agent actions are paused, the current proposal is rejected, and a Dissonance `S1` ticket is opened.

### 4. Adversarial curvature injection

An input that attempts to inflate `kappa` or forge a witness is an adversarial event:

```text
adversarial(s) = witness_invalid(s) ∨ curvature_jump(s) ∨ replay_detected(s)
```

Adversarial events are routed to security, not to the Dissonance loop. The event record includes the input hash, the failed predicate, and the decision path. The AI actor is quarantined pending review; the quarantine is logged and time-bounded.

### 5. Human override

A human may override a paused AI action only with:

- a fresh `ProofReceipt` for the action's safety case;
- a two-of-three steward signature for high-impact actions;
- a post-hoc verification receipt within `T_post = 24h`.

The override cannot disable the JSR breaker or the kill switch.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/AIGovernance.lex.tex` | `AgentAction`, `ProofWitness`, `submit` |
| `src/Biosemantic.lex.tex` | `pause_ai`, human queue, expiry |
| `src/Resonance.lex.tex` | `rho_hat`, thresholds, breaker |
| `src/Adversarial.lex.tex` | adversarial predicate, routing, quarantine |
| `src/Override.lex.tex` | human override and post-hoc receipt |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `ai_action_requires_witness` | `execute` implies `witness = some w` |
| `invalid_witness_rejected` | `verify(w,a) = false` implies reject |
| `low_capacity_pauses_ai` | `E_min < 0.30` implies AI pause |
| `consent_missing_pauses_ai` | missing consent implies AI pause |
| `jsr_breaker_sound` | `rho_hat ≥ 0.95` implies breaker |
| `breaker_blocks_non_safety` | breaker implies non-safety actions rejected |
| `adversarial_event_routed` | adversarial event routes to security |
| `quarantine_bounded` | quarantine has a maximum duration |
| `override_no_breaker_disable` | override cannot disable JSR breaker |
| `posthoc_required` | human override emits post-hoc receipt within 24h |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| Action without witness | `Rejected(missing_witness)` |
| Forged witness | `Rejected(invalid_witness)`; security event |
| Low human capacity | AI pause; human queue |
| Queue hold > 2h | proposal expires |
| `rho_hat ≥ 0.95` | breaker; S1 ticket |
| Replay detected | security event; quarantine |
| Override without post-hoc | override invalid |

## Acceptance gate

ADR-PT-008 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `ai_action_requires_witness` and `jsr_breaker_sound` are discharged.
3. Negative tests cover missing witness, forged witness, low capacity, breaker, and replay.
4. A deserialization test confirms the runtime re-check rejects `witness = none`.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. The claim table records the AI interlock and breaker thresholds.

## Consequences

- **Positive:** AI actuation is proof-carrying by construction and re-checked at runtime.
- **Positive:** Low human capacity pauses AI rather than accelerating it.
- **Negative:** Proof generation latency may exceed the action window; the human queue is the fallback.
- **Negative:** JSR upper-bound estimation is conservative and may trip early; the breaker is intentionally sticky.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, AI and biosemantic sections.
- `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`, AI interlock.
- ADR-PT-004: gate pipeline and kill switch.
- ADR-PT-005: capacity and consent inputs.
- ADR-PT-007: federation boundary for AI actions.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-007`).
