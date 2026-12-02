# ADR-0016: Foundational Ceiling — PA Policy Layer with Declared Extensions (Option a)

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0015, ADR-0017 through ADR-0021, Phase 0 External Anchor, Phase A–E (The Prime Plan), Phase 1–7 expansions

## Context

The Prime Plan's Phase D (generate the first backend) and Phase E (federation boundary) are blocked on "the decision that gates everything downstream": what is the foundational ceiling?

Two options were identified in The Prime Plan:

- **(a) PA as the policy layer, extensions declared per domain.** Each domain module declares its extension; the policy layer stays PA-clean; the application layer carries the extensions. Preserves the PA story ("the policy layer is PA-encodable") at the cost of fragmenting the trust base across layers.
- **(b) Move the whole trust base to a stronger foundation and lose the PA story.** One foundation, one declaration; reals, Banach spaces, spectral norms, the contractivity condition ‖G‖₁ < 1 − ε all live natively. Cleaner in one sense, but the meaningful claim "the policy layer is PA-encodable" is lost.

The runtime's actual mathematics — reals, Banach spaces, spectral norms, contractivity — cannot live in PA (Peano Arithmetic). Every step past elementary C1 is a step up the trust-base staircase, and the staircase has a top that must be named. This decision is upstream of Phase D: a generated compiler for a tensor language will not be PA-clean, and whether that is a declared extension (option a) or a re-baselining (option b) determines what the generator's success criterion even is.

## Decision

We adopt **option (a): PA as the policy layer, extensions declared per domain.**

### Binding rules

1. **The policy layer stays PA-clean.** No §4-forbidden constant may appear in the policy layer's observed cone without a declared extension.
2. **Each domain module declares its extension.** A module whose theorem requires constants outside PA (e.g., spectral-norm reasoning over reals) declares them in its §4b block, classified as `necessary`, `inherited`, or `accidental` (Phase 1/Phase 2 classification discipline).
3. **The application layer carries the extensions.** Generated artifacts (Phase D's backend compiler and downstream) inherit the declared extensions of the modules they are generated from; the generator's success criterion is cone preservation ∪ declared extensions, not PA-purity of the artifact.
4. **The staircase is the measurement artifact.** Phase A publishes the trust-base staircase per condition (which conditions are PA-clean, which require declared extensions). The staircase top — the highest foundation any condition requires — is named in the staircase record and cited by every downstream phase.
5. **Option (b) remains available as a future re-baselining.** If a later phase determines that the declared-extension model fragments the trust base beyond operability, a new foundational-ceiling decision (option b) is a new ADR, not an in-place edit of this one. The PA story and the stronger-foundation story are mutually exclusive at the chain level.

## Consequences

### Positive
- Preserves the meaningful claim "the policy layer is PA-encodable," which Phase 0's anchor and Phase A's measurement rest on.
- Phase D's generator has a crisp success criterion: the generated compiler's axiom set matches the core's cone ∪ declared extensions; any undeclared delta is a generator defect.
- Phase E's consumption constraint is well-formed: an artifact carrying declared extensions requires re-check at the boundary under the consumer's pin, because the consumer's PA-clean verifier does not recognize the extension.
- Keeps the trust base fragmented but auditable: each extension is declared, classified, and challenged (minimality check), rather than silently absorbed.

### Negative
- Trust base fragmentation: cone preservation must be checked per layer against that layer's declared extensions; a single "is the artifact clean?" question no longer has one answer.
- Every generated artifact must carry its extension declaration in its provenance; Phase E's pin-boundary map must record extensions per artifact.
- The minimality check (is each declared extension actually necessary?) requires reading proofs and attempting reduced statements — not mechanical.

### Neutral
- Option (b) is not rejected permanently; it is deferred as a deliberate re-baselining decision with its own ADR.
- The chain's verdict remains `NOT_EVALUATED` (ADR-0012/ADR-0015): this decision governs tooling architecture, not chain evaluation.
- Four-party structure (PRIME tool, LexLean, PrismPM, Qortara governance) is unchanged; extensions are a policy-layer concern, not a governance boundary change.

## Compliance with The Prime Plan

| Prime Plan element | Satisfaction |
|--------------------|--------------|
| "The decision that gates everything downstream" (foundational ceiling) | Decided: option (a), declared per-domain extensions |
| Phase D generator success criterion | Cone preservation ∪ declared extensions (not PA-purity of artifact) |
| Phase E consumption constraint | Artifacts with declared extensions require re-check at boundary |
| Phase A staircase output | Staircase names which conditions are PA-clean vs declared extensions |

## Does Not Establish

- That the declared-extension model is operable at scale (operability is evidenced by Phase A–D execution, not assumed here).
- That option (b) would be wrong in all futures; it is deferred, not disproved.
- The chain's verdict (`NOT_EVALUATED` unchanged).
- Soundness of any domain module's extension; declaration is not proof of minimality or soundness.

## References

- The Prime Plan: "The decision that gates everything downstream" (§: options (a) and (b))
- Phase 0 External Anchor: AC0.3 (§4 lists the empirical forbidden set), AC0.4 (§4b mechanism, non-vacuity)
- Phase 1 Measure PIRTM: AC1.2 (PIRTM §4b classification: necessary / inherited / accidental)
- Phase 2 Generate PIRTM: AC2.3 (expansion declared, classified, minimally justified)
- ADR-0007: Cone admissibility bounded by anchor preflight (§4 declarations bounded by observable constants)
- ADR-0009: Two-audit split (LexLean consistency vs Gate 3 soundness)
- ADR-0015: Chain integration without verdict advancement
