# ADR-0072: PCAC Artifact Exchange Layer — Production-Grade Integration

**Status:** Proposed
**Date:** 2026-12-11
**Project:** PRIME / prime-forge (`crates/prime-av-parser`, `federation`, `template`, `docs/adr/artifact-family`)
**Supersedes:** None
**Related:** ADR-0055 (`content_hash` semantics), ADR-0069 (κ-label format), ADR-0070 (`artifacts.av`/`catalog.av` registration), ADR-0071 (`.av` header κ-labels), ADR-0021 (Phase E federation boundary)

## 1. Problem

The chain has been silently assuming an **artifact exchange layer** — the content-addressed transport of trust artifacts between parties that do not share a toolchain — without specifying it. Three components are gestured at but unspecified:

1. **Canonical normalization.** `body_digest: sha256:...` in `pirtm.lock` has no defined canonical input. Two producers can disagree on byte layout and report MISMATCH where none exists (the same false-positive class ADR-0071 removes for `.av` headers).
2. **Content addressing.** `.holo` carries `blake3:f51a12e...` and `pirtm.lock` pins `artifact_blake3`, but identity is conflated with location; there is no retrievability guarantee across organizations.
3. **Proof of derivation.** Lean kernel proofs attest theorem truth, but no artifact proves that a given `.holo` was derived from a given `.pirtm` source. The derivation is trusted on the producer's say-so; the attestation is a receipt, not a proof.

PCAC (Proof-Carrying Artifact Containers) names all three. It is not a new layer above Phase 7 and not a competitor to the kernel. It is the specification of the transport layer for trust artifacts — the thing `body_digest`, `artifact_blake3`, and `phase7/package/1` have been gesturing at without a canonical form.

## 2. Decision

Adopt PCAC as the **specification of the artifact exchange layer**, sitting orthogonally at Layer 6 (federation boundary), between the chain and the network. Concretely:

1. **Canonicalization standard.** Adopt RFC 8785 (JSON Canonicalization Scheme) as the normative canonical form for `body_digest`'s input: strict property ordering, whitespace elimination, ECMA-262 numeric serialization. This is the same false-positive class ADR-0071 addresses for `.av` headers, now extended to lockfile bodies. The ruleset tag is `pirtm-body-jcs-v1` (κ-labeled: `sha256:<hex>` over the JCS-canonical bytes).
2. **Content addressing.** Decouple artifact identity from location via IPFS CIDs / Merkle-DAGs. The `.holo`'s `blake3:` digest remains the chain's strong identity; the CID is the *portable* identity for cross-organization exchange. A `.holo` may carry both; consumer verifies with what it has.
3. **PCD proof of derivation.** Add a Proof-Carrying Data proof alongside the Lean proof transcript in the `.holo`: a proof that "this artifact was computed from this source by this circuit." Consumer can verify provenance without the source or the toolchain. The `.holo` carries **both** proofs; consumer chooses which to check.
4. **Data availability.** Integrate IPFS/Filecoin/erasure-coded DA so artifacts remain retrievable across organizations. The chain's content-addressed pins gain a retrievability guarantee they currently lack.
5. **Trust model preserved.** The Lean kernel remains the trust anchor (strong form). PCAC's PCD proofs are the *portable/mobile* form for parties who cannot or will not run the kernel. Substituting PCD for kernel proofs would be a category change, not an upgrade — explicitly rejected.
6. **Not consensus.** PCAC is local state attestation; the federation boundary is artifact verification. Same family, not the same thing. PCAC correctly refuses to be confused with Tendermint/HotStuff; the chain does likewise.

## 3. Layer placement

```
Layer 6: Federation boundary (Phase 7) — cross-pin re-checks  ← PCAC sits here, as transport spec
Layer 5: Verdict machines (Phase 6/7)
Layer 4: PIRTM (contractive systems language + runtime)
Layer 3: Template (cone-carrier for .lex.tex projects)
Layer 2: PrismPM (verified model → artifacts)
Layer 1: LexLean (.lex.tex → Lean)
Layer 0: Stock Lean 4.32.2 kernel (prime-kernel)
```

PCAC is orthogonal, not a layer. It upgrades Phase 7 from "does this artifact match its lockfile pin" to "does this artifact match its lockfile pin, **and** is its derivation from a known source provable without the source or the toolchain."

## 4. Citation-quality caveat

PCAC's technical citations are mixed: self-referential (`[1]` covers both established and asserted claims), blog/marketing sources, alongside legit references (RFC 8785, HyperNova, Nova). The technical claims are broadly correct, but the citation layer is weaker than the technical layer. **PCAC is a document, not an artifact** — like ADR-0055, a roadmap, not a verdict. No reference implementation, conformance suite, or cross-org deployment result exists.

## 5. Consequences

- **Positive:** Formalizes the unspecified artifact exchange layer; removes canonicalization false positives at the lockfile level; adds portable provenance verification; adds cross-org retrievability.
- **Negative / Residual:** Adds a second identity (CID) alongside `blake3:`; PCD proof generation is unimplemented (spec only); citation-quality weakness means claims must be re-verified against primary sources before any adoption verdict.
- **Chain verdict unchanged:** `NOT_EVALUATED`. PCAC's adoption as a specification does not advance the verdict, same as ADR-0055 and the Prime Plan series.

## 6. Does Not Establish

- No PCD proof generation or verification code (spec only).
- No reference implementation of PCAC.
- No cross-organization deployment result.
- No change to the chain's trust model (Lean kernel remains anchor).
- No change to `NOT_EVALUATED`.

## 7. Newly named absences (updated not-established list)

- The artifact exchange layer's canonicalization specification is absent (PCAC names RFC 8785; the chain has no equivalent) — **addressed by this ADR's Decision §2.1**.
- The PCD proof-of-derivation layer is absent (chain has Lean proof transcripts, not portable derivation proofs) — **addressed by §2.3, implementation pending**.
- The data-availability integration is absent (chain has content-addressed pins but no retrievability guarantee) — **addressed by §2.4, implementation pending**.
- PCAC as a specification has mixed citation quality and no reference implementation; it is a document, not an artifact.

## 8. One sentence

> PCAC is the specification of the artifact exchange layer the chain has been gesturing at — the content-addressed transport and PCD proof of derivation that would let a consumer verify a `.holo`'s provenance without the source or the toolchain — and it composes with the chain's kernel-proof model as the portable form, not the strong form, and it is itself a document like ADR-0055, not an artifact like Phase 7's verdict, so nothing in its adoption advances `NOT_EVALUATED`.
