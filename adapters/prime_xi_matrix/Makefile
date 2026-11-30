# Makefile for Multiplicity - ADR-Integral Edition (ADR-0055 single source of truth)
# Decomissions the legacy `adr_scaffolding/` and `lean/Core` parallel ADR paths.
# All formal governance now lives under `packages/Foundry/ADR/*`.

.PHONY: all build build-rust build-lean test verify-rust test-lean verify-anchoring adr-verify adr-export clean

# Default target
all: build

# Overall Build
build: build-rust build-lean

# Build Rust Engine (Sedona Spine)
build-rust:
	@echo "=> Building Rust Engine (Sedona Spine)..."
	cargo build --workspace

# Build Lean 4 ADR Governance (single canonical home)
build-lean:
	@echo "=> Building Lean 4 Canonical ADR Governance (packages/Foundry)..."
	cd packages/Foundry && lake build ADR.Migrated ADR.Core ADR.Proofs ADR.Examples ADR.Export ADR.Test adrTest
	cd uor-foundry && lake build

# Overall Test / Verification
test: verify-anchoring test-lean verify-rust

# Run the canonical ADR test driver. This exercises the merged registry
# (10 Examples + 8 Migrated = 18 records) and exports to docs/adr/.
test-lean:
	@echo "=> Running canonical ADR test driver (ADR-Integral)..."
	cd packages/Foundry && lake test
	cd uor-foundry && lake test

# Generate the human-readable ADR artifact tree at docs/adr/
adr-export:
	@echo "=> Exporting canonical ADR set to packages/Foundry/docs/adr/ ..."
	cd packages/Foundry && lake exe adrTest

# Unified single-command gate for CI: build, run tests, verify anchoring, export.
adr-verify: build-lean test-lean verify-anchoring adr-export
	@echo ""
	@echo "============================================================"
	@echo " ADR-Integral verification complete (build + test + export)."
	@echo "============================================================"

# UnifiedWitness anchoring & sorry-manifest schema check
verify-anchoring:
	@echo "=> Enforcing UnifiedWitness Anchoring..."
	@./scripts/verify_witness_anchoring.py

# Verify Rust using Kani (Mandatory per Sedona Spine constraints)
verify-rust:
	@echo "=> Running Kani verification for Rust Engine..."
	cargo kani

# Clean all artifacts
clean:
	@echo "=> Cleaning Rust artifacts..."
	cargo clean
	@echo "=> Cleaning Lean artifacts..."
	cd packages/Foundry && lake clean || true

# --- Orchestrator Targets ---
.PHONY: orchestrate-install orchestrate-build orchestrate-test

orchestrate-install:
	@./scripts/orchestrate.sh install

orchestrate-build:
	@./scripts/orchestrate.sh build

orchestrate-test:
	@./scripts/orchestrate.sh test
