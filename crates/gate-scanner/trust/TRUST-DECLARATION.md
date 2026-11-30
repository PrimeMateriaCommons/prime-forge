# Gate 3 Scanner Trust Declaration (AC3.0)

## Wrapper Identity
- **Component**: Gate 3 Scanner (manifest-aware audit wrapper)
- **Crate**: `gate-scanner`
- **Binary**: `gate-scan`
- **Version**: 0.1.0
- **Source**: `crates/gate-scanner/` in the PRIME repository
- **Build**: `cargo build --release -p gate-scanner --bin gate-scan`

## Trust Boundary
The Gate 3 Scanner is declared as part of the Trusted Computing Base (TCB) for Phase 3 verification. It is a **post-processor** that:

1. **Reads only**: LexLean `process.json` audit output files and `.lex.tex` policy source files
2. **Writes only**: JSON scan reports (no modification of Lean, LexLean, or any source artifacts)
3. **Does not execute**: No compilation, no proof checking, no theorem proving
4. **Does not modify**: Zero write access to LeanLean, Lean source, or `.lex.tex` files

## Input Surface
| Input | Format | Purpose |
|-------|--------|---------|
| `process.json` | LexLean audit JSON | Axiom cone extraction, LexLean verdict |
| `.lex.tex` | LexLean policy source | Regime parsing (`\noaxioms`/`\allowaxioms`/`\exactaxioms`), declared extensions (`\axioms{...}`) |
| `policy.toml` | TOML manifest | §4 forbidden set, §4b declared extensions with classifications |

## Output
- JSON `ScanReport` with per-module `ScanResult` (module, verdict, cone, matches, witness)
- Verdicts: `certified`, `gate3_partial`, `rejected`, `unknown_escalated`
- Independent of LexLean's internal `ok`/`fail` verdict

## Hash
- **Binary SHA-256**: Computed at build time via `sha256sum target/release/gate-scan`
- **Source SHA-256**: Computed over `crates/gate-scanner/src/` and `crates/gate-scanner/policy.toml`

## Non-Modification Guarantee
The wrapper is a pure function: `ScanReport = f(process.json, .lex.tex, policy.toml)`. It produces no side effects on any input artifact.

## AC3.0 Compliance
- [x] Wrapper declared as TCB component
- [x] Published source location documented
- [x] SHA-256 hash mechanism specified
- [x] Input surface fully enumerated
- [x] Post-processor role confirmed (no modification of LeanLean)
