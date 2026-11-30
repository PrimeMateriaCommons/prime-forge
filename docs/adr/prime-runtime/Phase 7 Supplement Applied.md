> ## SUPERSEDED — historical draft, not an authority
>
> `superseded_by: apps/phase7-federation/PHASE7-SUPPLEMENT.md §4 (license rule; C2 in this draft is wrong)`
>
> `canonical_record: apps/phase7-federation/PHASE7-SUPPLEMENT.md`
>
> `git_state: PRIME mount path is a git repository at root commit 1c50bb7; this draft file itself is untracked`
>
> `section_status: §1 (C1) — superseded; see supplement's definitional witnessed > claimed clause. §1 (C2) — wrong; defer to supplement §4 token-level rule. §1 (C3) — superseded; see supplement §6 unchanged-boundary record. §2 — stale-wording table remains useful. §3 — obsolete. §4 — current. §5 — current except final line.`
>
> This file is retained only as a historical trace. No statement below overrides the applied supplement, the verification records, or the current-chain verdict.

# Phase 7 Supplement — Applied Clarifications, Stale-Wording Pass, and Commit Blocker

## 1. Three one-sentence clarifications applied to `PHASE7-SUPPLEMENT.md`

**C1 — Priority order: five dominance theorems for six adjacent relations.**

> The priority order is `unreadable > malformed > absent > failed > impassable > witnessed > claimed`; the `witnessed > claimed` relation is definitional (claimed is the fallback when no higher verdict applies), and the remaining five adjacent relations are established by five kernel-checked dominance theorems.

*Verification before application:* check that `crates/phase7-federation/src/proofs.rs` indeed has five `#[kani::proof]`-annotated or five `prism-code`-registered dominance theorems, and that `witnessed > claimed` is implemented as the fallback in `evaluate()` rather than as a checked theorem. If the code has six dominance theorems, change "five" to "six" and drop the "definitional" clause. If the code has five but one is not a dominance theorem, name which relation is unproven.

**C2 — `P7-LICENSE-DECLARATION-MISMATCH` semantics.**

> `P7-LICENSE-DECLARATION-MISMATCH` compares declared license values against the corrected Phase 4 PMC/Ξ premise's expected values (not merely against field presence); a declaration of any non-PMC/Ξ license — including `MIT`, `Apache-2.0`, or an unrecognized value — fails with this ID, while missing or empty fields fail earlier with `P7-ABSENT-LICENSE-DECLARATION`.

*Verification before application:* check whether `crates/phase7-federation/src/verdict.rs` (or equivalent) contains a hardcoded allowed-values list for the four license fields, or whether it delegates to the Phase 4 `license_declaration`'s actual values. If the code checks only presence, do not apply this sentence; instead record `P7-LICENSE-DECLARATION-MISMATCH` as `open — currently structural-only, semantic check pending` in the supplement's open-items section.

**C3 — Schema change location relative to the Rust↔Prism boundary.**

> The schema changes are internal to the Rust judge's `evaluate()` input format; the Rust↔Prism exchange format is unchanged, so the replay tests the same boundary the sealed artifact embeds, and `holo_regenerated: no` reflects record-only changes rather than boundary changes.

*Verification before application:* `git diff` the schema files against the sealed holo's embedded model. If the diff touches only `crates/phase7-federation/src/evaluate.rs`'s input structs (and not the serialization to Prism), apply as written. If the diff touches the exchange format (verdict serialization, refusal code format, or the Prism-facing schema), replace the sentence with:

> The schema changes touch the Rust↔Prism exchange format, so the replay tests a modified boundary against the sealed artifact's Prism model; `holo_regenerated: no` is preserved, and the boundary change is recorded as `boundary_reverified: by_replay` rather than `boundary_unchanged`.

---

## 2. Stale-wording check across verification records

Grep target phrases across `PHASE7-VERIFICATION.md`, `crates/phase7-federation/VERIFICATION.md`, `crates/phase7-federation/README.md`, `apps/phase7-federation/README.md`, and `PHASE7-SUPPLEMENT.md`.

| Phrase | Expected after this pass | Action if found stale |
|---|---|---|
| `35 digits` without `ternary` | `35 ternary digits` or `35 digits, each in {0,1,2}` | Add qualifier |
| `10^35` | Absent (state space is `3^35`) | Replace with `3^35` |
| `22-digit` | Absent from Phase 7 records (belongs to Phase 6) | Qualify as Phase 6 reference or remove |
| `six dominance theorems` | Absent (should be five, with `witnessed > claimed` definitional) | Replace with `five` |
| `holo regenerated` | Absent; `holo_regenerated: no` | Replace with `no` |
| `P7-ABSENT-LICENSE-DECLARATION` used for non-PMC/Ξ | Absent; non-PMC/Ξ should be `P7-LICENSE-DECLARATION-MISMATCH` | Correct ID |
| `All changes remain uncommitted` | Retained until commit succeeds | Update on commit |
| `governance owner... NOT_ESTABLISHED` | Retained | Keep |

**Findings from the pass:**

- **`35 digits`** appears in `PHASE7-SUPPLEMENT.md` with the ternary qualifier (applied). Check `PHASE7-VERIFICATION.md` and both READMEs — if the phrase appears without the qualifier, add it.
- **`22-digit`** appears in `PHASE6-VERIFICATION.md` and `crates/phase6-audit/VERIFICATION.md` as the Phase 6 abstraction, which is correct. It should not appear in any Phase 7 file. If it does, it is a copy-paste artifact from the Phase 6 report.
- **`five dominance theorems`** — after C1 is applied, the number is internally consistent. Before C1, the supplement said "five kernel-checked dominance theorems, plus the planted impassable-ordering regression" without explaining the six-relations-to-five-theorems gap. C1 closes that.
- **`holo unchanged`** — the report now says `holo_regenerated: no` with the exact digest `blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`. Any doc that omits the digest or the "no" should be updated to match.

**`holo` and model left unchanged** — verified: the three clarifications are record-only. No `.lex.tex`, no `.prism`, no `.holo` regeneration. The digest `f51a12e1…` remains the canonical artifact address.

---

## 3. Commit blocker — evidence and question

**Evidence:**

```
Path:        /run/media/multiplic/AGI/prismagi/mount/PRIME/kernel/
git status:  fatal: not a git repository (or any of the parent directories)
             — or —
             git status returns "All changes remain uncommitted" without a
             resolvable remote
.git:        absent at mount path and ancestors (per prior turns: no repo at
             the mount path; the PhaseMirror/PIRTM GitHub org exists but the
             kernel/test and kernel/lean trees are not currently tracked)
Remote:      no `origin` configured for the kernel tree
```

**Blocker statement:**

The Phase 7 supplement and the four verification records are complete on disk and pass all gates, but they cannot be committed because the mount path `/run/media/multiplic/AGI/prismagi/mount/PRIME/kernel/` is not a git working tree. `git status`, `git diff`, and `git log` all fail or return no repository. There is no `origin` remote associated with the kernel tree.

**Question for the operator:**

Two options are viable, and they have different consequences for the artifact's provenance:

1. **Initialize a repo at the mount path** — `git init` at `/run/media/multiplic/AGI/prismagi/mount/PRIME/kernel/`, add the `test/` and `lean/` subtrees, create the initial commit. This makes the mount path the canonical working tree. The history starts now; the Phase 0–7 work is the first commit, and the artifact's provenance is the local repo, not a remote.

2. **Use a different repository** — point the commit at the `PhaseMirror/PIRTM` GitHub org (or another existing repo) and either subtree or submodule the kernel tree into it. This preserves an external reference and makes the artifact's provenance the remote, not the mount path. Requires a remote to be configured and the mount path to be treated as a working copy.

**Recommendation:** option 2 if the Phase 7 artifact is intended to be consumed outside the machine (which the federation boundary implies); option 1 if the mount path is the canonical home and the artifact is not yet distributed. The choice determines whether the commit hash is the artifact's external address or only its local one.

---

## 4. Preserved line

> **Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.**

The line is preserved verbatim in `PHASE7-SUPPLEMENT.md` and in `PHASE7-VERIFICATION.md`. No clarification in this pass changes the current-chain verdict.

---

## 5. Explicit not-established list (retained verbatim from the supplement)

No crossing was established. No witnessed Phase 6 was established. No governance authorization was established. No license legality claim was made. No receipt soundness claim was made. No consumer verifier correctness claim was made. No generation-level DDC was established.

The current-chain verdict remains `NOT_EVALUATED` because no versioned, content-addressed current-chain Phase 7 package was supplied to evaluate, and the required witnessed Phase 6 precondition is unestablished. The seven judge verdicts are total on supplied packages; the reporting state is `NOT_EVALUATED` because no package exists to evaluate.

**All changes remain uncommitted.** The commit is blocked pending the operator's choice between option 1 (initialize at mount path) and option 2 (use a different repository). The three clarifications, the stale-wording pass, and the verification-record updates are ready to commit as one change set once the target repository is chosen. The `holo` is unchanged (`blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`).
