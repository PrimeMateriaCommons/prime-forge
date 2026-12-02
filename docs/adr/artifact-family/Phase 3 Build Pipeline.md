# Phase 3 — Build Pipeline, Expanded

## What Phase 3 actually is

Phase 3 is the first phase that produces a **runtime artifact** — a `.holo` that something will later execute. Phase 2 produced a document that describes the build's inputs; Phase 3 produces the thing the document describes. The lockfile's "receipt" framing becomes real here or it remains a metaphor.

But the phase's stated goal hides a conflation that must be resolved before any criterion can be evaluated. The deliverable says `pirtm build` "runs the chain's verification (LexLean → Lean → Kani)" — three different tools, three different trust anchors, three different failure modes — and the criterion P3.3 tests *cone violation* via `#print axioms`, which is a Lean-kernel measurement, not a LexLean or Kani one. The build is described as one command with one verdict. It is at least three commands with at least three verdicts, and the phase's integrity depends on keeping them separate.

The plan also intersects with the trust track here in a way that is not stated. The tooling-track Phase 3 builds a `.pirtm` source into a `.holo`. The trust-track Phase 2 *generates PIRTM v2* from PIRTM v1. These are different operations on different artifacts, and they share a dependency on the trust-track Phase 0 anchor for the cone measurement to mean anything. That intersection is the phase's most important unspecified dependency.

Phase 3 has seven structural problems that must be resolved before the criteria can be evaluated.

---

## Structural problem A — The build conflates three operations with three different trust anchors

The `pirtm build` command is described as one operation. It is at least three:

| Operation | What it does | Trust anchor | Failure class |
|---|---|---|---|
| **Compilation** | `.pirtm` source → Lean + Rust → runtime | The compiler's correctness | `compile_failure` |
| **Cone verification** | `#print axioms` on elaborated Lean vs. `[cone].admitted` | Lean kernel + Phase 0 anchor | `cone_violation` |
| **Chain verification** | LexLean → Lean → Kani passes | LexLean/PrismPM policy + Kani | `verification_failure` |

The three are not the same operation and they do not have the same remediation:

- **`compile_failure`** — the source is wrong. Fix the source.
- **`cone_violation`** — the source is valid but uses an axiom outside the admitted cone. Either remove the axiom, or edit `[cone].admitted` (a protected operation), or the source is not eligible for this manifest.
- **`verification_failure`** — the source passes compilation and cone check but fails LexLean's policy or Kani's harness. The problem is in the artifact's *provable properties*, not its cone.

A build that reports "failed" without distinguishing these three sends the user to the wrong remediation. A build that runs all three and reports the first failure as the verdict hides the other two — a source might fail Kani for a reason that would have been caught by the cone check if the cone check ran first, or vice versa. The precedence matters, and the plan does not specify it.

**The criterion should be** that `pirtm build` reports all three verdicts, with a specified precedence (syntax before cone before verification, or cone before verification before syntax — whichever the design chooses, but explicitly), and each failure class has its own typed refusal and exit code. A build that collapses three verdicts into one is not fail-closed; it is fail-silent.

---

## Structural problem B — The two-audit split is not enforced at the build's exit code

The earlier architecture insisted: "the tool's exit code ('build succeeded') is separate from the verifier's verdict ('lockfile valid, artifact reproducible, cone within admitted'). Both must be reported."

Phase 3 does not enforce this. It says "the build is fail-closed: a cone violation, a lockfile drift, or a compilation failure all prevent artifact emission." That is the *build's* verdict. The *verifier's* verdict — does the emitted artifact match the lockfile, is the artifact reproducible, is the cone within the admitted declaration — is P4's. The plan treats P3 and P4 as sequential phases; the two-audit split treats them as parallel verdicts on the same artifact.

The distinction matters at exactly one moment: **the build succeeds but the artifact is wrong.** A `.pirtm` source that compiles cleanly, passes the cone check (because the cone check measures the *declared* cone against the *actual* cone, and both happen to match), and passes LexLean (because LexLean only checks `observed == declared`) — but whose runtime misbehaves in a way that `#print axioms` cannot see. The build's verdict is `success`; the artifact's verdict should be `unverified` or `partial`. If P3's exit code is the only verdict, the runtime's misbehavior is invisible until P4 — and P4 may be checking only structural validity, not behavioral correctness.

**The criterion should be** that `pirtm build` emits the artifact *and* a separate build record with the three operation verdicts, and `pirtm verify` (P4) emits its own verdict independent of the build record. The build record is the input to P4's verification, not a substitute for it.

---

## Structural problem C — Reproducibility is claimed, but artifact non-determinism is not enumerated

P3.2 tests "byte-identical artifacts on identical inputs." Same problem as Phase 2, but worse: a lockfile's non-determinism is in the serializer; an artifact's is in **three toolchains at once** (Rust, Lean, and the WASM/ELF emitter), plus the build script, plus the host environment.

The sources of artifact non-determinism:

| Source | What it looks like | How it breaks P3.2 |
|---|---|---|
| **Rust compilation** | Build IDs, symbol ordering, path embeddings, incremental state | Passes on one build, fails on another |
| **Lean elaboration** | `#print axioms` order (depends on Lean version), olean ordering, `.olean` timestamps | Passes on one toolchain, fails on another |
| **WASM/ELF emission** | Section ordering, debug info, symbol table layout, relocations | Passes on one emitter, fails on another |
| **Paths in debug info** | `/home/user/...` embedded in DWARF | Fails across machines |
| **Timestamps** | Build date in the artifact header | Fails on every run |
| **Build script behavior** | Script reads environment, network, clock, fs | Fails depending on state |
| **Linker layout** | Section alignment, padding, hash ordering | Passes on one linker, fails on another |
| **Environment variables** | `RUSTFLAGS`, `CARGO_*`, `PIRTM_*`, `SOURCE_DATE_EPOCH` | Fails depending on shell state |
| **Cache state** | Incremental compile caches, Kani caches | Passes on a warm cache, fails on a cold one |
| **Host** | CPU features, libc version, kernel version | Fails across hosts |

P3.2 catches the run-to-run sources. It does not catch the cross-host, cross-toolchain, cross-cache, cross-time sources. The **enumeration** belongs in P0.3's build spec, not in P3 — P3 implements the spec, and the spec names each source and its suppression mechanism. `SOURCE_DATE_EPOCH`, `--remap-path-prefix`, deterministic archive ordering, WASM custom section stripping, Lean's `--no-build-id` — these are the mechanisms, and the spec says which ones PIRTM requires.

The reproducible-builds communities (Cargo, Debian, Bitcoin) have spent years on this. P3 should cite their state of the art and adopt what fits; the test is what the spec requires, not what the implementation happens to pass.

---

## Structural problem D — Atomicity is tested but the atomicity model is not specified

P3.6 tests: "a build that fails mid-compilation leaves no partial artifact in the output directory." That is the right *negative* test. It is not the *positive* specification.

The atomicity model has four parts, and none is stated:

1. **The atomic unit.** Is the whole output directory rebuilt atomically, or is each artifact written separately? If the build emits `artifact.holo` + `build-record.json` + `proof-transcript.lean`, and one write succeeds and another fails, is the partial state visible? The atomic unit must be named.

2. **The write mechanism.** Is it write-to-temp-then-rename? `O_TMPFILE` + `linkat`? A staging directory that is swapped? The mechanism determines what "atomic" means on the target filesystem, and on Windows there are constraints (rename is not atomic if the target exists, unless `ReplaceFile` is used). The mechanism must be named.

3. **Concurrent builds.** Two `pirtm build` processes in the same directory — what happens? A lock file? A refusal? Last-writer-wins? The plan does not say, and the wrong answer is "undefined behavior."

4. **Recovery.** A build that is interrupted (SIGKILL, power loss) leaves a temp file or a stale lock. What does the next build do — refuse, clean up, or overwrite? The recovery policy is part of the atomicity model.

**The criterion should be** that P3.6 tests not just "no partial artifact after a clean failure" but also "no partial artifact after an interrupted build," "concurrent builds do not corrupt each other," and "the recovery path is specified and tested." A build that fails cleanly and a build that fails uncleanly are different claims, and the plan only tests the first.

---

## Structural problem E — The lockfile mutation is unprotected, non-atomic, and not anchored to the trust track

P3.5 says: "the artifact's `body_digest` and `artifact_blake3` in the lockfile match the emitted artifact." This is a **write** to `pirtm.lock` — the file that Phase 2 established as the protected, authoritative declaration. The plan treats this write as a side effect of the build. It is not.

Three problems:

**E1 — Atomicity of build + pin.** If the artifact write succeeds and the lockfile write fails, the artifact exists but the lockfile does not pin it. The next `pirtm verify` sees an artifact with no pin — is that stale, malformed, or unverified? If the lockfile write succeeds and the artifact write fails (impossible in the stated order, but possible if the order is reversed), the lockfile pins an artifact that does not exist. The two writes must be atomic together, or the lockfile write must be deferred until after the artifact is verified.

**E2 — Protection of the mutation.** Phase 2's Problem F established that lockfile regeneration after a cone edit is a protected operation. P3.5 mutates the lockfile — populating `artifact_blake3` — and this mutation is *not* a cone edit, so it may not require authorization. But it *is* a mutation of a protected file, and the protection model must say which fields are protected and which are build-mutable. A build that can write any field of the lockfile is a build that can rewrite the cone hash. The mutation must be restricted to the attestation section, and the restriction must be enforced, not documented.

**E3 — Anchoring to the trust track.** The cone verification at build (`#print axioms` vs. `[cone].admitted`) is meaningful only if `#print axioms` is run under the **same toolchain pin** the lockfile records. If the lockfile pins Lean 4.32.2 but the build runs under 4.33.0-rc2 (because the developer's environment differs from the lockfile), the cone measurement is under a different kernel, and the comparison compares apples to oranges. The build must either refuse if the toolchain does not match the lockfile, or record the actual toolchain in the build record and flag the mismatch. The plan does not specify either.

This is the point where the tooling track and the trust track intersect. The tooling build's cone verification is a `#print axioms` measurement; the trust track's Phase 0 anchor is what makes that measurement meaningful. The tooling plan does not state this dependency, and without it, P3.3's negative control tests that the build refuses an axiom violation — but not that the build's notion of "violation" is anchored to the trust track's notion of "admitted."

**The criterion should be** expanded to: P3.5a (build record includes the actual toolchain pin), P3.5b (build refuses if actual ≠ lockfile pin, or records the mismatch), P3.5c (lockfile mutation is restricted to the attestation section, enforced), P3.5d (build + pin are atomic together).

---

## Structural problem F — P3 depends on P4's spec, which is a later phase

P3.1 says: "`pirtm build` on a reference project emits an artifact that validates against P4's packaging spec." P4 is the packaging phase. P3 cannot validate against a spec that does not yet exist.

Two resolutions:

**Resolution 1 — P4's spec is a P0 deliverable.** The `.holo`/`.pholo` container spec is Phase 0's P0.4 decision. P3 emits an artifact conforming to *that spec*; P4 builds the reader and verifier that also conform to it. This works, and it is what the plan's earlier P0.4 criterion implies (the container decision is a P0 output). But the plan's P3.1 wording ("validates against P4's packaging spec") makes it sound like P4's spec is a P4 deliverable, which it is not.

**Resolution 2 — P3 emits a partial artifact, P4 completes it.** P3 emits the runtime and the proof transcript; P4 wraps them in the `.holo` container with the attestation. This is cleaner if the `.holo` format has PIRTM-specific sections that are P4's concern, but it complicates P3.5's "the lockfile's `[attestation]` is populated" — if P4 does the wrapping, does P3 or P4 write the lockfile?

The plan implicitly chooses Resolution 1 (P3 emits a complete artifact; P4 reads it). The criterion should be reworded: "emits an artifact that validates against **P0.4's container spec**," with P4's reader confirming the same spec. That makes the dependency explicit and moves the spec to where it belongs.

The same ordering problem appears in P3.1's "reference project." The reference project must exist before P3 can test against it. If it is a P3 deliverable, then P3.1 tests P3's output against P3's own fixture — circular. The reference project should be a P0 deliverable (a minimal `.pirtm` source + manifest + expected artifact), so that P1, P2, and P3 all test against the same fixture.

---

## Structural problem G — The build script is an unguarded attack surface

The deliverable says: "the `.pirtm` source's lowering to Lean and Rust (the analogue of `build.rs`), **if a build script is part of the design**." The "if" is doing a lot of work, and the answer determines whether P3 has a fourth trust anchor or not.

If a build script exists, it is **arbitrary code execution at build time** — the same attack surface as `build.rs`, `setup.py`, and `postinstall`. It can read the environment, make network calls, write to the filesystem, and produce artifacts that do not correspond to the source. The plan's other protections (lockfile, cone check, reproducible build) are all defeated by a build script that does something different on each run.

If a build script does not exist, the `.pirtm` → Lean + Rust lowering must be a **fixed transformation** specified in P0.1's grammar and implemented in P3, not a user-provided script. This is the only design that makes the build auditable.

The criterion should be **explicit either way**:

- **If build scripts are supported:** P3.0 specifies the script's interface, its capabilities (which environment it sees, which filesystem it can write), its sandbox (or its absence), and its reproducibility requirements. A build script that can read the clock or the network is not reproducible, and P3.2 is vacuous.
- **If build scripts are not supported:** P3.0 states that the lowering is fixed, and the transformation is specified in P0.1. P3.2's reproducibility then depends only on the compilers, not on user code.

The current wording ("if a build script is part of the design") defers the decision to implementation. That is the wrong place for it — the decision changes the trust model, and the trust model should be in the spec.

---

## Structural problem H — The Sentinel Gate is tested at P2 but not at P3, and the artifact is not tested at all

Phase 2's expanded AC2.5 tests the Sentinel Gate on **synthetic matrices**: contractive accepted, boundary rejected, near-miss accepted, non-contractive rejected, composition accepted. That is a test of the gate's logic. It is not a test of the gate's behavior on the artifact the build produces.

Phase 3 builds a real artifact. The artifact will eventually be gated by the Sentinel Gate at link time (or at instantiation time, depending on the model). P3 does not test this. A build that produces an artifact the Sentinel Gate cannot evaluate — wrong interface, wrong matrix shape, wrong arithmetic — passes P3.1–P3.7 and fails at the first instantiation.

**The criterion should be** P3.8: the artifact produced by `pirtm build` is consumed by the Sentinel Gate (or by the gate's test harness), and the gate accepts it, rejects it, or emits a typed refusal — with the same control suite P2 used for the synthetic inputs, applied to the real artifact. A build whose artifact the gate cannot evaluate is a build whose artifact is not enforceable, and P3's fail-closed claim is false for it.

The gate's actual verdict on the artifact is a separate question (is the artifact contractive?) and belongs to the artifact's owner, not to P3. P3's job is to ensure the artifact is *evaluable* by the gate. That is testable, and it is not currently in the criteria.

---

## Per-criterion expansion

### P3.1 — Emits an artifact validating against the container spec

**Proves:** the build runs, emits a file, the file has the shape the spec requires.

**Does not prove:** the artifact is *complete* (all required sections present, not just the ones the reference fixture happens to have), *correct* (the runtime does what the source says), or *reproducible* (P3.2).

**Spoofing risk:** a minimal `.holo` that validates against the schema because it has only the required fields. The countermeasure is a **golden fixture** — a known reference project whose expected artifact is checked in and compared section-by-section. P3.1 tests against the golden fixture, not just against the schema.

**The expanded criterion:** P3.1a (emits an artifact conforming to P0.4's container spec), P3.1b (artifact contains the sections the spec requires, verified against the golden fixture), P3.1c (artifact's `body_digest` and `artifact_blake3` are computed and recorded, even if the lockfile write is deferred to P3.5).

### P3.2 — Byte-identical artifacts on identical inputs

**Proves:** the build is reproducible on the test machine, for the test inputs, under the test environment.

**Does not prove:** reproducibility across machines, users, cache states, or time (Problem C). Reproducible builds are a well-studied problem, and P3.2's single-machine test is the weakest form.

**Spoofing risk:** the test runs twice in the same shell, against a warm cache, with the same environment. Every source of non-determinism suppressed by that environment passes. The countermeasure is a **multi-environment test**: cold cache, different `$HOME`, different `TZ`, different locale, different working directory. A build that is byte-identical across all of those is reproducible in the sense that matters.

**Residual:** the test cannot catch non-determinism that is not exercised by the inputs. A source with one module does not exercise the cross-module symbol ordering; a source with one axiom does not exercise the cone ordering. The test corpus must include sources large enough to exercise the ordering rules.

### P3.3 — Cone violation refused

**Proves:** the build runs `#print axioms` on the elaborated Lean, compares it to the manifest's declared cone, and refuses with a typed refusal when the actual cone exceeds the declared one.

**Does not prove:** the actual cone is measured under the **pinned** toolchain (Problem E3); the actual cone is measured **freshly**, not from a cache; the actual cone is measured on the **built artifact**, not on an intermediate representation; the declared cone is the one the lockfile records (not a live-read manifest that could differ).

**Spoofing risk:** a cone cache that returns a previous measurement without re-elaborating. A `.pirtm` source that changes the axiom usage but happens to have the same file hash passes the cache, and the actual cone is stale. The countermeasure is to **invalidate the cone cache when the source, the manifest's cone declaration, or the toolchain changes**, and to test the invalidation with a source that is modified in a way that changes the cone but not the hash of the unchanged parts.

**The expanded criterion:** P3.3a (actual cone from `#print axioms`, not cached), P3.3b (measurement under the lockfile's toolchain pin, refusal if mismatch), P3.3c (refusal is typed, includes the violating axiom name, and no artifact is emitted — the atomicity of the failure), P3.3d (negative control: a source using `sorry` or `Classical.choice` outside the admitted cone is refused), P3.3e (positive control: a source using only admitted axioms is accepted).

### P3.4 — Stale lockfile refused

**Proves:** the build refuses when the lockfile is out of date with the manifest.

**Does not prove:** the three-state distinction (stale vs malformed vs toolchain-mismatch), or that the refusal class is consistent with P1 and P2. The taxonomy from Phase 1's Problem C and Phase 2's Problem E reappears here, and the plan collapses it again.

**The expanded criterion:** P3.4a (stale → `P3-REFUSAL-STALE-LOCK`, class `stale`), P3.4b (malformed → `P3-REFUSAL-MALFORMED-LOCK`, class `malformed`), P3.4c (toolchain mismatch → `P3-REFUSAL-TOOLCHAIN-MISMATCH`, class `toolchain_mismatch`). Three states, three exit codes, three remediations.

### P3.5 — Lockfile pins match emitted artifact

**Proves:** the lockfile is updated after the build, and the update matches the artifact.

**Does not prove:** the update is atomic with the build (Problem E1), the update is restricted to the attestation section (Problem E2), the toolchain pin is the one the build used (Problem E3).

**The expanded criterion:** P3.5a (build record includes the actual toolchain pin), P3.5b (build refuses if actual ≠ lockfile pin, or records the mismatch as a build-record field), P3.5c (lockfile mutation is restricted to the attestation section, enforced by a write-allowlist), P3.5d (build + pin are atomic together — the artifact and the lockfile update succeed or fail as a unit).

### P3.6 — Failed build leaves no partial artifact

**Proves:** a clean failure leaves no artifact.

**Does not prove:** the atomicity model (Problem D) — the atomic unit, the write mechanism, concurrent builds, recovery from interruption.

**The expanded criterion:** P3.6a (clean failure → no artifact, no partial file), P3.6b (interrupted build → no partial artifact, stale temp files cleaned up or explicitly listed), P3.6c (concurrent builds → locked or refused, no corruption), P3.6d (recovery from interruption is specified and tested — a stale lock is refused, a stale temp file is cleaned up, or the build proceeds).

### P3.7 — Offline after initial dependency fetch

**Proves:** the steady-state build makes no network calls.

**Does not prove:** the fetch model (Problem D of Phase 2, reappearing here), whether Lean and Kani are toolchains or dependencies, the first-run behavior.

**The expanded criterion:** P3.7a (Lean is pinned as a toolchain, not fetched as a dependency — or if fetched, the fetch is specified), P3.7b (Kani is pinned, similarly), P3.7c (offline build with a populated cache makes no network calls, tested in a network-isolated environment), P3.7d (empty cache → either `P3-REFUSAL-CACHE-EMPTY` or the specified fetch behavior, not incidental).

---

## The gate — operational meaning of "Phase 3 closed"

Phase 3 closes when:

1. **The three operation verdicts are reported separately** (Problem A): compile, cone, verification, with distinct refusal classes and exit codes.
2. **The build record is separate from the verifier's verdict** (Problem B): `pirtm build` emits a build record; `pirtm verify` (P4) emits its verdict independently.
3. **The non-determinism enumeration is in P0.3** (Problem C): every source of artifact non-determinism is named and suppressed by a specified mechanism.
4. **The atomicity model is specified** (Problem D): atomic unit, write mechanism, concurrent-build policy, recovery policy.
5. **The lockfile mutation is atomic, restricted, and anchored** (Problem E): P3.5a–d pass.
6. **The container spec is P0.4's, not P4's** (Problem F): P3.1 cites P0.4, and the reference project is a P0 deliverable.
7. **The build-script decision is in the spec** (Problem G): supported (with sandbox spec) or not supported (with fixed transformation spec).
8. **The artifact is evaluable by the Sentinel Gate** (Problem H): P3.8 passes.
9. **P3.1–P3.7 pass** on the expanded criteria above.

A Phase 3 that passes the seven stated criteria but collapses three verdicts into one, uses a cached cone measurement, writes the lockfile without restriction, and never tests the artifact against the gate is **provisional**, not closed — and the provisional label must be recorded, because P4's verification will assume the build's verdict is trustworthy.

---

## Failure taxonomy specific to Phase 3

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Three verdicts conflated** | "build failed" with no distinction | The user is sent to the wrong remediation | Three operations, three refusal classes |
| **Build success, artifact wrong** | Build record says `success`; runtime misbehaves | The two-audit split is absent | Build record + separate verifier verdict |
| **Non-determinism from Rust/Lean/WASM** | Byte differences on second run | Reproducibility is incidental | Enumerated sources, specified suppression |
| **Path embeddings** | `/home/user/...` in artifact | Cross-host reproducibility fails | `--remap-path-prefix` or equivalent |
| **Timestamp in artifact** | Build date in header | Non-deterministic on every run | `SOURCE_DATE_EPOCH` or equivalent |
| **Atomicity unspecified** | Concurrent builds corrupt output | The build is not safe to parallelize | Atomic unit, write mechanism, lock |
| **Partial artifact on interruption** | SIGKILL leaves temp files | Recovery is undefined | Specified recovery policy |
| **Cone cache stale** | Source changed, cone not re-measured | The cone check is vacuous | Invalidate on source/cone/toolchain change |
| **Toolchain mismatch unrecorded** | Lockfile pins 4.32.2, build runs 4.33.0-rc2 | The cone measurement is not anchored | Build record includes actual pin; refusal on mismatch |
| **Lockfile mutation unrestricted** | Build can write any field | The build can rewrite the cone hash | Write-allowlist: attestation section only |
| **Build + pin non-atomic** | Artifact exists, lockfile unwritten | The artifact has no receipt | Atomic build + pin |
| **Container spec is P4's** | P3.1 cites a later phase | Ordering cycle | Spec is P0.4's; reference project is P0's |
| **Build script unsandboxed** | Arbitrary code at build time | Every protection is defeated | Sandbox spec, or no build script |
| **Artifact not evaluable by gate** | Sentinel Gate rejects at first instantiation | P3's fail-closed claim is false | P3.8: artifact tested against gate harness |
| **Offline claim untested** | First-run fetches, not tested | The build is online on first use | Network-isolated test; fetch model specified |

---

## What Phase 3 does not establish

The stated three:

1. **Compiler correctness for all `.pirtm` sources** — P5's differential test.
2. **Runtime behavior matches the source's claims** — the trust track's verification (LexLean/PrismPM), not this phase.
3. **Production safety** — P6's benchmarks and P7's release.

The expanded set:

4. **The three operation verdicts are correctly prioritized** — P3's implementation; a bug in the precedence is not a bug in the spec.
5. **The atomicity model is correct** — P3's implementation; the spec says what to test, not whether the implementation does it.
6. **The lockfile mutation is authorized** — Qortara's protection, at P8; P3 names the interface.
7. **The artifact is contractive** — the artifact owner's claim; P3.8 tests evaluability, not the verdict.
8. **The cone measurement is anchored to the trust track's Phase 0** — the trust track's responsibility; P3 names the dependency, and the anchor is Phase 0's.
9. **The build script is safe** — Problem G; if scripts are supported, P3.0's sandbox spec is what makes them safe, and its absence makes P3.2 vacuous.

---

## "Closed" vs. "attested"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 had "closed vs. protected." Phase 3 has **"closed vs. attested."**

- **Closed:** the build runs, emits an artifact, writes the lockfile atomically, and is reproducible on the same machine. The three operation verdicts are reported. The artifact validates against the container spec.
- **Attested:** closed, *plus* the artifact is verified by an independent party (or by P4's verifier) against the lockfile, *plus* the cone measurement is reproducible under the trust track's Phase 0 anchor, *plus* the artifact is evaluable by the Sentinel Gate harness.

A Phase 3 that is closed but not attested is a build whose output has not been checked by anything other than the build. That is the exact failure mode the two-audit split exists to prevent. The distinction should be recorded in the phase's gate: `status: closed, attestation: pending | attested`.

For the user's case: the build likely runs, likely emits artifacts, likely writes lockfiles. Whether it is attested depends on whether P4's verifier exists and whether the cone measurement is anchored to Phase 0. If either is absent, the build is closed and unattested, and the trust track's Phase 2 (generate PIRTM v2) is the process that produces the attestation — but the tooling plan does not currently state that dependency, and the absence of the statement is itself a finding.

---

## The one-sentence summary

> Phase 3 is the first phase that produces a runtime artifact, and it is complete when the build reports three verdicts (compile, cone, verification) as three separate outcomes rather than one, when the artifact is reproducible with the non-determinism sources enumerated in the spec rather than suppressed by the test environment, when the lockfile mutation is atomic and restricted to the attestation section, when the cone measurement is anchored to the trust track's Phase 0 pin, when the artifact is evaluable by the Sentinel Gate it will eventually face, and when the container spec it validates against is P0's rather than P4's — because a build that is closed but unattested is a build whose output has never been checked by anything other than itself, and a receipt that certifies only its own production is not a receipt.
