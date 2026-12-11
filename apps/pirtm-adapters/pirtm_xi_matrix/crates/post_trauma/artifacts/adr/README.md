# Post-Trauma Physics — LexLean Production ADR Series

**Scope:** Production-grade implementation of the post-trauma physics control plane as a closed-lexicon LexLean project.

**Status:** All ADRs in this series are `Proposed`. No production claim is made until the LexLean acceptance gate in ADR-PT-009 produces a verified, content-addressed receipt.

## Project-local production boundary

This series deliberately keeps every production artifact inside:

```text
Foundations/Projects/post_trauma/
```

The host `LexLean/` repository is a pinned toolchain dependency, not a source of production code. No file under `LexLean/`, root `docs/`, or root `artifacts/` is modified by this workstream. The project-local `docs/` and `artifacts/` directories are the authoritative mirror pair for this project.

## ADR ledger

| ID | Title | Status | Depends on |
| :--- | :--- | :--- | :--- |
| [ADR-PT-001](proposed/ADR-PT-001-Project-Local-LexLean-Production-Boundary.md) | Project-Local LexLean Production Boundary | Proposed | — |
| [ADR-PT-002](proposed/ADR-PT-002-Deficit-Field-and-Curvature-Kernel.md) | Deficit Field and Curvature Kernel | Proposed | 001 |
| [ADR-PT-003](proposed/ADR-PT-003-Health-Targeted-Contraction-and-Recovery-Certificate.md) | Health-Targeted Contraction and Recovery Certificate | Proposed | 001, 002 |
| [ADR-PT-004](proposed/ADR-PT-004-Fail-Closed-Gate-Pipeline-and-Graded-Interlock.md) | Fail-Closed Gate Pipeline and Graded Interlock | Proposed | 001, 002, 003 |
| [ADR-PT-005](proposed/ADR-PT-005-Capacity-Telemetry-Consent-and-Privacy-Vault.md) | Capacity Telemetry, Consent, and Privacy Vault | Proposed | 001, 002, 004 |
| [ADR-PT-006](proposed/ADR-PT-006-Dissonance-Ops-and-Phase-Mirror-Resolution.md) | Dissonance Ops and Phase Mirror Resolution | Proposed | 001, 004, 005 |
| [ADR-PT-007](proposed/ADR-PT-007-Bounded-Topology-Mitosis-and-Federation.md) | Bounded Topology, Mitosis, and Federation | Proposed | 001, 004, 005 |
| [ADR-PT-008](proposed/ADR-PT-008-Biosemantic-AI-and-Multi-Agent-Interlock.md) | Biosemantic AI and Multi-Agent Interlock | Proposed | 001, 004, 005, 007 |
| [ADR-PT-009](proposed/ADR-PT-009-Evidence-Receipts-and-Operational-Acceptance.md) | Evidence, Receipts, and Operational Acceptance | Proposed | 001–008 |
| [ADR-PT-010](proposed/ADR-PT-010-Legal-Treasury-and-Dignity-Controls.md) | Legal, Treasury, and Dignity Controls | Proposed | 001, 004, 009 |

## Dependency graph

```text
001 ─┬─> 002 ─> 003 ─> 004 ─┬─> 005 ─┬─> 006
     │                      │         ├─> 007 ─> 008
     │                      │         └───────────┘
     │                      └─────────────> 009 ─> 010
     └────────────────────────────────────> 009
```

## Recommended implementation order

1. **Kernel first:** ADR-PT-001 → ADR-PT-002 → ADR-PT-003.
2. **Control plane:** ADR-PT-004 → ADR-PT-005.
3. **Operations:** ADR-PT-006 → ADR-PT-007 → ADR-PT-008.
4. **Release:** ADR-PT-009 → ADR-PT-010.

An ADR may be accepted only after its dependencies have live receipts, unless the ADR explicitly narrows its claim.

## Production layout defined by ADR-PT-001

```text
post_trauma/
├── docs/
│   ├── adr/
│   │   ├── README.md
│   │   └── proposed/ADR-PT-*.md
│   ├── PIRTM-README-Claim-Table.md
│   └── PIRTM-axiom-ledger.md
├── artifacts/
│   ├── PIRTM-README-Claim-Table.md      # byte-identical mirror of docs/
│   ├── PIRTM-axiom-ledger.md            # byte-identical mirror of docs/
│   └── receipts/                        # lexlean verify attestations
├── lexlean/
│   └── post-trauma/
│       ├── lexlean.toml
│       ├── lexlean.lock
│       ├── lakefile.toml
│       ├── lean-toolchain
│       ├── glossary/                    # project-local closed lexicons
│       ├── src/*.lex.tex                # formal + production roots
│       └── expected/{build,verify}/     # committed deterministic outputs
├── runtime/                             # generated Rust + Kani harnesses
└── ci/verify.sh                         # fail-closed local CI entrypoint
```

## Acceptance model

An ADR moves from `Proposed` to `Accepted` only when all of the following are on-tree:

1. The named `.lex.tex` modules pass `lexlean check`, `lexlean build`, and `lexlean verify`.
2. The module's theorem set discharges under the declared axiom policy, with no `sorry`, no `admit`, and no float literal in a proof path.
3. A content-addressed receipt exists under `artifacts/receipts/` and its SHA-256 matches the verified build output.
4. The claim table row changes from `⏳ In Progress` to `✅ Complete` only with that receipt linked.
5. Any residual proof obligation is recorded as `AX-PT-*` or `ENF-PT-*` in the project-local axiom ledger.

## Source corpus

The ADRs are grounded in the following on-tree documents in this folder:

- `Post Trauma Physics.tex` — formal/refinement specification, 45 pp.
- `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex` — control-plane and service specification, 13 pp.
- `Governance_Control_Plane.tex` — 16-slide governance summary.
- `Institutional Control vs Decentralized Topologies.tex` — legal/topology context, 11 pp.
- `The Political Economy of Composure.tex` — trauma/composure theory, 6 pp.
- `Enforced Forgiveness and Institutional Compliance.tex` — duplicate source with distinct metadata, 6 pp.
