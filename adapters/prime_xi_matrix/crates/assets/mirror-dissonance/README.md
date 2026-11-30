# mirror-dissonance

Mirror Dissonance Oracle. Runs the protocol in PM-AGENT-004 against repository
artifacts and emits a dissonance report.

## Invocation

```
mirror-dissonance --mode pull_request --artifacts-dir <dir> --output report.json
```

| Flag | Meaning |
| :--- | :--- |
| `--mode` | `pull_request`, `merge_group`, `schedule`, `drift_detection`, `incident_response` |
| `--artifacts-dir` | Directory of repository artifacts to examine. Recognised files, each optional: `diffs.txt`, `branch-protection.json`, `manifest.json`, `baseline.json`, `dissonance-report.schema.json`, and any `*.yml` / `*.yaml` as workflows. |
| `--allow-no-artifacts` | Permit a run with no artifacts to finish as `warn` rather than `block`. Off by default. |
| `--dry-run` | Soften every `block` to `warn`. |
| `--pretty` | Indented JSON. |
| `--output` | Write to a file instead of stdout. An unwritable path exits `64`, not a panic. |
| `--schema` | Print the report schema and exit. |

> **The README used to say `--print-schema` and the flag is `--schema`.** The
> documented name did not exist, so following the documentation produced a clap
> usage error — which, before ADR-PM-AGENT-022 §3.3, exited `2`, the code this
> file reserves for a policy `BLOCK`. A reader could not tell a documentation bug
> from a finding against their repository. Both are corrected: the flag name is
> authoritative, and a usage error now exits `64`.

`--mode` accepts exactly five values — `pull_request`, `merge_group`, `schedule`,
`drift_detection`, `incident_response` — and rejects anything else with `64`. It
was an unconstrained `String`, so a typo reached the report as a mode the
protocol has no rule for, and every rule evaluated as though the event were a
`pull_request`. A wrong question asked confidently is worse than a refusal.

`--nonce-env` names the environment variable holding the redaction nonce. The
default is `MIRROR_DISSONANCE_NONCE`.

## Exit codes

These are a **stable contract**, intended for CI gate configuration and the
merge-group controller. Numbers are not to be renumbered. Adding a code is
permitted; repurposing one requires a deprecation path and a major version
change. The normative definition is `exit_codes` in the library; this table is
a restatement of it for operators.

> **A caller, and what it is.** No crate in the workspace depends on this
> library. **CI invokes the binary** — the `mirror` job in
> `.github/workflows/phase-mirror-verification.yml`, added by
> ADR-PM-AGENT-022 — which is the first caller this contract was written in
> anticipation of. The two facts are separate and the claim register keeps them
> separate: no workspace member *depends* on `mirror-dissonance` (a Cargo edge,
> which is what claim C-002's check reads), and CI *invokes* the binary (a
> subprocess). Other packages in the tree named `mirror-dissonance` are
> unrelated and do not read these codes. The fine-grained `no_evidence` and
> `allow_no_artifacts` fields remain human-facing diagnostics read from the
> report after a failure.

| Code | Name | Meaning |
| ---: | :--- | :--- |
| 0 | `PASS` | Repository satisfies the protocol. Merge may proceed. |
| 1 | `WARN` | A finding exists below the blocking threshold, or a run was explicitly permitted to examine nothing. Merge proceeds. |
| 2 | `BLOCK` | A finding meets the blocking threshold, **or** the oracle could not examine the repository at all. Merge must not proceed. |
| 64 | `USAGE` | The oracle could not reach a decision at all: bad invocation, malformed input, or a missing or invalid redaction nonce. |

Two properties a caller may rely on:

- **Only `0` means success.** A caller that does not know the taxonomy is still
  correct treating every non-zero code as "do not merge".
- **`2` and `64` never collide.** A genuine policy block and an operational
  failure are always distinguishable, so a misconfigured runner is not reported
  as a repository finding and vice versa.

## Running with no evidence

A run with no artifacts evaluates no rules, because every rule takes its
absent-input branch. That is not the same as evaluating rules and finding
nothing, and the report does not conflate them:

- `machine_decision.metadata.no_evidence` is `true`
- `machine_decision.degraded` is `true` and `meta.degraded` is
  `"no_artifacts_supplied"`
- the outcome is `block`, not `pass`

This is a deliberate asymmetry. `warn` exits 1, which many gate policies treat
as non-blocking, so `warn` would leave a gate free to certify a repository that
was never examined. The costs are not equal: a blocked pull request from a
misconfigured runner is noticed and fixed in minutes, while a silent
certification persists.

Pass `--allow-no-artifacts` for bootstrap, local smoke checks, or a schedule
mode with no drift to detect. It is an operator assertion, recorded in the
report as `allow_no_artifacts`, so a later reader can distinguish a sanctioned
empty run from an unconfigured one. It permits `warn`; it never permits `pass`.

## Redaction

The redaction nonce is required. A missing or too-short nonce is fatal with
exit `64`: a redaction boundary that cannot be established does not degrade to
"no secrets were found", it refuses. Exported reports never carry the nonce,
its MAC, `__brand`, `__mac`, or `__nonce_version`.
