# Governance Authority Procedure

## Sovereign Governance Owner

The **Multiplicity Sovereign Governance Trustee** is the authorized governance owner for the PRIME chain. The trustee is appointed by the **PRIME Architecture & Multiplicity Sovereign Governance Council** under the procedure `G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1`.

## Appointment

- **Date**: 2026-11-29
- **Procedure**: G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1
- **Decision rule**: Unanimous consensus of seated council members
- **Public key**: Ed25519, SHA-256 `18bc061cda1f2c09ba6a02496c4c0ff13a88c0d14346408efb9b19efb1384425`

## Scope of Authority

The governance owner is authorized to:

1. **G1 — Approval**: Sign approval records over content-addressed Phase 7 packages.
2. **G2 — Witness**: Witness Phase 6 closure under independent DDC triangulation.
3. **G3 — Supply**: Supply Phase 7 packages for evaluation under the owner's authority.

## Constraints

- The governance owner **does not produce or modify** technical artifacts.
- The owner's signature attests that **review was performed**, not that the artifact is correct.
- **Residual trust is declared**, not hidden.
- The owner's authority is bounded to the PRIME chain and does not extend to external systems.

## Signing Ceremony

The G1 signing ceremony is executed via `scripts/sign-g1-approval.sh`, which:

1. Computes the SHA-256 digest of the target package.
2. Generates an Ed25519 keypair (or uses a pre-existing secret seed).
3. Signs the `g1_signing_payload` (domain-separated JSON).
4. Writes the approval record and trusted public key to disk.
5. Verifies the record via `phase7-verify`.

## Verification

Any party can verify a G1 approval record by running:

```bash
cargo run -p phase7-federation --bin phase7-verify -- \
  --package <package.json> \
  --g1-approval <g1_approval_record.json> \
  --trusted-governance-public-key <trusted_governance_public_key.hex>
```

The verifier checks:
- Schema is `prime/governance-approval/1`.
- Decision is `approve`.
- `package_sha256` matches the package bytes.
- `public_key_sha256` matches the trusted key.
- Ed25519 signature verifies against the signing payload.
- `reviewed_at_utc` is valid RFC 3339 with UTC offset.