# ADR-0058: `pirtm` Parser Trailing-Token Fix — Unblock HG-02 Gating

**Status:** Proposed  
**Date:** 2026-12-04  
**Supersedes:** None  
**Related:** ADR-0040 (criterion 6 residual: `pirtm` HG-02 exclusion), PIRTM .av Adoption Plan (HG-02 gating), ADR-0054 (`pirtm build` uses the parser)

## Context

`crates/pirtm/tests/verify_av.rs`, `uniqueness.rs`, `novelty.rs`, `reproducibility.rs` (the `.av` integration tests) live in the `pirtm` crate and run under `HG-02` in `run_tests.py:301`:

```
cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p prime-av-transport
```

Note: `pirtm` itself is **excluded** from `HG-02` because of a pre-existing parser test failure. ADR-0040 §Does Not Establish records this:

> `pirtm` crate gating in `HG-02`: `pirtm` has a pre-existing unit test failure (`pirtm::latex::parser::tests::test_rejects_trailing` at `crates/pirtm/src/latex/parser.rs:542`) and is excluded from `HG-02` ... until that parser failure is resolved on the toolchain/parser track, at which point `pirtm` will be added to `HG-02`.

The failing test:

```rust
fn test_rejects_trailing() {
    let res = LatexParser::parse("1 + 2 trailing_garbage", &mut reg);
    assert!(matches!(res, Err(LatexParserError::TrailingTokens(_))));
}
```

Root cause: `parse("1 + 2 trailing_garbage")` parses `2 trailing_garbage` as implicit multiplication `2 * trailing_garbage` in the RHS recursion of `parse_bp`, consuming the trailing identifier. Each `parse_bp` invocation resets `is_atom = true`, so immediately after parsing `2` in the RHS, `trailing_garbage` matches the implicit-multiplication branch (`is_atom_start && is_atom`) and is consumed. No `TrailingTokens` error is raised; the test fails.

This is a fail-closed violation (Invariant 6 / ADR-0001 premise #6): malformed input should be refused, not silently absorbed via implicit multiplication. Until fixed, `pirtm` cannot be added to `HG-02`, and `.av` integration tests in `crates/pirtm/tests/` are not part of the gated harness.

## Decision

We fix `parse_bp` so that implicit multiplication (juxtaposition) is **disabled in RHS position** (the right operand of an explicit binary operator). A new parameter tracks whether the current `parse_bp` invocation is parsing an RHS; when true, the implicit-multiplication branch (`is_atom_start && is_atom`) is skipped for the duration of that invocation. Explicit operators (`+`, `-`, `\cdot`, `=`, `<`, etc.) still work in RHS.

Trace of the fix on `1 + 2 trailing_garbage`:
- Top level: `1`, then `+`, RHS parses `2` and stops (implicit mul disabled in RHS) → returns `2`.
- Top level forms `Add(1, 2)`, `is_atom = false`.
- Top-level loop sees `trailing_garbage`: `is_atom = false`, so implicit-multiplication branch is skipped → `break`.
- `parse_complete` sees `trailing_garbage` remaining (not `Eof`) → `TrailingTokens`. ✅

Trace of `\frac{1}{2} X + 1` (must still pass):
- Top level: `\frac{1}{2}` → Num, then `X` (top-level, implicit mul enabled) → `Scale(1/2, X)`, then `+ 1` → RHS parses `1` → `Add(Scale(1/2, X), 1)`. ✅ Unchanged.

No existing test relies on juxtaposition implicit multiplication in RHS position (`test_precedence_and_paren` uses explicit `\cdot`; `test_fixpoint_half_x_plus_one` juxtaposes at top level).

## Implementation

In `crates/pirtm/src/latex/parser.rs`:

1. Change `fn parse_bp(&mut self, min_bp: u8)` to `fn parse_bp(&mut self, min_bp: u8, is_rhs: bool)`.
2. In the operator-match arm, add a guard so the implicit-multiplication arm (`Some(t) if self.is_atom_start(t) && is_atom`) is only reached when `!is_rhs`.
3. Update the recursive RHS call `self.parse_bp(r_bp)?` to `self.parse_bp(r_bp, true)`.
4. Update `parse` entry: `parser.parse_complete()` unchanged; `parse_complete` calls `self.parse_bp(0, false)`.
5. Update internal recursive calls within `parse_bp` loop body (`self.parse_bp(r_bp)?` for RHS) → `true`; `parse_bp(0)` in `parse_prefix` (parentheses/braces) → `false` (these are sub-expressions, not RHS of an operator; juxtaposition inside parens should still work).

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `test_rejects_trailing` passes: `parse("1 + 2 trailing_garbage")` returns `TrailingTokens` | `cargo test -p pirtm --lib latex::parser::tests::test_rejects_trailing` |
| 2 | `test_fixpoint_half_x_plus_one` still passes (implicit mul at top level preserved) | `cargo test -p pirtm --lib latex::parser::tests` |
| 3 | `test_precedence_and_paren` still passes (explicit `\cdot` in RHS preserved) | `cargo test -p pirtm --lib` |
| 4 | Full `pirtm` lib test suite green (no pre-existing failures) | `cargo test -p pirtm --lib` |
| 5 | `pirtm` re-added to `HG-02` in `run_tests.py` | `run_tests.py --profile fast` HG-02 includes `-p pirtm` |

## Consequences

### Positive
- `pirtm` parser becomes fail-closed for trailing tokens (malformed input refused).
- `pirtm` can be added to `HG-02`, so `.av` integration tests in `crates/pirtm/tests/` are gated.
- ADR-0040's residual (HG-02 gating) is resolved.

### Negative
- Juxtaposition implicit multiplication in RHS position (`a + b c` meaning `a + (b*c)`) is now rejected as trailing tokens. Users must use explicit `\cdot` (`a + b \cdot c`). This is intentional fail-closed behavior; no existing test relies on RHS juxtaposition.

### Neutral
- The chain's verdict remains `NOT_EVALUATED` (Invariant 3); this is a tooling-track parser fix.
- ADR-0054's `pirtm build` depends on a sound parser; this fix is upstream of it.

## Does Not Establish
- That the parser is unambiguous or complete for all PIRTM source forms (P3 scope; ADR-0035/P0.1 residuals).
- That `pirtm` passes all Kani/performance gates (those are `full`/`ci` profiles, separate from `fast` HG-02).

## References
- ADR-0040 — criterion 6 residual (`pirtm` HG-02 exclusion)
- ADR-0054 — `pirtm build` (depends on sound parser)
- PIRTM .av Adoption Plan — HG-02 gating
- run_tests.py:299-307 — HG-02 harness test invocation

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-04 | Proposed RHS implicit-multiplication disable + `pirtm` HG-02 re-addition |
