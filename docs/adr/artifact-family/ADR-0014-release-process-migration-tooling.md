# ADR-0014: Release Process with Migration Tooling

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0008, ADR-0013, Phase 7 Release Process

## Context

Phase 7 requires releases to be versioned, changelogged, and backwards-compatible. A version bump must have a defined meaning. Migration tooling must exist for breaking changes. The version policy (ADR-0008) defines breaking/additive/patch classes, deprecation window, and migration path.

## Decision

We define a **release process** with semantic versioning enforcement, changelog discipline, tested migration tooling, published compatibility matrix, and release reproducibility.

### Semantic Versioning Enforcement

Tool version: `MAJOR.MINOR.PATCH` (e.g., `0.3.0`, `1.0.0`, `1.2.1`)
Edition: `pirtm/{major}.{minor}` (e.g., `pirtm/1.0`, `pirtm/2.1`)

**CI Enforcement** (in release workflow):
- Major bump without breaking change → **fail**
- Minor bump with breaking change → **fail**
- Patch bump with schema/grammar change → **fail**
- Release without migration corpus for new major → **fail**

### Changelog Discipline (Keep a Changelog Format)

Every release has an entry in `CHANGELOG.md`:

```markdown
## [1.2.0] - 2026-11-30
### Added
- New grammar form `export {}` (PR #456)
- Optional `[build].optimization` field (PR #457)

### Changed
- Improved parser error messages (PR #458)

### Deprecated
- `pirtm build --legacy` flag (use `--edition` instead)

### Removed
- None

### Fixed
- Cone root hash computation for empty admitted (PR #459)

### Security
- None

### Migration
- `pirtm migrate --from pirtm/1.0 --to pirtm/1.1` tested against corpus
```

**CI Check**: Release PR must update `CHANGELOG.md` with complete entry; missing sections → fail.

### Migration Tooling

For each major version bump, `pirtm migrate` command:

```bash
# Migrate manifest from old edition to new
pirtm migrate --from pirtm/1.0 --to pirtm/2.0 pirtm.toml --output pirtm.toml.migrated

# Dry-run (show changes without writing)
pirtm migrate --from pirtm/1.0 --to pirtm/2.0 pirtm.toml --dry-run

# Batch migrate all manifests in directory
pirtm migrate --from pirtm/1.0 --to pirtm/2.0 ./projects/
```

**Migration Corpus** (checked into repository):
```
migration-corpus/
├── pirtm-1.0/
│   ├── minimal.toml → expected-1.1.toml
│   ├── full.toml → expected-1.1.toml
│   ├── with-compose.toml → expected-1.1.toml
│   └── edge-cases.toml → expected-1.1.toml
└── pirtm-2.0/
    ├── minimal.toml → expected-2.1.toml
    └── ...
```

**Corpus Generation**:
- Synthetic: Downgrade current-edition artifacts to old edition, test migration up
- Real: Accumulated from actual old editions as released
- CI runs migration on corpus; output must match expected byte-for-byte

### Compatibility Matrix

Published with each release as `COMPATIBILITY.md` and machine-readable `compatibility.json`:

```json
{
  "tool_version": "1.2.0",
  "edition": "pirtm/1.2",
  "matrix": {
    "pirtm/1.0": { "pirtm/1.0": "supported", "pirtm/1.1": "supported", "pirtm/1.2": "supported" },
    "pirtm/1.1": { "pirtm/1.0": "migrate", "pirtm/1.1": "supported", "pirtm/1.2": "supported" },
    "pirtm/1.2": { "pirtm/1.0": "migrate", "pirtm/1.1": "migrate", "pirtm/1.2": "supported" }
  },
  "deprecation": {
    "pirtm/1.0": "2027-11-30",
    "pirtm/1.1": "2028-11-30"
  }
}
```

**Status Values**:
- `supported` — Tool reads, validates, builds, verifies natively
- `migrate` — Tool requires `pirtm migrate` first (corpus tested)
- `unsupported` — Edition outside deprecation window

### Deprecation Policy

**Named, not implied**: An old edition is supported for **2 major versions** after a new major release.

| Current Major | Supported Editions | Deprecation Dates |
|---------------|-------------------|-------------------|
| `pirtm/1.x` | `pirtm/1.0`, `pirtm/1.1`... | N/A |
| `pirtm/2.0` | `pirtm/1.x`, `pirtm/2.0` | `pirtm/1.x` → 2027-11-30 |
| `pirtm/3.0` | `pirtm/2.x`, `pirtm/3.0` | `pirtm/2.x` → 2028-11-30 |

Deprecation dates are recorded in `compatibility.json` and announced in release notes.

### Release Artifact

Each release ships with (published to GitHub Releases + package registry):

| Artifact | Description |
|----------|-------------|
| `pirtm-{version}-{target}.tar.gz` | Tool binary (statically linked where possible) |
| `schemas/` | All schema artifacts (versioned) |
| `examples/` | Reference examples for each format |
| `CHANGELOG.md` | Complete changelog |
| `COMPATIBILITY.md` | Human-readable compatibility matrix |
| `compatibility.json` | Machine-readable compatibility matrix |
| `migration-corpus/` | Migration test corpus for this major |

### Release Reproducibility (P7.6)

A release can be reproduced from its changelog entry and tagged commit:

```bash
# Reproduce release v1.2.0
git checkout v1.2.0
cargo build --release --locked
# Verify binary hash matches release artifact
sha256sum target/release/pirtm
# Compare with release artifact hash
```

**CI Check**: Release workflow verifies binary reproducibility before publishing.

### Release Workflow

```yaml
# .github/workflows/release.yml (simplified)
on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Verify version consistency
        run: |
          # Cargo.toml version == tag == changelog entry
          cargo metadata --format-version=1 | jq -r '.packages[] | select(.name=="pirtm") | .version'
      - name: Run full CI
        run: cargo test && cargo kani && cargo bench
      - name: Verify migration corpus
        run: pirtm migrate --corpus migration-corpus/ --verify
      - name: Build release binary
        run: cargo build --release --locked
      - name: Verify reproducibility
        run: |
          HASH1=$(sha256sum target/release/pirtm)
          # Rebuild in clean env
          docker run --rm -v $(pwd):/src rust:1.75 bash -c "cd /src && cargo build --release --locked"
          HASH2=$(sha256sum target/release/pirtm)
          test "$HASH1" = "$HASH2"
      - name: Generate release artifacts
        run: |
          mkdir -p release-artifacts/
          cp target/release/pirtm release-artifacts/
          cp -r schemas/ examples/ CHANGELOG.md COMPATIBILITY.md compatibility.json migration-corpus/ release-artifacts/
      - name: Publish to GitHub Releases
        uses: softprops/action-gh-release@v1
        with:
          files: release-artifacts/*
```

## Consequences

### Positive
- Version bumps are testable and enforced
- Consumers have clear migration path with tested tooling
- Compatibility matrix is authoritative and machine-readable
- Release reproducibility enables supply-chain verification
- Deprecation dates enable planning

### Negative
- Migration corpus maintenance for each major version
- Release process is complex (multiple artifacts, reproducibility check)
- Deprecation window creates support burden for 2 major versions

### Neutral
- Edition is distinct from tool semantic version
- `pirtm migrate` only handles manifest; lockfile regenerated via `pirtm lock`
- Release artifacts include migration corpus (grows over time)

## Compliance with Phase 7 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P7.1 | Semver policy enforced in release workflow |
| P7.2 | Changelog kept current; complete entries required |
| P7.3 | Migration tooling exists for major bump; corpus tested |
| P7.4 | Compatibility matrix published with each release |
| P7.5 | Deprecation policy published (2 major versions) |
| P7.6 | Release reproducible from changelog + tagged commit |

## Does Not Establish

- That the release is secure (threat model scope)
- That consumers will migrate (adoption scope)
- That release process is followed by all maintainers (governance scope)

## References

- ADR-0008: Version policy with testable breaking classes
- ADR-0013: CI gates (release workflow extends CI)
- Phase 7 Release Process plan