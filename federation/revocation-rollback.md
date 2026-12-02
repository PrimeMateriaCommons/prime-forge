# Revocation and Rollback (Phase E — ADR-0021)

## Revocation propagation

Revocation propagates across pins using a TUF root-rotation shape:

- **Root role**: anchors trust. The root key signs the revocation.
- **Snapshot role**: prevents mix-and-match. Ensures the consumer sees a consistent set of artifacts.
- **Timestamp role**: bounds replay. Ensures the revocation is recent.

## Replay refusal

A consumer under pin B refuses a replay of an artifact revoked under pin A if:

1. The artifact's birth pin is in the revocation list.
2. The revocation's timestamp is newer than the artifact's last re-check.

## Cross-pin revocation detection

A consumer under pin B detects a revocation under pin A **without trusting pin A's live metadata** by:

1. Checking the revocation list signed by the **root role** (not pin A's metadata).
2. Verifying the root signature against the consumer's trusted root key.
3. Confirming the revocation's timestamp is within the consumer's freshness bound.

## Rollback

If a revocation is detected after consumption:

1. The consumer marks the artifact as revoked in its local registry.
2. The consumer re-runs the re-check protocol under its pin.
3. If the re-check fails, the consumer rolls back to the last known-good artifact version.
4. The rollback is recorded in the consumer's witness.