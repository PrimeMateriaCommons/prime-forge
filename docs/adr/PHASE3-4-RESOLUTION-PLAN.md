# Phase 3/4 Resolution Plan — oscal-engine Fixture & Schema Issues

## Issues Resolved

### Issue 1: Schema version mismatch (Residual 1)
- **Root cause**: `gate-rule-registry.toml` declared `schema_version = "2.0.0"` but Rust contract constant `REGISTRY_SCHEMA_VERSION_CONTRACT = "2.1.0"`
- **Fix**: Updated TOML to `schema_version = "2.1.0"` and JSON schema `"const": "2.1.0"`
- **Files changed**: `gate-rule-registry.toml:6`, `schemas/gate-rule-registry.schema.json:14`

### Issue 2: Missing FX-08 fixture (Residual 2 / Item D)
- **Root cause**: `gate-rule-registry.toml` declared `FX-08` with `fixture_path = "tests/fixtures/fx08_tautology_trivial.lean"` but file did not exist
- **Fix**: Created `crates/oscal-engine/tests/fixtures/fx08_tautology_trivial.lean`
- **Files created**: `crates/oscal-engine/tests/fixtures/fx08_tautology_trivial.lean`

### Issue 3: Schema too restrictive for negation_refutation witnesses
- **Root cause**: JSON schema required `witness_required_rejection_kind` and `mutation_recipe` for ALL witnesses, but negation_refutation witnesses use `witness_negation_of` instead. Schema also didn't recognize `witness_kind` or `witness_negation_of` properties.
- **Fix**: Added JSON Schema `if/then/else` conditional validation based on `witness_kind`; added `witness_kind` and `witness_negation_of` properties; changed `witness_expected_outcome` from `"const": "rejected"` to `"enum": ["proved", "rejected"]`
- **Files changed**: `schemas/gate-rule-registry.schema.json` (formal_kernel_witnesses block)

## ADR Created
- `prime-kernel/docs/adr/ADR-0028-oscal-gate-rule-registry-schema-v2-1-0.md` — Documents all three changes with context, decision, consequences, and verification

## Test Results (All Passing)
| Crate | Tests | Status |
|-------|-------|--------|
| oscal-engine | 98 | ✅ All pass |
| gate-scanner | 24 | ✅ All pass |
| phase4-audit | 24 | ✅ All pass |
| oscal-types | 1 | ✅ All pass |

## Phase Pipeline Status (End-to-End Verified)

```
Phase 3 (Gate 3 Scanner):
  gate-scan → PIRTM v2: 7 certified, 2 gate3_partial, 0 rejected ✅

Phase 2 (Preservation Audit):
  phase2-audit → PIRTM v2: PROVISIONAL (no Phase 1 parent attestation) ✅

Phase 4 (LexLean v2 Generation):
  phase4-audit → LexLean v1→v2: PROVISIONAL (no diverse double-compilation) ✅

OSCAL Generation:
  oscal-gen → AR + POA&M: Valid JSON with 13 observations, 13 findings, 6 POA&M items ✅
```

## Next Steps (Phase 5 and Beyond)
1. **Phase 5**: Branching-chain topology and PrismPM v2 preservation audit
2. **Phase 6**: Fixed-point idempotence test (PIRTM v2 → LexLean v2 → PIRTM v2' → LexLean v2' → PIRTM v2'')
3. **Phase 7**: Governance obligation resolution under PMC/Ξ-License
