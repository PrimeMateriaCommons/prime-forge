# ADR-0017: Phase A — Measurement Closure on the Fragment

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0016, ADR-0018, Phase 0 External Anchor, Phase A (The Prime Plan), Phase 1 Measure PIRTM

## Context

The Prime Plan Phase A: "Close measurement on the fragment you care about" — four runs, in order, each moving one step further from PA:

1. **Elementary C1 over ℚ** — constructive witness `u = -t`, no linear-algebra machinery. The pending case. Resolves whether xRC1's classical cone is attributed to the spectral machinery or to ℚ itself.
2. **C1-zmod5** — first PA-encodable case. Expected to pass with an empty non-PA extension (first (a)-pass data point on a non-trivial domain).
3. **C1-S₃** — non-commutative; two-sidedness of "equal and opposite" becomes substantive. The policy-content probe.
4. **C3 (composition closure)** — the property backend generation depends on.

Output: the trust-base staircase per condition — what each requires, which are PA-clean, which are declared extensions.

Phase A is the last measurement phase before generation (Phase B) becomes meaningful. Generation is only meaningful once measurement is closed on the fragment intended to be generated from.

## Decision

Phase A is implemented as four ordered, archived measurement runs producing a trust-base staircase artifact. Each run emits verbatim axiom output, pattern-matched against the empirical forbidden set (§4), archived byte-identical and hash-stamped.

### Staircase artifact

`drift/measurement/staircase.json` — one row per condition/run:

```json
{
  "condition": "C1-Q | C1-zmod5 | C1-S3 | C3",
  "pa_clean": true | false,
  "non_pa_extension": ["constant"] | [],
  "declared_extension": true | false,
  "cone_hash": "sha256:...",
  "anchor_used": "sha256:977e3bfb... | <second-anchor> | none",
  "finding": "string"
}
```

`anchor_used: none` is a finding, not a pass (Phase 1's Problem A applied here: measuring under a pin without a preflight is indistinguishable noise).

### xRC1 comparison

`drift/measurement/xRC1-comparison.json` — C1-Q cone vs xRC1 cone:

- If C1-Q's cone is cleaner than xRC1's → xRC1's classical cone attributed to spectral machinery, not ℚ.
- If C1-Q matches xRC1 → ℚ itself is the source.

Either outcome is a finding; the run resolves which.

### Run-level requirements (per run)

1. Verbatim `#print axioms` output for every probe, archived under the attestation.
2. Negative control: a probe whose cone contains a §4-forbidden constant is rejected (TS-08/TS-09 class).
3. Accept control: nat-add-zero / xRC1-with-declared-extension passes (scan does not reject what should pass).
4. Residual recorded: probe-under-coverage, silent pin drift, negative-control over-fit — the scan is calibrated only when measure, reject, and accept legs all fire correctly.

### Entry gate

- Phase 0 anchor published and hash-stamped (attestation `977e3bfb…` referenced as `anchor_used`).
- PIRTM v1 source exists as an independently checkable artifact (reconstruct from git history if overwritten).

### Exit gate

- `staircase.json` exists, all four runs archived in order.
- xRC1 ambiguity resolved (finding recorded: spectral machinery or ℚ).
- Staircase names which conditions are PA-clean and which require declared extensions (feeds ADR-0016's declared-extension model).

### What Phase A does not establish

- Probe-set completeness (measures what the probes exercise, not the environment).
- Non-Lean-layer trust (daemon, WardMonitor, receipt — Phase 1's outside-scope register).
- Encoding-gap boundary (whether the general admissibility condition can be encoded — Phase B).
- That the staircase top is final; it is named per current fragment, revisable as the fragment grows.

## Consequences

### Positive
- Generation (Phase B) only begins after measurement is closed — prevents the "staircase climbed from the wrong end" failure (Phase 2's structural problem C).
- The xRC1 ambiguity is resolved empirically, not by assumption.
- Each condition's PA-clean vs declared-extension status is explicit, feeding the ADR-0016 model.

### Negative
- Four runs must be executed in order; reordering invalidates the staircase's "moving one step further from PA" property.
- Probe under-coverage is a residual, not a blocker; it must be declared.

### Neutral
- If any run finds ℚ itself is the source (cone matches xRC1), the staircase starts higher than expected; Phase A's remaining steps are re-scoped, not skipped.

## References

- The Prime Plan: Phase A — Close measurement on the fragment you care about
- Phase 0 External Anchor: AC0.1–AC0.5 (preflight verbatim cones, negative controls, §4/§4b, reproducibility, frozen gate)
- Phase 1 Measure PIRTM: Problem A (pin mismatch), AC1.1–AC1.4 (cone per theorem, extensions declared, unknowns escalated, outside-scope register)
- ADR-0007: Cone admissibility bounded by anchor preflight
- ADR-0009: Two-audit split (consistency vs soundness)
- ADR-0016: Foundational ceiling — option (a) declared extensions
