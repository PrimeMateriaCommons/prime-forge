import { getActiveDeviceCmsConfig } from '../signatures/cmsSovereignStore';

export type IntroVisualKind =
  | 'book'
  | 'recipe'
  | 'typewriter'
  | 'origami'
  | 'shield'
  | 'house'
  | 'receipt'
  | 'bridge'
  | 'try-it'
  | 'workstation';

export interface IntroSlide {
  index: number;
  slideNumber: number;
  visualKind: IntroVisualKind;
  title: string;
  onScreenText: string;
  narration: string;
  durationSec: number;
  accentHex: string;
  secondaryHex: string;
  startTimeSec: number;
  endTimeSec: number;
}

interface RawIntroSlide {
  visualKind: IntroVisualKind;
  title: string;
  onScreenText: string;
  narration: string;
  durationSec: number;
  accentHex: string;
  secondaryHex: string;
}

export type DefaultBroadcastChannelId =
  | 'welcome-intro'
  | 'document-library'
  | 'internet-browser'
  | 'open-channel-3'
  | 'open-channel-4'
  | 'open-channel-5'
  | 'contact-community';

export interface BroadcastChannelSegment {
  segmentIndex: number; // 0..S-1
  slotCode: string; // e.g. 'SEG 01', 'SEG 02', 'SEG 03'
  id: string;
  shortTitle: string;
  headerTitle: string;
  welcomeKicker: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  accentHex: string;
  secondaryHex: string;
  slides: readonly IntroSlide[];
  totalDurationSec: number;
}

export interface BroadcastChannelDeck {
  channelIndex: number; // 0 (Down) | 1..6 (Positions 1..6)
  id: DefaultBroadcastChannelId;
  knobLabel: string;
  shortName: string;
  headerTitle: string;
  welcomeKicker: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  accentHex: string;
  secondaryHex: string;
  slides: readonly IntroSlide[];
  totalDurationSec: number;
  segments: readonly BroadcastChannelSegment[];
}

function buildSlides(rawSlides: readonly RawIntroSlide[]): readonly IntroSlide[] {
  let cursor = 0;
  return rawSlides.map((raw, index) => {
    const startTimeSec = cursor;
    cursor += raw.durationSec;
    return {
      ...raw,
      index,
      slideNumber: index + 1,
      startTimeSec,
      endTimeSec: cursor,
    };
  });
}

const RAW_WELCOME_INTRO_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'book',
    title: 'The Story of the New Internet',
    onScreenText: 'How to build your own internet.',
    narration:
      'Today we share a story about how the internet works, and how we can build a new one that we actually own. It starts with the oldest language in the world.',
    durationSec: 16,
    accentHex: '#38bdf8',
    secondaryHex: '#f59e0b',
  },
  {
    visualKind: 'recipe',
    title: 'Step 1 — The Language of Math',
    onScreenText: 'Math is the universal language.',
    narration:
      "Computers don't speak English or Spanish. They speak Math. Math is the only language that is exactly the same everywhere in the universe. If you write a rule in math, it is true forever. So, we start by typing our instructions in math on a special kind of document.",
    durationSec: 19,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'typewriter',
    title: 'Architectural Vectors (.av) Documents.',
    onScreenText: 'Architectural Vectors (.av) Documents.',
    narration:
      "Think of it like a typewriter that types pure math onto a mechanical blueprint. This paper doesn't just have words on it—the calculator is built into the paper.",
    durationSec: 19,
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'origami',
    title: 'Step 3 — The Security Envelope',
    onScreenText: 'The document comes alive.',
    narration:
      'The security envelope holds a stack of documents inside it. The content_hash is like a wax seal across the flap. If anyone tries to change a single word on a single document, the seal breaks.',
    durationSec: 22,
    accentHex: '#22d3ee',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'shield',
    title: 'The Safety Badge',
    onScreenText: 'It brings its own safety badge.',
    narration:
      "Because that proof is built right in, your document brings its own safety badge. You don't have to ask a big company to give you a green lock for your browser—any computer can verify the document in an instant and trust it automatically.",
    durationSec: 19,
    accentHex: '#10b981',
    secondaryHex: '#34d399',
  },
  {
    visualKind: 'house',
    title: 'Step 4 — The New Internet We Own',
    onScreenText: 'No more renting.',
    narration:
      "In the old internet, you have to pay rent to a landlord just to have a website. In our new internet, you don't ask permission and you don't pay a fee. Once you author your document, you own your very own house on the web.",
    durationSec: 20,
    accentHex: '#38bdf8',
    secondaryHex: '#f43f5e',
  },
  {
    visualKind: 'receipt',
    title: 'The Proof of Work (The Receipt)',
    onScreenText: 'Every move makes a receipt.',
    narration:
      "Every time your document solves a problem, it prints out a receipt called 'Proof of Work.' It proves that your computer actually ran the calculation. If anyone ever asks, 'Did you really do it?' you just show them the receipt!",
    durationSec: 19,
    accentHex: '#f59e0b',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'bridge',
    title: 'Sovereign Handoff (Local-Only)',
    onScreenText: "Share when you're ready.",
    narration:
      'All your data stays on your device. It leaves only when you explicitly produce a signed .av artifact and hand it over—when, how, and to whom you choose. You can also export a specific receipt as a verifiable proof for anyone to inspect, without ever connecting the data-bank itself to a remote ledger.',
    durationSec: 18,
    accentHex: '#a78bfa',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'try-it',
    title: 'Try It Yourself!',
    onScreenText: 'The internet belongs to you!',
    narration:
      'Everything you just saw is accessible in this workstation. Press the lock button to setup your crypt, create your own AV document and start taking full control of your data. No permission needed, the internet belongs to you.',
    durationSec: 18,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
];

const RAW_DEVICE_FEATURES_SEGMENT_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'workstation',
    title: 'Device Part 1 — Rotary Knobs, Twin Dimmers & Switch Deck',
    onScreenText: 'Two rotary dials, twin dimmers, and six hardware switches.',
    narration:
      'The Left Knob chooses your broadcast channel or Vault studio, while the Right Knob scrolls channels, cycles tools, and picks cipher suites. Twin dimmer faders control Page Scroll and Zoom, and the six lower switches drive segment skip, play, audio, pause, and settings.',
    durationSec: 17,
    accentHex: '#22d3ee',
    secondaryHex: '#f59e0b',
  },
  {
    visualKind: 'workstation',
    title: 'Device Part 2 — Default View, Global Studios & Encrypted Vault',
    onScreenText: 'Three sovereign modes — Default, Global Studios, and Vault.',
    narration:
      'Start in Default View for the Intro, EPUB Channel Guide, and CRT Internet Browser. Press Global Studios to unlock six audiovisual creative decks, or press the center Lock button to enter the local-only encrypted Vault with CMS, CRM, ERP, Registrar, and Device CMS.',
    durationSec: 17,
    accentHex: '#38bdf8',
    secondaryHex: '#10b981',
  },
];

const RAW_ORIENTATION_ONBOARDING_SEGMENT_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'book',
    title: 'Orientation Part 1 — Channel Guide & CRT Internet Browser',
    onScreenText: 'Explore the Channel Guide and built-in CRT Browser.',
    narration:
      'Turn the Left Knob to Position 1 to open the EPUB Channel Guide, where the Right Knob scrolls channels clockwise down and counter-clockwise up while Reverse and Forward step across segments. Turn to Position 2 for the built-in CRT Internet Browser with eight Right Knob tools.',
    durationSec: 17,
    accentHex: '#34d399',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'try-it',
    title: 'Onboarding Part 2 — Vault Crypt Setup & First (.av) Artifact',
    onScreenText: 'Initialize your local crypt and seal your first (.av) document.',
    narration:
      'Press the center Lock button to set up your local keypair and pick your hash cipher suite. Once unlocked, use Left Knob Position 1 to craft documents, Position 2 for CRM consent records, Position 3 for ERP projects, Position 4 for the Registrar, and Position 6 to customize the entire device.',
    durationSec: 18,
    accentHex: '#10b981',
    secondaryHex: '#a78bfa',
  },
];

const RAW_DOCUMENT_LIBRARY_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'typewriter',
    title: 'CH 101 — Workstation Systems & Components (av-workstation-systems.epub)',
    onScreenText: 'CH 101 · Workstation Systems & Components · EPUB Channel',
    narration:
      'Channel 101 covers Workstation Systems and Components, containing the complete EPUB documentation for the hardware console, local Root CA, and runtime solvers that the workstation relies on.',
    durationSec: 16,
    accentHex: '#38bdf8',
    secondaryHex: '#fbbf24',
  },
  {
    visualKind: 'recipe',
    title: 'CH 102 — Computer Development & Architecture (local-first-computer-dev.epub)',
    onScreenText: 'CH 102 · Computer Development & Local-First OS · EPUB Channel',
    narration:
      'Channel 102 is Computer Development and Architecture, featuring EPUB monographs on local-first operating systems, deterministic state machines, and zero-cloud software engineering.',
    durationSec: 16,
    accentHex: '#22d3ee',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'house',
    title: 'CH 103 — Civic Infrastructure & Public Commons (civic-infrastructure-commons.epub)',
    onScreenText: 'CH 103 · Civic Infrastructure & Public Commons · EPUB Channel',
    narration:
      'Channel 103 explores Civic Infrastructure and Public Commons, documenting cooperative digital utilities, municipal mesh resolvers, and neighborhood reading relays.',
    durationSec: 16,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'bridge',
    title: 'CH 104 — History of the Liberation Movement (liberation-movement-history.epub)',
    onScreenText: 'CH 104 · History of the Liberation Movement · EPUB Channel',
    narration:
      'Channel 104 chronicles the History of the Liberation Movement, tracing the journey from digital enclosure and platform landlords to public-key self-custody and sovereign web homesteads.',
    durationSec: 16,
    accentHex: '#f59e0b',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'shield',
    title: 'CH 105 — Cryptographic Proofs & Protocols (pweh-csl-cryptography.epub)',
    onScreenText: 'CH 105 · Cryptographic Proofs & Protocols · EPUB Channel',
    narration:
      'Channel 105 provides Cryptographic Proofs and Protocols, detailing Canonical Schema Layer transport gates, Proof of Work Execution witnesses, and multi-suite digest attestation.',
    durationSec: 16,
    accentHex: '#a78bfa',
    secondaryHex: '#22d3ee',
  },
  {
    visualKind: 'book',
    title: 'CH 106 — Personal Reading Library (operator-reading-shelf.epub)',
    onScreenText: 'CH 106 · Personal Reading Library & Imported EPUB Shelf',
    narration:
      'Channel 106 is your Personal Reading Library. Import any standard EPUB book in Settings to build your own sovereign reading shelf and add unlimited genre channels to the guide.',
    durationSec: 16,
    accentHex: '#34d399',
    secondaryHex: '#38bdf8',
  },
];

const RAW_INTERNET_BROWSER_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'bridge',
    title: 'Browser 01 — Sovereign CRT Internet Browser',
    onScreenText: 'Browse av:// sovereign pages and the open web locally.',
    narration:
      'Left Knob Position 2 launches the built-in CRT Internet Browser. Enter any av protocol address or standard HTTPS website with zero background telemetry.',
    durationSec: 15,
    accentHex: '#38bdf8',
    secondaryHex: '#22d3ee',
  },
  {
    visualKind: 'typewriter',
    title: 'Browser 02 — Right Knob Browser Tool Bus',
    onScreenText: 'Eight hardware tools on the Right Knob.',
    narration:
      'Rotate the Right Knob to switch between Web Viewport, Tabs and Sessions, Bookmarks and Speed Dial, Search and Resolver, History and Downloads, Privacy Shield, Reader and Inspector, and Network Settings.',
    durationSec: 15,
    accentHex: '#22d3ee',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'shield',
    title: 'Browser 03 — Local Privacy Shield & Root CA',
    onScreenText: 'Tracker blocking, cookie isolation, and local Root CA verification.',
    narration:
      'The Privacy Shield blocks trackers, isolates third-party cookies, enforces HTTPS upgrades, and verifies local Ed25519 Root CA certificates.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'receipt',
    title: 'Browser 04 — Offline Snapshots & Reader Mode',
    onScreenText: 'Save verifiable local page snapshots anytime.',
    narration:
      'Switch to Reader and Inspector to strip visual clutter or inspect TLS headers, and capture local snapshots directly to your browser downloads.',
    durationSec: 15,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
];

const RAW_OPEN_CHANNEL_3_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'book',
    title: 'Open Channel 03 — Policies Moved to Channel Guide',
    onScreenText: 'Privacy, Terms, Disclaimer & About now live in CH 01 → CH 111.',
    narration:
      'Privacy Policy, Terms and Conditions, Disclaimer, and About A-V Prime have been consolidated inside Channel 111 of the Document Library Channel Guide on Left Knob Position 1.',
    durationSec: 15,
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'typewriter',
    title: 'Open Channel 03 — Customizable Broadcast Slot',
    onScreenText: 'Configure this slot from Vault Device CMS (Position 06).',
    narration:
      'This broadcast slot is open for custom operator programming. Unlock the Vault and open Device CMS on Left Knob Position 6 to customize its title and chapters.',
    durationSec: 15,
    accentHex: '#22d3ee',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'shield',
    title: 'Open Channel 03 — Local-Only Standby Carrier',
    onScreenText: 'Zero external feed · 100% local carrier.',
    narration:
      'No remote broadcast feed is connected to this channel. Turn Left Knob to Position 1 for the Document Library or Position 2 for the Internet Browser.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'try-it',
    title: 'Open Channel 03 — Ready for Operator Deck',
    onScreenText: 'Assign custom slides, notices, or guides at any time.',
    narration:
      'Use Device CMS inside the Vault to publish your own custom slide deck or operator handbook directly onto Channel 3.',
    durationSec: 15,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
];

const RAW_OPEN_CHANNEL_4_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'book',
    title: 'Open Channel 04 — Operator Broadcast Slot',
    onScreenText: 'Reserved open channel · Policies & About moved to CH 111.',
    narration:
      'Channel 4 is an open operator broadcast slot. To read the Privacy Policy, Terms and Conditions, Disclaimer, or About A-V Prime, turn the Left Knob to Position 1 and select Channel 111 in the guide.',
    durationSec: 15,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'recipe',
    title: 'Open Channel 04 — Device CMS Programmable',
    onScreenText: '100% customizable via Vault Left Knob Position 06.',
    narration:
      'All content outside the Vault can be tailored in Device CMS. Define custom titles, slides, and spoken narration for Channel 4 whenever needed.',
    durationSec: 15,
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'house',
    title: 'Open Channel 04 — Air-Gapped Standby',
    onScreenText: 'Autonomous local workstation carrier.',
    narration:
      'Channel 4 remains silent and local until programmed by the workstation operator.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'try-it',
    title: 'Open Channel 04 — Quick Navigation',
    onScreenText: 'CH 01 Library · CH 02 Internet Browser · CH 06 Contact.',
    narration:
      'Turn the Left Knob to Position 1 for the Document Library, Position 2 for the Internet Browser, or Position 6 for Contact and Operator Community.',
    durationSec: 15,
    accentHex: '#a78bfa',
    secondaryHex: '#38bdf8',
  },
];

const RAW_OPEN_CHANNEL_5_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'book',
    title: 'Open Channel 05 — Operator Broadcast Slot',
    onScreenText: 'Open standby slot · About & Legal now live in CH 111.',
    narration:
      'Channel 5 is an open standby channel. The About A-V Prime volume and legal policies are now unified inside Channel 111 of the Document Library Channel Guide.',
    durationSec: 15,
    accentHex: '#a78bfa',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'typewriter',
    title: 'Open Channel 05 — Custom Content Deck',
    onScreenText: 'Programmed locally through Vault Device CMS.',
    narration:
      'Use Vault Device CMS on Left Knob Position 6 to bind custom slides, briefings, or operator announcements to Channel 5.',
    durationSec: 15,
    accentHex: '#38bdf8',
    secondaryHex: '#22d3ee',
  },
  {
    visualKind: 'shield',
    title: 'Open Channel 05 — Zero Telemetry Carrier',
    onScreenText: 'Local CRT standby with zero background traffic.',
    narration:
      'Every open broadcast channel executes locally with zero remote tracking or external network beacons.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'bridge',
    title: 'Open Channel 05 — Next Stop: Contact & Community',
    onScreenText: 'Turn Left Knob clockwise to CH 06 Contact & Community.',
    narration:
      'Turn the Left Knob one detent clockwise to reach Channel 6, Contact and Operator Community.',
    durationSec: 15,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
];

const RAW_CONTACT_COMMUNITY_SLIDES: readonly RawIntroSlide[] = [
  {
    visualKind: 'bridge',
    title: 'Community 01 — Peer-to-Peer (.av) Exchange',
    onScreenText: 'Connect by exchanging signed (.av) artifacts.',
    narration:
      'The Architectural Vectors community communicates through signed A V documents. You can exchange blueprints, receipts, and contracts over any local or peer-to-peer channel.',
    durationSec: 15,
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
  },
  {
    visualKind: 'book',
    title: 'Community 02 — Open Protocol Stewardship',
    onScreenText: 'Contribute blueprints and RFCs to the open spec.',
    narration:
      'Operators around the world extend the A V specification by publishing signed blueprint proposals for new vector calculators, document templates, and verification tools.',
    durationSec: 15,
    accentHex: '#fbbf24',
    secondaryHex: '#38bdf8',
  },
  {
    visualKind: 'receipt',
    title: 'Community 03 — Verifiable Relay Archives',
    onScreenText: 'Public document mirrors with intact author seals.',
    narration:
      'Community librarians curate public collections of A V documents where every reader can independently verify the original author content_hash seal and Proof of Work receipt.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#fbbf24',
  },
  {
    visualKind: 'try-it',
    title: 'Community 04 — Start Your Sovereign Node Today',
    onScreenText: 'Press the Lock button to initialize your crypt.',
    narration:
      'You are already holding a complete Architectural Vectors workstation. Press the Lock button on the control panel to set up your crypt and author your first community blueprint.',
    durationSec: 15,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
  },
];

export const INTRO_SLIDES: readonly IntroSlide[] = buildSlides(RAW_WELCOME_INTRO_SLIDES);

export const INTRO_TOTAL_DURATION_SEC: number =
  INTRO_SLIDES[INTRO_SLIDES.length - 1]?.endTimeSec ?? 172;

interface RawSegmentDef {
  id: string;
  shortTitle: string;
  headerTitle: string;
  welcomeKicker: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  accentHex: string;
  secondaryHex: string;
  rawSlides: readonly RawIntroSlide[];
}

function buildSegments(defs: readonly RawSegmentDef[]): readonly BroadcastChannelSegment[] {
  return defs.map((def, idx) => {
    const slides = buildSlides(def.rawSlides);
    const totalDurationSec = slides[slides.length - 1]?.endTimeSec ?? 30;
    return {
      segmentIndex: idx,
      slotCode: `SEG ${String(idx + 1).padStart(2, '0')}`,
      id: def.id,
      shortTitle: def.shortTitle,
      headerTitle: def.headerTitle,
      welcomeKicker: def.welcomeKicker,
      welcomeTitle: def.welcomeTitle,
      welcomeSubtitle: def.welcomeSubtitle,
      accentHex: def.accentHex,
      secondaryHex: def.secondaryHex,
      slides,
      totalDurationSec,
    };
  });
}

function createDeck(
  channelIndex: number,
  id: DefaultBroadcastChannelId,
  knobLabel: string,
  shortName: string,
  headerTitle: string,
  welcomeKicker: string,
  welcomeTitle: string,
  welcomeSubtitle: string,
  accentHex: string,
  secondaryHex: string,
  rawSlides: readonly RawIntroSlide[],
  extraSegments?: readonly RawSegmentDef[],
): BroadcastChannelDeck {
  const segmentDefs: RawSegmentDef[] = extraSegments
    ? [
        {
          id: `${id}-seg-1`,
          shortTitle: channelIndex === 0 ? 'Intro' : 'Part 1',
          headerTitle,
          welcomeKicker,
          welcomeTitle,
          welcomeSubtitle,
          accentHex,
          secondaryHex,
          rawSlides,
        },
        ...extraSegments,
      ]
    : rawSlides.length >= 4 && channelIndex >= 3
      ? [
          {
            id: `${id}-seg-1`,
            shortTitle: 'Overview',
            headerTitle,
            welcomeKicker,
            welcomeTitle,
            welcomeSubtitle,
            accentHex,
            secondaryHex,
            rawSlides: rawSlides.slice(0, Math.ceil(rawSlides.length / 2)),
          },
          {
            id: `${id}-seg-2`,
            shortTitle: 'Operations',
            headerTitle: `${shortName} — Operations & Next Steps`,
            welcomeKicker: `${welcomeKicker} · Segment 02`,
            welcomeTitle: `${welcomeTitle} — Part 2`,
            welcomeSubtitle:
              rawSlides[Math.ceil(rawSlides.length / 2)]?.onScreenText ?? welcomeSubtitle,
            accentHex: secondaryHex,
            secondaryHex: accentHex,
            rawSlides: rawSlides.slice(Math.ceil(rawSlides.length / 2)),
          },
        ]
      : [
          {
            id: `${id}-seg-1`,
            shortTitle: shortName,
            headerTitle,
            welcomeKicker,
            welcomeTitle,
            welcomeSubtitle,
            accentHex,
            secondaryHex,
            rawSlides,
          },
        ];

  const segments = buildSegments(segmentDefs);
  const slides = buildSlides(rawSlides);
  const totalDurationSec = slides[slides.length - 1]?.endTimeSec ?? 60;
  return {
    channelIndex,
    id,
    knobLabel,
    shortName,
    headerTitle,
    welcomeKicker,
    welcomeTitle,
    welcomeSubtitle,
    accentHex,
    secondaryHex,
    slides,
    totalDurationSec,
    segments,
  };
}

export const DEFAULT_BROADCAST_CHANNELS: readonly BroadcastChannelDeck[] = [
  createDeck(
    0,
    'welcome-intro',
    '00 Welcome Intro (Down)',
    'WELCOME INTRO',
    'Intro — Architectural Vectors',
    'Architectural Vectors',
    'The Story of the New Internet',
    'How to build your own internet - Simply create an (.av) document with cryptographic proof that it belongs to you.',
    '#38bdf8',
    '#f59e0b',
    RAW_WELCOME_INTRO_SLIDES,
    [
      {
        id: 'device-features',
        shortTitle: 'Device Features',
        headerTitle: 'How the ΛV-PRIME Device Works',
        welcomeKicker: 'CH 100 · Hardware & Sovereign Modes',
        welcomeTitle: 'How the ΛV-PRIME Device Works',
        welcomeSubtitle:
          'Two rotary dials, twin dimmers, six hardware switches, and three local-first modes: Default View, Global Studios, and the Encrypted Vault.',
        accentHex: '#22d3ee',
        secondaryHex: '#f59e0b',
        rawSlides: RAW_DEVICE_FEATURES_SEGMENT_SLIDES,
      },
      {
        id: 'orientation-onboarding',
        shortTitle: 'Orientation & Onboarding',
        headerTitle: 'Operator Orientation & Onboarding',
        welcomeKicker: 'CH 100 · First 5 Minutes & Vault Setup',
        welcomeTitle: 'Orientation & Onboarding',
        welcomeSubtitle:
          'Step through the EPUB Channel Guide, browse with the CRT Internet Browser, initialize your local crypt, and seal your first (.av) document.',
        accentHex: '#10b981',
        secondaryHex: '#38bdf8',
        rawSlides: RAW_ORIENTATION_ONBOARDING_SEGMENT_SLIDES,
      },
    ],
  ),
  createDeck(
    1,
    'document-library',
    '01 Document Library',
    'DOCUMENT LIBRARY',
    'CH 01 — EPUB Channel Guide & Personal Reading Library',
    'EPUB Channel Guide · Arrow Controls Navigate · Play Opens Reader',
    'EPUB Channel Guide & Reading Library',
    'Use the Arrow Controls (◄ / ►) to navigate genre channels and EPUB books in the guide, then press Play (▶) to open and play the selected EPUB.',
    '#38bdf8',
    '#fbbf24',
    RAW_DOCUMENT_LIBRARY_SLIDES,
  ),
  createDeck(
    2,
    'internet-browser',
    '02 Internet Browser',
    'INTERNET BROWSER',
    'CH 02 — Sovereign CRT Internet Browser',
    'Right Knob Switches 8 Browser Tools · Local-First & Open Web',
    'CRT Internet Browser',
    'Browse sovereign av:// domains and the open web with zero telemetry. Rotate the Right Knob for Tabs, Bookmarks, Search, History, Privacy Shield, Reader/Inspector, and Network Settings.',
    '#38bdf8',
    '#22d3ee',
    RAW_INTERNET_BROWSER_SLIDES,
  ),
  createDeck(
    3,
    'open-channel-3',
    '03 Open Channel',
    'OPEN CHANNEL 03',
    'CH 03 — Open Operator Channel (Policies Moved to CH 111)',
    'Privacy · Terms · Disclaimer · About Now Live in CH 01 → CH 111',
    'Open Operator Channel 03',
    'Privacy Policy, Terms & Conditions, Disclaimer, and About ΛV-PRIME now live inside Channel 111 of the Document Library Channel Guide (Left Knob 01). Customize this slot in Vault Device CMS.',
    '#38bdf8',
    '#a78bfa',
    RAW_OPEN_CHANNEL_3_SLIDES,
  ),
  createDeck(
    4,
    'open-channel-4',
    '04 Open Channel',
    'OPEN CHANNEL 04',
    'CH 04 — Open Operator Channel',
    'Customizable Standby Slot · Program via Vault Device CMS',
    'Open Operator Channel 04',
    'Reserved broadcast slot ready for custom operator programming in Vault Device CMS (Position 06). Legal policies & About volumes are available in CH 01 → CH 111.',
    '#fbbf24',
    '#38bdf8',
    RAW_OPEN_CHANNEL_4_SLIDES,
  ),
  createDeck(
    5,
    'open-channel-5',
    '05 Open Channel',
    'OPEN CHANNEL 05',
    'CH 05 — Open Operator Channel',
    'Customizable Standby Slot · Next Detent: Contact & Community',
    'Open Operator Channel 05',
    'Reserved standby channel. Turn Left Knob to CH 01 for the Document Library (including CH 111 Policies & About), CH 02 for the Internet Browser, or CH 06 for Contact & Community.',
    '#a78bfa',
    '#38bdf8',
    RAW_OPEN_CHANNEL_5_SLIDES,
  ),
  createDeck(
    6,
    'contact-community',
    '06 Contact & Community',
    'CONTACT & COMMUNITY',
    'CH 06 — Contact & Operator Community',
    'Peer-to-Peer (.av) Operator Relay',
    'Contact & Operator Community',
    'Exchange signed (.av) blueprints and Proof of Work receipts across peer-to-peer relays. Press Play to view community channels.',
    '#10b981',
    '#38bdf8',
    RAW_CONTACT_COMMUNITY_SLIDES,
  ),
];

export function getBroadcastChannelDeck(channelIndex = 0): BroadcastChannelDeck {
  const clamped = Math.max(
    0,
    Math.min(DEFAULT_BROADCAST_CHANNELS.length - 1, Math.trunc(channelIndex)),
  );
  const base = DEFAULT_BROADCAST_CHANNELS[clamped] ?? DEFAULT_BROADCAST_CHANNELS[0];
  const cfg = getActiveDeviceCmsConfig();
  const ov = cfg.channelOverrides[clamped];
  if (!ov) return base;

  const slides: IntroSlide[] = base.slides.map((s, idx) => {
    const sov = ov.slides?.[idx];
    if (!sov) return s;
    return {
      ...s,
      title: sov.title?.trim() ? sov.title.trim() : s.title,
      onScreenText: sov.onScreenText?.trim() ? sov.onScreenText.trim() : s.onScreenText,
      narration: sov.narration?.trim() ? sov.narration.trim() : s.narration,
      accentHex: sov.accentHex?.trim() ? sov.accentHex.trim() : s.accentHex,
      secondaryHex: sov.secondaryHex?.trim() ? sov.secondaryHex.trim() : s.secondaryHex,
    };
  });

  const mergedHeaderTitle = ov.headerTitle?.trim() ? ov.headerTitle.trim() : base.headerTitle;
  const mergedWelcomeKicker = ov.welcomeKicker?.trim() ? ov.welcomeKicker.trim() : base.welcomeKicker;
  const mergedWelcomeTitle = ov.welcomeTitle?.trim() ? ov.welcomeTitle.trim() : base.welcomeTitle;
  const mergedWelcomeSubtitle = ov.welcomeSubtitle?.trim()
    ? ov.welcomeSubtitle.trim()
    : base.welcomeSubtitle;
  const mergedAccentHex = ov.accentHex?.trim() ? ov.accentHex.trim() : base.accentHex;
  const mergedSecondaryHex = ov.secondaryHex?.trim() ? ov.secondaryHex.trim() : base.secondaryHex;

  const segments: BroadcastChannelSegment[] = base.segments.map((seg, segIdx) => {
    if (segIdx !== 0) return seg;
    const segSlides = seg.slides.map((s, idx) => {
      const sov = ov.slides?.[idx];
      if (!sov) return s;
      return {
        ...s,
        title: sov.title?.trim() ? sov.title.trim() : s.title,
        onScreenText: sov.onScreenText?.trim() ? sov.onScreenText.trim() : s.onScreenText,
        narration: sov.narration?.trim() ? sov.narration.trim() : s.narration,
        accentHex: sov.accentHex?.trim() ? sov.accentHex.trim() : s.accentHex,
        secondaryHex: sov.secondaryHex?.trim() ? sov.secondaryHex.trim() : s.secondaryHex,
      };
    });
    return {
      ...seg,
      headerTitle: mergedHeaderTitle,
      welcomeKicker: mergedWelcomeKicker,
      welcomeTitle: mergedWelcomeTitle,
      welcomeSubtitle: mergedWelcomeSubtitle,
      accentHex: mergedAccentHex,
      secondaryHex: mergedSecondaryHex,
      slides: segSlides,
    };
  });

  return {
    ...base,
    shortName: ov.shortName?.trim() ? ov.shortName.trim() : base.shortName,
    headerTitle: mergedHeaderTitle,
    welcomeKicker: mergedWelcomeKicker,
    welcomeTitle: mergedWelcomeTitle,
    welcomeSubtitle: mergedWelcomeSubtitle,
    accentHex: mergedAccentHex,
    secondaryHex: mergedSecondaryHex,
    slides,
    segments,
  };
}

export function getBroadcastSegment(
  channelIndex = 0,
  segmentIndex = 0,
): BroadcastChannelSegment {
  const deck = getBroadcastChannelDeck(channelIndex);
  const segCount = Math.max(1, deck.segments.length);
  const safeIdx = ((Math.trunc(segmentIndex) % segCount) + segCount) % segCount;
  return deck.segments[safeIdx] ?? deck.segments[0];
}

export function stepBroadcastSegmentIndex(
  channelIndex: number,
  currentSegmentIndex: number,
  delta: 1 | -1,
): number {
  const deck = getBroadcastChannelDeck(channelIndex);
  const segCount = Math.max(1, deck.segments.length);
  return (((Math.trunc(currentSegmentIndex) + delta) % segCount) + segCount) % segCount;
}

export interface IntroSlideSnapshot {
  slide: IntroSlide;
  slideIndex: number;
  slideElapsedSec: number;
  slideProgress: number; // 0..1 within active slide
  totalProgress: number; // 0..1 across active segment
  isComplete: boolean;
}

export function clampIntroTime(
  timeSec: number,
  channelIndex = 0,
  segmentIndex = 0,
): number {
  const seg = getBroadcastSegment(channelIndex, segmentIndex);
  if (!Number.isFinite(timeSec)) return 0;
  return Math.max(0, Math.min(seg.totalDurationSec, timeSec));
}

export function getIntroSlideAtTime(
  timeSec: number,
  channelIndex = 0,
  segmentIndex = 0,
): IntroSlideSnapshot {
  const seg = getBroadcastSegment(channelIndex, segmentIndex);
  const slides = seg.slides;
  const totalDur = seg.totalDurationSec;
  const clamped = clampIntroTime(timeSec, channelIndex, segmentIndex);
  const isComplete = clamped >= totalDur - 0.001;

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    if (clamped < slide.endTimeSec || i === slides.length - 1) {
      const elapsed = Math.max(0, Math.min(slide.durationSec, clamped - slide.startTimeSec));
      return {
        slide,
        slideIndex: i,
        slideElapsedSec: elapsed,
        slideProgress: Math.max(0, Math.min(1, elapsed / Math.max(0.01, slide.durationSec))),
        totalProgress: Math.max(0, Math.min(1, clamped / Math.max(0.01, totalDur))),
        isComplete,
      };
    }
  }

  const first = slides[0];
  return {
    slide: first,
    slideIndex: 0,
    slideElapsedSec: 0,
    slideProgress: 0,
    totalProgress: 0,
    isComplete: false,
  };
}

export function getSlideStartTime(
  slideIndex: number,
  channelIndex = 0,
  segmentIndex = 0,
): number {
  const slides = getBroadcastSegment(channelIndex, segmentIndex).slides;
  const clampedIdx = Math.max(0, Math.min(slides.length - 1, Math.trunc(slideIndex)));
  return slides[clampedIdx]?.startTimeSec ?? 0;
}

export interface IntroChapterStepResult {
  chapter: number; // 0 = Welcome Title Screen, 1..N = Slides 1..N
  hasStarted: boolean;
  timeSec: number;
}

export function getActiveIntroChapter(
  hasStarted: boolean,
  timeSec: number,
  channelIndex = 0,
  segmentIndex = 0,
): number {
  if (!hasStarted) return 0;
  return getIntroSlideAtTime(timeSec, channelIndex, segmentIndex).slide.slideNumber;
}

export function stepIntroSlideTime(
  currentTimeSec: number,
  delta: 1 | -1,
  channelIndex = 0,
  segmentIndex = 0,
): number {
  const slides = getBroadcastSegment(channelIndex, segmentIndex).slides;
  const snap = getIntroSlideAtTime(currentTimeSec, channelIndex, segmentIndex);
  const targetIdx = Math.max(0, Math.min(slides.length - 1, snap.slideIndex + delta));
  return getSlideStartTime(targetIdx, channelIndex, segmentIndex);
}

export function stepIntroChapter(
  hasStarted: boolean,
  currentTimeSec: number,
  delta: 1 | -1,
  channelIndex = 0,
  segmentIndex = 0,
): IntroChapterStepResult {
  const slides = getBroadcastSegment(channelIndex, segmentIndex).slides;
  const currentChapter = getActiveIntroChapter(hasStarted, currentTimeSec, channelIndex, segmentIndex);
  const targetChapter = Math.max(0, Math.min(slides.length, currentChapter + delta));
  if (targetChapter === 0) {
    return {
      chapter: 0,
      hasStarted: false,
      timeSec: 0,
    };
  }
  return {
    chapter: targetChapter,
    hasStarted: true,
    timeSec: getSlideStartTime(targetChapter - 1, channelIndex, segmentIndex),
  };
}

export function formatRetroTimecode(timeSec: number): string {
  const clamped = Math.max(0, timeSec);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const frames = Math.floor((clamped % 1) * 30);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const ff = String(frames).padStart(2, '0');
  return `${mm}:${ss}:${ff}`;
}
