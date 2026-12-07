# ADR-0057: Phase R Production Hardening — Library/Binary Split and the Exit-Code Contract

| Field | Value |
|-------|-------|
| **ID** | ADR-0057 |
| **Status** | Accepted |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0001 (L1), ADR-0002 (L2) — implementation shape only |
| **Related** | ADR-0054, ADR-0056 |

---

## Context

L1/L2 shipped as three binary crates (`prime-cite-attr`, `prime-cite-verify`,
`prime-cone-seal`) with the verdict logic inlined in `main()`. That shape has
three production defects:

1. **Untestable verdict logic.** `cargo test -p prime-cite-verify` could only
   exercise `parse_citations` and `lookup_attestation`; the verdict, cone, and
   aggregate rules — the parts that must be correct — had no coverage.
2. **No negative controls.** The plan's L1.3 and L2.3 acceptance criteria
   (forged citation rejected; union exceeding admitted rejected) were
   unimplemented and untested.
3. **Exit code coupled to I/O.** `main()` mixed parsing, verdict, and
   `process::exit`, so the contract could not be asserted independently.

Industry practice for a verifier is a **pure core + thin shell**: the decision
function is total and side-effect-free, the binary does I/O and maps the
decision to an exit code.

---

## Decision

**Split `prime-cite-verify` into a library (`prime_cite_verify`) and a thin
binary.** The library exposes pure functions:

| Function | Contract |
|----------|----------|
| `parse_citations(&[u8]) -> Vec<CitationRecord>` | total; malformed input yields fewer records, never panics |
| `lookup_attestation(&Path, &str) -> bool` | content-addressed store membership |
| `citation_verdict(&[CitationRecord], &Path) -> (String, Vec<CitationVerdict>, Vec<String>, usize)` | L1 decision |
| `cone_verdict(Option<&ConeSealReport>) -> (String, Vec<String>)` | L2 decision |
| `aggregate(&str, &str) -> String` | composition |
| `exit_code(&str, bool) -> i32` | process contract |
| `verify(&Path, &Path) -> Result<VerifyReport>` | I/O + all of the above |

**Exit-code contract (stable):**

| Aggregate verdict | exit 0 | exit 1 |
|-------------------|--------|--------|
| `VERIFIED` | ✓ | |
| `NO_CITATIONS` | ✓ | |
| `PROVISIONAL` | ✓ (unless `--strict`) | ✓ with `--strict` |
| `CONE_OVERFLOW` | | ✓ |
| `ATTESTATION_NOT_FOUND` | | ✓ |
| `INCOMPLETE` | ✓ | |

**Negative controls are mandatory tests, not optional:**

- R1 forged citation — attestation present, declared cone differs from the
  attested cone → `CONE_OVERFLOW`, exit 1.
- R2 empty section → `NO_CITATIONS` (valid, exit 0); absent cone section →
  `CONE_NOT_SEALED` → `PROVISIONAL`.
- R3 union exceeds admitted → `CONE_OVERFLOW` naming the excess axioms.
- R4 absent `.prism-cone` → `PROVISIONAL`, exit 1 under `--strict`.

---

## Consequences

**Positive:** the decision logic is total and testable; 3 tests → 9; the exit
contract is asserted; negative controls exist for the two forgery modes the
plan names.

**Negative:** two crates now carry a lib target; a small amount of boilerplate.

**Neutral:** CLI surface and on-disk formats unchanged; no consumer impact.

---

## Compliance

- Plan L1.3 / L2.3: satisfied by R1/R3.
- Plan L1.4: satisfied by R2 (empty vs absent distinguished).
- Cross-phase Invariant 3: satisfied — no verdict change.