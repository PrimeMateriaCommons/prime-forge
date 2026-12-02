# License Boundary (Phase E — ADR-0021)

## Artifact-to-license map

| Artifact | License | Redistributable | Notes |
|----------|---------|-----------------|-------|
| `core/admissibility` | Apache-2.0 OR MIT | Yes | Policy module, no restricted dependencies |
| `backend/tensor-expression-lang` | Apache-2.0 OR MIT | Yes | Generated compiler, inherits core license |
| `witness/schema` | Apache-2.0 OR MIT | Yes | Schema definition |
| `drift/measurement/*` | Apache-2.0 OR MIT | Yes | Measurement artifacts |
| `drift/phaseB/*` | Apache-2.0 OR MIT | Yes | Audit artifacts |
| `drift/phaseC/*` | Apache-2.0 OR MIT | Yes | Synthetic reject validation |
| `drift/phaseD/*` | Apache-2.0 OR MIT | Yes | Cone audit + attestation |
| `federation/*` | Apache-2.0 OR MIT | Yes | Federation boundary artifacts |

## Ξ-License vs MIT/Apache split

The Prime Materia / Ξ-License applies to the **Prime Materia** components (the foundational trust base). The MIT/Apache split applies to the **generated artifacts** and **tooling**.

### Resolution

- **Prime Materia** (core/admissibility, the trust base): Ξ-License. Not redistributable without Ξ-License compliance.
- **Generated artifacts** (backend/, drift/): Apache-2.0 OR MIT. Redistributable.
- **Tooling** (crates/, witness/): Apache-2.0 OR MIT. Redistributable.

### Impassable boundaries

- A re-check step that requires redistribution of a Ξ-License artifact to a non-Ξ-License consumer is **impassable**. The consumer must obtain the artifact under Ξ-License terms.
- A generated artifact that embeds Ξ-License constants (e.g., `Classical.choice`) inherits the Ξ-License restriction for those constants. The generated artifact's license is the intersection of its own license and its dependencies' licenses.

## Pre-distribution requirement

This boundary is resolved **before** distribution. No artifact is distributed until its license is mapped and impassable boundaries are declared.