# Default View CRT Video Channels, Active Knobs & Vertical Dimmer Fix

This update repairs vertical pointer dragging on both hardware dimmer faders, activates the rotary knobs in the default workstation view with the Left Knob starting straight down at Position 0 (Welcome Intro), adds six CRT video broadcast decks for Positions 1–6 (Document Library, Privacy Policy, Terms of Service, Disclaimer, About Us, and Contact & Community), and reassigns the default-view dimmers to **Page Scroll** and **Zoom In**.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following design and interaction choices incorporate your confirmed preferences:

- **Confirmed Decision 1 — Default Left Knob Layout (Position 0 Down + Positions 1–6)**: The Left Knob starts at Position 0 (straight down at 6:00) on the paused Welcome Intro video screen, and rotates through Position 1 (Document Library), Position 2 (Privacy Policy), Position 3 (Terms of Service), Position 4 (Disclaimer), Position 5 (About Us), and Position 6 (Contact & Community).
- **Confirmed Decision 2 — CRT Video Broadcast Format**: Every channel on Positions 0–6 renders as an animated CRT video deck inside the Main CRT screen—starting on a paused broadcast title screen until **Play** is pressed, complete with animated vector canvas graphics, chapter scene bar, timecode readout, and optional voice-over narration.
- **Confirmed Decision 3 — Right Knob Scoped to Document Library**: In the default view, the Right Knob is dedicated to stepping through the documents and chapters inside Position 1 (**Document Library**).
- **Confirmed Decision 4 — Default Dimmers Set to Page Scroll & Zoom In**: In the default view, the Left Dimmer controls **Page Scroll** and the Right Dimmer controls **Zoom In**, while the bezel edge color and glitch distortion controls are removed from the default-view dimmers (reserved for Art Studio settings).

---

## 1. Overview & Core Concept

- **What It Does**: Transforms the default workstation view into a multi-channel CRT broadcast deck where operators can immediately turn the physical Left Knob from the straight-down Welcome Intro (Position 0) across six dedicated CRT video broadcasts, inspect the Document Library with the Right Knob, and smoothly scroll or zoom the CRT viewport using the two vertical dimmer faders.
- **Target Audience / Persona**: Operators and visitors exploring the ΛV-PRIME workstation who want an authentic, tactile CRT broadcast experience for onboarding, document inspection, and core protocol policies without webpage-style scrolling layouts.
- **Key Value**: Eliminates inverted/laggy fader dragging and replaces locked default-view knobs with an intuitive, self-contained CRT broadcast channel selector.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Launch at Position 0 (Straight Down)**: The workstation boots with the Left Knob pointing straight down (Position 0), displaying the paused **Welcome Intro** title card (`The Story of the New Internet`). Pressing **Play** on the lower hardware panel starts the 9-chapter animated CRT broadcast.
  2. **Switching Default CRT Video Channels (Positions 1–6)**: Turning the Left Knob clockwise transitions the Main CRT through six video broadcast channels, each opening on its own paused CRT broadcast title screen until **Play** is pressed:
     - **Position 1 — Document Library**: Animated CRT video showcase of `.av` Architectural Vector documents and interactive blueprints. Turning the **Right Knob** steps directly through the library's featured `.av` documents and chapters.
     - **Position 2 — Privacy Policy**: Multi-chapter CRT video broadcast illustrating zero-telemetry local execution, device-bound keys, and explicit `.av` artifact handoff.
     - **Position 3 — Terms of Service**: Multi-chapter CRT video broadcast covering sovereign operator custody, self-authenticating certificates, and cryptographic verification rules.
     - **Position 4 — Disclaimer**: Multi-chapter CRT video broadcast detailing deterministic mathematical proof guarantees, local seed custody, and air-gapped operation.
     - **Position 5 — About Us**: Multi-chapter CRT video broadcast presenting the Architectural Vectors philosophy, mechanical blueprint heritage, and the ΛV-PRIME workstation architecture.
     - **Position 6 — Contact & Community**: Multi-chapter CRT video broadcast highlighting peer-to-peer `.av` exchange protocols, open specification stewardship, and operator community relays.
  3. **Vertical Dimmer Faders (Page Scroll & Zoom In)**:
     - Dragging **Left Dimmer (Dimmer A)** smoothly upward or downward adjusts **Page Scroll** across the active CRT frame and caption/document viewport without directional inversion.
     - Dragging **Right Dimmer (Dimmer B)** smoothly upward or downward adjusts **Zoom In** (`100%` at the bottom to `160%` magnification at the top) inside the Main CRT aperture.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Tactile retro-futuristic industrial CRT broadcast deck with vector phosphor diagrams, crisp tabular timecodes, and zero webpage chrome.
  - *Color Palette & Mood*: Deep cathode-tube obsidian (`#04070e` / `#060b16`), classic sky-blue vector phosphor (`#38bdf8`), amber gold accents (`#fbbf24`), and emerald verification highlights (`#10b981`), with a fixed dark-slate and titanium bezel finish in the default view.
  - *Typography & Hierarchy*: `Chakra Petch` for broadcast titles and chapter headers, paired with `JetBrains Mono` (`tabular-nums`) for timecodes, chapter counters, and cryptographic digests.
- **Interactive Feedback & Motion**:
  - Physical 3D knob detents and Web Audio mechanical detent clicks synchronize with every Left Knob channel switch and Right Knob Document Library step.
  - Vertical dimmer fader caps track the pointer 1:1 along the vertical slot (`touch-none`, pointer capture active from `pointerdown` through `pointerup`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Replace Competing Horizontal `<input type="range">` Overlay with Pure Vertical Slider Surface**:
  - *Chosen Approach*: Remove the unoriented `<input type="range">` overlay inside the dimmer hit boxes and implement an ARIA-compliant vertical slider (`role="slider"`, `aria-orientation="vertical"`, `tabIndex={0}`) driven by pointer-captured vertical coordinate math and keyboard arrow keys.
  - *Why*: Standard HTML `<input type="range">` defaults to horizontal left-to-right dragging, which intercepted pointer events over the vertical 3D fader slot and caused dragging to fight between X and Y axes or feel inverted.
  - *Alternatives Considered*: CSS `writing-mode: vertical-lr` on `<input type="range">`, which still behaves inconsistently across browser engines when combined with `setPointerCapture` on the parent container.
- **Decision 2 — Unified Multi-Channel CRT Broadcast Deck Engine**:
  - *Chosen Approach*: Model all seven default-view Left Knob positions (Position 0 Down + Positions 1–6) as structured multi-chapter CRT video decks with dedicated canvas vector animations, paused title cards, chapter bars, and speech narration.
  - *Why*: Ensures Positions 1–6 look and behave like authentic CRT video broadcasts rather than text-heavy HTML webpages, while reusing the physical hardware transport buttons (`Play`, `Pause`, `Rewind`, `Forward`, `Audio`).
- **Decision 3 — Default-View Dimmers Dedicated to Page Scroll & Zoom In**:
  - *Chosen Approach*: Map Dimmer A to vertical viewport scroll (`0%–100%`) and Dimmer B to CRT viewport magnification (`100%–160%`) in the default view, keeping bezel color and glitch distortion inactive in the default view.
  - *Why*: Gives operators practical inspection controls (scrolling and zooming into `.av` certificates, diagrams, and captions) while keeping the default broadcast signal clean and artifact-free.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        ΛV-PRIME Workstation State                          │
│  • defaultChannelIndex: 0 (Down: Welcome Intro) | 1..6 (Broadcast Decks)   │
│  • docLibraryIndex: 0..N (Stepped by Right Knob when Channel == 1)         │
│  • defaultPageScroll (Dimmer A: 0..1) & defaultZoomLevel (Dimmer B: 0..1)  │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
                    ▼                                    ▼
┌───────────────────────────────────────┐  ┌─────────────────────────────────┐
│     3D / 2D CRT Stage & Renderers     │  │   Hardware Control Projection   │
│  • MainStageRenderer & VideoRenderer  │  │  • Left Knob: 0 (6:00) + 1..6   │
│    - Ch 0: Welcome Intro (9 slides)   │  │  • Right Knob: Active on Ch 1   │
│    - Ch 1: Document Library Video     │  │    (Document Library selector)  │
│    - Ch 2: Privacy Policy Video       │  │  • Dimmer A: Vertical Scroll    │
│    - Ch 3: Terms of Service Video     │  │    (1:1 pointer capture drag)   │
│    - Ch 4: Disclaimer Video           │  │  • Dimmer B: Viewport Zoom In   │
│    - Ch 5: About Us Video             │  │    (1:1 pointer capture drag)   │
│    - Ch 6: Contact & Community Video  │  │  • Lower 6 Switches: Transport  │
└───────────────────┬───────────────────┘  └─────────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                    Main CRT Broadcast Overlay & Viewport                   │
│  • Paused Title Card until Play is pressed on each channel                 │
│  • Applies Dimmer B Zoom (1.0x–1.6x) and Dimmer A Vertical Page Scroll     │
│  • Interactive Chapter Scene Bar + Optional Web Speech Narration           │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Default Channel Deck Registry**: Seven complete CRT broadcast video decks indexed `0` through `6`:
    - `0` (6:00 Down): *Welcome Intro — The Story of the New Internet* (9 chapters)
    - `1` (Pos 1): *Document Library — Architectural Vector (.av) Catalog* (multi-chapter video showcase where each chapter spotlights a core `.av` document blueprint selectable via the Right Knob)
    - `2` (Pos 2): *Privacy Policy — Zero-Telemetry Local Custody* (multi-chapter video deck)
    - `3` (Pos 3): *Terms of Service — Sovereign Operator Protocol* (multi-chapter video deck)
    - `4` (Pos 4): *Disclaimer — Cryptographic Proof & Seed Custody* (multi-chapter video deck)
    - `5` (Pos 5): *About Us — Architectural Vectors & ΛV-PRIME* (multi-chapter video deck)
    - `6` (Pos 6): *Contact & Community — Peer-to-Peer Relay Network* (multi-chapter video deck)
  - **Default-View State Fields**:
    - Left Knob defaults to `demoMode: true` (Position 0 straight down at 6:00) in `low-sensory` mode, and turning it steps smoothly across `0` (Down) and `1..6` around the dial.
    - Dimmer A (`lowSensorySpeed`, initialized to `0.0` at rest) drives **Page Scroll** (`0%` to `100%`).
    - Dimmer B (`lowSensoryGlow`, initialized to `0.0` at rest) drives **Zoom In** (`100%` to `160%`), while `getActiveGlitchLevel` returns `0` and `getBezelColorProfile` returns the fixed default Slate Titanium profile in the default view.
- **Interactive Component & State Mapping**:
  - **Dimmer Dragging (`dimmer-a`, `dimmer-b`)**: Tracking active pointer ID via `useRef` on `onPointerDown`, computing `clamp01(1 - (e.clientY - rect.top) / rect.height)` so top of slot = `1.0` (`100%`) and bottom of slot = `0.0` (`0%`), updating continuously on `onPointerMove` while captured, and releasing on `onPointerUp` / `onPointerCancel`.
  - **Left Knob in Default View**: Unlocked at all times; switching between Position 0 (Down) and Positions 1–6 loads the corresponding CRT broadcast video deck in its paused title-card state (`introStarted: false`, `transportState: 'pause'`) ready to play when the hardware **Play** button is pressed.
  - **Right Knob in Default View**: Active when the Left Knob is at Position 1 (**Document Library**), stepping across the library's `.av` document chapters and updating both the 3D knob detent angle and the CRT broadcast scene.
