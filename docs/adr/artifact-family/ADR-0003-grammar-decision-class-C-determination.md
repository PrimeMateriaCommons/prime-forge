# ADR-0003: Grammar Decision and Class 𝒞 Determination

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0005, Phase 0 Format Specification (Structural Problem A)

## Context

The `.pirtm` grammar choice — Controlled Natural Language (CNL) vs. structured syntax (TOML/JSON) vs. hybrid — is not a stylistic preference. It determines the shape of **class 𝒞**, the class of admissible cone declarations, and therefore the shape of the cone-carrier architecture itself.

The cone-carrier architecture (ADR-0001, premise 2) requires the cone declaration to be both:
- **Machine-extractable** — so the builder can compute the cone root hash
- **Human-auditable** — so a reviewer can read what was admitted

These requirements pull in opposite directions.

## Decision

We adopt a **hybrid structured syntax with CNL annotations** as the `.pirtm` grammar:

### Grammar Structure

```
.pirtm := (comment | declaration | axiom-marker | import | composition)*

declaration := "admit" "{" admitted-axiom ("," admitted-axiom)* "}"
admitted-axiom := identifier [ "(" parameters ")" ] [ "[" cnl-annotation "]" ]
cnl-annotation := '"' natural-language-text '"'
import := "import" string-literal
composition := "compose" "{" cone-ref ("," cone-ref)* "}"
```

### Class 𝒞 Definition

**Class 𝒞** is the set of all valid `[cone].admitted` values expressible in the grammar:

```
𝒞 = { c | c = (κ, params, annotation?) where
  κ ∈ KnownAxiomConstants (from anchor preflight)
  params = () | (type-expr, ...)  // for parameterized axioms
  annotation? ∈ CNL-annotation?   // optional human-readable justification
}
```

### Consequences for Extraction, Auditability, Embeddability

| Dimension | Rule |
|-----------|------|
| **Machine extraction** | Structured core (`κ`, `params`) is trivially parsed; annotations are ignored by extractor |
| **Human audit** | CNL annotation is presented alongside structured form; reviewer sees both |
| **Extraction/audit disagreement** | Extraction wins for cone root hash computation; annotation mismatch is a warning, not an error |
| **Lean embeddability** | Only structured core (`κ`, `params`) is embeddable in Lean theorem statements; annotations are metadata |

### Parser Class Target

The grammar targets **LL(1)** with explicit precedence rules for composition operators. This scopes P3's parsing work to a known parser class.

### Conformance Corpus (Required)

A set of `.pirtm` sources checked into the repository, each exercising a specific grammatical feature, with expected parses:
- Every syntactic form has ≥1 positive example
- Every error form has ≥1 negative example with expected refusal
- Literals, operators, precedence, associativity, scoping rules all covered

## Consequences

### Positive
- Machine extraction is trivial (structured core)
- Human audit is supported (CNL annotations)
- Disagreement rule is explicit (extraction wins for hash)
- Lean embeddability is scoped to structured core only
- Parser class (LL(1)) is known for P3 planning

### Negative
- Two-layer syntax introduces potential for core/annotation divergence
- Annotation maintenance burden on authors
- Warning on mismatch requires tooling support

### Neutral
- Grammar is retrospective-normative (ADR-0002): existing prototypes must conform
- CNL annotations are optional — empty annotation is valid
- Composition operator associativity/precedence must be fully specified in EBNF

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.1 | Grammar spec with EBNF + conformance corpus |
| P0.1a | Class 𝒞 named; extraction/audit/embeddability rules recorded |

## Does Not Establish

- That the grammar is implementable (P3 parser work)
- That the grammar is unambiguous for all inputs (P3 scope)
- That the conformance corpus covers all real-world programs (P5 scope)
- That CNL annotations are meaningful (author discipline, not tooling)

## References

- Phase 0 Format Specification: Structural Problem A (Grammar Decision Determines Class 𝒞)
- ADR-0001: Cone-carrier architecture premise
- ADR-0002: Retrospective-normative framing
- ADR-0007: Cone admissibility bounded by anchor preflight