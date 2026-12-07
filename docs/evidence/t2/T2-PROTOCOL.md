# T2 — Decisive Domain Demonstration Protocol

## Guarantee selected

Fixed-point determinism: bit-identical result across platforms at SCALE_GOLDILOCKS = 2^40.

## Artifact

One `.holo` file: `t2-determinism.holo` (to be produced from a single PRIME IR program compiled by the generator).

## Verification protocol

- Input: the `.holo` artifact + its source PRIME IR program hash.
- Procedure: a third party runs `prime-verify` (or equivalent) on the artifact.
- Expected output: `VERIFIED` with the fixed-point result hash.
- Time bound: under 5 minutes on commodity hardware.
- Reproducibility: byte-identical `.holo` on re-run under same `{wrapper_version, host, input_hashes}`.

## Comparison table

| Language | Property provided | Property NOT provided |
|----------|-------------------|----------------------|
| C | manual fixed-point via integer arithmetic | compile-time contractivity guarantee |
| .NET | decimal arithmetic | bit-identical cross-platform result |
| Node | BigInt | deterministic float reduction |
| Ruby | BigDecimal | compile-time cone audit |
| PRIME | fixed-point determinism at 2^40 + cone audit + attestation | — |

## Does not establish

- The comparison is illustrative, not a formal proof of language incapability.
- The artifact is a single data point, not a suite.

## Phase D generator contract (addendum)

### Input schema

One PRIME IR program using fixed-point arithmetic at `SCALE_GOLDILOCKS = 2^40`. Accepted as a file path. No other formats.

### Output schema

One `.holo` artifact containing:
- compiled result (bit-identical across runs)
- attestation (source hash, generator version, host assumptions)
- cone-audit data (per T2 protocol requirements)

### Determinism rule

- Same IR + same host assumptions → byte-identical `.holo` on repeated runs.
- Same IR evaluated on any supported backend implementing the host-assumption manifest → bit-identical result.

### CLI surface

`prime-gen --ir <path> --out <path.holo>` — emits exactly one `.holo`. No other output formats.

### Out of scope

Full Phase D toolchain, multi-language bridges, release packaging, registration. Those remain later residuals.

### Gate

No T2 "artifact construction" claim until this contract document exists and is referenced by the T2 protocol. (Satisfied: this addendum.)
