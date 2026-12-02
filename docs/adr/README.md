# ADR Index: The Prime Plan Implementation Series

**Status:** Living Document
**Date:** 2026-12-01
**Repository:** `/docs/adr/`
**Series:** ADR-0016 through ADR-0022

## Overview

This ADR series implements **The Prime Plan** (`docs/adr/The Prime Plan.txt`): the chain's bigger mission is generation — using the closed measurement instrument to derive tools from proved specifications. Generation is only meaningful once measurement is closed on the fragment intended to be generated from; the two phases and their sequencing are distinct.

The series is gated on **ADR-0016**, the foundational-ceiling decision (option (a): PA as the policy layer, extensions declared per domain), which is upstream of Phase D.

Companion document: `docs/adr/The Prime Plan - Implementation Plan.md` — the authoritative task decomposition with entry/exit gates, deliverables, and tests per phase.

## Foundation (pre-existing, not superseded)

| Series | Location | Scope |
|--------|----------|-------|
| ADR-0001..ADR-0015 | `docs/adr/artifact-family/` | PIRTM artifact family architecture, format authority, lockfile, gates, governance, CI/CD, release, chain integration |
| ADR-0016..ADR-0022 | `docs/adr/` | The Prime Plan implementation: phases A–E, foundational ceiling, gating |

The two series are complementary: ADR-0016..0022 do not modify ADR-0001..0015; they build on them (two-audit split, cone admissibility bounded by anchor, verdict taxonomy, chain verdict unchanged).

## ADR Series — The Prime Plan Implementation

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0016](ADR-0016-foundational-ceiling-decision.md) | Foundational Ceiling — PA Policy Layer with Declared Extensions | All (gates D) | Option (a): PA policy layer stays PA-clean; each domain declares its extension; application layer carries extensions |
| [ADR-0017](ADR-0017-phase-a-measurement-closure.md) | Phase A — Measurement Closure on the Fragment | A | Four ordered runs (C1-Q, C1-zmod5, C1-S₃, C3); trust-base staircase per condition; xRC1 ambiguity resolved |
| [ADR-0018](ADR-0018-phase-b-self-hosting-pivot.md) | Phase B — The Self-Hosting Pivot | B | Admissibility core in LexLean compiled through PrismPM; axiom set matches declared primes exactly; gate `provisional` until Phase 3b re-audit |
| [ADR-0019](ADR-0019-phase-c-reject-witness.md) | Phase C — Operationalize the Reject Witness | C | `prime_signature` field on reject witness; cone-structure sieve; hard invariant `!(delta == [] && extraction_method != "none")` |
| [ADR-0020](ADR-0020-phase-d-first-backend.md) | Phase D — Generate the First Backend | D | Generated compiler for smallest target; cone-audit Match/Delta; Delta is a generator defect blocking progression |
| [ADR-0021](ADR-0021-phase-e-federation-boundary.md) | Phase E — Federation Boundary / Consumption | E | Pin-boundary map; executable re-check protocol; license boundary resolved before distribution; consumer-side witness |
| [ADR-0022](ADR-0022-implementation-plan-and-gating.md) | Implementation Plan and Phase Gating | All | Plan as gating artifact; provisional vs closed; R8 gate pre-commit; chain verdict `NOT_EVALUATED` unchanged |

## Phase Completion Criteria Summary

| Phase | Entry depends on | Exit artifact | Binary exit criterion |
|-------|-----------------|---------------|----------------------|
| **A** | Phase 0 anchor; PIRTM v1 source checkable | `drift/measurement/staircase.json` | 4 runs archived in order; xRC1 ambiguity resolved |
| **B** | Phase A closed; Phase 3a wrapper validated | `drift/phaseB/axiom-delta.json` | `generated_axioms == declared_primes` or declared delta finding |
| **C** | Phase B generated checker | `witness/schema.json` | 3 synthetic rejects satisfy the hard invariant |
| **D** | Phase C closed; ADR-0016 in effect | `drift/phaseD/cone-audit.json` | `classification == "Match"`; Delta blocks until fixed |
| **E** | Phase D closed | `federation/pin-boundary-map.json` | Re-check protocol executable by 2nd party under a different pin; ≥2 cross-pin re-checks explained |

## Cross-phase Invariants Preserved

| Invariant | How This Series Addresses It |
|-----------|------------------------------|
| Chain verdict unchanged (Invariant 3) | Explicit in every ADR: phases A–E ≠ chain evaluation; verdict stays `NOT_EVALUATED` |
| Tool is not the proof (Invariant 5) | Two-audit split: LexLean `ok` (consistency) vs Gate 3 verdict (soundness), both reported |
| Every phase declares residual | Each ADR includes explicit "Does Not Establish" section |
| No template advance (Invariant 7) | Prime Plan series is a separate layer; template preconditions (P1–P11) untouched |
| Four-party structure preserved | Auditor independence (PRIME tool / LexLean / PrismPM / Qortara) unchanged; extensions are a policy-layer concern |

## Does Not Establish (series-level)

- The chain's verdict (`NOT_EVALUATED` unchanged — ADR-0012/ADR-0015).
- Soundness of any domain module's extension (declaration is not proof of minimality or soundness).
- The generator is trust-preserving in general (single artifact in Phase D; generality is a declared residual).
- Federation completeness (only declared crossings are auditable).
- Probe-set completeness (Phase A measures what the probes exercise, not the environment).

## References

- **The Prime Plan** — `docs/adr/The Prime Plan.txt` (phases A–E; the decision that gates everything downstream)
- **The Prime Plan — Implementation Plan** — `docs/adr/The Prime Plan - Implementation Plan.md` (task decomposition, gates, deliverables, tests)
- **Phase 0 External Anchor** — `docs/adr/Phase 0 External Anchor.md` (AC0.1–AC0.5; anchor is checkable, not yet checked by a second party)
- **Phase 1–7 expansions** — `docs/adr/Phase 1 Measure PIRTM.md` through `Phase 7 Federation Boundary.md`
- **ADR-0001..0015** — `docs/adr/artifact-family/README.md` (PIRTM artifact family; two-audit split; chain integration without verdict advancement)
- **Ξ-LICENSE.md** — Prime Materia / Ξ-License terms (Phase E license boundary)

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-01 | Initial series: ADR-0016 through ADR-0022 plus implementation plan |

> **Current-chain verdict: `NOT_EVALUATED`.** This ADR series specifies The Prime Plan's implementation; it does not advance the chain's verdict. The chain's verdict changes when a versioned, content-addressed Phase 7 package is supplied and evaluated.
