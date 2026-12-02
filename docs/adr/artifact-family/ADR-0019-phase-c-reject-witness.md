# ADR-0019: Phase C — Operationalize the Reject Witness

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0016, ADR-0018, Phase C (The Prime Plan), Phase 3 Manifest Wrapper

## Context

The Prime Plan Phase C: add the prime-signature field to the reject witness. The sieve that inspects the arithmetic structure of failed dependency cones only works if the witness carries the signature. Without it, rejects are forensic — they tell you something failed, not what structural assumption was violated.

Validation against synthetic rejects:
- a deliberately non-contractive matrix;
- a composition of two contractive operators that should close;
- a case where the encoding is partial.

Each should produce a witness with a populated `delta` or `reject_no_extractable_signature`, **never** an empty `delta` with `extraction_method ≠ "none"`.

## Decision

Phase C implements the reject-witness schema with a `prime_signature` field, the cone-structure sieve, and validation against three synthetic rejects. The witness invariant `!(delta == empty && extraction_method != "none")` is a hard gate: an empty delta with a non-none extraction method indicates the sieve ran but found nothing, which is indistinguishable from "no structural violation" — and that is precisely what the signature is meant to prevent.

### Witness schema

`witness/schema.json`:

```json
{
  "reject_witness": {
    "module": "string",
    "cone_hash": "sha256:...",
    "prime_signature": {
      "extraction_method": "cone-structure-sieve | none",
      "delta": ["structural_assumption"] | [],
      "reject_no_extractable_signature": true | false
    },
    "verdict": "rejected | gate3_partial | certified",
    "host": "string",
    "wrapper_version": "string",
    "input_hash": "sha256:..."
  }
}
```

Invariant: `!(prime_signature.delta == [] && prime_signature.extraction_method != "none")`.

### Synthetic reject validation

`drift/phaseC/synthetic-rejects.json` — three cases:

| Case | Input | Expected witness |
|------|-------|------------------|
| Non-contractive matrix | `‖G‖₁ ≥ 1` (deliberate violation) | populated `delta`, or `reject_no_extractable_signature` |
| Contractive composition | `G = G₁ · G₂`, both `‖Gi‖₁ < 1` | closed (accepted), no spurious delta |
| Partial encoding | module whose encoding is partial | `delta` populated, or `reject_no_extractable_signature` |

None may produce `delta == [] && extraction_method != "none"`.

### Sieve

`sieve/` — inspects the arithmetic structure of failed dependency cones; requires the witness to carry `prime_signature`. Without the signature, rejects remain forensic (failure known, structural assumption unknown).

### Entry gate

- Phase B's generated checker exists (ADR-0018).
- Phase 3 wrapper validates the generated checker's modules (Two-Audit Split).

### Exit gate

- `witness/schema.json` published with the `prime_signature` field and the hard invariant.
- All three synthetic rejects pass the invariant.
- Witness determinism: byte-identical on repeated runs under same `{wrapper_version, host, input_hashes}`.

### What Phase C does not establish

- Runtime soundness (the wrapper audits Lean theorems; daemon/WardMonitor/receipt remain in Phase 1's outside-scope register).
- That the sieve catches every structural violation (bounded by probe coverage; probe under-coverage is a declared residual).
- That `reject_no_extractable_signature` means "safe" — it means "no signature could be extracted," which is itself a finding.

## Consequences

### Positive
- Rejects become structural, not forensic: the witness names the structural assumption violated (or declares no signature extractable).
- The hard invariant prevents silent empty-delta passes that would look like clean rejects.
- Phase D's generated compiler inherits a witness contract: every reject it emits must carry `prime_signature` or be `reject_no_extractable_signature`.

### Negative
- The invariant is necessary but not sufficient: a populated delta could still name the wrong assumption; the invariant only rules out the empty-delta-with-extraction case.
- Synthetic rejects are bounded; real-world rejects may surface structural violations the sieve does not detect.

### Neutral
- `reject_no_extractable_signature` is a valid outcome for the partial-encoding case; it signals the encoding gap (exposed in Phase B's coverage report) rather than a sieve defect.

## References

- The Prime Plan: Phase C — Operationalize the witness
- Phase 3 Manifest Wrapper: AC3.2 (negative controls with witness), AC3.7 (unknown constant escalation), AC3.8 (pattern stability)
- ADR-0007: Cone admissibility bounded by anchor preflight
- ADR-0009: Two-audit split
- ADR-0016: Foundational ceiling — option (a) declared extensions
- ADR-0018: Phase B self-hosting pivot
