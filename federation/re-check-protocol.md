# Re-check Protocol (Phase E — ADR-0021)

## Purpose

When an artifact crosses a pin boundary, the consumer re-establishes the claim under the consumer's pin. This protocol is executable from the specification alone.

## Procedure

For each crossing `(artifact, producer_pin, consumer_pin)`:

1. **Identify the artifact** by its content digest and birth pin from `pin-boundary-map.json`.
2. **Load the consumer's Phase 0 anchor** (the consumer's preflight attestation).
3. **Run the Phase 3 Gate 3 wrapper** under the consumer's pin against the artifact's `process.json` files.
4. **Classify the verdict**:
   - `certified`: cone is empty or §4-allowed under the consumer's manifest.
   - `gate3_partial`: cone contains declared extensions the consumer recognizes.
   - `rejected`: cone contains §4-forbidden constants not declared.
   - `unknown_escalated`: cone contains constants neither in §4 nor declared — surfaced for manifest review.
5. **Emit a consumer-side witness** (`consumer-witness-format.json`) naming:
   - The consumer's anchor.
   - The re-check performed (wrapper version, manifest version).
   - The verdict.
   - The residual trust still carried.

## What is re-checked

| Re-check type | What the consumer verifies |
|---------------|---------------------------|
| `cone-conformance` | The artifact's axiom cone is within the consumer's §4 ∪ §4b. |
| `behavioral-equivalence` | The artifact produces equivalent outputs on the consumer's corpus. |
| `receipt-validity` | The receipt's signature and trust assumptions are valid under the consumer's verifier. |
| `full-wrapper` | All of the above. |

## What the resulting attestation covers

The consumer's witness attests that the re-check was performed under the consumer's pin. It does **not** attest that the artifact is correct — only that the re-check was performed and the verdict recorded.

## Residual trust

Every consumer witness names the residual trust carried (e.g., "ZK soundness assumed, not verified"). Residual trust is declared, not hidden.