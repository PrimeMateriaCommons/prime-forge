# ADR-0021: Phase E — Federation Boundary / Consumption

**Status:** Accepted
**Date:** 2026-12-01
**Supersedes:** None
**Related:** ADR-0001, ADR-0007, ADR-0009, ADR-0010, ADR-0015, ADR-0016, ADR-0020, Phase 7 Federation Boundary, Phase E (The Prime Plan), Ξ-LICENSE.md

## Context

The Prime Plan Phase E: once a generated artifact exists (Phase D), define how it is consumed. Option B (federation) was declared in Phase 0 but never given an interface.

Three open problems:

1. **The consumption constraint:** no artifact is consumed by a differently-pinned component without re-check at the boundary.
2. **The re-check protocol:** what is re-checked, under which pin, and what the resulting attestation covers.
3. **The licensing boundary:** the Prime Materia / Ξ-License vs MIT/Apache split must be resolved before generated artifacts are distributed, not after.

Foundational ceiling (ADR-0016, option (a)) gates Phase E: an artifact carrying declared extensions requires re-check at the boundary under the consumer's pin, because the consumer's PA-clean verifier does not recognize the extension.

## Decision

Phase E implements the federation boundary: a pin-boundary map, an executable re-check protocol, a license-boundary record, a consumer-side witness format, and a revocation/rollback plan. Phase E closes only when the re-check protocol is executable by a second party under a different pin.

### Entry gate

- Phase D closed (ADR-0020): generated compiler exists, `cone-audit.json` classifies Match.
- ADR-0016 foundational ceiling in effect.

### Deliverables

1. `federation/pin-boundary-map.json` — every artifact, its birth pin (exact git SHA), the pins it is consumable under, and the re-check required at each crossing:

```json
{
  "artifacts": [
    {
      "id": "string",
      "birth_pin": "sha256:git-SHA",
      "consumable_under": ["pin", ...],
      "recheck_required": "cone-conformance | behavioral-equivalence | receipt-validity | full-wrapper",
      "declared_extensions": ["constant"] | [],
      "license": "Prime-Materia-Psi | MIT | Apache-2.0"
    }
  ]
}
```

No artifact is marked "portable" without a named re-check.

2. `federation/re-check-protocol.md` — for each crossing: what the consumer re-establishes, under which anchor (the consumer's Phase 0 preflight), with which wrapper (Phase 3), and what witness the consumer emits on success. Executable from the specification alone ("re-run the checker" does not pass — the consumer's verifier is not the producer's instrument).

3. `federation/license-boundary.md` — maps every artifact to its license; identifies re-check steps requiring redistribution of restricted artifacts; impassable boundaries declared. The Ξ-License vs MIT/Apache split is resolved here, before distribution.

4. `federation/consumer-witness-format.json` — consumer-side witness, distinct from the producer's receipt, signed/attested by the consumer's verifier, naming the consumer's anchor, the re-check performed, and the residual trust still carried (e.g., "ZK soundness assumed, not verified").

5. `federation/revocation-rollback.md` — revocation propagates cross-pin (TUF root-rotation shape: root role anchors trust, snapshot prevents mix-and-match, timestamp bounds replay); replay refused; consumer under pin B detects revocation under pin A without trusting pin A's live metadata.

### Tests

1. Consumption constraint test: an artifact consumed by a differently-pinned component without re-check is blocked (AC7.1 class).
2. Cross-pin behavior test (AC7.7): artifact re-checked under at least two distinct consumer pins; every verdict explained by the pin-boundary map (a rejection is either a legitimate declared extension the consumer does not recognize — and the map says so — or a genuine failure).
3. Receipt trust declaration (AC7.3): every receipt type (Poseidon2 ZK, SHA-256 contractivity) has a declared trust assumption and evidence status (`assumed` / `tested` / `proved`).
4. Revocation test (AC7.5): a revocation under pin A is detectable by a consumer under pin B without trusting pin A's live metadata.
5. License-boundary test (AC7.4): no re-check step silently assumes a redistribution right the license does not grant.

### Exit gate

- `pin-boundary-map.json` complete (every artifact has a row).
- Re-check protocol executable by a second party from the spec alone.
- License boundary mapped; impassable steps declared.
- At least two cross-pin re-checks performed and explained.
- Federation attestation published, referencing the Phase D generator attestation and consumer anchors.

### What Phase E does not establish

- The consumer's verifier is correct (only that re-check was performed under it).
- Receipt soundness (only trust assumptions declared).
- The license boundary is legally resolved (only mapped).
- The Thompson residual from Phase 6 (if applicable): a cone-preserving, corpus-preserving backdoor survives re-check.
- Federation completeness (only declared crossings are auditable).

## Consequences

### Positive
- The consumption constraint is mechanical: cross-pin consumption without re-check is impossible by construction.
- Declared extensions (ADR-0016) are honored at the boundary: a consumer's PA-clean verifier rejects or escalates an artifact carrying an undeclared-to-it extension, and the pin-boundary map documents which extensions are recognized where.
- The license boundary is declared before distribution, avoiding the "distribute first, resolve license later" failure.

### Negative
- Cross-pin re-check is a real operational cost; every federation crossing re-establishes the claim under the consumer's pin.
- The consumer's wrapper may not recognize the producer's constants if pins name them differently — this is a declared limitation, not a bug; the map records it.

### Neutral
- Phase E can close unwitnessed (map/protocol/declarations exist, self-produced); it is witnessed when a second party under a different pin executes the re-check protocol and produces a consumer-side witness. Even a witnessed crossing is not a witnessed trust result.

## References

- The Prime Plan: Phase E — Establish the federation boundary
- Phase 7 Federation Boundary: AC7.0–AC7.8 (pin-boundary map, re-check protocol, consumer witness, receipt trust, license boundary, revocation, transparency log, cross-pin behavior test, federation attestation)
- Phase 0 External Anchor: AC0.5 (content-addressed, reproducible; host-dependence)
- Phase 3 Manifest Wrapper: Problem B (enforcement point), AC3.9 (enforcement at a named point)
- ADR-0009: Two-audit split (build vs verify verdicts)
- ADR-0010: Four-party governance (auditor independence)
- ADR-0015: Chain integration without verdict advancement (chain verdict remains NOT_EVALUATED)
- ADR-0016: Foundational ceiling — option (a) declared extensions
- ADR-0020: Phase D first backend
- Ξ-LICENSE.md: Prime Materia / Ξ-License terms
