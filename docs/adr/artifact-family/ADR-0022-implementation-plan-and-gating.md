# ADR-0022: Implementation Plan and Phase Gating for The Prime Plan

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0016 through ADR-0021, ADR-0001 through ADR-0015, The Prime Plan, The Prime Plan — Implementation Plan, Phase 0–7 expansions

## Context

The Prime Plan is a strategy document, not an implementation-complete blueprint. It names five phases (A–E) and a foundational-ceiling decision, but leaves unspecified: the witness schema, staircase format, cone-comparison audit procedure, test assertions, toolchain pins, and the Phase E interface. This ADR binds the plan to the repo's existing conventions and makes the plan itself the gating artifact.

## Decision

The implementation plan (`docs/adr/The Prime Plan - Implementation Plan.md`) is the authoritative task decomposition for phases A–E. It is gated as follows:

| Phase | Entry gate | Exit artifact | Exit gate condition |
|-------|-----------|---------------|---------------------|
| A | Phase 0 anchor published; PIRTM v1 source checkable | `drift/measurement/staircase.json`, `xRC1-comparison.json` | Four runs archived in order; xRC1 ambiguity resolved |
| B | Phase A closed; Phase 3a wrapper validated | `drift/phaseB/axiom-delta.json`, `coverage-report.json` | `generated_axioms == declared_primes` or declared delta |
| C | Phase B generated checker | `witness/schema.json`, `drift/phaseC/synthetic-rejects.json` | Invariant `!(delta == [] && extraction_method != "none")` holds for all 3 synthetic rejects |
| D | Phase C closed; ADR-0016 in effect | `drift/phaseD/cone-audit.json`, generated compiler | `classification == "Match"`; Delta blocks until fixed |
| E | Phase D closed | `federation/pin-boundary-map.json`, `re-check-protocol.md`, `license-boundary.md`, consumer witness, revocation plan | Protocol executable by a second party under a different pin; ≥2 cross-pin re-checks explained |

### Gating rules (from AGENTS.md / ADR-0012 / ADR-0015)

- R8 Gate Pre-Commit: every commit passes `run_tests.py --profile fast` (HG-01..HG-10).
- Chain verdict stays `NOT_EVALUATED` (ADR-0012/ADR-0015): completing phases A–E does not advance the chain's verdict.
- R4 No Deferrals: no stubs, `TODO`, `FIXME`, or disabled feature flags in shipped work.
- R1 Single Source: models (`*.lex.tex`, `model/*.toml`) are the single source; conformance is regenerated, not hand-authored.
- Two-audit split (ADR-0009): LexLean's internal `ok` (consistency) is recorded separately from Gate 3 verdict (soundness); both reported.
- Every non-Lean artifact (wrapper, generator, attestation) is declared TCB with its assumptions (AC3.0 discipline).

### Provisional vs closed

Phases B and D emit gates marked `provisional` until the Phase 3 wrapper re-audits the artifact (3b). A phase labeled `closed` without the wrapper's re-audit is "provisional with a mislabeled gate" — the exact failure mode the plan exists to prevent (Phase 2's one-sentence summary applied chain-wide).

### Cross-phase dependencies

- ADR-0016 (foundational ceiling, option (a)) is upstream of Phase D: it determines whether the generated compiler's non-PA constants are declared extensions or a re-baselining.
- Phase 3a wrapper must exist before Phase B's artifact is finally audited (instrument precedes artifact).
- Phase E's consumption constraint depends on ADR-0016: artifacts carrying declared extensions require re-check at the boundary under the consumer's pin.

### What this plan does not establish

- The chain's verdict (`NOT_EVALUATED` unchanged).
- Soundness of any domain module's extension (declaration is not proof).
- The generator is trust-preserving in general (single artifact in Phase D; generality is a declared residual).
- Federation completeness (only declared crossings are auditable).
- Probe-set completeness (Phase A measures what the probes exercise).

## References

- ADR-0016: Foundational ceiling — option (a)
- ADR-0017: Phase A measurement closure
- ADR-0018: Phase B self-hosting pivot
- ADR-0019: Phase C reject witness
- ADR-0020: Phase D first backend
- ADR-0021: Phase E federation boundary
- ADR-0001: PIRTM Artifact Family Architecture Overview (single source, two-audit split, auditor independence)
- ADR-0007: Cone admissibility bounded by anchor preflight
- ADR-0009: Two-audit split
- ADR-0010: Four-party governance
- ADR-0012: Verdict taxonomy (`NOT_EVALUATED`)
- ADR-0015: Chain integration without verdict advancement
- The Prime Plan: phases A–E
- The Prime Plan — Implementation Plan: task decomposition
