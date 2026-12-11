# Vault CRM — Sovereign Proof-Carrying Workbench & Dashboard

Upgrade Vault Left Knob #02 (`CRM`) into a local-only, cryptographically verifiable Customer Relationship Management workbench where every client is a customer-signed `.av` artifact with Informational Personhood, immutable PWEH Merkle-DAG consent history, and a rich multi-widget CRT telemetry dashboard inspired by your reference visual language.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The three architectural choices you confirmed during clarification govern this plan. Please review the summary below and confirm if you would like to proceed or adjust any default before implementation begins.

- **Confirmed — Right Knob Detent Layout (Left Knob #02 · CRM)**:
  - **Position 01**: **CRM Dashboard** (visual analytics workbench modeled on the reference widgets)
  - **Position 02**: **Client Records** (read-only two-pane `.av` artifact table + Informational Personhood dossier)
  - **Position 03**: **Consent Tombstones** (append-only `tombstone.av` retraction workbench & refusal guardrails)
  - **Position 04**: **Communication Logs** (signed `.av` proof log uniting client `email.av`, contracts, ERP invoices, and PWEH witnesses)
  - **Positions 05–08**: Reserved blank detents (matching the existing Vault Core and Registrar detent convention so the physical knob cleanly highlights the four active CRM tools).
- **Confirmed — Blended Color Palette**: Semantic CRT foundations (cyan `#06B6D4` primary structure, emerald `#10B981` verified/active, amber/orange `#F59E0B` / `#FB923C` tombstones and warnings) blended with **magenta (`#EC4899` / `#D946EF`) and violet (`#8B5CF6` / `#A855F7`)** accents from the attached reference image for radial gauges, layered waveforms, equalizer bars, and dot-matrix widgets.
- **Confirmed — Hardware + Settings Interaction Model**: Physical console buttons trigger cryptographic operations (verify, append grant/tombstone, sign `.av` reply, seal Merkle-DAG snapshot to Crypt), hardware dimmers tune **Signing Algorithm** and **Proof Depth**, arrow buttons step through `.av` client artifacts, and the **Settings** flyout edits client `.av` grant payloads, tombstone retraction reasons, and signed message drafts.
- **Recommended Default — Preserving Legacy Sovereign Mail & ERP Cross-Links**: Existing client-threaded `email.av` messages, contract codes, and ERP `.av` invoice links remain wired directly into Position 04 (Communication Logs) and are now gated by each client's live `ACTIVE` / `TOMBSTONE` consent state.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces the cloud database CRM model with a strictly local, single-surface CRT workbench unlocked only when the operator's Vault is open. Every client record is a self-authenticating `.av` artifact carrying an `ed25519` customer signature, a truncated SHA-256 Artifact ID, a read-only consent state (`ACTIVE` or `TOMBSTONE`), and a verifiable inclusion proof inside the local PWEH Merkle-DAG.
- **Target Audience / Persona**: Sovereign operators, privacy-first studios, and local cooperatives who manage client consent, legal instruments, and verified communications without remote servers or cloud CRM vendors.
- **Key Value**: Customers hold their own keys, consent is retractable by design via append-only `tombstone.av` events that automatically refuse future operations against retracted records, and zero remote network calls (`Remote Calls: 0`) ever leave the machine.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Unlock & Enter CRM Context**: When the Vault is locked, nothing renders on the CRM CRT surface. Unlocking the Vault and rotating **Left Knob** to **Position 02 (CRM)** immediately illuminates the heavy CRT workbench with `VAULT UNLOCKED` and `LOCAL-ONLY` frame indicators and a fixed bottom status bar reporting live Merkle-DAG node count, encrypted local storage bytes used, active signing algorithm/proof depth, and `REMOTE CALLS: 0`.
2. **Position 01 — CRM Dashboard (Reference-Inspired Telemetry Grid)**:
   - Displays a high-density, zero-window, zero-tab CRT dashboard translating all visual archetypes from the reference artwork into live cryptographic CRM metrics:
     - **01 · Consent Health Tick-Ring Gauge**: Radial segmented tick-ring (`% Active Consent`) with glowing magenta-to-violet arc and emerald verified sub-readout.
     - **02 · Merkle-DAG Proof Depth Orbital Dial**: Dotted dual-ring gauge displaying live hardware **Proof Depth** (`1–32` blocks) and verification sweep percentage.
     - **03 · Concentric Artifact Integrity Rings**: Three nested neon arcs (magenta Active Grants, orange Tombstone Retractions, violet Signed `.av` Comms) with recessed center verification status.
     - **04 · Artifact Activity Spectrum**: Equalizer vertical pill-bar chart mapping signed `.av` events across the PWEH Merkle-DAG timeline with peak callouts.
     - **05 · Consent & Verification Waveform**: Layered glowing bezier area curves (magenta, orange, violet) with luminous data nodes tracking grants, verified messages, and tombstones.
     - **06 · Hardware Console Parameter Sliders**: Live visual mirror of **Proof Depth**, **Signature Strength**, and **DAG Sync Ratio** with glowing circular value thumbs synced to the physical dimmers.
     - **07 · Client Artifact Velocity Sparklines**: Tabular-numeral multi-series sparkline table for Verified Clients, Active Grants, Retracted Tombstones, and Signed Comms with directional deltas.
     - **08 · Cryptographic Event Calendar Grid**: Dark monthly dot-matrix calendar highlighting grant dates (violet), tombstone retractions (orange), and verified handshakes (magenta).
     - **09 · PWEH Merkle-DAG Node Matrix**: Composite dot-matrix ledger grid paired with twin mini radial rings (ed25519 Pass Rate & Local Encryption Ratio) and micro-spectrum bars.
3. **Position 02 — Client Records (Read-Only Workbench)**:
   - **Left Panel**: Dense single-elevation table of Signed Client Artifacts (`.av`) with columns: `Name`, `Artifact ID` (truncated SHA-256), `Consent` (`ACTIVE` in emerald / `TOMBSTONE` in amber-orange), `Signature` (`ed25519 verified`), `Last Event`, and `Local`. Stepping with hardware `◄ / ►` arrows shifts the highlighted client row.
   - **Right Panel**: Full **Informational Personhood** record for the selected client — public key fingerprint, Merkle-DAG inclusion path at current Proof Depth, visual Consent Timeline (`grant → active → tombstone`), chronological signed `.av` communication log (zero unverified free-text notes), and cryptographic verification marks.
4. **Position 03 — Consent Tombstones (Append-Only Retraction Workbench)**:
   - Splits into the **Consent Ledger** (left) and **Retraction & Grant Append Inspector** (right).
   - Shows immutable prior artifacts alongside any appended `tombstone.av` retraction certificate (event hash, UTC timestamp, `ed25519` signature, and retraction reason).
   - When a client is in `TOMBSTONE` state, the inspector renders an amber/orange cryptographic refusal lock: attempting a new grant extension or outbound reply triggers an explicit **OPERATION REFUSED — CONSENT TOMBSTONED** alert and logs the refusal without altering prior DAG history.
   - Operators configure retraction payloads or new client `.av` grant payloads in **Settings**, then execute via the physical hardware buttons.
5. **Position 04 — Communication Logs (Verify-Mode Proof Workbench)**:
   - Displays client-threaded signed `.av` artifacts (`email.av`, `consent.av`, `contract.av`, `tombstone.av`) alongside linked ERP `.av` invoice proofs and prior PWEH witnesses.
   - Enforces proof-only discipline: every entry displays its verified `ed25519` signature and Merkle parent hash, and outbound signed replies are automatically blocked if the selected client carries a `TOMBSTONE` consent state.

### Visual Identity & Theme

- **Aesthetic Direction**: Dark-slate retro-futuristic industrial CRT workbench with recessed glass panels, subtle phosphor glow, minimal scanlines, and zero floating windows, zero tabs, and zero visual menus.
- **Color Palette & Mood**:
  - *Canvas & Recessed Glass (60%)*: Deep obsidian-slate (`#06080D`, `#090D16`) with deep violet-indigo CRT telemetry cards (`#0F1222`, `#130E24`) for the Dashboard widgets.
  - *Structural Borders & Typography (30%)*: Hairline 1px slate/indigo borders (`rgba(148,163,184,0.14)`), crisp `#F1F5F9` primary text with optical dark-mode weight compensation, `#94A3B8` secondary metadata.
  - *Semantic + Reference Accents (10%)*: Cyan primary (`#06B6D4` / `#22D3EE`), emerald verified/active (`#10B981`), amber/orange tombstones & warnings (`#F59E0B` / `#FB923C`), blended with reference magenta (`#EC4899`) and violet (`#8B5CF6`) for data visualizations. Every status pairs color with explicit text labels (`ACTIVE`, `TOMBSTONE`, `VERIFIED`, `REFUSED`) — never color alone.
- **Typography & Hierarchy**:
  - *Display & Labels*: `Plus Jakarta Sans` (SemiBold 600–700) for clean scannable headers and client names.
  - *Cryptographic Data & Numerals*: `JetBrains Mono` with strict `font-variant-numeric: tabular-nums` across all SHA-256 digests, timestamps, byte counters, Merkle depths, and chart readouts.
- **Component Discipline**: Single-elevation flat cards with 1px hairline borders (no nested card sandwiches, no thick left accent borders, no static pill capsules around metadata — metadata uses clean inline typographic separators `·` and `/`).

### Interactive Feedback & Motion

- Switching Right Knob detents triggers the existing hardware detent click and CRT transition cadence (`<= 200ms` settle).
- Hardware verification sweeps and DAG appends surface immediate confirmation banners inside the CRT frame and update all 9 Dashboard widgets and the status bar synchronously without layout shift.
- Tombstone refusal attempts trigger a crisp amber warning state on the CRT monitor and log a refusal audit event into the local Vault Ledger.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Proof-Carrying Client `.av` Model Over Flat Contact Rows**
  - *Chosen Approach*: Upgrade the local CRM data model so every client is stored as a signed `.av` Informational Personhood bundle containing an append-only array of signed consent/communication `.av` artifacts linked by SHA-256 parent hashes into a local PWEH Merkle-DAG, while preserving backward compatibility with existing ERP and Sovereign Email linkages.
  - *Why*: Satisfies the core blueprint requirement that consent is read-only until an explicit append, prior history is never overwritten on retraction, and no free-text notes exist without cryptographic proof.
  - *Alternatives Considered*: Keeping flat mutable contact records with a boolean `revoked` flag (rejected because it cannot prove immutable consent timelines or Merkle inclusion).
- **Decision 2 — Local-Only Persistence & In-Memory Cryptographic Verification**
  - *Chosen Approach*: Store encrypted/serialized `.av` client artifacts and DAG nodes strictly in browser local storage + IndexedDB Vault Crypt, computing real SHA-256 / SHA3-256 / BLAKE2s-256 digests and deterministic `ed25519` verification signatures entirely on-device with zero remote fetches.
  - *Why*: Guarantees `Remote Calls: 0` and honors the Vault Unlocked / Local-Only security posture.
  - *Alternatives Considered*: Adding a backend sync route or cloud database (rejected — directly violates the local-only sovereign CRM blueprint).
- **Decision 3 — Four Active Right-Knob Tools + Four Blank Detents**
  - *Chosen Approach*: Map Right Knob Positions `01–04` to `CRM Dashboard`, `Client Records`, `Consent Tombstones`, and `Communication Logs`, and assign `05–08` as unassigned blank detents matching Registrar `#04` and Vault Core.
  - *Why*: Eliminates legacy tab/tool clutter while keeping physical 8-detent knob geometry consistent across the entire 3D TV hardware rig.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System & Component Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        3D CRT HARDWARE CONSOLE                             │
│  Left Knob (#02 CRM) · Right Knob (Pos 1–4) · Dimmer A (Proof Depth)       │
│  Dimmer B (Signing Alg) · ◄/► Client Step · Cap 2/3/4 Action Buttons       │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ dispatches hardware & vault actions
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                     VAULT CRM CONTROLLER & STATE                           │
│  ┌──────────────────────┐   ┌───────────────────────┐   ┌───────────────┐  │
│  │ Local .av Client     │   │ Local Crypto & PWEH   │   │ Settings      │  │
│  │ Artifact Store       │◄─►│ Merkle-DAG Engine     │◄─►│ Payload       │  │
│  │ (LocalStorage + IDB) │   │ (SHA-256/SHA3/ed25519)│   │ Editor (CRM)  │  │
│  └──────────┬───────────┘   └───────────┬───────────┘   └───────────────┘  │
│             │ in-memory decode only while Vault unlocked                   │
└─────────────┼───────────────────────────┼──────────────────────────────────┘
              ▼                           ▼
┌────────────────────────────────────────────────────────────────────────────┐
│              CRT MONITOR SURFACE (VAULT UNLOCKED · LOCAL-ONLY)             │
│                                                                            │
│  [Pos 1: CRM Dashboard]         [Pos 2: Client Records (Read)]             │
│   9 Reference-Styled Widgets     Left: Signed .av Table | Right: Personhood│
│   (Gauges, Waves, Bars, Matrix)  Consent Timeline + Signed Comm Proof Log  │
│                                                                            │
│  [Pos 3: Consent Tombstones]    [Pos 4: Communication Logs (Verify)]       │
│   Append tombstone.av / grant    Client email.av + Contracts + ERP + PWEH  │
│   Refusal Guardrail Engine       Verified Replies (Blocked if TOMBSTONE)   │
│                                                                            │
│  ── Fixed Status Bar: Merkle-DAG Nodes · Encrypted Storage · Remote: 0 ──  │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Client `.av` Artifact (`CrmClientArtifact`)**:
  - Identity: `id`, `name`, `role`, `org`, `handle`, `customerPublicKey`, `artifactId` (full SHA-256 + truncated display), `fileName` (e.g., `elena_rostova.av`).
  - Consent State: `consentStatus` (`ACTIVE` | `TOMBSTONE`), `signatureAlg` (`ed25519`), `signatureVerified` (boolean), `merkleIncluded` (boolean), `proofDepth`, `lastEventAt`, `storageLocality` (`LOCAL`).
  - Append-Only History: `consentTimeline` (ordered list of `grant`, `active`, `amend`, `tombstone` events, each carrying its own SHA-256 `artifactHash`, `parentHash`, `ed25519Signature`, `timestamp`, and signed scope/reason payload).
  - Proof-Only Communications: `signedArtifacts` (every signed `email.av`, `contract.av`, `consent.av`, `tombstone.av` associated with the client, cross-linked with Sovereign Email threads and ERP invoices).
- **CRM Merkle-DAG Telemetry (`CrmDashboardMetrics`)**:
  - Computed deterministically from all local `.av` client artifacts and their timeline/communication nodes: total Merkle-DAG nodes, encrypted local vault byte footprint, active vs. tombstoned consent percentages, `ed25519` verification pass rate, daily/monthly event calendar coordinates, equalizer spectrum buckets, sparkline trends, and `remoteCalls: 0`.
- **Hardware & Settings Payload Drafts**:
  - `activeSigningAlgorithm`: driven by **Dimmer B** (`ed25519 / SHA-256`, `ed25519 / SHA3-256`, `ed25519 / BLAKE2s-256`, `ed25519 / SHA-512`).
  - `activeProofDepth`: driven by **Dimmer A** (`1` to `32` Merkle-DAG blocks).
  - `selectedClientIndex`: stepped via hardware `◄ / ►` buttons (and synced across Dashboard, Client Records, Tombstones, and Communication Logs).
  - Settings flyout CRM panel holds editable draft payloads for: (a) staging a new customer-signed `.av` client grant, (b) authoring a `tombstone.av` retraction payload & reason for the selected client, and (c) drafting a signed `email.av` communication reply.

### Interactive Component & State Mapping

| Hardware / UI Control | State Mutation & Verification Behavior |
| :--- | :--- |
| **Left Knob → Pos 02 (CRM)** | Activates CRM workbench context (gated strictly on Vault unlock); resets status bar to live Merkle-DAG telemetry. |
| **Right Knob → Pos 01 / 02 / 03 / 04** | Switches CRT surface seamlessly between **CRM Dashboard**, **Client Records**, **Consent Tombstones**, and **Communication Logs** (Pos 05–08 render blank reserved slots). |
| **Dimmer A (Proof Depth)** | Adjusts live Merkle-DAG verification proof depth (`1–32` blocks), dynamically updating the orbital dial, slider readout, and client inclusion verification checks. |
| **Dimmer B (Signing Algorithm)** | Selects active hash/signing suite (`SHA-256`, `SHA3-256`, `BLAKE2s-256`, `SHA-512` paired with `ed25519`) used for subsequent `.av` verifications, grants, tombstones, and replies. |
| **Hardware `◄ / ►` Step Arrows** | Steps focus through the local `.av` client artifact list, driving the Right Panel Informational Personhood view, Tombstone target, and Communication Log thread. |
| **Cap 2 Button (Primary Action)** | Pos 1: Run full Merkle-DAG & `ed25519` verification sweep · Pos 2: Verify selected `.av` client & inclusion proof · Pos 3: Append signed `tombstone.av` retraction to selected client · Pos 4: Sign & append `email.av` reply (refused if `TOMBSTONE`). |
| **Cap 3 Button (Secondary Action)** | Pos 1: Cycle highlighted client · Pos 2: Append signed `grant.av` scope renewal (refused if `TOMBSTONE`) · Pos 3: Test guarded operation against selected client (demonstrates active pass vs. `TOMBSTONE` refusal) · Pos 4: Re-verify selected communication `.av` signature & PWEH witness. |
| **Cap 4 Button (Seal)** | Computes canonical digest of the entire CRM Merkle-DAG, seals it into the local IndexedDB Vault Crypt, and appends a hash-chained Vault Ledger entry. |
| **Settings Flyout (`CRM` Tab)** | Edits payloads for new customer-signed `.av` client artifacts, tombstone retraction reasons, and signed reply messages, with immediate buttons to commit or stage for hardware execution. |

### Verification & Testing Plan

- Update unit tests for the Left Knob `#02 CRM` 4-tool + 4-blank Right Knob detent sequence, hardware button capability mappings, and `ACTIVE` → `TOMBSTONE` DAG append + operation refusal invariants.
- Compile and lint cleanly, then verify live in headless browser across Vault lock/unlock gating, all 4 Right Knob positions (Dashboard 9-widget grid, Client Records split workbench, Consent Tombstones append & refusal, Communication Logs proof verification), dimmer adjustments, and Settings payload edits.
