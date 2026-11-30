# PRIME Monorepo Agent Instructions & Operating Rules

These rules govern all autonomous and human engineering agents working across
the PRIME monorepo (`/run/media/multiplic/AGI/prismagi/mount/PRIME`), its core
toolchain, the `template/` distribution, and the `/apps` fleet.

## Universal Monorepo Rules

| Rule | Requirement |
| :--- | :--- |
| **R1 (Single Source)** | The declared model (`model/*.toml`, `*.lex.tex`) is the single source for claims and generated behavior. `CONFORMANCE.md` is regenerated from the model, never authored by hand. |
| **R2 (Honesty Levels)**| Imported facts are cited from authorities (`some-true`), validated behaviors are constructed and proved (`build`), and measured bounds are reported without claiming proof (`open`). |
| **R3 (Scaffolding First)** | A capability begins as a registered ID and scenario before implementation. Use `cargo xtask new-capability` or `cargo xtask new-app`. |
| **R4 (No Deferrals)**  | No stubs, deferral markers (`TODO`, `FIXME`, `UNIMPLEMENTED`), or capabilities behind disabled feature flags. |
| **R5 (Failure Register)**| Public failures and refusals are registered with the exact refusal it answers, a rejecting scenario, and a replayed refusal acceptance vector. |
| **R6 (Production Locks)**| Shipped outputs use only locked production dependencies. No wildcard, path, Git, or development substitutes in released assets. |
| **R7 (Fleet Conformance)**| Every application in `apps/*` must conform to the Template Cone-Carrier specification (`uor/template-cone/v1`) and be bound by deterministic BLAKE3 `template.lock` (`uor/template-lock/2`). |
| **R8 (Gate Pre-Commit)** | All commits must pass the local harness gate pipeline (`HG-01` through `HG-09`) enforced via `.githooks/pre-commit` and `python3 run_tests.py --profile fast`. |

## Application Fleet Workflows

When working with or generating applications in `apps/*`:
1. **App Creation:** Always scaffold new applications using `cargo xtask new-app <name>` (or `just new-app <name>`). Do not construct app directories manually.
2. **Fleet Synchronization:** When updating master template policy files (`template/AGENTS.md`, `template/VERIFICATION.md`, `template/template-contract.json`), run `cargo xtask sync-apps` to propagate policy updates and recompute BLAKE3 locks across all applications.
3. **Fleet Audit:** Verify fleet-wide conformance at any time using `cargo xtask audit-apps` (or `just audit-apps`).
4. **Hermetic Packaging:** Build applications into `.holo` bundles using `cargo xtask build-app <name>` or release the fleet using `cargo xtask release-apps`.

## Commit & PR Gate Verification

Before committing:
```sh
# Run fast harness pipeline (HG-01 through HG-09)
just test-fast

# Audit application fleet compliance
just audit-apps

# Run template acceptance suites
just verify-template
```
