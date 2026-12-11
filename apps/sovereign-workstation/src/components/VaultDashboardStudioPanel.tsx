import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Layers,
  LayoutGrid,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DASHBOARD_THEME_PRESETS,
  FONT_PRESET_STACKS,
  RADIUS_PRESET_PX,
  VAULT_DASHBOARD_META,
  addCustomDashboardWidget,
  applySavedDashboardTemplate,
  applyThemePreset,
  applyThemeStyleToAllDashboards,
  buildDashboardCssVars,
  deleteSavedDashboardTemplate,
  exportDashboardThemeJson,
  importDashboardThemeJson,
  loadVaultDashboardThemes,
  moveCustomDashboardWidget,
  removeCustomDashboardWidget,
  resetAllDashboardThemes,
  resetDashboardTheme,
  saveDashboardAsTemplate,
  saveVaultDashboardThemes,
  subscribeDashboardThemes,
  updateCustomDashboardWidget,
  updateDashboardTheme,
  type DashboardBgPattern,
  type DashboardColorPalette,
  type DashboardCustomWidget,
  type DashboardDensity,
  type DashboardFontPreset,
  type DashboardLayoutMode,
  type DashboardRadiusPreset,
  type DashboardSurfaceStyle,
  type DashboardWidgetKind,
  type LiveVaultMetricBinding,
  type VaultDashboardId,
  type VaultDashboardThemesStore,
} from '../signatures/dashboardThemeStore';

interface VaultDashboardStudioPanelProps {
  initialDashboardId: VaultDashboardId;
  onStatusMessage?: (msg: string) => void;
}

type StudioSubTab = 'theme' | 'surface' | 'builder' | 'templates';

const COLOR_FIELDS: { key: keyof DashboardColorPalette; label: string }[] = [
  { key: 'canvasBg', label: 'Canvas Background' },
  { key: 'surfaceBg', label: 'Card Surface' },
  { key: 'borderColor', label: 'Border Line' },
  { key: 'textPrimary', label: 'Primary Text' },
  { key: 'textMuted', label: 'Muted Labels' },
  { key: 'accentPrimary', label: 'Primary Accent' },
  { key: 'accentSecondary', label: 'Secondary Accent' },
  { key: 'accentSuccess', label: 'Success / Active' },
  { key: 'accentWarning', label: 'Warning / Alert' },
];

const SURFACE_OPTIONS: { id: DashboardSurfaceStyle; label: string }[] = [
  { id: 'flat-slate', label: 'Flat Slate' },
  { id: 'frosted-glass', label: 'Frosted Glass' },
  { id: 'crt-phosphor', label: 'CRT Phosphor' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'elevated-matte', label: 'Elevated Matte' },
];

const PATTERN_OPTIONS: { id: DashboardBgPattern; label: string }[] = [
  { id: 'none', label: 'Clean Solid' },
  { id: 'dot-grid', label: 'Dot Grid' },
  { id: 'blueprint-grid', label: 'Blueprint Grid' },
  { id: 'radial-glow', label: 'Radial Glow' },
  { id: 'scanlines', label: 'CRT Scanlines' },
];

const RADIUS_OPTIONS: { id: DashboardRadiusPreset; label: string }[] = [
  { id: 'sharp', label: 'Sharp (2px)' },
  { id: 'crisp', label: 'Crisp (6px)' },
  { id: 'rounded', label: 'Rounded (12px)' },
  { id: 'soft', label: 'Soft (18px)' },
];

const FONT_OPTIONS: { id: DashboardFontPreset; label: string }[] = [
  { id: 'plus-jakarta', label: 'Plus Jakarta Sans' },
  { id: 'chakra-petch', label: 'Chakra Petch' },
  { id: 'jetbrains-mono', label: 'JetBrains Mono' },
  { id: 'dm-sans', label: 'DM Sans' },
  { id: 'system-serif', label: 'Editorial Serif' },
];

const DENSITY_OPTIONS: { id: DashboardDensity; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'spacious', label: 'Spacious' },
];

const LIVE_BINDING_OPTIONS: { id: LiveVaultMetricBinding; label: string }[] = [
  { id: 'databank-valuation', label: 'Data-Bank Valuation (ΛVC / USD)' },
  { id: 'crypt-seals', label: 'Crypt Seals & Cipher Suite' },
  { id: 'crm-consent', label: 'CRM Active Consent & DAG' },
  { id: 'erp-revenue', label: 'ERP Bank Liquidity & Margin' },
  { id: 'cms-artifacts', label: 'CMS Formulations & Yield' },
  { id: 'registrar-domains', label: 'Registrar Active .av Domains' },
];

export const VaultDashboardStudioPanel: React.FC<VaultDashboardStudioPanelProps> = ({
  initialDashboardId,
  onStatusMessage,
}) => {
  const [store, setStore] = useState<VaultDashboardThemesStore>(() => loadVaultDashboardThemes());
  const [selectedDashId, setSelectedDashId] = useState<VaultDashboardId>(initialDashboardId);
  const [subTab, setSubTab] = useState<StudioSubTab>('theme');
  const [feedback, setFeedback] = useState<string>('');

  // New Widget Draft State
  const [newWidgetKind, setNewWidgetKind] = useState<DashboardWidgetKind>('kpi-metric');
  const [newWidgetTitle, setNewWidgetTitle] = useState<string>('Custom KPI');
  const [newWidgetSubtitle, setNewWidgetSubtitle] = useState<string>('Operator metric');
  const [newWidgetSpan, setNewWidgetSpan] = useState<1 | 2 | 3 | 4>(1);
  const [newWidgetAccent, setNewWidgetAccent] = useState<string>('#06B6D4');
  const [newWidgetValue, setNewWidgetValue] = useState<string>('99.4');
  const [newWidgetUnit, setNewWidgetUnit] = useState<string>('%');
  const [newWidgetDelta, setNewWidgetDelta] = useState<string>('+4.2%');
  const [newWidgetGaugePct, setNewWidgetGaugePct] = useState<number>(82);
  const [newWidgetSeries, setNewWidgetSeries] = useState<string>('32, 48, 61, 54, 78, 92');
  const [newWidgetSeriesLabels, setNewWidgetSeriesLabels] = useState<string>('M, T, W, T, F, S');
  const [newWidgetBinding, setNewWidgetBinding] =
    useState<LiveVaultMetricBinding>('databank-valuation');
  const [newWidgetChecklist, setNewWidgetChecklist] = useState<string>(
    'Audit local keypair\nSeal weekly checkpoint\nVerify Merkle root',
  );
  const [newWidgetNotes, setNewWidgetNotes] = useState<string>(
    'Custom dashboard panel crafted inside the local encrypted Vault.',
  );

  // Templates & JSON state
  const [templateName, setTemplateName] = useState<string>('');
  const [importJsonDraft, setImportJsonDraft] = useState<string>('');
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  useEffect(() => {
    setSelectedDashId(initialDashboardId);
  }, [initialDashboardId]);

  useEffect(() => {
    return subscribeDashboardThemes((next) => setStore(next));
  }, []);

  const activeConfig = store.dashboards[selectedDashId];
  const activeMeta =
    VAULT_DASHBOARD_META.find((m) => m.id === selectedDashId) ?? VAULT_DASHBOARD_META[0];
  const previewCssVars = buildDashboardCssVars(activeConfig);

  const commitStore = (next: VaultDashboardThemesStore, note?: string) => {
    const saved = saveVaultDashboardThemes(next);
    setStore(saved);
    if (note) {
      setFeedback(note);
      onStatusMessage?.(note);
    }
  };

  const handleAddWidget = () => {
    const cleanTitle = newWidgetTitle.trim() || 'Custom Panel';
    const base: Omit<DashboardCustomWidget, 'id'> = {
      kind: newWidgetKind,
      title: cleanTitle,
      subtitle: newWidgetSubtitle.trim() || undefined,
      span: newWidgetSpan,
      accentHex: newWidgetAccent,
    };
    if (newWidgetKind === 'kpi-metric') {
      base.metricValue = newWidgetValue.trim() || '0';
      base.metricUnit = newWidgetUnit.trim() || undefined;
      base.metricDelta = newWidgetDelta.trim() || undefined;
    } else if (newWidgetKind === 'ring-gauge') {
      base.gaugePct = Math.max(0, Math.min(100, Number(newWidgetGaugePct) || 0));
    } else if (newWidgetKind === 'bar-chart') {
      base.seriesValues = newWidgetSeries
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
      base.seriesLabels = newWidgetSeriesLabels
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (newWidgetKind === 'live-vault-feed') {
      base.liveBinding = newWidgetBinding;
    } else if (newWidgetKind === 'checklist') {
      base.checklistItems = newWidgetChecklist
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((label, idx) => ({ label, done: idx === 0 }));
    } else if (newWidgetKind === 'notes') {
      base.notesBody = newWidgetNotes.trim() || 'Operator note.';
    }

    commitStore(
      addCustomDashboardWidget(store, selectedDashId, base),
      `Added "${cleanTitle}" widget to ${activeMeta.shortLabel}`,
    );
  };

  const handleCopyJson = async () => {
    const json = exportDashboardThemeJson(activeConfig);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      setFeedback(`Copied ${activeMeta.shortLabel} JSON blueprint`);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setImportJsonDraft(json);
      setFeedback('Exported JSON into editor box below');
    }
  };

  const handleImportJson = () => {
    const res = importDashboardThemeJson(store, selectedDashId, importJsonDraft);
    if (!res.ok) {
      setFeedback(`Import error: ${res.error}`);
      return;
    }
    commitStore(res.store, `Imported custom dashboard blueprint into ${activeMeta.shortLabel}`);
    setImportJsonDraft('');
  };

  return (
    <div data-testid="vault-dashboard-studio" className="space-y-3">
      {/* Target Vault Dashboard Selector Strip */}
      <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100">
              Dashboard Look &amp; Feel Studio
            </div>
            <div className="truncate font-mono text-[10px] text-slate-400">
              {activeMeta.label} · {activeMeta.knobHint} ·{' '}
              {activeConfig.layoutMode === 'custom-canvas'
                ? 'Custom Canvas Mode'
                : activeConfig.layoutMode === 'hybrid'
                  ? 'Hybrid Mode'
                  : 'Enhanced Native'}
            </div>
          </div>
          <button
            type="button"
            data-testid="studio-apply-all-btn"
            onClick={() =>
              commitStore(
                applyThemeStyleToAllDashboards(store, selectedDashId),
                `Applied ${activeMeta.shortLabel} look & feel to all 6 Vault dashboards`,
              )
            }
            className="shrink-0 whitespace-nowrap rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25 cursor-pointer"
          >
            Apply Style to All 6
          </button>
        </div>

        <div className="grid grid-cols-6 gap-1">
          {VAULT_DASHBOARD_META.map((meta) => {
            const isSel = meta.id === selectedDashId;
            const cfg = store.dashboards[meta.id];
            return (
              <button
                key={meta.id}
                type="button"
                data-testid={`studio-select-dash-${meta.id}`}
                onClick={() => setSelectedDashId(meta.id)}
                className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 font-mono text-[9.5px] transition-colors cursor-pointer ${
                  isSel
                    ? 'border-cyan-400/75 bg-cyan-500/15 text-cyan-100 font-semibold'
                    : 'border-slate-800 bg-[#090D16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="truncate max-w-full">{meta.shortLabel}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[8px] text-slate-500">
                  <span
                    className="inline-block h-1.5 w-3 rounded-[1px]"
                    style={{ backgroundColor: cfg.colors.accentPrimary }}
                  />
                  <span>{cfg.isCustomized ? 'CUSTOM' : 'DEFAULT'}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Miniature Dashboard Preview */}
      <div
        data-testid="studio-live-preview"
        style={{
          ...(previewCssVars as React.CSSProperties),
          backgroundColor: activeConfig.colors.canvasBg,
          borderColor: activeConfig.colors.borderColor,
          fontFamily: FONT_PRESET_STACKS[activeConfig.fontFamily],
          color: activeConfig.colors.textPrimary,
        }}
        data-vd-surface={activeConfig.surfaceStyle}
        data-vd-pattern={activeConfig.backgroundPattern}
        className="vault-studio-preview relative overflow-hidden rounded-xl border p-3 transition-colors duration-150"
      >
        <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
          <div className="min-w-0">
            <div
              className="truncate font-semibold"
              style={{ color: activeConfig.colors.textPrimary }}
            >
              {activeConfig.showCustomHeader && activeConfig.customTitle.trim()
                ? activeConfig.customTitle
                : activeMeta.defaultTitle}
            </div>
            <div className="truncate text-[9px]" style={{ color: activeConfig.colors.textMuted }}>
              {activeConfig.showCustomHeader && activeConfig.customSubtitle.trim()
                ? activeConfig.customSubtitle
                : `Live preview · ${activeConfig.surfaceStyle} · ${activeConfig.borderRadius} · ${activeConfig.customWidgets.length} custom widgets`}
            </div>
          </div>
          <span
            className="shrink-0 font-mono text-[9px] font-semibold tabular-nums"
            style={{ color: activeConfig.colors.accentPrimary }}
          >
            LIVE PREVIEW
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            {
              label: activeConfig.customWidgets[0]?.title ?? 'Primary Metric',
              value: activeConfig.customWidgets[0]?.metricValue ?? '48.2K',
              color: activeConfig.colors.accentPrimary,
            },
            {
              label: activeConfig.customWidgets[1]?.title ?? 'Integrity',
              value: `${activeConfig.customWidgets[1]?.gaugePct ?? 94}%`,
              color: activeConfig.colors.accentSuccess,
            },
            {
              label: activeConfig.customWidgets[2]?.title ?? 'Signal Index',
              value: activeConfig.customWidgets[2]?.metricValue ?? '12.8',
              color: activeConfig.colors.accentSecondary,
            },
          ].map((card, i) => (
            <div
              key={i}
              style={{
                backgroundColor: previewCssVars['--vd-surface'],
                borderColor: activeConfig.colors.borderColor,
                borderWidth: `${activeConfig.borderWidth}px`,
                borderStyle: 'solid',
                borderRadius: RADIUS_PRESET_PX[activeConfig.borderRadius],
                boxShadow:
                  activeConfig.glowIntensity > 0
                    ? `0 0 ${Math.round((activeConfig.glowIntensity / 100) * 14)}px ${previewCssVars['--vd-glow']}`
                    : undefined,
                backdropFilter:
                  activeConfig.surfaceStyle === 'frosted-glass' ? 'blur(10px)' : undefined,
              }}
              className="px-2.5 py-2"
            >
              <div
                className={`truncate text-[9px] ${activeConfig.uppercaseLabels ? 'uppercase tracking-wider' : ''}`}
                style={{ color: activeConfig.colors.textMuted }}
              >
                {card.label}
              </div>
              <div
                className="mt-1 font-mono text-sm font-bold tabular-nums"
                style={{ color: card.color }}
              >
                {card.value}
              </div>
            </div>
          ))}
        </div>

        {activeConfig.scanlineOverlay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)',
            }}
          />
        )}
      </div>

      {/* Studio Sub-Navigation (4 Focused Sections) */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-[#0F172A] p-1">
        {(
          [
            { id: 'theme', label: 'Theme & Colors', icon: Palette },
            { id: 'surface', label: 'Surface & Type', icon: Sliders },
            { id: 'builder', label: 'Layout & Builder', icon: LayoutGrid },
            { id: 'templates', label: 'Templates & JSON', icon: Layers },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`studio-subtab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 font-mono text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          data-testid="studio-feedback-banner"
          className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[10px] text-emerald-200"
        >
          {feedback}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: THEME PRESETS & FULL COLOR SYSTEM                             */}
      {/* ==================================================================== */}
      {subTab === 'theme' && (
        <div data-testid="studio-tab-theme" className="space-y-3">
          {/* 8 Signature Theme Presets */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                Signature Theme Presets
              </span>
              <span className="font-mono text-[9.5px] text-slate-400">
                Active: {activeConfig.presetId}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DASHBOARD_THEME_PRESETS.map((preset) => {
                const isCurrent = activeConfig.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`studio-preset-${preset.id}`}
                    onClick={() =>
                      commitStore(
                        applyThemePreset(store, selectedDashId, preset.id),
                        `Applied "${preset.name}" to ${activeMeta.shortLabel}`,
                      )
                    }
                    className={`flex items-start justify-between gap-2 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-500/12'
                        : 'border-slate-800 bg-[#090D16] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-slate-100">
                        {preset.name}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[9.5px] text-slate-400">
                        {preset.tagline}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                      {[
                        preset.colors.canvasBg,
                        preset.colors.surfaceBg,
                        preset.colors.accentPrimary,
                        preset.colors.accentSecondary,
                      ].map((hex, idx) => (
                        <span
                          key={idx}
                          className="h-3.5 w-2.5 rounded-[2px] border border-white/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 9 Custom Color Pickers */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                Custom Color Tokens
              </span>
              <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeConfig.isLightMode}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        isLightMode: e.target.checked,
                      }),
                    )
                  }
                  className="accent-cyan-400"
                />
                <span>Light Surface Polarity</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {COLOR_FIELDS.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-2 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[10px] text-slate-300">{label}</div>
                    <div className="font-mono text-[9px] text-slate-500 tabular-nums">
                      {activeConfig.colors[key].toUpperCase()}
                    </div>
                  </div>
                  <input
                    type="color"
                    aria-label={label}
                    data-testid={`studio-color-${key}`}
                    value={activeConfig.colors[key]}
                    onChange={(e) =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          colors: { [key]: e.target.value },
                        }),
                      )
                    }
                    className="h-6 w-8 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: SURFACE MATERIAL, ATMOSPHERE & TYPOGRAPHY                     */}
      {/* ==================================================================== */}
      {subTab === 'surface' && (
        <div data-testid="studio-tab-surface" className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-3">
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                Surface Material
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SURFACE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`studio-surface-${opt.id}`}
                    onClick={() =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          surfaceStyle: opt.id,
                        }),
                        `Surface set to ${opt.label}`,
                      )
                    }
                    className={`rounded-lg border px-2 py-1.5 font-mono text-[9.5px] transition-colors cursor-pointer ${
                      activeConfig.surfaceStyle === opt.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                Background Pattern
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {PATTERN_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`studio-pattern-${opt.id}`}
                    onClick={() =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          backgroundPattern: opt.id,
                        }),
                      )
                    }
                    className={`rounded-lg border px-2 py-1.5 font-mono text-[9.5px] transition-colors cursor-pointer ${
                      activeConfig.backgroundPattern === opt.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1.5 font-mono text-[10px] uppercase text-slate-400">
                  Corner Radius
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {RADIUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        commitStore(
                          updateDashboardTheme(store, selectedDashId, {
                            borderRadius: opt.id,
                          }),
                        )
                      }
                      className={`rounded-lg border px-2 py-1 font-mono text-[9.5px] cursor-pointer ${
                        activeConfig.borderRadius === opt.id
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-300 tabular-nums">
                    <span>Card Opacity</span>
                    <span>{activeConfig.cardOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={55}
                    max={100}
                    value={activeConfig.cardOpacity}
                    onChange={(e) =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          cardOpacity: Number(e.target.value),
                        }),
                      )
                    }
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-300 tabular-nums">
                    <span>Phosphor Glow</span>
                    <span>{activeConfig.glowIntensity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeConfig.glowIntensity}
                    onChange={(e) =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          glowIntensity: Number(e.target.value),
                        }),
                      )
                    }
                    className="w-full accent-cyan-400"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-2.5">
              <div>
                <div className="mb-1 font-mono text-[10px] uppercase text-slate-400">
                  Typography Family
                </div>
                <select
                  data-testid="studio-font-select"
                  value={activeConfig.fontFamily}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        fontFamily: e.target.value as DashboardFontPreset,
                      }),
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1 font-mono text-[10px] uppercase text-slate-400">
                  Layout Density &amp; Border
                </div>
                <div className="flex items-center gap-1.5">
                  {DENSITY_OPTIONS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        commitStore(
                          updateDashboardTheme(store, selectedDashId, {
                            density: d.id,
                          }),
                        )
                      }
                      className={`flex-1 rounded-lg border py-1 font-mono text-[9.5px] cursor-pointer ${
                        activeConfig.density === d.id
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-800 bg-[#090D16] text-slate-400'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-2.5 font-mono text-[10px] text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Border:</span>
                {([0, 1, 2] as const).map((bw) => (
                  <button
                    key={bw}
                    type="button"
                    onClick={() =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, { borderWidth: bw }),
                      )
                    }
                    className={`rounded border px-2 py-0.5 cursor-pointer ${
                      activeConfig.borderWidth === bw
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-[#090D16] text-slate-400'
                    }`}
                  >
                    {bw}px
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeConfig.scanlineOverlay}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        scanlineOverlay: e.target.checked,
                      }),
                    )
                  }
                  className="accent-cyan-400"
                />
                <span>Scanline Overlay</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeConfig.uppercaseLabels}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        uppercaseLabels: e.target.checked,
                      }),
                    )
                  }
                  className="accent-cyan-400"
                />
                <span>Uppercase Labels</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: LAYOUT MODE, CUSTOM HEADER & WIDGET BUILDER                   */}
      {/* ==================================================================== */}
      {subTab === 'builder' && (
        <div data-testid="studio-tab-builder" className="space-y-3">
          {/* Layout Mode & Custom Header */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Dashboard Architecture Mode
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  {
                    id: 'enhanced-native',
                    title: 'Enhanced Native',
                    desc: 'Built-in layout + your theme',
                  },
                  {
                    id: 'hybrid',
                    title: 'Hybrid Canvas',
                    desc: 'Native + custom widget strip',
                  },
                  {
                    id: 'custom-canvas',
                    title: 'Build Your Own',
                    desc: '100% custom widget canvas',
                  },
                ] as { id: DashboardLayoutMode; title: string; desc: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`studio-layout-${mode.id}`}
                  onClick={() =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        layoutMode: mode.id,
                      }),
                      `${activeMeta.shortLabel} switched to ${mode.title}`,
                    )
                  }
                  className={`rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                    activeConfig.layoutMode === mode.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                      : 'border-slate-800 bg-[#090D16] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-semibold">{mode.title}</div>
                  <div className="mt-0.5 text-[9.5px] text-slate-400">{mode.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-2.5">
              <label className="flex items-center gap-2 font-mono text-[10px] text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="studio-custom-header-toggle"
                  checked={activeConfig.showCustomHeader}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        showCustomHeader: e.target.checked,
                      }),
                    )
                  }
                  className="accent-cyan-400"
                />
                <span>Show Custom Header Banner</span>
              </label>

              <div className="flex items-center justify-end gap-1.5 font-mono text-[10px]">
                <span className="text-slate-400">Grid:</span>
                {([2, 3, 4] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          customGridColumns: cols,
                        }),
                      )
                    }
                    className={`rounded border px-2 py-0.5 cursor-pointer ${
                      activeConfig.customGridColumns === cols
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-[#090D16] text-slate-400'
                    }`}
                  >
                    {cols} Col
                  </button>
                ))}
              </div>
            </div>

            {activeConfig.showCustomHeader && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  data-testid="studio-custom-title-input"
                  value={activeConfig.customTitle}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        customTitle: e.target.value,
                      }),
                    )
                  }
                  placeholder="Custom Dashboard Title"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  value={activeConfig.customSubtitle}
                  onChange={(e) =>
                    commitStore(
                      updateDashboardTheme(store, selectedDashId, {
                        customSubtitle: e.target.value,
                      }),
                    )
                  }
                  placeholder="Subtitle / Desk Description"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
                />
              </div>
            )}

            {activeConfig.layoutMode === 'hybrid' && (
              <div className="flex items-center gap-2 font-mono text-[10px] text-slate-300">
                <span className="text-slate-400">Custom Strip Position:</span>
                {(['top', 'bottom'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() =>
                      commitStore(
                        updateDashboardTheme(store, selectedDashId, {
                          customWidgetPosition: pos,
                        }),
                      )
                    }
                    className={`rounded border px-2.5 py-0.5 uppercase cursor-pointer ${
                      activeConfig.customWidgetPosition === pos
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-[#090D16] text-slate-400'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add Custom Widget Creator */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              Add Custom Widget
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                data-testid="studio-new-widget-kind"
                value={newWidgetKind}
                onChange={(e) => setNewWidgetKind(e.target.value as DashboardWidgetKind)}
                className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              >
                <option value="kpi-metric">KPI Metric Card</option>
                <option value="ring-gauge">Ring Gauge</option>
                <option value="bar-chart">Bar Chart</option>
                <option value="live-vault-feed">Live Vault Telemetry</option>
                <option value="checklist">Checklist Tracker</option>
                <option value="notes">Operator Notes</option>
              </select>
              <input
                type="text"
                data-testid="studio-new-widget-title"
                value={newWidgetTitle}
                onChange={(e) => setNewWidgetTitle(e.target.value)}
                placeholder="Widget Title"
                className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={newWidgetSpan}
                  onChange={(e) => setNewWidgetSpan(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100"
                >
                  <option value={1}>Span 1</option>
                  <option value={2}>Span 2</option>
                  <option value={3}>Span 3</option>
                  <option value={4}>Span 4</option>
                </select>
                <input
                  type="color"
                  aria-label="Widget Accent"
                  value={newWidgetAccent}
                  onChange={(e) => setNewWidgetAccent(e.target.value)}
                  className="h-7 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                />
              </div>
            </div>

            {newWidgetKind === 'kpi-metric' && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newWidgetValue}
                  onChange={(e) => setNewWidgetValue(e.target.value)}
                  placeholder="Value (e.g. 99.4)"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={newWidgetUnit}
                  onChange={(e) => setNewWidgetUnit(e.target.value)}
                  placeholder="Unit (e.g. ΛVC)"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={newWidgetDelta}
                  onChange={(e) => setNewWidgetDelta(e.target.value)}
                  placeholder="Trend (e.g. +12%)"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 text-xs text-slate-100"
                />
              </div>
            )}

            {newWidgetKind === 'ring-gauge' && (
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                  Percentage: {newWidgetGaugePct}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={newWidgetGaugePct}
                  onChange={(e) => setNewWidgetGaugePct(Number(e.target.value))}
                  className="flex-1 accent-cyan-400"
                />
              </div>
            )}

            {newWidgetKind === 'bar-chart' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newWidgetSeries}
                  onChange={(e) => setNewWidgetSeries(e.target.value)}
                  placeholder="Values: 32, 48, 61, 78"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={newWidgetSeriesLabels}
                  onChange={(e) => setNewWidgetSeriesLabels(e.target.value)}
                  placeholder="Labels: M, T, W, T"
                  className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100"
                />
              </div>
            )}

            {newWidgetKind === 'live-vault-feed' && (
              <select
                value={newWidgetBinding}
                onChange={(e) => setNewWidgetBinding(e.target.value as LiveVaultMetricBinding)}
                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100"
              >
                {LIVE_BINDING_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            )}

            {newWidgetKind === 'checklist' && (
              <textarea
                rows={2}
                value={newWidgetChecklist}
                onChange={(e) => setNewWidgetChecklist(e.target.value)}
                placeholder="One checklist item per line"
                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100"
              />
            )}

            {newWidgetKind === 'notes' && (
              <textarea
                rows={2}
                value={newWidgetNotes}
                onChange={(e) => setNewWidgetNotes(e.target.value)}
                placeholder="Operator briefing or custom note"
                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100"
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={newWidgetSubtitle}
                onChange={(e) => setNewWidgetSubtitle(e.target.value)}
                placeholder="Optional widget caption"
                className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1 text-xs text-slate-200"
              />
              <button
                type="button"
                data-testid="studio-add-widget-btn"
                onClick={handleAddWidget}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/20 px-3 py-1.5 font-mono text-[10px] font-semibold text-emerald-100 hover:bg-emerald-500/30 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Widget</span>
              </button>
            </div>
          </div>

          {/* Active Custom Widgets List (Reorder, Span, Delete) */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-slate-300">
              <span className="font-semibold uppercase tracking-wider">
                Custom Widgets ({activeConfig.customWidgets.length})
              </span>
              <span className="text-slate-500">Order &amp; width apply in Hybrid &amp; Build Your Own</span>
            </div>
            {activeConfig.customWidgets.length === 0 ? (
              <div className="py-3 text-center text-xs text-slate-500">
                No custom widgets yet. Use the form above to add one.
              </div>
            ) : (
              <div className="space-y-1.5">
                {activeConfig.customWidgets.map((w, idx) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={w.title}
                        onChange={(e) =>
                          commitStore(
                            updateCustomDashboardWidget(store, selectedDashId, w.id, {
                              title: e.target.value,
                            }),
                          )
                        }
                        className="w-full bg-transparent text-xs font-medium text-slate-100 outline-none focus:text-cyan-200"
                      />
                      <div className="font-mono text-[9px] text-slate-500">
                        {w.kind} · span {w.span}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <select
                        aria-label={`Span for ${w.title}`}
                        value={w.span}
                        onChange={(e) =>
                          commitStore(
                            updateCustomDashboardWidget(store, selectedDashId, w.id, {
                              span: Number(e.target.value) as 1 | 2 | 3 | 4,
                            }),
                          )
                        }
                        className="rounded border border-slate-700 bg-[#0F172A] px-1.5 py-0.5 font-mono text-[9.5px] text-slate-200"
                      >
                        <option value={1}>1c</option>
                        <option value={2}>2c</option>
                        <option value={3}>3c</option>
                        <option value={4}>4c</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Move ${w.title} up`}
                        disabled={idx === 0}
                        onClick={() =>
                          commitStore(moveCustomDashboardWidget(store, selectedDashId, w.id, -1))
                        }
                        className="rounded border border-slate-700 p-1 text-slate-300 hover:border-cyan-400 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${w.title} down`}
                        disabled={idx === activeConfig.customWidgets.length - 1}
                        onClick={() =>
                          commitStore(moveCustomDashboardWidget(store, selectedDashId, w.id, 1))
                        }
                        className="rounded border border-slate-700 p-1 text-slate-300 hover:border-cyan-400 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${w.title}`}
                        onClick={() =>
                          commitStore(
                            removeCustomDashboardWidget(store, selectedDashId, w.id),
                            `Removed "${w.title}"`,
                          )
                        }
                        className="rounded border border-rose-500/40 p-1 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: REUSABLE TEMPLATES, JSON IMPORT/EXPORT & RESET                */}
      {/* ==================================================================== */}
      {subTab === 'templates' && (
        <div data-testid="studio-tab-templates" className="space-y-3">
          {/* Save as Named Template */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Save Current Design as Reusable Template
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                data-testid="studio-template-name-input"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Template name (e.g. Executive Glass Desk)"
                className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                data-testid="studio-save-template-btn"
                onClick={() => {
                  if (!templateName.trim()) return;
                  commitStore(
                    saveDashboardAsTemplate(store, selectedDashId, templateName),
                    `Saved template "${templateName.trim()}"`,
                  );
                  setTemplateName('');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 font-mono text-[10px] font-semibold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer whitespace-nowrap"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Save Template</span>
              </button>
            </div>

            {store.savedTemplates.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {store.savedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-100">
                        {tpl.name}
                      </div>
                      <div className="font-mono text-[9px] text-slate-500">
                        {tpl.config.layoutMode} · {tpl.config.surfaceStyle} ·{' '}
                        {tpl.config.customWidgets.length} widgets
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          commitStore(
                            applySavedDashboardTemplate(store, selectedDashId, tpl.id),
                            `Loaded template "${tpl.name}" onto ${activeMeta.shortLabel}`,
                          )
                        }
                        className="rounded border border-emerald-500/45 bg-emerald-500/15 px-2 py-1 font-mono text-[9.5px] text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete template ${tpl.name}`}
                        onClick={() =>
                          commitStore(
                            deleteSavedDashboardTemplate(store, tpl.id),
                            `Deleted template "${tpl.name}"`,
                          )
                        }
                        className="rounded border border-rose-500/40 p-1 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* JSON Export / Import */}
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                Blueprint JSON Portability
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-[9.5px] text-slate-200 hover:border-cyan-400 cursor-pointer"
                >
                  {copiedJson ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImportJsonDraft(exportDashboardThemeJson(activeConfig))}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-[9.5px] text-slate-200 hover:border-cyan-400 cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>Inspect JSON</span>
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={importJsonDraft}
              onChange={(e) => setImportJsonDraft(e.target.value)}
              placeholder="Paste a dashboard theme JSON blueprint here to import..."
              className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[10px] text-slate-200 outline-none focus:border-cyan-400"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleImportJson}
                disabled={!importJsonDraft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-1 font-mono text-[10px] text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>Import JSON</span>
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="studio-reset-current-btn"
                  onClick={() =>
                    commitStore(
                      resetDashboardTheme(store, selectedDashId),
                      `Reset ${activeMeta.shortLabel} to Dark Slate 905 default`,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[9.5px] text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset {activeMeta.shortLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitStore(
                      resetAllDashboardThemes(store),
                      'Reset all 6 Vault dashboards to Dark Slate 905 default',
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 font-mono text-[9.5px] text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                >
                  <span>Reset All</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
