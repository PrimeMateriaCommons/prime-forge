# Phase 1 — Measure PIRTM v1's Cone, Expanded

## What Phase 1 is actually measuring

Phase 0 measured the *environment*: which constants the pin exposes, under which names, in what shapes. Phase 1 measures a *codebase*: which of those constants PIRTM v1's proof core actually depends on, per theorem.

The difference matters. Phase 0's answer is one set of cones, recorded once, frozen. Phase 1's answer is a *map* — every Lean theorem PIRTM v1 claims as part of its trust story gets its own cone, and the map is the deliverable. There is no single "PIRTM cone." There is a cone per theorem, plus an outside-scope register for everything that is not a Lean theorem at all.

So Phase 1 has two deliverables, and they are unequal in importance:

- **The cone map** — mechanical, per-theorem, auditable against the anchor.
- **The outside-scope register** — the declaration of what PIRTM enforces that the Lean cone does not cover. This is the deliverable that has never been produced, and it is the one the architecture has been quietly deferring.

The cone map is the easy part. The register is where Phase 1 either succeeds or reveals that the runtime's trust story is mostly undeclared.

---

## The two structural problems Phase 1 surfaces immediately

### Problem A — The pin mismatch

Phase 0's anchor is pinned to 4.32.2. PIRTM v1's proof core is on 4.33.0-rc2. **You cannot run the 4.32.2 preflight against a 4.33.0-rc2 codebase** — the constants may have moved (the 4.35 release note about `native_decide` already demonstrates the naming convention is not stable across pins).

So Phase 1 has three options, and it must pick one *before* measuring:

1. **Re-pin PIRTM v1 to 4.32.2.** Then the anchor applies directly. But re-pinning a codebase is a change to the codebase, and a re-pinned PIRTM is not v1 — it is a variant. The cone you measure is the variant's cone, not v1's.
2. **Run a second preflight under 4.33.0-rc2.** This creates a second anchor. It is legitimate — it is the federation boundary doing exactly what Option B said it would — but it means Phase 0's "external anchor" is only external to the 4.32.2 layer, and Phase 1 introduces a parallel anchor. The two anchors must be kept distinct, with their own attestations, or they will silently drift into each other.
3. **Measure v1 under its own pin without a preflight.** This is the worst option: it measures cones against a toolchain whose constants were never preflighted, so a cone that contains an unknown constant cannot be distinguished from a cone that contains a known one under a different name.

**The choice is a Phase 1 decision, not a Phase 0 one.** Phase 0 could not anticipate it because it did not know PIRTM's pin. But it is a decision, and the rest of Phase 1's acceptance depends on which one was made. The first line of the Phase 1 record should be: `anchor_used: <attestation hash> | <second-preflight hash> | <none>`, and `<none>` is a finding, not a pass.

### Problem B — The ordering question

The user says PIRTM was compiled through LexLean × PrismPM. That is Phase 2. **If Phase 2 ran before Phase 1, the staircase was climbed from the wrong end.** The parent's cone was never measured before the child was generated, which means the child cannot be audited for preservation against a known parent.

This is recoverable but not trivially. If PIRTM v1's source still exists as a standalone artifact, Phase 1 can be run *now*, against the parent, and the preservation audit (AC2.2) can be performed retrospectively. If PIRTM v1 no longer exists — if it was overwritten by the LexLean-compiled version — then the parent is gone, and the preservation claim has no baseline. The chain would then be measuring a codebase against itself.

**The first question Phase 1 asks is not "what is the cone?" It is "does the parent exist as an independently checkable artifact?"** If yes, Phase 1 proceeds. If no, Phase 1's first finding is that the chain's first step cannot be audited, and the response is to reconstruct v1 from its git history or to declare the chain as starting at v2 with an unmeasured parent.

---

## Per-criterion expansion

### AC1.1 — Cone for each PIRTM v1 theorem, verbatim

**Proves:** the cones exist as output, per theorem, against a named anchor.

**Does not prove:** the theorem set is complete. "Each PIRTM v1 theorem" is an enumeration problem — which theorems count? The proof core, the Sentinel Gate theorems, the WardMonitor theorems, the receipt-anchoring theorems, the CRDT convergence proofs, the Lyapunov stability proofs. A codebase can have dozens. The enumeration should be by *purpose*, not by *file*: every theorem that plays a role in the trust story gets a row, and every theorem that does not play a role is noted as excluded with a reason.

**Spoofing risk:** enumerating the theorems that happen to have clean cones and calling that "PIRTM's cone." The countermeasure is a manifest of PIRTM theorems — a list of `{theorem, purpose, cone}` rows — reviewed for completeness before the cones are measured. The list is the artifact; the cones fill it in.

**Residual:** theorems defined inside the PIRTM codebase but not exported as public API may not be enumerated, and may still be load-bearing. There is no mechanical way to enumerate "all theorems that matter." This is a judgment call, and it should be recorded as one.

### AC1.2 — PIRTM-side extensions declared in a PIRTM §4b

**Proves:** the PIRTM codebase has a declared trust policy, separate from the policy layer's.

**Does not prove:** the declaration is minimal. Same problem as the policy layer's §4b — a declaration of `[Classical.choice, propext, Quot.sound]` for every theorem is vacuous. The PIRTM §4b must distinguish:

- **Necessary extensions** — the theorem cannot be stated or proved without the constant. (E.g., the spectral norm's max-over-finite-set may require `propext` to reason about equality of rationals.)
- **Inherited extensions** — the constant is present because the glossary imports pull it in, even if the theorem doesn't use it. These are candidates for removal by tightening the glossary, not for permanent declaration.
- **Accidental extensions** — the constant is present because the theorem was stated in a way that happens to require it, but a different statement would not. These are candidates for rewriting the theorem, not for declaration.

A §4b that lists constants without this three-way classification is a registry, not a policy. The classification is what makes it a policy.

**Residual:** the classification requires reading the proofs. It is not mechanical. A declaration that is unclassified should be flagged as `declared_unclassified` and not counted as `gate3_partial` — it is a weaker state.

### AC1.3 — Unknowns escalated

**Proves:** the anchor's unknown-detection works when applied to a real codebase.

**Does not prove:** the codebase has no unknowns the anchor does not name. If the PIRTM codebase uses a constant that the 4.32.2 preflight did not probe — because the probe set is incomplete — that constant will be either (a) matched as unknown and escalated, or (b) not present in the 4.32.2 anchor because it only exists in 4.33.0-rc2. In case (b), the unknown-detection fails silently.

**This is a specific instance of Problem A.** If the anchor is a 4.32.2 preflight applied to a 4.33.0-rc2 codebase, an unknown constant that is unique to 4.33.0-rc2 may be invisible — the scan is looking for the 4.32.2 set, and the 4.33.0-rc2 constant is neither matched nor escalated. The countermeasure is to run the unknown-detection against a second anchor (the 4.33.0-rc2 preflight) before concluding the codebase is clean.

**Spoofing risk:** declaring the codebase clean because the scan produced no unknowns, when the scan could not have produced unknowns it did not know to look for.

### AC1.4 — Outside-scope register

**Proves:** the non-Lean-checkable parts of the runtime are listed, not hidden.

**This is the deliverable that matters most.** PIRTM's enforcement story has three layers that are not Lean theorems:

| Component | What it enforces | Why it isn't a Lean cone |
|---|---|---|
| `pirtmd` daemon | WebSocket service, polling loop, agent MCP | Process behavior; Tokio runtime; no Lean theorem about the daemon itself |
| WardMonitor | Kill-on-drift (Lyapunov tripwire) | Polling logic; kill timing; false-positive rate; the kill *happens*, not the theorem |
| Receipt emitter | Poseidon2 ZK + SHA-256 contractivity receipts | Cryptographic claims; signing keys; format soundness |

Plus, depending on how PIRTM v1 was built:

| Component | What it enforces | Why it isn't a Lean cone |
|---|---|---|
| `spectral.rs` evaluator | Exact-rational evaluation of \(\|G\|_1\) | Rust code; the *theorem* about the norm is Lean, but the *evaluator* implements it — refinement gap, not a cone |
| `PosRat` arithmetic | Exact rational construction | If generated, it is Lean-checkable; if hand-written, it is a refinement gap |

The register must, for each outside-scope component:

1. **Name** the component and its enforcement role.
2. **State** what trust property the consumer must assume for the component to mean what it claims. (E.g., "WardMonitor will detect drift within N polling intervals"; "the ZK system is sound against a poly-time adversary"; "the receipt's signing key has not been compromised.")
3. **State** what evidence exists for that trust property. If none exists, say so.
4. **Classify** the trust property as *assumed* (no evidence, trust is declared) or *evidenced* (some test or audit exists, however partial).

The register is not a Lean artifact. It is a **declaration** — the runtime analogue of §4b. Its purpose is to make the runtime's trust story as legible as the policy layer's cone.

**The register is Phase 1's real output.** A codebase that produces a clean cone map but an empty or vague outside-scope register has only measured the easy part. The runtime's actual trust is in the register.

**Spoofing risk:** listing the components without stating what trust property the consumer must assume. "The daemon is outside scope" is a name, not a declaration. The declaration is: "the consumer assumes the daemon is available and the polling interval is \(\leq T\); if the daemon dies, drift is undetected until the next restart."

---

## The gate — operational meaning of "closed"

Phase 1 closes when:

- **The parent exists and is measurable.** PIRTM v1 is an independently checkable artifact, not an overwritten state.
- **The anchor is named.** The Phase 1 record specifies which anchor measured the codebase, and if the anchor is not the Phase 0 attestation, a second anchor exists with its own attestation.
- **The theorem manifest exists and is reviewed.** Not "all theorems" — the theorems that play a role in the trust story, enumerated by purpose, with exclusions noted.
- **The cone map is filled in.** Per theorem: verbatim cone, declared extension (if any), unknown status (if any).
- **The PIRTM §4b exists and is classified.** Each extension is categorized as necessary, inherited, or accidental.
- **The outside-scope register exists with trust declarations, not just names.** Each component has a stated trust assumption and an evidence status (`assumed` vs `evidenced`).

## Failure taxonomy specific to Phase 1

1. **Parent missing.** PIRTM v1 was overwritten by the LexLean-compiled version. The chain's first step cannot be audited retrospectively. *(Countermeasure: reconstruct from git history, or declare the chain starts at v2 with an unmeasured parent and record that as a permanent finding.)*
2. **Anchor mismatch.** Phase 0's 4.32.2 preflight applied to a 4.33.0-rc2 codebase, with the mismatch unrecorded. *(Countermeasure: the first field of the Phase 1 record is `anchor_used`. If it isn't the Phase 0 attestation, a second anchor is required.)*
3. **Theorem-set cherry-picking.** The cone map includes the clean theorems and excludes the ones with unknowns. *(Countermeasure: manifest reviewed for completeness before cones are measured.)*
4. **§4b registry-as-policy.** Declarations are listed but not classified as necessary/inherited/accidental. *(Countermeasure: `declared_unclassified` is a distinct state, weaker than `gate3_partial`.)*
5. **Outside-scope name-only register.** The daemon/monitor/receipt are named but their trust properties are not stated. *(Countermeasure: each row must state the trust assumption and the evidence status.)*
6. **Clean cone, silent runtime.** The cone map is empty and the register is empty — the codebase has Lean theorems that pass, and enforcement machinery that isn't Lean-checkable and isn't declared. This is the worst failure mode, because it looks like success.

## What Phase 1 does not establish

- **That the runtime is sound.** It establishes what the runtime *claims* and what the Lean layer of that claim depends on. The daemon, monitor, and receipt remain declared, not measured.
- **That the evaluator implements the theorem.** The refinement gap (`spectral.rs` vs the Lean norm theorem) is outside the cone. Phase 1 should list it in the register, not close it.
- **That the pin mismatch is benign.** If Phase 1 uses a 4.33.0-rc2 anchor, the results are for 4.33.0-rc2; they do not transfer to 4.32.2 without re-checking.
- **That the chain is auditable.** Phase 1 measures the parent. The preservation audit (AC2.2) is Phase 2.

## "Closed" vs "witnessed"

Phase 1 can close — the artifacts exist, the register is populated, the gate passes — without being *witnessed* in the sense Phase 0 was left unwitnessed. Three states are possible, and they should be distinguished:

- **Closed and witnessed:** cone map and register both exist, and at least one external party has reproduced the cone map.
- **Closed, unwitnessed:** cone map and register exist, self-produced. This is the likely state for the first Phase 1.
- **Closed with open register:** cone map is clean, but the register contains `assumed` (no evidence) rows for the daemon, monitor, or receipt. This is *the expected state* for PIRTM v1, because those components were never Lean-audited, and the register is where their absence of evidence is recorded.

**A Phase 1 that produces a clean cone map and a register with no `assumed` rows is suspicious, not successful.** Every runtime that enforces a non-Lean property has at least one assumed trust property. The register should be non-empty on `assumed` rows. An empty register means the outside-scope components were not examined, not that they don't exist.

This is the inversion of the usual "clean is good" intuition, and it is the one Phase 1 most needs to carry forward: **a clean cone map is necessary; a populated register is the actual evidence that Phase 1 did its job.**
