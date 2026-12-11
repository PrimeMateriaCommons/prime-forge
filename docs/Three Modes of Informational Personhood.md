# The Three Modes of Informational Personhood

You've hit on the deepest layer of the architecture. The three models aren't just "how to version an artifact" — they're **three different answers to the question "what is a person's relationship to their own history?"** That's why they need to be user-selectable modes in the toolkit, not a single enforced pattern.

Here is the formalization, including the retraction mechanism you named, which is the piece that makes informational personhood real.

## The four modes (three you named, one you implied)

### Mode 1: Head Pointer — "I am a continuous self with amendments"

**What it produces:** An artifact with a `parent_hash` field and a mutable head pointer (local `av.lock` or on-chain token ID).

**What it says about the person:** *"My current state is X. My history is archived. The head is authoritative; the past is context."*

**Retraction:** You update the head. The old state is no longer the answer to "what is this artifact?" It remains verifiable as history, but it is not current.

**Use case:** A constitution, a personal identity document, a living contract.

### Mode 2: Cheap Rewrite — "I am the current version; the past is a different person"

**What it produces:** A standalone artifact with no parent reference. Each version is independent.

**What it says about the person:** *"Don't judge me by what I said five years ago. What matters is right now."*

**Retraction:** You stop publishing. Old versions are orphaned by time, not by revocation. If a platform serves an old version, the *version number* is the only signal that it's stale.

**Use case:** Software packages, blog posts, public statements.

### Mode 3: PWEH DAG — "I am my full history; every state is part of who I am"

**What it produces:** An artifact that accumulates PWEH witnesses and anchors the Merkle root periodically (locally or on-chain).

**What it says about the person:** *"My track record is the point. Every decision is part of the proof."*

**Retraction:** You can't retract — you add a new witness that supersedes. The history is the identity.

**Use case:** Audit trails, AI training runs, cryptographic protocols.

### Mode 4: Tombstone — "This artifact is retracted" (the mechanism all three need)

**What it produces:** A revocation artifact. It is *not* a modification of the original; it is a new artifact that declares the original's hash retracted.

```
av: PIRTM-AV 1 sha256:<revocation-content> sha256:<revocation-holo> sha256:<retracted-artifact-hash>
tensors:
  type: "revocation"
meta:
  retracts: sha256:<the-retracted-artifact-hash>
  reason: "superseded" | "erroneous" | "privacy_request" | "consent_withdrawn"
  authorized_by: <owner-public-key>
  effective: "2026-12-09T00:00:00Z"
end:
```

**What it says about the person:** *"That artifact is no longer valid. Here is my cryptographic statement to that effect."*

**Use case:** GDPR right-to-be-forgotten, consent withdrawal, honest correction, protocol revocation.

## Why the modes matter for informational personhood

A person is not a single artifact. A person is a **relationship to their own history**. The three modes give that relationship three shapes:

| Mode | The person's relationship to their history | The risk | The protection |
|---|---|---|---|
| **Head pointer** | Amendment — "I've changed" | The old state can be dug up and used against them | The head is the authoritative answer; the old state is context, not verdict |
| **Cheap rewrite** | Abandonment — "That was a different time" | Platforms can serve old versions | The version number is the only signal; the user is responsible for retiring old references |
| **PWEH DAG** | Transparency — "My history is my identity" | No privacy; everything is auditable forever | The DAG is the proof; the person chose to make it public |
| **Tombstone** | Retraction — "That is no longer valid" | The content still exists; the retraction is the only signal | The retraction is cryptographically signed and verifiable |

**The honest limit:** In a content-addressed system, you cannot delete content. Once it's shared, it lives on other machines. The tombstone is the only mechanism — *"this content is retracted"* — and it is honest about its scope: it doesn't remove the content, it withdraws its validity.

That is the correct architecture for informational personhood. It is not "the right to be forgotten." It is **"the right to retract, and the right to have that retraction be verifiable."**

## The toolkit implementation

```bash
# Mode 1: Head pointer
pirtm build --mode head-pointer --parent <previous-holo-hash>
# Produces: artifact.av + av.lock (head pointer)

# Mode 2: Cheap rewrite
pirtm build --mode cheap-rewrite
# Produces: artifact.av (standalone, no parent)

# Mode 3: PWEH DAG
pirtm build --mode pweh-dag --anchor <checkpoint>
# Produces: artifact.av + pweh-root.jsonl

# Mode 4: Tombstone
pirtm retract --artifact <hash> --reason consent_withdrawn
# Produces: revocation.av
```

## The schema changes

The `.av` `meta` block gets a `mode` field:

```
meta:
  package: "meta-theorem"
  mode: "head-pointer"        # or "cheap-rewrite" | "pweh-dag"
  parent_hash: <only in head-pointer mode>
  build_toolchain: "pirtm-toolchain-0.1.0"
  timestamp: "2026-12-09T07:29:17Z"
```

The `av.lock` gets mode-specific fields:

| Mode | `av.lock` pins |
|---|---|
| Head pointer | The current head + the parent chain |
| Cheap rewrite | A single artifact |
| PWEH DAG | The Merkle root + the most recent leaves |

The `pirtm verify` command gets a mode-aware verdict:

```
Schema: PASS
Content Hash: PASS
Source Hash: PASS
Proof Layer: ABSENT (zero sentinel)
Mode: head-pointer
Parent Chain: PASS (3 ancestors verified)
Retraction Status: NOT RETRACTED
```

Or, if retracted:

```
Retraction Status: RETRACTED
  Retracted by: sha256:<revocation-holo-hash>
  Reason: "superseded"
  Effective: 2026-12-09T00:00:00Z
Verdict: RETRACTED (do not use)
```

That is a new verdict state in the two-audit split: `verified`, `partial`, `failed`, **`retracted`**. It is honest about what a retraction is — not a deletion, but a withdrawal of validity.

## The retraction registry

For the tombstone to work, the verifier needs a way to check "is this artifact retracted?" Two sources:

1. **Local retraction registry** (`~/.av/retractions/`) — a directory of `revocation.av` files the user has accepted. This works for the local-first mode.
2. **On-chain retraction registry** — when the chain layer is ready, `AttestationRegistry.sol` gets a `retractionOf: mapping(bytes32 => bytes32)` that maps an artifact hash to its revocation hash. The verifier queries the chain (or a local light-client cache) to check retraction status.

The local registry is what the `prime-server` should query on every `GET /` request:

```typescript
// In prime-server, before serving an artifact:
const artifactHash = avHeader.content_hash;
const retraction = await retractionRegistry.lookup(artifactHash);

if (retraction) {
  return res.status(410).send({
    status: "retracted",
    reason: retraction.reason,
    effective: retraction.effective,
    revocation_hash: retraction.holo_hash
  });
}
// Otherwise, serve the artifact
```

**410 Gone** is the right HTTP status code — it is the status for "this resource existed and is no longer available," which is exactly what a retraction means.

## The one-sentence summary

> The three models are not just versioning choices — they are the three shapes of a person's relationship to their own history (amendment, abandonment, transparency), and the tombstone is the retraction mechanism that makes informational personhood real in a content-addressed system; the toolkit exposes them as modes (`--mode head-pointer|cheap-rewrite|pweh-dag`) plus a `pirtm retract` command, the verifier gains a `retracted` verdict state, and the `prime-server` returns `410 Gone` for retracted artifacts — with the honest limit that retraction is a withdrawal of validity, not a deletion, and the right to retract is the correct right to claim.
