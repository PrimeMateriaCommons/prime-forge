import React from 'react';
import type {
  DashboardCustomWidget,
  DashboardThemeConfig,
  LiveVaultMetricBinding,
} from '../signatures/dashboardThemeStore';
import type { AgentStudioController } from '../signatures/useAgentStudio';

interface CustomDashboardCanvasProps {
  config: DashboardThemeConfig;
  agent: AgentStudioController;
  variant: 'full' | 'strip';
}

interface ResolvedLiveMetric {
  primaryValue: string;
  primaryUnit: string;
  secondaryItems: { label: string; value: string }[];
  accentHex: string;
}

function resolveLiveMetric(
  binding: LiveVaultMetricBinding | undefined,
  agent: AgentStudioController,
  config: DashboardThemeConfig,
): ResolvedLiveMetric {
  switch (binding) {
    case 'crypt-seals':
      return {
        primaryValue: String(agent.vault.length),
        primaryUnit: 'sealed records',
        secondaryItems: [
          { label: 'Cipher', value: agent.activeHashAlg },
          { label: 'TOTP Window', value: `${agent.totpRemaining}s` },
          { label: 'Remote Calls', value: '0' },
        ],
        accentHex: config.colors.accentSecondary,
      };
    case 'crm-consent': {
      const m = agent.crmDashboardMetrics;
      return {
        primaryValue: `${m.activeConsentPct}%`,
        primaryUnit: 'active consent',
        secondaryItems: [
          { label: 'Active', value: `${m.activeClients}/${m.totalClients}` },
          { label: 'Tombstones', value: String(m.tombstoneClients) },
          { label: 'DAG Nodes', value: String(m.merkleDagNodes) },
        ],
        accentHex: config.colors.accentSuccess,
      };
    }
    case 'erp-revenue': {
      const e = agent.erpMetrics;
      return {
        primaryValue: `$${Math.round(e.totalBankBalanceUsd / 1000).toLocaleString()}K`,
        primaryUnit: 'bank liquidity',
        secondaryItems: [
          { label: 'Net Margin', value: `${e.netProfitMarginPct}%` },
          { label: 'Working Cap', value: `$${Math.round(e.workingCapitalUsd / 1000)}K` },
          { label: 'Scenario', value: e.scenario },
        ],
        accentHex: config.colors.accentSuccess,
      };
    }
    case 'cms-artifacts': {
      const c = agent.cmsMetrics;
      return {
        primaryValue: `${c.publishedCount}/${c.totalRecords}`,
        primaryUnit: 'in Data-Bank',
        secondaryItems: [
          { label: 'Refined', value: `${c.avgRefinementPct}%` },
          { label: 'Projected', value: `${c.totalProjectedAvc.toLocaleString()} ΛVC` },
          { label: 'CRM Syncs', value: String(c.totalCrmEngagements) },
        ],
        accentHex: config.colors.accentPrimary,
      };
    }
    case 'registrar-domains': {
      const domains = agent.registrarDomains;
      const activeCount = domains.filter((d) => d.proofStatus === 'Active').length;
      return {
        primaryValue: `${activeCount}/${domains.length}`,
        primaryUnit: '.av domains active',
        secondaryItems: [
          { label: 'Local CA', value: agent.registrarRouting.localCaTrusted ? 'Trusted' : 'Degraded' },
          { label: 'Resolver', value: '/etc/resolver/av' },
          { label: 'TLS', value: '1.3 Local' },
        ],
        accentHex: config.colors.accentPrimary,
      };
    }
    case 'databank-valuation':
    default: {
      const d = agent.dataBankMetrics;
      return {
        primaryValue: `${d.mintedCreditsAvc.toLocaleString()}`,
        primaryUnit: 'ΛVC minted',
        secondaryItems: [
          { label: 'USD Equity', value: `$${d.dataEquityUsdK}K` },
          { label: 'Integrity', value: `${d.integrityScorePct}%` },
          { label: 'Volume', value: `${d.totalDataVolumeM}M` },
        ],
        accentHex: config.colors.accentPrimary,
      };
    }
  }
}

function getGridColsClass(cols: 2 | 3 | 4): string {
  if (cols === 2) return 'grid-cols-2';
  if (cols === 3) return 'grid-cols-3';
  return 'grid-cols-4';
}

function getSpanClass(span: 1 | 2 | 3 | 4, maxCols: 2 | 3 | 4): string {
  const clamped = Math.min(span, maxCols);
  if (clamped === 4) return 'col-span-4';
  if (clamped === 3) return 'col-span-3';
  if (clamped === 2) return 'col-span-2';
  return 'col-span-1';
}

export const CustomDashboardCanvas: React.FC<CustomDashboardCanvasProps> = ({
  config,
  agent,
  variant,
}) => {
  const widgets = variant === 'strip' ? config.customWidgets.slice(0, 4) : config.customWidgets;
  const maxCols: 2 | 3 | 4 = variant === 'strip' ? 4 : config.customGridColumns;
  const labelCase = config.uppercaseLabels ? 'uppercase tracking-wider' : '';

  const cardStyle = (accent?: string): React.CSSProperties => ({
    backgroundColor: 'var(--vd-surface)',
    borderColor: 'var(--vd-border)',
    borderWidth: 'var(--vd-border-w)',
    borderStyle: 'solid',
    borderRadius: 'var(--vd-radius)',
    color: 'var(--vd-text)',
    backdropFilter: config.surfaceStyle === 'frosted-glass' ? 'blur(12px)' : undefined,
    boxShadow:
      config.glowIntensity > 0
        ? `0 0 ${Math.round((config.glowIntensity / 100) * 20)}px ${
            accent ? `${accent}26` : 'var(--vd-glow)'
          }`
        : undefined,
  });

  if (widgets.length === 0) {
    return (
      <div
        data-testid="custom-dashboard-empty"
        style={cardStyle()}
        className="flex flex-1 flex-col items-center justify-center p-6 text-center"
      >
        <div className="text-sm font-semibold" style={{ color: 'var(--vd-text)' }}>
          Custom Dashboard Canvas Ready
        </div>
        <p className="mt-1 max-w-md text-xs" style={{ color: 'var(--vd-muted)' }}>
          Open Settings [⚙] → Dashboard Studio → Layout &amp; Builder to add KPI cards, ring gauges,
          bar charts, live Vault feeds, checklists, or notes.
        </p>
      </div>
    );
  }

  const renderWidgetBody = (w: DashboardCustomWidget) => {
    const accent = w.accentHex || config.colors.accentPrimary;

    if (w.kind === 'live-vault-feed') {
      const live = resolveLiveMetric(w.liveBinding, agent, config);
      const liveAccent = w.accentHex || live.accentHex;
      return (
        <div className="flex flex-1 flex-col justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span
              className="font-mono text-2xl font-bold leading-none tabular-nums"
              style={{ color: liveAccent }}
            >
              {live.primaryValue}
            </span>
            <span className="font-mono text-[11px]" style={{ color: 'var(--vd-muted)' }}>
              {live.primaryUnit}
            </span>
          </div>
          <div
            className="grid grid-cols-3 gap-2 border-t pt-2 font-mono text-[10px] tabular-nums"
            style={{ borderColor: 'var(--vd-border)' }}
          >
            {live.secondaryItems.map((item) => (
              <div key={item.label} className="min-w-0">
                <div className={`truncate text-[9px] ${labelCase}`} style={{ color: 'var(--vd-muted)' }}>
                  {item.label}
                </div>
                <div className="truncate font-semibold" style={{ color: 'var(--vd-text)' }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (w.kind === 'kpi-metric') {
      return (
        <div className="flex flex-1 flex-col justify-between gap-1.5">
          <div className="flex items-baseline gap-1.5">
            <span
              className="font-mono text-2xl font-bold leading-none tabular-nums"
              style={{ color: accent }}
            >
              {w.metricValue || '0'}
            </span>
            {w.metricUnit && (
              <span className="font-mono text-[11px]" style={{ color: 'var(--vd-muted)' }}>
                {w.metricUnit}
              </span>
            )}
          </div>
          {w.metricDelta && (
            <div
              className="font-mono text-[10px] font-semibold tabular-nums"
              style={{ color: config.colors.accentSuccess }}
            >
              {w.metricDelta}
            </div>
          )}
        </div>
      );
    }

    if (w.kind === 'ring-gauge') {
      const pct = Math.max(0, Math.min(100, Number(w.gaugePct ?? 75)));
      const r = 22;
      const c = 2 * Math.PI * r;
      const dash = c * (pct / 100);
      return (
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
              <circle
                cx="28"
                cy="28"
                r={r}
                fill="none"
                stroke={config.colors.borderColor}
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={r}
                fill="none"
                stroke={accent}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${dash.toFixed(1)} ${c.toFixed(1)}`}
              />
            </svg>
            <span
              className="absolute font-mono text-[11px] font-bold tabular-nums"
              style={{ color: 'var(--vd-text)' }}
            >
              {Math.round(pct)}%
            </span>
          </div>
          <div className="min-w-0 text-[11px]" style={{ color: 'var(--vd-muted)' }}>
            <div className="font-mono font-semibold" style={{ color: accent }}>
              {pct >= 80 ? 'Nominal' : pct >= 50 ? 'Active' : 'Needs Focus'}
            </div>
            <div className="mt-0.5 truncate">{w.subtitle || 'Target telemetry gauge'}</div>
          </div>
        </div>
      );
    }

    if (w.kind === 'bar-chart') {
      const values = w.seriesValues && w.seriesValues.length > 0 ? w.seriesValues : [35, 62, 48, 84, 71];
      const labels = w.seriesLabels ?? [];
      const maxVal = Math.max(1, ...values);
      return (
        <div className="flex flex-1 flex-col justify-end gap-1 pt-1">
          <div className="flex h-20 items-end gap-1.5">
            {values.map((val, idx) => {
              const hPct = Math.max(8, Math.round((val / maxVal) * 100));
              const barColor = idx % 2 === 0 ? accent : config.colors.accentSecondary;
              return (
                <div key={idx} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div
                    className="w-full transition-all duration-150"
                    style={{
                      height: `${hPct}%`,
                      backgroundColor: barColor,
                      borderRadius: 'calc(var(--vd-radius) * 0.35)',
                    }}
                  />
                  <span
                    className="truncate font-mono text-[8.5px] tabular-nums"
                    style={{ color: 'var(--vd-muted)' }}
                  >
                    {labels[idx] ?? String(idx + 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (w.kind === 'checklist') {
      const items = w.checklistItems ?? [];
      return (
        <div className="flex flex-1 flex-col gap-1.5 text-[11px]">
          {items.slice(0, 5).map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span
                className="font-mono text-[10px] font-bold"
                style={{
                  color: item.done ? config.colors.accentSuccess : config.colors.accentWarning,
                }}
              >
                {item.done ? '[✓]' : '[ ]'}
              </span>
              <span
                className={`truncate ${item.done ? 'line-through opacity-65' : ''}`}
                style={{ color: 'var(--vd-text)' }}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      );
    }

    // notes
    return (
      <p
        className="flex-1 text-xs leading-relaxed"
        style={{ color: 'var(--vd-text)', opacity: 0.9 }}
      >
        {w.notesBody || 'Add custom operator briefing notes in Settings → Dashboard Studio.'}
      </p>
    );
  };

  return (
    <div
      data-testid={variant === 'full' ? 'custom-dashboard-canvas' : 'custom-dashboard-strip'}
      className={`grid ${getGridColsClass(maxCols)} ${variant === 'full' ? 'min-h-0 flex-1 auto-rows-fr' : 'shrink-0'}`}
      style={{ gap: 'var(--vd-gap)' }}
    >
      {widgets.map((w) => (
        <div
          key={w.id}
          data-testid={`custom-widget-${w.id}`}
          style={cardStyle(w.accentHex)}
          className={`${getSpanClass(w.span, maxCols)} flex flex-col justify-between overflow-hidden p-3`}
        >
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div
                className={`truncate font-mono text-[10px] font-semibold ${labelCase}`}
                style={{ color: 'var(--vd-muted)' }}
              >
                {w.title}
              </div>
              {w.subtitle && variant === 'full' && (
                <div
                  className="truncate text-[10px]"
                  style={{ color: 'var(--vd-muted)', opacity: 0.78 }}
                >
                  {w.subtitle}
                </div>
              )}
            </div>
            <span
              className="shrink-0 font-mono text-[9px] tabular-nums"
              style={{ color: w.accentHex || config.colors.accentPrimary }}
            >
              {w.kind === 'live-vault-feed' ? 'LIVE' : w.kind.replace('-', ' ').toUpperCase()}
            </span>
          </div>
          {renderWidgetBody(w)}
        </div>
      ))}
    </div>
  );
};
