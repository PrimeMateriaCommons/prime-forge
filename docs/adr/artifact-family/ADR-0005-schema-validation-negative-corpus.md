# ADR-0005: Schema Validation with Negative Corpus

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0003, ADR-0006, Phase 0 Format Specification (Structural Problem C)

## Context

Phase 0 Format Specification Structural Problem C identifies that "validates against a reference example" is a **smoke test**, not a schema test. A schema that accepts one example and rejects one missing field has been tested for exactly two things. It has not been tested for coverage, negative coverage, combination coverage, or boundary coverage.

The schema must have a **negative test corpus** — at minimum one test per required field (missing → rejected), one test per optional field (present-and-valid → accepted; present-and-invalid → rejected with typed error), and one test per field-type (wrong type → rejected). The corpus is checked into the repository and run on every schema change.

## Decision

We require a **negative test corpus** for every schema artifact (`pirtm.toml`, `pirtm.lock`, `.pirtm` grammar) as the primary validation mechanism.

### Corpus Structure

For each schema, the corpus contains:

```
corpus/
├── positive/
│   ├── reference.toml          # Canonical valid example
│   ├── minimal.toml            # Minimum valid manifest
│   └── full.toml               # All optional fields populated
├── negative/
│   ├── missing-project.toml    # Missing required [project]
│   ├── missing-cone.toml       # Missing required [cone]
│   ├── missing-admitted.toml   # Missing [cone].admitted
│   ├── invalid-admitted-type.toml  # admitted = "string" not array
│   ├── invalid-composition.toml    # Unknown composition operator
│   ├── malformed-toml.toml     # TOML syntax error
│   └── extra-field.toml        # Unknown field (if schema forbids)
└── boundary/
    ├── empty-admitted.toml     # admitted = []
    ├── max-length-fields.toml  # Fields at max length
    └── unicode-fields.toml     # Unicode in string fields
```

### Required Coverage (Per Schema)

| Coverage Type | Minimum Tests | Purpose |
|---------------|---------------|---------|
| **Required field missing** | 1 per required field | Field is actually required |
| **Optional field present-valid** | 1 per optional field | Field accepts valid input |
| **Optional field present-invalid** | 1 per optional field | Field rejects invalid input with typed error |
| **Field type mismatch** | 1 per field-type | Wrong type → rejection |
| **Combination validity** | All valid combinations of optional fields | Valid combos accepted |
| **Combination invalidity** | Invalid combos rejected | Invalid combos rejected |
| **Boundary values** | Empty arrays, max lengths, special chars, Unicode | Edge cases handled |

### CI Enforcement

The corpus runs **on every schema change** in CI:
- All positive tests → must pass
- All negative tests → must fail with typed refusal (not panic, not untyped error)
- Schema version bump required if corpus changes

### Change-Control Specification for Protected Fields (P0.2 Residual)

The `pirtm.toml` schema marks `[cone].admitted` as a **protected field** whose change requires a governance record. The schema metadata includes:

```json
{
  "properties": {
    "cone": {
      "properties": {
        "admitted": {
          "type": "array",
          "items": { "$ref": "#/definitions/axiom-ref" },
          "x-pirtm-protected": true,
          "x-pirtm-governance-record": "required"
        }
      }
    }
  }
}
```

### Refusal Taxonomy

Every validation failure produces a typed refusal with `reason_class`:

| Reason Class | Meaning | User Remediation |
|--------------|---------|------------------|
| `malformed` | Syntax/schema violation | Fix syntax/structure |
| `absent` | Required field missing | Add required field |
| `semantic_violation` | Valid structure, invalid semantics | Fix semantic error (e.g., unknown axiom) |
| `parser_limitation` | Parser cannot handle valid input | Report parser bug |

## Consequences

### Positive
- Schema coverage is measurable and auditable
- Typed refusals enable unambiguous user remediation
- Protected field changes are governance-gated
- CI gate prevents schema drift

### Negative
- Corpus maintenance burden grows with schema complexity
- Combination coverage can be combinatorial (mitigated by property-based generation in P5)
- Schema version bumps on corpus changes add process overhead

### Neutral
- The corpus is the **sufficient condition** for schema correctness; reference example is necessary but insufficient
- Negative corpus is checked into repository (not generated at test time) for reproducibility
- `reason_class` taxonomy is extensible but changes require schema version bump

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.2a | Negative corpus exists, runs on every schema change, both reference and negative pass |
| P0.2 (residual) | Change-control specification for protected fields included in schema metadata |

## Does Not Establish

- That the parsers are correct for all inputs (P1/P5 scope)
- That the corpus covers all real-world malformed inputs (coverage argument is residual)
- That the `reason_class` taxonomy is complete (extensible by design)

## References

- Phase 0 Format Specification: Structural Problem C (Smoke Test vs Schema Test)
- ADR-0003: Grammar determines class 𝒞 (affects `pirtm.toml` `[cone].admitted` schema)
- ADR-0006: Lockfile schema also requires negative corpus
- Cross-phase Invariant 1: Tests are the evidence (corpus is the evidence)