export type VaultDashboardId =
  | 'databank'
  | 'library'
  | 'crm'
  | 'erp'
  | 'registrar'
  | 'device-cms';

export type DashboardSurfaceStyle =
  | 'flat-slate'
  | 'frosted-glass'
  | 'crt-phosphor'
  | 'wireframe'
  | 'elevated-matte';

export type DashboardBgPattern =
  | 'none'
  | 'dot-grid'
  | 'blueprint-grid'
  | 'radial-glow'
  | 'scanlines';

export type DashboardRadiusPreset = 'sharp' | 'crisp' | 'rounded' | 'soft';

export type DashboardFontPreset =
  | 'plus-jakarta'
  | 'chakra-petch'
  | 'jetbrains-mono'
  | 'dm-sans'
  | 'system-serif';

export type DashboardDensity = 'compact' | 'balanced' | 'spacious';

export type DashboardLayoutMode = 'enhanced-native' | 'hybrid' | 'custom-canvas';

export type DashboardWidgetKind =
  | 'kpi-metric'
  | 'ring-gauge'
  | 'bar-chart'
  | 'live-vault-feed'
  | 'checklist'
  | 'notes';

export type LiveVaultMetricBinding =
  | 'databank-valuation'
  | 'crypt-seals'
  | 'crm-consent'
  | 'erp-revenue'
  | 'cms-artifacts'
  | 'registrar-domains';

export interface DashboardCustomWidget {
  id: string;
  kind: DashboardWidgetKind;
  title: string;
  subtitle?: string;
  span: 1 | 2 | 3 | 4;
  accentHex?: string;
  // KPI metric fields
  metricValue?: string;
  metricUnit?: string;
  metricDelta?: string;
  // Ring gauge fields
  gaugePct?: number;
  // Bar chart fields (comma-separated numbers & labels)
  seriesValues?: number[];
  seriesLabels?: string[];
  // Live Vault feed binding
  liveBinding?: LiveVaultMetricBinding;
  // Checklist items
  checklistItems?: { label: string; done: boolean }[];
  // Notes body
  notesBody?: string;
}

export interface DashboardColorPalette {
  canvasBg: string;
  surfaceBg: string;
  borderColor: string;
  textPrimary: string;
  textMuted: string;
  accentPrimary: string;
  accentSecondary: string;
  accentSuccess: string;
  accentWarning: string;
}

export interface DashboardThemeConfig {
  dashboardId: VaultDashboardId;
  presetId: string;
  isCustomized: boolean;
  isLightMode: boolean;
  colors: DashboardColorPalette;
  surfaceStyle: DashboardSurfaceStyle;
  backgroundPattern: DashboardBgPattern;
  borderRadius: DashboardRadiusPreset;
  borderWidth: 0 | 1 | 2;
  cardOpacity: number; // 55..100
  glowIntensity: number; // 0..100
  scanlineOverlay: boolean;
  fontFamily: DashboardFontPreset;
  density: DashboardDensity;
  titleScale: 'sm' | 'md' | 'lg';
  uppercaseLabels: boolean;
  showCustomHeader: boolean;
  customTitle: string;
  customSubtitle: string;
  headerAlign: 'left' | 'center' | 'split';
  layoutMode: DashboardLayoutMode;
  customWidgetPosition: 'top' | 'bottom';
  customGridColumns: 2 | 3 | 4;
  customWidgets: DashboardCustomWidget[];
  updatedAt: string;
}

export interface DashboardThemePreset {
  id: string;
  name: string;
  tagline: string;
  isLightMode: boolean;
  colors: DashboardColorPalette;
  surfaceStyle: DashboardSurfaceStyle;
  backgroundPattern: DashboardBgPattern;
  borderRadius: DashboardRadiusPreset;
  borderWidth: 0 | 1 | 2;
  cardOpacity: number;
  glowIntensity: number;
  scanlineOverlay: boolean;
  fontFamily: DashboardFontPreset;
  density: DashboardDensity;
}

export interface SavedDashboardTemplate {
  id: string;
  name: string;
  createdAt: string;
  sourceDashboardId: VaultDashboardId;
  config: Omit<DashboardThemeConfig, 'dashboardId' | 'updatedAt'>;
}

export interface VaultDashboardThemesStore {
  version: 1;
  dashboards: Record<VaultDashboardId, DashboardThemeConfig>;
  savedTemplates: SavedDashboardTemplate[];
}

export interface VaultDashboardMeta {
  id: VaultDashboardId;
  label: string;
  shortLabel: string;
  knobHint: string;
  defaultTitle: string;
  defaultSubtitle: string;
}

export const VAULT_DASHBOARD_META: readonly VaultDashboardMeta[] = [
  {
    id: 'databank',
    label: 'Data-Bank Dashboard',
    shortLabel: 'Data-Bank',
    knobHint: 'Vault Core (Down)',
    defaultTitle: 'Sovereign Data-Bank',
    defaultSubtitle: 'Local Data-as-Currency Valuation, Asset Yield & Reserve Telemetry',
  },
  {
    id: 'library',
    label: 'Library CMS Dashboard',
    shortLabel: 'Library CMS',
    knobHint: 'Left Knob 01',
    defaultTitle: 'Library Content Management Studio',
    defaultSubtitle: 'Data Refinement, Schema Formulation & Data-Bank Publishing Pipeline',
  },
  {
    id: 'crm',
    label: 'CRM Dashboard',
    shortLabel: 'CRM',
    knobHint: 'Left Knob 02',
    defaultTitle: 'Sovereign CRM Workbench',
    defaultSubtitle: 'Signed Client .av Artifacts, Consent Tombstones & PWEH Merkle-DAG',
  },
  {
    id: 'erp',
    label: 'ERP Dashboard',
    shortLabel: 'ERP',
    knobHint: 'Left Knob 03',
    defaultTitle: 'Enterprise ERP Command',
    defaultSubtitle: 'Project Health, Concept-to-Data-Bank Phases, Revenue & Liquidity',
  },
  {
    id: 'registrar',
    label: 'Registrar Dashboard',
    shortLabel: 'Registrar',
    knobHint: 'Left Knob 04',
    defaultTitle: 'Sovereign .av Registrar',
    defaultSubtitle: 'Domain Contracts, Local DNS/TLS Routing, Tombstones & .holo Deploys',
  },
  {
    id: 'device-cms',
    label: 'Device CMS Dashboard',
    shortLabel: 'Device CMS',
    knobHint: 'Left Knob 06',
    defaultTitle: 'Device Content Management Studio',
    defaultSubtitle: 'External Device Channels, Welcome Intro, Studios & Shell Identity',
  },
] as const;

export const DASHBOARD_THEME_PRESETS: readonly DashboardThemePreset[] = [
  {
    id: 'slate-905',
    name: 'Dark Slate 905',
    tagline: 'Signature obsidian slate with crisp cyan & emerald telemetry',
    isLightMode: false,
    colors: {
      canvasBg: '#090D16',
      surfaceBg: '#0F172A',
      borderColor: '#1E293B',
      textPrimary: '#F1F5F9',
      textMuted: '#94A3B8',
      accentPrimary: '#06B6D4',
      accentSecondary: '#818CF8',
      accentSuccess: '#10B981',
      accentWarning: '#F59E0B',
    },
    surfaceStyle: 'flat-slate',
    backgroundPattern: 'none',
    borderRadius: 'rounded',
    borderWidth: 1,
    cardOpacity: 100,
    glowIntensity: 18,
    scanlineOverlay: false,
    fontFamily: 'plus-jakarta',
    density: 'balanced',
  },
  {
    id: 'obsidian-glass',
    name: 'Obsidian Glass',
    tagline: 'Frosted dark-slate glass panels over a subtle atmospheric glow',
    isLightMode: false,
    colors: {
      canvasBg: '#060A14',
      surfaceBg: '#101B33',
      borderColor: '#334155',
      textPrimary: '#F8FAFC',
      textMuted: '#94A3B8',
      accentPrimary: '#38BDF8',
      accentSecondary: '#A78BFA',
      accentSuccess: '#34D399',
      accentWarning: '#FBBF24',
    },
    surfaceStyle: 'frosted-glass',
    backgroundPattern: 'radial-glow',
    borderRadius: 'soft',
    borderWidth: 1,
    cardOpacity: 74,
    glowIntensity: 42,
    scanlineOverlay: false,
    fontFamily: 'dm-sans',
    density: 'balanced',
  },
  {
    id: 'argon-neon',
    name: 'Argon Telemetry',
    tagline: 'Deep midnight indigo with magenta, violet & amber signal accents',
    isLightMode: false,
    colors: {
      canvasBg: '#090716',
      surfaceBg: '#14102E',
      borderColor: '#2E2659',
      textPrimary: '#F5F3FF',
      textMuted: '#A5B4FC',
      accentPrimary: '#EC4899',
      accentSecondary: '#8B5CF6',
      accentSuccess: '#22D3EE',
      accentWarning: '#FB923C',
    },
    surfaceStyle: 'frosted-glass',
    backgroundPattern: 'dot-grid',
    borderRadius: 'rounded',
    borderWidth: 1,
    cardOpacity: 88,
    glowIntensity: 55,
    scanlineOverlay: false,
    fontFamily: 'plus-jakarta',
    density: 'balanced',
  },
  {
    id: 'phosphor-crt',
    name: 'Phosphor Amber CRT',
    tagline: 'Warm retro oscilloscope amber & green with scanline texture',
    isLightMode: false,
    colors: {
      canvasBg: '#0A0804',
      surfaceBg: '#161108',
      borderColor: '#3F2E14',
      textPrimary: '#FEF3C7',
      textMuted: '#D6B882',
      accentPrimary: '#F59E0B',
      accentSecondary: '#22C55E',
      accentSuccess: '#4ADE80',
      accentWarning: '#FB7185',
    },
    surfaceStyle: 'crt-phosphor',
    backgroundPattern: 'scanlines',
    borderRadius: 'crisp',
    borderWidth: 1,
    cardOpacity: 95,
    glowIntensity: 62,
    scanlineOverlay: true,
    fontFamily: 'jetbrains-mono',
    density: 'compact',
  },
  {
    id: 'emerald-terminal',
    name: 'Emerald Terminal',
    tagline: 'High-contrast pine black, crisp phosphor emerald & sharp corners',
    isLightMode: false,
    colors: {
      canvasBg: '#040B08',
      surfaceBg: '#091711',
      borderColor: '#143B2B',
      textPrimary: '#ECFDF5',
      textMuted: '#6EE7B7',
      accentPrimary: '#10B981',
      accentSecondary: '#84CC16',
      accentSuccess: '#34D399',
      accentWarning: '#F59E0B',
    },
    surfaceStyle: 'wireframe',
    backgroundPattern: 'blueprint-grid',
    borderRadius: 'sharp',
    borderWidth: 1,
    cardOpacity: 92,
    glowIntensity: 48,
    scanlineOverlay: true,
    fontFamily: 'jetbrains-mono',
    density: 'compact',
  },
  {
    id: 'nordic-carbon',
    name: 'Nordic Carbon',
    tagline: 'Matte architectural graphite with restrained ice-blue accents',
    isLightMode: false,
    colors: {
      canvasBg: '#111318',
      surfaceBg: '#1A1D24',
      borderColor: '#2B303C',
      textPrimary: '#F3F4F6',
      textMuted: '#9CA3AF',
      accentPrimary: '#60A5FA',
      accentSecondary: '#94A3B8',
      accentSuccess: '#34D399',
      accentWarning: '#FBBF24',
    },
    surfaceStyle: 'elevated-matte',
    backgroundPattern: 'none',
    borderRadius: 'crisp',
    borderWidth: 1,
    cardOpacity: 100,
    glowIntensity: 8,
    scanlineOverlay: false,
    fontFamily: 'dm-sans',
    density: 'spacious',
  },
  {
    id: 'crimson-command',
    name: 'Crimson Command',
    tagline: 'Tactical obsidian charcoal with crimson & amber operations focus',
    isLightMode: false,
    colors: {
      canvasBg: '#0D070A',
      surfaceBg: '#190F14',
      borderColor: '#3B1E2B',
      textPrimary: '#FFF1F2',
      textMuted: '#FDA4AF',
      accentPrimary: '#F43F5E',
      accentSecondary: '#F59E0B',
      accentSuccess: '#10B981',
      accentWarning: '#FB923C',
    },
    surfaceStyle: 'flat-slate',
    backgroundPattern: 'dot-grid',
    borderRadius: 'crisp',
    borderWidth: 1,
    cardOpacity: 96,
    glowIntensity: 36,
    scanlineOverlay: false,
    fontFamily: 'chakra-petch',
    density: 'balanced',
  },
  {
    id: 'daylight-paper',
    name: 'Studio Paper (Light)',
    tagline: 'Architectural daylight surface with crisp slate ink & cobalt accent',
    isLightMode: true,
    colors: {
      canvasBg: '#F1F5F9',
      surfaceBg: '#FFFFFF',
      borderColor: '#CBD5E1',
      textPrimary: '#0F172A',
      textMuted: '#475569',
      accentPrimary: '#2563EB',
      accentSecondary: '#7C3AED',
      accentSuccess: '#059669',
      accentWarning: '#D97706',
    },
    surfaceStyle: 'elevated-matte',
    backgroundPattern: 'none',
    borderRadius: 'rounded',
    borderWidth: 1,
    cardOpacity: 100,
    glowIntensity: 0,
    scanlineOverlay: false,
    fontFamily: 'plus-jakarta',
    density: 'balanced',
  },
] as const;

export const FONT_PRESET_STACKS: Record<DashboardFontPreset, string> = {
  'plus-jakarta': "'Plus Jakarta Sans', system-ui, sans-serif",
  'chakra-petch': "'Chakra Petch', system-ui, sans-serif",
  'jetbrains-mono': "'JetBrains Mono', ui-monospace, monospace",
  'dm-sans': "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif",
  'system-serif': "Georgia, 'Times New Roman', serif",
};

export const RADIUS_PRESET_PX: Record<DashboardRadiusPreset, string> = {
  sharp: '2px',
  crisp: '6px',
  rounded: '12px',
  soft: '18px',
};

const STORAGE_KEY = 'avprime_vault_dashboard_themes_v1';

function createStarterWidgets(dashboardId: VaultDashboardId): DashboardCustomWidget[] {
  switch (dashboardId) {
    case 'databank':
      return [
        {
          id: 'w-db-1',
          kind: 'live-vault-feed',
          title: 'Live Data-Bank Reserve',
          subtitle: 'Real-time local valuation',
          span: 2,
          liveBinding: 'databank-valuation',
        },
        {
          id: 'w-db-2',
          kind: 'ring-gauge',
          title: 'Reserve Backing Ratio',
          subtitle: 'Sealed .av asset coverage',
          span: 1,
          gaugePct: 92,
        },
        {
          id: 'w-db-3',
          kind: 'live-vault-feed',
          title: 'Crypt Proof Seals',
          subtitle: 'Signed local witnesses',
          span: 1,
          liveBinding: 'crypt-seals',
        },
        {
          id: 'w-db-4',
          kind: 'bar-chart',
          title: 'Weekly ΛVC Mint Velocity',
          subtitle: 'Formulated credits by day',
          span: 2,
          seriesValues: [42, 58, 64, 51, 79, 88, 94],
          seriesLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        },
        {
          id: 'w-db-5',
          kind: 'notes',
          title: 'Treasury Operator Desk',
          subtitle: 'Local-only custody note',
          span: 2,
          notesBody:
            'All assets remain encrypted inside this workstation. Export verifiable receipts selectively without opening any remote endpoint.',
        },
      ];
    case 'library':
      return [
        {
          id: 'w-lib-1',
          kind: 'live-vault-feed',
          title: 'CMS Formulation Queue',
          subtitle: 'Artifacts advancing to Data-Bank',
          span: 2,
          liveBinding: 'cms-artifacts',
        },
        {
          id: 'w-lib-2',
          kind: 'ring-gauge',
          title: 'Schema Verification Yield',
          subtitle: 'Passing canonical checks',
          span: 1,
          gaugePct: 87,
        },
        {
          id: 'w-lib-3',
          kind: 'kpi-metric',
          title: 'Target Publish Cadence',
          subtitle: 'Weekly sealed blueprints',
          span: 1,
          metricValue: '14',
          metricUnit: '.av/wk',
          metricDelta: '+18%',
        },
        {
          id: 'w-lib-4',
          kind: 'checklist',
          title: 'Refinement Gate Checklist',
          subtitle: 'Pre-Data-Bank verification',
          span: 2,
          checklistItems: [
            { label: 'Validate canonical JSON schema', done: true },
            { label: 'Compute SHA-256 content_hash seal', done: true },
            { label: 'Sign provenance with Vault ed25519 key', done: false },
          ],
        },
      ];
    case 'crm':
      return [
        {
          id: 'w-crm-1',
          kind: 'live-vault-feed',
          title: 'Active Consent Posture',
          subtitle: 'Verified client .av artifacts',
          span: 2,
          liveBinding: 'crm-consent',
        },
        {
          id: 'w-crm-2',
          kind: 'ring-gauge',
          title: 'PWEH Merkle Inclusion',
          subtitle: 'Verified witness depth',
          span: 1,
          gaugePct: 96,
        },
        {
          id: 'w-crm-3',
          kind: 'kpi-metric',
          title: 'Remote Calls',
          subtitle: 'Strict zero-cloud posture',
          span: 1,
          metricValue: '0',
          metricUnit: 'endpoints',
          metricDelta: 'LOCAL',
        },
        {
          id: 'w-crm-4',
          kind: 'bar-chart',
          title: 'Signed Engagement Flow',
          subtitle: 'Proof-carrying interactions',
          span: 2,
          seriesValues: [24, 38, 46, 52, 61, 74],
          seriesLabels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'],
        },
      ];
    case 'erp':
      return [
        {
          id: 'w-erp-1',
          kind: 'live-vault-feed',
          title: 'ERP Financial Pulse',
          subtitle: 'Live revenue & cash posture',
          span: 2,
          liveBinding: 'erp-revenue',
        },
        {
          id: 'w-erp-2',
          kind: 'ring-gauge',
          title: 'Delivery On-Schedule',
          subtitle: 'Concept → Data-Bank flow',
          span: 1,
          gaugePct: 84,
        },
        {
          id: 'w-erp-3',
          kind: 'kpi-metric',
          title: 'Active Production Gates',
          subtitle: 'Projects in motion',
          span: 1,
          metricValue: '6',
          metricUnit: 'streams',
          metricDelta: '+2',
        },
        {
          id: 'w-erp-4',
          kind: 'bar-chart',
          title: 'Quarterly Execution Velocity',
          subtitle: 'Milestones sealed',
          span: 2,
          seriesValues: [55, 68, 72, 86],
          seriesLabels: ['Q1', 'Q2', 'Q3', 'Q4'],
        },
      ];
    case 'registrar':
      return [
        {
          id: 'w-reg-1',
          kind: 'live-vault-feed',
          title: 'Active .av Domain Topology',
          subtitle: 'Local resolver & CA status',
          span: 2,
          liveBinding: 'registrar-domains',
        },
        {
          id: 'w-reg-2',
          kind: 'ring-gauge',
          title: 'Local Root CA Trust',
          subtitle: 'TLS 1.3 leaf verification',
          span: 1,
          gaugePct: 100,
        },
        {
          id: 'w-reg-3',
          kind: 'kpi-metric',
          title: 'Resolver Latency',
          subtitle: 'Loopback /etc/resolver/av',
          span: 1,
          metricValue: '0.4',
          metricUnit: 'ms',
          metricDelta: 'LOCAL',
        },
        {
          id: 'w-reg-4',
          kind: 'checklist',
          title: 'Deployment Safety Gates',
          subtitle: 'Before publishing .holo',
          span: 2,
          checklistItems: [
            { label: 'Verify domain.av authority signature', done: true },
            { label: 'Check tombstone revocation register', done: true },
            { label: 'Flush local resolver cache on publish', done: false },
          ],
        },
      ];
    case 'device-cms':
    default:
      return [
        {
          id: 'w-dcms-1',
          kind: 'live-vault-feed',
          title: 'Device Customization Matrix',
          subtitle: 'External channels & studios',
          span: 2,
          liveBinding: 'cms-artifacts',
        },
        {
          id: 'w-dcms-2',
          kind: 'ring-gauge',
          title: 'Vault Boundary Isolation',
          subtitle: 'Protected kernel guard',
          span: 1,
          gaugePct: 100,
        },
        {
          id: 'w-dcms-3',
          kind: 'kpi-metric',
          title: 'Customizable Channels',
          subtitle: 'Outside Vault boundary',
          span: 1,
          metricValue: '7',
          metricUnit: 'decks',
          metricDelta: '100%',
        },
        {
          id: 'w-dcms-4',
          kind: 'notes',
          title: 'Device Branding Guidelines',
          subtitle: 'Operator broadcast profile',
          span: 2,
          notesBody:
            'Customize external broadcast channels, intro segments, and Global Studios while keeping Vault cryptography strictly isolated.',
        },
      ];
  }
}

export function createDefaultDashboardTheme(
  dashboardId: VaultDashboardId,
): DashboardThemeConfig {
  const base = DASHBOARD_THEME_PRESETS[0];
  const meta =
    VAULT_DASHBOARD_META.find((m) => m.id === dashboardId) ?? VAULT_DASHBOARD_META[0];
  return {
    dashboardId,
    presetId: base.id,
    isCustomized: false,
    isLightMode: base.isLightMode,
    colors: { ...base.colors },
    surfaceStyle: base.surfaceStyle,
    backgroundPattern: base.backgroundPattern,
    borderRadius: base.borderRadius,
    borderWidth: base.borderWidth,
    cardOpacity: base.cardOpacity,
    glowIntensity: base.glowIntensity,
    scanlineOverlay: base.scanlineOverlay,
    fontFamily: base.fontFamily,
    density: base.density,
    titleScale: 'md',
    uppercaseLabels: true,
    showCustomHeader: false,
    customTitle: meta.defaultTitle,
    customSubtitle: meta.defaultSubtitle,
    headerAlign: 'split',
    layoutMode: 'enhanced-native',
    customWidgetPosition: 'top',
    customGridColumns: 4,
    customWidgets: createStarterWidgets(dashboardId),
    updatedAt: new Date(0).toISOString(),
  };
}

export function createInitialVaultDashboardThemes(): VaultDashboardThemesStore {
  return {
    version: 1,
    dashboards: {
      databank: createDefaultDashboardTheme('databank'),
      library: createDefaultDashboardTheme('library'),
      crm: createDefaultDashboardTheme('crm'),
      erp: createDefaultDashboardTheme('erp'),
      registrar: createDefaultDashboardTheme('registrar'),
      'device-cms': createDefaultDashboardTheme('device-cms'),
    },
    savedTemplates: [],
  };
}

export function resolveVaultDashboardId(toolId: string): VaultDashboardId {
  if (toolId.startsWith('lib-')) return 'library';
  if (toolId.startsWith('crm-')) return 'crm';
  if (toolId.startsWith('erp-')) return 'erp';
  if (toolId.startsWith('reg-') || toolId.startsWith('host-')) return 'registrar';
  if (toolId.startsWith('dcms-')) return 'device-cms';
  return 'databank';
}

export function resolveDashboardIdFromSettingsTab(tab: string): VaultDashboardId | null {
  if (tab === 'databank') return 'databank';
  if (tab === 'library') return 'library';
  if (tab === 'crm') return 'crm';
  if (tab === 'erp') return 'erp';
  if (tab === 'hosting') return 'registrar';
  if (tab === 'device-cms') return 'device-cms';
  return null;
}

type ThemeListener = (store: VaultDashboardThemesStore) => void;
const listeners = new Set<ThemeListener>();

function notifyListeners(store: VaultDashboardThemesStore): void {
  for (const listener of listeners) {
    listener(store);
  }
}

export function subscribeDashboardThemes(listener: ThemeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function mergeDashboardConfig(
  id: VaultDashboardId,
  raw: Partial<DashboardThemeConfig> | undefined,
): DashboardThemeConfig {
  const fallback = createDefaultDashboardTheme(id);
  if (!raw || typeof raw !== 'object') return fallback;
  return {
    ...fallback,
    ...raw,
    dashboardId: id,
    colors: {
      ...fallback.colors,
      ...(raw.colors && typeof raw.colors === 'object' ? raw.colors : {}),
    },
    customWidgets: Array.isArray(raw.customWidgets)
      ? raw.customWidgets
      : fallback.customWidgets,
  };
}

export function loadVaultDashboardThemes(): VaultDashboardThemesStore {
  const fallback = createInitialVaultDashboardThemes();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<VaultDashboardThemesStore>;
    const dashboards = parsed.dashboards ?? ({} as Partial<Record<VaultDashboardId, DashboardThemeConfig>>);
    return {
      version: 1,
      dashboards: {
        databank: mergeDashboardConfig('databank', dashboards.databank),
        library: mergeDashboardConfig('library', dashboards.library),
        crm: mergeDashboardConfig('crm', dashboards.crm),
        erp: mergeDashboardConfig('erp', dashboards.erp),
        registrar: mergeDashboardConfig('registrar', dashboards.registrar),
        'device-cms': mergeDashboardConfig('device-cms', dashboards['device-cms']),
      },
      savedTemplates: Array.isArray(parsed.savedTemplates) ? parsed.savedTemplates : [],
    };
  } catch {
    return fallback;
  }
}

export function saveVaultDashboardThemes(store: VaultDashboardThemesStore): VaultDashboardThemesStore {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors in constrained environments
    }
  }
  notifyListeners(store);
  return store;
}

export function applyThemePreset(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  presetId: string,
): VaultDashboardThemesStore {
  const preset = DASHBOARD_THEME_PRESETS.find((p) => p.id === presetId);
  if (!preset) return store;
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const nextConfig: DashboardThemeConfig = {
    ...current,
    presetId: preset.id,
    isCustomized: preset.id !== 'slate-905' || current.showCustomHeader || current.layoutMode !== 'enhanced-native',
    isLightMode: preset.isLightMode,
    colors: { ...preset.colors },
    surfaceStyle: preset.surfaceStyle,
    backgroundPattern: preset.backgroundPattern,
    borderRadius: preset.borderRadius,
    borderWidth: preset.borderWidth,
    cardOpacity: preset.cardOpacity,
    glowIntensity: preset.glowIntensity,
    scanlineOverlay: preset.scanlineOverlay,
    fontFamily: preset.fontFamily,
    density: preset.density,
    updatedAt: new Date().toISOString(),
  };
  return {
    ...store,
    dashboards: {
      ...store.dashboards,
      [dashboardId]: nextConfig,
    },
  };
}

export function updateDashboardTheme(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  patch: Partial<Omit<DashboardThemeConfig, 'dashboardId' | 'colors'>> & {
    colors?: Partial<DashboardColorPalette>;
  },
): VaultDashboardThemesStore {
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const nextColors: DashboardColorPalette = patch.colors
    ? { ...current.colors, ...patch.colors }
    : current.colors;
  const nextConfig: DashboardThemeConfig = {
    ...current,
    ...patch,
    dashboardId,
    colors: nextColors,
    isCustomized: true,
    presetId: patch.presetId ?? (patch.colors ? 'custom' : current.presetId),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...store,
    dashboards: {
      ...store.dashboards,
      [dashboardId]: nextConfig,
    },
  };
}

export function applyThemeStyleToAllDashboards(
  store: VaultDashboardThemesStore,
  sourceDashboardId: VaultDashboardId,
): VaultDashboardThemesStore {
  const src = store.dashboards[sourceDashboardId] ?? createDefaultDashboardTheme(sourceDashboardId);
  const now = new Date().toISOString();
  const nextDashboards = { ...store.dashboards };
  for (const meta of VAULT_DASHBOARD_META) {
    const target = nextDashboards[meta.id] ?? createDefaultDashboardTheme(meta.id);
    nextDashboards[meta.id] = {
      ...target,
      presetId: src.presetId,
      isCustomized: true,
      isLightMode: src.isLightMode,
      colors: { ...src.colors },
      surfaceStyle: src.surfaceStyle,
      backgroundPattern: src.backgroundPattern,
      borderRadius: src.borderRadius,
      borderWidth: src.borderWidth,
      cardOpacity: src.cardOpacity,
      glowIntensity: src.glowIntensity,
      scanlineOverlay: src.scanlineOverlay,
      fontFamily: src.fontFamily,
      density: src.density,
      titleScale: src.titleScale,
      uppercaseLabels: src.uppercaseLabels,
      updatedAt: now,
    };
  }
  return {
    ...store,
    dashboards: nextDashboards,
  };
}

export function addCustomDashboardWidget(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  widget: Omit<DashboardCustomWidget, 'id'>,
): VaultDashboardThemesStore {
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const newWidget: DashboardCustomWidget = {
    ...widget,
    id: `w-${dashboardId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  };
  return updateDashboardTheme(store, dashboardId, {
    customWidgets: [...current.customWidgets, newWidget],
    layoutMode: current.layoutMode === 'enhanced-native' ? 'hybrid' : current.layoutMode,
  });
}

export function updateCustomDashboardWidget(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  widgetId: string,
  patch: Partial<Omit<DashboardCustomWidget, 'id'>>,
): VaultDashboardThemesStore {
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const nextWidgets = current.customWidgets.map((w) =>
    w.id === widgetId ? { ...w, ...patch } : w,
  );
  return updateDashboardTheme(store, dashboardId, {
    customWidgets: nextWidgets,
  });
}

export function removeCustomDashboardWidget(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  widgetId: string,
): VaultDashboardThemesStore {
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  return updateDashboardTheme(store, dashboardId, {
    customWidgets: current.customWidgets.filter((w) => w.id !== widgetId),
  });
}

export function moveCustomDashboardWidget(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  widgetId: string,
  delta: -1 | 1,
): VaultDashboardThemesStore {
  const current = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const idx = current.customWidgets.findIndex((w) => w.id === widgetId);
  if (idx < 0) return store;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= current.customWidgets.length) return store;
  const nextWidgets = [...current.customWidgets];
  const [item] = nextWidgets.splice(idx, 1);
  nextWidgets.splice(targetIdx, 0, item);
  return updateDashboardTheme(store, dashboardId, {
    customWidgets: nextWidgets,
  });
}

export function saveDashboardAsTemplate(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  name: string,
): VaultDashboardThemesStore {
  const cleanName = name.trim();
  if (!cleanName) return store;
  const src = store.dashboards[dashboardId] ?? createDefaultDashboardTheme(dashboardId);
  const { dashboardId: _omitId, updatedAt: _omitUpdated, ...snapshot } = src;
  const template: SavedDashboardTemplate = {
    id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    createdAt: new Date().toISOString(),
    sourceDashboardId: dashboardId,
    config: {
      ...snapshot,
      colors: { ...snapshot.colors },
      customWidgets: snapshot.customWidgets.map((w) => ({ ...w })),
    },
  };
  return {
    ...store,
    savedTemplates: [template, ...store.savedTemplates].slice(0, 24),
  };
}

export function applySavedDashboardTemplate(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  templateId: string,
): VaultDashboardThemesStore {
  const tpl = store.savedTemplates.find((t) => t.id === templateId);
  if (!tpl) return store;
  const nextConfig: DashboardThemeConfig = {
    ...tpl.config,
    dashboardId,
    isCustomized: true,
    colors: { ...tpl.config.colors },
    customWidgets: tpl.config.customWidgets.map((w) => ({ ...w })),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...store,
    dashboards: {
      ...store.dashboards,
      [dashboardId]: nextConfig,
    },
  };
}

export function deleteSavedDashboardTemplate(
  store: VaultDashboardThemesStore,
  templateId: string,
): VaultDashboardThemesStore {
  return {
    ...store,
    savedTemplates: store.savedTemplates.filter((t) => t.id !== templateId),
  };
}

export function resetDashboardTheme(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
): VaultDashboardThemesStore {
  return {
    ...store,
    dashboards: {
      ...store.dashboards,
      [dashboardId]: createDefaultDashboardTheme(dashboardId),
    },
  };
}

export function resetAllDashboardThemes(
  store: VaultDashboardThemesStore,
): VaultDashboardThemesStore {
  const fresh = createInitialVaultDashboardThemes();
  return {
    ...fresh,
    savedTemplates: store.savedTemplates,
  };
}

export function exportDashboardThemeJson(config: DashboardThemeConfig): string {
  return JSON.stringify(config, null, 2);
}

export function importDashboardThemeJson(
  store: VaultDashboardThemesStore,
  dashboardId: VaultDashboardId,
  rawJson: string,
): { ok: true; store: VaultDashboardThemesStore } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<DashboardThemeConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object.' };
    }
    const merged = mergeDashboardConfig(dashboardId, {
      ...parsed,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: true,
      store: {
        ...store,
        dashboards: {
          ...store.dashboards,
          [dashboardId]: merged,
        },
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not parse dashboard JSON.',
    };
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return `rgba(15, 23, 42, ${alpha.toFixed(2)})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) {
    return `rgba(15, 23, 42, ${alpha.toFixed(2)})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

export function buildDashboardCssVars(
  config: DashboardThemeConfig,
): Record<string, string> {
  const alpha = Math.max(0.45, Math.min(1, config.cardOpacity / 100));
  const glowAlpha = Math.max(0, Math.min(0.65, (config.glowIntensity / 100) * 0.45));
  const pad =
    config.density === 'compact'
      ? '0.5rem'
      : config.density === 'spacious'
        ? '1.15rem'
        : '0.85rem';
  const gap =
    config.density === 'compact'
      ? '0.35rem'
      : config.density === 'spacious'
        ? '0.85rem'
        : '0.55rem';
  return {
    '--vd-canvas': config.colors.canvasBg,
    '--vd-surface': hexToRgba(config.colors.surfaceBg, alpha),
    '--vd-surface-solid': config.colors.surfaceBg,
    '--vd-border': config.colors.borderColor,
    '--vd-text': config.colors.textPrimary,
    '--vd-muted': config.colors.textMuted,
    '--vd-accent': config.colors.accentPrimary,
    '--vd-accent-soft': hexToRgba(config.colors.accentPrimary, 0.16),
    '--vd-accent2': config.colors.accentSecondary,
    '--vd-success': config.colors.accentSuccess,
    '--vd-warning': config.colors.accentWarning,
    '--vd-radius': RADIUS_PRESET_PX[config.borderRadius],
    '--vd-border-w': `${config.borderWidth}px`,
    '--vd-font': FONT_PRESET_STACKS[config.fontFamily],
    '--vd-glow': hexToRgba(config.colors.accentPrimary, glowAlpha),
    '--vd-pad': pad,
    '--vd-gap': gap,
  };
}
