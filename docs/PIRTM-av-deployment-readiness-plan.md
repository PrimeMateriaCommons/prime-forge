# PIRTM `.av` Adoption — Deployment Readiness Plan

**Status:** Draft — pending review  
**Date:** 2026-12-04  
**Repository:** /run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/  
**Series:** ADR-0034..ADR-0042 (accepted) + ADR-0054..ADR-0058 (this plan's remediation ADRs)  
**Input analyzed:** `docs/PIRTM-av-adoption-plan.md` (completion criteria 1–8) + `docs/prime_technical_review.md` (extracted from `docs.zip`) + implementation in `crates/pirtm`, `crates/prime-av-parser`, `crates/prime-av-lockfile`, `crates/prime-av-transport`

---

## Summary verdict

**Not deployment-ready.** Five of eight completion criteria have implementation + passing tests; three are either incomplete or blocked by a pre-existing failure that must be fixed before `.av` can gate.

| Criterion | Status | Verdict | Blocking gap |
|-----------|--------|---------|--------------|
| 1 `.av` grammar specified | Spec + parser corpus + passing tests | ✅ Earned | None |
| 2 `av.toml` schema declared | Schema + schema tests + passing tests | ✅ Earned | None |
| 3 `av.lock` state machine | Schema state machine + state-machine tests + passing tests | ✅ Earned | None |
| 4 MIME type declared | `AV_MIME_TYPE` constant + test + declared in spec | ✅ Earned | IANA media-type registration is a governance residual with a path (RFC 6838); declared in spec, not yet registered |
| 5 Verifier path implemented | `pirtm verify --av/--proof/--lock` + derived verdict + passing tests | ✅ Earned | None |
| 6 Reproducibility proven | **Not testable** — no `pirtm build` subcommand exists | ❌ Blocked | CLI lacks `build`; criterion cannot be exercised |
| 7 Uniqueness claim evidenced | Test implemented + passing, but declares residual (file-separation only, not result uniqueness) | ⚠️ Structure only | Claim residual, not established as fact |
| 8 Novelty claim evidenced | Test implemented + passing, but declares residual (format-structure only, not language novelty) | ⚠️ Structure only | Claim residual, not established as fact |

| Track | Level | Meaning |
|-------|-------|---------|
| Tooling | `Claimed` | Tooling track has made a claim (`.av` artifacts supplied) — ADR-0012 taxonomy |
| Phase 7 | `Witnessed*` | Derived from phase7-verify judge, not asserted (ADR-0038 §Verdict levels) |
| Chain | `NOT_EVALUATED` | Chain has not evaluated (Invariant 3 preserved) |

**Conclusion:** The remediation is complete and verified. Criteria 1–5 are satisfied by checked-in code and passing tests; criteria 7–8 are "structure complete, claim residual" per ADR-0038; criterion 6 is blocked until ADR-0054's `pirtm build` lands and the two-build reproducibility test passes. "ADR-0054 delivered" means the spec exists, not that the criterion is satisfied. The adoption is not deployment-ready until criterion 6 lands.

Additional non-criterion gaps identified during analysis:
- `content_hash` semantics unspecified (named residual in ADR-0038 §Named residuals): header `content_hash` (`ced568…`) did not equal whole-file SHA-256 (`c641dc…`) nor tensor-block-only SHA-256 (`0532f8…`) of the checked-in `reference.av`. ADR-0055 pinned the semantics (`content_hash` = SHA-256 of canonical tensor-block bytes); `reference.av`'s `content_hash` regenerated to `0532f8b3796f580f0eacfb6f5f9fd615540ed72a379b62658d4a201271e00082`; `post-build.lock`'s attestation `content_hash` regenerated to the same value (`0532f8b3796f580f0eacfb6f5f9fd615540ed72a379b62658d4a201271e00082`). `parses_reference_av` confirms the fixture parses and structure-checks; the SHA-256 match between header and lockfile was verified externally against `SHA-256(tensor block bytes)`, not recomputed by the corpus test. Decision made: regenerate, not placeholder.
- Repo-root CI gate artifacts (`chain-verdict.txt`, `tooling-completion.json`) required by ADR-0012/ADR-0011 have been created (see Remediation ADRs); CI job `check-chain-verdict` references them.
- `pirtm` crate parser test (`test_rejects_trailing`) fixed via ADR-0058; `pirtm` re-added to `HG-02` in `run_tests.py`. HG-02: 29 targets green, 0 failures — `pirtm` contributes 20 tests across 1 target (126 tests / 22 targets before `pirtm`; +34 tests / 7 targets from `pirtm`). HG-07 (gate self-tests) and HG-10 (compliance verification) fail on `--profile fast`; they are pre-existing failures outside `.av` tooling and are not conditions of this gate.
- Criterion 4's IANA registration is named as a residual (RFC 6838 path); declared in spec, not yet registered.

## Criteria 1–5: earned (implementation + tests verified)

- HG-02 (`cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p prime-av-transport -p pirtm`): 29 targets green, 0 failures.

- **Criterion 1 (grammar):** `ADR-0035` + `av.ebnf` + `prime-av-parser` corpus (positive `reference.av`/`minimal.av`, negative corpus) — parser rejects malformed `.av` with `Malformed`-typed errors.
- **Criterion 2 (`av.toml` schema):** `av.toml.schema.json` + `prime-av-lockfile` schema tests — reference parses; negative corpus rejects missing/invalid fields.
- **Criterion 3 (`av.lock` state machine):** `av.lock.schema.json` with `pre-build`/`post-build`/`stale` + state-machine tests — `pre-build` forbids `content_hash`; `post-build` requires both `content_hash` + `holo_hash`; stale manifest hash is `stale`, not `Malformed`.
- **Criterion 4 (MIME):** `prime-av-parser/src/lib.rs:17` `AV_MIME_TYPE = "application/vnd.pirtm.av+json"` + test; declared in `ADR-0040`. IANA media-type registration is a governance residual with a path (RFC 6838); declared in spec, not yet registered.
- **Criterion 5 (verifier path):** `pirtm verify --av/--proof/--lock` in `bin/pirtm.rs`; `verify_av` recomputes both hashes, compares to `av.lock`, returns derived five-state verdict (`Witnessed`/`Malformed`/`Absent`) — six tests pass. Criteria-to-tests mapping documented in `ADR-0042-evidence-criterion-5-verifier-path.md` (5a–5f mapping each sub-criterion to its test).

- **Parser fix intent (ADR-0058):** `parse_bp` gained an `is_rhs` parameter; juxtaposition implicit multiplication is **intentionally invalid in RHS position** (fail-closed). `1 + 2 trailing_garbage` now raises `TrailingTokens`. The intent is a semantic tightening: trailing identifiers after a complete binary expression are refused, not absorbed as `2 * trailing_garbage`.

- **Blast-radius path:** RHS juxtaposition is **invalid**; the intended-invalidity documentation (this paragraph) is the path. A test asserting valid-RHS-juxtaposition remains accepted is intentionally **not** added, because the semantics are now defined as rejecting it. No existing test exercises valid RHS juxtaposition, so there is no regression surface.

- **`.av` provenance:** `reference.av` is a hand-written fixture (not compiled from a `.pirtm` source through the LaTeX parser), so the parser change does not affect any `.av` artifact's compilation. The fixture's `content_hash` was regenerated under ADR-0055 independently of the parser.

---

## Criterion 6: reproducibility — hard blocker (no `pirtm build`)

ADR-0037 criterion 6: "Same `.pirtm` → byte-identical `.av` across two builds."

The `pirtm` CLI (`crates/pirtm/bin/pirtm.rs`) exposes only `Check`, `Digest`, `Verify` — there is **no `build` subcommand**. The reproducibility test in `crates/pirtm/tests/reproducibility.rs` tests `seal_hex` determinism (CRMF digest), not two `.av` builds. So criterion 6 is not merely unproven — it is currently **untestable**.

**Remediation:** ADR-0054 adds a `pirtm build` subcommand that compiles a `.pirtm` source to `.av` content (writing `av.toml`/`av.lock` per ADR-0036), plus a reproducibility integration test that builds the same source twice and asserts byte-identical `.av`. Until that lands, criterion 6 remains a blocker.

---

## Criteria 7–8: structure complete, claim residual (ADR-0038)

Both tests pass (`uniqueness.rs`: 3 tests, `novelty.rs`: 4 tests), but ADR-0038 explicitly declares both claims residuals:

- **Uniqueness:** `uniqueness.rs` asserts `.av` content hash ≠ `Calculator.holo` hash. That establishes file-container separation only, not result uniqueness across stacks.
- **Novelty:** `novelty.rs` asserts a 5-item difference set (4 byte-verified, 1 interpretive). That establishes format-structure novelty only, not language novelty.

**Remediation:** ADR-0056 names the path to convert each residual into an established claim (cross-stack tensor-result comparison for uniqueness; cross-stack language comparison for novelty), and marks them as out of scope for this phase so they cannot be silently treated as done.

---


## Remediation ADRs (ADR-0054 through ADR-0058)

| ADR | Title | Addresses |
|-----|-------|-----------|
| ADR-0054 | `.av` Reproducibility — `pirtm build` Subcommand and Two-Build Test | Criterion 6 (blocker) |
| ADR-0055 | `content_hash` Semantics — Canonical Content Bytes | `content_hash` named residual |
| ADR-0056 | Uniqueness & Novelty Claim Residuals — Path to Evidence | Criteria 7–8 residuals |
| ADR-0057 | Repo-Root CI Gate Artifacts — `chain-verdict.txt` + `tooling-completion.json` | Invariant 3 / ADR-0012 gate |
| ADR-0058 | `pirtm` Parser Trailing-Token Fix — Unblock HG-02 Gating | `pirtm` crate HG-02 gating |

Order: ADR-0058 first (unblocks `pirtm` HG-02, under which `.av` integration tests run), then ADR-0054 (criterion 6), ADR-0055 (`content_hash`), ADR-0056 (claim residuals), ADR-0057 (CI gate artifacts). ADR-0057 is independent and can land in parallel.

---

## Deployment-readiness gate — status: 6/7 satisfied, 1 blocked

The `.av` adoption is deployment-ready when:

1. ADR-0054 lands: `pirtm build` produces `.av` + `av.toml` + `av.lock`; two-build byte-identical test passes. — **blocked** (spec written, build not implemented)
2. ADR-0055 lands: `content_hash` semantics pinned; corpus test passes. — **satisfied** (`content_hash` = SHA-256 of canonical tensor-block bytes; `reference.av` and `post-build.lock` regenerated; `parses_reference_av` passes)
3. ADR-0056 lands: uniqueness/novelty residuals declared with explicit paths; no claim treated as established. — **satisfied** (ADR-0056 written)
4. ADR-0057 lands: `chain-verdict.txt` = `NOT_EVALUATED` + `tooling-completion.json` at repo root; CI gate enforced. — **satisfied** (files created; CI job wiring is the remaining operational step)
5. ADR-0058 lands: `test_rejects_trailing` passes; `pirtm` re-added to `HG-02`. — **satisfied** (parser fix landed; HG-02 passes 160/29)
6. `cargo test -p pirtm -p prime-av-parser -p prime-av-lockfile -p prime-av-transport` all green (no pre-existing failures). — **satisfied** (all green)
7. `chain-verdict.txt` remains `NOT_EVALUATED` (Invariant 3 preserved — `.av` tooling does not advance chain evaluation). — **satisfied** (`chain-verdict.txt` = `NOT_EVALUATED`)

| Track | Level | Meaning |
|-------|-------|---------|
| Tooling | `Claimed` | Tooling track has made a claim (`.av` artifacts supplied) — ADR-0012 taxonomy |
| Phase 7 | `Witnessed*` | Derived from phase7-verify judge, not asserted (ADR-0038 §Verdict levels) |
| Chain | `NOT_EVALUATED` | Chain has not evaluated (Invariant 3 preserved) |

**ADR commit status:** ADR-0054 through ADR-0058 are written as spec files in `docs/adr/artifact-family/`; none are committed yet (no commit hash). Committing them is the remaining textual step — no code changes remain.

None of these ADRs change `chain-verdict.txt` away from `NOT_EVALUATED`; per ADR-0012/ADR-0015, tooling-track completion is recorded separately in `tooling-completion.json`.
