# PIRTM Artifact Format Specification (P0)

**Status:** Draft
**Version:** 0.1.0
**Schema:** `pirtm/artifact-format/1`

## Overview

A PIRTM artifact is a content-addressed package that carries a PIRTM envelope, a lockfile, and verification evidence. It is the unit of exchange between the PIRTM compiler, LexLean, PrismPM, and the PRIME chain.

## Artifact Structure

```
pirtm-artifact/
├── pirtm.toml          # Project manifest (source roots, entrypoints, toolchain pins)
├── pirtm.lock          # Lockfile (content digests, cone root hash, toolchain pins)
├── src/                # PIRTM source files (.pirtm)
├── envelope.json       # PIRTM envelope (source digest, prime registry, CRMF digest)
└── evidence/           # Verification evidence (LexLean, PrismPM records)
```

## pirtm.toml (Project Manifest)

```toml
[project]
name = "my-pirtm-project"
version = "0.1.0"
source_roots = ["src"]
entrypoints = ["src/main.pirtm"]

[toolchain]
lean = "leanprover/lean4:v4.32.2"
lexlean = "0.4.4"
prismpm = "0.1.0"

[cone]
declared_extensions = ["Classical.choice", "Quot.sound", "propext"]
```

## pirtm.lock (Lockfile)

```toml
spec = "pirtm/lock/1"
project_config_kappa = "blake3:..."

[[source]]
path = "src/main.pirtm"
blake3 = "blake3:..."
cone_root_hash = "sha256:..."

[toolchain]
lean = "leanprover/lean4:v4.32.2"
lexlean = "0.4.4"
prismpm = "0.1.0"
```

## envelope.json (PIRTM Envelope)

```json
{
  "version": "0.1.0",
  "source_digest": "sha256:...",
  "prime_registry": { ... },
  "expr": { ... },
  "crmf_digest": "sha256:..."
}
```

The envelope is verified by recomputing the CRMF seal and comparing digests.

## Evidence Format

Evidence items reference `pirtm.lock` pins as verification evidence, not as verdicts:

```json
{
  "evidence_item": {
    "type": "pirtm_artifact",
    "lockfile_hash": "sha256:...",
    "artifact_hash": "sha256:...",
    "cone_root_hash": "sha256:...",
    "toolchain_pins": { "lean": "v4.32.2", "lexlean": "0.4.4" },
    "verification": {
      "lexlean": { "cone_matches": true, "proofs_valid": true },
      "prismpm": { "artifact_matches": true, "attestation_valid": true }
    }
  }
}
```

## Phase 7 Chain Evidence

A PIRTM artifact can be an evidence item in a Phase 7 package:

```json
{
  "evidence_items": [
    {
      "id": "pirtm-artifact-1",
      "type": "pirtm",
      "source": "sha256:...",
      "artifact": "sha256:...",
      "scan_status": "verified",
      "body_digest": "sha256:...",
      "verdict": "NOT_EVALUATED"
    }
  ]
}
```

The `verdict` field is the chain verdict, not the tool verdict. The tool's `verify: verified` is recorded in `scan_status`.

## Content Addressing

All artifacts are content-addressed using BLAKE3 for `.pirtm` sources and SHA-256 for envelopes and lockfiles. The `pirtm.lock` file is the canonical identity of a PIRTM artifact.

## Residuals

- The rustc → `.holo` translation pipeline is not yet implemented (Gap 3).
- Generation-level DDC is not established.
- Receipt soundness is a declared assumption.