# Document Library EPUB Channel Guide & Personal Reading Library

Transform the Document Library CRT screen (Left Knob Position 1 in default mode) into an interactive **EPUB Channel Guide** and **Personal Reading Library** navigated with the hardware arrow controls (`◄` / `►`) and opened with the Play button (`▶`), while keeping the Right Knob locked in the Document Library and enabling local `.epub` file imports in Settings.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural and UX decisions incorporate your confirmed answers from Phase 1:

- **Confirmed Decision 1 — Unlimited Genre Channels Inside the Guide & Locked Right Knob**: All genre channels live directly inside the on-screen Channel Guide slides so the guide can scale to an unlimited number of channels and books. The Right Knob remains locked (`isRightKnobLocked = true`) while on the Document Library screen.
- **Confirmed Decision 2 — Arrow Navigation & Play Button Launches CRT EPUB Reader**: Using the hardware arrow buttons (`◄` / `►`) moves the selection through the Channel Guide slides/entries. Pressing Play (`▶`) opens the highlighted `.epub` title in the full CRT EPUB Reader with narrated playback, arrow chapter stepping (`◄` / `►`), and Dimmer A/B page scroll and zoom (`100%`–`160%`).
- **Confirmed Decision 3 — Local `.epub` Import & Personal Library Channel in Settings**: Users can import `.epub` files (and optionally assign or create genre channels) via the Settings flyout. Imported books are parsed client-side and persisted locally so the workstation doubles as a sovereign personal reading library.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces the static 6-slide blueprint deck on Channel 01 (`Document Library`) with a retro CRT **EPUB Channel Guide** organized by information taxonomy and genre channels, paired with an integrated **CRT EPUB Reader** and a client-side `.epub` importer.
- **Core Genre Channels & Taxonomy**:
  1. **CH 101 · Workstation Systems & Components**: Core technical manuals for the systems and components the ΛV-PRIME workstation relies on (`av-schema-spec.epub`, `prime-server-ca.epub`, `ed25519-vault-crypt.epub`, `kuramoto-qiskit-runtime.epub`).
  2. **CH 102 · Computer Development**: Deterministic software architecture, local-first operating systems, and verifiable state machines (`local-first-os.epub`, `deterministic-compute.epub`).
  3. **CH 103 · Civic Infrastructure**: Public digital commons, municipal mesh routing, and cooperative library networks (`civic-mesh-protocols.epub`, `public-commons-charter.epub`).
  4. **CH 104 · Liberation Movement History**: Historical chronicles of the digital liberation movement, cypherpunk self-custody, and post-landlord web homesteading (`liberation-movement-history.epub`, `zero-rent-homesteads.epub`).
  5. **CH 105 · Cryptographic Proofs & Protocols**: Reference guides on content-addressed `.av` sealing, PWEH computation witnesses, and cipher suites (`pweh-witness-handbook.epub`, `csl-gate-verification.epub`).
  6. **CH 106+ · Personal Reading Library (My Shelf & Custom Channels)**: User-imported `.epub` books and user-defined genre channels persisted locally on the device.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Tuning to the Document Library**: Turning the Left Knob from `0` (Welcome Intro) to `1` (`01 Document Library`) displays the **EPUB Channel Guide** on the Main CRT while the Right Knob stays locked.
  2. **Navigating the Channel Guide with Arrow Controls**:
     - Pressing the hardware arrow buttons (`◄` Rewind `btn-0` / `►` Forward `btn-2`) steps through the channel guide slides and highlights each EPUB program across the genre taxonomy rows.
     - Turning Dimmer A scrolls vertically through the channel guide listing; turning Dimmer B scales the CRT typography (`100%` to `160%`).
  3. **Playing an EPUB (`▶` Play Button)**:
     - Pressing Play (`▶` `btn-1`) opens the highlighted `.epub` book in the **CRT EPUB Reader** and begins narrated reading of the current chapter.
     - Inside the EPUB Reader, `◄` and `►` step across the book's chapters, `❚❚` pauses/resumes narration, Replay (`btn-5`) returns to the Channel Guide view, Dimmer A scrolls the chapter prose, and Dimmer B adjusts reader magnification.
  4. **Importing `.epub` Books in Settings**:
     - Pressing Settings (`btn-5` or opening the Settings flyout) provides an **EPUB Library** panel where users can upload `.epub` files from their device, choose an existing genre channel or type a new channel name, and manage their saved books.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Classic broadcast cable-guide grid merged with high-contrast archival CRT typography inside the curved phosphor bezel.
  - *Color Palette & Mood*: Deep slate-950 CRT background (`#04070e` / `#090d16`), slate structural surfaces (`#0f172a` with `1px` `#1e293b` hairline dividers), sky-cyan channel call-signs (`#38bdf8`), and emerald active selection (`#10b981`).
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for book titles and chapter prose (15px–18px with 1.65 line-height for comfortable CRT reading), paired with `JetBrains Mono` (`tabular-nums`) for channel numbers (`CH 101`), EPUB spine counts, and chapter timecodes.
  - *Zero-Pill Discipline*: Genre taxonomy labels, author credits, chapter counts, and publication dates render as clean inline text separated by `·` rather than pill badges.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Client-Side Zero-Dependency EPUB ZIP Container Parser**
  - *Chosen Approach*: Implement a self-contained browser-native `.epub` parser using `DecompressionStream('deflate-raw')` and `DOMParser` to read the standard EPUB ZIP structure (`META-INF/container.xml` → OPF manifest/metadata/spine → XHTML chapter documents) directly in the browser without external server round-trips.
  - *Why*: Preserves 100% offline/local sovereignty while allowing users to drop any standard DRM-free `.epub` file into their workstation and read or listen to it immediately.
- **Decision 2: Channel Guide Embedded Inside the Document Library Slides**
  - *Chosen Approach*: Each channel / EPUB entry in the library maps to a navigable slide/slot in the Document Library CRT view, with arrow buttons (`◄` / `►`) stepping through the guide in Browse mode and stepping through EPUB chapters in Reader mode.
  - *Why*: Keeps all interaction unified on the physical hardware console controls (`◄`, `▶`, `►`, `❚❚`, Dimmer A, Dimmer B) with zero on-screen clutter.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌───────────────────────────────────────────────────────────────────────────┐
│                   Hardware Console Controls (Default Mode)                │
│  Left Knob = Pos 1 (Document Library)  │  Right Knob = Locked             │
│  ◄ / ► Arrows = Navigate Guide/Chapter │  ▶ Play = Open EPUB & Narrate    │
│  Dimmer A = Scroll Guide / Book Prose  │  Dimmer B = CRT Zoom (100%-160%) │
└───────────────────┬───────────────────────────────────────┬───────────────┘
                    │                                       │
                    ▼                                       ▼
┌───────────────────────────────────────┐   ┌───────────────────────────────┐
│     Local EPUB Library Store          │   │   Settings Flyout Importer    │
│  • Curated Genre Channels (CH 101-106)│◄──┤  • Client-Side .epub ZIP/OPF  │
│  • User-Imported .epub Books          │   │    XHTML Chapter Extractor    │
│  • Custom Genre Taxonomy Channels     │   │  • Channel Assignment & Shelf │
│  • Saved Chapter & Scroll Progress    │   │    Management                 │
└───────────────────┬───────────────────┘   └───────────────────────────────┘
                    │
                    ▼
┌───────────────────────────────────────────────────────────────────────────┐
│              Document Library CRT Screen (Channel 01 Overlay)             │
│  ┌─────────────────────────────────┐   ┌───────────────────────────────┐  │
│  │ Mode A: EPUB Channel Guide Grid │   │ Mode B: CRT EPUB Book Reader  │  │
│  │ • Unlimited Genre Channel Rows  │──►│ • Chapter Header & Taxonomy   │  │
│  │ • Active EPUB Synopsis & Spine  │◄──│ • Scrollable/Zoomable Prose   │  │
│  │ • Arrow Selection & Play Prompt │   │ • Web Speech Chapter Narration│  │
│  └─────────────────────────────────┘   └───────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **`EpubChannelCategory`**: `{ id, channelNumber, name, taxonomyPath, description, accentHex }` — supports the built-in genre channels (`CH 101` Workstation Systems, `CH 102` Computer Development, `CH 103` Civic Infrastructure, `CH 104` Liberation History, `CH 105` Cryptographic Proofs, `CH 106` Personal Reading Library) plus unlimited user-added channels.
- **`EpubBookRecord`**: `{ id, channelId, title, author, epubFileName, taxonomyTags, summary, publishedYear, isUserImported, chapters: Array<{ number, title, paragraphs: string[], narrationText: string }> }`.
- **Right Knob Lock (`isRightKnobLocked`)**: Returns `true` for all default broadcast channels (`workstationMode === 'low-sensory'`) unless `cryptSetupOpen` is active, ensuring the Right Knob stays locked on the Document Library screen.
