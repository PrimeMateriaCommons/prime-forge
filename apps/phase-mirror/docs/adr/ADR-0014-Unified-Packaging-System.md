# ADR-0014: Unified Polyglot Monorepo & Multi-Tier Packaging System

- Status: Accepted
- Date: 2026-11-11
- Owners: Multiplicity Foundation / Phase Mirror Core Architecture
- Tags: #packaging, #monorepo, #cargo, #docker, #systemd, #mcp, #distribution
- Related: ADR-0004 (Master Plan), ADR-0007 (Observability), ADR-0009 (Packaging & Deployment)

---

## 1. Context

The Phase Mirror repository hierarchy contains numerous interconnected modules, engines, and domain strata originally developed across independent subtrees:
- Standalone runnable applications (`phase-mirror-agent`, `phase-mirror-mcp`, `phase-mirror-surface`, `phase-mirror-operator`).
- Domain libraries and computational kernels (`phase-mirror-surface`, `phase-mirror-gpt`, `phase-mirror-adapter`, `phase-mirror-edge`, `phase-mirror-extension-host`, `phase_mirror_wasm`, `materia_commons`, `alp`, `living-loop`).
- Formal verification artifacts (Lean 4 specifications, LexLean `.lex.tex`, Circom ZK circuits).
- Local neural inference assets (`DeepSeek-V4.1-Prime` safetensors, tokenizers).
- Constitutional governance, contracts, and ADR registries.

Previously, these modules resided without a top-level workspace orchestrator at the root project directory (`/run/media/multiplic/.../Projects/Phase Mirror`), leading to:
1. **Cargo Root Traversal Leaks**: Running `cargo` within module directories caused Cargo to traverse upward to parent host directories (`home/citizen/Cargo.toml`), causing workspace boundary collisions.
2. **Scattered Packaging Logic**: Deployment artifacts (systemd units, Dockerfiles, Flatpak manifests, and MCP descriptors) were fragmented across individual subdirectories.
3. **Lack of Unified Build & Release Ergonomics**: Building the entire system required executing disparate commands in distinct directories without a single-command entry point.

---

## 2. Decision

We establish a **Unified Polyglot Monorepo with a Multi-Tier Packaging Harness** rooted at the parent project directory (`Projects/Phase Mirror`):

```text
Projects/Phase Mirror/
├── Cargo.toml                       # Top-level Cargo Workspace Root
├── package.json                     # Top-level Monorepo Workspace (Node / TS)
├── Makefile                         # Canonical developer and CI build harness
├── README.md                        # Monorepo architecture & taxonomy guide
├── .gitignore                       # Universal ignore rules
│
├── packages/                        # Standardized module catalog
│   ├── phase-mirror/                # Core verified substrate library
│   ├── phase-mirror-adapter/        # External bridge and protocol adapters
│   ├── phase-mirror-agent/          # Core Agent Daemon (Axum, FPES, CRMF WAL)
│   ├── phase-mirror-agent-dev/      # Integrated development workspace & model host
│   ├── phase-mirror-automation/     # Self-governing development automation
│   ├── phase-mirror-client/         # Polyglot client bindings (Rust & Node)
│   ├── phase-mirror-dissonance/     # Mathematical dissonance detection
│   ├── phase-mirror-edge/           # no_std bare-metal edge kernel (ESP32/embedded)
│   ├── phase-mirror-extension-host/ # Browser and IDE extension runtime
│   ├── phase-mirror-gpt/            # LLM interface and synthetic adapter
│   ├── phase-mirror-surface/        # Shared surface contracts & schemas
│   ├── phase_mirror_wasm/           # WebAssembly compiled substrates
│   ├── phase_mirror_adr/            # Formal ADR Lean 4 specifications
│   └── phasemirror-adr/             # Supplementary ADR verification harness
│
├── deploy/                          # Consolidated Deployment & Packaging Artifacts
│   ├── systemd/                     # Native Linux user unit files
│   ├── compose/                     # Multi-service Docker Compose topology
│   └── mcp/                         # Canonical Model Context Protocol client configurations
│
├── scripts/                         # Monorepo build, test, and release scripts
│   ├── build-all.sh                 # Unified build pipeline
│   ├── test-all.sh                  # Comprehensive test runner
│   └── package-all.sh               # Packaging assembler generating dist/
│
├── dist/                            # Generated release packages (gitignored)
└── docs/adr/                        # Architectural Decision Records
```

---

## 3. Packaging Topologies & Tiers

The packaging system supports three primary deployment tiers:

### Tier 1: Host-Native Packaging (Zero-Overhead Local First)
- **Target Audience**: Linux edge workstations, developers, and local-first production nodes.
- **Components**:
  - Standalone release ELF binaries (`phase-mirror-agent`, `phase-mirror-mcp`) compiled with link-time optimization (`lto = "thin"`, `panic = "abort"`).
  - Native systemd user unit (`deploy/systemd/phase-mirror-agent.service`) running with security hardening (`NoNewPrivileges=yes`, `ProtectSystem=strict`, `PrivateTmp=yes`).
  - Paired with local inference service (`deepseek-prime-inference.service`) on `127.0.0.1:1234` for direct hardware GPU acceleration.
- **Tooling**: Packaged via `scripts/package-all.sh` into ready-to-deploy tarballs and optional `.deb` packages.

### Tier 2: Sandboxed Container Packaging (Docker Compose / Podman)
- **Target Audience**: Isolated local deployments, CI runners, and edge server clusters.
- **Components**:
  - `phase-mirror-agent`: Multi-stage debian-slim container running non-root (`UID 65532`).
  - `phase-mirror-surface`: Next.js web dashboard on port 3000.
  - `inference`: Local model server with GPU passthrough.
  - Shared persistent volume `pm-state` mounted at `/var/lib/phase-mirror/state` for append-only CRMF WAL audit retention.

### Tier 3: AI Tooling & MCP Packaging (JSON-RPC Protocol)
- **Target Audience**: AI coding environments (OpenCodeInterpreter, OMP, Claude Desktop, Cursor).
- **Components**:
  - `phase-mirror-mcp`: Stdio JSON-RPC daemon implementing tool execution, governance queries, and dissonance checks.
  - Ready-to-import configuration manifest (`deploy/mcp/phase-mirror-mcp.json`).

---

## 4. Implementation Steps

1. **Root Workspace Manifests**:
   - Create parent [`Cargo.toml`](file:///run/media/multiplic/966af583-5f3e-4edb-8a46-237a11167a07/home/citizen/Projects/prime-toolchain/apps/phase-mirror/Cargo.toml) to anchor all Rust crates in `packages/`.
   - Create parent [`package.json`](file:///run/media/multiplic/966af583-5f3e-4edb-8a46-237a11167a07/home/citizen/Projects/prime-toolchain/apps/phase-mirror/package.json) to establish Node workspace coordination.
2. **Packaging Harness**:
   - Create `Makefile` with `build`, `test`, `package`, and `clean` targets.
   - Create `scripts/build-all.sh`, `scripts/test-all.sh`, and `scripts/package-all.sh`.
3. **Consolidated Deploy Assets**:
   - Populate `deploy/systemd/`, `deploy/compose/`, and `deploy/mcp/`.
4. **Documentation**:
   - Provide comprehensive parent `README.md` and `packages/README.md`.

---

## 5. Consequences

### Positive
- **Deterministic Boundary**: Prevents Cargo from escaping into host root directories.
- **Single Source of Truth**: One top-level Makefile and script suite controls the whole stack.
- **Multi-Target Portability**: Code can be built natively for ultra-low latency, or bundled into containers/packages for turnkey deployment.
- **Modular Maintainability**: Clear separation between core libraries, runnables, and formal proof systems.

### Trade-offs
- Root `Cargo.toml` must explicitly exclude `packages/phase-mirror-agent-dev` and `packages/Agency` to avoid sub-workspace collisions while those subtrees maintain their own nested workspaces.
