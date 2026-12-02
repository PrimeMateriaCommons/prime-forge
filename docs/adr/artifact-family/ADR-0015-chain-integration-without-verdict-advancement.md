# ADR-0015: Chain Integration without Verdict Advancement

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0009, ADR-0010, ADR-0012, Phase 8 Chain Integration, Cross-phase Invariants (Invariants 3, 7)

## Context

Phase 8 aims to integrate PIRTM v2's artifact family into the PRIME chain: the template emits `.pirtm`/`pirtm.toml`/`pirtm.lock` projects; LexLean and PrismPM read `pirtm.lock` for verification evidence; the chain's Phase 7 package format accepts PIRTM artifacts as evidence.

Cross-phase Invariant 3 states: "The chain's verdict is unchanged." PIRTM's artifact family is a layer of PRIME; it does not advance the chain's `NOT_EVALUATED` verdict. The chain's verdict changes when a Phase 7 package is supplied and evaluated, not when PIRTM's tooling is completed.

Cross-phase Invariant 7 states: "No phase advances P2/P4/P6 of the template." PIRTM's artifact family is a separate layer; its preconditions are its own (Q1–Q12), not the template's P1–P11. The coupling is in P8 (chain integration), not in earlier phases.

## Decision

We define **chain integration** that consumes PIRTM artifacts without advancing the chain's verdict, with explicit track separation and four-party preservation.

### Template Extension (P8.1)

The template's cone-carrier architecture (README cone declaration, P9 structural removal, P11 format spec) is extended to `.pirtm` sources **without modifying the template's preconditions for template sources**.

**Extension Mechanism**:
- Template activation adds `.pirtm` as a supported source type
- Two-step minimal activation works for `.pirtm` projects:
  1. `README.md` with cone declaration
  2. Folder content (`.pirtm` sources + `pirtm.toml`)
- Template's P2 (README cone), P9 (structural removal), P11 (format spec) apply to `.pirtm` **as a new format**, not as an advance of template preconditions for template sources

**Track Separation Verification**:
- Template preconditions for template sources (P1–P11) documented in `template-preconditions.md`
- PIRTM preconditions (Q1–Q12) documented in `pirtm-preconditions.md`
- CI job `check-track-separation` verifies no PIRTM phase satisfies a template precondition for template sources

### LexLean/PrismPM Integration (P8.2)

LexLean and PrismPM verification records can reference a PIRTM artifact's `pirtm.lock` pin **as evidence, not as verdicts**.

**Integration Points**:
- LexLean reads `pirtm.lock` → extracts `artifact_blake3`, `cone_root_hash`, `toolchain` pins
- LexLean verifies: Lean proofs in artifact match `cone_root_hash`; toolchain pins match
- PrismPM reads `pirtm.lock` → extracts `artifact_blake3`, `artifact_type`, `body_digest`
- PrismPM verifies: `.holo`/`.pholo` attestation matches lockfile; container integrity

**Evidence Format** (in LexLean/PrismPM verification records):
```json
{
  "evidence_item": {
    "type": "pirtm_artifact",
    "lockfile_hash": "sha256:...",
    "artifact_hash": "sha256:...",
    "cone_root_hash": "sha256:...",
    "toolchain_pins": { "lean": "v4.12.0", "lake": "0.1.0" },
    "verification": {
      "lexlean": { "cone_matches": true, "proofs_valid": true },
      "prismpm": { "artifact_matches": true, "attestation_valid": true }
    }
  }
}
```

### Chain Phase 7 Evidence (P8.3)

A PIRTM artifact can be an evidence item in a Phase 7 package, subject to the same `body_digest` and `scan_status` rules as `.lex.tex` artifacts.

**Phase 7 Package Evidence Item**:
```json
{
  "evidence_items": [
    {
      "id": "pirtm-artifact-1",
      "type": "pirtm",
      "source": "sha256:...",  // pirtm.lock hash
      "artifact": "sha256:...",  // .holo/.pholo hash
      "scan_status": "verified",  // from pirtm verify
      "body_digest": "sha256:...",
      "verdict": "NOT_EVALUATED"  // chain verdict, not tool verdict
    }
  ]
}
```

**Critical**: The evidence item's `verdict` is `NOT_EVALUATED` — the chain has not evaluated it. The tool's `verify: verified` is recorded in `scan_status` but does not determine the chain verdict.

### Documentation Cross-Reference (P8.4)

Bidirectional documentation references:
- Chain README → PIRTM artifact family section
- PIRTM README → Chain integration section
- ADR series → Phase 8 ADR references
- Template docs → `.pirtm` activation guide

### Four-Party Structure Preserved (P8.5)

The PIRTM tool is PRIME-side; LexLean and PrismPM remain external auditors; Qortara governance applies to protected operations.

**Auditor Independence Test** (runs in CI):
1. PIRTM tool source cannot be modified by LexLean/PrismPM/Qortara
2. LexLean/PrismPM verification logic cannot be modified by PIRTM tool
3. Qortara governance records required for protected operations (ADR-0010)
4. Test passes → four-party structure preserved at configuration level

**Governance Boundary**:
- PIRTM tool modifications → PRIME-side (internal review)
- LexLean/PrismPM modifications → External auditor processes
- Protected operations (cone edit, lockfile regen, schema bump, posture change) → Qortara governance record required

### What Phase 8 Does Not Establish (Per Invariant 3)

| Not Established | Reason |
|-----------------|--------|
| Chain verdict changes | PIRTM tooling completion ≠ chain evaluation |
| PIRTM artifact's cone established | That's P3 build + chain verification |
| Four-party governance established | G1 remains `NOT_ESTABLISHED` |
| Chain accepts PIRTM artifacts as "proven" | Chain evaluation is separate process |

## Consequences

### Positive
- Clear separation: PIRTM tooling track vs chain trust track
- Chain verdict remains `NOT_EVALUATED` (Invariant 3 satisfied)
- Template extension is for new format, not advance of template preconditions (Invariant 7 satisfied)
- Four-party structure is configuration property with continuous test

### Negative
- Integration complexity (template, LexLean, PrismPM, chain all need updates)
- Evidence format must be agreed across all parties
- Auditor independence test only tests configuration, not intent

### Neutral
- P8 completion = integration plumbing works, not chain verdict change
- PIRTM artifacts are evidence items, not verdict sources
- The "receipt" framing (ADR-0009) is local to PIRTM; chain has its own receipt model

## Compliance with Phase 8 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P8.1 | Template activates `.pirtm` project with two-step minimal activation |
| P8.2 | LexLean/PrismPM records reference `pirtm.lock` pins as evidence |
| P8.3 | PIRTM artifact as Phase 7 evidence item with `scan_status` rules |
| P8.4 | Bidirectional documentation cross-references |
| P8.5 | Four-party structure preserved; auditor independence test passes |

## Compliance with Cross-phase Invariants

| Invariant | Compliance |
|-----------|------------|
| 3. Chain verdict unchanged | Explicit: P8 integration does not change `chain-verdict.txt` |
| 7. No template advance | Track separation verified; extension is for `.pirtm` sources only |

## Does Not Establish

- That the chain's `NOT_EVALUATED` verdict changes (it does not)
- That the PIRTM artifact's cone is established (P3 + chain verification scope)
- That the four-party governance is established (G1 `NOT_ESTABLISHED`)
- That the chain evaluation process exists (future scope)

## References

- Cross-phase Invariant 3: Chain verdict unchanged
- Cross-phase Invariant 7: No phase advances template P2/P4/P6
- ADR-0001: Two-track architecture
- ADR-0009: Two-audit split (tool verdict ≠ chain verdict)
- ADR-0010: Four-party governance
- ADR-0012: Verdict taxonomy (`NOT_EVALUATED` semantics)
- Phase 8 Chain Integration plan