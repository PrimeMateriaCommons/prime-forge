# Sovereign Compute: A Local-First Architecture for the Web

> *"The architecture of the web is a choice, not a law of physics."*

`prime-server` (`pirtmd`) is a pre-blockchain, local-first sovereign compute node. It uses a local Root CA (`LocalAnchor`) and local `.av` DNS resolution (`AvDnsServer`) to run verified `.holo` / `.av` applications on your own machine—no ICANN registrar, DigiCert CA, or cloud host required. The blockchain root-contract (`MTPI_Core` / `ChainAnchor`) is the future federation layer, not a prerequisite.

## Day One Demo

1. **Install & verify:**
   ```bash
   npm test
   ```
2. **Install local Root CA & `.av` DNS routing:**
   ```bash
   sudo npm run trust -- --port 5353
   ```
3. **Start the sovereign node (optionally masking an upstream app like `prime-materia`):**
   ```bash
   PRIME_TLS=true PRIME_PORT=8443 PRIME_DOMAIN=prime-materia.av PRIME_UPSTREAM_URL=http://127.0.0.1:3000 npm start
   ```
4. **Inspect the node & PWEH Merkle DAG:**
   - `GET /health` — `botBudgetManifest`, registered `.av` domains, and current Merkle root
   - `GET /dag` — Six-Field PWEH witnesses (`transform_id`, `input_hash`, `output_hash`, `lipschitz_bound`, `resonance_status`, `verification_hash`) signed with ed25519
   - `POST /av/register` — Gated by `GATE_DECIDE_BIN` (fail-closed) or `ts-stub` (`botBudget: high`)
   - `POST /av/execute` — Executes bounded `core-wasm@1` (`WebAssembly.Memory` max 256MB, 5s timeout) and appends a PWEH witness
