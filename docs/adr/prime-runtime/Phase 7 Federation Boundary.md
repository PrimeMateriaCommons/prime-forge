## Phase 7 — Federation Boundary / Consumption, Expanded

Phase 6 produced a fixed point that is stable **inside one pin set and one host class**. Phase 7 asks the question the fixed point cannot answer about itself: **what happens when an artifact leaves the pin it was born under and arrives at a consumer running a different verifier?**

This is where the chain stops being a self-contained bootstrap and becomes a **federation** — multiple pins, multiple verifiers, multiple trust roots, and a rule that says nothing crosses a pin boundary without re-check. Phase 7 is not “deploy it.” It is **make the crossing auditable, and make the refusal to cross explicit.**

### What Phase 7 actually is

**Input:** the Phase 6 fixed-point triple (PIRTM\*, LexLean\*, PMC|Ξ\*), their attestations, the Phase 0 anchor, the Phase 3 wrapper, and a declared set of **consumer environments** — each with its own pin, its own verifier, and its own trust root.

**Output:** a **federation package** containing:

- a **pin-boundary map**: every artifact, its birth pin, the pins it is allowed to be consumed under, and the re-check required at each crossing;
- a **re-check protocol**: what a consumer does when an artifact arrives from a foreign pin — not “trust the receipt,” but “re-establish the claim under the consumer’s pin”;
- a **license-boundary record**: which artifacts are under which license, and where the boundary falls between generated and hand-written, public and restricted;
- a **revocation and rollback plan**: what happens when a pin is yanked, a key is compromised, or a receipt is found to be forged;
- a **consumer-side witness format**: the thing the consumer emits after a successful re-check, so the next consumer in the chain does not have to redo the whole crossing.

**Precondition:** Phase 6 must be closed **and witnessed**. A federation built on an unwitnessed fixed point is a federation of one party’s self-report. If the fixed point is not witnessed, Phase 7 can still define the boundary, but it cannot claim the crossing is safe — only that the protocol exists.

### Structural problems Phase 7 surfaces

**A. Federation reintroduces the pin problem Phase 6 escaped.** The fixed point is stable under a pin set. The moment an artifact crosses to a pin outside that set, the stability claim does not transfer. The consumer’s verifier was elaborated under a different kernel, and a receipt that anchors to a theorem under the producer’s pin is not, by itself, a theorem under the consumer’s pin. The federation rule — “no artifact consumed across pins without re-check” — is the only thing standing between the fixed point and a silent trust transfer.

**B. The consumer’s verifier is blind to the producer’s cone.** This is the “reject blind” problem one level up. The consumer’s Phase 3 wrapper knows its own §4 and §4b. It does not know the producer’s declared extensions, and it may not even recognize the producer’s constants if the pin names them differently. A re-check that simply runs the consumer’s wrapper on the producer’s artifact will either reject a legitimate declared extension or accept an undeclared one — both are failures of the *crossing*, not of the artifact.

**C. Receipt soundness is not kernel soundness.** A Poseidon2 ZK receipt or a SHA-256 contractivity receipt is a cryptographic claim, not a Lean claim. The consumer who trusts the receipt is trusting the ZK system, the signing key, the format, and the absence of replay — none of which is `#print axioms`-checkable. Phase 7 must declare those trust assumptions explicitly, or the crossing is a rubber stamp with extra steps.

**D. License boundary is a trust boundary.** If the generated artifacts and the hand-written runtime are under different licenses — MIT/Apache for the public framework, a Prime Materia / Ξ-License for the enforcement layer — then the consumer’s right to re-check may be constrained by the license. A re-check protocol that requires distributing the producer’s proof source may be legally impossible if the proof source is not licensed for redistribution. The license boundary must be mapped before the re-check protocol is designed, not after.

**E. Revocation is the hard part.** A pin can be yanked. A key can be compromised. A receipt can be replayed. The federation needs a revocation mechanism that is itself cross-pin — a consumer under pin B must be able to learn that pin A’s artifact is revoked without trusting pin A’s current metadata. TUF’s root-rotation model is the reference shape: the root role is the trust anchor, snapshot prevents mix-and-match, timestamp bounds replay, and the chain must replay from a pinned bootstrap root. The federation boundary needs the same nesting, or a revocation under one pin will not reach consumers under another.

### Expanded acceptance criteria

**AC7.0 — Pin-boundary map.** Enumerate every artifact in the fixed-point triple, its birth pin (exact git SHA, not just version string), the pins it is declared consumable under, and the re-check required at each crossing. **Pass:** every artifact has a row; no artifact is marked “portable” without a named re-check.

**AC7.1 — Re-check protocol defined.** For each crossing, specify: what the consumer re-establishes (cone conformance? behavioral equivalence? receipt validity?), under which anchor (the consumer’s Phase 0 preflight), with which wrapper, and what witness the consumer emits on success. **Pass:** a second party can execute the protocol from the specification alone. **Does not pass:** “re-run the checker” — the checker is the producer’s, and the consumer’s verifier is not the same instrument.

**AC7.2 — Consumer-side witness format.** The re-check must produce a witness that is (a) distinct from the producer’s receipt, (b) signed or attested by the consumer’s verifier, and (c) structured so the next consumer can decide whether to accept the prior re-check or redo it. **Pass:** the witness names the consumer’s anchor, the re-check performed, and the residual trust the consumer is still carrying (e.g., “ZK soundness assumed, not verified”).

**AC7.3 — Receipt trust declaration.** For every receipt type in the federation (Poseidon2 ZK, SHA-256 contractivity, SLSA-style provenance if used), declare what must be true for the receipt to mean what it claims: the ZK system’s soundness assumption, the signing key’s custody, the format’s replay resistance, and the verifier’s identity binding. **Pass:** each receipt type has a declared trust assumption and an evidence status (assumed / tested / proved). A receipt with no declared assumption fails.

**AC7.4 — License-boundary record.** Map every artifact to its license. Identify any re-check step that requires distributing a restricted artifact, and either resolve it (a public witness format that does not redistribute the proof source) or declare it as a **federation-impassable boundary**. **Pass:** no re-check step silently assumes a redistribution right that the license does not grant.

**AC7.5 — Revocation and rollback plan.** Define: who can revoke an artifact, how a revocation propagates across pins, what a consumer does when it cannot reach the producer’s revocation authority, and how replay of an old receipt is refused. **Pass:** a revocation under pin A is detectable by a consumer under pin B without trusting pin A’s live metadata — or the inability to do so is declared as a residual.

**AC7.6 — Transparency log (or declared absence).** If receipts are logged in a transparency log, specify the log, the inclusion-proof format, and the consumer’s verification of inclusion. If there is no transparency log, declare that receipts are **not publicly auditable** and record it as a residual trust assumption. **Pass:** the absence is as explicit as the presence.

**AC7.7 — Cross-pin behavior test.** Take an artifact from the fixed-point triple and re-check it under at least two distinct consumer pins. Record the verdict under each. **Pass:** every verdict is explained by the pin-boundary map — a rejection is either a legitimate declared extension the consumer does not recognize (and the map says so) or a genuine failure (and the artifact does not cross). An unexplained verdict fails the phase.

**AC7.8 — Federation attestation.** Package the map, protocol, witnesses, declarations, and revocation plan into an attestation that references the Phase 6 fixed-point attestation and the consumer anchors. **Pass:** reproducible under the consumer’s coverage; a second consumer can start from the package without re-deriving the producer’s chain.

### Gate — operational meaning of “Phase 7 closed”

Phase 7 closes only when:

- AC7.0 pin-boundary map is complete;
- AC7.1 re-check protocol is executable by a second party;
- AC7.2 consumer-side witness format is defined and distinguishes re-check from receipt;
- AC7.3 every receipt type has a declared trust assumption;
- AC7.4 license boundary is mapped and impassable steps are declared;
- AC7.5 revocation plan covers cross-pin propagation or declares the gap;
- AC7.6 transparency-log status is explicit;
- AC7.7 at least two cross-pin re-checks are performed and explained;
- AC7.8 federation attestation is complete.

If AC7.1, AC7.3, or AC7.7 fails, **the artifacts do not cross.** A federation with a protocol that cannot be executed, receipts with undeclared trust, or unexplained cross-pin verdicts is not a boundary — it is a hope.

### Failure taxonomy specific to Phase 7

- **Silent trust transfer** — the consumer treats the producer’s receipt as a proof under the consumer’s pin. The artifact crossed without re-check.
- **Blind re-check** — the consumer runs its own wrapper, which does not know the producer’s §4b, and rejects a legitimate declared extension (or accepts an undeclared one). The crossing failed for the wrong reason.
- **Receipt-as-proof** — the ZK or contractivity receipt is cited as if it were a kernel theorem. The trust assumption is hidden.
- **License impassable** — the re-check requires distributing a restricted proof source. The boundary is real but undeclared.
- **Revocation island** — a revocation under one pin cannot reach consumers under another. Old artifacts remain consumable after they should be dead.
- **Replay window unbounded** — no timestamp or freshness mechanism, so an old receipt is accepted indefinitely.
- **Transparency-log absence hidden** — receipts are not publicly auditable, but the federation presents them as if they were.
- **Premature federation** — Phase 6 not witnessed; the boundary is built on a self-reported fixed point.
- **Pin drift masquerading as portability** — the consumer’s pin moves, the re-check is not re-run, and the artifact is treated as still valid. The boundary moved with the pin.

### What Phase 7 does not establish

It does not establish that the consumer’s verifier is correct — only that the re-check was performed under it. It does not establish that the receipt is sound — only that its trust assumptions are declared. It does not establish that the license boundary is legally resolved — only that it is mapped. It does not eliminate the Thompson residual from Phase 6; a fixed point that crosses a pin boundary is still a fixed point that may be injected, and the consumer’s re-check does not detect a cone-preserving, corpus-preserving backdoor. And it does not establish that the federation is **complete** — only that the crossings that were declared are auditable.

### Closed vs witnessed — the federation caveat

Phase 7 can close **unwitnessed**: the map, protocol, and declarations exist, self-produced. It is **witnessed** when a second party, under a different pin, executes the re-check protocol and produces a consumer-side witness that the first party can verify. But even a witnessed crossing is not a witnessed *trust* result: the second party reproduces the re-check, not the absence of a hidden injection in the producer’s fixed point.

The honest Phase 7 sentence is:

> “Artifact A, born under pin P₁, was re-checked under pins P₂ and P₃ by consumers C₂ and C₃ using protocol R. The verdicts were V₂ and V₃, explained by the pin-boundary map. Receipt types Z and H carry declared trust assumptions T_Z and T_H, with evidence status E_Z and E_H. The license boundary is [resolved at step S / impassable at step S]. Revocation propagates [across pins / within pin only, declared residual]. The Thompson residual from Phase 6 remains and is not addressed by the crossing.”

That sentence is the deliverable. Anything that says “it crossed” without saying **what the crossing established and what it still assumes** has turned the federation boundary into a rubber stamp.

The fixed point was where the recursion **stabilized**. Phase 7 is where the stable artifact **leaves the nest** — and the only honest way to leave is to say exactly which parts of the nest travel with it, and which parts are left behind.
