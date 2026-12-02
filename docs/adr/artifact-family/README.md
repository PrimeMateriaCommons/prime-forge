# ADR Index: Production-Grade PIRTM Artifact Family

**Status:** Living Document
**Last Updated:** 2026-11-30
**Repository:** `/docs/adr/artifact-family/`

---

## Overview

This ADR series defines the production-grade implementation of the PIRTM (PIRTM Intermediate Representation for Theorem Machinery) artifact family. The series addresses the structural problems identified in the **Cross-phase Invariants** document and the detailed specifications in the **Phase 0 Format Specification**.

**Core Principle**: *A specification is a claim, and a test is the evidence.* Every ADR includes binary completion criteria, explicit residuals, and audit requirements.

---

## ADR Series

### Foundation (Phase 0 — Format Specification)

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0001](ADR-0001-pirtm-artifact-family-architecture-overview.md) | PIRTM Artifact Family Architecture Overview | All | Seven architectural premises; two-track separation |
| [ADR-0002](ADR-0002-format-specification-authority.md) | Format Specification Authority | P0 | Retrospective-normative framing; schemas as living CI tests |
| [ADR-0003](ADR-0003-grammar-decision-class-C-determination.md) | Grammar Decision and Class 𝒞 Determination | P0 | Hybrid structured+CNL grammar; class 𝒞 explicitly defined |
| [ADR-0004](ADR-0004-container-security-posture.md) | Container Security Posture (.holo vs .pholo) | P0 | Additive `.holo` with polyglot posture; `.pholo` escalation |
| [ADR-0005](ADR-0005-schema-validation-negative-corpus.md) | Schema Validation with Negative Corpus | P0/P1 | Negative test corpus for all schemas; typed refusal taxonomy |
| [ADR-0006](ADR-0006-lockfile-state-machine-canonical-serialization.md) | Lockfile State Machine and Canonical Serialization | P0/P2 | Three-state machine (`pre-build`/`post-build`/`stale`); canonical serialization |
| [ADR-0007](ADR-0007-cone-admissibility-anchor-preflight.md) | Cone Admissibility Bounded by Anchor Preflight | P0/P1 | Admissibility checked against anchor preflight; `UnobservableExtension` refusal |
| [ADR-0008](ADR-0008-version-policy-testable-breaking-classes.md) | Version Policy with Testable Breaking Classes | P0/P7 | Explicit breaking/additive/patch classes; 2-major deprecation; tested migration |

### Core Tooling (Phases 1–4)

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0009](ADR-0009-two-audit-split.md) | Two-Audit Split (Build vs Verify) | P3/P4 | Strict split: build=compilation, verify=integrity; verdict meanings specified |

### Governance & Invariants (Cross-phase)

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0010](ADR-0010-four-party-governance.md) | Four-Party Governance Structure | P8 | Configuration property with access controls, continuous test, modification detection |
| [ADR-0011](ADR-0011-cross-phase-invariant-audit-framework.md) | Cross-Phase Invariant Audit Framework | All | Per-invariant audit records; declared vs. audited distinction |
| [ADR-0012](ADR-0012-verdict-taxonomy.md) | Verdict Taxonomy and NOT_EVALUATED Semantics | All | Five-state taxonomy with positive definitions; `NOT_EVALUATED` is neutral process state |

### Production Infrastructure (Phases 5–7)

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0013](ADR-0013-production-grade-cicd-gates.md) | Production-Grade CI/CD Gates | P6 | 14 blocking CI jobs; doc gate; sticky PR comment; adversarial verification; 180min budget |
| [ADR-0014](ADR-0014-release-process-migration-tooling.md) | Release Process with Migration Tooling | P7 | Semver enforcement; changelog discipline; tested migration corpus; compatibility matrix; reproducibility |

### Chain Integration (Phase 8)

| ADR | Title | Phase | Key Decision |
|-----|-------|-------|--------------|
| [ADR-0015](ADR-0015-chain-integration-without-verdict-advancement.md) | Chain Integration without Verdict Advancement | P8 | Template extension for `.pirtm`; LexLean/PrismPM evidence integration; `NOT_EVALUATED` preserved |

---

## Cross-phase Invariant Compliance Matrix

| Invariant | ADR(s) Addressing | Audit Mechanism |
|-----------|-------------------|-----------------|
| 1. Tests are evidence | ADR-0002, ADR-0005, ADR-0011, ADR-0013 | Per-phase criterion classification; negative corpus; CI gates |
| 2. Every phase declares residual | ADR-0002–ADR-0015 | Explicit "Does Not Establish" in each ADR; external review |
| 3. Chain verdict unchanged | ADR-0012, ADR-0015 | `chain-verdict.txt` = `NOT_EVALUATED` enforced in CI |
| 4. Four-party structure preserved | ADR-0010, ADR-0015 | Access controls + continuous auditor independence test |
| 5. Tool is not the proof | ADR-0009, ADR-0011 | Two-audit split with explicit verdict meanings |
| 6. Not-established list preserved | ADR-0011 | CI claim scan; eight claims tracked per phase |
| 7. No template advance | ADR-0015 | Track separation check; extension ≠ advance |

---

## Phase Completion Criteria Summary

| Phase | Gate | Key Binary Criteria |
|-------|------|---------------------|
| **P0** | Format Spec Closed | Grammar+corpus, schemas+negative corpus, lockfile state machine, container posture tested, version policy with migration |
| **P1** | Schema Validation | Parsers + validators + cone extraction; typed refusals; property-tested; fuzzed |
| **P2** | Lockfile Generation | Deterministic, offline, order-independent, cone-stable, `--check` works, toolchain-pinned |
| **P3** | Build Pipeline | Reproducible artifacts; cone violation refused; stale lock refused; lockfile-after-build verified; atomic; offline |
| **P4** | Artifact Packaging | `.holo`/`.pholo` readable; verify sub-verdicts; deterministic reports; artifact type distinguished |
| **P5** | Test Infrastructure | Golden files (4 formats); property tests (100/parser); fuzzing (10min/PR); differential (reproducibility + cone); benchmarks; cross-platform; reports |
| **P6** | CI/CD Integration | All checks blocking; deliberate failures verified; doc gate; sticky comment; time budget |
| **P7** | Release Process | Semver enforced; changelog complete; migration corpus tested; compatibility matrix; deprecation dates; reproducible |
| **P8** | Chain Integration | Template activates `.pirtm`; LexLean/PrismPM read lockfile; Phase 7 evidence item; docs cross-ref; four-party test |

---

## Key Artifacts Produced

```
docs/adr/artifact-family/
├── ADR-0001-pirtm-artifact-family-architecture-overview.md
├── ADR-0002-format-specification-authority.md
├── ADR-0003-grammar-decision-class-C-determination.md
├── ADR-0004-container-security-posture.md
├── ADR-0005-schema-validation-negative-corpus.md
├── ADR-0006-lockfile-state-machine-canonical-serialization.md
├── ADR-0007-cone-admissibility-anchor-preflight.md
├── ADR-0008-version-policy-testable-breaking-classes.md
├── ADR-0009-two-audit-split.md
├── ADR-0010-four-party-governance.md
├── ADR-0011-cross-phase-invariant-audit-framework.md
├── ADR-0012-verdict-taxonomy.md
├── ADR-0013-production-grade-cicd-gates.md
├── ADR-0014-release-process-migration-tooling.md
├── ADR-0015-chain-integration-without-verdict-advancement.md
└── README.md (this file)

audit-evidence/ (generated per ADR-0011)
├── invariant-1-tests-are-evidence/
├── invariant-2-residuals/
├── invariant-3-verdict/
├── invariant-4-four-party/
├── invariant-5-tool-not-proof/
├── invariant-6-not-established/
└── invariant-7-no-template-advance/

schemas/ (versioned, checked in)
├── pirtm.toml.schema.json
├── pirtm.lock.schema.json
└── grammar.ebnf

corpus/ (checked in, run in CI)
├── pirtm.toml/
├── pirtm.lock/
└── grammar/

migration-corpus/ (per major version)
├── pirtm-1.0/
└── pirtm-2.0/
```

---

## References

- **Cross-phase Invariants** — Constitutional invariants with structural problems A–H
- **Phase 0 Format Specification** — Detailed format specs with structural problems A–E
- **Template Cone-Carrier Architecture** — README cone, P9, P11
- **rustc Harness Plan** — Kani/Criterion/Docs gates patterns
- **Qortara Governance** — Protected operations, branch protection, signing keys

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-11-30 | Initial ADR series (ADR-0001 through ADR-0015) |

---

> **Current-chain verdict: `NOT_EVALUATED`.** This ADR series specifies the tooling track's capability; it does not advance the chain's verdict. The chain's verdict changes when a versioned, content-addressed Phase 7 package is supplied and evaluated.