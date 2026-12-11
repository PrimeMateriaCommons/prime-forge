# ADR-PT-005: Capacity Telemetry, Consent, and Privacy Vault

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001, ADR-PT-002, ADR-PT-004

## Context

Capacity `E(r,t)` is the central input to the contraction and gate pipeline. In production it must be measured without becoming a surveillance system. The corpus requires voluntary, revocable, purpose-limited consent; local computation; zero-knowledge attestation; non-punitive isolation; and a conservative treatment of missing data. A raw biometric feed must never reach the control plane, and a stale consent must never be treated as valid.

## Decision

### 1. Capacity card

A `CapacityCard` is a local, signed record:

```text
CapacityCard = record
  subject       : Agent
  window_start  : Scaled
  window_end    : Scaled
  capacity      : Scaled          -- E in [0, 1]
  load          : Scaled          -- declared demand
  coverage      : Scaled          -- fraction of expected samples present
  consent       : ConsentState
  attestation   : ZKReceipt
  signature     : Signature
```

The card contains no raw signal, no free-text note, and no identifier beyond the subject's agent id. The attestation proves that the capacity value was computed by an approved local estimator over a window of the declared length, without revealing the underlying samples.

### 2. Consent state

```text
ConsentState =
  | current(expires_at)
  | stale(expired_at)
  | revoked(at)
  | absent
```

Freshness is:

```text
P = max(0, 1 - age / tau)
```

with `tau = 90 days` for baseline consent, `30 days` for elevated-risk contexts, and `7 days` for acute/crisis contexts. A card is usable only if `consent = current(_)` and `age < tau`. `revoked` is terminal for the purpose; a new consent requires a new card and a new attestation.

Consent is purpose-limited: a card issued for capacity governance cannot be reused for performance evaluation, compensation, or disciplinary action.

### 3. Lower-quantile aggregation

The control plane never uses a single self-report as `E`. For a set of `n` cards in a window, define the lower quantile:

```text
sorted = ascending sort of included capacity values
E_low  = sorted[floor((n - 1) / 4)]      -- zero-indexed lower quartile
```

If `n < 4`, the aggregation returns `E = 0` and the gate rejects at `G2`. The lower quantile is intentional: it protects the least capacitated member rather than optimizing the average. The aggregate is computed over cards that pass consent and coverage checks; missing cards are not imputed.

### 4. Missing-data policy

```text
coverage < 0.70          ⇒ E := 0
missing > 30%            ⇒ E := 0
no current consent       ⇒ card excluded
all cards excluded       ⇒ E := 0
```

`E := 0` is a conservative lower bound, not a punishment. The gate treats it as a capacity failure and routes to a human pause, not to an automated sanction.

### 5. Privacy vault

Raw samples remain in the subject's local vault. The vault exposes only:

- `CapacityCard` with `Scaled` values;
- `ZKReceipt` proving correct local computation;
- aggregate commitments for audit.

The control plane stores commitments and receipts, not raw data. Access to the vault is logged; the log is append-only and visible to the subject. A subject can revoke access at any time; revocation takes effect at the next card boundary.

### 6. Non-punitive isolation

The following are normative:

```text
capacity_metric ∉ performance_review
capacity_metric ∉ compensation
capacity_metric ∉ disciplinary_evidence
capacity_metric ∉ promotion_ranking
```

These exclusions are enforced by a type-level separation: `CapacityCard` is not a `PerformanceRecord`, and the treasury module (ADR-PT-010) cannot consume `CapacityCard` directly. A derived aggregate may be used for governance only.

### 7. Observer bound

When a card is stale or missing, the observer may use an upper bound:

```text
E_hat = E_last + Delta_E
```

with `Delta_E` bounded by the maximum observed change per window. The gate uses `min(E_hat, E_low)`, never the optimistic bound alone. This prevents a stale high value from masking a decline.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Telemetry.lex.tex` | `CapacityCard`, `coverage`, `E_low` |
| `src/Consent.lex.tex` | `ConsentState`, freshness, purpose limitation |
| `src/Privacy.lex.tex` | `ZKReceipt`, vault boundary, non-export theorem |
| `src/MissingData.lex.tex` | coverage thresholds, `E := 0` policy |
| `src/Observer.lex.tex` | `E_hat`, `Delta_E`, conservative selection |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `consent_required_for_capacity` | a usable card implies `consent = current(_)` |
| `stale_consent_rejected` | `age ≥ tau` implies card excluded |
| `revoked_consent_terminal` | revoked consent cannot be reused |
| `lower_quantile_protects_min` | `E_low ≤` every included card |
| `small_sample_forces_zero` | `n < 4` implies `E = 0` |
| `missing_data_forces_zero` | `coverage < 0.70` implies `E = 0` |
| `raw_data_never_exported` | vault boundary excludes raw samples from control plane |
| `non_punitive_separation` | `CapacityCard` cannot inhabit `PerformanceRecord` |
| `observer_conservative` | gate uses `min(E_hat, E_low)` |
| `purpose_limitation` | card issued for governance cannot be consumed by treasury |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| Consent expired | card excluded; `E := 0` |
| Consent revoked | card excluded permanently for purpose |
| Coverage below 70% | `E := 0`; human pause |
| Fewer than four cards | `E := 0`; gate reject |
| ZK receipt invalid | card rejected |
| Vault access unauthorized | access denied and logged |
| Stale high value | `min(E_hat, E_low)` prevents masking |
| Treasury requests card | type separation rejects |

## Acceptance gate

ADR-PT-005 is accepted when:

1. The five modules compile and verify under `\noaxioms`.
2. `consent_required_for_capacity`, `stale_consent_rejected`, and `raw_data_never_exported` are discharged.
3. Negative tests cover expired consent, revoked consent, low coverage, small sample, and invalid ZK receipt.
4. The non-punitive separation is enforced by a type error in a negative test.
5. `lexlean verify` receipt is stored in `artifacts/receipts/`.
6. The claim table records the privacy boundary and the missing-data policy.

## Consequences

- **Positive:** The control plane never receives raw biometric data.
- **Positive:** Missing data cannot inflate capacity; the conservative path is the default.
- **Negative:** Lower-quantile aggregation can be overly conservative in small teams; the human pause path must be responsive.
- **Negative:** ZK attestation adds local compute and key-management burden.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, capacity and consent sections.
- Operational thresholds: `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`.
- ADR-PT-002: capacity type and weighted norm.
- ADR-PT-004: `G2` consumes cards and consent.
- ADR-PT-010: non-punitive and treasury separation.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md` (`AX-PT-005`, `ENF-PT-002`).
