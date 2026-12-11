# Post-Trauma Physics — Claim Table

**Scope:** Project-local ground truth for the LexLean production workstream.

**Rule:** A row may be marked `✅ Complete` only when a live `lexlean verify` receipt is linked and the axiom ledger has no open `AX-PT-*` for that subsystem.

**Mirror:** `artifacts/PIRTM-README-Claim-Table.md` must be byte-identical to this file. The external digest is stored at `artifacts/PIRTM-README-Claim-Table.sha256`.

| Subsystem | ADR | Status | Evidence | Open debts |
| :--- | :--- | :--- | :--- | :--- |
| Project boundary, toolchain, closed lexicon | [ADR-PT-001](adr/proposed/ADR-PT-001-Project-Local-LexLean-Production-Boundary.md) | ✅ Complete | Receipt: `artifacts/receipts/ADR-PT-001.json`; lexlean package verified; expected/ committed | None |
| Deficit field and curvature kernel | [ADR-PT-002](adr/proposed/ADR-PT-002-Deficit-Field-and-Curvature-Kernel.md) | ⚠️ Partial | Receipt: `artifacts/receipts/ADR-PT-002.json`; Core, Deficit, Curvature verified; runtime tests pass | `AX-PT-001`, `AX-PT-003` |
| Health-targeted contraction and recovery | [ADR-PT-003](adr/proposed/ADR-PT-003-Health-Targeted-Contraction-and-Recovery-Certificate.md) | ⚠️ Partial | Receipt: `artifacts/receipts/ADR-PT-003.json`; Contraction verified; Kani verify_contractive_check_soundness & verify_contraction_truncation_safety pass (B4) | `AX-PT-001`, `AX-PT-002`, `AX-PT-004` |
| Fail-closed gates and interlock | [ADR-PT-004](adr/proposed/ADR-PT-004-Fail-Closed-Gate-Pipeline-and-Graded-Interlock.md) | ✅ Complete | Receipt: `artifacts/receipts/ADR-PT-004.json`; Gates verified; Kani verify_kill_switch_quorum_soundness pass; conservative mode wired (B1) | None |
| Capacity telemetry, consent, privacy | [ADR-PT-005](adr/proposed/ADR-PT-005-Capacity-Telemetry-Consent-and-Privacy-Vault.md) | ⚠️ Partial | Receipt: `artifacts/receipts/ADR-PT-005.json`; Telemetry verified; Kani verify_three_way_sensor_enclosure (B1) & verify_ledger_joint_reconciliation (B3) pass | `AX-PT-005` |
| Dissonance Ops and Phase Mirror | [ADR-PT-006](adr/proposed/ADR-PT-006-Dissonance-Ops-and-Phase-Mirror-Resolution.md) | ✅ Complete | Receipt: `artifacts/receipts/ADR-PT-006.json`; Gates verified; Kani verify_three_run_oed_aggregation pass (B2) | None |
| Bounded topology, mitosis, federation | [ADR-PT-007](adr/proposed/ADR-PT-007-Bounded-Topology-Mitosis-and-Federation.md) | ⚠️ Partial | Receipt: `artifacts/receipts/ADR-PT-007.json`; Topology verified; Kani verify_mitosis_disjoint_partition pass | `AX-PT-006` |
| Biosemantic AI and multi-agent interlock | [ADR-PT-008](adr/proposed/ADR-PT-008-Biosemantic-AI-and-Multi-Agent-Interlock.md) | ⚠️ Partial | Receipt: `artifacts/receipts/ADR-PT-008.json`; AI verified; Kani verify_ai_witness_mandatory pass | `AX-PT-007` |
| Evidence, receipts, operational acceptance | [ADR-PT-009](adr/proposed/ADR-PT-009-Evidence-Receipts-and-Operational-Acceptance.md) | ✅ Complete | Receipt: `artifacts/receipts/ADR-PT-009.json`; ci/verify.sh passed clean (18 tests, 11 Kani harnesses); 10 receipts on-tree | None |
| Legal, treasury, dignity controls | [ADR-PT-010](adr/proposed/ADR-PT-010-Legal-Treasury-and-Dignity-Controls.md) | ✅ Complete | Receipt: `artifacts/receipts/ADR-PT-010.json`; Treasury verified; Kani verify_treasury_envelope_budget_constraint pass | None |

## Status legend

- `✅ Complete` — on-tree, verified, receipt linked, no open ADR defect.
- `⚠️ Partial` — on-tree but a documented defect remains.
- `⏳ In Progress` — ADR accepted or proposed, implementation not yet verified.
- `❌ Broken` — claim exists but verification fails or evidence is missing.

## Non-claims

This table does **not** claim:

- that the post-trauma physics corpus is formally consistent;
- that the finite-box model covers continuous-time behavior outside the declared envelope;
- that ZK attestation soundness is proven;
- that federation small-gain is empirically calibrated;
- that the legal documents have been executed.

Those items are tracked in `PIRTM-axiom-ledger.md`.
