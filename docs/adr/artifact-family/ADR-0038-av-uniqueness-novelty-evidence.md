# ADR-0038: `.av` Uniqueness and Novelty Claims as Evidence

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0035, PIRTM .av Adoption Plan

## Architecture justification (load-bearing)

The `.av` content layer is justified by the layer separation established in ADR-0034 and embodied by ADR-0035's transport-record header:

```
.pirtm source → .av content → .holo proof
```

`.av` is distinct from `.holo` (proof carrier) and `.pirtm` (source). That separation — not uniqueness or novelty — is what earns `.av` its file type. Uniqueness and novelty are **supporting claims**, not load-bearing ones; `.av` stands on the layer separation regardless of whether the uniqueness/novelty claims ever pass.

## Context

Two phrases in the `.av` argument were doing more work than the architecture supported:

1. **"Its results are unique even in the hologram universe."** — Uniqueness is an empirical claim about PIRTM's *tensor results*, not about its file container. Two different file formats trivially have different hashes; that is layer separation, not result uniqueness.
2. **"It's not a language like anything else that currently exists."** — Novelty is an empirical claim about PIRTM as a language, which is harder to establish than format novelty.

The plan's discipline — "a specification is a claim, and a test is the evidence" — applies to these claims as much as to any other. Neither claim is false. Both are asserted, and the architecture's discipline is that assertions become evidence when tested.

## Decision

We state uniqueness and novelty as **claims with tests**, not as descriptions:

### Claim 1: Uniqueness

> PIRTM `.av` content produces tensor results that are unique even in the hologram universe — i.e., no result from another stack produces the same addressable content for the same source.

**Test:** `crates/pirtm/tests/uniqueness.rs` compares the SHA-256 of the `.av` reference artifact against the SHA-256 of `Calculator.holo` (the closest other-stack equivalent, same calculator-source intent). The tests assert the hashes differ.

**What the test establishes:** layer separation at the byte level — the `.av` content file and the `.holo` proof file are different files with different hashes. It does **not** establish result uniqueness across stacks.

**Status:** Test implemented and passing. Claim remains a declared residual.

### Claim 2: Novelty

> PIRTM is not a language like anything else that currently exists.

**Test:** `crates/pirtm/tests/novelty.rs` declares a 5-item difference set comparing PIRTM's `.av` content layer against the hologram format embodied by `Calculator.holo`:

| # | Difference | Byte-verified? |
|---|------------|----------------|
| 1 | Layer separation: `.av` is a separate content layer; `*.holo` bundles Wasm + view + metadata | ✅ |
| 2 | Addressing model: `.av` uses SHA-256 `content_hash` pinned in `av.lock`; `*.holo` uses distributed BLAKE3 layer kappas | ✅ |
| 3 | Header form: `.av` text header `av: PIRTM-AV ...`; `*.holo` binary `HOLO` magic + u32 | ✅ |
| 4 | Grammar class: `.av` Class C grammar (ADR-0035); `*.holo` binary archive, no text grammar spec | ✅ |
| 5 | Source tracking: `.av` has `source_pirtm_hash` binding to `.pirtm` source layer; `*.holo` has `source_id`/`semantic_id` but no explicit source-text hash binding | ❌ interpretive |

Item 5 ("Source tracking") is **interpretive**, not byte-verified: it compares a concrete `.av` field against a subjective description of `*.holo`'s metadata. That is the one interpretive difference in the set of 5 — 4 are byte-verified, 1 is interpretive (not 4 verified + 1 interpretive + 1 separate).

**What the test establishes:** format-structure novelty (header form, grammar class, addressing model). It does **not** establish language novelty — the harder claim about PIRTM as a language.

**Status:** Test implemented and passing. Claim remains a declared residual.

## Named residuals

- **Result uniqueness** (Claim 1's prior claim about tensor results) is not established by `uniqueness.rs`; that test establishes file-container separation only. Establishing result uniqueness would require comparing PIRTM's computed tensor results against equivalent computations from other stacks — a different, harder test.
- **Language novelty** (Claim 2's prior claim) is not established by `novelty.rs`; that test establishes format-structure novelty only. Establishing language novelty would require comparing PIRTM's grammar, semantics, and expressiveness against all existing language stacks.
- **`content_hash` semantics** are unspecified: ADR-0035's header defines `content_hash` as a 64-hex field but does not state what bytes it hashes (tensor block only? composite of header+tensors+meta?). If it hashes only the tensor block, the content-address claim is strong; if composite, the destination field's meaning is weaker. This is a named residual, not an assumption.
- **Fast gate inclusion**: `run_tests.py --profile fast` does not yet run `pirtm` crate tests (HG-02 covers `phase6-audit`/`phase7-federation` only). `pirtm` tests must be added to HG-02 or a named profile before they are gated.

## Completion Criteria (binary)

| ID | Criterion | Status |
|----|-----------|--------|
| 7 | Uniqueness claim evidenced | Structure complete: `crates/pirtm/tests/uniqueness.rs` implements and passes the side-by-side hash comparison. Claim residual — result uniqueness not established. |
| 8 | Novelty claim evidenced | Structure complete: `crates/pirtm/tests/novelty.rs` implements and passes the 5-item difference set (4 byte-verified, 1 interpretive). Claim residual — language novelty not established. |

## Does Not Establish

- `.av` content is actually unique (result uniqueness requires cross-stack tensor-result comparison).
- PIRTM is actually novel (language novelty requires cross-stack language comparison).
- The claims are true; they are claims with tests, pending evidence.
- `content_hash` semantics (named residual above).

## Consequences

### Positive

- The `.av` type's justification follows from the architecture (content ≠ proof ≠ source), not from the uniqueness/novelty claims. That is the load-bearing argument.
- The uniqueness and novelty claims are honest about their evidentiary status: they are claims with tests, not assertions.

### Negative

- The claim that `.av` earns its type "because PIRTM content is unique and novel" requires criteria #7 and #8 to pass; that stronger justification is not yet earned.

## Verdict levels (explicit)

- **Phase 6:** `Claimed` (unchanged — `.av` tooling does not advance phase evaluation)
- **Phase 7:** `Witnessed*` (derived from phase7-verify judge, not asserted; `.av` tooling does not change it)
- **Chain:** `NOT_EVALUATED` (Invariant 3 preserved — tooling changes do not advance chain evaluation)

## References

- ADR-0034 — layer distinction (the architectural argument for `.av`)
- ADR-0035 — `.av` grammar (transport-record header: origin, destination, payload, proof reference)
- PIRTM .av Adoption Plan — completion criteria #7 and #8

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial claim-with-test structure for uniqueness and novelty |
| 1.1.0 | 2026-12-03 | Tests implemented: `crates/pirtm/tests/uniqueness.rs` and `crates/pirtm/tests/novelty.rs`; claims remain declared residuals |
| 1.2.0 | 2026-12-03 | Architecture justification (layer separation) moved to load-bearing position; criteria marked structure-complete/claim-residual; interpretive difference (item 5) named; `content_hash` semantics named as residual; explicit verdict levels added |

---
