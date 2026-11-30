# Gate 3 Scanner Enforcement Point Declaration (AC3.9)

## Enforcement Point
The Gate 3 Scanner is enforced at the **Phase 3 gate boundary** in the PRIME verification pipeline, positioned between:

1. **Upstream**: Phase 2 PIRTM v2 preservation audit (produces process.json + phase-2-audit package)
2. **Downstream**: Phase 4 attestation generation (consumes scanner verdicts for certification)

## Enforcement Logic
| Scanner Verdict | Enforcement Action | Pipeline Effect |
|-----------------|-------------------|-----------------|
| `certified` | PASS | Module proceeds to attestation; cone is PA-clean or within declared §4b extensions |
| `gate3_partial` | WARN | Module proceeds with declared §4b extensions; recorded in POA&M as tracked obligation |
| `rejected` | BLOCK | Module blocked from attestation; §4-forbidden constant detected in cone |
| `unknown_escalated` | ESCALATE | Module flagged for manifest review; unknown constant neither in §4 nor declared |

## Integration Points
- **CLI**: `gate-scan --audit-dir <dir> --source-dir <dir> --manifest <toml> --output <json>`
- **Library**: `gate_scanner::scan_module()` for programmatic embedding
- **OSCAL**: `oscal-gen` converts scan results to NIST OSCAL 1.1.0 AR + POA&M
- **Phase 2**: `phase2-audit` uses gate-scan results for AC2.1/AC2.3 cone preservation checks

## AC3.9 Compliance
- [x] Enforcement point declared at Phase 3 gate boundary
- [x] Upstream/downstream integration points documented
- [x] Per-verdict enforcement actions specified
- [x] CLI and library interfaces declared
