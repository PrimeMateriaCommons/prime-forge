# ADR-PT-009: Evidence, Receipts, and Operational Acceptance

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** ADR-PT-001 through ADR-PT-008

## Context

The preceding ADRs define what must be true. This ADR defines how the project proves it and how it decides that production is safe to start. The corpus requires proof-carrying governance, a claim table, an axiom ledger, and a fail-closed control plane. Without a single evidence chain, each subsystem can claim completion independently and the composite system can still be unsafe.

## Decision

### 1. Evidence chain

Every production claim follows one chain:

```text
.lex.tex source
  → lexlean check
  → lexlean build
  → lexlean verify
  → content-addressed attestation
  → SHA-256 receipt in artifacts/receipts/
  → claim table row
  → axiom ledger reconciliation
```

A claim without a receipt is not a claim. A receipt without a matching source hash is stale and must be regenerated.

### 2. Receipt format

```text
Receipt = record
  receipt_id      : Hash
  adr_id          : AdrId
  module          : ModuleName
  source_sha256   : Hash
  build_sha256    : Hash
  verify_sha256   : Hash
  toolchain       : ToolchainPin
  lexlean_commit  : CommitHash
  axioms          : List AxiomName
  theorem_count   : Nat
  timestamp       : Scaled
  signer          : Agent
```

The receipt is JSON, canonicalized, and stored at:

```text
artifacts/receipts/<adr_id>/<module>.json
```

The canonical bytes are hashed; the hash is recorded in the claim table.

### 3. Project-local CI

`ci/verify.sh` is the single entrypoint and runs the following gates:

| Gate | Check | Failure |
| :--- | :--- | :--- |
| C1 | `lexlean check` | abort |
| C2 | `lexlean build` | abort |
| C3 | `lexlean verify` | abort |
| C4 | axiom audit matches declared policy | abort |
| C5 | `sorry`/`admit` scan empty | abort |
| C6 | float-literal scan of proof/production paths | abort |
| C7 | deterministic rebuild matches `expected/` | abort |
| C8 | `cargo test` for runtime | abort |
| C9 | `cargo kani` for harnesses | abort |
| C10 | `docs/` ↔ `artifacts/` byte-identical | abort |
| C11 | receipt SHA-256 matches source/build/verify | abort |
| C12 | claim table row has a live receipt | abort |

`ci/verify.sh` must be runnable offline after `lexlean lock`; it may not fetch artifacts or update dependencies.

### 4. Claim table

`docs/PIRTM-README-Claim-Table.md` is the project-local ground truth. Each row has:

```text
Subsystem | ADR | Status | Evidence | Open debts
```

Status meanings:

- `✅ Complete` — on-tree, verified, receipt linked, no open ADR defect.
- `⚠️ Partial` — on-tree but a documented defect remains.
- `⏳ In Progress` — ADR accepted, implementation not yet verified.
- `❌ Broken` — claim exists but verification fails or evidence is missing.

The initial state for this series is `⏳ In Progress` for every subsystem. A row may not be marked `✅ Complete` until C11 passes for its receipt.

### 5. Axiom ledger

`docs/PIRTM-axiom-ledger.md` records:

- `AX-PT-*` proof obligations that are not yet discharged;
- `ENF-PT-*` enforcement gaps (for example, a runtime check that is specified but not wired);
- the ADR that owns each item;
- the closure condition and the closing receipt.

An open `AX-PT-*` or `ENF-PT-*` blocks `✅ Complete` for the owning ADR.

### 6. Operational acceptance

Production cutover requires all of the following:

| Criterion | Threshold |
| :--- | :--- |
| Gate pass rate on dry-run corpus | `100%` for safety actions |
| Proof coverage of production roots | `100%` |
| Contractivity certificate coverage | `100%` of in-envelope actions |
| Capacity telemetry coverage | `≥ 95%` of agent-windows |
| Dissonance S1/S2 closure within SLA | `≥ 95%` |
| Kill-switch drill | passes within `60s` |
| Rollback drill | passes within `15min` |
| Claim table | no `❌ Broken` rows |
| Axiom ledger | no open `AX-PT-*` for safety-critical modules |

A dry-run corpus is a recorded set of proposals, including adversarial and missing-data cases, replayed through the gate.

### 7. Incident response

An incident is any of:

- a gate accepted an action that later violated a certificate;
- a receipt failed verification;
- a kill-switch drill failed;
- an adversarial event reached execution;
- a claim table row was found to be stale.

Response:

1. Freeze the affected subsystem to `Red`.
2. Preserve the evidence log and receipt chain.
3. Open an `S1` Dissonance ticket.
4. Re-verify the last known good receipt.
5. Publish a post-incident Phase Mirror record.
6. Update the claim table and axiom ledger before resuming.

### 8. Reproducibility

The build is reproducible when:

```text
build(source, toolchain, lock) = build(source, toolchain, lock)
```

Byte-for-byte equality is required for `expected/build/` and `expected/verify/`. Timestamps and hostnames are excluded from canonical outputs. The receipt records the toolchain pin and LexLean commit; a mismatch is a hard failure.

## Formal modules

| Module | Contents |
| :--- | :--- |
| `src/Evidence.lex.tex` | `Receipt`, canonicalization, hash chain |
| `src/Claims.lex.tex` | claim status lattice, receipt requirement |
| `src/Ledger.lex.tex` | axiom/enforcement debt records |
| `src/Acceptance.lex.tex` | cutover criteria as predicates |
| `src/Main.lex.tex` | imports and production entrypoint |

## Theorem obligations

| Theorem | Statement |
| :--- | :--- |
| `receipt_hash_matches` | stored hash equals canonical receipt hash |
| `no_claim_without_receipt` | `✅ Complete` implies a live receipt |
| `axiom_policy_enforced` | verified module axioms ⊆ declared policy |
| `no_sorry_in_production` | production closure contains no `sorry`/`admit` |
| `no_float_in_certificate` | certificate path contains no float literal |
| `reproducible_build` | two builds from same inputs are byte-identical |
| `claim_table_matches_artifacts` | docs and artifacts rows are identical |
| `cutover_requires_all` | cutover implies every criterion holds |
| `incident_freezes_subsystem` | incident implies `Red` |

## Failure modes

| Failure | Behavior |
| :--- | :--- |
| Receipt hash mismatch | C11 abort; claim reverts to `❌ Broken` |
| Docs/artifacts divergence | C10 abort |
| Axiom policy violation | C4 abort |
| `sorry` found | C5 abort |
| Float in proof path | C6 abort |
| Non-deterministic build | C7 abort |
| Kani failure | C9 abort |
| Open `AX-PT-*` on safety module | cutover blocked |

## Acceptance gate

ADR-PT-009 is accepted when:

1. `ci/verify.sh` exists and passes from a clean checkout.
2. All receipts for ADR-PT-001 through ADR-PT-008 are present and hash-valid.
3. The claim table has no `❌ Broken` rows.
4. The axiom ledger has no open `AX-PT-*` for safety-critical modules.
5. Kill-switch and rollback drills pass.
6. A dry-run corpus passes with `100%` safety-action gate pass rate.
7. `docs/` and `artifacts/` are byte-identical.

## Consequences

- **Positive:** One evidence chain, one CI entrypoint, one claim table, one ledger.
- **Positive:** Production cutover is a predicate, not a meeting decision.
- **Negative:** The evidence chain is strict; a stale receipt blocks release.
- **Negative:** Dry-run corpus maintenance is ongoing operational work.

## Traceability & artifact links

- Source specification: `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`, evidence and operations sections.
- `Governance_Control_Plane.tex`, control-plane metrics.
- ADR-PT-001: project-local boundary and CI.
- ADR-PT-004: kill switch and gate pipeline.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md`.
- Receipts: `artifacts/receipts/`.
