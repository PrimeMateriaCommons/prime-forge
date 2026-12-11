export interface EpubChapter {
  number: number;
  title: string;
  paragraphs: readonly string[];
  narrationText: string;
}

export interface LinkedChannelAppSegment {
  slotCode: string;
  title: string;
  streamUrl: string;
  description: string;
  narrationText: string;
}

export interface LinkedChannelApp {
  id: string;
  name: string; // e.g. "Pluto TV", "Internet Archive TV", "NASA+ Live"
  url: string; // e.g. "https://pluto.tv/us/live-tv"
  category: string; // e.g. "Live FAST TV · 24/7 Broadcast"
  segments: readonly LinkedChannelAppSegment[];
}

export interface EpubChannelCategory {
  id: string;
  channelNumber: number; // e.g. 101, 102, 103...
  callSign: string; // e.g. "CH 101"
  name: string;
  taxonomyPath: string; // e.g. "Systems · Hardware · Core Runtime"
  description: string;
  accentHex: string;
  isCustom?: boolean;
  linkedApp?: LinkedChannelApp;
}

export interface EpubBookRecord {
  id: string;
  channelId: string;
  title: string;
  author: string;
  epubFileName: string;
  taxonomyTags: string; // unboxed · separated taxonomy metadata
  summary: string;
  publishedYear: string;
  isUserImported?: boolean;
  importedAt?: string;
  chapters: readonly EpubChapter[];
}

export interface EpubChannelGuideRow {
  flatIndex: number; // 0..N-1 across the entire channel guide
  channelIndex: number; // 0..C-1
  channel: EpubChannelCategory;
  bookIndexInChannel: number;
  book: EpubBookRecord;
}

export interface EpubChannelSegmentSlot {
  segmentIndex: number; // 0..S-1 horizontal slot index within the channel
  slotCode: string; // e.g. "SEG 01", "SEG 02" (replaces conventional TV time slots)
  channel: EpubChannelCategory;
  book: EpubBookRecord;
  bookIndexInChannel: number;
  chapter: EpubChapter;
  chapterIndexInBook: number;
  linkedApp?: LinkedChannelApp;
  appStreamUrl?: string;
}

export interface EpubChannelGuideChannelEntry {
  channelIndex: number; // 0..C-1 vertical row index (controlled by Right Knob)
  channel: EpubChannelCategory;
  books: readonly EpubBookRecord[];
  segments: readonly EpubChannelSegmentSlot[];
}

const CUSTOM_CHANNELS_STORAGE_KEY = 'avprime_epub_custom_channels_v1';
const IMPORTED_BOOKS_STORAGE_KEY = 'avprime_epub_imported_books_v1';
const READING_PROGRESS_STORAGE_KEY = 'avprime_epub_reading_progress_v1';
const LINKED_APPS_STORAGE_KEY = 'avprime_epub_channel_linked_apps_v1';

export const CHANNEL_APP_PRESETS: readonly LinkedChannelApp[] = [
  {
    id: 'app-pluto-tv',
    name: 'Pluto TV',
    url: 'https://pluto.tv/us/live-tv',
    category: 'Live FAST TV · 24/7 Streaming Channels',
    segments: [
      {
        slotCode: 'SEG 01',
        title: 'Pluto TV — Science & Space Live Feed',
        streamUrl: 'https://pluto.tv/us/live-tv/science',
        description:
          '24/7 live science, astrophysics, and engineering documentary broadcast linked via Pluto TV.',
        narrationText:
          'Pluto TV Segment 1: Science and Space Live Feed. Continuous twenty-four seven science and astrophysics documentary broadcast.',
      },
      {
        slotCode: 'SEG 02',
        title: 'Pluto TV — History & Liberation Chronicles',
        streamUrl: 'https://pluto.tv/us/live-tv/history',
        description:
          'Continuous historical archives, civic documentaries, and investigative reporting on Pluto TV.',
        narrationText:
          'Pluto TV Segment 2: History and Liberation Chronicles. Continuous historical archives and civic documentaries.',
      },
      {
        slotCode: 'SEG 03',
        title: 'Pluto TV — Classic Sci-Fi & Cybernetics Cinema',
        streamUrl: 'https://pluto.tv/us/live-tv/sci-fi',
        description:
          'Retro-futuristic cinema, speculative technology, and classic sci-fi television marathons.',
        narrationText:
          'Pluto TV Segment 3: Classic Sci-Fi and Cybernetics Cinema. Retro-futuristic cinema and classic science fiction marathons.',
      },
    ],
  },
  {
    id: 'app-archive-org',
    name: 'Internet Archive TV',
    url: 'https://archive.org/details/movies',
    category: 'Public Domain Cinema · Computer Chronicles',
    segments: [
      {
        slotCode: 'SEG 01',
        title: 'Computer Chronicles (1983–2002) Archive',
        streamUrl: 'https://archive.org/details/computerchronicles',
        description:
          'Full broadcast archive of classic personal computing hardware, UNIX workstations, and early networking.',
        narrationText:
          'Internet Archive TV Segment 1: The Computer Chronicles broadcast archive covering classic personal computing and early workstations.',
      },
      {
        slotCode: 'SEG 02',
        title: 'Prelinger Civic & Industrial Film Commons',
        streamUrl: 'https://archive.org/details/prelinger',
        description:
          'Historical educational, civic infrastructure, and urban planning films from the Prelinger collection.',
        narrationText:
          'Internet Archive TV Segment 2: Prelinger Civic and Industrial Film Commons.',
      },
    ],
  },
  {
    id: 'app-tubi-tv',
    name: 'Tubi TV',
    url: 'https://tubitv.com/live',
    category: 'Free Ad-Supported Live & On-Demand TV',
    segments: [
      {
        slotCode: 'SEG 01',
        title: 'Tubi Live — Civic News & Documentary Desk',
        streamUrl: 'https://tubitv.com/live',
        description:
          'Live documentary and news streams routed into the CRT channel guide.',
        narrationText:
          'Tubi TV Segment 1: Civic News and Documentary Desk live stream.',
      },
      {
        slotCode: 'SEG 02',
        title: 'Tubi On-Demand — Science & Technology Library',
        streamUrl: 'https://tubitv.com/category/documentary',
        description:
          'On-demand science, legal, and financial documentaries linked to the workstation channel.',
        narrationText:
          'Tubi TV Segment 2: On-Demand Science and Technology documentary library.',
      },
    ],
  },
  {
    id: 'app-nasa-tv',
    name: 'NASA+ Live',
    url: 'https://plus.nasa.gov/',
    category: 'Orbital Telemetry · Deep Space Broadcast',
    segments: [
      {
        slotCode: 'SEG 01',
        title: 'NASA+ ISS Orbital Telemetry & Earth Views',
        streamUrl: 'https://plus.nasa.gov/',
        description:
          'Live orbital downlinks, mission control audio, and deep-space telescope briefings.',
        narrationText:
          'NASA Plus Live Segment 1: International Space Station orbital telemetry and live Earth downlinks.',
      },
      {
        slotCode: 'SEG 02',
        title: 'Artemis & Deep Space Network Briefings',
        streamUrl: 'https://plus.nasa.gov/',
        description:
          'Planetary science, solar physics, and lunar infrastructure engineering reports.',
        narrationText:
          'NASA Plus Live Segment 2: Artemis and Deep Space Network engineering briefings.',
      },
    ],
  },
] as const;

export function buildLinkedChannelApp(params: {
  presetId?: string;
  customAppName?: string;
  customAppUrl?: string;
}): LinkedChannelApp | undefined {
  const { presetId, customAppName, customAppUrl } = params;
  if (!presetId || presetId === 'none') {
    if (!customAppName?.trim() && !customAppUrl?.trim()) return undefined;
  }
  const preset = CHANNEL_APP_PRESETS.find((p) => p.id === presetId);
  if (preset && presetId !== 'custom') {
    const overrideUrl = customAppUrl?.trim() || preset.url;
    const overrideName = customAppName?.trim() || preset.name;
    return {
      ...preset,
      name: overrideName,
      url: overrideUrl,
    };
  }
  const cleanName = customAppName?.trim() || 'Pluto TV';
  const cleanUrl =
    customAppUrl?.trim() ||
    (cleanName.toLowerCase().includes('pluto')
      ? 'https://pluto.tv/us/live-tv'
      : 'https://pluto.tv/us/live-tv');
  return {
    id: `app-custom-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: cleanName,
    url: cleanUrl,
    category: 'Linked Broadcast App · Live Stream Deck',
    segments: [
      {
        slotCode: 'SEG 01',
        title: `${cleanName} — Primary Live Stream`,
        streamUrl: cleanUrl,
        description: `Live interactive broadcast stream linked from ${cleanName} (${cleanUrl}).`,
        narrationText: `${cleanName} Segment 1: Primary Live Stream linked at ${cleanUrl}.`,
      },
      {
        slotCode: 'SEG 02',
        title: `${cleanName} — On-Demand Channel Deck`,
        streamUrl: cleanUrl,
        description: `Secondary on-demand program deck and channel guide relay for ${cleanName}.`,
        narrationText: `${cleanName} Segment 2: On-Demand Channel Deck.`,
      },
    ],
  };
}

export const BUILTIN_EPUB_CHANNELS: readonly EpubChannelCategory[] = [
  {
    id: 'ch-intro-onboarding',
    channelNumber: 100,
    callSign: 'CH 100',
    name: 'Intro, Orientation & Onboarding',
    taxonomyPath: 'Intro Story · Device Overview · Orientation & Onboarding',
    description:
      'Start here: the Architectural Vectors intro story, a two-part walkthrough of ΛV-PRIME hardware and modes, and step-by-step operator orientation and Vault onboarding.',
    accentHex: '#22d3ee',
  },
  {
    id: 'ch-workstation-systems',
    channelNumber: 101,
    callSign: 'CH 101',
    name: 'Workstation Systems & Components',
    taxonomyPath: 'Systems · Hardware · Core Runtime',
    description:
      'Complete technical documentation for the systems, cryptographic primitives, and runtime components the ΛV-PRIME workstation relies on.',
    accentHex: '#38bdf8',
  },
  {
    id: 'ch-computer-development',
    channelNumber: 102,
    callSign: 'CH 102',
    name: 'Computer Development & Architecture',
    taxonomyPath: 'Computing · Local-First OS · Deterministic State',
    description:
      'Operating system architecture, deterministic computation, zero-cloud persistence, and verifiable software engineering.',
    accentHex: '#22d3ee',
  },
  {
    id: 'ch-civic-infrastructure',
    channelNumber: 103,
    callSign: 'CH 103',
    name: 'Civic Infrastructure & Public Commons',
    taxonomyPath: 'Civic Tech · Municipal Mesh · Cooperative Relays',
    description:
      'Public digital utilities, peer-to-peer knowledge commons, community library protocols, and municipal resolver networks.',
    accentHex: '#10b981',
  },
  {
    id: 'ch-liberation-history',
    channelNumber: 104,
    callSign: 'CH 104',
    name: 'History of the Liberation Movement',
    taxonomyPath: 'History · Cypherpunk Archives · Digital Self-Determination',
    description:
      'Historical chronicles of the digital liberation movement, post-landlord web homesteading, and cryptographic self-custody.',
    accentHex: '#f59e0b',
  },
  {
    id: 'ch-crypto-protocols',
    channelNumber: 105,
    callSign: 'CH 105',
    name: 'Cryptographic Proofs & Protocols',
    taxonomyPath: 'Cryptography · PWEH Witnesses · CSL Gate',
    description:
      'Reference manuals on content-addressed sealing, Proof-of-Work execution witnesses, and zero-trust transport verification.',
    accentHex: '#a78bfa',
  },
  {
    id: 'ch-personal-library',
    channelNumber: 106,
    callSign: 'CH 106',
    name: 'Personal Reading Library',
    taxonomyPath: 'Personal Shelf · Imported EPUBs · Operator Collection',
    description:
      'Your sovereign reading shelf. Import standard .epub books in Settings to read and listen on the CRT screen.',
    accentHex: '#34d399',
  },
  {
    id: 'ch-science',
    channelNumber: 107,
    callSign: 'CH 107',
    name: 'Science & Empirical Systems',
    taxonomyPath: 'Science · Coupled Oscillators · Reproducible Physics',
    description:
      'Open-access scientific monographs on nonlinear dynamics, quantum measurement verification, and reproducible computational experiments.',
    accentHex: '#38bdf8',
  },
  {
    id: 'ch-health',
    channelNumber: 108,
    callSign: 'CH 108',
    name: 'Health & Bio-Sovereignty',
    taxonomyPath: 'Health · Patient-Custodied Records · Low-Sensory Ergonomics',
    description:
      'Clinical and ergonomic handbooks on sensory-safe computing, local-only medical record custody, and human physiological rhythms.',
    accentHex: '#f43f5e',
  },
  {
    id: 'ch-finance',
    channelNumber: 109,
    callSign: 'CH 109',
    name: 'Finance & Sovereign Economics',
    taxonomyPath: 'Finance · Data-as-Currency · Cooperative Accounting',
    description:
      'Treatises on personal data valuation, double-entry cooperative ERP ledgers, and zero-intermediary peer settlement.',
    accentHex: '#eab308',
  },
  {
    id: 'ch-legal',
    channelNumber: 110,
    callSign: 'CH 110',
    name: 'Legal & Cryptographic Contracts',
    taxonomyPath: 'Legal · Wet-Ink Execution · Verifiable Evidence',
    description:
      'Jurisprudence of self-authenticating .av charters, wet-ink 2FA countersignatures, and 410 Gone consent revocation tombstones.',
    accentHex: '#c084fc',
  },
  {
    id: 'ch-policies-about',
    channelNumber: 111,
    callSign: 'CH 111',
    name: 'Policies, Legal & About ΛV-PRIME',
    taxonomyPath: 'Privacy · Terms & Conditions · Disclaimer · About',
    description:
      'Official Privacy Policy, Terms & Conditions, Cryptographic Custody Disclaimer, and About ΛV-PRIME volumes relocated into the Document Library Channel Guide.',
    accentHex: '#38bdf8',
  },
] as const;

export const BUILTIN_EPUB_BOOKS: readonly EpubBookRecord[] = [
  {
    id: 'epub-intro-story',
    channelId: 'ch-intro-onboarding',
    title: 'Welcome Intro — The Story of the New Internet',
    author: 'Architectural Vectors',
    epubFileName: 'welcome-intro-story.epub',
    taxonomyTags: 'Intro · Architectural Vectors · (.av) Documents',
    summary:
      'The foundational Architectural Vectors story in two concise segments: universal math blueprints, wax-seal envelopes, self-ownership, receipts, and local-only handoffs.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Intro Part 1 — Math, (.av) Blueprints & Security Envelopes',
        paragraphs: [
          'How to build your own internet starts with the oldest universal language: Math. Because mathematical rules are identical everywhere, writing instructions in math creates verifiable truths that endure.',
          'An Architectural Vectors (.av) document acts like a mechanical blueprint with the calculator built directly into the paper. Each Security Envelope wraps a stack of documents under a content_hash wax seal—alter a single word and the seal breaks.',
          'Because that proof travels inside the document itself, every (.av) artifact brings its own safety badge that any computer can verify instantly without asking a corporate gatekeeper.',
        ],
        narrationText:
          'Intro Part 1: Math, A-V Blueprints, and Security Envelopes. Computers speak Math, the universal language. An A-V document embeds the calculator right into the paper and seals the Security Envelope with a content hash wax seal so every document brings its own safety badge.',
      },
      {
        number: 2,
        title: 'Intro Part 2 — Sovereign Ownership, Receipts & Local Handoff',
        paragraphs: [
          'In the old internet you pay rent to a landlord just to keep a website online. In the new internet, once you author your (.av) document, you own your house on the web with no permission required.',
          'Every time your document solves a calculation it produces a Proof of Work receipt proving your machine genuinely executed the work.',
          'All your data stays on your device. It leaves only when you explicitly produce a signed (.av) artifact and hand it over—when, how, and to whom you choose—without ever connecting your data-bank to a remote ledger.',
        ],
        narrationText:
          'Intro Part 2: Sovereign Ownership, Receipts, and Local Handoff. No more renting. Every move produces a verifiable Proof of Work receipt, and your data stays on your device until you explicitly sign and hand over an A-V artifact.',
      },
    ],
  },
  {
    id: 'epub-device-features',
    channelId: 'ch-intro-onboarding',
    title: 'How the ΛV-PRIME Device Works (2-Part Guide)',
    author: 'ΛV-PRIME Hardware Engineering',
    epubFileName: 'device-features-guide.epub',
    taxonomyTags: 'Device Overview · Rotary Dials · Twin Dimmers · Three Modes',
    summary:
      'Primary workstation features broken into two clear scenes: physical hardware controls (Part 1) and the three sovereign operating modes (Part 2).',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Device Part 1 — Rotary Knobs, Twin Dimmers & Switch Deck',
        paragraphs: [
          'The ΛV-PRIME chassis puts every primary capability directly under physical hardware controls. The Left Knob switches primary channels in Default Mode: Position 0 (straight down) plays the Welcome Intro, Position 1 opens the Document Library & EPUB Channel Guide, Position 2 launches the CRT Internet Browser, and Position 6 opens Contact & Community.',
          'The Right Knob selects channels and tools inside the active screen. In the EPUB Channel Guide, clockwise scrolls down the channel list and counter-clockwise scrolls up; inside the Internet Browser, Global Studios, and Vault, the Right Knob snaps across 8 dedicated tools.',
          'Slide Dimmer A and Dimmer B to scroll pages and zoom the CRT up to 160 percent—or to shape live studio and cryptographic parameters. The lower six tactile switches handle chapter/segment navigation, playback, browser actions, and settings.',
        ],
        narrationText:
          'Device Part 1: Rotary Knobs, Twin Dimmers, and Switch Deck. Use the Left Knob to switch between Welcome Intro, Document Library, Internet Browser, and Contact. Turn the Right Knob clockwise to scroll down or select eight dedicated tools. Slide Dimmer A to scroll, Dimmer B to zoom, and use the lower six switches for playback and hardware actions.',
      },
      {
        number: 2,
        title: 'Device Part 2 — Default Mode, Global Studios & Encrypted Vault',
        paragraphs: [
          'Your workstation operates across three sovereign modes, all running 100 percent locally with zero cloud telemetry. Default Mode gives you calm access to the EPUB Channel Guide (including CH 111 Policies & About) and the local-first Internet Browser with its built-in Privacy Shield and .av resolver.',
          'Press the Globe button to enter the six creative Global Studios—visual databending, harmonic synthesis, 3D geometry, orbital physics, horizon visuals, and glyph labs—each with 8 interactive tools on the Right Knob.',
          'Press the Lock button to unlock your encrypted Vault. Inside the Vault, your Data-Bank, Message Router, Library CMS, Sovereign CRM, Enterprise ERP, Local Registrar, and Device CMS run completely on your hardware, letting you author, track, sign, and customize everything outside the Vault.',
        ],
        narrationText:
          'Device Part 2: Default Mode, Global Studios, and Encrypted Vault. Default Mode delivers the EPUB Channel Guide and zero-telemetry Internet Browser. Press the Globe button for six creative Global Studios, or press the Lock button to enter your encrypted local Vault with Data-Bank, Library CMS, CRM, ERP, Registrar, and Device CMS.',
      },
    ],
  },
  {
    id: 'epub-orientation-onboarding',
    channelId: 'ch-intro-onboarding',
    title: 'Operator Orientation & Onboarding Walkthrough',
    author: 'ΛV-PRIME Operator Success Desk',
    epubFileName: 'orientation-onboarding.epub',
    taxonomyTags: 'Orientation · Onboarding · First 5 Minutes · Vault Setup',
    summary:
      'Step-by-step orientation and onboarding split into two focused segments: mastering Default Mode in your first 5 minutes and initializing your Vault Crypt.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Orientation Part 1 — First 5 Minutes: Guide & Browser',
        paragraphs: [
          'Step 1 — Explore the Channel Guide (Left Knob 01): Rotate the Right Knob clockwise to move down through channels (CH 100 through CH 111), tap Reverse (◄) and Forward (►) to glide across horizontal segments, and press Play (▶) to open the CRT Reader with optional spoken narration.',
          'Step 2 — Customize Your Library: Press the Settings switch [⚙] while in the Channel Guide to import your own standard .epub books, create unlimited custom genre channels, or link streaming apps directly into guide slots.',
          'Step 3 — Launch the Internet Browser (Left Knob 02): Turn the Left Knob to Position 02 to browse av:// sovereign pages or HTTPS sites. Rotate the Right Knob across all 8 browser tools—Viewport, Tabs, Bookmarks, Search, History & Snapshots, Privacy Shield, Reader & Inspector, and Network Settings.',
        ],
        narrationText:
          'Orientation Part 1: Your First Five Minutes. On Left Knob Position 1, turn the Right Knob clockwise to scroll channels, use the arrow buttons to pick segments, and press Play to read or listen. Use Settings to import EPUBs or add custom channels. Turn the Left Knob to Position 2 to browse sovereign av pages and the web with eight Right Knob browser tools.',
      },
      {
        number: 2,
        title: 'Onboarding Part 2 — Vault Crypt Setup & First (.av) Artifact',
        paragraphs: [
          'Step 1 — Initialize Your Crypt: Press the center Lock button to open Cryptographic Vault Setup. Use the Left Knob to choose Initialize New Seed or Import Existing Seed, and rotate the Right Knob to pick your preferred hash cipher suite (SHA-256, SHA-384, SHA-512, SHA3-256, or BLAKE2s-256).',
          'Step 2 — Back Up Your 160-Bit Seed Offline: Because your workstation is 100 percent self-custodial, no external server stores your recovery seed. Record your Base32 seed safely offline before pressing Play to seal your Vault.',
          'Step 3 — Author Your First Sovereign Artifact: Once unlocked, start in Vault Core (Left Knob Down) to inspect your Data-Bank, turn to Position 01 (Library CMS) to refine and formulate content, Position 02 (CRM) to verify client consent proofs, Position 03 (ERP) to manage projects, Position 04 (Registrar) to publish .av routes, or Position 06 (Device CMS) to customize your device.',
        ],
        narrationText:
          'Onboarding Part 2: Vault Crypt Setup and Your First A-V Artifact. Press the Lock button to initialize or import your 160-bit seed and choose your cipher suite. Back up your Base32 seed safely offline, press Play to unlock the Vault, and start authoring signed A-V documents across Library CMS, CRM, ERP, Registrar, and Device CMS.',
      },
    ],
  },
  {
    id: 'epub-av-workstation-manual',
    channelId: 'ch-workstation-systems',
    title: 'ΛV-PRIME Workstation Systems & Component Reference',
    author: 'Architectural Vectors Hardware Group',
    epubFileName: 'av-workstation-systems.epub',
    taxonomyTags: 'Systems Reference · Hardware Console · CRT & Dual-Dial Bus',
    summary:
      'Definitive manual covering the Left/Right rotary detents, Dimmer A/B analog bus, Local Root CA, and Vault Crypt interlocks.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — The Self-Contained Workstation Bus',
        paragraphs: [
          'The ΛV-PRIME workstation is engineered as a zero-cloud instrument. Every dial transition, dimmer modulation, and cryptographic seal executes inside local device memory without external telemetry.',
          'The Left Knob selects primary broadcast channels in Default Mode and sovereign workbenches inside the Vault, while the lower six transport switches transition seamlessly between broadcast deck controls and hardware execution triggers.',
          'Dimmer A and Dimmer B provide continuous analog control over page scroll and viewport magnification in the Document Library, and shift to algorithmic parameters inside the Art Studio and Vault.',
        ],
        narrationText:
          'Chapter 1: The Self-Contained Workstation Bus. The A V Prime workstation is engineered as a zero-cloud instrument. Every dial transition, dimmer modulation, and cryptographic seal executes inside local device memory without external telemetry.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Architectural Vector (.av) Documents & EPUB Containers',
        paragraphs: [
          'While .av documents embed live deterministic calculations and content_hash wax seals for active contracts and proofs, the workstation natively pairs with open EPUB publications for long-form technical and historical literature.',
          'Every EPUB in the Document Library is parsed locally inside the browser from its open XML container and rendered directly through the phosphor CRT aperture with synchronized voice narration.',
          'Operators can import their own EPUB books into the Personal Reading Library or organize custom genre channels without relying on proprietary cloud e-readers.',
        ],
        narrationText:
          'Chapter 2: Architectural Vector Documents and EPUB Containers. Every EPUB in the Document Library is parsed locally inside the browser and rendered directly through the phosphor CRT aperture with synchronized voice narration.',
      },
      {
        number: 3,
        title: 'Chapter 3 — Prime-Server, Local Root CA & Ed25519 Keyrings',
        paragraphs: [
          'Underneath the console interface, the local resolver (/etc/resolver/av) routes sovereign .av domains directly to prime-server, backed by an on-device Root Certificate Authority and TLS 1.3 leaf certificates.',
          'When an operator initializes the Vault Crypt, a 160-bit CSPRNG Base32 seed and local ed25519 keypair are bound to the hardware keyring. No seed or private key material ever transits a remote network.',
          'Together, these components ensure that publishing, reading, signing, and messaging remain 100 percent under operator custody.',
        ],
        narrationText:
          'Chapter 3: Prime-Server, Local Root CA and Ed25519 Keyrings. Underneath the console interface, the local resolver routes sovereign domains directly to prime-server, backed by an on-device Root Certificate Authority.',
      },
    ],
  },
  {
    id: 'epub-kuramoto-qiskit-engine',
    channelId: 'ch-workstation-systems',
    title: 'Kuramoto RK4 & Quantum Shot Runtime Manual',
    author: 'ΛV Physics & Verification Lab',
    epubFileName: 'kuramoto-qiskit-runtime.epub',
    taxonomyTags: 'Runtime Components · 4th-Order Runge-Kutta · Quantum Measurement',
    summary:
      'Technical specification for the coupled phase-oscillator solver and 1024-shot quantum measurement witness generator built into the workstation.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Fourth-Order Runge-Kutta Phase Integration',
        paragraphs: [
          'The workstation physics co-processor integrates coupled Kuramoto oscillators using a deterministic fourth-order Runge-Kutta step. Coupling strength K and thermal noise gamma are mapped directly to the console dimmers.',
          'As coherence R approaches unity, the oscillator ring locks phase and emits a deterministic state vector that can be audited by any peer running the same initial conditions.',
        ],
        narrationText:
          'Chapter 1: Fourth-Order Runge-Kutta Phase Integration. The workstation physics co-processor integrates coupled Kuramoto oscillators using a deterministic fourth-order Runge-Kutta step.',
      },
      {
        number: 2,
        title: 'Chapter 2 — 1024-Shot Qiskit Basis Sampling & Receipts',
        paragraphs: [
          'Phase angles from the oscillator ring are projected onto quantum measurement bases to execute 1024 shot samples locally. The resulting probability distribution is hashed with SHA-256 into a Proof-of-Work execution receipt.',
          'This receipt proves that the workstation genuinely performed the numerical integration prior to sealing the artifact.',
        ],
        narrationText:
          'Chapter 2: 1024-Shot Qiskit Basis Sampling and Receipts. Phase angles from the oscillator ring are projected onto quantum measurement bases to execute 1024 shot samples locally.',
      },
    ],
  },
  {
    id: 'epub-local-first-os-dev',
    channelId: 'ch-computer-development',
    title: 'Local-First Computer Development & Deterministic Systems',
    author: 'Clara Vance & The Sovereign Computing Collective',
    epubFileName: 'local-first-computer-dev.epub',
    taxonomyTags: 'Computer Development · Local-First Architecture · CRDTs & State',
    summary:
      'Engineering treatise on building resilient software that runs at zero latency on user hardware while treating the network as an optional peer relay.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Inverting the Cloud Dependency Stack',
        paragraphs: [
          'For two decades, mainstream computer development treated the user device as a thin glass terminal tethered to remote data centers. When the remote server vanishes or revokes access, the software dies and the user loses their work.',
          'Local-first computer development inverts this hierarchy: the primary database, cryptographic keyring, and execution runtime live permanently on the operator machine. Remote relays exist only for explicit, signed artifact handoffs.',
        ],
        narrationText:
          'Chapter 1: Inverting the Cloud Dependency Stack. Local-first computer development inverts the cloud hierarchy: the primary database, cryptographic keyring, and execution runtime live permanently on the operator machine.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Deterministic State Machines & Reproducible Builds',
        paragraphs: [
          'When software is modeled as a pure reducer over explicit actions, every state transition becomes mathematically reproducible. Given the same initial state and action log, any workstation arrives at the exact same bit-for-bit digest.',
          'This discipline eliminates hidden background mutations, race conditions, and opaque third-party dependencies.',
        ],
        narrationText:
          'Chapter 2: Deterministic State Machines and Reproducible Builds. When software is modeled as a pure reducer over explicit actions, every state transition becomes mathematically reproducible.',
      },
    ],
  },
  {
    id: 'epub-civic-infrastructure',
    channelId: 'ch-civic-infrastructure',
    title: 'Civic Infrastructure: Public Digital Commons & Municipal Relays',
    author: 'Institute for Cooperative Civic Systems',
    epubFileName: 'civic-infrastructure-commons.epub',
    taxonomyTags: 'Civic Infrastructure · Public Libraries · Municipal Mesh',
    summary:
      'Blueprint for operating public knowledge libraries, verifiable municipal registries, and zero-rent community networks.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Digital Infrastructure as a Public Utility',
        paragraphs: [
          'Just as clean water, public roads, and neighborhood libraries are civic infrastructure, the protocols that preserve public records and community communication must belong to the public commons.',
          'When a municipality or cooperative hosts its public archives as content-addressed EPUBs and signed .av documents, citizens can verify every charter, budget, and ordinance offline without corporate intermediaries.',
        ],
        narrationText:
          'Chapter 1: Digital Infrastructure as a Public Utility. Just as clean water, public roads, and neighborhood libraries are civic infrastructure, the protocols that preserve public records must belong to the public commons.',
      },
      {
        number: 2,
        title: 'Chapter 2 — The Federated Neighborhood Library Relay',
        paragraphs: [
          'Using local library catalogs and peer-to-peer handoff bundles, community reading rooms synchronize technical manuals, civic charters, and historical archives across resilient local meshes.',
          'Every borrowed or mirrored volume carries its cryptographic provenance while respecting complete reader privacy—no central server ever tracks what a citizen reads.',
        ],
        narrationText:
          'Chapter 2: The Federated Neighborhood Library Relay. Every volume carries its cryptographic provenance while respecting complete reader privacy—no central server ever tracks what a citizen reads.',
      },
    ],
  },
  {
    id: 'epub-liberation-movement-history',
    channelId: 'ch-liberation-history',
    title: 'Chronicles of the Digital Liberation Movement',
    author: 'Dr. Julian Thorne · Archive of Sovereign Homesteads',
    epubFileName: 'liberation-movement-history.epub',
    taxonomyTags: 'History · Liberation Movement · Post-Landlord Web',
    summary:
      'Historical account tracing the shift from platform enclosure and digital feudalism to self-authenticating documents and user-owned internet infrastructure.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — The Era of Digital Enclosure',
        paragraphs: [
          'In the early dawn of the personal computer and the World Wide Web, pioneers envisioned every home and workshop as an independent peer on an open network. Over time, however, centralized platforms enclosed the commons into walled gardens.',
          'Users became tenants who rented their domain names, surrendered their private correspondence to ad-brokers, and relied on distant landlords simply to open their own documents.',
        ],
        narrationText:
          'Chapter 1: The Era of Digital Enclosure. In the early dawn of the personal computer, pioneers envisioned every home as an independent peer on an open network, before centralized platforms enclosed the commons.',
      },
      {
        number: 2,
        title: 'Chapter 2 — The Cypherpunk Spark & Public-Key Self-Custody',
        paragraphs: [
          'The liberation movement began with a simple mathematical realization: strong cryptography shifts the balance of power from coercive institutions back to the individual.',
          'By combining public-key signatures, content-addressed storage, and human-verifiable wet-ink execution codes, communities forged tools that no remote authority could censor or silently alter.',
        ],
        narrationText:
          'Chapter 2: The Cypherpunk Spark and Public-Key Self-Custody. The liberation movement began with a simple mathematical realization: strong cryptography shifts the balance of power back to the individual.',
      },
      {
        number: 3,
        title: 'Chapter 3 — The Homestead Reclamation',
        paragraphs: [
          'With the arrival of sovereign .av domains, local resolvers, and self-contained workstations, operators reclaimed the right to host their own digital homesteads without paying perpetual rent.',
          'The internet ceased to be a broadcast tower owned by a handful of corporations and returned to its rightful form: a federation of free, self-authenticating peers.',
        ],
        narrationText:
          'Chapter 3: The Homestead Reclamation. With sovereign domains and self-contained workstations, operators reclaimed the right to host their own digital homesteads without paying perpetual rent.',
      },
    ],
  },
  {
    id: 'epub-cryptographic-proofs-manual',
    channelId: 'ch-crypto-protocols',
    title: 'PWEH Witnesses, CSL Gates & Content-Hash Seals',
    author: 'VΛULT Cryptographic Standards Board',
    epubFileName: 'pweh-csl-cryptography.epub',
    taxonomyTags: 'Cryptography · PWEH Witness · SHA-2 / SHA3 / BLAKE2s',
    summary:
      'Protocol specification for Canonical Schema Layer (CSL) transport gates, Proof-of-Work Execution Hashes, and multi-cipher attestation.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — The Canonical Schema Layer (CSL) Gate',
        paragraphs: [
          'Before any incoming .av packet or sovereign email enters the Default Vault Message Router, it must pass the Canonical Schema Layer gate. The CSL gate verifies structural determinism, sender ed25519 signatures, and content_hash integrity.',
          'Malformed or unsigned payloads are dropped at the perimeter before they can touch application state.',
        ],
        narrationText:
          'Chapter 1: The Canonical Schema Layer Gate. Before any incoming packet enters the Vault Message Router, it must pass the Canonical Schema Layer gate to verify sender signatures and content hash integrity.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Multi-Suite Digest Attestation',
        paragraphs: [
          'The workstation supports five primary digest suites: SHA-256, SHA-384, SHA-512, Keccak SHA3-256, and RFC 7693 BLAKE2s-256. Operators can cycle cipher suites on the hardware console and verify digests offline.',
        ],
        narrationText:
          'Chapter 2: Multi-Suite Digest Attestation. The workstation supports five primary digest suites: SHA-256, SHA-384, SHA-512, Keccak SHA3-256, and BLAKE2s-256.',
      },
    ],
  },
  {
    id: 'epub-personal-reader-handbook',
    channelId: 'ch-personal-library',
    title: 'Operator Reading Shelf & Local EPUB Guide',
    author: 'ΛV-PRIME Library Guild',
    epubFileName: 'operator-reading-shelf.epub',
    taxonomyTags: 'Personal Reading Library · Offline EPUB · Custom Channels',
    summary:
      'Starter volume on your Personal Reading Library shelf explaining how to import .epub books and create unlimited genre channels in Settings.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Your Sovereign EPUB Reading Shelf',
        paragraphs: [
          'Welcome to your Personal Reading Library on Channel 106. Every book you import via the Settings flyout is unpacked locally in your browser and stored on your device.',
          'Turn the Right Knob clockwise to move down the Channel Guide list or counter-clockwise to move up, use the Reverse and Forward arrow buttons to scroll horizontally through a channel’s segments, and press Play to open any segment in the CRT Reader.',
          'While reading, use the arrow buttons to step across segments, Dimmer A to scroll through long chapters, and Dimmer B to zoom the typography up to 160 percent.',
        ],
        narrationText:
          'Chapter 1: Your Sovereign EPUB Reading Shelf. Welcome to your Personal Reading Library. Every book you import via Settings is unpacked locally in your browser and stored on your device.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Importing .epub Volumes & Custom Genre Channels',
        paragraphs: [
          'To add your own books, open Settings and choose the EPUB Library panel. Upload any standard .epub archive or text document to parse its chapters directly into your selected genre channel.',
          'You can also create new genre taxonomy channels so your Channel Guide expands to organize your entire personal archive.',
        ],
        narrationText:
          'Chapter 2: Importing EPUB Volumes and Custom Genre Channels. Open Settings to upload standard EPUB files into your Personal Reading Library or create new genre taxonomy channels.',
      },
    ],
  },
  {
    id: 'epub-science-synchronization',
    channelId: 'ch-science',
    title: 'Synchronization, Phase Coherence & Reproducible Science',
    author: 'Dr. Elena Rostova · Open Physics Commons',
    epubFileName: 'science-phase-coherence.epub',
    taxonomyTags: 'Science · Nonlinear Dynamics · Reproducible Computation',
    summary:
      'Scientific monograph on coupled oscillator networks, empirical reproducibility, and self-verifying computational papers.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Spontaneous Order in Coupled Networks',
        paragraphs: [
          'From firefly swarms and cardiac pacemaker cells to superconducting Josephson arrays, nature routinely synchronizes thousands of independent oscillators without a central conductor.',
          'When the coupling constant K exceeds a critical threshold relative to natural frequency dispersion, global phase coherence R emerges spontaneously across the network.',
        ],
        narrationText:
          'Chapter 1: Spontaneous Order in Coupled Networks. From firefly swarms to superconducting arrays, nature synchronizes independent oscillators without a central conductor once coupling exceeds the critical threshold.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Executable Scientific Papers & Proof Receipts',
        paragraphs: [
          'Traditional scientific publishing separated the static PDF text from the underlying code and raw dataset, leading to a widespread replication crisis.',
          'By packaging the solver, raw parameters, and deterministic execution receipt inside an open publication, any peer lab can re-run the experiment locally and verify the exact numerical outcome.',
        ],
        narrationText:
          'Chapter 2: Executable Scientific Papers and Proof Receipts. Packaging the solver, parameters, and deterministic execution receipt inside an open publication allows any peer lab to verify the exact numerical outcome.',
      },
    ],
  },
  {
    id: 'epub-health-bio-sovereignty',
    channelId: 'ch-health',
    title: 'Low-Sensory Ergonomics & Patient-Custodied Health Records',
    author: 'Dr. Marcus Lin · Sovereign Clinical Cooperative',
    epubFileName: 'health-bio-sovereignty.epub',
    taxonomyTags: 'Health · Sensory Ergonomics · Local Medical Custody',
    summary:
      'Field guide to protecting cognitive health against attention-harvesting interfaces and maintaining encrypted local custody of family medical histories.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — Calm Instruments & Nervous System Regulation',
        paragraphs: [
          'Modern cloud interfaces bombard the human visual cortex with algorithmic feeds, variable-reward notifications, and high-flicker clutter engineered to maximize screen addiction.',
          'The ΛV-PRIME low-sensory mode and tactile rotary detents restore calm, deliberate instrument ergonomics—allowing the operator to read, listen, and compute without autonomic nervous system fatigue.',
        ],
        narrationText:
          'Chapter 1: Calm Instruments and Nervous System Regulation. Low-sensory mode and tactile rotary detents restore calm, deliberate instrument ergonomics without nervous system fatigue.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Sovereign Custody of Personal Health Records',
        paragraphs: [
          'Your diagnostic imaging, lab panels, and longitudinal biometrics belong in your local encrypted Vault—not on third-party insurance brokers or unsecured hospital cloud portals.',
          'When consulting a physician, you issue a time-bounded, signed .av clinical bundle and retain the ability to tombstone external copies once treatment concludes.',
        ],
        narrationText:
          'Chapter 2: Sovereign Custody of Personal Health Records. Your longitudinal health records belong in your local encrypted Vault, shared with clinicians only through signed, revocable bundles.',
      },
    ],
  },
  {
    id: 'epub-finance-sovereign-economics',
    channelId: 'ch-finance',
    title: 'Data-as-Currency & Cooperative Double-Entry Finance',
    author: 'Nadia Kouri · Commons Treasury Institute',
    epubFileName: 'finance-sovereign-economics.epub',
    taxonomyTags: 'Finance · Data Valuation · Double-Entry Ledgers',
    summary:
      'Manual on valuing first-party cryptographic data assets, operating local ERP balance sheets, and settling invoices with zero rent extraction.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — First-Party Data as a Sovereign Balance-Sheet Asset',
        paragraphs: [
          'In the surveillance economy, platform monopolies harvested user behavioral data for free and monetized it as their own corporate equity.',
          'Inside the Vault Data-Bank, every verified contract, computational receipt, and curated knowledge volume is appraised transparently in AV credits and USD—keeping the economic value on the operator’s own balance sheet.',
        ],
        narrationText:
          'Chapter 1: First-Party Data as a Sovereign Balance-Sheet Asset. Inside the Vault Data-Bank, verified contracts and computational receipts are appraised transparently on the operator balance sheet.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Verifiable Invoicing & Zero-Rent Settlement',
        paragraphs: [
          'By linking ERP double-entry ledgers directly to CRM communication logs and content-hashed .av invoices, small businesses and cooperatives eliminate reconciliation drift.',
          'Every invoice carries a cryptographic seal proving line-item authenticity from issuance through final settlement.',
        ],
        narrationText:
          'Chapter 2: Verifiable Invoicing and Zero-Rent Settlement. Linking double-entry ledgers directly to content-hashed invoices eliminates reconciliation drift.',
      },
    ],
  },
  {
    id: 'epub-legal-cryptographic-charters',
    channelId: 'ch-legal',
    title: 'Jurisprudence of Self-Authenticating Contracts & Tombstones',
    author: 'Evelyn Mercer, J.D. · Digital Rights Bar Association',
    epubFileName: 'legal-cryptographic-charters.epub',
    taxonomyTags: 'Legal · Wet-Ink 2FA · 410 Gone Revocation',
    summary:
      'Legal treatise on enforceable cryptographic instruments, bilateral wet-ink countersignatures, and statutory right-to-retract tombstones.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Chapter 1 — The Wax Seal Doctrine in Digital Law',
        paragraphs: [
          'For centuries, common law recognized a physical wax seal and witnessed signature as self-authenticating proof of intent and document integrity.',
          'An Architectural Vector (.av) contract modernizes this doctrine: its content_hash wax seal and bilateral wet-ink 2FA digest prove mathematically that neither party altered a single clause after signing.',
        ],
        narrationText:
          'Chapter 1: The Wax Seal Doctrine in Digital Law. An A-V contract modernizes the common-law wax seal: its content hash and bilateral wet-ink digest prove that neither party altered a single clause.',
      },
      {
        number: 2,
        title: 'Chapter 2 — Enforceable Consent & HTTP 410 Gone Tombstones',
        paragraphs: [
          'True legal consent requires the technical ability to withdraw permission. When an operator revokes a published artifact or terminates a data-sharing agreement, the Registrar issues a signed HTTP 410 Gone tombstone.',
          'This cryptographic tombstone serves as permanent, court-verifiable notice that downstream caches must purge the retracted record.',
        ],
        narrationText:
          'Chapter 2: Enforceable Consent and 410 Gone Tombstones. When an operator revokes a published record, the Registrar issues a signed 410 Gone tombstone as verifiable legal notice of retraction.',
      },
    ],
  },
  {
    id: 'epub-privacy-policy',
    channelId: 'ch-policies-about',
    title: 'Privacy Policy — Zero-Telemetry Local Custody',
    author: 'ΛV-PRIME Sovereign Stewardship',
    epubFileName: 'privacy-policy.epub',
    taxonomyTags: 'Privacy Policy · Zero Telemetry · Device-Bound Keys',
    summary:
      'Complete zero-cloud privacy architecture covering local execution, device-bound seeds, explicit (.av) artifact handoffs, and verifiable proofs without exposure.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Privacy 01 — Zero Cloud Telemetry',
        paragraphs: [
          '100% local execution. Zero background tracking.',
          'Our privacy architecture is simple: your workstation runs entirely on your local device. There are no tracking beacons, analytics scripts, or silent background transmissions.',
        ],
        narrationText:
          'Privacy 01: Zero Cloud Telemetry. Our privacy architecture is simple: your workstation runs entirely on your local device. There are no tracking beacons, analytics scripts, or silent background transmissions.',
      },
      {
        number: 2,
        title: 'Privacy 02 — Device-Bound Cryptographic Keys',
        paragraphs: [
          'Your seed and keys never leave your hardware.',
          'When you initialize or import a 160-bit seed in the Vault Crypt, all key derivation and hashing execute inside local memory. No remote server ever sees your seed or passphrase.',
        ],
        narrationText:
          'Privacy 02: Device-Bound Cryptographic Keys. When you initialize or import a 160-bit seed in the Vault Crypt, all key derivation and hashing execute inside local memory. No remote server ever sees your seed or passphrase.',
      },
      {
        number: 3,
        title: 'Privacy 03 — Explicit Artifact Handoff',
        paragraphs: [
          'Data moves only when you seal and hand it over.',
          'Nothing leaves your device automatically. Information is shared only when you explicitly produce a signed (.av) artifact and choose when, how, and to whom to hand it over.',
        ],
        narrationText:
          'Privacy 03: Explicit Artifact Handoff. Nothing leaves your device automatically. Information is shared only when you explicitly produce a signed A-V artifact and choose when, how, and to whom to hand it over.',
      },
      {
        number: 4,
        title: 'Privacy 04 — Verifiable Proofs Without Exposure',
        paragraphs: [
          'Share a receipt without exposing your data-bank.',
          'You can export an individual Proof of Work receipt for anyone to verify mathematically, without ever connecting your underlying data-bank to an external network or remote ledger.',
        ],
        narrationText:
          'Privacy 04: Verifiable Proofs Without Exposure. You can export an individual Proof of Work receipt for anyone to verify mathematically, without ever connecting your underlying data-bank to an external network or remote ledger.',
      },
    ],
  },
  {
    id: 'epub-terms-of-service',
    channelId: 'ch-policies-about',
    title: 'Terms & Conditions — Sovereign Operator Charter',
    author: 'Architectural Vectors Protocol Charter',
    epubFileName: 'terms-and-conditions.epub',
    taxonomyTags: 'Terms & Conditions · Operator Rights · Content Hash Seal',
    summary:
      'Sovereign operator charter governing (.av) document ownership, mathematical verification standards, wax-seal integrity, and autonomous tombstone revocation.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Terms 01 — Sovereign Operator Rights',
        paragraphs: [
          'You own every (.av) document you author.',
          'Under the Architectural Vectors protocol, you are the sovereign operator of your workstation. Every (.av) document and certificate you mint belongs exclusively to you without licensing fees.',
        ],
        narrationText:
          'Terms 01: Sovereign Operator Rights. Under the Architectural Vectors protocol, you are the sovereign operator of your workstation. Every A-V document and certificate you mint belongs exclusively to you without licensing fees.',
      },
      {
        number: 2,
        title: 'Terms 02 — Mathematical Verification Standard',
        paragraphs: [
          'Deterministic math replaces corporate gatekeepers.',
          'Validity on this workstation is determined by reproducible mathematics and cryptographic digests—never by arbitrary account suspensions or centralized platform terms.',
        ],
        narrationText:
          'Terms 02: Mathematical Verification Standard. Validity on this workstation is determined by reproducible mathematics and cryptographic digests—never by arbitrary account suspensions or centralized platform terms.',
      },
      {
        number: 3,
        title: 'Terms 03 — Integrity of the Wax Seal',
        paragraphs: [
          'Tampering with a single word breaks the content_hash.',
          'Every sealed Security Envelope carries a content_hash across its flap. Any modification to an enclosed certificate without a valid operator signature immediately breaks the seal.',
        ],
        narrationText:
          'Terms 03: Integrity of the Wax Seal. Every sealed Security Envelope carries a content hash across its flap. Any modification to an enclosed certificate without a valid operator signature immediately breaks the seal.',
      },
      {
        number: 4,
        title: 'Terms 04 — Autonomous Revocation & Tombstones',
        paragraphs: [
          'Retain full control over artifact lifecycles.',
          'As the signing operator, you hold the sole authority to publish updated versions or broadcast a signed tombstone.av revocation certificate whenever you retire an artifact.',
        ],
        narrationText:
          'Terms 04: Autonomous Revocation and Tombstones. As the signing operator, you hold the sole authority to publish updated versions or broadcast a signed tombstone revocation certificate whenever you retire an artifact.',
      },
    ],
  },
  {
    id: 'epub-disclaimer',
    channelId: 'ch-policies-about',
    title: 'Disclaimer — Cryptographic Custody & Proof Guarantees',
    author: 'ΛV-PRIME Compliance & Custody Desk',
    epubFileName: 'custody-disclaimer.epub',
    taxonomyTags: 'Disclaimer · Self-Custody · Air-Gapped Operation',
    summary:
      'Mandatory self-custody disclaimer covering sole recovery seed responsibility, scope of mathematical proofs, air-gapped operation, and incoming seal inspection.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'Disclaimer 01 — Sole Cryptographic Custody',
        paragraphs: [
          'No central recovery desk exists for your seed.',
          'Because this workstation is truly self-custodial, no company or administrator holds a backup of your seed or passphrase. Keep your Base32 seed and signed backups in a safe place.',
        ],
        narrationText:
          'Disclaimer 01: Sole Cryptographic Custody. Because this workstation is truly self-custodial, no company or administrator holds a backup of your seed or passphrase. Keep your Base32 seed and signed backups in a safe place.',
      },
      {
        number: 2,
        title: 'Disclaimer 02 — Mathematical Proof Guarantees',
        paragraphs: [
          'Receipts prove execution, not external legal counsel.',
          'A Proof of Work receipt mathematically proves that a specific computation and content_hash were produced at a given step. It serves as technical proof rather than legal or financial advice.',
        ],
        narrationText:
          'Disclaimer 02: Mathematical Proof Guarantees. A Proof of Work receipt mathematically proves that a specific computation and content hash were produced at a given step. It serves as technical proof rather than legal or financial advice.',
      },
      {
        number: 3,
        title: 'Disclaimer 03 — Air-Gapped & Local Operation',
        paragraphs: [
          'Designed for autonomous local resilience.',
          'All synthesis studios, physics calculators, and cryptographic signature engines execute locally in your browser and remain operational even in air-gapped environments.',
        ],
        narrationText:
          'Disclaimer 03: Air-Gapped and Local Operation. All synthesis studios, physics calculators, and cryptographic signature engines execute locally in your browser and remain operational even in air-gapped environments.',
      },
      {
        number: 4,
        title: 'Disclaimer 04 — Always Verify Incoming Seals',
        paragraphs: [
          'Inspect the content_hash before trusting imports.',
          'When inspecting third-party (.av) documents, always verify that the content_hash wax seal and cipher suite digest match the enclosed certificates before relying on their contents.',
        ],
        narrationText:
          'Disclaimer 04: Always Verify Incoming Seals. When inspecting third-party A-V documents, always verify that the content hash wax seal and cipher suite digest match the enclosed certificates before relying on their contents.',
      },
    ],
  },
  {
    id: 'epub-about-us',
    channelId: 'ch-policies-about',
    title: 'About ΛV-PRIME & Architectural Vectors',
    author: 'Architectural Vectors Engineering Guild',
    epubFileName: 'about-av-prime.epub',
    taxonomyTags: 'About ΛV-PRIME · Living Blueprints · Longevity',
    summary:
      'The mission behind Architectural Vectors: living mechanical blueprints, the ΛV-PRIME tactile dual-CRT workstation, and multi-decade archival longevity.',
    publishedYear: '2026',
    chapters: [
      {
        number: 1,
        title: 'About 01 — The Architectural Vectors Mission',
        paragraphs: [
          'Restoring human ownership of the digital world.',
          'Architectural Vectors was created to replace rented cloud silos with self-contained, mathematically verifiable documents that anyone can author, inspect, and own forever.',
        ],
        narrationText:
          'About 01: The Architectural Vectors Mission. Architectural Vectors was created to replace rented cloud silos with self-contained, mathematically verifiable documents that anyone can author, inspect, and own forever.',
      },
      {
        number: 2,
        title: 'About 02 — Living Mechanical Blueprints',
        paragraphs: [
          'Documents with the calculator built into the paper.',
          'We designed the (.av) format so a single file can hold human-readable typography, executable mathematical rules, and its own cryptographic safety badge all at once.',
        ],
        narrationText:
          'About 02: Living Mechanical Blueprints. We designed the A-V format so a single file can hold human-readable typography, executable mathematical rules, and its own cryptographic safety badge all at once.',
      },
      {
        number: 3,
        title: 'About 03 — The ΛV-PRIME Tactile Workstation',
        paragraphs: [
          'Precision rotary dials, faders, and dual CRT optics.',
          'Every rotary knob, vertical dimmer fader, and tactile transport switch on the ΛV-PRIME chassis is engineered for direct, distraction-free mastery over your creative and cryptographic tools.',
        ],
        narrationText:
          'About 03: The A-V Prime Tactile Workstation. Every rotary knob, vertical dimmer fader, and tactile transport switch on the A-V Prime chassis is engineered for direct, distraction-free mastery over your creative and cryptographic tools.',
      },
      {
        number: 4,
        title: 'About 04 — Built for Multi-Decade Longevity',
        paragraphs: [
          'Zero permission needed. Built to endure.',
          'Because (.av) documents rely on universal mathematics and standard SHA and BLAKE digests, your personal archive remains verifiable across generations of hardware.',
        ],
        narrationText:
          'About 04: Built for Multi-Decade Longevity. Because A-V documents rely on universal mathematics and standard SHA and BLAKE digests, your personal archive remains verifiable across generations of hardware.',
      },
    ],
  },
] as const;

export function loadCustomEpubChannels(): EpubChannelCategory[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CHANNELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is EpubChannelCategory =>
        c &&
        typeof c.id === 'string' &&
        typeof c.channelNumber === 'number' &&
        typeof c.callSign === 'string' &&
        typeof c.name === 'string',
    );
  } catch {
    return [];
  }
}

export function saveCustomEpubChannels(channels: readonly EpubChannelCategory[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_CHANNELS_STORAGE_KEY, JSON.stringify(channels));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadImportedEpubBooks(): EpubBookRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(IMPORTED_BOOKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is EpubBookRecord =>
        b &&
        typeof b.id === 'string' &&
        typeof b.channelId === 'string' &&
        typeof b.title === 'string' &&
        Array.isArray(b.chapters) &&
        b.chapters.length > 0,
    );
  } catch {
    return [];
  }
}

export function saveImportedEpubBooks(books: readonly EpubBookRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(IMPORTED_BOOKS_STORAGE_KEY, JSON.stringify(books));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadEpubReadingProgress(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(READING_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function saveEpubBookChapterProgress(bookId: string, chapterIndex: number): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadEpubReadingProgress();
    current[bookId] = Math.max(0, Math.trunc(chapterIndex));
    window.localStorage.setItem(READING_PROGRESS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChannelLinkedApps(): Record<string, LinkedChannelApp> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LINKED_APPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, LinkedChannelApp>)
      : {};
  } catch {
    return {};
  }
}

export function saveChannelLinkedApps(map: Record<string, LinkedChannelApp>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LINKED_APPS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllEpubChannels(
  customChannels: readonly EpubChannelCategory[] = [],
  linkedAppsByChannelId: Record<string, LinkedChannelApp> = {},
): EpubChannelCategory[] {
  const combined = [...BUILTIN_EPUB_CHANNELS, ...customChannels];
  return combined.map((ch) => {
    const overrideApp = linkedAppsByChannelId[ch.id] ?? ch.linkedApp;
    return overrideApp ? { ...ch, linkedApp: overrideApp } : ch;
  });
}

export function getAllEpubBooks(
  importedBooks: readonly EpubBookRecord[] = [],
): EpubBookRecord[] {
  return [...BUILTIN_EPUB_BOOKS, ...importedBooks];
}

/**
 * Builds the flat ordered Channel Guide list across all genre channels (built-in + unlimited user channels)
 * so the hardware arrow controls (◄ / ►) can step seamlessly through every EPUB program in the guide.
 */
export function buildEpubChannelGuideRows(
  customChannels: readonly EpubChannelCategory[] = [],
  importedBooks: readonly EpubBookRecord[] = [],
  linkedAppsByChannelId: Record<string, LinkedChannelApp> = {},
): EpubChannelGuideRow[] {
  const allChannels = getAllEpubChannels(customChannels, linkedAppsByChannelId);
  const allBooks = getAllEpubBooks(importedBooks);
  const rows: EpubChannelGuideRow[] = [];

  allChannels.forEach((channel, channelIndex) => {
    const channelBooks = allBooks.filter((b) => b.channelId === channel.id);
    channelBooks.forEach((book, bookIndexInChannel) => {
      rows.push({
        flatIndex: rows.length,
        channelIndex,
        channel,
        bookIndexInChannel,
        book,
      });
    });
  });

  return rows;
}

/**
 * Builds the 2D TV Channel Guide Grid where:
 * - Vertical rows (0..C-1) are Genre Channels controlled by the Right Knob
 *   (reversed operation: counter-clockwise = down the list, clockwise = up the list).
 * - Horizontal slots (0..S-1) inside each channel row are the channel's EPUB chapters/segments
 *   and linked app streams (e.g. Pluto TV) replacing conventional TV time slots,
 *   controlled by Reverse (◄) and Forward (►).
 */
export function buildEpubChannelGuideGrid(
  customChannels: readonly EpubChannelCategory[] = [],
  importedBooks: readonly EpubBookRecord[] = [],
  linkedAppsByChannelId: Record<string, LinkedChannelApp> = {},
): EpubChannelGuideChannelEntry[] {
  const allChannels = getAllEpubChannels(customChannels, linkedAppsByChannelId);
  const allBooks = getAllEpubBooks(importedBooks);

  return allChannels.map((channel, channelIndex) => {
    let channelBooks = allBooks.filter((b) => b.channelId === channel.id);
    const linkedApp = channel.linkedApp;

    if (channelBooks.length === 0 && !linkedApp) {
      channelBooks = [
        {
          id: `epub-placeholder-${channel.id}`,
          channelId: channel.id,
          title: `${channel.name} — Channel Guide Shelf`,
          author: 'Operator PRIME',
          epubFileName: `${channel.callSign.toLowerCase().replace(/\s+/g, '-')}.epub`,
          taxonomyTags: channel.taxonomyPath,
          summary: channel.description,
          publishedYear: '2026',
          chapters: [
            {
              number: 1,
              title: `Segment 1 — ${channel.name} Overview`,
              paragraphs: [
                channel.description,
                'Press Settings [⚙] to import .epub volumes or link an app like Pluto TV to this channel.',
              ],
              narrationText: `${channel.callSign}: ${channel.name}. ${channel.description}`,
            },
          ],
        },
      ];
    }

    const segments: EpubChannelSegmentSlot[] = [];

    // If an external/streaming app (like Pluto TV) is linked to this channel, surface its live segments first
    if (linkedApp && linkedApp.segments.length > 0) {
      const appSyntheticBook: EpubBookRecord = {
        id: `linked-app-book-${channel.id}-${linkedApp.id}`,
        channelId: channel.id,
        title: `${linkedApp.name} · ${channel.name}`,
        author: linkedApp.name,
        epubFileName: `${linkedApp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.app`,
        taxonomyTags: `${linkedApp.category} · ${channel.taxonomyPath}`,
        summary: `Linked broadcast app (${linkedApp.name}) at ${linkedApp.url}.`,
        publishedYear: '2026',
        chapters: linkedApp.segments.map((appSeg, idx) => ({
          number: idx + 1,
          title: appSeg.title,
          paragraphs: [
            appSeg.description,
            `Linked App Endpoint: ${appSeg.streamUrl}`,
            'Use the Reverse (◄) and Forward (►) buttons to switch across linked app streams and EPUB chapters on this channel.',
          ],
          narrationText: appSeg.narrationText,
        })),
      };

      appSyntheticBook.chapters.forEach((chapter, chapterIndexInBook) => {
        const segmentIndex = segments.length;
        const appSeg = linkedApp.segments[chapterIndexInBook];
        segments.push({
          segmentIndex,
          slotCode: `SEG ${String(segmentIndex + 1).padStart(2, '0')}`,
          channel,
          book: appSyntheticBook,
          bookIndexInChannel: 0,
          chapter,
          chapterIndexInBook,
          linkedApp,
          appStreamUrl: appSeg?.streamUrl ?? linkedApp.url,
        });
      });
    }

    channelBooks.forEach((book, bookIndexInChannel) => {
      book.chapters.forEach((chapter, chapterIndexInBook) => {
        const segmentIndex = segments.length;
        segments.push({
          segmentIndex,
          slotCode: `SEG ${String(segmentIndex + 1).padStart(2, '0')}`,
          channel,
          book,
          bookIndexInChannel,
          chapter,
          chapterIndexInBook,
          linkedApp,
          appStreamUrl: linkedApp?.url,
        });
      });
    });

    return {
      channelIndex,
      channel,
      books: channelBooks,
      segments,
    };
  });
}

/**
 * Creates a new custom genre channel (CH 111, CH 112, ...) with optional linked app (e.g. Pluto TV)
 * so the Document Library Channel Guide can grow to an unlimited number of channels.
 */
export function createCustomEpubChannel(
  existingCustom: readonly EpubChannelCategory[],
  params: {
    name: string;
    taxonomyPath?: string;
    description?: string;
    linkedApp?: LinkedChannelApp;
  },
): EpubChannelCategory {
  const all = getAllEpubChannels(existingCustom);
  const maxNum = all.reduce((max, c) => Math.max(max, c.channelNumber), 106);
  const nextNum = maxNum + 1;
  const palette = ['#38bdf8', '#10b981', '#f59e0b', '#a78bfa', '#22d3ee', '#f43f5e'];
  const accentHex = palette[nextNum % palette.length];
  const cleanName = params.name.trim() || `Custom Genre Channel ${nextNum}`;
  return {
    id: `ch-custom-${nextNum}-${Date.now().toString(36)}`,
    channelNumber: nextNum,
    callSign: `CH ${nextNum}`,
    name: cleanName,
    taxonomyPath:
      params.taxonomyPath?.trim() ||
      (params.linkedApp
        ? `${params.linkedApp.name} · ${params.linkedApp.category}`
        : 'Custom Genre · Operator Taxonomy · EPUB Channel'),
    description:
      params.description?.trim() ||
      (params.linkedApp
        ? `Linked ${params.linkedApp.name} broadcast channel (${params.linkedApp.url}).`
        : `Operator-curated EPUB channel for ${cleanName}.`),
    accentHex,
    isCustom: true,
    linkedApp: params.linkedApp,
  };
}

// ============================================================================
// Client-Side Zero-Dependency .EPUB (ZIP + OPF + XHTML) & Text Parser
// ============================================================================

interface ZipEntryRecord {
  fileName: string;
  compressionMethod: number;
  compressedData: Uint8Array;
  uncompressedSize: number;
}

function parseZipEntries(buffer: ArrayBuffer): ZipEntryRecord[] {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const entries: ZipEntryRecord[] = [];
  const decoder = new TextDecoder('utf-8');

  // Locate End of Central Directory (EOCD: 0x06054b50) to read accurate sizes even when data descriptors (bit 3) are used
  let eocdOffset = -1;
  const minEocdSearch = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minEocdSearch; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset >= 0) {
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let ptr = cdOffset;
    for (let idx = 0; idx < totalEntries && ptr + 46 <= bytes.length; idx++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const compressionMethod = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const uncompressedSize = view.getUint32(ptr + 24, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);

      const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      if (localHeaderOffset + 30 <= bytes.length && view.getUint32(localHeaderOffset, true) === 0x04034b50) {
        const localNameLen = view.getUint16(localHeaderOffset + 26, true);
        const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const dataEnd = Math.min(bytes.length, dataStart + compressedSize);
        if (!fileName.endsWith('/') && dataEnd >= dataStart) {
          entries.push({
            fileName,
            compressionMethod,
            compressedData: bytes.subarray(dataStart, dataEnd),
            uncompressedSize,
          });
        }
      }
    }
    if (entries.length > 0) {
      return entries;
    }
  }

  // Fallback linear scan of Local File Headers (0x04034b50)
  let offset = 0;
  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const uncompressedSize = view.getUint32(offset + 22, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (dataStart > bytes.length) break;
    const fileName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const dataEnd = Math.min(bytes.length, dataStart + compressedSize);
    if (!fileName.endsWith('/') && compressedSize > 0) {
      entries.push({
        fileName,
        compressionMethod,
        compressedData: bytes.subarray(dataStart, dataEnd),
        uncompressedSize,
      });
    }
    if (compressedSize === 0 && offset === dataEnd) break;
    offset = dataEnd;
  }

  return entries;
}

async function decodeZipEntryText(entry: ZipEntryRecord): Promise<string> {
  const decoder = new TextDecoder('utf-8');
  if (entry.compressionMethod === 0) {
    return decoder.decode(entry.compressedData);
  }
  if (entry.compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
    try {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(entry.compressedData);
      void writer.write(copy);
      void writer.close();
      const response = new Response(ds.readable);
      const ab = await response.arrayBuffer();
      return decoder.decode(ab);
    } catch {
      return '';
    }
  }
  return '';
}

function resolveRelativeZipPath(baseFilePath: string, relativeHref: string): string {
  const cleanHref = relativeHref.split('#')[0].split('?')[0];
  const baseParts = baseFilePath.split('/');
  baseParts.pop(); // remove filename
  for (const seg of cleanHref.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      baseParts.pop();
    } else {
      baseParts.push(seg);
    }
  }
  return baseParts.join('/');
}

function extractReadableChapterFromMarkup(
  rawHtml: string,
  chapterNumber: number,
  fallbackTitle: string,
): EpubChapter | null {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const headingEl = doc.querySelector('h1, h2, h3, title');
    const headingText = headingEl?.textContent?.replace(/\s+/g, ' ').trim();
    const paragraphEls = Array.from(doc.querySelectorAll('p, li, blockquote'));
    let paragraphs = paragraphEls
      .map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim())
      .filter((t) => t.length >= 20);

    if (paragraphs.length === 0) {
      const bodyText = (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (bodyText.length >= 20) {
        paragraphs = bodyText
          .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
          .reduce<string[]>((acc, sentence) => {
            const last = acc[acc.length - 1];
            if (!last || last.length > 260) {
              acc.push(sentence);
            } else {
              acc[acc.length - 1] = `${last} ${sentence}`;
            }
            return acc;
          }, []);
      }
    }

    if (paragraphs.length === 0) return null;
    const title =
      headingText && headingText.length > 1
        ? `Chapter ${chapterNumber} — ${headingText}`
        : `Chapter ${chapterNumber} — ${fallbackTitle}`;
    return {
      number: chapterNumber,
      title,
      paragraphs: paragraphs.slice(0, 18),
      narrationText: `${title}. ${paragraphs.slice(0, 3).join(' ')}`.slice(0, 520),
    };
  }

  const stripped = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length < 20) return null;
  const chunks = stripped.match(/.{1,320}(\s|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [stripped];
  const title = `Chapter ${chapterNumber} — ${fallbackTitle}`;
  return {
    number: chapterNumber,
    title,
    paragraphs: chunks.slice(0, 12),
    narrationText: `${title}. ${chunks.slice(0, 2).join(' ')}`.slice(0, 520),
  };
}

/**
 * Parses an uploaded .epub file (or plain-text/markdown fallback) entirely client-side
 * into an EpubBookRecord ready for the Document Library Channel Guide and CRT EPUB Reader.
 */
export async function parseEpubFileToBookRecord(
  file: File,
  options: {
    channelId: string;
    overrideTitle?: string;
    overrideAuthor?: string;
    taxonomyTags?: string;
  },
): Promise<EpubBookRecord> {
  const buffer = await file.arrayBuffer();
  const zipEntries = parseZipEntries(buffer);
  const baseTitle =
    options.overrideTitle?.trim() ||
    file.name.replace(/\.(epub|txt|md|html)$/i, '').replace(/[-_]+/g, ' ');

  let bookTitle = baseTitle;
  let bookAuthor = options.overrideAuthor?.trim() || 'Independent Sovereign Author';
  let bookSummary = `Local EPUB publication imported from ${file.name} into your sovereign reading library.`;
  const chapters: EpubChapter[] = [];

  if (zipEntries.length > 0) {
    const byPath = new Map<string, ZipEntryRecord>();
    for (const entry of zipEntries) {
      byPath.set(entry.fileName, entry);
    }

    // 1. Locate OPF package path from META-INF/container.xml or any .opf entry
    let opfPath = '';
    const containerEntry = byPath.get('META-INF/container.xml');
    if (containerEntry) {
      const containerXml = await decodeZipEntryText(containerEntry);
      const match = containerXml.match(/full-path=["']([^"']+\.opf)["']/i);
      if (match?.[1]) {
        opfPath = match[1];
      }
    }
    if (!opfPath) {
      const foundOpf = zipEntries.find((e) => e.fileName.toLowerCase().endsWith('.opf'));
      if (foundOpf) opfPath = foundOpf.fileName;
    }

    const orderedChapterEntries: ZipEntryRecord[] = [];
    if (opfPath && byPath.has(opfPath)) {
      const opfXml = await decodeZipEntryText(byPath.get(opfPath)!);
      if (!options.overrideTitle?.trim()) {
        const titleMatch = opfXml.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i);
        if (titleMatch?.[1]?.trim()) {
          bookTitle = titleMatch[1].replace(/<[^>]+>/g, '').trim();
        }
      }
      if (!options.overrideAuthor?.trim()) {
        const creatorMatch = opfXml.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i);
        if (creatorMatch?.[1]?.trim()) {
          bookAuthor = creatorMatch[1].replace(/<[^>]+>/g, '').trim();
        }
      }
      const descMatch = opfXml.match(/<dc:description[^>]*>([\s\S]*?)<\/dc:description>/i);
      if (descMatch?.[1]?.trim()) {
        bookSummary = descMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 260);
      }

      // Map manifest id -> href
      const manifestMap = new Map<string, string>();
      const itemRegex = /<item\b([^>]+)\/?>/gi;
      let itemMatch: RegExpExecArray | null;
      while ((itemMatch = itemRegex.exec(opfXml)) !== null) {
        const attrs = itemMatch[1];
        const idAttr = attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
        const hrefAttr = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
        if (idAttr && hrefAttr) {
          manifestMap.set(idAttr, decodeURIComponent(hrefAttr));
        }
      }

      // Follow spine itemref idref order
      const itemrefRegex = /<itemref\b[^>]*\bidref=["']([^"']+)["'][^>]*\/?>/gi;
      let refMatch: RegExpExecArray | null;
      while ((refMatch = itemrefRegex.exec(opfXml)) !== null) {
        const href = manifestMap.get(refMatch[1]);
        if (href) {
          const resolved = resolveRelativeZipPath(opfPath, href);
          const zipEntry = byPath.get(resolved) ?? byPath.get(href);
          if (zipEntry) {
            orderedChapterEntries.push(zipEntry);
          }
        }
      }
    }

    if (orderedChapterEntries.length === 0) {
      const htmlEntries = zipEntries.filter((e) =>
        /\.(xhtml|html|htm|xml)$/i.test(e.fileName) &&
        !e.fileName.toLowerCase().includes('container.xml') &&
        !e.fileName.toLowerCase().includes('toc.ncx'),
      );
      orderedChapterEntries.push(...htmlEntries);
    }

    for (const entry of orderedChapterEntries.slice(0, 24)) {
      const rawText = await decodeZipEntryText(entry);
      if (!rawText) continue;
      const cleanStub =
        entry.fileName
          .split('/')
          .pop()
          ?.replace(/\.(xhtml|html|htm|xml)$/i, '')
          .replace(/[-_]+/g, ' ') || `Section ${chapters.length + 1}`;
      const ch = extractReadableChapterFromMarkup(rawText, chapters.length + 1, cleanStub);
      if (ch) {
        chapters.push(ch);
      }
    }
  }

  // Fallback for raw text / markdown / non-zip .epub files
  if (chapters.length === 0) {
    const rawText = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    const cleaned = rawText.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F]/g, ' ').replace(/\s+/g, ' ').trim();
    const rawParagraphs =
      cleaned.length > 40
        ? cleaned.match(/.{1,340}(\s|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [cleaned]
        : [
            `Imported EPUB volume "${bookTitle}" (${file.name}, ${Math.max(1, Math.round(file.size / 1024))} KB) is registered in your Personal Reading Library.`,
            'Use the console arrow buttons to navigate chapters and Dimmer A / Dimmer B to scroll and magnify the CRT reader text.',
          ];

    const parasPerChapter = 4;
    for (let i = 0; i < Math.min(rawParagraphs.length, 24); i += parasPerChapter) {
      const slice = rawParagraphs.slice(i, i + parasPerChapter);
      const chNum = chapters.length + 1;
      const chTitle = `Chapter ${chNum} — ${bookTitle} (Part ${chNum})`;
      chapters.push({
        number: chNum,
        title: chTitle,
        paragraphs: slice,
        narrationText: `${chTitle}. ${slice.slice(0, 2).join(' ')}`.slice(0, 520),
      });
    }
  }

  const cleanFileName = file.name.toLowerCase().endsWith('.epub')
    ? file.name
    : `${file.name.replace(/\.[^.]+$/, '')}.epub`;

  return {
    id: `epub-user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    channelId: options.channelId || 'ch-personal-library',
    title: bookTitle,
    author: bookAuthor,
    epubFileName: cleanFileName,
    taxonomyTags:
      options.taxonomyTags?.trim() ||
      `Personal Library · Local EPUB · ${chapters.length} ${chapters.length === 1 ? 'Chapter' : 'Chapters'}`,
    summary: bookSummary,
    publishedYear: new Date().getFullYear().toString(),
    isUserImported: true,
    importedAt: new Date().toISOString(),
    chapters,
  };
}
