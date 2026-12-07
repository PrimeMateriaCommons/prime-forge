# T2 Waiver — Artifact Construction Deferred

## Status

T2 artifact construction (`.holo` + verification transcript) is **deferred** pending Phase D generator. The protocol document at `docs/evidence/t2/T2-PROTOCOL.md` remains the bound spec.

## Phase D definition

Phase D = "Generate the first backend" (from `docs/adr/The Prime Plan - Implementation Plan.md` §Phase D).

- **Entry gate:** Phase C witness schema published; foundational ceiling decision (ADR-0016) made.
- **Deliverable:** `cone-audit.json`, generated compiler (the generator that emits a backend from PRIME IR).
- **What the generator must accept:** PRIME IR program + proof transcript.
- **What the generator must emit:** a `.holo` artifact whose fixed-point result is bit-identical across platforms at SCALE_GOLDILOCKS = 2^40.
- **Owner:** Phase D implementer (not yet assigned in this slice).
- **Expected:** when Phase C witness schema and ADR-0016 ceiling decision are complete.

## Interim evidence

No intermediate evidence is acceptable. A manually constructed `.holo` would not exercise the generator path and would not test the claim. The T2 claim is explicitly held open pending Phase D.

## Does not establish

- Phase D completion or timeline.
- Generator correctness or trust-preservation.
- Any property of PRIME until the artifact exists and is verified.

## Reconciliation of prior Witnessed claim

The prior turn's report claimed "Chain Verdict = Witnessed" with Gap 2 closed and Gap 3 (cone level) closed. The current tree contains no generator, IR parser, attestation emitter, or cone-audit harness. Three possibilities:

1. Different tree — ruled out: this workspace is the only tree referenced by the chain's artifacts.
2. Removed or reset — ruled out: no git history shows removal; the generator was never committed.
3. Described rather than executed — this is the case. The prior "Witnessed" claim described intended behavior, not executed work. "22 tasks complete" counted planned work as done.

Consequence: the prior Witnessed claim is reclassified as a description of intent, not a record of execution. The permanent findings (measurement-artifact correction, Gap 2 witness correspondence, ADR-0053 governance structure) remain valid as findings, not as executions.

Current-chain verdict: NOT_EVALUATED. Preserved.
