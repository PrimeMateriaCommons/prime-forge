# VΛULT Left Knob #04 Overhaul: Registrar Workbench & Hardware Control Mapping

This plan overhauls **Left Knob #04** inside the VΛULT from the legacy Web Hosting dashboard into the **Registrar** workbench for sovereign `.av` domain contracts, pairing industrial read-only CRT visuals and live embedded oscilloscopes (modeled after the reference design) with a strict keyboard-free physical hardware control architecture.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following design decisions incorporate your Phase 1 answers and establish the hardware-to-CRT contract across the VΛULT:

- **Confirmed Decision 1 — Unified "Registrar" Identity**: Left Knob position `#04` and the CRT workbench header are both titled **REGISTRAR** (`REGISTRAR WORKBENCH`), replacing the legacy Hosting label everywhere.
- **Confirmed Decision 2 — Strict Read-Only CRT & Physical Hardware Mapping**:
  - **Zero Buttons or Inputs on the CRT**: The main CRT remains strictly read-only. Visual status panels at the bottom of the CRT mirror the physical hardware state rather than acting as clickable mouse buttons.
  - **Left Knob**: Selects the active VΛULT Workbench (`#04 REGISTRAR`). Locked by the Vault Interlock whenever the Vault is closed/locked.
  - **Right Knob**: Cycles through the 5 Registrar tools (1. *Active Domains*, 2. *Contract Editor*, 3. *DNS & TLS Routing*, 4. *Tombstones & Revocation*, 5. *Artifact Deployment*).
  - **Arrow Buttons (`◄` / `►` — Bottom Buttons 1 & 2)**: Act as **Shift+Tab** and **Tab** to visually step focus across selectable domains, contract mode gears, routing nodes, `.av` artifacts, and `.holo` packages on the CRT.
  - **Dimmers (Left & Right Sliders)**: Default to **Document Scroll** (Left Dimmer) and **Viewport Zoom** (Right Dimmer) for reading manifests and logs on the CRT, while also driving tool-specific analog parameters (Cache TTL & Bot-Budget in Active Domains; Parent Hash Depth in Artifact Deployment) when adjusted in parameter mode or Settings.
  - **Bottom Action Buttons (Buttons 3, 4, 5) & Settings Button (Button 6)**: Trigger the active tool's mechanical operations (Mode gear shift, Record/Re-sign ed25519, Play/Publish `.holo`, Fast-Forward DNS flush, Mute 503 suspend, Loop `npm run trust`).
- **Confirmed Decision 3 — Settings Modal & Ed25519 Kill-Switch Confirmation**:
  - Pressing **Record** in *Tombstones & Revocation* flashes the cryptographic warning on the CRT (`"Signing revocation with local ed25519 key. Action is final. Proceed?"`) and routes confirmation into the **Settings** control layer (where physical buttons and sliders modify settings and confirm or abort the final `tombstone.av` signature without requiring a keyboard, alongside full Co-Pilot voice command support).

---

## 1. Overview & Core Concept

- **What It Does**: Transforms VΛULT Channel `#04` into a sovereign `.av` domain registrar and contract console. Operators inspect `.av` domains (`constitution.av`, `myapp.av`, `meta-theorem.av`, `registry.av`, `legacy.av`), shift contract gears (`IMMUTABLE`, `HEAD-POINTER`, `PWEH-DAG`, `TOMBSTONE`), monitor local DNS/TLS Root CA plumbing, execute cryptographic revocations (`410 Gone` / `503 Service Unavailable`), and publish `.holo` artifacts from the loading dock.
- **Target Audience / Persona**: Sovereign network operators managing `.av` domains and `.holo` proofs purely through tactile rotary knobs, linear dimmers, transport buttons, and voice Co-Pilot commands.
- **Key Value**: Makes abstract smart-contract and DNS/TLS authority actions feel like deliberate, high-consequence mechanical operations with real-time oscilloscope feedback and cryptographic interlocks.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Entering the Registrar Workbench (Vault Interlock)**:
   - When the Vault is locked, Left Knob `#04` is mechanically blocked from engaging Registrar.
   - Once the Vault is unlocked, turning the Left Knob to `#04` shifts the CRT into the **REGISTRAR WORKBENCH** topological view and engages the embedded **Signal Monitor Oscilloscope**.
2. **Navigating & Reading with Physical Controls (No-Keyboard Workflow)**:
   - Pressing `◄` (Shift+Tab) and `►` (Tab) moves a high-contrast focus frame across the active CRT view's items (e.g., domain cards, manifest wiring nodes, or retracted/active artifacts).
   - Sliding the Left Dimmer scrolls the active document/table vertically; sliding the Right Dimmer zooms the CRT inspection viewport (`90%`–`135%`) or adjusts the focused analog parameter (Cache TTL, Bot-Budget, Parent Hash Depth).
3. **Wielding the Five Right-Knob Registrar Tools**:
   - **Position 1 — Active Domains**: Displays a topological grid of glowing `.av` domain cards showing Contract Mode (`IMMUTABLE`, `HEAD-POINTER`, `PWEH-DAG`, `TOMBSTONE`) and active $\kappa$-label. Oscilloscope displays live resolver heartbeat (`Requests: 42/min | Local TLS: Valid | Proof Layer: Active`) plus Cache TTL and Bot-Budget gauges.
   - **Position 2 — Contract Editor**: Displays a visual wiring board of the selected `domain.av` manifest schema and mechanical mode gears. Oscilloscope plots the harmonic waveform of the domain's `ed25519` authority key signature. Physical buttons shift contract gears (`IMMUTABLE`, `HEAD-POINTER`, `PWEH-DAG`) and re-sign (`Record`) the manifest.
   - **Position 3 — DNS & TLS Routing**: Displays a visual plumbing diagram mapping `.av` domain resolution through `/etc/resolver/av` to `prime-server` and the Local Root CA certificate chain. Oscilloscope traces live TLS 1.3 handshake frames. Physical Loop action re-runs `npm run trust` to sync `/etc/resolver/av` and the OS Trust Store (blinking red if Local CA trust is degraded).
   - **Position 4 — Tombstones & Revocation ("Red Zone")**: Modeled directly on the attached reference image—a dark industrial Red Zone chassis displaying the **Retracted Artifacts Log** table with tombstone insignia icons, artifact IDs, domain contracts, timestamps, reasons, and `410 Gone` status readouts, paired with the **Revocation Signal Monitor** oscilloscope pulsing `410 Gone` (`AMPLITUDE: -42.7 dB | FREQUENCY: 410 Hz`) and lower read-only hardware status bays (`REWIND / SELECT ARTIFACT`, `RECORD AS KILL SWITCH`, `MUTE / TEMPORARY SUSPEND 503`).
   - **Position 5 — Artifact Deployment ("Loading Dock")**: Displays staged `.holo` artifacts from the Arts Studio ready to bind to a `HEAD-POINTER` domain, with a visual Parent Hash Depth verifier chain. Oscilloscope renders the live PWEH witness wave generating for the state transition. Physical Play publishes the `.holo` and updates `av.lock`; Fast-Forward flushes the local DNS cache.

### Visual Identity & Theme

- **Aesthetic Direction**: Industrial heavy-duty dark metallic console chassis with riveted frame dividers, hazard-striped caution trim in Red Zone mode, and calibrated phosphor oscilloscope screens (directly inspired by the attached reference design).
- **Color Palette & Mood (60-30-10 Discipline)**:
  - **60% Dominant Chassis Canvas**: Deep obsidian slate (`#07090E` / `#0B0E17`) with recessed brushed-metal panels (`#0F172A`).
  - **30% Structural Framing & Grids**: 1px metallic hairline borders (`#1E293B`), subtle grid reticles, and tabular monospace data rows.
  - **10% Semantic Phosphor Accents**:
    - *Standard Registrar Telemetry (Tools 1, 2, 3, 5)*: Calibrated laser cyan (`#06B6D4`), nominal emerald (`#10B981`), and warning amber (`#F59E0B`).
    - *Tombstones & Revocation Red Zone (Tool 4 & Trust Alert)*: High-intensity crimson phosphor (`#EF4444` / `#DC2626`) with subtle red scanline grid glow and hazard-stripe accents.
- **Typography & Hierarchy**:
  - **Display & Workbench Headers**: `Plus Jakarta Sans` / industrial condensed tracking for workbench titles (`REGISTRAR WORKBENCH`, `TOMBSTONES & REVOCATION MODE - RED ZONE`).
  - **Data, Hashes, κ-Labels & Oscilloscope Telemetry**: Strict tabular monospace (`JetBrains Mono` / `font-mono tabular-nums`) so frequencies, TTL countdowns, and SHA-256 / ed25519 digests never jitter.
  - **Zero-Pill Metadata Discipline**: Statuses and metadata in standard views use clean typographic separators (`·`, `|`), while hardware status bays and Red Zone `410 Gone` / `503 Suspended` indicators follow the industrial instrument readout styling from the reference image without interactive cursor affordances on the CRT.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Read-Only CRT Instrument Bays vs. Interactive On-Screen Buttons**:
  - *Chosen Approach*: Render the lower control bays (`REWIND`, `RECORD AS KILL SWITCH`, `MUTE`, etc.) on the CRT as read-only illuminated hardware telemetry indicators that react to the physical buttons on the right-hand console and `◄` / `►` Tab focus.
  - *Why*: Preserves the visual fidelity of the reference image while strictly obeying your rule that the CRT has zero clickable buttons or input boxes.
- **Decision 2 — Dual-Purpose Dimmers (Document Scroll/Zoom + Tool Parameters)**:
  - *Chosen Approach*: In the Vault, Dimmer A smoothly scrolls the focused CRT log/manifest container and Dimmer B adjusts the CRT content zoom scale (`0.9x`–`1.35x`). When the user focuses a numeric parameter via `◄` / `►` (such as Cache TTL, Bot-Budget, or Parent Hash Depth) or opens Settings (`btn-5`), the dimmers adjust that parameter with live visual feedback on the CRT and oscilloscope.
  - *Why*: Delivers a true keyboard-free document reading and parameter tuning experience using only the physical sliders and buttons.
- **Decision 3 — Ed25519 Kill-Switch Interlock inside Settings**:
  - *Chosen Approach*: Pressing Record in *Tombstones & Revocation* stages the revocation, flashes the red confirmation overlay on the CRT (`"Signing revocation with local ed25519 key. Action is final. Proceed?"`), and opens/routes the final confirmation into the Settings control mode where physical buttons and sliders confirm or cancel the irreversible `tombstone.av` minting.
  - *Why*: Prevents accidental single-press domain destruction and aligns with your hardware map where Settings turns the buttons and sliders into settings/confirmation modifiers.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                       PHYSICAL HARDWARE CONTROLS PANEL                       │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  │
│  │  LEFT KNOB    │  │  RIGHT KNOB   │  │ DIMMERS A & B │  │ 6 LOWER BTNS  │  │
│  │ #04 REGISTRAR │  │ 5 Registrar   │  │ Scroll / Zoom │  │ ◄/► Tab Focus │  │
│  │ (Vault Lock)  │  │ Tools (1..5)  │  │ + TTL/Budget  │  │ + Tool Actions│  │
│  └───────┬───────┘  └───────┬───────┘  └───────┬───────┘  └───────┬───────┘  │
└──────────┼──────────────────┼──────────────────┼──────────────────┼──────────┘
           │                  │                  │                  │
           ▼                  ▼                  ▼                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                  REGISTRAR STATE & CRYPTOGRAPHIC CONTROLLER                  │
│  • Domain Contracts (.av): mode (IMMUTABLE | HEAD-POINTER | PWEH-DAG |       │
│    TOMBSTONE), kappaLabel, cacheTtlSec, botBudgetLimit, parentHashDepth,     │
│    ed25519Sig, suspended503, localCaTrusted, activeHoloId                    │
│  • Retracted Artifacts Log (tombstone.av records returning 410 Gone)         │
│  • Staged .holo Loading Dock Queue & Pending Ed25519 Revocation Interlock    │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │
                 ┌─────────────────┴─────────────────┐
                 ▼                                   ▼
┌─────────────────────────────────┐ ┌──────────────────────────────────────────┐
│   READ-ONLY MAIN CRT DISPLAY    │ │     SETTINGS & CONFIRMATION FLYOUT       │
│  • Tool 1: Active Domains Grid  │ │  • Physical Button/Slider Navigation     │
│  • Tool 2: Contract Wiring Board│ │  • Ed25519 Kill-Switch Final Confirm     │
│  • Tool 3: DNS & TLS Plumbing   │ │  • Cache TTL / Bot-Budget / Hash Depth   │
│  • Tool 4: Tombstones Red Zone  │ │  • Domain Contract & .holo Stage Editor  │
│  • Tool 5: .holo Loading Dock   │ └──────────────────────────────────────────┘
│  • Embedded Live Oscilloscope   │
└─────────────────────────────────┘
```

### Data Model & State

- **Registrar Domain Contract (`.av`)**:
  - `id`, `domain` (e.g., `constitution.av`, `myapp.av`, `meta-theorem.av`, `registry.av`, `legacy.av`)
  - `contractMode`: `'IMMUTABLE' | 'HEAD-POINTER' | 'PWEH-DAG' | 'TOMBSTONE'`
  - `kappaLabel`: e.g., `κ-SOVEREIGN-01`, `κ-HEAD-04`, `κ-DAG-WITNESS-09`
  - `cacheTtlSec`: Resolver memory retention window (`15s`–`3600s`)
  - `botBudgetLimit`: Unverified host interaction ceiling before automatic `HALT` (`10`–`500 req/min`)
  - `parentHashDepth`: Verifier history depth (`1`–`32` blocks)
  - `authorityKeySig`: Local Vault `ed25519` cryptographic signature hex
  - `requestsPerMin`, `tlsStatus` (`'Valid' | 'Degraded'`), `proofLayerStatus` (`'Active' | 'Halted' | '410 Gone' | '503 Suspended'`)
- **Retracted Artifact Record (`tombstone.av`)**:
  - `artifactId` (e.g., `ART-7F3A-9C1D`), `domainContract`, `retractedAtUtc`, `reason` (`Contract Revoked`, `GDPR Erasure`, `Key Compromised`), `status` (`'410 Gone' | '503 Suspended'`), and `ed25519Proof`.
- **Staged `.holo` Deployment Package**:
  - `holoId`, `title`, `sourceStudio`, `pwehWitnessHash`, `parentDepthRequired`, `targetDomain`.

### Interactive Component & State Mapping

| Right Knob Position | Tool Name | CRT Canvas & Oscilloscope | Physical Control Mapping (`◄`/`►` Tab, Dimmers, Lower Buttons, Settings) |
| :--- | :--- | :--- | :--- |
| **Position 1** | **Active Domains** | Glowing `.av` domain cards with Contract Mode & $\kappa$-label; Oscilloscope shows `Requests: 42 | Local TLS: Valid | Proof Layer: Active`. | `◄`/`►`: Tab across `.av` cards & TTL/Budget controls. Dimmers: Scroll/Zoom (or adjust Cache TTL & Bot-Budget when focused). Buttons: Cycle Contract Mode / Verify Proof / Open Settings. |
| **Position 2** | **Contract Editor** | Visual `domain.av` schema wiring board & mechanical mode gears; Oscilloscope shows `ed25519` authority signature wave. | `◄`/`►`: Tab across mode gears (`IMMUTABLE`, `HEAD-POINTER`, `PWEH-DAG`). Button 3/4/5: Shift gear to `IMMUTABLE` / `HEAD-POINTER` / `PWEH-DAG` & **Record** (Re-sign with `ed25519` key). |
| **Position 3** | **DNS & TLS Routing** | Visual plumbing map (`.av` → `/etc/resolver/av` → `prime-server` → Local Root CA); Oscilloscope shows real-time TLS handshake. | `◄`/`►`: Tab across routing nodes. Loop / Action Button: Re-runs `npm run trust` to sync OS DNS resolver & Trust Store (blinks red if Local CA trust is lost). |
| **Position 4** | **Tombstones & Revocation** | Industrial **Red Zone** Retracted Artifacts Log + **Revocation Signal Monitor** oscilloscope (`410 Gone`, `-42.7 dB`, `410 Hz`) + lower read-only status bays. | `◄`/`►` (Rewind/Tab): Select active `.av` artifact. **Record** Button: Stages `tombstone.av` kill switch, flashes CRT warning, and routes to **Settings** for final `ed25519` confirmation. **Mute** Button: Toggles `503 Service Unavailable` temporary suspension. |
| **Position 5** | **Artifact Deployment** | `.holo` Loading Dock & Parent Hash Depth chain; Oscilloscope shows PWEH witness wave generation. | `◄`/`►`: Select staged `.holo` artifact & target `HEAD-POINTER` domain. Dimmer: Scroll/Zoom & Parent Hash Depth (`1`–`32`). **Play** Button: Publishes `.holo` & updates `av.lock`. **Fast-Forward** Button: Flushes local DNS cache immediately. |
