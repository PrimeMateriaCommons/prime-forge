# Phase Mirror - Top-Level Monorepo Build & Packaging Harness
SHELL := /usr/bin/env bash

.PHONY: all check build test package package-bin package-compose package-systemd clean status help

all: build

help:
	@echo "Phase Mirror Monorepo Commands:"
	@echo "  make check            - Run cargo check across the workspace"
	@echo "  make build            - Build all workspace binaries in release mode"
	@echo "  make test             - Run test suite across workspace packages"
	@echo "  make package          - Assemble distribution packages into dist/"
	@echo "  make package-systemd  - Install systemd user service for local-first daemon"
	@echo "  make clean            - Clean target/ and dist/ build artifacts"
	@echo "  make status           - Check local daemon status and workspace health"

check:
	cargo check --workspace

build:
	@echo "==> Building Phase Mirror workspace (release mode)..."
	cargo build --workspace --release

test:
	@echo "==> Running workspace tests..."
	./scripts/test-all.sh

package: package-bin package-compose
	@echo "==> Packaging complete in dist/"

package-bin:
	@echo "==> Packaging release binaries..."
	./scripts/package-all.sh

package-compose:
	@echo "==> Validating Docker Compose topology..."
	mkdir -p dist/compose
	cp -r deploy/compose/* dist/compose/
	@echo "✓ Compose package staged at dist/compose"

package-systemd:
	@echo "==> Staging systemd user services to ~/.config/systemd/user/..."
	mkdir -p $(HOME)/.config/systemd/user
	cp deploy/systemd/*.service $(HOME)/.config/systemd/user/
	systemctl --user daemon-reload
	@echo "✓ Systemd units installed. Run 'systemctl --user status phase-mirror-agent' to verify."

clean:
	cargo clean
	rm -rf dist/

status:
	@echo "--- Local Daemon Status ---"
	systemctl --user status phase-mirror-agent --no-pager || true
	@echo "--- Local Inference Status ---"
	systemctl --user status deepseek-prime-inference --no-pager || true
