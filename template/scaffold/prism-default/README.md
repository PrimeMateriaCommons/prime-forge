# UOR Prism template

The starting point for every Prism application: a repository whose every claim
is registered, specified as a scenario, and proved by Lean's kernel, all
checked by one command that runs in its own process.

```sh
npx prism-code@latest init my-app
cd my-app
npx prism-code check
npx prism-code build
```

`init` writes this template from the copy `prism-code` carries, each file
admitted by its BLAKE3 label, so it reads nothing from the network. `check` and
`build` need no container, toolchain, workflow or server.

A Prism application is modeled in [LexLean](https://github.com/UOR-Foundation/LexLean),
proved by Lean's kernel, and built by [`prism-code`](https://www.npmjs.com/package/prism-code)
into a holo: one content-addressed archive that holds the model, the
WebAssembly guest, its view and its acceptance vectors. Anyone can check a holo
before it runs, offline, with `prism-code verify`.

## What you get

| Feature | What it means |
| --- | --- |
| **One command** | `prism-code check` is the acceptance boundary, the same on every machine. `prism-code build` also writes the app and replays every acceptance vector. |
| **Claims you can audit** | `model/` registers every claim with an honesty level, and `CONFORMANCE.md` is generated from it. A claim without a scenario, or a `build` claim whose theorems Lean does not prove, fails `check`. |
| **Proof, not tests** | A `build` claim names the theorems of the model that prove it. `check` refuses the claim unless Lean's kernel proved each, within its declared axioms, in that same run. |
| **Typed refusals** | A registered failure names the exact refusal it answers, and `build` refuses it unless an acceptance vector answered with that refusal is replayed. |
| **A bound policy** | `template.lock` binds the universal policy files by BLAKE3 label, and `check` refuses one that changed. |

## The template is a Prism application

`app/` is the **template contract checker**. A repository built from this
template inherits universal policy files it must never edit. For each of the
three that `template.lock` binds, the checker takes the locked label and the
label actually on disk, and answers `conformant` or names every file that
drifted.

What makes it Prism and not a script: Lean proves the verdict is right.

```
theorem conformant_decides : conformant observation = true ↔ Conformant observation
theorem accepts_exactly_a_request : accepts length = true ↔ length = 192
```

`Conformant` says every observed label equals its locked label. The first
claim is registered as `TC-01`; the second, `TC-02`, is its refusal: any request
that is not three pins answers `invalid request`, which `build` replays on four
such requests. Both are specified in `features/suites/contract.feature`. Keep
them as a worked example, or replace `app/src/Contract.lex.tex` with your own
model and the rows of `model/ids.toml` with your own claims.

## Everyday commands

| Command | What it does |
| --- | --- |
| `prism-code check` | Checks the model, has Lean's kernel prove every theorem, and enforces R1 to R6 over the registers, the scenarios and `template.lock`. |
| `prism-code build` | Regenerates `CONFORMANCE.md` from `model/`, runs `check`, then writes the app under `app/.prism/build` and replays every acceptance vector. |
| `prism-code verify` | Checks a built app again: its archive, its world and its vectors. |

## For coding agents

[AGENTS.md](AGENTS.md) holds the rules R1 to R6 and the required order of work.
Read it first. Every refusal `check` reports names the rule it enforces.
`init` also writes the Prism skill into `.claude/skills/prism` and
`.agents/skills/prism`.

Repositories generated from this template are already Qortara-initialized; do
not re-append managed sections; keep `.qortara/` journals empty here. The kit
these files came from is pinned in
[docs/qortara-template-pin.json](docs/qortara-template-pin.json).

## Repository layout

| Path | Owner | Purpose |
| --- | --- | --- |
| `app/` | project | The Prism application: its LexLean model, the Foundation library it imports, and its project files. |
| `model/` | project | The claim, authority and ledger registers: the single source of every claim (R1). |
| `features/suites/` | project | One Gherkin scenario per registered ID (R3). |
| `CONFORMANCE.md` | generated | Written by `prism-code build`, never by hand. |
| `AGENTS.md`, `VERIFICATION.md`, `template-contract.json`, `template.lock` | universal policy | Bound by `template.lock`. Changes arrive only as a template release. |

## Minimal Activation & Cone Boundary Specification (Milestone T1 / P11)

Activation of a project governed by or initialized from this template requires only two user-authored surfaces:
1. Placement of project source/claims into the corresponding folder structure (`model/`, `app/`, `features/`).
2. Inclusion of the normative managed activation section in `README.md`.

<!-- BEGIN TEMPLATE-CONE -->
```toml
[cone]
spec = "uor/template-cone/v1"
# The empty-set SHA-256 digest is the intentional fail-closed default (canonical hash of {}).
# A fresh project template admits nothing by default; projects edit this field to declare their admitted axiom cone root hash.
admitted_root_hash = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
composition_rule = "set_union"

[governance]
authority = "autonomous-decentralized-steward"
read_only_invariant = true
fail_closed = true
```
<!-- END TEMPLATE-CONE -->

### Activation & Invariant Rules
- **P11 Normative Specification:** The template strictly *reads* `README.md` and *never writes* or mutates it across its entire run (Read-Only Invariant: read, parse, and emit leave `README.md` byte-identical). Absence of the managed section results in fail-closed emission denial (`T1-REFUSAL-CONE-VIOLATION`). The empty-set default hash (`sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`) intentionally admits only empty-cone modules until the project steward explicitly declares an admitted axiom cone.
- **P9 Removal of Multi-Artifact Writes:** The template generator has permanently removed write targets for `AGENTS.md`, `CLAUDE.md`, `.qortara/*`, and `docs/qortara-template-pin.json`. Governance files are user-authored or runtime-managed; no template initialization kit appends to instruction files or pre-populates shadow journals.
- **P10 Conflict Resolution:** Managed-append lock files (e.g. `external-instruction-lock-*`) are mooted and closed as `CLOSED_SUPERSEDED` under the minimal activation model.

[TEMPLATE-CONTRACT.md](TEMPLATE-CONTRACT.md) defines the inherited policy, the
`template/2` register and the lock. [VERIFICATION.md](VERIFICATION.md) defines
the acceptance boundary, and [TEMPLATE-VERIFICATION.md](TEMPLATE-VERIFICATION.md)
records this repository's planted defects.

Licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE).
