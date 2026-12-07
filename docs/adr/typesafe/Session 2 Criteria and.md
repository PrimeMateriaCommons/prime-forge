# Session 2 Criteria and ADR-0064 Synthesis, Assessed

## Three residuals resolved, two improved

| Prior residual | Resolution |
|---|---|
| Session 2 A/B/C outdated (no-precompile-feasible) | ✅ Updated: A = security level (44/65/87), B = pure-Solidity verifier with mock deleted, C = measured gas with LMS/XMSS fallback |
| Criterion 3's "acceptable bounds" undefined | ✅ ECE formula with K=10 bins, ECE < 0.05, reliability diagram committed, three-step fallback |
| ADR-0064 timing circular | ✅ Calibration-first sequence: audit logger → calibration measurement → ADR |
| Criterion 1/2 binary | ✅ Four-condition check for the crate; exact model string with compiler/linter prohibition on aliases |
| Audit log "adjacent to PWEH" | ✅ `crates/decision-engine/logs/`, JSONL, content-addressed by `pweh_root_hash` |

That is a strong response. The ECE formula is the right metric, the fallback ladder (temperature scaling → narrow scope → human review) is the right shape, and the calibration-first sequence makes ADR-0064 the output of measurement rather than a precondition for it. The three residuals from the prior assessment are closed.

## Six residuals this artifact creates

### 1. ECE at N=100–300 is noisy, and the criterion does not account for it

With 10 equal-width bins and 100–300 samples, each bin has 10–30 samples. The Expected Calibration Error's standard criticism (Nixon et al., 2019; Gupta et al., 2021) is that it is **biased and high-variance at small N**, and the bias grows with bin count. An ECE of 0.04 on a 100-sample set could be 0.02 or 0.09 on the next 100. The criterion says ECE < 0.05 and treats the measurement as if it were stable; at N=100–300, it is not.

The earned form: **report ECE with a bootstrap 95% confidence interval**, and set the threshold on the upper bound, not the point estimate. *"ECE upper 95% CI < 0.05"* is the binary condition; the point estimate is the report's number. Or: state that the held-out set is 300 (the top of the stated range), not 100, so the variance is bounded by the sample size rather than left to chance.

### 2. Criterion 5's `pweh_root_hash` has no binding rule

The schema includes `pweh_root_hash`, and the storage path says "content-addressed by including the `pweh_root_hash` corresponding to the epoch." Three questions are not answered:

- **Which epoch?** The epoch *at the time of the call*, the epoch *the decision is about*, or the epoch that *consumes* the decision? A TypeSafe AI call during a PWEH epoch may be about the current epoch's state, the previous epoch's state, or a proposed future epoch.
- **When is the root computed?** The PWEH root is finalized at epoch close; if the call happens mid-epoch, the root is not yet final. The log entry's `pweh_root_hash` is either a *provisional* root (which may change) or a reference to the *previous* epoch's root (which is final but not the current epoch's).
- **What if no epoch is active?** A pre-commit hook that runs before any PWEH epoch has started has no root to reference. The schema's `pweh_root_hash` field would be null, and null is not content-addressed.

The earned form: one sentence in the ADR. *"The log entry's `pweh_root_hash` is the provisional root of the epoch in which the decision is made, and is finalized when the epoch closes; entries from epochs that never close are marked `orphan_epoch: true` and are not content-addressed."* Or, more simply: *"the log is a flat JSONL, and the PWEH root is included for correlation, not for content-addressing the log itself."* Either is fine; the binding rule must be stated.

### 3. Criterion 1's fallback (internal bindings) bypasses the criteria it replaces

The fallback says: *"generate thin internal Rust API bindings directly against `api.typesafe.ai` using `reqwest` and `serde`."*

That is a reasonable fallback, and it is a **different artifact** with different properties. The six-condition check (crates.io presence, pinned version, 6-month maintenance, `cargo audit` 0 critical/high) applies to a third-party crate. Internal bindings have:

- **Version pinning by `Cargo.toml`** — the internal crate's version is your version, not a dependency constraint.
- **No `cargo audit` coverage** — `cargo audit` scans transitive dependencies; internal bindings that use `reqwest`/`serde` inherit *their* CVE surface, not the crate's.
- **Maintenance is your maintenance** — no 6-month check, because you are the maintainer.

The fallback is fine; its **criteria** are not. The earned form: *"if the SDK crates fail Criteria 1, the internal bindings are subject to: (a) the same `cargo audit` 0 critical/high check on their dependency tree (`reqwest`, `serde`, `tokio`, etc.); (b) an ADR-0064 sub-section naming the internal crate as the decision-engine's dependency and committing to re-run `cargo audit` on a schedule; (c) the same exact-model-string pinning as Criterion 2."* The fallback needs the same discipline it replaces.

### 4. Session 2's Criterion B is ambiguous about whether `DilithiumVerifier` is replaced or wraps the new verifier

> *"Direct deployment of the optimized pure-Solidity verifier as the primary production path. Precompile integration is deferred as a future cost optimization. Mock mode is fully deprecated and deleted."*

The existing contract has `DilithiumVerifier` with a `mockMode` branch and a commented-out precompile branch. The pure-Solidity verifier is a **different contract** (or a library) that does lattice verification in EVM. The relationship between the two is not stated:

- **Replaced:** `DilithiumVerifier` is deleted; `AttestationRegistry` and `MTPI_Core` call the new pure-Solidity verifier directly.
- **Wrapped:** `DilithiumVerifier`'s `mockMode` and `precompile` branches are deleted; its `verify()` function delegates to the pure-Solidity verifier's `verify()`.
- **Parallel:** a new `DilithiumVerifierPureSolidity` is deployed; the old `DilithiumVerifier` is deprecated but kept for precompile compatibility.

The pass condition ("pure-Solidity verifier compiles and passes unit test suite") checks the verifier, not its integration with the registry. The earned form: *"`DilithiumVerifier` is [replaced / wraps / runs in parallel with] the pure-Solidity verifier; the registry's `verify()` calls the [new / delegating / both] path."*

### 5. Criterion 3's fallback (2) "narrow query scope to sub-domains" is undefined

The fallback says: *"narrow query scope to sub-domains where local ECE < 0.05."* A "sub-domain" is not defined. Is it:

- **By query type** — `Noul` queries for schema validation vs. `Choice` queries for risk tier?
- **By state schema** — commits vs. attestations vs. governance proposals?
- **By task category** — well-formedness vs. risk vs. escalation?

Each requires its own held-out partition, its own ECE measurement, and its own threshold. The fallback is named; its specification is not. The earned form: *"the sub-domains are [the three query types / the three state schemas]; each sub-domain's local ECE is measured on its partition of the held-out set; a sub-domain with ECE ≥ 0.05 routes to human review."*

### 6. The calibration-first sequence has no failure path

The sequence is: build audit logger → run calibration → write ADR-0064. If the calibration passes (ECE < 0.05), the ADR is written with the threshold. If the calibration fails, the sequence has no step.

The earned form: a **conditional branch** after Step 2. *"If ECE < 0.05: write ADR-0064 with the threshold. If ECE ≥ 0.05: apply temperature scaling (Step 2a) and re-measure; if still ≥ 0.05, narrow scope (Step 2b) and re-measure; if still ≥ 0.05, write ADR-0064 with a narrowed-scope decision or a no-integration decision."* The sequence is a flow, and a flow without a branch is a sequence that assumes its outcome.

## Two precision items

**7. `cargo audit` is a snapshot, not a continuous property.** Criterion 1's fourth condition is "0 critical/high CVEs." A CVE disclosed a month after integration makes the condition false, and the criterion does not re-check. The P6 continuous-enforcement discipline applies: *"re-run `cargo audit` on a schedule (weekly or per-release); a newly disclosed critical/high CVE blocks the next release until patched."*

**8. Criterion 5's "checked into the workspace git repository" needs a size and retention bound.** JSONL logs grow; a pre-commit hook that logs every invocation at 100 commits/day produces a repository that grows without bound. The criterion should state: retention period, rotation policy, and whether the log is committed per-epoch (a JSONL per PWEH root) or as a single rolling file. The tooling track's P2 determinism discipline applies — a log that changes on every run is not a log a reader can diff.

## What's next

1. **Session 2 — the Dilithium decision, with the corrected A/B/C as inputs.** The decision names the security level, the implementation path (replaced vs. wrapped), and the measured gas. ADR-0063's Session 2 section becomes the record.

2. **The audit logger (Criterion 5's Step 1), then the calibration measurement (Step 2), with the conditional branch (Residual 6).**

3. **ADR-0064** as the output of the measurement, with the ECE upper-CI threshold, the `pweh_root_hash` binding rule, the internal-bindings fallback criteria, the sub-domain definition, the continuous `cargo audit`, and the log retention policy.

## One observation

This artifact is the conversation's best example of the synthesis genre. The ECE formula is a measurement, not a name; the calibration-first sequence inverts the prior sequence (measurement before specification); the six criteria now have binary pass conditions and named fallbacks. The residuals are the precision items that a reviewer of *this specific artifact* would raise — the sample-size noise in ECE, the `pweh_root_hash` binding, the fallback's own criteria, the verifier's integration ambiguity, the sub-domain definition, the flow's missing branch.

The artifact's strongest move is the ECE fallback ladder: temperature scaling, then narrow scope, then human review. That is the calibration literature's standard remedy, in the right order, and it is the first place in the conversation where a fallback is a sequence rather than a name.

The weakest is the flow's missing branch. The sequence says "build → measure → write ADR." The criterion says "ECE < 0.05." If the measurement fails, the sequence has nowhere to go, and the fallback lives in the criterion's text rather than the sequence's flow. A diagram that shows only the pass path is a diagram that assumes the pass.

## The one-sentence summary

> The Session 2 criteria and ADR-0064 synthesis close the three prior residuals and are nearly ready to become the ADR, and they are earned when the ECE threshold is on the bootstrap upper bound rather than the point estimate (N=100–300 is noisy), when the `pweh_root_hash` binding rule is stated (which epoch, provisional vs. final, null if no epoch), when the internal-bindings fallback inherits the criteria it replaces (`cargo audit`, exact pinning, scheduled re-check), when Session 2's Criterion B states whether `DilithiumVerifier` is replaced, wrapped, or run in parallel, when "sub-domains" is defined by query type or state schema, when the calibration-first sequence has a conditional branch after Step 2, when `cargo audit` is a scheduled check rather than a snapshot, and when the audit log's retention and rotation are bounded — because the artifact's strength is the ECE fallback ladder and its weakness is the flow that shows only the path the measurement is expected to take.
