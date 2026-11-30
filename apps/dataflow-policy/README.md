# dataflow-policy / prism-code

## Executive Summary
`dataflow-policy` (prism-code) checks Prism dataflow project scripts against declared memory and PII-encryption policies, emitting the canonical sorted form and compliance findings. Fully integrated with LexLean and PrismPM, its behavior is authored in verified Lean models (`src/*.lex.tex`, `src/PeanoArithmetic.lean`) from which CLI, browser interfaces, and validation suites are automatically generated.

## Mathematical Overview
- **Peano Arithmetic Core (`PeanoArithmetic.lean`)**: Inductive natural number representations (`PeanoNat.zero`, `PeanoNat.succ`), exact addition, multiplication, and proven invariants (`add_zero`, `zero_add`, `succ_add`) providing a formal verification substrate for resource budgets and memory limits.
- **Dataflow Admission & Graph Rules**: Graph topology admission rules enforcing loop-free DAG invariants, strict node-kind typing (`input`, `operator`, `encrypt`, `output`), and zero-duplicate edge properties.
- **Compliance Certification**: Memory aggregation and PII propagation tracing guaranteeing that personal data cannot reach an output node without traversing an encryption operator.

## Implications
- **Compile-Time Correctness**: Combining LexLean models with Peano arithmetic induction ensures that resource limits and compliance checks cannot be bypassed at runtime.
- **Unified Artifact Generation**: Eliminates drift between formal specification, test harnesses, and executable binaries.
- **Automated Verification Gates**: All dataflow and conformance checks are machine-checked and cryptographically bound by application model digests.

---

dataflow-policy checks a Prism dataflow project script against its declared memory
and PII-encryption policies, and emits the project's canonical form. It is a
Prism application: its behavior is authored once in LexLean (`src/*.lex.tex`)
and PrismPM generates the verified browser application (GitHub Pages) and the
command-line interface from that single model. No application behavior is
written by hand outside the model.

## Status

Development, version 0.1.0. The authoritative model is committed; the SDK
binding, generated artifacts, CLI, and Pages deployment are fully integrated.
The work is tracked in the dataflow-policy GitHub project and its milestones.

The model is LexLean language 1.2 notation, built with LexLean v0.4 and locked
in `lexlean.lock` (`lexlean/lock/2`). Its product identifiers (`dataflow-policy`, the
`dataflow-policy/1` script header, and the repository and Pages URLs) are bound by the application model
digest in `System`, which `prismpm check` reports and the model carries. The
Lean project name and namespace (`PrismCode` in `lexlean.toml`, `lakefile.toml`
and `lake-manifest.json`), the `prism.arch` label-word entries and the module
titles bound to them are pinned by `lexlean.lock` and change only through a `lexlean lock` run.

## What it does

A request is UTF-8 text of at most 4096 bytes. The first line is the header
`dataflow-policy/1`; each further non-empty line is one statement:

| Statement | Meaning |
| --- | --- |
| `node NAME KIND MEMORY` | a node of kind `input`, `operator`, `encrypt`, or `output` with a memory requirement in bytes |
| `edge SOURCE TARGET` | a dataflow edge between two declared nodes |
| `pii NAME` | marks an input node as carrying personal data |
| `policy memory LIMIT` | no node may require more than `LIMIT` bytes |
| `policy encrypt-pii` | personal data must pass through an `encrypt` node before any `output` |

The model proves, among other things, that a run is accepted only if the
project is compliant (`Engine.completedRunAcceptedOnlyIfCompliant`) and that a
failed run is never accepted (`Engine.failedRunNeverAccepted`).

## Command line

The command-line interface is declared in the model, not written by hand. 
```
dataflow-policy check [FILE]    read the script from FILE, or from stdin when FILE
                           is omitted or `-`; print the report unchanged
dataflow-policy examples [NAME] list the examples, or print one example script
dataflow-policy --help
dataflow-policy --version       dataflow-policy 0.1.0
```

## Repository layout

| Path | Owner |
| --- | --- |
| `src/` | authoritative LexLean model modules (`System.lex.tex`, `PeanoArithmetic.lean`) |
| `language/prism.arch/` | the architecture lexicon the model's glossary uses |
| `lexlean.toml`, `lexlean.lock` | LexLean project and its locked package closure |
| `prismpm.toml` | PrismPM project; generated output goes to `.prism/` |
| `lakefile.toml`, `lean-toolchain`, `lake-manifest.json` | Lean workspace bound by `lexlean.lock` |
| `model/`, `features/suites/`, `CONFORMANCE.md` | the repository's claim register |

Licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE).


## Minimal Activation & Cone Boundary Specification (Milestone T1 / P11)

<!-- BEGIN TEMPLATE-CONE -->
```toml
[cone]
spec = "uor/template-cone/v1"
admitted_root_hash = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
composition_rule = "set_union"

[governance]
authority = "autonomous-decentralized-steward"
read_only_invariant = true
fail_closed = true
```
<!-- END TEMPLATE-CONE -->
