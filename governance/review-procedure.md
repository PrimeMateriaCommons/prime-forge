# G1 Review Procedure

## Procedure ID

`G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1`

## Purpose

The G1 review procedure defines how the sovereign governance owner reviews a Phase 7 federation package before signing an approval record. The procedure is **independent** of the producer and uses **DDC triangulation** (diverse double-compilation) to establish trust.

## Review Steps

### 1. Package Identification

- Compute the SHA-256 digest of the package file.
- Verify the package format is `phase7/package/1`.
- Confirm the package is content-addressed (digest matches body).

### 2. Evidence Review

Verify all nine canonical evidence keys are present and have status `Claimed` or `Witnessed`:

| Key | What to verify |
|-----|---------------|
| `pin_map` | Every artifact has a birth pin (40-char git SHA) and named re-check. |
| `recheck_protocol` | Protocol R is executable, names anchor/wrapper pins, re-establishes cone/behavior/receipt/anchor. |
| `witness_format` | Distinct from receipt, consumer-attested, names anchor and re-check, declares residual trust. |
| `receipt_trust` | Receipt types declared with trust assumptions. |
| `license_boundary` | License mapped, impassable boundaries declared. |
| `revocation_plan` | Cross-pin revocation propagation declared. |
| `transparency_status` | Log status explicit. |
| `cross_pin_results` | Two distinct consumer pins, verdicts explained. |
| `federation_attestation` | Phase 6 attestation digest linked, reproducible, consumer anchors linked. |

### 3. DDC Triangulation

For witnessed packages, verify:

- Phase 6 status is `Witnessed` (not `Closed` or `NotClosed`).
- Consumer identity is distinct from producer (different pin, different verifier ID).
- Cross-pin results have explanations (not blind re-checks).
- No silent trust transfer, no blind re-check, no receipt-as-proof, no pin drift.

### 4. Decision

- **Approve**: All evidence present, DDC triangulation passes, no findings.
- **Refuse**: Any evidence absent, malformed, or DDC triangulation fails.

### 5. Signing

If approved, sign the `g1_signing_payload` with the governance owner's Ed25519 key:

```
domain: "prime-phase7-g1-approval/v1"
package_sha256: <sha256 of package bytes>
owner_name: <governance owner name>
authority: <governing authority>
review_procedure: "G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1"
reviewed_at_utc: <RFC 3339 UTC timestamp>
decision: "approve"
public_key_sha256: <sha256 of public key bytes>
```

## What G1 Attests

G1 attests that:
- The review procedure was executed.
- The package bytes match the recorded digest.
- The governance owner authorized the package for the chain.

G1 does **not** attest that:
- The artifact is correct (that is the judge's verdict).
- The receipt is sound (that is a declared assumption).
- The consumer verifier is correct (that is a declared assumption).

## Residual Trust

Every G1 approval carries declared residual trust:
- Poseidon2 soundness (assumed, not kernel-checked).
- SHA-256 collision resistance (assumed, not kernel-checked).
- Consumer verifier correctness (assumed, not established).
- Receipt soundness (assumed, not established).