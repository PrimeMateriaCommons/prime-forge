# ADR-PT-003: Health-Targeted Contraction and Recovery Certificate

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-002

## Context

A Banach contraction certificate is necessary but not sufficient for a trauma-informed system. A map can contract every state toward a fixed point that is itself unhealthy (for example, a low-capacity equilibrium with high curvature). The corpus therefore requires a two-part certificate: the feedback operator must contract, and its destination must lie in a health target set. The certificate must also bound recovery time, not merely assert eventual convergence.

The operational thresholds in the corpus are `E ≥ 0.65`, `κ ≈ 0`, `c ≤ 0.995`, and a recovery half-life below 48 hours at 15-minute sampling. This ADR turns those thresholds into exact `Scaled` constants and machine-checkable obligations.

## Decision

### 1. State and operator

`State` is a record over the finite agent set:

```text
State = record
  E       : Agent → Scaled      -- capacity
  kappa   : Triad → Scaled      -- curvature
  drift   : Agent → Scaled      -- deficit drift
  consent : Agent → ConsentState
```

`FeedbackOperator F : State → State` is a finite, total function assembled from the kernel's `evaluate` and the gate's `apply` (ADR-PT-004). It must be deterministic: equal inputs produce equal outputs, and the function has no hidden clock, randomness, or I/O.

### 2. Contraction under the capacity-weighted norm

Define the contraction coefficient:

```text
c = 995000 / 1000000        -- 0.995
```

The certificate must prove:

```text
Lipschitz(F, ||·||_E) ≤ c
```

for all states in the certified domain `D`. The certified domain is a closed, finite box:

```text
E_i ∈ [E_floor, scale]
kappa_t ∈ [0, max_curvature]
drift_i ∈ [0, max_total_deficit]
```

The norm is the capacity-weighted norm from ADR-PT-002. If capacity varies between iterations, the certificate must use the minimum capacity over the horizon; a time-varying metric without that minimum is rejected.

### 3. Health target set

Define the target set:

```text
T = { s ∈ State |
      (∀ i, E_i ≥ 650000) ∧
      (∀ t, kappa_t ≤ 50000) ∧
      (∀ i, consent_i = current(_)) }
```

`T` is closed under the finite box and is non-empty (witness: a state with `E_i = scale`, `kappa_t = 0`, `drift_i = 0`, `consent_i = current(_)`).

The certificate must prove both:

```text
F(T) ⊆ T                  -- target invariance
∀ s ∈ D, ∃ n ≤ N_max, F^n(s) ∈ T   -- bounded entry
```

`N_max = 192` corresponds to 48 hours at 15-minute sampling.

### 4. Recovery half-life bound

For a contraction with coefficient `c`, the distance to the fixed point obeys:

```text
d(F^n(s), x*) ≤ c^n * d(s, x*)
```

The half-life in samples is the least `n` with `c^n ≤ 1/2`:

```text
n_half ≤ ceil( ln(1/2) / ln(c) )
```

At `c = 0.995`, `n_half ≤ 139`; the operational budget is `N_max = 192`, leaving margin for sampling jitter and gate latency. The certificate records the exact rational bound `n_half ≤ 139` and the operational bound `N_max = 192`.

A transient-growth flag is required:

```text
transient_growth(s) = (rho(s) < 950000) ∧ (c > 950000)
```

where `rho` is the observed contraction ratio over the last window. If the flag is set, the gate may continue in degraded mode but must schedule a Dissonance Ops ticket (ADR-PT-006). The flag never suppresses the contraction proof; it only changes operational posture.

### 5. Rejection of collapse certificates

The verifier must reject any certificate that proves `c < 1` but does not prove `x* ∈ T`. It must also reject:

- a fixed point with `E_i < 650000` for any agent;
- a fixed point with `kappa_t > 50000` for any triad;
- a certificate that uses a different norm for the contraction proof and the target-set proof;
- a certificate whose `N_max` exceeds 192 without an approved ADR amendment;
- a certificate that assumes `consent` is always current.

This rejection is the formal expression of the corpus rule: **no contraction without destination**.

### 6. Barrier and inner approximation

The target set is checked through a barrier function:

```text
B(s) = max(
  max_i (650000 - E_i),
  max_t (kappa_t - 50000),
  max_i stale_penalty(consent_i)
)
```

with `B(s) ≤ 0 ↔ s ∈ T` for the finite box. The certificate may use a conservative inner approximation `C_hat ⊆ T` if the barrier is not differentiably tractable. `C_hat` must be explicitly defined and must satisfy `F(C_hat) ⊆ C_hat`.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Contraction.lex.tex` | `FeedbackOperator`, `Lipschitz`, `c`, contraction theorem |
| `src/TargetSet.lex.tex` | `T`, `B`, `C_hat`, invariance and non-emptiness |
| `src/Recovery.lex.tex` | `n_half`, `N_max`, half-life and entry bounds |
| `src/Enclosure.lex.tex` | finite box, minimum-capacity metric, interval enclosure |
| `src/Certificate.lex.tex` | composed `RecoveryCertificate` and verifier |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `banach_unique_fixed_point` | `F` has a unique fixed point in `D` |
| `target_nonempty` | `T` contains the healthy witness |
| `target_invariant` | `F(T) ⊆ T` |
| `bounded_entry` | every `s ∈ D` reaches `T` within `N_max` |
| `recovery_half_life_bound` | `n_half ≤ 139` at `c = 995/1000` |
| `no_collapse_certificate` | `c < 1` and `x* ∉ T` is rejected |
| `metric_minimum_sound` | time-varying capacity uses the horizon minimum |
| `transient_growth_flag_sound` | flag is set exactly on the declared predicate |
| `barrier_sound` | `B(s) ≤ 0 ↔ s ∈ T` on the finite box |
| `inner_approximation_sound` | `C_hat ⊆ T` and `F(C_hat) ⊆ C_hat` |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| `c ≥ 1` | certificate rejected |
| `c < 1` but fixed point unhealthy | certificate rejected |
| Target set empty | certificate rejected |
| `N_max > 192` | certificate rejected without ADR amendment |
| Consent assumed current | certificate rejected |
| Metric varies without horizon minimum | certificate rejected |
| Transient growth detected | gate degraded; Dissonance ticket opened |
| Inner approximation not invariant | certificate rejected |

## Acceptance gate

ADR-PT-003 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `RecoveryCertificate` is emitted for a witness state and for a deliberately unhealthy state; the latter is rejected by the verifier.
3. `recovery_half_life_bound` is discharged with exact integer arithmetic.
4. `no_collapse_certificate` is exercised by a negative test in `expected/verify/`.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. Claim table and axiom ledger are updated.

## Consequences

- **Positive:** The system cannot certify a stable but harmful equilibrium.
- **Positive:** Recovery time is an explicit, auditable bound rather than an operational aspiration.
- **Negative:** The finite-box restriction means the certificate covers the declared operating envelope only; out-of-envelope states are rejected by the gate, not proven safe.
- **Negative:** A conservative `C_hat` may delay entry; the Dissonance loop must track the gap.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, contraction and recovery sections.
- Operational thresholds: `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`.
- ADR-PT-002: kernel and weighted norm.
- ADR-PT-004: gate that consumes the certificate.
- ADR-PT-006: transient-growth ticket path.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-001`, `AX-PT-002`, `AX-PT-004`).
