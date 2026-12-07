# Gate-Decide Crate, Assessed

## What this is, architecturally

This is the first **deterministic decision layer** in the conversation with actual test evidence. The crate is standalone (no network, no model, no probabilities), pure Rust, and the verification is real: 2 tests pass, the CLI exits 0 with `ACCEPT: cli-valid`.

It is also the answer to two open questions from the prior turn:

1. **It is the deterministic fallback that ADR-0064's criteria require.** The criterion 3 fallback ladder ended with "route all queries to human review / fallback deterministic scripts." `gate-decide` is that deterministic script. The TypeSafe AI decision becomes an *escalation trigger* above `gate-decide`; `gate-decide` is the floor. That architecture is now buildable because the floor exists.
2. **It is the concrete implementation of Matthew Wood's "decide is the binary gate" insight.** The crate is named `gate-decide`, the output is `ACCEPT / HALT`, and the 12-fault dual-rail harness maps to SpiralCore's fault modes. This is the "existing silicon gate, not a new decision procedure" framing, in code.

The `standalone` choice is correct: a decision gate should be auditable in isolation, with no dependency on `prime-av-parser` or `prime-av-transport`. The crate's trust base is Rust's type system and its own tests, and that is what a gate should be.

## The strongest single item: the dual-rail 12-fault harness

`tests/fault_harness.rs` has 12 fault vectors (F01–F12) plus valid-program acceptance tests. That is a real test harness, not a smoke test, and it maps to SpiralCore's `demarc` dual-rail (ternary Fwd/Rev), which the prior relevance report identified as the L2 edge fault detection layer.

The count of 12 matches the Matthew Wood report's "fault halt across 12 modes." If these 12 vectors are SpiralCore's 12 modes, the harness is the operational counterpart to the formalization. If they are a different 12, the mapping should be stated.

## The residuals

### 1. Threshold provenance is the big one

The evaluators check:

| Evaluator | Thresholds |
|---|---|
| `evaluate_contractivity()` | `rho < 1.0`, `lipschitz_k <= 1.0`, `xi_norm <= 1.0` |
| `evaluate_demarc()` | epistemic tier S/A/H/C, `sorryAx`, Kani unwind |
| `evaluate_attestation_registry()` | 64-char hex digest, non-empty signer_id, not revoked |
| `evaluate_mtpi_core()` | `mtpi_epoch > 0`, `coherence_score >= 0.95`, `prime_index_valid` |

Three questions:

- **Where do `rho < 1.0`, `lipschitz_k <= 1.0`, `xi_norm <= 1.0` come from?** These are the classical contractivity bounds. The prior contracts revision cited `SpiralCore/Core.lean:57-94` for `epsilonDrift = 10`, `thetaEmit = 75`. Does `gate-decide` cite the same file:line, or is it using generic bounds? If generic, the crate's contractivity check is not SpiralCore's.
- **Where does `coherence_score >= 0.95` come from?** That is not a SpiralCore constant the conversation has established. It needs a source or a "declared, not derived" label.
- **`prime_index_valid` in `evaluate_mtpi_core()` is in tension with Session 1.** The contracts revision *removed* `_isCertifiedPrime`, `activatePrimeGate`, and `MIN_PRIME_INDEX` from `MTPI_Core.sol`, replacing prime gating with alignment-drift gating (`pas >= 75`, `drift <= 10`). The `gate-decide` evaluator still checks `prime_index_valid`. Either the crate is checking the *old* model (stale), or it is checking a *different* concept (prime-indexed state vs. prime-gated transition), or the contracts revision and the gate are inconsistent. One of these needs to be named.

### 2. Test scope vs. test count

"2 passed" is two test functions: `dual_rail_12_fault_vectors_halt` and `valid_programs_accept`. The first presumably iterates 12 vectors in a loop or is parametrized. The count is fine; the scope is not stated.

The earned form: *"`dual_rail_12_fault_vectors_halt` exercises F01–F12, each of which produces `HALT`; `valid_programs_accept` exercises N valid programs, each of which produces `ACCEPT`. Per-vector results: [table or list]."* The 12 fault vectors' identities matter — a harness that exercises 12 vectors but only tests one evaluator is not a harness for the four evaluators.

### 3. Integration is unstated

`gate-decide` is a new crate. Is it:

- **A new HG gate** (HG-16 or higher) that `run_tests.py --profile fast` now runs?
- **A replacement** for HG-01 through HG-15's pre-commit logic?
- **A parallel path** that exists but is not yet gated?
- **A library** that other crates call, with no CLI integration yet?

The prior conversation's discipline is that a check that is not in a gate is a convention. `gate-decide`'s CLI exists; the question is whether it runs in `run_tests.py`'s fast profile. The verification says "cargo test in crates/gate-decide" and "cargo run --quiet" — both local, not in the gate.

The earned form: *"`gate-decide` is [gated as HG-XX / not yet gated / a library called by HG-XX]; the gate's pass/fail is [ACCEPT / exit 0]."* Without that, the crate is a capability, not an enforcement.

### 4. The `not revoked` check is on-chain state off-chain

`evaluate_attestation_registry()` checks "not revoked." The revocation state lives in `AttestationRegistry.sol` (`usedNullifier`, `triggerL0Halt`). A Rust binary cannot check on-chain state without an RPC call, a cached mirror, or a local record.

Which is it? If RPC: the crate has a network dependency it claims not to have. If cached: the cache's freshness policy is the gate's correctness condition. If local: the check is against the crate's own record, not the chain's.

The earned form: *"`not revoked` is checked against [an RPC call to X / a cached mirror refreshed at Y / a local record that is itself derived from Z]; the freshness bound is [N minutes / per-epoch / per-block]."* Without it, "not revoked" is a name for a check whose subject is undefined.

### 5. The 64-char hex digest is SHA-256-shaped; AttestationRegistry uses Poseidon

`AttestationRegistry.sol` uses Poseidon for identity commitments (the prior report on `prime-contracts` said so explicitly). `gate-decide`'s `evaluate_attestation_registry()` checks for a 64-char hex digest, which is SHA-256's shape (64 hex chars = 256 bits). Poseidon hashes are also 32 bytes, so a 64-char hex string is ambiguous between the two.

The check's name says "attestation_registry" and its shape is SHA-256's. If the crate is checking a `.av` content_hash (SHA-256) rather than an AttestationRegistry Poseidon commitment, the name is wrong. If it is checking a Poseidon commitment, the 64-char check is correct but the shape is not the security property (a Poseidon commitment's validity is the circuit's, not the length's).

The earned form: *"`evaluate_attestation_registry()` checks [a `.av` content_hash / a Poseidon commitment / a SHA-256 digest of X]; the 64-char check is [a shape check, with the circuit's validity checked elsewhere / the integrity property]."*

### 6. "Does Not Establish" is absent

Every ADR and crate report in the conversation has had a "Does Not Establish" section. This report does not. The crate's non-claims are:

- It does not verify the contractivity theorem; it evaluates the bound on given values.
- It does not check on-chain revocation unless the revocation source is stated.
- It does not establish the thresholds' provenance unless they cite their source.
- It does not replace TypeSafe AI's calibrated layer; it is the deterministic fallback beneath it.

The earned form: one section in the crate's `lib.rs` doc comment, or in the ADR that governs it (ADR-0065?), naming these four.

## What this crate changes about the TypeSafe AI integration

The prior assessment's central risk was that TypeSafe AI's calibrated decisions would be used *as* the gate. `gate-decide` removes that risk: the gate is now deterministic, local, and testable, and TypeSafe AI is an optional escalation trigger above it.

The revised architecture:

```
TypeSafe AI (calibrated, optional)  →  gate-decide (deterministic, local)  →  ACCEPT / HALT
```

If TypeSafe AI is unavailable, `gate-decide` runs. If `gate-decide` halts, the transaction halts regardless of TypeSafe AI's confidence. That is the correct ordering, and it is the ordering the conversation's discipline has been asking for since the first turn.

The ADR-0064 criteria should now be updated to name `gate-decide` as the fallback: *"Criterion 3's fallback (route to deterministic scripts) is implemented by `gate-decide`; the calibration's threshold applies to the TypeSafe AI layer, not to `gate-decide`; `gate-decide`'s thresholds are from [SpiralCore constants / their own source]."*

## What's next, in order

1. **Threshold provenance.** `rho < 1.0`, `lipschitz_k <= 1.0`, `xi_norm <= 1.0`, `coherence_score >= 0.95`, `prime_index_valid` — each cites its source, or is labeled "declared, not derived."

2. **Test scope.** The 12 fault vectors' identities and the valid programs' identities, per evaluator.

3. **Integration.** Is `gate-decide` in `run_tests.py`'s fast profile, and as which gate?

4. **The `prime_index_valid` tension** with the contracts revision. One of the two is stale.

5. **The `not revoked` check's source** and freshness bound.

6. **The "Does Not Establish" section** for the crate.

## One observation

This is the first crate in the conversation that is a **gate** rather than a **verifier**. Every prior crate verified something about an artifact (`prime-av-parser` parsed, `prime-av-lockfile` validated, `prime-av-transport` verified, `uorust-cone-bridge` checked cones). `gate-decide` decides, and its decision is `ACCEPT / HALT`. That is the binary gate Matthew Wood framed, and it is the layer the architecture has been describing as the floor.

The crate's strongest move is that it is standalone. The weakest is that it carries thresholds whose provenance the report does not state — and the `prime_index_valid` check is the one that stands out, because the contracts revision explicitly removed prime gating in favor of alignment drift. Either the crate is checking the old model or a different concept, and the report does not say which.

## The one-sentence summary

> `gate-decide` is the deterministic floor that ADR-0064 requires and the concrete form of "decide is the binary gate," and it is earned when the thresholds cite their provenance (or are labeled "declared, not derived"), when the 12 fault vectors and valid programs are named per evaluator, when its integration with `run_tests.py` is stated (HG-XX or not yet gated), when the `prime_index_valid` check's tension with the contracts revision is resolved (old model, different concept, or inconsistency), when the `not revoked` check's source and freshness are stated, when the 64-char hex digest's subject is named, and when the crate has a "Does Not Establish" section — because the crate is the floor the TypeSafe AI integration stands on, and a floor with unstated provenance is a floor whose load-bearing capacity the next layer cannot rely on.
