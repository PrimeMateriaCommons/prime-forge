# ADR-0004 — L4: Rustc Integration — Unified Backend (Deferred)

| Field        | Value                                                              |
|--------------|--------------------------------------------------------------------|
| **ID**       | ADR-0004                                                           |
| **Layer**    | L4 — Unified Backend                                               |
| **Status**   | **Deferred** — not to be implemented until L1–L3 are stable and T3 closes |
| **Date**     | 2026-11-29                                                         |
| **Authors**  | PRIME Engineering                                                  |
| **Deciders** | Architecture Review / Qortara Governance                           |
| **Depends on** | ADR-0001 (L1), ADR-0002 (L2), ADR-0003 (L3), T3 formal closure |

---

## Context and Problem Statement

L1 (citation surface), L2 (cone-carrying binary), and L3 (codegen-level contractivity) are three independent verification surfaces. Each can be delivered and verified in isolation. However, they currently exist as three separate toolchain passes:

1. `#[lean_certified]` attribute (compile time, stable rustc)
2. `prime-cone-seal` xtask (post-build, stable rustc)
3. `prime-sentinel-xtask` / `rustc_codegen_pirtm` (post-build / nightly codegen)

A production-grade toolchain should present a **single, coherent verification pass** that checks both surfaces — cone and contractivity — at codegen time, as part of a single `cargo build` invocation. The result is a binary that carries:
- `.prism-citations` (L1 — symbol-level citations)
- `.prism-cone` (L2 — crate-level aggregate cone)
- `.prism-contractivity` (L3 — Sentinel Gate verdict)

and a unified verifier that checks all three sections in a single audit step.

The question is: **when and how should L1 + L2 + L3 be integrated into a single codegen backend, and what must be true before that integration is safe to ship?**

---

## Decision Drivers

- **Production completeness** — L4 is the strongest claim PRIME can make about a Rust binary: it implements a Lean theorem (L1), admits only the declared cone (L2), and is contractive (L3). All three at codegen.
- **Stability of dependencies** — L4 integrates nightly `rustc-dev` (from L3) with stable citation and cone mechanisms (L1/L2). The integration is only safe once L3's nightly coupling is well-understood and regression-tested.
- **T3 dependency** — L4's cone surface (L1/L2) is only as strong as T3's formal closure. A unified backend that claims both surfaces at codegen would implicitly claim that the cited theorems' cones are established. Until T3 closes, L4's cone verdicts would all be `provisional`. Shipping a unified `VERIFIED` verdict before T3 closes is a governance violation.
- **Audit independence** — L4 must not collapse the two-audit model (rustc exit code / verifier verdict). The unified verifier must still report compilation success and verification success separately.

---

## Decision: Deferral Rationale

L4 is **deferred** until all of the following conditions are met:

| Condition | Current Status |
|---|---|
| L1 (ADR-0001) implemented and regression-tested | Pending |
| L2 (ADR-0002) implemented and regression-tested | Pending |
| L3a (Phase 3a — MIR dump + offline lowering) implemented | Pending |
| L3b (Phase 3b — `rustc_codegen_pirtm`) implemented and stable | Pending |
| T3 Artifact 1 and Artifact 3 formally closed | Partial |
| Differential test suite (L3a) passing with ≥ 95% coverage | Not yet |
| Qortara governance authorization for unified backend | Not yet |

Deferral is not abandonment. L4 is the planned destination. It is deferred because shipping L4 before L3b is stable would couple the cone surface to an unstable codegen backend, and shipping L4 before T3 closes would produce misleading `ESTABLISHED` verdicts.

---

## Planned Architecture (Design Record for Future Implementation)

### Unified codegen backend: `rustc_codegen_prime`

```
RUSTFLAGS="-Z codegen-backend=prime" cargo +nightly build --release
  └─▶ rustc_codegen_prime:
        ├─▶ citation pass (from #[lean_certified] attributes)   → .prism-citations
        ├─▶ cone aggregation pass (union of cited cones)         → .prism-cone
        │     ├─▶ verify union ⊆ admitted_cone (prime-cone.toml)
        │     └─▶ if overflow → compilation error
        ├─▶ MIR-to-MLIR lowering                                 (PRIME-side residual)
        ├─▶ Sentinel Gate pass (‖G‖₁ < 1 on lowered operator)   → .prism-contractivity
        │     └─▶ if gate fails → compilation error with structured diagnostic
        └─▶ binary carries all three sections
```

### Unified verifier: `prime-verify`

```
prime-verify <binary>
  ├─▶ read .prism-citations    → resolve all attestations → citation verdicts
  ├─▶ read .prism-cone         → check actual_cone ⊆ admitted_cone → cone verdict
  ├─▶ read .prism-contractivity → check norm_1 < 1 → contractivity verdict
  └─▶ aggregate verdict:
        VERIFIED           — all three surfaces established, T3 closed
        PROVISIONAL        — citation_status: provisional on one or more citations
        CONE_OVERFLOW      — actual_cone exceeds admitted_cone
        NOT_CONTRACTIVE    — Sentinel Gate verdict: false
        INCOMPLETE         — one or more sections absent
```

### Section co-location

All three sections reside in the same binary. The unified verifier reads all three in one pass. The compilation step and the verification step remain separate processes — rustc produces the binary; `prime-verify` audits it. They share no process state.

### Verdict mapping

| Rustc exit | Verifier verdict | Meaning |
|------------|------------------|---------|
| 0 | `VERIFIED` | Compiles; cone within admitted; contractive; T3 closed |
| 0 | `PROVISIONAL` | Compiles; citations provisional (T3 not fully closed) |
| 0 | `CONE_OVERFLOW` | Compiles; cone exceeds admitted — governance event |
| 0 | `NOT_CONTRACTIVE` | Compiles; Sentinel Gate fails — logic error in operator |
| ≠ 0 | — | Does not compile; not a binary |

---

## Implementation Specification (Future)

### Deliverables (at time of implementation)

| Artifact | Description |
|----------|-------------|
| `crates/rustc_codegen_prime/` | Unified nightly codegen backend (L1 + L2 + L3 passes) |
| `crates/prime-verify/` | Unified verifier binary |
| `docs/prime-verify-schema.md` | Verifier output schema documentation |
| Governance authorization record | Qortara sign-off for the unified backend |
| Updated PRIME trust record | Declared residuals for unified backend |

### Nightly pin and upgrade protocol

The unified backend pins to a tested nightly. Upgrading requires:
1. Re-running the full L3a differential test suite on the new nightly.
2. Verifying that all three section formats are correctly produced.
3. A protected-operation sign-off under Qortara.
4. Updating the pinned nightly in `rust-toolchain.toml`.

---

## Preconditions (Gate Criteria for Deferral Lift)

The following must all be satisfied before ADR-0004 moves from `Deferred` to `Accepted`:

| Gate criterion | Owner | Evidence required |
|---|---|---|
| L1 (ADR-0001): implemented + regression suite green | PRIME Engineering | CI badge + test report |
| L2 (ADR-0002): implemented + regression suite green | PRIME Engineering | CI badge + test report |
| L3a: MIR lowering + Sentinel Gate integrated | PRIME Engineering | `evidence/sentinel-gate.json` present on main |
| L3b: `rustc_codegen_pirtm` stable (3 consecutive nightly upgrades with no regression) | PRIME Engineering | Differential test suite ≥ 95% coverage |
| T3 Artifact 1 formally closed | PIRTM / LexLean | `citation_status: established` on all kernel citations |
| T3 Artifact 3 formally closed | PIRTM / LexLean | Coverage argument accepted |
| Qortara governance authorization | Governance | Signed governance record |

---

## Trust Boundary Declaration

> **L4 is the strongest claim.** It asserts cone and contractivity at codegen. Its strength is entirely contingent on the strength of L1, L2, and L3. If any of those layers carries a residual (provisional citations, unestablished cone, unproven lowering), L4 inherits that residual. L4 does not add new trust; it *combines* the trust established by L1–L3 into a single, coherent artifact.

> **The two-audit split is preserved in L4.** `rustc_codegen_prime` exit code (compilation) and `prime-verify` verdict (verification) are reported separately. A binary that compiles but fails `prime-verify` is not a verified artifact. This distinction must not be collapsed in CI configuration, documentation, or governance records.

> **`NOT_EVALUATED` current-chain verdict is not changed by L4.** L4 produces verification records; it does not constitute a Phase 7 package. The chain verdict remains `NOT_EVALUATED` until a versioned, content-addressed Phase 7 package is submitted and evaluated.

---

## Governance

- This ADR is a **design record and deferral decision**, not an implementation commitment.
- It must be revisited when the gate criteria above are met.
- Changes to the gate criteria require a revision of this ADR and a Qortara sign-off.
- The not-established list (no crossing, no witnessed Phase 6, no governance authorization, no license legality claim, no receipt soundness claim, no consumer verifier correctness claim, no generation-level DDC, no revocation reach) is **unchanged** by this ADR.

---

## Related Decisions

- ADR-0001 (L1 — Citation Surface): symbol-level citations; prerequisite for L4.
- ADR-0002 (L2 — Cone-Carrying Binary): crate-level cone aggregation; prerequisite for L4.
- ADR-0003 (L3 — Codegen Contractivity): Sentinel Gate integration; prerequisite for L4.
