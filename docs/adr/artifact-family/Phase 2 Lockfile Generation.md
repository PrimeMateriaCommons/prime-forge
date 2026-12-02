# Phase 2 — Lockfile Generation, Expanded

## What Phase 2 actually is

Phase 2 is the first phase that **emits an artifact** rather than validating one. Before it, the toolchain consumes inputs and produces verdicts. After it, the toolchain produces a document — `pirtm.lock` — that every later phase reads, cites, and depends on. P3 reads it to build; P4 reads it to verify; P5 tests it; P6 gates on it; P7 versions it; P8 integrates it. A defect in Phase 2 propagates through all of them.

That makes the phase's stated goal — "deterministic, content-addressed, toolchain-pinned, reproducible" — do more work than it looks like. **Determinism is not a quality attribute here; it is a semantic property.** It is what makes the lockfile a *receipt* rather than a *description*. A hand-edited lockfile can claim anything. A deterministic lockfile's presence implies the inputs that produced it, because only those inputs could have produced those bytes. Without determinism, the lockfile is a suggestion; with it, the lockfile is evidence.

The phase has six structural problems that must be resolved before the criteria can be evaluated. They are not defects in the plan; they are consequences of what the phase is trying to make true, and they surface here because this is the first step where the toolchain's output becomes load-bearing for everything downstream.

---

## Structural problem A — The lockfile is generated before there is an artifact to pin

The plan's own "what Phase 2 does not establish" says it plainly: "the lockfile at this phase has no artifact pin yet." That is correct, and it is a specification problem, not an acknowledgment.

`pirtm.lock` after P2 is a **partial receipt**: it binds inputs (manifest hash, dependency hashes, cone root hash, toolchain pin, edition) but not outputs. `pirtm.lock` after P3 is a **complete receipt**: the same, plus `body_digest` and `artifact_blake3`. The lockfile's meaning changes between the two phases, and P0.3's schema must accommodate both states.

Two resolutions, and P0.3 must pick one:

**Resolution 1 — Optional artifact fields.** The schema marks `[attestation].artifact_blake3` as optional. `pirtm lock` produces a lockfile without it; `pirtm build` populates it. The lockfile is valid at both stages, and the `--check` command (P2.5) treats "no artifact pin" as a distinct state, not an error.

**Resolution 2 — Separate lockfile states.** The schema defines `pirtm.lock` (inputs only) and `pirtm.build.lock` (inputs plus artifact). `pirtm build` reads the first and writes the second. The two are byte-identical except for the added fields.

Resolution 1 is simpler and matches Cargo's model. Resolution 2 is cleaner if the artifact-pin fields have different lifecycle rules (e.g., they are signed, or they are protected operations). Either works; the plan cannot defer the choice, because P3's AC2.4 (the preservation package) and P4's verification assume a particular schema shape.

The deeper point: **the lockfile at P2 is not the lockfile at P4.** P2 generates a document whose meaning is "these are the inputs the build will use." P4 verifies a document whose meaning is "these are the inputs that produced this artifact." The transition is P3, and the transition must be explicit in the schema, not implicit in the tool's behavior.

---

## Structural problem B — Determinism is claimed, but the sources of non-determinism are not enumerated

P2.2 tests "two runs on identical inputs produce byte-identical lockfiles." That is the right *test*. It is not the right *specification*. The test can pass while the sources of non-determinism are still present, because the test environment happens to suppress them.

The actual sources of non-determinism in a lockfile generator:

| Source | What it looks like | How it breaks the test |
|---|---|---|
| **HashMap iteration order** | Dependencies serialized in hash order, not sorted | Passes on one run, fails on another (hash seed differs) |
| **Absolute paths** | `/home/user/project/...` recorded | Fails across hosts, or across users |
| **Timestamps** | `generated_at: 2026-11-30T...` | Fails on every run |
| **Hostname / OS / arch** | `host: <hostname>` in the lockfile | Fails across hosts (or is deliberately host-specific — see Problem C) |
| **Environment variables** | `RUST_LOG`, `PIRTM_*` influence output | Fails depending on shell state |
| **Toolchain version string formatting** | `4.32.2` vs. `v4.32.2` vs. `Lean 4.32.2` | Passes on one toolchain, fails on another |
| **Line endings** | CRLF vs. LF | Fails across platforms |
| **Parallel fetch order** | Dependencies fetched concurrently, recorded in completion order | Passes on one run, fails on another |
| **Version resolution tie-breaking** | Two versions satisfy the constraint; resolver picks "first" | Passes on one cache state, fails on another |
| **Floating dependency hashes** | Dependency declared with a version range, not a pin | Resolver picks the latest, which changes over time |

The test P2.2 catches a *subset* of these — the ones that vary run-to-run on the same machine. It does not catch the ones that vary across machines, across users, across time, or across cache states. Those are caught by P2.3 (permutation), P2.6 (offline), P2.7 (toolchain change), and P6 (cross-platform) — but the *enumeration* is what makes the test suite meaningful. A determinism claim without an enumeration of what could break it is a claim without a threat model.

**The enumeration belongs in P0.3, not P2.** P0.3 specifies the lockfile's schema; the schema's canonical serialization rules are what *suppress* each source of non-determinism. P2.2 tests that the implementation follows the spec. A schema that says "dependencies are sorted" without saying "by name, then by hash, then by source" is under-specified, and P2.2 will pass on the implementation that happens to sort correctly and fail on the one that doesn't — with no way to tell which is wrong.

---

## Structural problem C — Pinning is insufficient: version string vs. binary hash, and the host question

P2.7 says "the lockfile pins the toolchain, and a toolchain change requires a lockfile regeneration." The criterion is right. The *content* of the pin is underspecified, and it is the same problem Phase 0 warned about: **a version string is not a pin; a binary hash is.**

| Pin level | What it records | What it misses |
|---|---|---|
| **Version string** | `lean: 4.32.2` | A repackaged 4.32.2 with different code has the same lockfile |
| **Version + git SHA** | `lean: 4.32.2, sha: <commit>` | A rebuilt-from-SHA binary with different build flags has the same lockfile |
| **Version + binary hash** | `lean: 4.32.2, binary_blake3: <hash>` | Catches the rebuilt binary; misses the code that produced it |
| **Version + binary hash + build provenance** | All of the above, plus the build attestation | Full pin; heavyweight |

Phase 0's lesson was that the preflight attestation covers `{build_manifest, declarations, oleans, processes, host, toolchain}` — the *host* is in the coverage set, and the *toolchain* is more than its version string. P2's pin should follow the same model: at minimum, the version string *and* the binary hash, because the binary hash is what distinguishes "the toolchain the anchor measured" from "the toolchain with the same name."

The host question is separate and must be decided here, not deferred to P6:

- **If the lockfile records the host**, then cross-platform byte-identity is impossible by construction. P6's cross-host test must then compare *artifacts*, not lockfiles, and the lockfile's `[host]` section is declared as a host-dependent field.
- **If the lockfile does not record the host**, then two hosts produce the same lockfile — but the artifacts may differ (Phase 0's host-dependence). The lockfile is then a *declaration* of intent, not a guarantee of output, and the artifact's reproducibility is a separate claim (P3's build reproducibility, P5's cross-platform test).

Neither choice is wrong; the wrong choice is deferring it. The lockfile's byte content is already committed to one of these models by whatever P0.3's schema says about a `[host]` section. P2 implements P0.3; P2 does not get to decide it.

---

## Structural problem D — Offline resolution has a bootstrap problem

P2.6 says: "no network calls during `pirtm lock` after the initial fetch." The qualifier — "after the initial fetch" — is doing more work than it looks like.

When is the initial fetch? On a fresh machine, the cache is empty. `pirtm lock` cannot resolve dependencies offline if it has never seen them. So one of three things is true:

1. **The initial fetch is a separate command** — `pirtm fetch` populates the cache; `pirtm lock` reads it offline. The plan does not name this command. If it exists, it needs its own specification: where the cache lives, how it is populated, how it is verified against the manifest's declared hashes, and what happens if the cache is poisoned.

2. **The initial fetch is part of `pirtm lock`** — the first run fetches, subsequent runs are offline. This makes P2.6 false on the first run, and the "offline" test must distinguish first-run from steady-state. A test that runs `pirtm lock` twice and checks the second run is offline does not test the first-run behavior, which is the one that touches the network.

3. **The dependencies are always vendored** — the manifest names content-addressed hashes, and the content is checked in or mounted. There is no fetch at all. This is the cleanest model, and it is the one that makes P2.6 literally true. But it requires a vendoring workflow that the plan does not mention.

The resolution must be named, and the cache must be **content-addressed and verified**. A cache that is keyed by name and trusted by name is a cache that can be poisoned — an attacker who can write to the cache substitutes a different artifact under the same name, and `pirtm lock` records the attacker's hash. The cache's key must be the content hash the manifest declares; the cache's lookup must verify the hash; and a mismatch must be a typed refusal (`P2-REFUSAL-CACHE-MISMATCH`), not a silent fallback to the network.

The "deterministic resolution" claim (P2.6) and the "correct resolution" claim are different. A resolver that returns the alphabetically first hash is deterministic and wrong. The test for correctness is: the resolved hash corresponds to the artifact the manifest named, verified by content-address, not by name.

---

## Structural problem E — `pirtm lock --check` is three-state, and stale ≠ malformed

P2.5 says: "`pirtm lock --check` exits 0 when the lockfile matches, non-zero with a typed refusal when it does not."

There are **three states**, not two:

| State | Lockfile structure | Manifest match | Correct exit | Correct refusal |
|---|---|---|---|---|
| **Match** | Valid | Matches | 0 | (none) |
| **Stale** | Valid | Does not match | 1 | `P2-REFUSAL-STALE-LOCK` (class `stale`), remediation "run `pirtm lock`" |
| **Malformed** | Invalid | N/A | 2 | `P1-REFUSAL-MALFORMED-LOCK` (class `malformed`), remediation "regenerate or investigate" |

The three-state distinction is Phase 1's Problem C, reappearing at P2. A lockfile whose `manifest_hash` does not match the current manifest is **stale**, not malformed — it is the expected intermediate state between a manifest edit and a lockfile regeneration. A lockfile that is structurally invalid (missing field, non-hex hash, schema violation) is **malformed**. The two have different remediations, different exit codes, and different meanings for CI (stale is a red build that a `pirtm lock` fixes; malformed is a red build that indicates a bug or a corruption).

P2.5's "non-zero with a typed refusal" conflates the two. The refusal class must be `stale` (Phase 1's taxonomy), and `--check` must distinguish "valid but stale" from "invalid" from "valid and matching." A CI gate that treats a stale lockfile as a malformed one reports the wrong problem to the developer and sends them to the wrong file.

---

## Structural problem F — The lockfile is a trust artifact, and regeneration is a protected operation

The plan treats `pirtm lock` as a pure function of `(manifest, dependencies, toolchain)`. It is not. It is a **governed operation** when the cone changes, because the lockfile's `cone_root_hash` is what P3.3 compares against the kernel's actual cone.

If anyone can run `pirtm lock` after editing `[cone].admitted`, then the lockfile is a cache — it records whatever the last editor declared. The protection that the earlier conversation described — "a manifest cone edit is a protected operation" — is not enforced by determinism. Determinism makes the lockfile *reproducible*; protection makes it *authoritative*. A deterministic lockfile regenerated by anyone is still a receipt for whoever regenerated it last.

The distinction that P2 must make explicit:

| Property | What it guarantees | Who provides it |
|---|---|---|
| **Determinism** | Same inputs → same lockfile | P2's implementation |
| **Protection** | Cone edits and lockfile regeneration require authorization | Qortara (the four-party structure) |
| **Binding** | The lockfile's `cone_root_hash` matches the artifact's actual cone | P3.3 |

P2 provides determinism. P3 provides binding. Qortara provides protection. The three are separate, and P2's plan currently provides only the first while the earlier architecture assumes all three.

Concretely: `pirtm lock` should have a **protected mode** — when `[cone].admitted` has changed since the last lockfile, the command refuses to regenerate unless it is invoked with the governance authorization (a signed approval, a Qortara check result, or whatever the four-party structure specifies). The unprotected mode is `pirtm lock --dry-run`, which shows what would change without writing. This is the same pattern as `git commit` (protected) vs. `git status` (unprotected): the read-only view is free; the write requires authorization.

The plan does not need to implement Qortara's governance in P2. It needs to **name the interface**: the lockfile's protected fields, the authorization token's shape, and the refusal class when authorization is absent (`P2-REFUSAL-PROTECTED-OPERATION`). P8 integrates with Qortara; P2 defines what Qortara integrates with.

---

## Per-criterion expansion

### P2.1 — `pirtm lock` produces a schema-valid lockfile

**Proves:** the command runs on a reference project and emits a document that validates against P0.3's schema.

**Does not prove:** the lockfile is *complete* (does it contain every field the schema requires, or does it omit optional fields that downstream phases expect?); the lockfile is *correct* (does the `cone_root_hash` match what P1.4 would compute for the same manifest?); the lockfile is *meaningful* (does the `manifest_hash` match the manifest's actual content hash, not a timestamp?).

**Spoofing risk:** a lockfile that validates against the schema because it is minimal — it contains only the required fields, and every optional field that would be meaningful is absent. The schema says "valid"; the receipt says nothing. The countermeasure is a **completeness test**: for a reference project with known dependencies, known cone, and known toolchain, the lockfile must contain all the fields the schema permits, not just the ones it requires. The reference lockfile is a golden fixture, and P2.1 tests against it.

**Residual:** schema validation is structural, not semantic. A lockfile with a `cone_root_hash` that is a valid hex string but not the hash P1.4 would compute passes P2.1 and fails P2.4. The two criteria are different: P2.1 says "well-formed"; P2.4 says "correct."

### P2.2 — Byte-identical lockfiles on identical inputs

**Proves:** the serialization is deterministic on the test machine, for the test inputs, under the test environment.

**Does not prove:** determinism across machines, users, cache states, or time (Problem B). The test is necessary and not sufficient.

**Spoofing risk:** the test runs twice in the same shell, with the same environment, against the same cache. Every source of non-determinism that is suppressed by that environment passes. The countermeasure is a **multi-environment test**: run in a fresh shell, with a different `$HOME`, with a different `TZ`, with a different locale, with a cold cache. A lockfile that is byte-identical across all of those is deterministic in the sense that matters.

**Residual:** the test cannot catch non-determinism that is not exercised by the inputs. A dependency graph with one dependency does not exercise the sorting logic; a cone with one entry does not exercise the canonicalization. The test corpus must include graphs and cones large enough to exercise the ordering rules, or the determinism claim is untested for the cases that matter.

### P2.3 — Permuting dependencies produces the same lockfile

**Proves:** the serialization sorts dependencies, and the sort is order-independent.

**Does not prove:** the sort is *stable* (two dependencies with the same sort key do not depend on input order for tie-breaking); the sort is *total* (there is a defined order for every pair of dependencies, including ones that compare equal by the primary key); the sorting applies to *nested* structures (transitive dependencies, feature flags, optional dependencies).

**The expanded criterion** is the canonicalization spec from Problem B, applied to the dependency graph: ordering axis (permutation), duplicate axis (same dependency under two names), nesting axis (transitive dependencies sorted at every level), and equivalence axis (two dependency specifications that name the same artifact produce the same lockfile entry). P2.3 is one of four tests, not the whole of dependency determinism.

**Residual:** permutation-invariance is necessary for determinism and not sufficient. A lockfile that sorts dependencies but serializes them with a host-dependent path separator is permutation-invariant and non-deterministic across hosts.

### P2.4 — Changing the cone changes `cone_root_hash`; changing nothing else does not

**Proves:** the hash is *sensitive* to the cone and *insensitive* to everything else.

**The second half is the harder one.** "Changing nothing else" must be tested against the things that could accidentally change the hash: whitespace in the manifest, comment changes, line-ending changes, manifest file mtime, dependency reordering (P2.3's axis), and the toolchain version string's formatting. If any of these changes the hash, the hash is not a cone hash — it is a manifest hash wearing a cone hash's label.

**The first half is also under-specified.** "Changing `[cone].admitted` changes `cone_root_hash`" — but *how*? Adding an entry, removing an entry, reordering entries (should not change — P1.4's permutation test), changing an entry's spelling (should change — it is a different constant), changing an entry's normalization (should not change if the canonicalization is correct). The test should be a matrix of cone edits, each with the expected hash behavior.

**Residual:** P2.4 tests the lockfile's hash, not its agreement with P1.4's hash. If P2's canonicalization differs from P1.4's — different sort key, different normalization, different hash function — then P2.4 passes and the lockfile's cone hash is not the one P1.4 would compute. The shared canonicalization spec (Phase 1's Problem A) is what makes P2.4's hash and P1.4's hash the same hash. P2.4 should include a **cross-phase consistency test**: the lockfile's `cone_root_hash` equals P1.4's output for the same manifest.

### P2.5 — `pirtm lock --check` exits 0 on match, non-zero on drift

**Proves:** the command distinguishes match from non-match.

**Does not prove:** the three-state distinction (Problem E), the refusal classes, or the exit codes. The criterion as written is a two-state test; the correct criterion is a three-state test with the taxonomy from Phase 1.

**Expanded:**

- **P2.5a** — `--check` exits 0 when the lockfile matches the manifest and validates structurally.
- **P2.5b** — `--check` exits 1 with `P2-REFUSAL-STALE-LOCK` (class `stale`) when the lockfile is structurally valid but the `manifest_hash` does not match.
- **P2.5c** — `--check` exits 2 with `P1-REFUSAL-MALFORMED-LOCK` (class `malformed`) when the lockfile is structurally invalid.
- **P2.5d** — `--check` exits 3 with `P2-REFUSAL-TOOLCHAIN-MISMATCH` when the lockfile's toolchain pin does not match the current toolchain.
- **P2.5e** — `--check` exits 4 with `P2-REFUSAL-CACHE-MISMATCH` when a cached dependency's content hash does not match the manifest's declared hash.

Five states, five exit codes, five refusal classes. The "non-zero on drift" formulation collapses them into one, and the collapse is what makes the CI diagnostic unhelpful.

### P2.6 — Dependency resolution is offline after the initial fetch

**Proves:** the steady-state run makes no network calls.

**Does not prove:** the initial fetch is specified (Problem D); the cache is content-addressed and verified; the resolution is *correct* (only deterministic); the first-run behavior is tested.

**Expanded:**

- **P2.6a** — The initial fetch is a named command (`pirtm fetch`) or a named mode (`pirtm lock --fetch`), with its own specification.
- **P2.6b** — The cache is content-addressed: keys are the declared hashes, lookups verify the content, mismatches are typed refusals.
- **P2.6c** — `pirtm lock` with a populated cache makes no network calls (verified by a network-isolated test environment, not by inspection).
- **P2.6d** — `pirtm lock` with an empty cache either fails with `P2-REFUSAL-CACHE-EMPTY` (if fetch is separate) or fetches (if fetch is integrated) — the behavior is specified, not incidental.
- **P2.6e** — A cache-poisoning test: a cache entry whose content does not match its key produces `P2-REFUSAL-CACHE-MISMATCH`, not a silent substitution.

### P2.7 — Toolchain pinning requires lockfile regeneration on change

**Proves:** a version-string change produces a lockfile that `--check` rejects.

**Does not prove:** the pin is sufficient (Problem C — version string vs. binary hash); a silent toolchain change (same version, different binary) is detected; the regeneration is protected (Problem F).

**Expanded:**

- **P2.7a** — The lockfile pins the toolchain at the level P0.3 specifies (minimum: version string + binary hash).
- **P2.7b** — A version-string change requires regeneration; `--check` fails with `P2-REFUSAL-TOOLCHAIN-MISMATCH`.
- **P2.7c** — A binary-hash change with the same version string requires regeneration; `--check` fails with the same refusal. (This is the silent-drift test that Phase 0's lesson demands.)
- **P2.7d** — Regeneration after a toolchain change is a protected operation (Problem F): it requires authorization when the cone is unchanged, because the lockfile's pin is the trust anchor for the artifact.

---

## The gate — operational meaning of "Phase 2 closed"

Phase 2 closes when:

1. **The partial-receipt schema is specified** (Problem A): P0.3 decides how artifact fields are represented at P2 and populated at P3.
2. **The determinism enumeration is in P0.3** (Problem B): every source of non-determinism is named and suppressed by a canonicalization rule.
3. **The canonicalization is shared with P1.4** (Phase 1's Problem A): `cone_root_hash` at P2 equals `cone_root_hash` at P1.4 for the same manifest.
4. **The pin is sufficient** (Problem C): version string plus binary hash, with the host question decided.
5. **The bootstrap is specified** (Problem D): initial fetch command, cache location, content-addressing, verification.
6. **`--check` is five-state** (Problem E): match, stale, malformed, toolchain-mismatch, cache-mismatch — with distinct exit codes and refusal classes.
7. **Protection is named** (Problem F): the protected-operation interface is defined, even if Qortara implements it at P8.
8. **P2.1–P2.7 pass** on the expanded criteria above.

A Phase 2 that passes the seven stated criteria but has a one-axis determinism test, a version-string-only pin, a two-state `--check`, and no protection interface is **provisional**, not closed. The distinction matters because P3's build reads the lockfile as a receipt — and a lockfile that is a cache rather than a receipt is exactly what P3.3's declared-vs-actual comparison is supposed to catch.

---

## Failure taxonomy specific to Phase 2

| Failure | What it looks like | What it means | Countermeasure |
|---|---|---|---|
| **Partial receipt ambiguity** | P2 and P3 produce different lockfile shapes; P0.3 silent | The lockfile's meaning changes between phases without a spec | P0.3 decides optional-fields vs. separate-lockfile |
| **HashMap ordering** | Dependencies serialized in hash order | Non-deterministic across runs | Canonicalization spec: sorted by name, then hash, then source |
| **Timestamp in lockfile** | `generated_at: ...` | Non-deterministic on every run | Remove; the lockfile's hash is the timestamp |
| **Host in lockfile, unspecified** | `[host]` section present or absent, undecided | Cross-platform test is impossible or vacuous | P0.3 decides; P6 tests the chosen model |
| **Version-string-only pin** | `lean: 4.32.2` with no binary hash | Silent toolchain drift | Version + binary hash |
| **Offline claim untested** | "No network calls" asserted, not verified | First-run behavior is unknown | Network-isolated test environment |
| **Cache poisoning** | Cache keyed by name, content unverified | Attacker substitutes artifact under same name | Content-addressed keys; hash verification; typed refusal on mismatch |
| **Two-state `--check`** | Stale reported as malformed | CI sends developer to wrong file | Five-state `--check` with Phase 1's taxonomy |
| **Canonicalization divergence** | P2.4's hash ≠ P1.4's hash for same manifest | Lockfile certifies a declaration the validator does not see | Shared canonicalization spec; cross-phase consistency test |
| **Unprotected regeneration** | Anyone can regenerate after cone edit | Determinism without authority | Protected-operation interface; Qortara at P8 |
| **Permutation-only test** | P2.3 passes; duplicate/nesting/equivalence axes untested | Determinism claimed for one axis | Four-axis test suite |
| **Version-change test ambiguous** | P2.7 changes pin, regenerates, checks old lockfile | Tests the wrong lockfile | Test: change pin, don't regenerate, `--check` fails with toolchain-mismatch |

---

## What Phase 2 does not establish

The stated three:

1. **`artifact_blake3` matches a real built artifact** — P3's build; the lockfile at P2 has no artifact pin yet (Problem A).
2. **Dependency resolution handles all real-world dependency graphs** — P5's property tests; P2 tests the reference project and the permutation axis.
3. **Cross-platform reproducibility** — P6's cross-host test; P2's determinism is per-machine, per Problem C.

The expanded set:

4. **The canonicalization is correct for the intended equivalence** — P0.3's spec; P2 implements it, and a bug in the spec is not a bug in P2.
5. **The pin is sufficient to prevent silent drift** — Problem C; version + binary hash is the minimum, and "minimum" is not "sufficient" without the binary hash.
6. **The bootstrap is safe** — Problem D; the fetch command and cache verification are P2's interface, Qortara's or the package manager's implementation.
7. **Regeneration is authorized** — Problem F; determinism is P2's, protection is Qortara's, and P2 names the interface.
8. **The lockfile's `cone_root_hash` matches the kernel's actual cone** — P3.3's build check; P2.4 tests the hash's sensitivity to the declaration, not its agreement with the measurement.
9. **The lockfile is a receipt for the build** — P3's artifact pin; P2 produces the input half of the receipt, P3 produces the output half.

---

## "Closed" vs. "protected"

Phase 0 had "closed vs. witnessed." Phase 1 had "closed vs. closed and fuzzed." Phase 2 has **"closed vs. protected."**

- **Closed:** the lockfile is deterministic, schema-valid, canonicalized per the spec, and `--check` is five-state. Anyone can regenerate it.
- **Protected:** the lockfile is closed, *and* regeneration after a cone edit requires authorization, *and* the pin is sufficient to detect silent toolchain drift, *and* the cache is content-addressed and verified.

A Phase 2 that is closed but not protected is a lockfile that is a cache. It is reproducible, and it is not authoritative. The distinction matters because P3.3's declared-vs-actual comparison assumes the declared side is the one the governance structure approved — not the one the last editor happened to write. A closed-but-unprotected lockfile makes P3.3 compare the kernel against whatever was last regenerated, which is not the same thing.

The practical state for the user's case: P2 is likely closed (if the seven criteria pass) and likely unprotected (if Qortara's interface is not yet built). That is an honest state, and the gate should record it as `status: closed, protection: pending`. What would be dishonest is recording it as `closed` without the qualifier, because P3 and P4 will cite it as the declared side of the comparison.

---

## The one-sentence summary

> Phase 2 is the first phase that emits an artifact, and the lockfile is the declared side of every downstream comparison — so it is complete when determinism is a specified property with an enumerated threat model rather than a test that happens to pass, when the pin is a binary hash rather than a version string, when `--check` distinguishes stale from malformed from toolchain-mismatch, when the canonicalization is shared with P1.4's cone hash, and when regeneration is a protected operation rather than a free function — because a lockfile that is reproducible but not protected is a cache wearing a receipt's name.
