# T1–T5 Formal Audit Plan & T6 Readiness Gate — Template Cone-Carrier

**Status:** Authoritative audit plan (advisory functional suite; T6 governance gate blocks code changes)  
**Scope:** `template/` milestones T1–T5 and T6 auditor-independence readiness under `ΞNFORCEMENT/`  
**Date:** 2026-11-27  
**Pattern:** Mirrors `SUBSYSTEMS/kuramoto-protocol-r3` (`run_tests.py` + `reports/` + GHA)  
**Gate policy:** Advisory by default. `run_audit.py --strict` exits nonzero on any functional FAIL **or** a closed T6 governance gate.

---

## 1. Purpose

Establish one repeatable, machine-readable audit boundary for the five template milestones, plus a separate governance gate for T6. The harness distinguishes what was **tested** from what was **proved**, and keeps external sign-off separate from internal self-attestation. It does not repair findings: remediation belongs to the template maintainer and must be restated as a theorem, test, or external artifact in the authoring source.

An internal `EXTERNAL-AUDITOR-EXECUTION-LOG.md` is evidence that a claim was written. It is **not** evidence that an external principal executed or signed it. Self-identifying as the external auditor in prose or chat is also not sign-off: the role becomes auditable only when a named principal, an externally published key, and a detached signature are bound to the statement.

---

## 2. Milestone obligations under audit

| Milestone | Normative source | Obligation | Harness surface |
|---|---|---|---|
| **T1** | `template/README.md` §“Minimal Activation”, `tests/test_t1_minimal_activation.py` | P11 machine-parseable managed cone; fail-closed refusal; P6 read-only README; P9 removal of multi-artifact writes; P10 superseded lock; P5 kernel disjointness | `AUD-T1-01`…`AUD-T1-03` |
| **T2** | `template/cone_carrier.py`, `tests/test_t2_cone_carrier.py`, `TEMPLATE-PLAN.md` §T2 | Root-hash parameterization; deterministic canonical hashing; typed `T1-REFUSAL-CONE-VIOLATION`; per-module atomicity; Class-C conservative scan | `AUD-T2-01`…`AUD-T2-03` |
| **T3** | `docs/T3-SCOPE-SPECIFICATION.md`, `docs/ARTIFACT-3-COVERAGE-ARGUMENT.md`, `evidence/T3-COMPLETION-REPORT.md`, `model/ConeModel.lean`, `tests/test_t3_artifact3_correspondence.py` | Kernel-grounded model theorem; class-tested correspondence; Class-C completeness; manifest integrity; status consistency | `AUD-T3-01`…`AUD-T3-10` |
| **T4** | `tests/test_t4_gate3_split.py`, `tests/test_t4_ledger_migration.py` | Gate 3 dual-track split; handwritten/template paths; ledger schema v2 backward compatibility | `AUD-T4-01`, `AUD-T4-02` |
| **T5** | `tests/test_t5_composition_rule.py`, `template/cone_carrier.py` | Named set-union composition: commutative, associative, flat-hashed, fail-closed | `AUD-T5-01` |
| **T6 readiness** | `docs/T6-AUDITOR-INDEPENDENCE-CRITERIA.md`, `reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md`, `evidence/external-t6-attestation.json` | External, signed A1–A4 ratification by a principal outside the audited tree; independently published criteria and empty-set hashes; preservation of `NOT_EVALUATED` | `T6-GATE-L1`…`T6-GATE-L3` |

---

## 3. Check matrix

| ID | Check | Severity | Expected on healthy tree |
|---|---|---|---|
| `AUD-T1-01` | Toolchain pin vs `lean --version` | high | PASS |
| `AUD-T1-02` | T1 acceptance suite (P11/P6/P9/P10/P5) | high | PASS |
| `AUD-T1-03` | Fail-closed typed refusal on missing/malformed/unsupported cone | high | PASS |
| `AUD-T2-01` | T2 acceptance suite | high | PASS |
| `AUD-T2-02` | Canonical hash determinism and order independence | high | PASS |
| `AUD-T2-03` | Typed refusal + zero-write atomicity under empty admitted cone | high | PASS |
| `AUD-T3-01` | Lean model compiles under pinned toolchain; no `sorry` | high | PASS |
| `AUD-T3-02` | Completion-report theorem names exist in `ConeModel.lean` | critical | PASS |
| `AUD-T3-03` | Artifact 1 is kernel-grounded (`#print axioms` / kernel dependency binding) | critical | PASS |
| `AUD-T3-04` | Artifact 3 evidence JSON is byte-reproducible from harness | medium | PASS |
| `AUD-T3-05` | Artifact 3 compares Lean model output, not hardcoded expectations | critical | PASS |
| `AUD-T3-06` | Class-C gate rejects all out-of-model elaboration constructs | critical | PASS |
| `AUD-T3-07` | No `verified` module whose kernel cone exceeds admitted cone | critical | PASS |
| `AUD-T3-08` | Stdlib manifest is content-addressed, not the empty-set sentinel | high | PASS |
| `AUD-T3-09` | Plan and completion report agree on T3/P2 status | medium | PASS |
| `AUD-T3-10` | Spec/code alignment for resolved local imports and typed refusals | medium | PASS |
| `AUD-T4-01` | Gate 3 dual-track split acceptance suite | high | PASS |
| `AUD-T4-02` | Ledger schema v2 migration/backward compatibility suite | high | PASS |
| `AUD-T5-01` | Named set-union composition acceptance suite | high | PASS |
| `T6-GATE-L1` | Detached signature from an external principal with externally published identity/key | blocking | OPEN |
| `T6-GATE-L2` | External principal publishes criteria-file and empty-set hashes after log commit | blocking | OPEN |
| `T6-GATE-L3` | `NOT_EVALUATED` preserved; internal self-ratification rejected | blocking | OPEN |

The first 19 rows are functional suites. The last three are governance levers and are reported separately, so a 19/19 technical run does not imply T6 closure.

---

## 4. Harness and report contract

- **Runner:** `ΞNFORCEMENT/run_audit.py`
- **Convenience wrapper:** `ΞNFORCEMENT/run-audit.sh`
- **Machine ledger:** `reports/audit_report_latest.json` plus timestamped copy
- **Human report:** `reports/AUDIT_REPORT_LATEST.md` plus timestamped copy
- **Dedicated T6 gate:** `reports/T6-READINESS-GATE_LATEST.md`
- **Logs:** `reports/logs/<SUITE-ID>.log`
- **Exit codes:** `0` advisory (default); with `--strict`, `1` when any suite FAILs or the T6 gate is CLOSED.

The report records `observed`, `claim`, and `remediation` per functional finding. “Proved” is reserved for Lean kernel output; “tested” is reserved for harness vectors; “signed” is reserved for an externally verifiable principal. Runtime observations are never promoted to proofs or to external sign-off.

---

## 5. CI/CD wiring

1. **Nested source:** `ΞNFORCEMENT/.github/workflows/t1-t3-audit.yml` — canonical pipeline definition in the subsystem.
2. **Root activation:** `/run/media/multiplic/AGI/.github/workflows/t1-t3-audit.yml` — dispatcher GitHub actually executes; checks out the monorepo, sets Python 3.11 and the pinned Lean toolchain, runs `run_audit.py`, uploads `reports/`, and publishes the report plus the T6 gate to `$GITHUB_STEP_SUMMARY`.
3. **Current policy:** advisory. CI stays green while findings and the closed T6 gate are visible. Switch the root workflow to `python3 run_audit.py --strict` only when the T6 gate is OPEN and functional suites are clean.

---

## 6. Immutability and safety rules

- The runner never edits `template/model/`, `template/docs/`, `template/evidence/`, or generated policy files.
- Artifact-3 reproduction runs on a temporary copy of `template/`, so the committed evidence JSON is never rewritten by an audit.
- No axiom, theorem, or test is deleted or weakened to make a suite pass.
- An in-tree log, attestation block, or self-asserted PASS never flips constitutional state or opens T6 code.
- Findings are reported against the bytes on disk; the harness does not propose silent repairs.

---

## 7. Current baseline (2026-11-27)

Functional audit suite: **19/19 PASS**, **0 FAIL**, **0 WARN**, **0 critical failures** across T1–T5.

Governance state: **`NOT_EVALUATED`** (immutable).  
T6 code gate: **`CLOSED`**.

`reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md` records digests and declares A1–A4 PASS, but the sign-off and all witness data are produced and stored inside the audited tree. No named external principal, externally published key, detached signature, or independently published hash pair exists. The log therefore cannot satisfy the T6 precondition.

---

## 8. T6 external sign-off requirements

The fail-closed checker reads `evidence/external-t6-attestation.json`. Until that file exists with all required fields and a verifiable signature, `T6-GATE-L1`…`L3` fail and T6 code remains closed.

### Required manifest fields

```json
{
  "principal": "name or organization of the external party",
  "principal_identity_source": "https://...",
  "public_key_source": "https://...",
  "key_fingerprint": "HEX FINGERPRINT",
  "signature_path": "evidence/external-t6-attestation.sig",
  "statement_path": "evidence/external-t6-attestation.statement",
  "statement_sha256": "sha256 of the statement bytes",
  "criteria_sha256": "sha256 of docs/T6-AUDITOR-INDEPENDENCE-CRITERIA.md",
  "empty_set_sha256": "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "external_url": "https://... public post or signed note",
  "timestamp": "ISO-8601, after the auditor log commit",
  "log_commit_sha": "commit hash of EXTERNAL-AUDITOR-EXECUTION-LOG.md",
  "log_commit_timestamp": "ISO-8601 commit time"
}
```

### Verification rules

- `principal_identity_source`, `public_key_source`, and `external_url` must be `https://` URLs outside this repository.
- `gpg --verify <signature_path> <statement_path>` must succeed and the signer fingerprint must match `key_fingerprint`.
- `criteria_sha256` must equal the byte digest of `docs/T6-AUDITOR-INDEPENDENCE-CRITERIA.md`.
- `empty_set_sha256` must equal the canonical empty-set digest.
- `timestamp` must be later than the commit timestamp of `reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md`.
- `NOT_EVALUATED` must remain present in all constitutional files listed by the harness.
- Any in-tree phrase declaring the T6 precondition satisfied is recorded as `INTERNAL_LOG_SELF_RATIFICATION` and is a finding, not evidence.

---

## 9. Committing the harness

The enclosing repository's `.git/info/exclude` ignores `/prismagi/`, so nested subsystem files are not shown by plain `git add`. Force-add them when committing the audit wiring:

```bash
cd /run/media/multiplic/AGI
git add -f \
  .github/workflows/t1-t3-audit.yml \
  prismagi/mount/ΞNFORCEMENT/run_audit.py \
  prismagi/mount/ΞNFORCEMENT/run-audit.sh \
  prismagi/mount/ΞNFORCEMENT/docs/T1-T3-FORMAL-AUDIT-PLAN.md \
  prismagi/mount/ΞNFORCEMENT/.github/workflows/t1-t3-audit.yml \
  prismagi/mount/ΞNFORCEMENT/reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md
```

Generated audit reports are uploaded by CI as artifacts and need not be committed. The external auditor log **must** be committed because Lever 2 compares the attestation timestamp against that log's commit time. The external attestation manifest, statement, and detached signature, when produced, **must** be committed under `evidence/`.
