# Architectural Vectors Retro Intro Video & Universal-Symbol Console

Replace all floating hover tooltips with etched universal symbols across every hardware dial, dimmer, lock, and button on the ΛV 905 console, and introduce a 9-chapter retro CRT video on **Architectural Vectors — "The Story of the New Internet"** that opens paused on a Welcome Screen until Play is pressed.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following product decisions were confirmed during clarification and govern the implementation:

- **Audio & Narration Delivery (Confirmed)**: Turning on Audio enables synchronized spoken narration (Web Speech API), retro CRT closed captions inside the main screen, and a procedural retro synth score with chapter chimes and tape-scrub audio cues.
- **Hardware Controls in Default View (Confirmed)**: **Rewind** and **Forward** scrub smoothly along the continuous timeline with VHS tracking visuals; **Dimmer A** adjusts playback pace (`0.5×` to `1.8×`, defaulting to `1.0×`); **Dimmer B** dials live retro CRT glitch intensity (`0%` to `100%`, crystal-clear at rest and on the Welcome Screen).
- **Zero Tooltips — Universal Etched Symbols Everywhere (Confirmed)**: All floating hover/focus tooltips are removed entirely. Every control on the console — including both rotary dials (with lock symbols when locked), both vertical dimmers, and all eight push-buttons — communicates its purpose through laser-etched universal symbols.
- **Startup State (Confirmed)**: Default view boots paused on an **Architectural Vectors** Welcome Screen until the user presses hardware **Play**.

---

## 1. Overview & Core Concept

- **What It Does**: Transforms the default ΛV 905 viewport into an interactive 9-chapter retro CRT explainer film titled **"The Story of the New Internet"** about **Architectural Vectors (`.av`)**, while simplifying the physical hardware console into a purely iconographic, tooltip-free instrument.
- **Target Audience**: Kids, beginners, and curious newcomers who want a playful, story-driven, analogy-rich visual walkthrough of how math, `.av` documents, self-verifying polyglots, proof-of-work receipts, and optional blockchain bridges work together.
- **Key Value**: Pairs tactile retro-hardware interaction (real transport scrubbing, pace and glitch faders, color-synced mini-CRT feedback) with crystal-clear storytelling and an uncluttered dark-slate 905 faceplate free of popup tooltips.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Paused Welcome Screen (Zero-State)**:
   - On load, the main CRT rests in **Standby** on an **Architectural Vectors** Welcome Screen displaying a glowing open-book and `.av` vector emblem floating over a subtle horizon grid, with a concise prompt to press **Play** and toggle **Audio**.
   - Both rotary dials and the Agent Studio button remain visibly locked with etched padlock icons; the mini-screen holds its dim, slow electric-blue cylinder-and-water state.
2. **Playing the 9-Chapter Story**:
   - Pressing hardware **Play** launches Chapter `01 / 09` and smoothly steps through all nine illustrated scenes:
     1. *The Story of the New Internet* — Colorful opening book with floating `π` & `Σ` symbols (`"How to build your own internet."`)
     2. *Step 1 — The Language of Math* — Giant glowing recipe card with `1 + 1 = 2` and geometric triangle (`"Math is the universal language."`)
     3. *Step 2 — The Magic Typewriter (`.av`)* — Mechanical retro typewriter stamping math onto a glowing `.av` envelope with fingerprint seal (`"Type it on the .av document."`)
     4. *Step 3 — The Magical Transformation (The Polyglot)* — `.av` paper folding like origami into a glowing rotating 3D polyglot shape (`"The paper comes alive."`)
     5. *The Safety Badge* — The 3D shape holding a luminous emerald shield with a checkmark (`"It brings its own safety badge."`)
     6. *Step 4 — The New Internet We Own* — Math-symbol house with a white picket fence and a crossed-out "FOR SALE" sign (`"No more renting."`)
     7. *The Proof of Work (The Receipt)* — 3D shape printing a long, curling stream of verified math receipts (`"Every move makes a receipt."`)
     8. *The Big Bridge (The Blockchain)* — Luminous bridge linking a small home computer to a swirling starfield galaxy (`"Share when you're ready."`)
     9. *Try It Yourself!* — Big, friendly glowing Play emblem with `.av` in the center (`"The internet is yours."`)
   - Each chapter updates the main CRT procedural illustration, top broadcast headline, bottom closed-caption bar, 9-segment chapter progress rail, and mini-screen monochrome color tint.
3. **Interactive Playback, Scrubbing & Audio**:
   - **Rewind / Forward** scrub smoothly backward or forward across all nine chapters with a subtle VHS tracking band and crisp chapter switching.
   - **Pause** freezes playback and cancels active speech cleanly; pressing **Play** again resumes (or replays from Chapter 01 once the finale completes).
   - **Audio** toggles spoken narration (rate-synced to Dimmer A) and a warm procedural retro synth arpeggio tuned to each chapter's musical chord.
   - **Dimmer A** scales playback pace (`0.5×–1.8×`); **Dimmer B** blends subtle CRT phosphor warmth at low values into bold retro databend/chroma glitch when raised.
4. **Tooltip-Free Universal Symbol Console**:
   - Hovering or focusing any hardware control produces clean tactile highlight/active states with **zero floating tooltip cards**.
   - Etched universal symbols identify every control at a glance: channel/studio grid & tool/tuning sliders on the dials (plus lock glyphs while locked in default view), pace gauge on Dimmer A, glitch wave/bolt on Dimmer B, globe & lock/fingerprint on the mode toggles, and rewind, play, forward, audio, pause, and gear symbols on the lower six buttons.

### Visual Identity & Theme
- **Aesthetic Direction**: Dark-slate 905 architectural CRT broadcast console blending crisp procedural vector linework, horizon grids, soft phosphor bloom, and subtle scanlines—never muddying default readability with heavy static or neon clutter.
- **Color Palette & Mood**: Deep slate-950 (`#04070e` / `#080d18`) canvas occupying >60% of the screen, smoked-slate structural scrims (`rgba(5, 9, 18, 0.88)`) for broadcast captions, and a curated per-chapter accent palette (sky `#38bdf8`, violet `#a855f7`, cyan `#22d3ee`, emerald `#10b981`, amber `#f59e0b`, indigo `#818cf8`) that drives both the main art and the mini-CRT tint.
- **Typography & Hierarchy**: Bold, balanced display headlines (`Plus Jakarta Sans`, `text-wrap: balance`) pinned cleanly in the upper broadcast band, comfortable high-contrast closed captions (`14px–15px`, WCAG AA scrim) in the lower third, and tabular monospace (`JetBrains Mono`, `tabular-nums`) for chapter index (`01 / 09`) and VCR timecode (`00:00 / 01:54`). Zero pill capsules, zero pulsing status dots, and zero emoji clashes.
- **Spatial Composition**: Center artwork occupies an unobstructed middle stage (`y ≈ 18%–74%` of CRT height) so neither the top headline nor bottom closed-caption panel overlaps any illustration.

### Interactive Feedback & Motion
- Smooth real-time frame-rate-independent timeline stepping (`videoDt` clamped safely so playback and scrubbing stay true to wall-clock time on any GPU or software renderer).
- Gentle `≤ 200ms` tactile depression and accent glow on hardware symbols when pressed; subtle chapter splice transition without obscuring slide graphics.

---

## 3. Key Product Decisions & Trade-Offs

- **Pure Universal Iconography vs. Floating Tooltips**
  - *Chosen Approach*: Remove all floating tooltip popups and render permanently legible laser-etched SVG symbols on dials, dimmers, locks, and buttons while preserving native `aria-label` accessibility.
  - *Why*: Eliminates visual obstruction over the main CRT screen and fulfills the physical-hardware aesthetic where every control reads intuitively through universal symbols.
  - *Alternatives Considered*: Hover-only faded badges (rejected because the user asked to remove tooltips entirely).

- **Procedural Canvas2D Studio Scenes + Semantic DOM Captions**
  - *Chosen Approach*: Render all 9 animated Architectural Vectors scenes on the 1280×768 CRT canvas (mixing Vector, Horizon, Synth, Radar, Glitch, and Type studio motifs) while layering crisp selectable headlines, captions, and the 9-segment progress bar in a projected DOM overlay strictly inside the main CRT bounds.
  - *Why*: Guarantees smooth 60fps procedural animation (opening book, typing carriage, origami fold, spinning galaxy, curling receipt) alongside razor-sharp WCAG AA text that remains readable even when Dimmer B adds CRT glitch to the video layer.
  - *Alternatives Considered*: Baking text into the 2D canvas (rejected because CRT scanlines and glitch distortion degrade caption legibility for kids and beginners).

- **Calibrated Glitch Curve on Dimmer B**
  - *Chosen Approach*: Keep the Welcome Screen and default `22%` Dimmer B position crisp and distortion-free, ramping WebGL shader glitch, static, and chromatic split smoothly as Dimmer B moves above `25%` or while scrubbing.
  - *Why*: Ensures first impressions and every story slide look vivid and clean by default while still rewarding playful experimentation with the retro Glitch fader.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Flow

```text
┌──────────────────────────────────────────────────────────────────────┐
│                     ΛV 905 Hardware Console Layer                    │
│  [Locked Dials + Etched Icons]  [Dimmer A: Pace]  [Dimmer B: Glitch] │
│  [Global / Locked Agent]   [« Rewind] [▶ Play] [» Fwd]               │
│                            [Audio]    [⏸ Pause] [⚙ Settings]         │
└───────────────────┬───────────────────────────────┬──────────────────┘
                    │ State Actions                 │ Real-Time Tick
                    ▼                               ▼
┌────────────────────────────────────┐   ┌─────────────────────────────┐
│   Deterministic Timeline & State   │   │   3D CRT Scene Controller   │
│  • 9-Slide Architectural Vectors   │──▶│  • Real-time video clock    │
│    deck (titles, scripts, chords)  │   │  • Calibrated CRT shader    │
│  • Paused Welcome -> Play -> End   │   │    (uGlitch/uChroma/uStatic)│
│  • Smooth Rewind/Forward stepper   │   │  • Main 1280×768 Canvas     │
└───────────────────┬────────────────┘   │  • Mini-CRT Color Sync      │
                    │                    └──────────────┬──────────────┘
                    ▼                                   ▼
┌────────────────────────────────────┐   ┌─────────────────────────────┐
│   Broadcast CRT DOM Overlay        │   │   Procedural Audio & Voice  │
│  • Welcome Screen (paused standby) │   │  • Web Speech API narrator  │
│  • Chapter Header & VCR Timecode   │   │    (rate-synced to Pace)    │
│  • Closed Captions + 9-Seg Rail    │   │  • Web Audio retro synth    │
└────────────────────────────────────┘   │    arpeggio & scrub cues    │
                                         └─────────────────────────────┘
```

### Data Model & State
- **Architectural Vectors Deck**: Immutable 9-chapter dataset containing each chapter's index (`01`–`09`), title, exact on-screen headline, exact spoken narration script, duration, studio visual blend label, primary/secondary phosphor colors, spill light hex, and 3-note synth chord.
- **Playback State**: `introStarted` (`false` on boot for paused Welcome Screen), `transportState` (`'pause'` on boot, switching to `'play'`, `'forward'`, `'rewind'`, `'pause'`), `introSlideIndex` (`0`–`8`), `introRestartId` (replay trigger), `lowSensorySpeed` (Dimmer A pace), and `lowSensoryGlow` (Dimmer B glitch).
- **Pure Timeline Resolvers**: Deterministic functions mapping elapsed seconds, delta time, transport mode, and dimmer values into an `IntroTimelineSnapshot` (`phase`, `slideIndex`, `slideProgress`, `totalProgress`, `transitionBurst`), covered by automated unit tests.

### Interactive Component & State Mapping
- **Press Play (on Welcome / Paused / Finale)**: Sets `introStarted = true`, transitions `transportState` to `'play'` (resetting to `00:00` if at Finale), fires chapter audio chime, and starts Web Speech narration + retro synth arpeggio when Audio is enabled.
- **Press Rewind / Forward**: Sets `transportState` to `'rewind'` / `'forward'`, cancels active narration to avoid overlapping speech while scrubbing, plays a subtle tape-scrub audio cue, renders the animated VHS tracking band, and smoothly traverses chapters with automatic boundary clamping at `00:00` and finale.
- **Press Pause**: Freezes the timeline, cancels active speech synthesis, softens the synth score, and keeps the current frame and caption clearly visible.
- **Toggle Audio**: Immediately starts or stops synchronized narration and chapter synth arpeggio without resetting the video position.
- **Adjust Dimmer A / Dimmer B**: Immediately updates playback speed (`0.5×–1.8×`), narration speech rate, live CRT glitch shader uniforms, and canvas databend post-processing.
- **Unlock Global Studio / Settings Login -> Agent Studio**: Preserves all existing workstation modes, unlocks rotary dials (replacing etched lock glyphs with active channel/tool indicators), and cleanly pauses intro narration/score when leaving the default view.
