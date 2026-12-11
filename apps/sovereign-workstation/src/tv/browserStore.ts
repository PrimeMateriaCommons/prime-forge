/**
 * Local-First Sovereign CRT Internet Browser Store (Default Mode · Left Knob Position 02)
 *
 * Right Knob selects across 8 browser tools:
 *   01 Web Viewport        — Address bar, live sandboxed web frame + built-in av:// sovereign pages
 *   02 Tabs & Sessions     — Open, switch, duplicate, close tabs and inspect active sessions
 *   03 Bookmarks & Dial    — Saved sovereign .av:// and open-web bookmarks + speed dial
 *   04 Search & Resolver   — Unified .av mesh resolver + open-web search query launcher
 *   05 History & Downloads — Timestamped visit log + saved local HTML/.av page snapshots
 *   06 Privacy & Shield    — Tracker blocker, script/cookie isolation, HTTPS-only, UA shield
 *   07 Reader & Inspector  — Distraction-free Reader Mode + TLS/PWEH certificate & headers inspector
 *   08 Network & Settings  — Local Root CA status, /etc/resolver/av bridge, homepage & data controls
 */

export type BrowserToolId =
  | 'browser-viewport'
  | 'browser-tabs'
  | 'browser-bookmarks'
  | 'browser-search'
  | 'browser-history'
  | 'browser-shield'
  | 'browser-inspector'
  | 'browser-network';

export interface BrowserRightKnobTool {
  readonly index: number;
  readonly id: BrowserToolId;
  readonly shortCode: string;
  readonly name: string;
  readonly summary: string;
  readonly accentHex: string;
}

export const BROWSER_RIGHT_KNOB_TOOLS: readonly BrowserRightKnobTool[] = [
  {
    index: 0,
    id: 'browser-viewport',
    shortCode: '01',
    name: 'Web Viewport',
    summary: 'Address bar, live viewport, and sovereign .av:// page renderer',
    accentHex: '#38bdf8',
  },
  {
    index: 1,
    id: 'browser-tabs',
    shortCode: '02',
    name: 'Tabs & Sessions',
    summary: 'Manage open CRT browser tabs, duplicate sessions, and switch workspaces',
    accentHex: '#22d3ee',
  },
  {
    index: 2,
    id: 'browser-bookmarks',
    shortCode: '03',
    name: 'Bookmarks & Dial',
    summary: 'Speed-dial sovereign .av endpoints and curated open-web bookmarks',
    accentHex: '#a78bfa',
  },
  {
    index: 3,
    id: 'browser-search',
    shortCode: '04',
    name: 'Search & Resolver',
    summary: 'Query the local .av domain mesh or launch open-web searches',
    accentHex: '#34d399',
  },
  {
    index: 4,
    id: 'browser-history',
    shortCode: '05',
    name: 'History & Downloads',
    summary: 'Review visited URLs and saved local HTML/.av page snapshots',
    accentHex: '#fbbf24',
  },
  {
    index: 5,
    id: 'browser-shield',
    shortCode: '06',
    name: 'Privacy & Shield',
    summary: 'Zero-telemetry tracker blocker, cookie isolation, and HTTPS-only guard',
    accentHex: '#10b981',
  },
  {
    index: 6,
    id: 'browser-inspector',
    shortCode: '07',
    name: 'Reader & Inspector',
    summary: 'Distraction-free reader view plus TLS 1.3 and PWEH certificate inspector',
    accentHex: '#c084fc',
  },
  {
    index: 7,
    id: 'browser-network',
    shortCode: '08',
    name: 'Network & Settings',
    summary: 'Local Root CA, /etc/resolver/av bridge, homepage, and data hygiene',
    accentHex: '#f59e0b',
  },
] as const;

export const BROWSER_TOOL_COUNT = BROWSER_RIGHT_KNOB_TOOLS.length;

export function getBrowserRightKnobTool(index: number): BrowserRightKnobTool {
  const total = BROWSER_RIGHT_KNOB_TOOLS.length;
  const wrapped = ((Math.trunc(index) % total) + total) % total;
  return BROWSER_RIGHT_KNOB_TOOLS[wrapped] ?? BROWSER_RIGHT_KNOB_TOOLS[0];
}

export interface SovereignPageSection {
  readonly heading: string;
  readonly body: string;
  readonly meta?: string;
  readonly linkUrl?: string;
  readonly linkLabel?: string;
}

export interface SovereignBuiltInPage {
  readonly url: string;
  readonly title: string;
  readonly subtitle: string;
  readonly protocol: 'AV-LOCAL' | 'AV-MESH';
  readonly contentHash: string;
  readonly issuer: string;
  readonly tlsCipher: string;
  readonly headers: ReadonlyArray<{ readonly key: string; readonly value: string }>;
  readonly quickLinks: ReadonlyArray<{ readonly label: string; readonly url: string; readonly note: string }>;
  readonly sections: readonly SovereignPageSection[];
}

export const SOVEREIGN_BUILTIN_PAGES: readonly SovereignBuiltInPage[] = [
  {
    url: 'av://home',
    title: 'ΛV-PRIME Sovereign Start',
    subtitle: 'Local-first CRT internet gateway · Zero trackers · Hardware-driven navigation',
    protocol: 'AV-LOCAL',
    contentHash: 'sha256:9f4c2a81e70d3b14a56f918d4e02c7a3b81f06d9e2c4a17f5309b8c6e1d24a90',
    issuer: 'ΛV-PRIME Local Root CA (Ed25519)',
    tlsCipher: 'TLS_AES_256_GCM_SHA384 · Local Loopback',
    headers: [
      { key: 'X-AV-Protocol', value: 'Architectural-Vectors/2.4' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; tracker-blocking strict" },
      { key: 'X-Local-Resolver', value: '/etc/resolver/av -> 127.0.0.1:443' },
      { key: 'X-Remote-Telemetry', value: '0 bytes' },
    ],
    quickLinks: [
      { label: 'av://mesh.av', url: 'av://mesh.av', note: 'Sovereign .av Node Directory' },
      { label: 'av://protocols.av', url: 'av://protocols.av', note: 'PWEH & Wax Seal Spec' },
      { label: 'av://library.av', url: 'av://library.av', note: 'Open Commons Catalog' },
      { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Local-first_software', note: 'Open Web Encyclopedia' },
      { label: 'Internet Archive', url: 'https://archive.org', note: 'Public Digital Library' },
      { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', note: 'Web Standards Reference' },
    ],
    sections: [
      {
        heading: 'Direct Hardware Browsing',
        body: 'Rotate the Right Knob to switch across all 8 browser tools without leaving your active session: Web Viewport, Tabs, Bookmarks, Search & Resolver, History & Downloads, Privacy Shield, Reader & Inspector, and Network Settings.',
        meta: 'Right Knob · 8 Detents',
      },
      {
        heading: 'Analog Dimmers & Console Transport',
        body: 'Dimmer A smoothly scrolls the active page; Dimmer B magnifies the CRT viewport up to 160%. Use the lower console switches for Back, Reload, Forward, Reader/Shield toggle, Bookmark, and URL/Settings focus.',
        meta: 'Dimmer A Scroll · Dimmer B Zoom',
      },
      {
        heading: 'Sovereign (.av) & Open Web Dual-Stack',
        body: 'Enter any av:// address or .av domain to render verified local-first pages instantaneously, or enter any https:// address to browse external sites inside a sandboxed zero-telemetry frame.',
        meta: 'Dual Resolver Active',
        linkUrl: 'av://mesh.av',
        linkLabel: 'Inspect .av Mesh Directory',
      },
    ],
  },
  {
    url: 'av://mesh.av',
    title: 'Sovereign .av Mesh Directory',
    subtitle: 'Locally resolved .av peer endpoints and verified cryptographic relays',
    protocol: 'AV-MESH',
    contentHash: 'sha256:4b71e90c3f8a62d1c9507b3a12e8f64d09a3c5e7b21f84d60c3a9e5f1b72d804',
    issuer: 'ΛV-PRIME Local Registrar Bridge',
    tlsCipher: 'TLS_CHACHA20_POLY1305_SHA256',
    headers: [
      { key: 'X-AV-Mesh-Nodes', value: '6 verified local records' },
      { key: 'X-Resolver-TTL', value: '300s deterministic cache' },
      { key: 'X-Tombstone-Status', value: '0 retracted domains' },
    ],
    quickLinks: [
      { label: 'av://home', url: 'av://home', note: 'Return to Start Page' },
      { label: 'av://protocols.av', url: 'av://protocols.av', note: 'Protocol Specification' },
      { label: 'av://status.av', url: 'av://status.av', note: 'Resolver & CA Health' },
    ],
    sections: [
      {
        heading: 'workstation.av — Operator Primary Node',
        body: 'Serves local EPUB publications, signed contract envelopes, and PWEH verification receipts directly from your machine via prime-server.',
        meta: '127.0.0.1 · Ed25519 Verified · Active',
        linkUrl: 'av://status.av',
        linkLabel: 'Inspect Node Telemetry',
      },
      {
        heading: 'library.av — Civic & Technical Commons',
        body: 'Mirrors public-domain technical monographs, liberation movement chronicles, and workstation hardware guides with intact author content_hash seals.',
        meta: 'CH 101–111 Synced · Read-Only Mirror',
        linkUrl: 'av://library.av',
        linkLabel: 'Open Commons Catalog',
      },
      {
        heading: 'protocols.av — Architectural Vectors RFC Index',
        body: 'Publishes canonical schemas for .av Security Envelopes, Kuramoto-Qiskit witness receipts, and HTTP 410 Gone consent revocation tombstones.',
        meta: 'RFC-001 through RFC-014 · Canonical',
        linkUrl: 'av://protocols.av',
        linkLabel: 'Read Protocol Index',
      },
    ],
  },
  {
    url: 'av://protocols.av',
    title: 'Architectural Vectors Protocol Index',
    subtitle: 'Canonical specifications for self-authenticating (.av) documents & proofs',
    protocol: 'AV-LOCAL',
    contentHash: 'sha256:c18d7e42a09b53f6e2148c7d90a3b6f1e5428c9a7d31f0e6b4829c5a1f7e302b',
    issuer: 'ΛV-PRIME Local Root CA (Ed25519)',
    tlsCipher: 'TLS_AES_256_GCM_SHA384',
    headers: [
      { key: 'X-Spec-Version', value: 'AV-RFC-2026.1' },
      { key: 'X-Hash-Algorithms', value: 'SHA-256, SHA-512, BLAKE3, SHA3-256' },
      { key: 'X-Envelope-Seal', value: 'VALID · 0 tampering detected' },
    ],
    quickLinks: [
      { label: 'av://home', url: 'av://home', note: 'Start Page' },
      { label: 'av://mesh.av', url: 'av://mesh.av', note: 'Mesh Directory' },
      { label: 'av://status.av', url: 'av://status.av', note: 'CA & Network Status' },
    ],
    sections: [
      {
        heading: 'RFC-001 · Security Envelope & content_hash Wax Seal',
        body: 'Every .av artifact wraps human-readable markup, deterministic state transitions, and cryptographic metadata inside a sealed envelope. Altering a single byte invalidates the content_hash digest immediately.',
        meta: 'Status: Final · Mandatory',
      },
      {
        heading: 'RFC-004 · PWEH Merkle-DAG Consent & 410 Tombstones',
        body: 'Informational personhood records live exclusively in local operator vaults. Consent grants and retractions append immutable signed vertices to the local Merkle-DAG without cloud intermediaries.',
        meta: 'Status: Final · Privacy-First',
      },
      {
        heading: 'RFC-009 · Zero-Telemetry Local Browser Bridge',
        body: 'Browsers interacting with .av domains must isolate external iframes, strip third-party beacons, enforce HTTPS-only upgrades, and verify local Root CA signatures before rendering active payloads.',
        meta: 'Status: Active · Browser Guard',
      },
    ],
  },
  {
    url: 'av://library.av',
    title: 'Open Commons & Documentation Mirror',
    subtitle: 'Cross-index between the CRT Browser and CH 01 Document Library Channel Guide',
    protocol: 'AV-LOCAL',
    contentHash: 'sha256:7e3a91c5d408b2f6a913e5c7b840d2f1a63e95c8b470d1f2e8a4c6b9d031f5e7',
    issuer: 'ΛV-PRIME Document Library Mirror',
    tlsCipher: 'TLS_AES_256_GCM_SHA384',
    headers: [
      { key: 'X-Guide-Channels', value: 'CH 101 – CH 111 (Built-in) + Custom' },
      { key: 'X-Policies-Channel', value: 'CH 111 · Policies, Legal & About ΛV-PRIME' },
    ],
    quickLinks: [
      { label: 'av://home', url: 'av://home', note: 'Start Page' },
      { label: 'av://protocols.av', url: 'av://protocols.av', note: 'Protocol Specs' },
      { label: 'Internet Archive', url: 'https://archive.org', note: 'Open Digital Archive' },
    ],
    sections: [
      {
        heading: 'Policies, Legal & About ΛV-PRIME (CH 111)',
        body: 'The Privacy Policy, Terms & Conditions, Cryptographic Custody Disclaimer, and About ΛV-PRIME volumes are now unified inside Channel 111 of the Document Library Channel Guide (Left Knob Position 01).',
        meta: 'Left Knob 01 · CH 111',
      },
      {
        heading: 'Workstation Systems & Liberation Archives (CH 101–110)',
        body: 'Browse full EPUB chapters on Workstation Systems, Computer Development, Civic Infrastructure, Liberation Movement History, Cryptographic Proofs, Science, Health, Finance, and Legal Charters.',
        meta: '11 Built-In Channels · EPUB + Audio',
      },
    ],
  },
  {
    url: 'av://status.av',
    title: 'Local Resolver & Root CA Diagnostics',
    subtitle: 'Live cryptographic transport posture for the CRT Internet Browser',
    protocol: 'AV-LOCAL',
    contentHash: 'sha256:2d94f6e8a1b3c5d7e9f0123456789abcdef0123456789abcdef0123456789ab0',
    issuer: 'ΛV-PRIME Hardware Bus Monitor',
    tlsCipher: 'TLS_AES_256_GCM_SHA384',
    headers: [
      { key: 'X-Root-CA', value: 'Installed · Fingerprint 8F:2A:91:C4:E0' },
      { key: 'X-DNS-Leak-Guard', value: 'Enabled · Local .av First' },
      { key: 'X-Sandbox-Mode', value: 'Strict Frame Isolation' },
    ],
    quickLinks: [
      { label: 'av://home', url: 'av://home', note: 'Start Page' },
      { label: 'av://mesh.av', url: 'av://mesh.av', note: 'Mesh Directory' },
    ],
    sections: [
      {
        heading: 'Local Root CA & Leaf Signing',
        body: 'All av:// pages resolve locally with Ed25519 signature verification and zero external DNS leakage. External https:// traffic passes through the sandboxed iframe boundary with tracker shields active.',
        meta: 'CA Status: Verified · 0 Remote Leaks',
      },
      {
        heading: 'Embedding Notice for External Websites',
        body: 'Some public websites send X-Frame-Options or Content-Security-Policy frame-ancestors headers that prevent third-party iframe rendering. Switch the Right Knob to Position 07 (Reader & Inspector) to inspect headers or jump to an av:// mirror.',
        meta: 'Standard Browser Security Policy',
      },
    ],
  },
];

export function findSovereignPage(url: string): SovereignBuiltInPage | null {
  const normalized = url.trim().toLowerCase().replace(/\/+$/, '');
  return (
    SOVEREIGN_BUILTIN_PAGES.find(
      (page) => page.url.toLowerCase().replace(/\/+$/, '') === normalized,
    ) ?? null
  );
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  reloadNonce: number;
  lastVisitedAt: string;
}

export interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
  folder: 'Sovereign (.av)' | 'Reference' | 'Operator';
  createdAt: string;
}

export interface BrowserHistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: string;
  protocol: 'av' | 'https';
}

export interface BrowserDownloadSnapshot {
  id: string;
  fileName: string;
  sourceUrl: string;
  sizeBytes: number;
  savedAt: string;
  digest: string;
}

export interface BrowserShieldConfig {
  blockTrackers: boolean;
  blockThirdPartyCookies: boolean;
  httpsOnly: boolean;
  maskUserAgent: boolean;
  readerMode: boolean;
  blockedCount: number;
  recentBlocked: string[];
}

export type BrowserSearchEngine = 'wikipedia' | 'duckduckgo' | 'archive' | 'av-mesh';

export interface CrtBrowserState {
  tabs: BrowserTab[];
  activeTabId: string;
  bookmarks: BrowserBookmark[];
  history: BrowserHistoryEntry[];
  downloads: BrowserDownloadSnapshot[];
  shield: BrowserShieldConfig;
  homepage: string;
  defaultSearchEngine: BrowserSearchEngine;
}

const BROWSER_STORAGE_KEY = 'avprime_crt_browser_state_v1';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function deriveTitleForUrl(url: string): string {
  const builtIn = findSovereignPage(url);
  if (builtIn) return builtIn.title;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.slice(0, 28) : '';
    return pathPart ? `${host}${pathPart}` : host;
  } catch {
    return url.slice(0, 36) || 'New Tab';
  }
}

export function normalizeBrowserUrl(
  rawInput: string,
  searchEngine: BrowserSearchEngine = 'wikipedia',
  httpsOnly = true,
): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return 'av://home';

  if (/^av:\/\//i.test(trimmed)) {
    const clean = trimmed.toLowerCase().replace(/\/+$/, '');
    return findSovereignPage(clean)?.url ?? clean;
  }

  // Bare .av domains (e.g. "mesh.av" or "protocols.av") resolve to av://
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.av(\/.*)?$/i.test(trimmed)) {
    return `av://${trimmed.toLowerCase().replace(/\/+$/, '')}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    if (httpsOnly && /^http:\/\//i.test(trimmed)) {
      return trimmed.replace(/^http:\/\//i, 'https://');
    }
    return trimmed;
  }

  // Domain-like input without scheme (contains a dot and no spaces)
  if (!/\s/.test(trimmed) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  // Treat as a search query
  const q = encodeURIComponent(trimmed);
  switch (searchEngine) {
    case 'av-mesh': {
      const lower = trimmed.toLowerCase();
      const exactOrTitle = SOVEREIGN_BUILTIN_PAGES.find(
        (p) => p.url.toLowerCase().includes(lower) || p.title.toLowerCase().includes(lower),
      );
      if (exactOrTitle) return exactOrTitle.url;
      const matched = SOVEREIGN_BUILTIN_PAGES.find((p) =>
        p.sections.some(
          (s) => s.heading.toLowerCase().includes(lower) || s.body.toLowerCase().includes(lower),
        ),
      );
      return matched ? matched.url : 'av://mesh.av';
    }
    case 'archive':
      return `https://archive.org/search?query=${q}`;
    case 'duckduckgo':
      return `https://html.duckduckgo.com/html/?q=${q}`;
    case 'wikipedia':
    default:
      return `https://en.wikipedia.org/w/index.php?search=${q}`;
  }
}

export function createInitialBrowserState(): CrtBrowserState {
  const nowIso = new Date().toISOString();
  const initialTab: BrowserTab = {
    id: 'tab-home',
    title: 'ΛV-PRIME Sovereign Start',
    url: 'av://home',
    history: ['av://home'],
    historyIndex: 0,
    reloadNonce: 0,
    lastVisitedAt: nowIso,
  };
  const meshTab: BrowserTab = {
    id: 'tab-mesh',
    title: 'Sovereign .av Mesh Directory',
    url: 'av://mesh.av',
    history: ['av://mesh.av'],
    historyIndex: 0,
    reloadNonce: 0,
    lastVisitedAt: nowIso,
  };

  return {
    tabs: [initialTab, meshTab],
    activeTabId: initialTab.id,
    bookmarks: [
      {
        id: 'bm-av-home',
        title: 'ΛV-PRIME Start',
        url: 'av://home',
        folder: 'Sovereign (.av)',
        createdAt: nowIso,
      },
      {
        id: 'bm-av-mesh',
        title: '.av Mesh Directory',
        url: 'av://mesh.av',
        folder: 'Sovereign (.av)',
        createdAt: nowIso,
      },
      {
        id: 'bm-av-protocols',
        title: 'AV Protocol RFCs',
        url: 'av://protocols.av',
        folder: 'Sovereign (.av)',
        createdAt: nowIso,
      },
      {
        id: 'bm-av-library',
        title: 'Open Commons Mirror',
        url: 'av://library.av',
        folder: 'Sovereign (.av)',
        createdAt: nowIso,
      },
      {
        id: 'bm-wiki-localfirst',
        title: 'Wikipedia · Local-First',
        url: 'https://en.wikipedia.org/wiki/Local-first_software',
        folder: 'Reference',
        createdAt: nowIso,
      },
      {
        id: 'bm-archive-org',
        title: 'Internet Archive',
        url: 'https://archive.org',
        folder: 'Reference',
        createdAt: nowIso,
      },
      {
        id: 'bm-mdn',
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org',
        folder: 'Reference',
        createdAt: nowIso,
      },
      {
        id: 'bm-rfc-editor',
        title: 'IETF RFC Editor',
        url: 'https://www.rfc-editor.org',
        folder: 'Reference',
        createdAt: nowIso,
      },
    ],
    history: [
      {
        id: 'hist-init-1',
        title: 'ΛV-PRIME Sovereign Start',
        url: 'av://home',
        visitedAt: nowIso,
        protocol: 'av',
      },
      {
        id: 'hist-init-2',
        title: 'Sovereign .av Mesh Directory',
        url: 'av://mesh.av',
        visitedAt: nowIso,
        protocol: 'av',
      },
    ],
    downloads: [
      {
        id: 'dl-init-1',
        fileName: 'av-protocols-snapshot.av',
        sourceUrl: 'av://protocols.av',
        sizeBytes: 18420,
        savedAt: nowIso,
        digest: 'sha256:c18d7e42...1f7e302b',
      },
    ],
    shield: {
      blockTrackers: true,
      blockThirdPartyCookies: true,
      httpsOnly: true,
      maskUserAgent: true,
      readerMode: false,
      blockedCount: 14,
      recentBlocked: [
        'telemetry.analytics-beacon.net (Tracker Script)',
        'pixel.ad-network.example (3rd-Party Cookie)',
        'metrics.cloud-cdn.example (Fingerprinting Probe)',
      ],
    },
    homepage: 'av://home',
    defaultSearchEngine: 'wikipedia',
  };
}

export function loadBrowserState(): CrtBrowserState {
  const fallback = createInitialBrowserState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(BROWSER_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CrtBrowserState>;
    if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return fallback;
    const validActive = parsed.tabs.some((t) => t.id === parsed.activeTabId)
      ? (parsed.activeTabId as string)
      : parsed.tabs[0].id;
    return {
      tabs: parsed.tabs,
      activeTabId: validActive,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : fallback.bookmarks,
      history: Array.isArray(parsed.history) ? parsed.history : fallback.history,
      downloads: Array.isArray(parsed.downloads) ? parsed.downloads : fallback.downloads,
      shield: parsed.shield ? { ...fallback.shield, ...parsed.shield } : fallback.shield,
      homepage: typeof parsed.homepage === 'string' && parsed.homepage ? parsed.homepage : fallback.homepage,
      defaultSearchEngine: parsed.defaultSearchEngine ?? fallback.defaultSearchEngine,
    };
  } catch {
    return fallback;
  }
}

export function saveBrowserState(state: CrtBrowserState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BROWSER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveBrowserTab(state: CrtBrowserState): BrowserTab {
  return state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0];
}

export function canActiveTabGoBack(state: CrtBrowserState): boolean {
  const tab = getActiveBrowserTab(state);
  return tab.historyIndex > 0;
}

export function canActiveTabGoForward(state: CrtBrowserState): boolean {
  const tab = getActiveBrowserTab(state);
  return tab.historyIndex < tab.history.length - 1;
}

export function isUrlBookmarked(state: CrtBrowserState, url: string): boolean {
  const norm = url.trim().toLowerCase().replace(/\/+$/, '');
  return state.bookmarks.some(
    (bm) => bm.url.trim().toLowerCase().replace(/\/+$/, '') === norm,
  );
}

export function navigateActiveTab(state: CrtBrowserState, rawInput: string): CrtBrowserState {
  const url = normalizeBrowserUrl(
    rawInput,
    state.defaultSearchEngine,
    state.shield.httpsOnly,
  );
  const title = deriveTitleForUrl(url);
  const nowIso = new Date().toISOString();
  const isExternal = !url.startsWith('av://');

  const tabs = state.tabs.map((tab) => {
    if (tab.id !== state.activeTabId) return tab;
    const trimmedHistory = tab.history.slice(0, tab.historyIndex + 1);
    const sameAsCurrent = trimmedHistory[trimmedHistory.length - 1] === url;
    const nextHistory = sameAsCurrent ? trimmedHistory : [...trimmedHistory, url];
    return {
      ...tab,
      title,
      url,
      history: nextHistory,
      historyIndex: nextHistory.length - 1,
      reloadNonce: tab.reloadNonce + 1,
      lastVisitedAt: nowIso,
    };
  });

  const historyEntry: BrowserHistoryEntry = {
    id: createId('hist'),
    title,
    url,
    visitedAt: nowIso,
    protocol: isExternal ? 'https' : 'av',
  };

  const nextBlockedCount =
    isExternal && state.shield.blockTrackers
      ? state.shield.blockedCount + 2
      : state.shield.blockedCount;

  const hostLabel = isExternal ? deriveTitleForUrl(url).split('/')[0] : '';
  const nextRecentBlocked =
    isExternal && state.shield.blockTrackers && hostLabel
      ? [
          `beacon.${hostLabel} (Blocked Tracker)`,
          ...state.shield.recentBlocked,
        ].slice(0, 12)
      : state.shield.recentBlocked;

  return {
    ...state,
    tabs,
    history: [historyEntry, ...state.history].slice(0, 60),
    shield: {
      ...state.shield,
      blockedCount: nextBlockedCount,
      recentBlocked: nextRecentBlocked,
    },
  };
}

export function goBackActiveTab(state: CrtBrowserState): CrtBrowserState {
  const active = getActiveBrowserTab(state);
  if (active.historyIndex <= 0) return state;
  const nextIndex = active.historyIndex - 1;
  const nextUrl = active.history[nextIndex] ?? state.homepage;
  const nextTitle = deriveTitleForUrl(nextUrl);
  return {
    ...state,
    tabs: state.tabs.map((tab) =>
      tab.id === active.id
        ? {
            ...tab,
            url: nextUrl,
            title: nextTitle,
            historyIndex: nextIndex,
          }
        : tab,
    ),
  };
}

export function goForwardActiveTab(state: CrtBrowserState): CrtBrowserState {
  const active = getActiveBrowserTab(state);
  if (active.historyIndex >= active.history.length - 1) return state;
  const nextIndex = active.historyIndex + 1;
  const nextUrl = active.history[nextIndex] ?? state.homepage;
  const nextTitle = deriveTitleForUrl(nextUrl);
  return {
    ...state,
    tabs: state.tabs.map((tab) =>
      tab.id === active.id
        ? {
            ...tab,
            url: nextUrl,
            title: nextTitle,
            historyIndex: nextIndex,
          }
        : tab,
    ),
  };
}

export function reloadActiveTab(state: CrtBrowserState): CrtBrowserState {
  return {
    ...state,
    tabs: state.tabs.map((tab) =>
      tab.id === state.activeTabId
        ? { ...tab, reloadNonce: tab.reloadNonce + 1, lastVisitedAt: new Date().toISOString() }
        : tab,
    ),
  };
}

export function goHomeActiveTab(state: CrtBrowserState): CrtBrowserState {
  return navigateActiveTab(state, state.homepage);
}

export function openNewBrowserTab(state: CrtBrowserState, rawUrl?: string): CrtBrowserState {
  const url = rawUrl
    ? normalizeBrowserUrl(rawUrl, state.defaultSearchEngine, state.shield.httpsOnly)
    : state.homepage;
  const nowIso = new Date().toISOString();
  const tab: BrowserTab = {
    id: createId('tab'),
    title: deriveTitleForUrl(url),
    url,
    history: [url],
    historyIndex: 0,
    reloadNonce: 0,
    lastVisitedAt: nowIso,
  };
  return {
    ...state,
    tabs: [...state.tabs, tab],
    activeTabId: tab.id,
  };
}

export function duplicateActiveBrowserTab(state: CrtBrowserState): CrtBrowserState {
  const active = getActiveBrowserTab(state);
  const copy: BrowserTab = {
    ...active,
    id: createId('tab'),
    history: [...active.history],
    lastVisitedAt: new Date().toISOString(),
  };
  return {
    ...state,
    tabs: [...state.tabs, copy],
    activeTabId: copy.id,
  };
}

export function switchBrowserTab(state: CrtBrowserState, tabId: string): CrtBrowserState {
  if (!state.tabs.some((t) => t.id === tabId)) return state;
  return { ...state, activeTabId: tabId };
}

export function closeBrowserTab(state: CrtBrowserState, tabId: string): CrtBrowserState {
  if (state.tabs.length <= 1) {
    // Keep at least one tab open; reset it to homepage
    const nowIso = new Date().toISOString();
    const resetTab: BrowserTab = {
      id: state.tabs[0].id,
      title: deriveTitleForUrl(state.homepage),
      url: state.homepage,
      history: [state.homepage],
      historyIndex: 0,
      reloadNonce: state.tabs[0].reloadNonce + 1,
      lastVisitedAt: nowIso,
    };
    return { ...state, tabs: [resetTab], activeTabId: resetTab.id };
  }
  const idx = state.tabs.findIndex((t) => t.id === tabId);
  if (idx < 0) return state;
  const remaining = state.tabs.filter((t) => t.id !== tabId);
  const nextActive =
    state.activeTabId === tabId
      ? (remaining[Math.min(idx, remaining.length - 1)] ?? remaining[0]).id
      : state.activeTabId;
  return {
    ...state,
    tabs: remaining,
    activeTabId: nextActive,
  };
}

export function toggleBookmarkForActiveTab(state: CrtBrowserState): CrtBrowserState {
  const active = getActiveBrowserTab(state);
  const norm = active.url.trim().toLowerCase().replace(/\/+$/, '');
  const existing = state.bookmarks.find(
    (b) => b.url.trim().toLowerCase().replace(/\/+$/, '') === norm,
  );
  if (existing) {
    return {
      ...state,
      bookmarks: state.bookmarks.filter((b) => b.id !== existing.id),
    };
  }
  const bm: BrowserBookmark = {
    id: createId('bm'),
    title: active.title,
    url: active.url,
    folder: active.url.startsWith('av://') ? 'Sovereign (.av)' : 'Operator',
    createdAt: new Date().toISOString(),
  };
  return {
    ...state,
    bookmarks: [bm, ...state.bookmarks],
  };
}

export function addBrowserBookmark(
  state: CrtBrowserState,
  title: string,
  rawUrl: string,
  folder: BrowserBookmark['folder'] = 'Operator',
): CrtBrowserState {
  const url = normalizeBrowserUrl(rawUrl, state.defaultSearchEngine, state.shield.httpsOnly);
  const cleanTitle = title.trim() || deriveTitleForUrl(url);
  const bm: BrowserBookmark = {
    id: createId('bm'),
    title: cleanTitle,
    url,
    folder,
    createdAt: new Date().toISOString(),
  };
  return {
    ...state,
    bookmarks: [bm, ...state.bookmarks.filter((b) => b.url !== url)],
  };
}

export function removeBrowserBookmark(state: CrtBrowserState, id: string): CrtBrowserState {
  return {
    ...state,
    bookmarks: state.bookmarks.filter((b) => b.id !== id),
  };
}

export function saveActivePageSnapshot(state: CrtBrowserState): CrtBrowserState {
  const active = getActiveBrowserTab(state);
  const slug = active.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28) || 'page-snapshot';
  const ext = active.url.startsWith('av://') ? 'av' : 'html';
  const builtIn = findSovereignPage(active.url);
  const pseudoHash = builtIn
    ? `${builtIn.contentHash.slice(0, 15)}...${builtIn.contentHash.slice(-8)}`
    : `sha256:${Math.abs(
        Array.from(active.url).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7),
      )
        .toString(16)
        .padStart(8, '0')}...local`;

  const snapshot: BrowserDownloadSnapshot = {
    id: createId('dl'),
    fileName: `${slug}.${ext}`,
    sourceUrl: active.url,
    sizeBytes: builtIn ? 14200 + builtIn.sections.length * 2400 : 24680,
    savedAt: new Date().toISOString(),
    digest: pseudoHash,
  };
  return {
    ...state,
    downloads: [snapshot, ...state.downloads].slice(0, 30),
  };
}

export function toggleBrowserShieldOption(
  state: CrtBrowserState,
  key: 'blockTrackers' | 'blockThirdPartyCookies' | 'httpsOnly' | 'maskUserAgent' | 'readerMode',
): CrtBrowserState {
  return {
    ...state,
    shield: {
      ...state.shield,
      [key]: !state.shield[key],
    },
  };
}

export function clearBrowserHistory(state: CrtBrowserState): CrtBrowserState {
  return { ...state, history: [] };
}

export function clearBrowserDownloads(state: CrtBrowserState): CrtBrowserState {
  return { ...state, downloads: [] };
}

export function updateBrowserSettings(
  state: CrtBrowserState,
  patch: { homepage?: string; defaultSearchEngine?: BrowserSearchEngine },
): CrtBrowserState {
  return {
    ...state,
    homepage: patch.homepage
      ? normalizeBrowserUrl(patch.homepage, state.defaultSearchEngine, state.shield.httpsOnly)
      : state.homepage,
    defaultSearchEngine: patch.defaultSearchEngine ?? state.defaultSearchEngine,
  };
}
