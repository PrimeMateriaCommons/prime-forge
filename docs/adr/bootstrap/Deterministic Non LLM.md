# Deterministic Non-LLM Agentic Tooling document — what it is, what it establishes, and what it does not

## What this document is

It is a **design description of an application layer that consumes the verification chain**. LexLean, PrismPM, PIRTM, and the template are the chain that *verifies tools*; this document describes a tool that *uses those verified tools* — a multi-language sandbox, a physics preview engine, a state-machine REPL, a VSCodium-style IDE, an MCP server.

The relationship is consumer-to-substrate. The agentic tool takes `.lex.tex` specifications, runs them through LexLean → Lean 4 → Kani → `.holo`, and operates on the verified artifacts. The chain is unchanged. The tool is new.

That distinction determines what claims this document can and cannot make. It can describe *how the tool uses the chain*. It cannot claim the chain's properties for the tool itself.

## The word "deterministic" is doing six different jobs

The document uses "deterministic" for at least six distinct properties, and they have different evidence standards:

| Claim | What it means | Evidence needed |
|---|---|---|
| **Sandboxed execution is deterministic** | Web Workers isolate execution; 1500ms watchdog terminates runaway cells | A watchdog test: a cell that loops forever is killed at ~1500ms |
| **Physics engine is deterministic** | Velocity Verlet integration produces bit-identical results for identical inputs | A reproducibility test: same input, same output, twice |
| **State machine is deterministic** | The 5-stage REPL has exactly one path for each input | A transition table + tests for each stage |
| **Contractivity is deterministic** | `L_Φ < 1 - 1e-6` is computed exactly (Rational64), not approximated | The exact-rational implementation + tests |
| **Prime-indexed concepts are deterministic** | `weight mod p = 0` is a mechanical check | The check's implementation |
| **Cryptographic receipts are deterministic** | WORM vault records are append-only | The vault's implementation + a tamper test |

Each is real. Each is also *specified*, not *demonstrated*. The document does not say "the watchdog test passes"; it says "1500ms CPU watchdog timer." The difference matters for exactly the reasons the prior twenty turns have been about: **the specification is a claim, and the test is the evidence.**

The document's headline claim — *"eliminates the semantic ambiguity of probabilistic AI models"* — depends on all six of these being established. Any one of them being established would be a contribution. The document asserts all six.

## The "non-LLM" claim is the honest one, if read carefully

The document is at its strongest when it distinguishes *probabilistic inference* from *deterministic inference*. The architecture does not eliminate inference — it eliminates *stochastic* inference.

- **The 5-step GIK REPL (Extract → Map Tensions → Rank → Produce Levers → Precision Question) is the shape of an LLM agent workflow.** What makes it non-LLM is that each step is rule-based: extraction is regex/parser, tension mapping is graph traversal, ranking is prime-weighted scoring, lever production is a template, precision question is a fallback when the input is ambiguous. The **workflow shape is borrowed from LLM agents; the execution is deterministic.**
- **The contractivity check is an inference.** Computing `L_Φ` is a bounded computation, not a query. It is deterministic because the computation is finite, not because it is trivial.
- **The prime factorization check is an inference.** `30 mod 3 = 0` is a fact computed from the proposal's active axes. It is deterministic for the same reason.

So "non-LLM" means "no *sampling from a language model*." It does not mean "no inference." It means the inference is bounded, exact, and reproducible.

That is a real and valuable claim. The document's strength is that it makes it. The document's weakness is that the phrase "deterministic" is used so broadly that it sometimes means "bounded" (the watchdog), sometimes "exact" (Rational64), sometimes "single-path" (the state machine), and sometimes "append-only" (the vault). These are different properties with different failure modes, and the document treats them as one.

## The prime-indexed concept system is not verification

This is worth naming precisely, because the document is at risk of overclaiming.

The scheme: every ADR gets an integer weight = product of its active prime dimensions. State validity checked by `weight mod p = 0` for each active `p`.

What this establishes: **which prime dimensions a proposal claims to be active on.** `30 mod 3 = 0` confirms "Governance" is an active axis. It does not confirm the proposal *satisfies* Governance — it confirms the proposal *is tagged with* Governance.

The verification of whether the proposal actually respects Governance comes from a separate check — contractivity, permission bitmasks, ADR conformance, whatever the specific axis requires. The prime-indexing is a **dimension-activation check**, useful for tracking which axes a proposal touches, but not itself a validity check.

The document's language — "State validity is verified mathematically using modular arithmetic checks" — conflates the tag (which axes are active) with the verdict (whether the active axes' requirements are satisfied). They are not the same, and the confusion matters because a reader might reasonably conclude that a modular check is sufficient validation.

The honest framing: the prime-indexing is a **structured tagging mechanism**. It makes dimension activation legible and auditable. The actual verification is downstream, in the per-dimension checks the primes index.

## What this document adds to the chain, and what it does not

**Adds:**

- A consumption pattern: a tool that takes `.lex.tex` through the chain and builds application artifacts.
- A sandbox model: Web Workers + watchdog + network lockdown.
- A preview model: `evaluateGhostPreviewDelta` before commit.
- A governance-tier model: Tier 1 (authoritative, can issue `block`) vs. Tier 2 (experimental, clamped to `warn`).
- An IDE model: VSCodium-style, terminal-first.

**Does not add:**

- Cone enforcement for the tool itself. The tool *uses* cone-verified artifacts, but its own axioms are not declared. The tool is a Rust/TypeScript codebase; what axioms does it depend on? The document does not say.
- Citation surface for the tool. The Rust code does not cite the Lean theorems it invokes at runtime, so the binary cannot carry a cone section. This is exactly what the rustc L1 plan addressed; the agentic tool does not adopt it.
- The refinement gap between "the tool invokes a verified artifact" and "the tool implements what the artifact proves." The document's reference to `.holo` binaries assumes the chain's verification transfers to the tool's behavior. It does not. The tool's Rust code has its own behavior that is not verified by the `.holo` binary's chain.

The third point is the one that matters most. The tool calls into a verified `.holo`. But the tool's code that *calls* the `.holo`, *parses* the response, *updates state*, *renders the UI* — none of that is verified by the chain. The chain verifies the `.holo`. The tool is the consumer, and the consumer's code is not verified.

This is the same refinement gap named in the rustc L1/L2 plan: a `#[lean_certified]` attribute cites a theorem; it does not prove the Rust function implements the theorem. The agentic tool does not adopt the citation surface, so its refinement gap is invisible.

## What is coherent vs. what is aspirational

**Coherent:**

- The 5-stage state machine (LEXICAL_EXTRACTION → AST_VERIFICATION → CONTRACTIVITY_CHECK → PRE_COMMIT_CERTIFIED → L0_WASM_EXECUTION) is a well-formed pipeline with clear gate semantics. Each stage has a typed failure mode (fail-closed sentinel). This is real architecture.
- The Tier 1/Tier 2 governance distinction with response normalization is a good pattern. The specific rules (Experimental + Block → Warn + Strip L0; Authoritative + Local → DegradedMode; Authoritative + Cloud → Bind) are coherent policy.
- The `evaluateGhostPreviewDelta` pre-commit check is a real safety property: it commits only if the projected delta is within stability margins. This is the same discipline as PIRTM's Sentinel Gate, applied at a different layer.
- The VSCodium layout is conventional; the details (48px activity bar, Ctrl+K command palette, monospace) are standard.

**Aspirational:**

- "69 source files with 0 Classical.choice dependencies" — a specific number, presumably from a real run, but not verifiable from the document. Where is the audit log? The sources are Google Drive links, which are not externally auditable.
- "Zero-sorry Lean 4 compilation" — a claim about the pipeline, not a demonstrated run. The document does not cite the proof transcript or its hash.
- "Bit-precise Kani model checks" — a claim; Kani is named, not run.
- "1500ms CPU watchdog" — a specification; the watchdog's behavior on a real infinite loop is not demonstrated.
- The four-phase 7-day schedule — a schedule, not gates. Prior turns established that "gate = test that passes" and "schedule = estimate." The document uses "Days 1-7" as if it were a gate.
- "100% pass rate on contract floor tests" — a claim with no test file cited.
- "WORM vault recording" — a pattern named; the implementation's append-only property is not tested.

The pattern is consistent: **the document describes what the system should do, not what it has been shown to do.** That is fine for a design document. It is not fine for a document that also claims the system's verification.

## The sources problem

Every source is a Google Drive link. Those cannot be pinned, versioned, or checked into the repository. The prior turns flagged this exact issue: a design document citing internal Drive links cannot be externally verified, because the reader cannot access the link's content.

This is more than a citation problem. If the source is a Google Doc, it can be silently edited — the link's content today is not necessarily the content it pointed to when the claim was made. A citation to a mutable document is a citation to "whatever the doc says now," not to a specific artifact.

The sources should be:
- Committed to the repository (pinned, versioned, diffable).
- Or identified by commit SHA + path (verifiable against git history).
- Or dropped, if the claim can stand on the text alone.

Google Drive links are worse than no links, because they look like citations but cannot be verified.

## The relationship to the rustc plan

The two plans are **parallel consumers** of the verification chain:

| Plan | What it consumes | What it adds | What it doesn't |
|---|---|---|---|
| **rustc L1–L4** | Lean theorems via citations | Citation surface, cone section, codegen contractivity | Refinement of the Rust implementation to the theorem |
| **Agentic tool** | `.holo` binaries via `.lex.tex` pipeline | Sandbox, preview, governance tiers | Cone/citation for the tool itself |

They share a substrate but solve different problems. The rustc plan makes *Rust binaries* carry provenance. The agentic tool makes *a JavaScript/TypeScript application* consume provenance-carrying artifacts.

**They could share the citation surface.** The agentic tool's Rust backend (the `prismpm-mcp` server) could carry `#[lean_certified]` attributes on the functions that invoke the `.holo` binaries, giving the tool the same cone-carrying property the rustc plan gives to standalone Rust binaries. The document does not do this, and should — it would close the refinement gap at the tool's Rust layer.

The L3 contractivity backend, however, does not apply to the agentic tool, because the tool's Rust code is not tensor-oriented. The Sentinel Gate checks tensor operators; the tool checks Web Worker isolation and state machine bounds. These are different contractivity properties. The chain's `L_Φ < 1` is the Sentinel Gate's; the tool's `L_Φ` (if it has one) is separate.

So the rustc plan and the agentic tool are:
- **Composable at L1/L2** (citation and cone metadata).
- **Not composable at L3** (the tool's contractivity is a different kind).
- **Both valid consumers** of the chain's output.

## What a verification-grade version of this document would look like

The discipline that has been maintained through every prior turn: **every claim is either tested or declared.** The document is largely composed of specifications without accompanying test evidence. A verification-grade version would:

1. **Replace "1500ms watchdog" with "watchdog test: an infinite-loop cell is killed at time T, measured over N runs."**
2. **Replace "zero-sorry Lean 4 compilation" with "the Lean file at path X was checked under toolchain Y, producing transcript Z, verified by re-run."**
3. **Replace "bit-precise Kani model checks" with "Kani harness at path P was run under version V, producing these results, with these residual unverified code paths."**
4. **Replace "69 files with 0 Classical.choice dependencies" with the audit log's hash and the command that produced it.**
5. **Replace "Days 1-7" with acceptance criteria and their test artifacts.**
6. **Replace Google Drive sources with repository commits.**
7. **Replace "State validity is verified mathematically using modular arithmetic checks" with "prime-indexing confirms dimension activation; the active dimensions' requirements are checked by separate tests at paths X, Y, Z."**

That is not a criticism of the document's ambition. It is the standard the chain has been holding itself to, applied to the document's own claims.

## What to do with the document

It is a **specification of a consuming application**, not a verification record of the chain. Its coherence as a specification is genuine. Its claims of determinism and verification are, at this point, claims — as the prior twenty turns have consistently distinguished.

The honest additions before this document becomes a plan:

1. **Declare the tool's own cone.** The Rust/TypeScript code that runs the agentic tool has its own axioms. They are not declared. This is the same gap the template's `README.md` cone declaration closes for `.lex.tex` projects; the tool does not have an equivalent.
2. **Adopt the citation surface for `prismpm-mcp`.** The Rust server that exposes MCP tools can carry `#[lean_certified]` attributes on the functions that invoke verified artifacts. This is the L1 plan, applied to the tool's Rust backend.
3. **Name the refinement gap.** The tool's behavior is not verified by the chain's verification of the `.holo`. The tool's own behavior is specified, not verified. This should be stated, not implied.
4. **Replace the Google Drive sources** with repository commits, or accept that the document is a design record whose claims are not externally verifiable.
5. **Separate the four-phase schedule from acceptance gates.** "Days 1-7" is a schedule. The gates are what make the plan verifiable. The document has gates for Phase 4 (`100% pass rate on contract floor tests; zero-sorry Lean 4 compilation; bit-precise Kani model checks; WORM vault recording`) — but they are claims, not evidence.

## Preserved line

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

## Not-established list, unchanged

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

The agentic tool is a consumer of the chain, and its existence does not advance the chain's verdict. The tool's `NOT_EVALUATED` status is downstream of the chain's; both are `NOT_EVALUATED` because neither has a versioned, content-addressed Phase 7 package that has been evaluated.

**The single sentence that summarizes this review:** The document is a coherent specification of an application that consumes the verification chain, and its determinism claims are real but distinguished (six different determinisms with different evidence), and its verification claims are specifications rather than demonstrated evidence — which is the same distinction the prior twenty turns have been maintaining.
