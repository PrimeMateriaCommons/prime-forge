# Phase Mirror — Sovereign Local-First Agentic Monorepo

> **Phase Mirror** is a formally verified, local-first sovereign agentic execution environment. It pairs local high-parameter neural reasoning (DeepSeek-V4.1-Prime) with verifiable mathematical governance, compile-time invariants (FPES Gate, Triple-Lock), and Model Context Protocol (MCP) tooling.

---

## 🧭 Monorepo Structure

```text
Phase Mirror/
├── Cargo.toml                       # Top-level Cargo Workspace Root
├── package.json                     # Monorepo Workspace (Node / TypeScript)
├── Makefile                         # Unified build & packaging harness
├── docs/adr/                        # Architectural Decision Records (ADR-0014)
├── deploy/                          # Production deployment configurations
│   ├── systemd/                     # Native Linux systemd user units
│   ├── compose/                     # Multi-service Docker Compose topology
│   └── mcp/                         # Client manifests (OMP, Claude, Cursor)
├── scripts/                         # Build, test, and release automation
│   ├── build-all.sh                 # Release compilation pipeline
│   ├── test-all.sh                  # Comprehensive test harness
│   └── package-all.sh               # Packaging script generating dist/
│
└── packages/                        # Modular package ecosystem
    ├── phase-mirror/                # Core verified substrate library
    ├── phase-mirror-adapter/        # External protocol bridge adapters
    ├── phase-mirror-agent/          # Core Agent Daemon (Axum, FPES, CRMF WAL)
    ├── phase-mirror-agent-dev/      # Integrated development workspace & model host
    ├── phase-mirror-automation/     # Self-governing development automation
    ├── phase-mirror-client/         # Polyglot client bindings (Rust & Node)
    ├── phase-mirror-dissonance/     # Mathematical dissonance detection
    ├── phase-mirror-edge/           # no_std bare-metal edge kernel (ESP32/embedded)
    ├── phase-mirror-extension-host/ # Browser and IDE extension runtime
    ├── phase-mirror-gpt/            # LLM interface and synthetic adapter
    ├── phase-mirror-surface/        # Shared surface contracts & schemas
    ├── phase_mirror_wasm/           # WebAssembly compiled substrates
    ├── phase_mirror_adr/            # Formal ADR Lean 4 specifications
    └── phasemirror-adr/             # Supplementary ADR verification harness
```

---

## 📦 Packaging Topologies (ADR-0014)

### Tier 1: Host-Native Packaging (Local-First Zero Overhead)
- **Binaries**: Compiled release ELF binaries (`phase-mirror-agent`, `phase-mirror-mcp`, `adr-verifier`) installed to `~/.local/bin/`.
- **Systemd**: Hardened user units located at `~/.config/systemd/user/phase-mirror-agent.service` paired with `deepseek-prime-inference.service` on `127.0.0.1:1234`.
- **Command**:
  ```bash
  make build
  make package
  make package-systemd
  ```

### Tier 2: Sandboxed Container Packaging (Docker Compose)
- Multi-container topology orchestrating Agent, Surface UI, Inference Engine, and shared WAL volume:
  ```bash
  docker compose -f deploy/compose/docker-compose.yml up -d
  ```

### Tier 3: AI Tooling & MCP Packaging (JSON-RPC)
- Integrates with OpenCodeInterpreter / OMP, Claude Desktop, and Cursor:
  ```bash
  # Manifest located at deploy/mcp/phase-mirror-mcp.json
  cp deploy/mcp/phase-mirror-mcp.json ~/.config/open-interpreter/mcp.json
  ```

---

## ⚡ Quickstart

### Prerequisites
- Rust 1.85+
- Node.js 20+
- Linux (x86_64)

### Common Commands
```bash
# Verify workspace integrity
make check

# Build release binaries
make build

# Run unit and integration tests
make test

# Assemble release archive into dist/
make package

# Check status of local-first daemon
make status
```

---

## 📜 Architectural Decision Records (ADRs)
- [`ADR-0014: Unified Polyglot Monorepo & Multi-Tier Packaging System`](docs/adr/ADR-0014-Unified-Packaging-System.md)
- [`ADR-0009: Packaging & Deployment for phase-mirror-agent`](packages/phase-mirror-agent/docs/adr/ADR-009-Packaging-Deployment-Compose-Systemd.md)
- [`ADR-0008: Governed Tool Execution Backplane`](packages/phase-mirror-agent/docs/adr/ADR-008-Governed-Tool-Execution-Backplane.md)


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
