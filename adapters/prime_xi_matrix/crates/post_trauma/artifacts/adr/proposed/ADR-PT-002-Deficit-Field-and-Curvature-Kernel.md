# ADR-PT-002: Deficit Field and Curvature Kernel

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001

## Context

The corpus uses a deficit field, an interaction graph, a curvature functional, a capacity variable, a contraction coefficient, and a drift term. These objects are described operationally but not defined precisely enough to verify. In particular, the text mixes real-valued limits with finite operational measurements. A production implementation needs a finite, exact kernel that can be compiled by LexLean without real analysis and without floating-point proofs.

The kernel must answer four questions deterministically:

1. Is the declared interaction complex well formed?
2. Is capacity non-negative and is the weighted norm well defined?
3. Is curvature zero exactly when the triad is consistent?
4. Is drift monotone in its declared components?

## Decision

### 1. Finite interaction complex

Define the following closed types in `pt.core@1.0.0`:

```text
Agent      : finite set of agent identifiers
Channel    : ordered pair (source, target) with source ≠ target
Triad      : unordered triple of distinct agents
Expectation: pair (agent, channel) with a declared expectation value in Scaled
Transport  : function Channel → Scaled
Holonomy   : Triad → Scaled
```

A `Complex` is a record containing finite agent, channel, and triad sets plus a proof that every channel endpoint is an agent and every triad member is an agent. The maximum node count is `12` (ADR-PT-007); the kernel itself is parameterized by a bound `N ≤ 12`.

### 2. Capacity and weighted norm

`Capacity E : Agent → Scaled` with `E_min = 650000` for a healthy node and a hard positive floor `E_floor = 1000` for any norm computation.

The capacity-weighted norm is:

```text
||x||_E = max_i ( |x_i| * scale / max(E_i, E_floor) )
```

The `max` with `E_floor` is mandatory: division by zero is a compile-time impossibility, not a runtime exception. The norm is defined only for vectors whose index set equals the complex's agent set.

### 3. Deficit field

For each agent `i`:

```text
deficit_i = max(0, load_i - capacity_i) + drift_i
```

where `load_i` is declared demand and `drift_i` is the sum of absolute expectation violations on incident channels, each weighted by an integer weight `w_c`:

```text
drift_i = Σ_{c incident to i} w_c * |observed_c - expected_c|
```

All terms are `Scaled`. The sum is bounded by `max_total_deficit` from the project limits; overflow is rejected by the manifest bound, not by modular arithmetic.

### 4. Curvature

For a triad `(i,j,k)`, define transport composition around the triangle:

```text
loop_ijk = T_ij ∘ T_jk ∘ T_ki
kappa_raw_ijk = |loop_ijk - one|
```

Two reports are mandatory:

- `kappa_fin_ijk = kappa_raw_ijk / scale` — always defined, robust, used by the gate.
- `kappa_log_ijk` — defined only when `loop_ijk` lies in the certified domain `[one - delta, one + delta]`; otherwise the kernel returns `none` and the gate uses `kappa_fin`.

The gate threshold is `kappa_max = 50000` (`0.05`). A triad with `kappa_fin > kappa_max` is inconsistent for gate purposes. A triad with `kappa_fin = 0` is exactly consistent.

### 5. Drift and monotonicity

Define `drift` as a finite sum of non-negative components. The kernel exposes:

```text
drift_zero      : drift = 0 ↔ every component = 0
drift_monotone  : componentwise ≤ implies drift ≤
drift_bounded   : drift ≤ max_total_deficit
```

The monotonicity theorem is the production justification for using drift as a Lyapunov term in ADR-PT-003.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Core.lex.tex` | `Agent`, `Channel`, `Triad`, `Complex`, well-formedness |
| `src/Capacity.lex.tex` | `Capacity`, `E_floor`, weighted norm, positivity |
| `src/Deficit.lex.tex` | `deficit`, `drift`, component lemmas |
| `src/Curvature.lex.tex` | `Transport`, `Holonomy`, `kappa_fin`, `kappa_log` |
| `src/Kernel.lex.tex` | composed kernel record and executable `evaluate` |

All modules declare `\noaxioms` unless an obligation is explicitly recorded in the axiom ledger. The default axiom policy is: no `propext`, no `Classical.choice`, no `funext` outside a documented quotient-free finite encoding.

## Theorem obligations

| Theorem | Statement | Discharge method |
| :--- | :--- | :--- |
| `capacity_nonnegative` | `0 ≤ E_i` for every agent | `Nat` triviality |
| `weighted_norm_pos_def` | `norm_E(x) = 0 ↔ x = 0` | finite max and positive denominator |
| `weighted_norm_triangle` | `norm_E(x + y) ≤ norm_E(x) + norm_E(y)` | integer arithmetic and max bound |
| `deficit_nonnegative` | `0 ≤ deficit_i` | `max` and sum of non-negative terms |
| `drift_zero_iff` | `drift = 0 ↔ all components = 0` | finite sum over `Nat` |
| `drift_monotone` | componentwise `≤` implies `drift ≤` | monotonicity of addition |
| `curvature_zero_iff_consistent` | `kappa_fin = 0 ↔ loop = one` | absolute-value lemma over `Int` |
| `kappa_log_domain` | `kappa_log` is defined only on the certified domain | option-type case split |
| `curvature_bounded` | `kappa_fin ≤ max_curvature` | manifest bound and finite loop |
| `kernel_total` | `evaluate` returns a verdict for every well-formed `Complex` | exhaustive finite case split |

## Failure modes

| Failure | Kernel behavior |
| :--- | :--- |
| Empty agent set | `Complex` rejected by well-formedness |
| Channel endpoint outside agent set | `Complex` rejected |
| Duplicate triad member | `Complex` rejected |
| `E_i = 0` | norm uses `E_floor`; gate separately rejects `E_i < E_min` |
| `loop` outside log domain | `kappa_log = none`; `kappa_fin` still reported |
| Sum exceeds manifest bound | project rejected at `lexlean check` |
| Undeclared token | `lexlean check` rejects before elaboration |

## Acceptance gate

ADR-PT-002 is accepted when:

1. `pt.core@1.0.0` and `pt.physics@1.0.0` are locked in `lexlean.lock`.
2. The five modules above compile with `lexlean check` and `lexlean build`.
3. Every theorem in the table is present in `expected/verify/` and is axiom-clean under the declared policy.
4. `lexlean verify` emits a receipt whose SHA-256 is recorded in `artifacts/receipts/`.
5. The claim table row for the kernel is updated with that receipt.
6. No float literal appears in `src/` or in the generated certificate path.

## Consequences

- **Positive:** The kernel is finite, exact, and executable; no real-analysis library is required.
- **Positive:** `kappa_fin` is always available, so a log-domain failure cannot silently disable curvature checks.
- **Negative:** Fixed-point scale and overflow bounds must be maintained as explicit constants.
- **Negative:** The finite-complex restriction excludes continuous-time proofs; continuous claims are out of scope for this ADR and must be approximated by a documented sampling theorem.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, sections on deficit, curvature, capacity, and drift.
- Control-plane thresholds: `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`.
- ADR-PT-001: project boundary and exact arithmetic.
- ADR-PT-003: contraction certificate consumes `deficit`, `drift`, and `||·||_E`.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-001`, `AX-PT-003`).
