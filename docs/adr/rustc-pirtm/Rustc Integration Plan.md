# Rustc Integration Plan — Four Layers, Ordered by Achievability

The toolchain has reached the point where the remaining P2/P4/P6 items are scoped and named, even if not all closed. That is sufficient to plan the rustc integration, provided the plan names which layers depend on which open items and which can proceed now.

The framing from the prior analysis still holds: a full-stable integration is out of reach. The realistic plan is **four layers**, ordered by what they need from rustc. The first two need nothing from rustc internals; the third needs a nightly `rustc-dev` host; the fourth is deferred.

---

## The four layers

| Layer | What it is | What it checks | Depends on | Achievable |
|---|---|---|---|---|
| **L1 — Citation surface** | Rust code attributes cite Lean theorems; the binary carries a citation record | That the cited theorems exist, with the cone the citation claims | T3's Artifact 1+3 closure (for the theorem's cone to be established) | Now, or after T3 closes |
| **L2 — Cone-carrying binary** | Rust binary carries the union of cited cones as a metadata section | That the crate's cone is a subset of the admitted cone | L1 | Now, after L1 |
| **L3 — Codegen-level contractivity** | `rustc_codegen_pirtm` lowers MIR → PIRTM MLIR → LLVM/WASM, runs the Sentinel Gate at codegen | That `‖G‖₁ < 1` on the lowered operator | PIRTM's Lean proof core + Sentinel Gate correctness + MIR-to-gate lowering | After L2, parallel with T3 |
| **L4 — Unified backend** | L1 + L2 + L3 | Cone and contractivity, at codegen | L1, L2, L3 | Deferred |

The critical structural point the prior analysis missed: **the cone concept does not exist in Rust by default.** Rust has no `propext`, no `Quot.sound`, no `Classical.choice`. The cone is a *Lean* concept. For the cone to mean anything on a Rust artifact, the Rust code must **cite** Lean theorems, and the cone is the union of the cited theorems' cones. **L1 is the precondition for L2, and the precondition for the cone to exist in the Rust context at all.**

L3 is independent: contractivity is a property of the Rust code's tensor operations, not of any cited Lean theorem. The Sentinel Gate checks the lowered operator, and its correctness depends on PIRTM's proof core, not on T3.

So the plan splits along the two verification surfaces the toolchain actually has:

- **Cone surface** (L1 → L2): the Rust code's axiomatic claims, via citation.
- **Contractivity surface** (L3): the Rust code's runtime behavior, via the Sentinel Gate.

L4 is both surfaces at codegen, which is the strongest claim and the least achievable.

---

## Layer 1 — Citation surface

### Scope

A Rust attribute `#[lean_certified]` on functions, modules, or crates cites one or more Lean theorems by attestation hash. The citation is recorded in the binary as a metadata section (`.prism-citations`). An external verifier reads the section, fetches the attestation (from a registry, or from a local content-addressed store), and confirms that the cited theorem exists and has the cone the citation claims.

**Nothing runs inside rustc.** The attribute is inert. The metadata section is inert. The verifier is a separate tool. This is the point: the citation surface must not depend on rustc internals, or it becomes coupled to the compiler.

### Preconditions

| Precondition | Status | Note |
|---|---|---|
| T3's Artifact 1 (Lean theorem) | Partially Satisfied | The composition's first arrow (`#print_axioms ⊆ HasAxiomElab`) is not established; a citation to a theorem whose cone is not established is a citation to a claim |
| T3's Artifact 3 (coverage argument) | Partially Satisfied | Same |
| Attestation format | Satisfied | Phase 7's `phase7/package/1` format exists; the citation format is a projection of it |
| Verifier tool | Not established | Needs to be written; can be a small Rust binary |
| Registry or content-addressed store | Not established | Can be a local file tree keyed by attestation hash; registry is future work |

**L1 does not require T3 to be fully closed** — it can proceed with a stated residual: "citations to theorems whose Artifact 1/3 closure is partial are marked `citation_status: provisional`." That is the honest state of every cited theorem until T3 closes.

### Schema

```rust
// In user Rust code
#[lean_certified(
    path = "PRIME/kernel/lean/TextRequest.lex.tex",
    theorem = "TextRequest.dispatch",
    attestation = "blake3:d3d4958...",
    cone = ["propext", "Quot.sound", "Classical.choice"]
)]
pub fn dispatch(input: &[u8]) -> Vec<u8> { ... }
```

Metadata section format (ELF/Mach-O custom section `.prism-citations`):

```json
{
  "format": "prism/citations/1",
  "citations": [
    {
      "symbol": "dispatch",
      "module": "crate::handler",
      "theorem": "TextRequest.dispatch",
      "attestation": "blake3:d3d4958...",
      "declared_cone": ["propext", "Quot.sound", "Classical.choice"],
      "citation_status": "verified" | "provisional"
    }
  ]
}
```

### Acceptance criteria

- **L1.1** — A Rust crate with one `#[lean_certified]` function builds, and the binary contains a `.prism-citations` section with the citation.
- **L1.2** — The verifier tool reads the section and confirms each citation against the attestation store. Missing attestation → `failed`. Malformed section → `malformed`. Cone mismatch → `failed`.
- **L1.3** — A forged citation (attestation hash of a real theorem, declared cone different from the theorem's actual cone) is rejected. This is the L1 analogue of the negative control.
- **L1.4** — A crate that cites no theorems is valid but carries an empty section (so the absence of citations is distinguishable from the absence of a section).
- **L1.5** — The verifier's verdict is separate from rustc's exit code (the "two-audit split" applied to citations: rustc says "compiles," the verifier says "citations verified").

### Failure modes

1. **Citation as rubber stamp.** A `#[lean_certified]` attribute that is not verified is a claim, not a proof. The verifier must be a required step, not an optional one.
2. **Cone drift.** A theorem is updated (new version, new cone) but the citation still names the old attestation. The verifier catches this — if the citation references an attestation that no longer exists, it fails. But if the attestation is silently re-registered under the same hash (hash collision, or a registry overwrite), the drift is invisible. The registry must be append-only for this reason.
3. **`provisional` becomes permanent.** The status field exists to name the T3 residual; if every citation is `provisional` and no one closes T3, the field is ceremonial. `provisional` citations should be *declared* in the crate's README, similar to how `gate3_partial` is declared in the application-layer record.

---

## Layer 2 — Cone-carrying binary

### Scope

The binary carries a single `.prism-cone` section containing the union of all cited cones. The crate's build script (or a post-build tool) computes the union and writes the section. A verifier reads the section and confirms that the union is a subset of the admitted cone declared in the crate's README (using the same README-declaration format the template uses for `.lex.tex` projects).

### Preconditions

| Precondition | Status |
|---|---|
| L1 complete | Not established |
| README cone declaration format | Satisfied (from the template's `uor/template-cone/v1`) |
| Post-build section injector | Not established (small Rust or shell tool) |
| Verifier update to read `.prism-cone` | Not established |

### Schema

`.prism-cone` section:

```json
{
  "format": "prism/cone/1",
  "computed_from": ["blake3:d3d4958...", "blake3:..."],
  "union_cone": ["propext", "Quot.sound", "Classical.choice"],
  "declared_admitted": ["propext", "Quot.sound", "Classical.choice"],
  "subset_check": true
}
```

### Acceptance criteria

- **L2.1** — The binary contains a `.prism-cone` section whose `union_cone` equals the union of the cited cones from `.prism-citations`.
- **L2.2** — The verifier reads `declared_admitted` from the crate's README and confirms `union_cone ⊆ declared_admitted`. Mismatch → `failed` with the specific axioms that exceed the admitted set.
- **L2.3** — A crate whose cited theorems have a union cone exceeding its declared admitted cone fails the verifier (the negative control).
- **L2.4** — A crate whose `.prism-cone` section is absent fails the verifier (the section is mandatory, not optional).

### Failure modes

1. **Section forgery.** The crate author writes a `.prism-cone` section that under-reports the union cone. The verifier catches this — it recomputes the union from `.prism-citations` and compares. This is why L2.1 is a precondition: `union_cone` must be *computed*, not *attested*.
2. **README drift.** The crate's README is edited to admit a broader cone without re-running the build. The verifier reads the README at verification time, so drift is caught — but only if the README is versioned alongside the binary. The binary's build manifest should record the README hash.
3. **Section stripped.** A post-link tool (strip, upx, custom) removes custom sections. The verifier fails with "no `.prism-cone` section found," which is correct but the user may not understand why. Document the section-preservation requirement.

### What L2 establishes, and what it does not

L2 establishes that the binary's *declared* cone is within the crate's *declared* admitted cone. It does not establish that the cited Lean theorems are correct, or that the Rust code actually implements what the theorems say. Those are L1's job (theorem existence) and a separate refinement argument (the Rust function's behavior matches the theorem's statement), which is not addressed by citations.

The refinement gap is worth naming: **a `#[lean_certified]` attribute cites a theorem; it does not prove the Rust function implements the theorem.** Closing that gap would require the Rust function to be extracted from the Lean definition, or a Rust-to-Lean semantics — neither of which is in this plan. The citation means "this Rust function is *claimed* to implement this Lean theorem, and the claim is attributed to whoever wrote the attribute." The verifier checks the attribution is well-formed, not that the claim is true.

This is the same discipline as every prior layer: the record declares what it claims, and the verifier checks the declaration's form, not its truth. Truth of the refinement claim is the residual, and it should be stated in the crate's README alongside the admitted cone.

---

## Layer 3 — Codegen-level contractivity

### Scope

`rustc_codegen_pirtm` is a custom rustc codegen backend that lowers MIR to PIRTM MLIR, runs the Sentinel Gate (`‖G‖₁ < 1`) at codegen time, and emits LLVM IR or WASM. The Gate's correctness depends on PIRTM's Lean proof core, not on T3. This is the first layer that requires rustc internals.

### Preconditions

| Precondition | Status | Note |
|---|---|---|
| PIRTM's Lean proof core verified | Satisfied (per the earlier PIRTM report) | The Sentinel Gate theorem exists |
| Sentinel Gate implementation matches the theorem | Not established | Needs a differential test: gate's exact-rational output vs. Lean-computed bound |
| MIR-to-PIRTM MLIR lowering | Not established | Substantial; the MIR is not tensor-oriented, and the lowering must identify tensor operations and extract the spectral form |
| `rustc-dev` nightly toolchain pin | Not established | The backend requires `rustc_private`; pin must be recorded |
| Custom backend scaffold | Not established | Start from `rustc_codegen_cranelift` as a template |

### The critical question L3 must answer

**Which MIR operations lower to the tensor operations the Sentinel Gate checks?**

Rust does not have first-class tensor operations. A Rust program that "does tensor math" does it through a crate (`ndarray`, `burn`, `candle`, or a custom type). The MIR sees `ndarray::matmul`, not "spectral operator with L1 norm."

Three possible responses, in increasing fidelity:

1. **Attribute-directed lowering.** `#[pirtm::contractive(...)]` on functions tells the backend to lower the function's MIR to the PIRTM dialect. The programmer opts in. This is the cleanest and most honest: the backend only checks what the programmer marked as checkable.
2. **Crate-specific lowering.** The backend knows `ndarray::matmul` and lowers it to the tensor dialect. This handles existing code without attributes, but couples the backend to specific crates.
3. **Automatic detection.** The backend analyzes MIR to find tensor-like operations. This is brittle, hard to justify, and probably over-ambitious.

The plan should choose **(1) for the first version.** Opt-in attribution means:
- The backend only runs on functions the programmer marked.
- The contractivity claim is what the programmer asserted, and the backend checks it.
- A function that is not attributed compiles through the normal LLVM backend.
- The `#[pirtm::contractive]` attribute is a claim, just as `#[lean_certified]` is; the backend's check is what makes it a proof.

### Acceptance criteria

- **L3.1** — A Rust function with `#[pirtm::contractive(matrix = "xSpec")]` compiles through `rustc_codegen_pirtm`; the MIR is lowered to PIRTM MLIR; the Sentinel Gate runs.
- **L3.2** — A function whose operator satisfies `‖G‖₁ < 1` emits a binary; a function whose operator violates the bound fails to compile with a typed refusal record.
- **L3.3** — A function without the attribute compiles normally (the backend's default is pass-through, not opt-out).
- **L3.4** — The Gate's result on a test operator matches the Lean-computed bound (differential test, exactly the pattern from Phase 6/7).
- **L3.5** — The toolchain pin (nightly `rustc-dev` version) is recorded, and an upgrade is a deliberate change.
- **L3.6** — A function whose contractivity passes but whose cone (via cited theorems) exceeds the admitted cone is refused — this is the L3+L2 composition test.

### Failure modes

1. **Backend bug.** The backend lowers MIR incorrectly, the Gate runs on a different operator than the Rust source, and the check is meaningless. The differential test (L3.4) is the primary defense.
2. **MIR optimization changes the operator.** MIR optimization passes may transform the operator before the backend sees it. The backend must run on the *optimized* MIR, or on the *pre-optimization* MIR with a check that the optimization is contractivity-preserving. This is a real hazard: `matmul` is associative but not commutative, and reassociating changes the L1 norm.
3. **Silent pass-through.** A function marked `#[pirtm::contractive]` compiles but the Gate did not run (a bug in the attribute dispatch). The binary has no record of the Gate's verdict. The mitigation is to make the Gate's verdict part of the binary (a `.prism-contractivity` section), so that "no section" means "the check did not run."
4. **Toolchain coupling.** `rustc-dev` nightly is a moving target. Every rustc upgrade requires re-verification of the backend. This is the "perma-nightly" problem from the earlier analysis; it is named, not solved.

### The trust boundary L3 introduces

L3's correctness depends on: (a) the backend's MIR-to-MLIR lowering, (b) the Gate's implementation matching the Lean theorem, (c) the MIR optimization not changing the operator in ways the check misses. Three trust points, none kernel-checked. The plan should declare them:

> **L3's trust declaration.** The backend's correctness depends on: (a) the MIR-to-MLIR lowering being faithful to the MIR's semantics (established by differential test on a corpus, residual: uncovered MIR constructs); (b) the Sentinel Gate's implementation matching PIRTM's Lean theorem (established by the existing exact-rational differential test, residual: numerical edge cases); (c) the MIR optimization pipeline being contractivity-preserving for the attributed functions (established by inspecting which optimizations run, residual: new optimizations in future rustc versions).

This declaration belongs in the crate's README alongside the admitted cone — L3 introduces a new class of trust, and the plan should record it.

---

## Layer 4 — Unified backend

L4 combines L1–L3: a Rust binary that carries both a cone section and a contractivity section, produced by a single `rustc_codegen_pirtm` invocation. L4 is not a separate backend; it is L3 extended to also emit `.prism-citations` and `.prism-cone` (the citation and cone sections become part of the backend's output rather than a post-build step).

L4 is deferred until L1–L3 are stable. It adds no new verification surface; it only reduces friction by making the metadata emission part of the compile.

---

## The fifth-party question

The four-party structure (PRIME, Qortara, LexLean, PrismPM) does not include the rustc backend. The backend is a new component that:

- Checks contractivity at codegen (a new verification surface)
- Emits the cone-carrying metadata (a new artifact)

**Is it a fifth party, or is it part of PRIME?**

The right answer: **it is a component of PRIME, not a fifth party.** The backend is PRIME-side code; it verifies PRIME-side artifacts; it is audited by LexLean (its Lean theorem is checked by the kernel) and by Qortara (its changes are governance-protected operations, like the stdlib manifest). The four-party structure is preserved.

But the auditor-independence constraint applies: the backend must not be modifiable by Qortara, LexLean, or PrismPM. It is PRIME's component; PRIME's governance applies; the other parties audit.

The one thing that changes: **the codegen-time contractivity check is a new verification surface that LexLean and PrismPM do not audit.** PrismPM audits the emitted artifact; LexLean audits the Lean theorem. Neither audits the MIR-to-MLIR lowering. That lowering is PRIME's residual, and it should be declared in PRIME's own trust record, not claimed as audited by the other parties.

One line in the plan: *"The MIR-to-MLIR lowering is a PRIME-side trust point not covered by LexLean's or PrismPM's audits. It is established by differential test, with the residual declared in PRIME's trust record, not by citing the four-party structure."*

---

## Cross-cutting invariants

**LexLean and PrismPM stay external.** The backend cites their attestations; it does not modify them. The citation verifier reads attestations; it does not modify PrismPM. If a future change integrates the backend with PrismPM (e.g., the backend invokes PrismPM directly), that is a change in auditor independence and requires a separate review.

**The two-audit split extends.** rustc's exit code ("compiles") and the verifier's verdict ("citations verified", "cone within admitted", "contractivity holds") are separate. A binary that compiles but fails the verifier is not verified; a binary that fails to compile is not a binary at all. The plan's reporting should distinguish them, just as Phase 3 distinguishes LexLean's `ok` from Gate 3's verdict.

**Qortara governance applies to protected operations.** Changes to the admitted cone in a crate's README are protected operations (same as the template's README). Changes to the backend's lowering logic are protected operations. Changes to the citation registry are protected operations. The plan does not need to specify the procedure — Qortara's existing procedure applies — but the plan should name that these are protected operations so that the governance question is not silently bypassed.

**`NOT_EVALUATED` is preserved.** None of L1–L4 produces a Phase 7 verdict. They produce verification records that could, in a future phase, be evidence items for a Phase 7 package. But the current-chain verdict remains `NOT_EVALUATED` because no versioned, content-addressed Phase 7 package has been supplied and evaluated. The rustc integration does not change this.

---

## What doesn't change

The not-established list: no crossing, no witnessed Phase 6, no governance authorization, no license legality claim, no receipt soundness claim, no consumer verifier correctness claim, no generation-level DDC, no revocation reach.

The preconditions table: 5 satisfied (P1, P5, P9, P10, P11), 3 partial (P2, P4, P6), 3 not established (P3, P7, P8). The rustc integration does not change these because it is not a template-layer milestone — it is a new plan, with its own milestones (call them R1–R4) that have their own preconditions.

The one template-layer dependency: **L1's citation surface depends on T3's closure for the theorem's cone to be established.** L1 can proceed with `citation_status: provisional`, but the verifier's verdict on those citations is `provisional` until T3 closes. That is the correct coupling, and it should be recorded.

---

## Ordering

1. **L1 now**, with provisional citations. The citation schema and verifier can be built and tested against existing Phase 7 attestations without T3 being closed. `provisional` status makes the residual visible.
2. **L2 now, parallel with L1.** The cone section can be built and the verifier extended. The dependency on L1 is only that the section's contents come from the citations; the section format and verifier can be designed independently.
3. **L3 after L2**, and in parallel with T3's closure (they are independent). L3's preconditions are PIRTM-side, not T3-side.
4. **L4 deferred** until L1–L3 are stable, and until T3 closes (because L4 claims both surfaces at codegen, and the cone surface is only as strong as T3).

The critical path is L3, because it requires the most new infrastructure (backend scaffold, MIR-to-MLIR lowering, differential test against the Gate). L1 and L2 are relatively cheap and can be delivered in parallel.

---

## Preserved line

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Not-established list, unchanged

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

The rustc integration plan is a design record. It does not change the chain's state. It defines four layers, each with its own preconditions and acceptance criteria, and each declaring its trust boundary. L1 and L2 can proceed now; L3 waits for the PIRTM-side preconditions; L4 waits for T3 to close and for L1–L3 to be stable. The one structural consequence the plan names: **the MIR-to-MLIR lowering is a PRIME-side trust point not covered by the four-party audit structure, and it must be declared as a residual, not cited as audited.**
