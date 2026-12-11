import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  FastForward,
  FileCheck2,
  FileText,
  Fingerprint,
  FolderSearch,
  Globe,
  Kanban,
  KeyRound,
  Layers,
  Link2,
  Lock,
  LogOut,
  Mic,
  PenTool,
  Play,
  Power,
  Radio,
  RefreshCw,
  ScrollText,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Users,
  VolumeX,
  Wifi,
} from 'lucide-react';
import {
  FONT_PRESET_STACKS,
  buildDashboardCssVars,
  loadVaultDashboardThemes,
  resolveVaultDashboardId,
  subscribeDashboardThemes,
  type VaultDashboardThemesStore,
} from '../signatures/dashboardThemeStore';
import { HASH_ALGORITHMS, formatAnalogCode9 } from '../signatures/cryptoEngine';
import { getBasisLabel } from '../signatures/kuramotoQiskit';
import type { QrMatrixResult } from '../signatures/qrMatrix';
import type { SignatureVaultEntry } from '../signatures/signatureVault';
import type { AgentStudioController, EditableFieldId } from '../signatures/useAgentStudio';
import { CustomDashboardCanvas } from './CustomDashboardCanvas';
import type { ScreenRect } from '../tv/tvScene';
import {
  AGENT_STUDIOS,
  getActiveAgentStudio,
  getActiveAgentTool,
  getActiveAgentToolIndex,
  getActiveGlitchLevel,
  getVaultProcessSteps,
  type TvState,
} from '../tv/tvState';
import { VaultCmsWorkbench } from './VaultCmsWorkbench';
import { VaultCrmWorkbench } from './VaultCrmWorkbench';

interface AgentStudioDisplayProps {
  rect: ScreenRect | null;
  state: TvState;
  agent: AgentStudioController;
}

function LocalQrSvg({ matrix, sizePx = 204 }: { matrix: QrMatrixResult; sizePx?: number }) {
  const quiet = 3;
  const total = matrix.size + quiet * 2;
  const paths: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.modules[r][c]) {
        paths.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="rounded-lg bg-white p-2"
      role="img"
      aria-label="Local 2FA TOTP QR code"
    >
      <rect width={total} height={total} fill="#ffffff" />
      <path d={paths.join('')} fill="#090D16" />
    </svg>
  );
}

function FieldReadout({
  label,
  value,
  placeholder,
  isFocused,
  mono = false,
}: {
  label: string;
  value: string;
  placeholder: string;
  isFocused: boolean;
  mono?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
        isFocused
          ? 'border-[#06B6D4]/70 bg-[#0F172A]'
          : 'border-slate-800/90 bg-[#090D16]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wider">
        <span className={isFocused ? 'text-[#06B6D4]' : 'text-slate-400'}>{label}</span>
        {isFocused && (
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#06B6D4]">
            EDIT IN SETTINGS
          </span>
        )}
      </div>
      <div
        className={`mt-1 truncate text-sm text-slate-100 ${mono ? 'font-mono tabular-nums tracking-wider' : ''}`}
      >
        {value || <span className="text-slate-500">{placeholder}</span>}
      </div>
    </div>
  );
}

function shortAlgLabel(alg: string): string {
  if (alg === 'BLAKE2s-256') return 'BLAKE2s';
  return alg;
}

function entryKindBadge(entry: SignatureVaultEntry): { label: string; colorHex: string } {
  switch (entry.kind) {
    case 'contract':
      return { label: 'CONTRACT', colorHex: '#10B981' };
    case 'simulation':
      return { label: 'PHYSICS', colorHex: '#06B6D4' };
    case 'analog':
      return { label: 'ANALOG', colorHex: '#D99B38' };
    case 'artifact':
      return { label: 'ARTIFACT', colorHex: '#94A3B8' };
    case 'digital':
    default:
      return { label: entry.algorithm, colorHex: '#06B6D4' };
  }
}

function entryTitle(entry: SignatureVaultEntry): string {
  switch (entry.kind) {
    case 'contract':
      return `${entry.templateCode} · ${entry.title}`;
    case 'simulation':
      return entry.label;
    case 'analog':
      return entry.documentTitle;
    case 'artifact':
      return entry.fileName;
    case 'digital':
    default:
      return entry.name;
  }
}

function entrySummaryHash(entry: SignatureVaultEntry): string {
  switch (entry.kind) {
    case 'contract':
    case 'simulation':
    case 'digital':
      return entry.digestHex;
    case 'analog':
      return `${formatAnalogCode9(entry.executionCode9)} · ${entry.fileSha256}`;
    case 'artifact':
      return entry.fileSha256;
  }
}

/**
 * 100% READ-ONLY Deep Slate-950 Formal Verification Console CRT Display inside VΛULT.
 * Zero interactive buttons or text inputs appear on this screen — all text inputs live
 * in Settings and all navigation/step execution runs via hardware controls.
 */
export function AgentStudioDisplay({ rect, state, agent }: AgentStudioDisplayProps) {
  const [dashboardThemes, setDashboardThemes] = useState<VaultDashboardThemesStore>(() =>
    loadVaultDashboardThemes(),
  );

  useEffect(() => {
    return subscribeDashboardThemes((next) => setDashboardThemes(next));
  }, []);

  if (!rect) return null;

  const studio = getActiveAgentStudio(state);
  const toolIdx = getActiveAgentToolIndex(state);
  const tool = getActiveAgentTool(state);
  const activeDashboardId = resolveVaultDashboardId(tool.id);
  const dashTheme = dashboardThemes.dashboards[activeDashboardId];
  const dashCssVars = buildDashboardCssVars(dashTheme);
  const isCustomThemed = dashTheme.isCustomized;
  const isDashboardView =
    tool.id === 'vault-databank' ||
    tool.id === 'vault-low-sensory' ||
    tool.id === 'lib-dashboard' ||
    tool.id === 'crm-dashboard' ||
    tool.id === 'erp-dashboard' ||
    tool.id === 'reg-domains' ||
    tool.id === 'dcms-dashboard';
  const steps = getVaultProcessSteps(tool.id);
  const currentStep = state.vaultStepIndex % 4;
  const focusedId: EditableFieldId = agent.activeField.id;

  const maskedSecret = state.agentSecretRevealed
    ? agent.totpProfile.secretBase32
    : `${agent.totpProfile.secretBase32.slice(0, 4)} •••• •••• •••• ${agent.totpProfile.secretBase32.slice(-4)}`;

  const renderMainBody = () => {
    const tid = tool.id;

    if (tid.includes('blank') || studio.id.startsWith('blank-')) {
      return <div data-testid="vault-blank-view" className="h-full w-full bg-[#090D16]" />;
    }

    // ------------------------------------------------------------------------
    // 0. DEFAULT SCREEN (LEFT KNOB DOWN 00, RIGHT KNOB 01): DATA-BANK DASHBOARD
    //    Pure headerless/menuless 4-row data-as-currency dashboard
    // ------------------------------------------------------------------------
    if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
      const m = agent.dataBankMetrics;
      const lens = agent.dataBankLens;
      const selectedAssetIdx = agent.selectedDataBankAssetIdx;

      const renderRingGauge = (pct: number, colorHex: string, labelText: string) => {
        const radius = 19;
        const circumference = 2 * Math.PI * radius;
        const clamped = Math.max(0, Math.min(100, pct));
        const dashOffset = circumference * (1 - clamped / 100);
        return (
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="#1E293B"
                strokeWidth="4.2"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke={colorHex}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeDasharray={circumference.toFixed(1)}
                strokeDashoffset={dashOffset.toFixed(1)}
              />
            </svg>
            <span className="absolute font-mono text-[9px] font-bold text-slate-100 tabular-nums">
              {labelText}
            </span>
          </div>
        );
      };

      // Dual-line SVG trend coordinates (Row 2 Left Panel)
      const chartW = 340;
      const chartH = 128;
      const padL = 28;
      const padR = 12;
      const padT = 16;
      const padB = 18;
      const plotW = chartW - padL - padR;
      const plotH = chartH - padT - padB;
      const maxY = Math.max(
        100,
        ...m.dailyTrend.map((d) => Math.max(d.avcMintedK, d.usdValueK) + 10),
      );

      const trendCoords = m.dailyTrend.map((pt, idx) => {
        const x = padL + (idx / Math.max(1, m.dailyTrend.length - 1)) * plotW;
        const yAvc = padT + plotH - (pt.avcMintedK / maxY) * plotH;
        const yUsd = padT + plotH - (pt.usdValueK / maxY) * plotH;
        return { ...pt, x, yAvc, yUsd };
      });

      const avcPoints = trendCoords.map((p) => `${p.x.toFixed(1)},${p.yAvc.toFixed(1)}`).join(' ');
      const usdPoints = trendCoords.map((p) => `${p.x.toFixed(1)},${p.yUsd.toFixed(1)}`).join(' ');
      const avcArea = `${padL},${padT + plotH} ${avcPoints} ${padL + plotW},${padT + plotH}`;
      const usdArea = `${padL},${padT + plotH} ${usdPoints} ${padL + plotW},${padT + plotH}`;

      return (
        <div
          data-testid="vault-databank-view"
          data-databank-lens={lens}
          className="flex h-full w-full flex-col justify-between gap-2 overflow-hidden bg-[#090D16] text-slate-100"
        >
          {/* ROW 1: 7 TOP KPI CARDS (Currency & Data Valuation Metrics) */}
          <div className="grid shrink-0 grid-cols-7 gap-2">
            {/* Card 1: Total Data Volume */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                TOTAL DATA VOLUME
              </div>
              <div className="my-1 flex items-center gap-2">
                {renderRingGauge(m.volumeGaugePct, '#F97316', `${m.volumeGaugePct}%`)}
                <div className="min-w-0">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {m.totalDataVolumeM}M
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                    ↑ {m.volumeDeltaPct}% vs tgt
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Target: {m.volumeTargetM.toFixed(1)}M | Sealed+Live
              </div>
            </div>

            {/* Card 2: Verified Proofs */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                VERIFIED PROOFS
              </div>
              <div className="my-1 flex items-center gap-2">
                {renderRingGauge(m.proofsGaugePct, '#0EA5E9', `${m.proofsGaugePct}%`)}
                <div className="min-w-0">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {m.verifiedProofsM}M
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                    ↑ {m.proofsDeltaPct}% vs tgt
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Freq: {m.proofsFreqPerNode}x per node
              </div>
            </div>

            {/* Card 3: Yield Velocity */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                YIELD VELOCITY
              </div>
              <div className="my-1 flex items-center gap-2">
                {renderRingGauge(Math.min(100, m.yieldGaugePct * 10), '#06B6D4', `${m.yieldGaugePct}%`)}
                <div className="min-w-0">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {m.yieldVelocityPct}%
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                    ↑ {m.yieldDeltaPct}% vs bench
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Network Avg: {m.networkAvgYieldPct.toFixed(2)}%
              </div>
            </div>

            {/* Card 4: Integrity Score */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                INTEGRITY SCORE
              </div>
              <div className="my-1 flex items-center gap-2">
                {renderRingGauge(m.integrityScorePct, '#10B981', `${m.integrityScorePct}%`)}
                <div className="min-w-0">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {m.integrityScorePct}%
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                    ↑ {m.integrityDeltaPct}% vs Q2
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                {m.trackedHashesK}k hashes tracked
              </div>
            </div>

            {/* Card 5: Minted ΛV Credits */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                MINTED ΛV CREDITS
              </div>
              <div className="my-1 flex items-center gap-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/80 bg-[#090D16]">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                </div>
                <div className="min-w-0">
                  <div
                    data-testid="databank-kpi-credits"
                    className="font-mono text-lg font-bold leading-none text-white tabular-nums"
                  >
                    {m.mintedCreditsAvc.toLocaleString()}
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                    ↑ {m.mintedDeltaPct}% vs target
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500">
                Direct ΛVC Proof Mints
              </div>
            </div>

            {/* Card 6: Data Equity Value (USD) */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                DATA EQUITY VALUE
              </div>
              <div className="my-1">
                <div
                  data-testid="databank-kpi-usd"
                  className="font-mono text-xl font-bold leading-none text-white tabular-nums"
                >
                  ${m.dataEquityUsdK.toFixed(1)}K
                </div>
                <div className="mt-1.5 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                  ↑ {m.equityDeltaPct}% vs reserve
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Est. Fiat (${m.exchangeRateUsd.toFixed(2)}/ΛVC)
              </div>
            </div>

            {/* Card 7: Blended Data Yield */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-2.5 py-2">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                BLENDED DATA YIELD
              </div>
              <div className="my-1">
                <div
                  data-testid="databank-kpi-yield"
                  className="font-mono text-xl font-bold leading-none text-[#F97316] tabular-nums"
                >
                  {m.blendedYieldMultiplier.toFixed(2)}x
                </div>
                <div className="mt-1.5 font-mono text-[9px] font-semibold text-[#10B981] tabular-nums">
                  ↑ {m.blendedYieldDelta.toFixed(2)}x vs goal
                </div>
              </div>
              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Reserve Stake: ${(m.reserveStakeUsd / 1000).toFixed(1)}K
              </div>
            </div>
          </div>

          {/* ROW 2: 3 MIDDLE ANALYTICAL PANELS */}
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            {/* Panel 1 (Left): Daily Valuation & Minting Trend */}
            <div className="col-span-4 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                    DAILY VALUATION TREND (OCT 2026)
                  </div>
                  <div className="font-mono text-[9px] text-slate-400 tabular-nums">
                    Total Valuation Actions: {m.totalValuationActions.toLocaleString()}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 font-mono text-[9px] text-slate-300">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                    ΛVC Minted
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#06B6D4]" />
                    USD Value
                  </span>
                </div>
              </div>

              <div className="my-1 flex-1">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-full w-full overflow-visible"
                  aria-label="Daily ΛVC and USD valuation trend"
                >
                  <defs>
                    <linearGradient id="databank-avc-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F97316" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#F97316" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="databank-usd-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[0, 20, 40, 60, 80, 100].map((tick) => {
                    const y = padT + plotH - (tick / 100) * plotH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={padL + plotW}
                          y2={y}
                          stroke="rgba(148,163,184,0.12)"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 4}
                          y={y + 3}
                          textAnchor="end"
                          fill="#64748B"
                          fontSize="7.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {tick === 0 ? '0' : `${tick}k`}
                        </text>
                      </g>
                    );
                  })}

                  <polygon points={usdArea} fill="url(#databank-usd-grad)" />
                  <polygon points={avcArea} fill="url(#databank-avc-grad)" />

                  <polyline
                    fill="none"
                    stroke="#06B6D4"
                    strokeWidth="2"
                    points={usdPoints}
                  />
                  <polyline
                    fill="none"
                    stroke="#F97316"
                    strokeWidth="2.2"
                    points={avcPoints}
                  />

                  {trendCoords.map((pt) => (
                    <g key={pt.dateLabel}>
                      <text
                        x={pt.x}
                        y={chartH - 3}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="7.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.dateLabel}
                      </text>
                      {pt.callout && (
                        <g>
                          <rect
                            x={pt.x - 26}
                            y={Math.max(1, pt.yAvc - 18)}
                            width="52"
                            height="12"
                            rx="3"
                            fill="#090D16"
                            stroke="#334155"
                            strokeWidth="0.8"
                          />
                          <text
                            x={pt.x}
                            y={Math.max(9, pt.yAvc - 9.5)}
                            textAnchor="middle"
                            fill="#F8FAFC"
                            fontSize="7"
                            fontWeight="bold"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {pt.callout}
                          </text>
                          <circle
                            cx={pt.x}
                            cy={pt.yAvc}
                            r="3"
                            fill="#F97316"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                        </g>
                      )}
                    </g>
                  ))}
                </svg>
              </div>

              <div className="truncate font-mono text-[8.5px] text-slate-500">
                Key Events: Oct 11 Sovereign Core Mint | Oct 21 #ZeroTrustProof Audit
              </div>
            </div>

            {/* Panel 2 (Center): Domain Valuation vs Target (%) */}
            <div className="col-span-4 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                    DOMAIN VALUATION VS TARGET (%)
                  </div>
                  <div className="font-mono text-[9px] text-slate-400 tabular-nums">
                    Target Threshold: {m.targetThresholdPct}% KPI Fulfillment
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F97316]" />
                  <span>Actual %</span>
                </div>
              </div>

              <div className="relative my-1.5 flex flex-1 flex-col justify-end pt-3">
                {/* Y-axis reference & dashed threshold line */}
                <div className="relative flex h-28 items-end justify-between gap-2.5 border-b border-slate-800 px-3 pl-7">
                  {[100, 75, 50, 25, 0].map((pct) => (
                    <span
                      key={pct}
                      style={{ bottom: `${pct}%` }}
                      className="pointer-events-none absolute left-0 -translate-y-1/2 font-mono text-[7.5px] text-slate-500 tabular-nums"
                    >
                      {pct}%
                    </span>
                  ))}
                  <div
                    style={{ bottom: `${m.targetThresholdPct}%` }}
                    className="pointer-events-none absolute inset-x-6 border-t border-dashed border-[#F97316]/85"
                  />

                  {m.domainBars.map((bar) => (
                    <div
                      key={bar.id}
                      className="flex h-full flex-1 flex-col items-center justify-end"
                    >
                      <span className="mb-1 font-mono text-[8.5px] font-bold text-white tabular-nums">
                        {bar.fulfillmentPct}%
                      </span>
                      <div
                        style={{
                          height: `${Math.max(10, Math.min(100, bar.fulfillmentPct))}%`,
                          backgroundColor: bar.colorHex,
                        }}
                        className="w-full max-w-[34px] rounded-t-sm"
                      />
                    </div>
                  ))}
                </div>

                {/* X-axis domain labels & live currency sub-labels */}
                <div className="mt-1.5 grid grid-cols-5 gap-1 pl-6 text-center">
                  {m.domainBars.map((bar) => (
                    <div key={bar.id} className="min-w-0">
                      <div className="truncate text-[8.5px] font-medium text-slate-200">
                        {bar.domain}
                      </div>
                      <div className="truncate font-mono text-[7.5px] text-slate-500 tabular-nums">
                        {lens === 'USD Equivalent ($)'
                          ? `$${(bar.usdValue / 1000).toFixed(1)}K`
                          : lens === 'ΛV Credits (ΛVC)'
                            ? `${(bar.creditsAvc / 1000).toFixed(1)}K ΛVC`
                            : bar.volumeLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="truncate font-mono text-[8.5px] text-slate-500 tabular-nums">
                Target Benchmark line set at {m.targetThresholdPct.toFixed(1)}% for primary data-bank domains
              </div>
            </div>

            {/* Panel 3 (Right): Share of Data Equity (SOV %) + Cryptographic Integrity Breakdown */}
            <div className="col-span-4 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                  SHARE OF DATA EQUITY (SOV %)
                </div>
                <div className="font-mono text-[9px] text-slate-400">
                  Vault Currency Pool Allocation (Oct 2026)
                </div>

                {/* Stacked Horizontal SOV Bar */}
                <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-xs bg-slate-900 p-0.5 gap-0.5">
                  {m.sovRows.map((row) => (
                    <div
                      key={row.id}
                      style={{ width: `${row.sharePct}%`, backgroundColor: row.colorHex }}
                      className="h-full first:rounded-l-xs last:rounded-r-xs"
                    />
                  ))}
                </div>

                {/* Ranked SOV List */}
                <div className="mt-2 space-y-1">
                  {m.sovRows.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between text-[9.5px]"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          style={{ backgroundColor: row.colorHex }}
                          className="h-2 w-2 shrink-0 rounded-full"
                        />
                        <span
                          className={
                            row.isPrimaryRank
                              ? 'truncate font-semibold text-white'
                              : 'truncate text-slate-300'
                          }
                        >
                          {row.label}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                        <span className="font-bold text-white">{row.sharePct}%</span>
                        <span
                          className={
                            row.isPrimaryRank
                              ? 'text-[8.5px] font-semibold text-[#10B981]'
                              : 'text-[8.5px] text-slate-500'
                          }
                        >
                          {row.badgeText}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom subsection: Cryptographic Integrity Breakdown */}
              <div className="mt-2 border-t border-slate-800/90 pt-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white">
                  CRYPTOGRAPHIC INTEGRITY BREAKDOWN
                </div>
                <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-xs bg-slate-900 gap-0.5">
                  <div
                    style={{ width: `${m.integrityBreakdown.verifiedPct}%` }}
                    className="h-full bg-[#10B981]"
                  />
                  <div
                    style={{ width: `${m.integrityBreakdown.pendingPct}%` }}
                    className="h-full bg-[#F59E0B]"
                  />
                  <div
                    style={{ width: `${m.integrityBreakdown.unsealedPct}%` }}
                    className="h-full bg-[#EF4444]"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[8.5px] text-slate-300 tabular-nums">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    Verified: {m.integrityBreakdown.verifiedPct}%
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    Pending: {m.integrityBreakdown.pendingPct}%
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                    Unsealed: {m.integrityBreakdown.unsealedPct}%
                  </span>
                </div>
                <div className="mt-1 truncate font-mono text-[8px] text-slate-500">
                  Integrity score calculated via SHA-256 & RFC 6238 Chain Analysis
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: 3 BOTTOM OPERATIONAL PANELS */}
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            {/* Panel 1 (Left, col-span-5): Top High-Yield Data Assets Table */}
            <div className="col-span-5 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                    TOP HIGH-YIELD DATA ASSETS
                  </div>
                  <div className="font-mono text-[9px] text-slate-400">
                    Ranked by Credit Volume & Yield Multiplier (Oct 2026)
                  </div>
                </div>
                <span className="rounded-md border border-slate-700/80 bg-[#090D16] px-2 py-0.5 font-mono text-[8.5px] text-[#06B6D4]">
                  {lens}
                </span>
              </div>

              <div className="my-1.5 overflow-hidden">
                <table className="w-full border-collapse text-left font-mono text-[9.5px] tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-800 text-[8.5px] uppercase text-slate-400">
                      <th className="py-1 pr-2">ASSET ID</th>
                      <th className="py-1 pr-2">DOMAIN</th>
                      <th className="py-1 pr-2">FORMAT</th>
                      <th className="py-1 pr-2 text-right">
                        {lens === 'USD Equivalent ($)'
                          ? 'USD VAL'
                          : lens === 'ΛV Credits (ΛVC)'
                            ? 'CREDITS'
                            : 'VOLUME'}
                      </th>
                      <th className="py-1 pr-2 text-right">YIELD RATE</th>
                      <th className="py-1 text-right">ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {m.topAssets.map((asset, idx) => {
                      const isSelected = idx === selectedAssetIdx;
                      return (
                        <tr
                          key={asset.id}
                          data-testid={`databank-asset-row-${idx}`}
                          className={
                            isSelected
                              ? 'bg-[#F97316]/12 text-white'
                              : 'text-slate-200'
                          }
                        >
                          <td className="py-1.5 pr-2 font-bold text-[#F97316]">
                            {asset.id}
                          </td>
                          <td className="py-1.5 pr-2 font-sans text-slate-200">
                            {asset.domain}
                          </td>
                          <td className="py-1.5 pr-2 font-sans text-slate-400">
                            {asset.format}
                          </td>
                          <td className="py-1.5 pr-2 text-right font-bold text-white">
                            {lens === 'USD Equivalent ($)'
                              ? `$${(asset.usdValue / 1000).toFixed(1)}K`
                              : lens === 'ΛV Credits (ΛVC)'
                                ? `${asset.creditsAvc.toLocaleString()} ΛVC`
                                : asset.volumeLabel}
                          </td>
                          <td className="py-1.5 pr-2 text-right font-bold text-[#10B981]">
                            {asset.yieldRatePct.toFixed(2)}%
                          </td>
                          <td className="py-1.5 text-right font-bold text-white">
                            {asset.roasMultiplier.toFixed(2)}x
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="truncate font-mono text-[8.5px] text-slate-500">
                Showing Top 5 of 142 sealed data assets valued in Oct 2026
              </div>
            </div>

            {/* Panel 2 (Center, col-span-3): Asset Tier Distribution & Top Valuation Ledger Tags */}
            <div className="col-span-3 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                  ASSET TIER DISTRIBUTION
                </div>
                <div className="font-mono text-[9px] text-slate-400">
                  Tier Allocation & Ledger Hash Tags
                </div>

                <div className="mt-2 space-y-1.5">
                  {m.tierDistribution.map((t) => (
                    <div
                      key={t.tierLabel}
                      className="grid grid-cols-12 items-center gap-1.5 font-mono text-[9px]"
                    >
                      <span className="col-span-4 truncate font-sans text-slate-300">
                        {t.tierLabel}
                      </span>
                      <div className="col-span-6 h-2.5 overflow-hidden rounded-xs bg-slate-900">
                        <div
                          style={{ width: `${t.sharePct}%`, backgroundColor: t.colorHex }}
                          className="h-full rounded-xs"
                        />
                      </div>
                      <span className="col-span-2 text-right font-bold text-white tabular-nums">
                        {t.sharePct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2 border-t border-slate-800/90 pt-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white">
                  TOP VALUATION LEDGER TAGS
                </div>
                <div className="mt-1.5 space-y-1">
                  {m.ledgerTags.map((tg, idx) => (
                    <div
                      key={tg.tag}
                      className="flex items-center justify-between rounded-md bg-[#090D16]/75 px-2 py-1 font-mono text-[8.5px] tabular-nums"
                    >
                      <span
                        className={
                          idx === 0
                            ? 'font-bold text-[#F97316]'
                            : 'font-bold text-[#0EA5E9]'
                        }
                      >
                        {tg.tag}
                      </span>
                      <span className="text-slate-400">{tg.recordsLabel}</span>
                      <span className="font-bold text-[#10B981]">
                        {lens === 'USD Equivalent ($)'
                          ? `$${(tg.usdValue / 1000).toFixed(1)}K`
                          : tg.equityLabel}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-1 truncate font-mono text-[8px] text-slate-500">
                  Vault skew: 64% Sealed / 36% Live | Region: US & EU
                </div>
              </div>
            </div>

            {/* Panel 3 (Right, col-span-4): Real-Time Alerts & Spikes */}
            <div className="col-span-4 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] p-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                    REAL-TIME ALERTS & SPIKES
                  </div>
                  <div className="font-mono text-[9px] text-slate-400">
                    Automated Ledger Event Detection • Oct 2026
                  </div>
                </div>
                <span className="font-mono text-[9px] font-semibold text-[#0EA5E9]">
                  View All (8)
                </span>
              </div>

              <div className="my-1.5 space-y-1.5 overflow-hidden">
                {m.alerts.map((al) => (
                  <div
                    key={al.id}
                    style={{
                      borderColor: `${al.colorHex}55`,
                      backgroundColor: `${al.colorHex}12`,
                    }}
                    className="rounded-lg border px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ color: al.colorHex }}
                        className="font-mono text-[9px] font-bold uppercase tracking-wider"
                      >
                        {al.title}
                      </span>
                      <span className="font-mono text-[7.5px] text-slate-400 tabular-nums">
                        {al.timestamp}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[9px] text-slate-200">
                      {al.detail}
                    </div>
                  </div>
                ))}
              </div>

              <div className="truncate font-mono text-[8.5px] text-slate-500">
                Auto-refresh active • SHA-256 ledger webhook integration online
              </div>
            </div>
          </div>

          {/* ROW 4: BOTTOM STATUS RECAP BAR */}
          <div className="flex shrink-0 items-center justify-between rounded-xl border border-slate-800/90 bg-[#0F172A] px-3.5 py-1.5 font-mono text-[9.5px] tabular-nums">
            <div className="flex items-center gap-2 font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
              <span>OCTOBER 2026 DATA-BANK RECAP COMPLETE</span>
            </div>

            <div className="flex items-center gap-4 text-slate-400">
              <span>
                Total Credits:{' '}
                <strong className="text-white">{m.mintedCreditsAvc.toLocaleString()} ΛVC</strong>
              </span>
              <span>
                Reserve Stake:{' '}
                <strong className="text-white">${m.reserveStakeUsd.toLocaleString()}</strong>
              </span>
              <span>
                Rate:{' '}
                <strong className="text-white">${m.exchangeRateUsd.toFixed(2)}</strong>
              </span>
              <span>
                Avg CPE:{' '}
                <strong className="text-white">${m.avgCpeUsd.toFixed(3)}</strong>
              </span>
              <span>
                Best Asset:{' '}
                <strong className="text-[#F97316]">{m.topAssetClassLabel}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5 rounded-md border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 py-0.5 font-bold text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span>STATUS: PASSED</span>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 1. CONTRACT TOOL (Templates, Create/Upload, Digital Signature Seal)
    // ------------------------------------------------------------------------
    if (tid === 'vault-contract') {
      return (
        <div
          data-testid="vault-contract-view"
          className="grid h-full grid-cols-12 gap-3.5"
        >
          {/* Left: Pre-made & Custom Templates */}
          <div className="col-span-5 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-200">
                <FileText className="h-3.5 w-3.5 text-[#06B6D4]" />
                Contract Templates
              </span>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                {agent.selectedTemplateIndex + 1}/{agent.contractTemplates.length} (DIM-A)
              </span>
            </div>

            <div className="my-2.5 flex-1 space-y-2 overflow-hidden">
              {agent.contractTemplates.slice(0, 6).map((tpl, idx) => {
                const selected = idx === agent.selectedTemplateIndex;
                return (
                  <div
                    key={tpl.id}
                    className={`rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
                      selected
                        ? 'border-[#06B6D4]/75 bg-[#090D16]'
                        : 'border-slate-800/80 bg-[#090D16]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-semibold uppercase tracking-wider tabular-nums ${
                          selected ? 'text-[#06B6D4]' : 'text-slate-400'
                        }`}
                      >
                        {tpl.code}
                      </span>
                      <span className="font-mono text-[9px] uppercase text-slate-500">
                        {tpl.isCustom ? 'CUSTOM' : tpl.category}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-xs font-medium text-slate-100">
                      {tpl.title}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                      {tpl.jurisdiction}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                <Sliders className="h-3 w-3" />
                <span>Input Routing</span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-400">
                Use <span className="font-mono text-slate-200">Settings</span> to create or edit text
                fields, or <span className="font-mono text-slate-200">Upload</span> to import a{' '}
                <span className="font-mono text-slate-200">.txt / .md / .json</span> template.
              </p>
            </div>
          </div>

          {/* Right: Live Contract Preview + Digital Signature Seal */}
          <div className="col-span-7 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4] tabular-nums">
                  {agent.contractCode} · {agent.contractDate}
                </div>
                <h3 className="mt-0.5 truncate text-base font-semibold text-slate-100">
                  {agent.contractTitle}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-slate-400">
                  <span>PARTY A: {agent.contractPartyA}</span>
                  <span>PARTY B: {agent.contractPartyB}</span>
                  <span>LAW: {agent.contractJurisdiction}</span>
                </div>
              </div>
              <div
                className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase ${
                  agent.contractBoundAt
                    ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                    : 'border-[#D99B38]/45 bg-[#D99B38]/10 text-[#D99B38]'
                }`}
              >
                {agent.contractBoundAt ? 'SIGNATURE BOUND' : 'DRAFT READY'}
              </div>
            </div>

            <div className="flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#090D16] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Canonical Agreement Clauses
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
                {agent.contractBody}
              </pre>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-[#10B981]">
                  <Fingerprint className="h-3.5 w-3.5" />
                  Digital Signature Digest ({agent.activeHashAlg})
                </span>
                <span className="text-slate-400 tabular-nums">
                  {agent.sigName} · {agent.contractDigestHex.length * 4}-BIT
                </span>
              </div>
              <div
                data-testid="contract-digest-readout"
                className="mt-1.5 break-all font-mono text-[11px] leading-relaxed text-slate-200 tabular-nums"
              >
                {agent.contractDigestHex || 'Computing canonical contract digest…'}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 2. CALCULATOR · RK4 KURAMOTO PHYSICS + QISKIT SIMULATOR
    // ------------------------------------------------------------------------
    if (tid === 'vault-calculator') {
      const k = agent.kuramoto;
      const q = agent.qiskit;
      const syncHigh = k.orderR >= 0.75;
      const cx = 110;
      const cy = 110;
      const rad = 76;
      const orderEndX = cx + Math.cos(k.meanPsi) * rad * k.orderR;
      const orderEndY = cy + Math.sin(k.meanPsi) * rad * k.orderR;

      const sparkW = 320;
      const sparkH = 44;
      const histPts = (k.historyR.length > 1 ? k.historyR : [k.orderR, k.orderR]).map((r, i, arr) => {
        const x = (i / Math.max(1, arr.length - 1)) * sparkW;
        const y = sparkH - Math.max(2, Math.min(sparkH - 2, r * (sparkH - 6) + 3));
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });

      const maxCount = Math.max(1, ...q.counts);

      return (
        <div
          data-testid="vault-calculator-view"
          className="grid h-full grid-cols-12 gap-3.5"
        >
          {/* Left: RK4 Kuramoto Coupled Oscillator Unit Circle & Order Parameter */}
          <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-200">
                <Activity className="h-3.5 w-3.5 text-[#06B6D4]" />
                RK4 Kuramoto Oscillator Ring (N=8)
              </span>
              <span
                className={`font-mono text-[10px] uppercase ${
                  agent.simRunning ? 'text-[#06B6D4]' : 'text-[#D99B38]'
                }`}
              >
                {agent.simRunning ? 'INTEGRATING' : 'STOPPED'}
              </span>
            </div>

            <div className="my-1.5 flex items-center gap-4 rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <svg
                viewBox="0 0 220 220"
                className="h-44 w-44 shrink-0"
                aria-label="RK4 Kuramoto phase circle"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={rad}
                  fill="none"
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="1.25"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={rad * 0.5}
                  fill="none"
                  stroke="rgba(148,163,184,0.10)"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <line
                  x1={cx - rad - 10}
                  y1={cy}
                  x2={cx + rad + 10}
                  y2={cy}
                  stroke="rgba(148,163,184,0.12)"
                  strokeWidth="1"
                />
                <line
                  x1={cx}
                  y1={cy - rad - 10}
                  x2={cx}
                  y2={cy + rad + 10}
                  stroke="rgba(148,163,184,0.12)"
                  strokeWidth="1"
                />

                {/* Mean Field Order Parameter Vector r e^(i psi) */}
                <line
                  x1={cx}
                  y1={cy}
                  x2={orderEndX}
                  y2={orderEndY}
                  stroke={syncHigh ? '#10B981' : '#06B6D4'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle
                  cx={orderEndX}
                  cy={orderEndY}
                  r="4"
                  fill={syncHigh ? '#10B981' : '#06B6D4'}
                />

                {/* Individual Oscillator Phase Nodes */}
                {k.phases.map((theta, idx) => {
                  const ox = cx + Math.cos(theta) * rad;
                  const oy = cy + Math.sin(theta) * rad;
                  return (
                    <g key={idx}>
                      <line
                        x1={cx}
                        y1={cy}
                        x2={ox}
                        y2={oy}
                        stroke="rgba(6,182,212,0.18)"
                        strokeWidth="1"
                      />
                      <circle
                        cx={ox}
                        cy={oy}
                        r="5.5"
                        fill="#090D16"
                        stroke={syncHigh ? '#10B981' : '#06B6D4'}
                        strokeWidth="2"
                      />
                    </g>
                  );
                })}
                <circle cx={cx} cy={cy} r="3" fill="#94A3B8" />
              </svg>

              <div className="flex-1 space-y-2.5">
                <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Coupling K (DIM-A)
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-semibold text-[#06B6D4] tabular-nums">
                    {agent.couplingK.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Coherence Order r
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                      syncHigh ? 'text-[#10B981]' : 'text-slate-100'
                    }`}
                  >
                    {k.orderR.toFixed(3)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Mean Phase ψ · Time
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-200 tabular-nums">
                    {k.meanPsi.toFixed(2)} rad · t={k.time.toFixed(1)}s
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-slate-500">
                <span>Order Parameter Trajectory r(t)</span>
                <span className={syncHigh ? 'text-[#10B981]' : 'text-slate-400'}>
                  {syncHigh ? 'PHASE-LOCKED' : 'COUPLED DRIFT'}
                </span>
              </div>
              <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="mt-1.5 h-10 w-full">
                <polyline
                  fill="none"
                  stroke={syncHigh ? '#10B981' : '#06B6D4'}
                  strokeWidth="2"
                  points={histPts.join(' ')}
                />
              </svg>
            </div>
          </div>

          {/* Right: 3-Qubit Qiskit Variational Circuit & Measurement Histogram */}
          <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-200">
                <Cpu className="h-3.5 w-3.5 text-[#10B981]" />
                Qiskit 3-Qubit Register ({q.shots} Shots)
              </span>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                {agent.simLabel}
              </span>
            </div>

            {/* Clean Quantum Gate Circuit Schematic */}
            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <svg
                viewBox="0 0 360 92"
                className="h-20 w-full"
                aria-label="3-qubit Qiskit variational circuit diagram"
              >
                {[0, 1, 2].map((qubit) => {
                  const y = 18 + qubit * 28;
                  return (
                    <g key={qubit}>
                      <text
                        x="6"
                        y={y + 4}
                        fill="#94A3B8"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        q[{qubit}]
                      </text>
                      <line
                        x1="36"
                        y1={y}
                        x2="348"
                        y2={y}
                        stroke="rgba(148,163,184,0.3)"
                        strokeWidth="1.2"
                      />
                    </g>
                  );
                })}

                {/* Column 1: H on q0, Rx on q1, Rx on q2 */}
                <rect x="56" y="8" width="30" height="20" rx="4" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.2" />
                <text x="71" y="21" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="JetBrains Mono">H</text>

                <rect x="50" y="36" width="42" height="20" rx="4" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.2" />
                <text x="71" y="49" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono">Rx(rπ)</text>

                <rect x="50" y="64" width="42" height="20" rx="4" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.2" />
                <text x="71" y="77" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono">Rx(K)</text>

                {/* Column 2: Rz(psi) + CX(0->1) */}
                <rect x="112" y="8" width="44" height="20" rx="4" fill="#0F172A" stroke="#10B981" strokeWidth="1.2" />
                <text x="134" y="21" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono">Rz(ψ)</text>

                <line x1="184" y1="18" x2="184" y2="46" stroke="#06B6D4" strokeWidth="1.5" />
                <circle cx="184" cy="18" r="4" fill="#06B6D4" />
                <circle cx="184" cy="46" r="7" fill="#090D16" stroke="#06B6D4" strokeWidth="1.5" />
                <line x1="179" y1="46" x2="189" y2="46" stroke="#06B6D4" strokeWidth="1.4" />
                <line x1="184" y1="41" x2="184" y2="51" stroke="#06B6D4" strokeWidth="1.4" />

                {/* Column 3: Rz(Δθ) + CX(1->2) */}
                <rect x="210" y="36" width="44" height="20" rx="4" fill="#0F172A" stroke="#10B981" strokeWidth="1.2" />
                <text x="232" y="49" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono">Rz(Δθ)</text>

                <line x1="278" y1="46" x2="278" y2="74" stroke="#10B981" strokeWidth="1.5" />
                <circle cx="278" cy="46" r="4" fill="#10B981" />
                <circle cx="278" cy="74" r="7" fill="#090D16" stroke="#10B981" strokeWidth="1.5" />
                <line x1="273" y1="74" x2="283" y2="74" stroke="#10B981" strokeWidth="1.4" />
                <line x1="278" y1="69" x2="278" y2="79" stroke="#10B981" strokeWidth="1.4" />

                {/* Measurement M gates */}
                {[0, 1, 2].map((qubit) => {
                  const y = 8 + qubit * 28;
                  return (
                    <g key={`m-${qubit}`}>
                      <rect x="312" y={y} width="26" height="20" rx="4" fill="#0F172A" stroke="#64748B" strokeWidth="1.2" />
                      <text x="325" y={y + 13} textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="JetBrains Mono">M</text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* 8 Basis State Shot Distribution */}
            <div className="flex-1 my-2 rounded-xl border border-slate-800 bg-[#090D16] p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-slate-500">
                <span>Basis State Measurement Counts</span>
                <span className="text-[#10B981] tabular-nums">DOMINANT {q.dominantState}</span>
              </div>
              <div className="mt-2 grid grid-cols-8 gap-2 items-end h-28">
                {q.counts.map((cnt, idx) => {
                  const pct = Math.max(4, Math.round((cnt / maxCount) * 100));
                  const isDom = getBasisLabel(idx) === q.dominantState;
                  return (
                    <div key={idx} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                        {cnt}
                      </span>
                      <div className="flex w-full flex-1 items-end rounded bg-slate-900/70 p-0.5">
                        <div
                          className="w-full rounded-sm transition-all duration-150"
                          style={{
                            height: `${pct}%`,
                            backgroundColor: isDom ? '#10B981' : '#06B6D4',
                            opacity: isDom ? 0.92 : 0.58,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                        {getBasisLabel(idx).slice(1, 4)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                  Noise γ (DIM-B)
                </div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                  {agent.noiseGamma.toFixed(3)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                  Fidelity F
                </div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#10B981] tabular-nums">
                  {q.fidelity.toFixed(3)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                  Entropy H
                </div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#06B6D4] tabular-nums">
                  {q.entropyBits.toFixed(2)} b
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 3. VAULT LEDGER (Chronological Hash-Chained Record of All Vault Actions)
    // ------------------------------------------------------------------------
    if (tid === 'vault-ledger') {
      const selEv = agent.selectedLedgerEvent;
      return (
        <div
          data-testid="vault-ledger-view"
          className="grid h-full grid-cols-12 gap-3.5"
        >
          {/* Left: Chronological Event Stream */}
          <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-200">
                <ScrollText className="h-3.5 w-3.5 text-[#06B6D4]" />
                Vault Action Ledger ({agent.filteredLedgerEvents.length})
              </span>
              <span className="font-mono text-[10px] uppercase text-[#06B6D4]">
                FILTER: {agent.ledgerFilterCategory} (DIM-B)
              </span>
            </div>

            <div className="my-2.5 flex-1 space-y-2 overflow-hidden">
              {agent.filteredLedgerEvents.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-5 text-center">
                  <ScrollText className="h-7 w-7 text-slate-600" />
                  <p className="mt-2 text-xs text-slate-300">No Vault actions recorded yet</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Every contract seal, simulation run, upload, camera snap, and verification
                    writes an immutable SHA-256 link here.
                  </p>
                </div>
              ) : (
                agent.filteredLedgerEvents.slice(0, 6).map((ev, idx) => {
                  const selected = idx === agent.selectedLedgerIndex;
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-xl border px-3 py-2 transition-colors duration-150 ${
                        selected
                          ? 'border-[#06B6D4]/75 bg-[#090D16]'
                          : 'border-slate-800/80 bg-[#090D16]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 truncate">
                          <span className="font-mono text-[10px] text-[#06B6D4] tabular-nums">
                            #{String(ev.seq).padStart(4, '0')}
                          </span>
                          <span className="font-mono text-[10px] uppercase text-slate-200">
                            {ev.action}
                          </span>
                        </span>
                        <span className="font-mono text-[9px] uppercase text-slate-500 tabular-nums">
                          {ev.category} · {ev.timestamp.slice(11, 19)}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-xs text-slate-300">{ev.summary}</div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-500 tabular-nums">
              <span>
                DIM-A Cursor ({agent.filteredLedgerEvents.length > 0 ? agent.selectedLedgerIndex + 1 : 0}/
                {agent.filteredLedgerEvents.length})
              </span>
              <span className="text-[#06B6D4]">SHA-256 HASH CHAIN</span>
            </div>
          </div>

          {/* Right: Cryptographic Hash Link Inspector */}
          <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-200">
                Chain Verification Inspector
              </span>
              {agent.ledgerChainStatus ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    agent.ledgerChainStatus.valid
                      ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                      : 'border-[#D45B6A]/50 bg-[#D45B6A]/15 text-[#D45B6A]'
                  }`}
                >
                  {agent.ledgerChainStatus.valid ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  {agent.ledgerChainStatus.valid
                    ? `VERIFIED (${agent.ledgerChainStatus.checkedCount})`
                    : `BROKEN #${agent.ledgerChainStatus.brokenSeq ?? '?'}`}
                </span>
              ) : (
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  STEP 3 TO VERIFY
                </span>
              )}
            </div>

            {selEv ? (
              <div className="my-2.5 flex flex-1 flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      Sequence & Action
                    </div>
                    <div className="mt-1 font-mono text-xs text-slate-100 tabular-nums">
                      #{String(selEv.seq).padStart(4, '0')} · {selEv.action}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      Source Tool
                    </div>
                    <div className="mt-1 truncate font-mono text-xs text-[#06B6D4]">
                      {selEv.toolId}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Summary
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-200">{selEv.summary}</div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Previous Block Hash
                  </div>
                  <div className="mt-1 break-all font-mono text-[11px] text-slate-400 tabular-nums">
                    {selEv.prevHash}
                  </div>
                </div>

                <div className="mt-auto rounded-xl border border-[#10B981]/35 bg-[#090D16] p-3">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-[#10B981]">
                    Entry SHA-256 Hash
                  </div>
                  <div className="mt-1 break-all font-mono text-[11px] text-slate-100 tabular-nums">
                    {selEv.entryHash}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
                Perform any action inside VΛULT to populate the cryptographic ledger.
              </div>
            )}
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 4. CRYPT EXPLORER (Unified Artifact Explorer: Contracts, Sim, Digital, Analog, Uploads)
    // ------------------------------------------------------------------------
    if (tid === 'vault-crypt' || tid === 'sig-vault-list' || tid === 'sig-vault-inspect' || studio.id === 'vault' || studio.id === 'dispatch') {
      const selected = agent.selectedVaultEntry;
      const verifyMatch =
        selected && agent.cryptVerifyResult?.id === selected.id
          ? agent.cryptVerifyResult
          : null;

      return (
        <div
          data-testid="vault-crypt-view"
          className="grid h-full grid-cols-12 gap-3.5"
        >
          {/* Left: Artifact Inventory */}
          <div className="col-span-5 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-200">
                <FolderSearch className="h-3.5 w-3.5 text-[#10B981]" />
                Crypt Explorer ({agent.filteredVault.length})
              </span>
              <span className="font-mono text-[10px] uppercase text-[#06B6D4]">
                {agent.cryptFilterKind} (DIM-B)
              </span>
            </div>

            {agent.cryptSearchQuery && (
              <div className="mt-2 rounded-lg border border-[#06B6D4]/40 bg-[#090D16] px-2.5 py-1 font-mono text-[10px] text-[#06B6D4]">
                SEARCH: &ldquo;{agent.cryptSearchQuery}&rdquo;
              </div>
            )}

            <div className="my-2.5 flex-1 space-y-2 overflow-hidden">
              {agent.filteredVault.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-5 text-center">
                  <Lock className="h-7 w-7 text-slate-600" />
                  <p className="mt-2.5 text-xs text-slate-300">No Crypt artifacts match filter</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Seal a contract, physics snapshot, signature, or upload a file to store it here.
                  </p>
                </div>
              ) : (
                agent.filteredVault.slice(0, 6).map((entry, idx) => {
                  const isSelected = idx === agent.selectedVaultIndex;
                  const badge = entryKindBadge(entry);
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
                        isSelected
                          ? 'border-[#06B6D4]/75 bg-[#090D16]'
                          : 'border-slate-800/80 bg-[#090D16]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono text-[10px] uppercase"
                            style={{ color: badge.colorHex }}
                          >
                            {badge.label}
                          </span>
                          <span className="truncate text-xs font-medium text-slate-100">
                            {entryTitle(entry)}
                          </span>
                        </div>
                        <div className="mt-1 truncate font-mono text-[10px] text-slate-500 tabular-nums">
                          {entrySummaryHash(entry).slice(0, 32)}…
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                        {entry.createdAt.slice(5, 10)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-500 tabular-nums">
              <span>
                DIM-A Cursor ({agent.filteredVault.length > 0 ? agent.selectedVaultIndex + 1 : 0}/
                {agent.filteredVault.length})
              </span>
              <span className="text-[#10B981]">UPLOAD ADDS FILE</span>
            </div>
          </div>

          {/* Right: Artifact Payload & Integrity Inspector */}
          <div className="col-span-7 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-200">
                Artifact Payload Inspector
              </span>
              {verifyMatch ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    verifyMatch.valid
                      ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                      : 'border-[#D45B6A]/50 bg-[#D45B6A]/15 text-[#D45B6A]'
                  }`}
                >
                  {verifyMatch.valid ? 'INTEGRITY OK' : 'REFUSED / MISMATCH'}
                </span>
              ) : (
                <span className="font-mono text-[10px] text-slate-400">READ-ONLY</span>
              )}
            </div>

            {selected ? (
              <div className="my-2.5 flex flex-1 flex-col gap-2.5">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">Artifact ID</span>
                    <span className="font-mono text-slate-200 tabular-nums">{selected.id}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">Title / Subject</span>
                    <span className="truncate font-medium text-slate-100">{entryTitle(selected)}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">Sealed At (UTC)</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {selected.createdAt.replace('T', ' ').slice(0, 19)}
                    </span>
                  </div>
                </div>

                {selected.kind === 'contract' && (
                  <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3 text-xs text-slate-300 space-y-1">
                    <div className="font-mono text-[10px] text-[#10B981]">
                      {selected.partyA} ↔ {selected.partyB} · {selected.jurisdiction}
                    </div>
                    <p className="line-clamp-3 text-slate-400">{selected.body}</p>
                  </div>
                )}

                {selected.kind === 'simulation' && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                      <div className="font-mono text-[9px] text-slate-500">ORDER r</div>
                      <div className="font-mono text-xs text-[#06B6D4] tabular-nums">
                        {selected.orderR.toFixed(3)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                      <div className="font-mono text-[9px] text-slate-500">FIDELITY</div>
                      <div className="font-mono text-xs text-[#10B981] tabular-nums">
                        {selected.fidelity.toFixed(3)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                      <div className="font-mono text-[9px] text-slate-500">DOMINANT</div>
                      <div className="font-mono text-xs text-slate-100 tabular-nums">
                        {selected.dominantState}
                      </div>
                    </div>
                  </div>
                )}

                {selected.kind === 'analog' && selected.previewDataUrl && (
                  <div className="flex max-h-[116px] items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
                    <img
                      src={selected.previewDataUrl}
                      alt="Stored wet-ink signature"
                      className="max-h-[114px] object-contain"
                    />
                  </div>
                )}

                {selected.kind === 'artifact' && selected.previewDataUrl && (
                  <div className="flex max-h-[116px] items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
                    <img
                      src={selected.previewDataUrl}
                      alt="Stored artifact preview"
                      className="max-h-[114px] object-contain"
                    />
                  </div>
                )}

                {selected.kind === 'artifact' && !selected.previewDataUrl && selected.textExcerpt && (
                  <pre className="max-h-24 overflow-hidden rounded-xl border border-slate-800 bg-[#090D16] p-2.5 font-mono text-[10px] text-slate-300">
                    {selected.textExcerpt}
                  </pre>
                )}

                <div className="mt-auto rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Cryptographic Digest
                  </div>
                  <div className="mt-1 break-all font-mono text-xs leading-relaxed text-slate-200 tabular-nums">
                    {entrySummaryHash(selected)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-xs text-slate-500">
                <p>Select or seal an artifact to inspect its cryptographic proof.</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 4.5 DEFAULT VAULT: MESSAGE ROUTER (Sovereign Mail Transport Layer · email.av)
    // ------------------------------------------------------------------------
    if (tid === 'vault-mail') {
      const selectedMail = agent.selectedRouterEmail;
      const rawQueueCount = agent.sovereignEmails.filter((e) => e.category !== 'system-alert').length;
      const alertCount = agent.sovereignEmails.filter((e) => e.category === 'system-alert').length;
      const spikeActive = agent.mailSpikePulseId > 0;

      return (
        <div
          data-testid="vault-mail-router-view"
          className="flex h-full flex-col gap-3"
        >
          {/* Top Transport Strip + Reactive Oscilloscope Waveform */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] px-4 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-100">
                <Radio className="h-3.5 w-3.5 text-[#10B981]" />
                <span>DEFAULT VAULT · MESSAGE ROUTER (SOVEREIGN MAIL TRANSPORT)</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                IDENTITY {agent.mailIdentity.address} · KEY {agent.mailIdentity.ed25519KeyFingerprint} · RAW QUEUE {rawQueueCount} · SYSTEM ALERTS {alertCount} · LENS {agent.routerFilterMode.toUpperCase()} (DIM-B)
              </div>
            </div>

            {/* Oscilloscope Signal Strip */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#090D16] px-3 py-1.5">
                <svg
                  viewBox="0 0 120 24"
                  className="h-5 w-24"
                  aria-label="Message Router CSL Oscilloscope"
                >
                  <polyline
                    fill="none"
                    stroke={spikeActive ? '#10B981' : '#06B6D4'}
                    strokeWidth="1.8"
                    points={
                      spikeActive
                        ? '0,12 18,12 26,3 34,21 42,2 50,22 58,6 66,17 76,12 120,12'
                        : '0,12 24,12 32,7 40,17 48,9 56,15 64,12 120,12'
                    }
                  />
                </svg>
                <span className="font-mono text-[10px] uppercase text-[#10B981] tabular-nums">
                  {spikeActive ? `OSC SPIKE #${agent.mailSpikePulseId}` : 'CSL GATE ARMED'}
                </span>
              </div>

              <button
                type="button"
                data-testid="vault-mail-public-form-btn"
                onClick={() => void agent.submitPublicContactForm()}
                className="rounded-xl border border-[#06B6D4]/60 bg-[#090D16] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#06B6D4] transition-colors hover:border-[#06B6D4] hover:text-slate-100"
              >
                + Public &lt;form&gt; (contact@myapp.av)
              </button>
            </div>
          </div>

          {/* Main 12-Col Split: Keys & Raw Queue (Left) + CSL Gate Packet Inspector & Reply Deck (Right) */}
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-3.5">
            {/* Left 5 Cols: Keys & Domains + Incoming .av Queue */}
            <div className="col-span-5 flex min-h-0 flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-3.5">
              {/* Keys & Domains Binding Card */}
              <div className="rounded-xl border border-slate-800 bg-[#090D16] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                    KEYS &amp; DOMAINS · LOCAL ED25519 BINDING
                  </span>
                  <button
                    type="button"
                    data-testid="vault-mail-rotate-key-btn"
                    onClick={() => void agent.rotateMailEd25519Key()}
                    className="font-mono text-[9px] uppercase text-[#06B6D4] hover:underline"
                  >
                    ROTATE ED25519
                  </button>
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-xs text-slate-100 tabular-nums">
                  <span>{agent.mailIdentity.address}</span>
                  <span className="text-[10px] text-slate-400">
                    {agent.mailIdentity.ed25519KeyFingerprint}
                  </span>
                </div>
                <div className="mt-1 truncate font-mono text-[10px] text-slate-400 tabular-nums">
                  PUB {agent.mailIdentity.ed25519PublicKey} · {agent.mailIdentity.tlsCertFingerprint}
                </div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                  ENDPOINT {agent.mailIdentity.primeServerEndpoint}
                </div>
              </div>

              {/* Raw CSL Queue & System Alerts List */}
              <div className="my-2 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {agent.filteredRouterEmails.map((mail, idx) => {
                  const isSelected = idx === agent.selectedRouterEmailIdx;
                  const catLabel =
                    mail.category === 'system-alert'
                      ? 'SYS-ALERT'
                      : mail.category === 'contact-form'
                        ? 'PUBLIC-FORM'
                        : mail.category === 'client'
                          ? 'CRM-CLIENT'
                          : 'PERSONAL';
                  const catColor =
                    mail.category === 'system-alert'
                      ? '#D99B38'
                      : mail.category === 'contact-form'
                        ? '#06B6D4'
                        : mail.category === 'client'
                          ? '#10B981'
                          : '#E2E8F0';
                  return (
                    <button
                      key={mail.id}
                      type="button"
                      data-testid={`vault-mail-row-${idx}`}
                      onClick={() => agent.selectRouterEmail(idx)}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition-colors duration-150 ${
                        isSelected
                          ? 'border-[#10B981]/80 bg-[#090D16]'
                          : 'border-slate-800/80 bg-[#090D16]/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums">
                        <span style={{ color: catColor }}>
                          {catLabel} · {mail.fileName}
                        </span>
                        <span className="text-slate-400">
                          {mail.repliedAt ? 'REPLIED · ' : ''}
                          {mail.receivedAt.slice(11, 16)} UTC
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-slate-100">
                        {mail.subject}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400 tabular-nums">
                        <span className="truncate">{mail.fromAddress}</span>
                        <span className="shrink-0 text-slate-500">{mail.pwehWitnessId}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-500 tabular-nums">
                <span>
                  DIM-A Queue ({agent.filteredRouterEmails.length > 0 ? agent.selectedRouterEmailIdx + 1 : 0}/
                  {agent.filteredRouterEmails.length})
                </span>
                <span className="text-[#10B981]">CSL GATE ENFORCED</span>
              </div>
            </div>

            {/* Right 7 Cols: Raw CSL Gate Proof Inspector & Reply Deck */}
            <div className="col-span-7 flex min-h-0 flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
              {selectedMail ? (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                        {selectedMail.fileName} · CSL GATE: {selectedMail.cslGatePassed ? 'PASSED' : 'HOLD'}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {selectedMail.receivedAt.replace('T', ' ').slice(0, 19)} UTC
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-slate-100">
                      {selectedMail.subject}
                    </h3>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-300">
                      FROM {selectedMail.clientName ?? selectedMail.fromAddress} &lt;{selectedMail.fromAddress}&gt; → TO{' '}
                      {selectedMail.toAddress}
                    </div>

                    {/* Raw Transport Plumbing: Content Hash, Sender TLS Cert, PWEH Witness */}
                    <div className="mt-2.5 grid grid-cols-1 gap-1.5 rounded-xl border border-slate-800 bg-[#090D16] p-2.5 font-mono text-[10px] tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">RAW CONTENT HASH</span>
                        <span className="truncate text-slate-200">{selectedMail.contentHash}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">SENDER TLS CERT</span>
                        <span className="truncate text-[#06B6D4]">{selectedMail.senderTlsCert}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">PWEH WITNESS OF RECEIPT</span>
                        <span className="text-[#10B981]">{selectedMail.pwehWitnessId}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">ED25519 SIGNATURE</span>
                        <span className="truncate text-slate-300">{selectedMail.ed25519Signature}</span>
                      </div>
                    </div>

                    {/* Message Body */}
                    <div className="mt-2.5 rounded-xl border border-slate-800 bg-[#090D16] p-3 text-xs leading-relaxed text-slate-200">
                      {selectedMail.body}
                    </div>

                    {/* Signed Reply Proof if replied */}
                    {selectedMail.replyBody && (
                      <div className="mt-2 rounded-xl border border-[#10B981]/50 bg-[#090D16] p-2.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-[#10B981] tabular-nums">
                          <span>SIGNED REPLY · {selectedMail.replyArtifactName}</span>
                          <span>{selectedMail.replySignature}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-200">{selectedMail.replyBody}</p>
                      </div>
                    )}
                  </div>

                  {/* Inline Signed Reply Composer */}
                  <div className="mt-2.5 border-t border-slate-800 pt-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        data-testid="vault-mail-reply-input"
                        value={agent.mailReplyDraft}
                        onChange={(e) => agent.setMailReplyDraft(e.target.value)}
                        placeholder={`Reply as ${agent.mailIdentity.address} (signed with local ed25519)…`}
                        className="flex-1 rounded-xl border border-slate-800 bg-[#090D16] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none"
                      />
                      <button
                        type="button"
                        data-testid="vault-mail-reply-btn"
                        onClick={() => void agent.sendSovereignEmailReply()}
                        className="rounded-xl border border-[#10B981]/70 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#10B981] transition-colors hover:bg-[#10B981]/25"
                      >
                        Sign &amp; Reply (ed25519)
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
                  No sovereign email.av packet selected.
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 4A. LIBRARY CMS (Left Knob 01) & DEVICE CMS (Left Knob 06)
    // ------------------------------------------------------------------------
    if (tid.startsWith('lib-') || (tid.startsWith('dcms-') && !tid.includes('blank'))) {
      return <VaultCmsWorkbench toolId={tid} agent={agent} />;
    }

    // ------------------------------------------------------------------------
    // 4B. VAULT SOVEREIGN CRM WORKBENCH & DASHBOARD (Left Knob 02: Dashboard, Client Records, Consent Tombstones, Communication Logs)
    // ------------------------------------------------------------------------
    if (tid.startsWith('crm-') && !tid.includes('blank')) {
      return <VaultCrmWorkbench toolId={tid} agent={agent} />;
    }

    // ------------------------------------------------------------------------
    // 4C. PROJECT MANAGEMENT ERP DASHBOARD & BLENDED TOOLING (Left Knob 03: 8 Right-Knob Views, zero headers/menus/tabs)
    // ------------------------------------------------------------------------
    if (tid.startsWith('erp-')) {
      const em = agent.erpMetrics;
      const selMonthIdx = agent.erpSelectedMonthIdx;
      const selSales = em.monthlySales[selMonthIdx] ?? em.monthlySales[em.monthlySales.length - 1];
      const selLiq = em.monthlyLiquidity[selMonthIdx] ?? em.monthlyLiquidity[em.monthlyLiquidity.length - 1];
      const selIncomeRow = em.incomeExpenses[agent.selectedIncomeRowIdx] ?? em.incomeExpenses[0];
      const sel = agent.selectedErpProject;
      const blockedCount = agent.erpProjects.filter((p) => p.phase === 'Blocked').length;
      const focusPanelIdx = Math.min(5, Math.floor((state.agentDimmerA || 0) * 6));

      const renderCardActions = (showExpandAndGear = true) => (
        <div className="flex items-center gap-1.5 text-[#7c8594]">
          {showExpandAndGear && (
            <>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.3">
                <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10M2.5 2.5l4 4M13.5 2.5l-4 4M2.5 13.5l4-4M13.5 13.5l-4-4" />
              </svg>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.3">
                <circle cx="8" cy="8" r="2.2" />
                <path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" />
              </svg>
            </>
          )}
          <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#32394e] font-mono text-[9px] text-[#7c8594]">
            ?
          </span>
        </div>
      );

      const renderHealthPanel = (highlighted = false) => {
        const rows = [
          { label: 'Time', value: em.healthSummary.timeText },
          { label: 'Tasks', value: em.healthSummary.tasksText },
          { label: 'Workload', value: em.healthSummary.workloadText },
          { label: 'Progress', value: em.healthSummary.progressText },
          { label: 'Cost', value: em.healthSummary.costText },
        ];
        return (
          <div
            className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
              highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium tracking-tight text-slate-100">Health</span>
              {renderCardActions(false)}
            </div>

            <div className="my-auto flex flex-col divide-y divide-[#1f2433]">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center py-2 text-[11.5px]">
                  <span className="w-24 shrink-0 font-medium text-slate-200">{r.label}</span>
                  <span className="truncate text-slate-300">{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        );
      };

      const renderTasksDonutPanel = (highlighted = false) => {
        const tb = em.taskBreakdown;
        const total = Math.max(1, tb.total);
        const r = 46;
        const c = 2 * Math.PI * r;
        const notStartedLen = (tb.notStarted / total) * c;
        const completeLen = (tb.complete / total) * c;
        const inProgressLen = (tb.inProgress / total) * c;

        return (
          <div
            className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
              highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">Tasks</span>
                {renderCardActions(true)}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[10.5px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7c8594]" />
                  Not Started ({tb.notStarted})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#66d243]" />
                  Complete ({tb.complete})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2cc6d6]" />
                  In Progress ({tb.inProgress})
                </span>
              </div>
            </div>

            <div className="my-auto flex items-center justify-center">
              <svg
                viewBox="0 0 180 136"
                className="h-[132px] w-[176px]"
                role="img"
                aria-label="Tasks status breakdown donut"
              >
                <g transform="translate(90, 70) rotate(-90)">
                  {/* Not Started (right semicircle) */}
                  <circle
                    r={r}
                    cx="0"
                    cy="0"
                    fill="transparent"
                    stroke="#7c8594"
                    strokeWidth="10"
                    strokeDasharray={`${Math.max(0, notStartedLen - 2)} ${c}`}
                    strokeDashoffset="0"
                  />
                  {/* Complete (bottom-left arc) */}
                  <circle
                    r={r}
                    cx="0"
                    cy="0"
                    fill="transparent"
                    stroke="#66d243"
                    strokeWidth="10"
                    strokeDasharray={`${Math.max(0, completeLen - 2)} ${c}`}
                    strokeDashoffset={-notStartedLen}
                  />
                  {/* In Progress (top-left arc) */}
                  <circle
                    r={r}
                    cx="0"
                    cy="0"
                    fill="transparent"
                    stroke="#2cc6d6"
                    strokeWidth="10"
                    strokeDasharray={`${Math.max(0, inProgressLen - 2)} ${c}`}
                    strokeDashoffset={-(notStartedLen + completeLen)}
                  />
                </g>
                {/* Outside numerical callouts matching reference layout */}
                <text x="68" y="14" fill="#2cc6d6" fontSize="12" fontWeight="600" textAnchor="middle">
                  {tb.inProgress}
                </text>
                <text x="26" y="96" fill="#66d243" fontSize="12" fontWeight="600" textAnchor="middle">
                  {tb.complete}
                </text>
                <text x="154" y="88" fill="#7c8594" fontSize="12" fontWeight="600" textAnchor="middle">
                  {tb.notStarted}
                </text>
              </svg>
            </div>
          </div>
        );
      };

      const renderProgressPanel = (highlighted = false) => (
        <div
          className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
            highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-medium tracking-tight text-slate-100">Progress</span>
            {renderCardActions(true)}
          </div>

          <div className="my-auto space-y-2.5">
            {em.phaseProgress.map((row) => (
              <div key={row.label} className="flex items-center gap-2.5 text-[11px]">
                <span className="w-24 shrink-0 truncate text-slate-200">{row.label}</span>
                <span
                  className="w-9 shrink-0 text-right font-mono tabular-nums"
                  style={{ color: row.colorHex }}
                >
                  {row.pct}%
                </span>
                <div className="relative flex h-3.5 flex-1 items-center">
                  {row.pct > 0 ? (
                    <div
                      className="h-3.5 rounded-[1px] transition-all duration-200"
                      style={{
                        width: `${Math.max(3, row.pct)}%`,
                        backgroundColor: row.colorHex,
                      }}
                    />
                  ) : (
                    <span className="h-3.5 w-[1.5px] bg-[#7c8594]/70" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

      const renderTimePanel = (highlighted = false) => {
        const tv = em.timeVariance;
        const axisTicks = [100, 75, 50, 25, 0, 25, 50, 75, 100];
        const rows = [
          { label: 'Planned Completion', pct: tv.plannedCompletionPct, isPositive: true },
          { label: 'Actual Completion', pct: tv.actualCompletionPct, isPositive: true },
          {
            label: tv.variancePct >= 0 ? 'Ahead' : 'Behind',
            pct: Math.abs(tv.variancePct),
            isPositive: tv.variancePct >= 0,
          },
        ];

        return (
          <div
            className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
              highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">Time</span>
                {renderCardActions(true)}
              </div>
              <div className="mt-2 flex items-center gap-3.5 text-[10.5px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1d9bf0]" />
                  Ahead
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                  Behind
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#66d243]" />
                  On Time
                </span>
              </div>
            </div>

            <div className="my-auto flex flex-col gap-3 pt-1">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center gap-2 text-[11px]">
                  <span className="w-28 shrink-0 truncate text-slate-200">{r.label}</span>
                  <div className="relative flex h-4 flex-1 items-center">
                    {/* Vertical grid lines across 100..0..100 */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-8">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div
                          key={i}
                          className={`border-l ${
                            i === 4 ? 'border-[#32394e]' : 'border-[#1f2433]/90'
                          } last:border-r last:border-[#1f2433]/90`}
                        />
                      ))}
                    </div>
                    {/* Center 0% readout and diverging bar */}
                    <div className="relative z-10 flex w-full items-center">
                      <div className="flex w-1/2 items-center justify-end pr-1.5">
                        {r.isPositive ? (
                          <span className="font-mono text-[10.5px] text-[#66d243] tabular-nums">
                            {r.pct}%
                          </span>
                        ) : (
                          <div
                            className="h-3.5 bg-[#f59e0b]"
                            style={{ width: `${Math.max(4, r.pct)}%` }}
                          />
                        )}
                      </div>
                      <div className="flex w-1/2 items-center pl-0">
                        {r.pct > 0 && r.isPositive ? (
                          <div
                            className="h-3.5 bg-[#66d243]"
                            style={{ width: `${Math.max(8, r.pct)}%` }}
                          />
                        ) : (
                          <span className="h-3.5 w-[1.5px] bg-[#66d243]" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center pl-[120px] font-mono text-[9.5px] text-slate-300 tabular-nums">
              <div className="flex w-full justify-between">
                {axisTicks.map((t, i) => (
                  <span key={`${t}-${i}`}>{t}</span>
                ))}
              </div>
            </div>
          </div>
        );
      };

      const renderCostPanel = (highlighted = false) => {
        const cc = em.costComparison;
        const maxScaleK = Math.max(6, Math.ceil(Math.max(cc.budgetK, cc.plannedK, cc.actualK) / 1.5) * 1.5);
        const yTicks = [
          { label: `${maxScaleK}K`, val: maxScaleK },
          { label: `${Number((maxScaleK * 0.75).toFixed(1))}K`, val: maxScaleK * 0.75 },
          { label: `${Number((maxScaleK * 0.5).toFixed(1))}K`, val: maxScaleK * 0.5 },
          { label: `${Number((maxScaleK * 0.25).toFixed(1))}K`, val: maxScaleK * 0.25 },
          { label: '$0', val: 0 },
        ];

        return (
          <div
            className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
              highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">Cost</span>
                {renderCardActions(true)}
              </div>
              <div className="mt-2 flex items-center gap-3.5 text-[10.5px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#66d243]" />
                  Actual
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2cc6d6]" />
                  Planned
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1d9bf0]" />
                  Budget
                </span>
              </div>
            </div>

            <div className="relative mt-2 flex flex-1 flex-col justify-between pl-9 pt-1">
              {yTicks.map((t) => (
                <div key={t.label} className="relative flex w-full items-center">
                  <span className="absolute -left-9 w-7 text-right font-mono text-[9.5px] text-slate-300 tabular-nums">
                    {t.label}
                  </span>
                  <div className="w-full border-b border-[#1f2433]" />
                </div>
              ))}

              {/* 3 Contiguous Grouped Columns anchored to $0 baseline */}
              <div className="pointer-events-none absolute inset-x-9 bottom-[1px] top-[6px] flex items-end justify-center gap-1">
                <div
                  className="w-7 bg-[#66d243] transition-all duration-200"
                  style={{ height: `${Math.min(100, Math.round((cc.actualK / maxScaleK) * 100))}%` }}
                  title={`Actual: $${cc.actualK}K`}
                />
                <div
                  className="w-7 bg-[#2cc6d6] transition-all duration-200"
                  style={{ height: `${Math.min(100, Math.round((cc.plannedK / maxScaleK) * 100))}%` }}
                  title={`Planned: $${cc.plannedK}K`}
                />
                <div
                  className="w-7 bg-[#1d9bf0] transition-all duration-200"
                  style={{ height: `${Math.min(100, Math.round((cc.budgetK / maxScaleK) * 100))}%` }}
                  title={`Budget: $${cc.budgetK}K`}
                />
              </div>
            </div>
          </div>
        );
      };

      const renderWorkloadPanel = (highlighted = false) => {
        const maxAxis = 8;
        return (
          <div
            className={`flex h-full flex-col justify-between bg-[#10121a] px-4 py-3 ${
              highlighted ? 'ring-1 ring-inset ring-[#66d243]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">Workload</span>
                {renderCardActions(true)}
              </div>
              <div className="mt-2 flex items-center gap-3.5 text-[10.5px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#66d243]" />
                  Completed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2cc6d6]" />
                  Remaining
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                  Overdue
                </span>
              </div>
            </div>

            <div className="my-auto space-y-2 pt-1">
              {em.teamWorkload.map((m) => (
                <div key={m.name} className="flex items-center gap-2.5 text-[11px]">
                  <span className="w-16 shrink-0 truncate text-slate-200">{m.name}</span>
                  <div className="relative flex h-3.5 flex-1 items-center">
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="border-l border-[#1f2433] last:border-r last:border-[#1f2433]"
                        />
                      ))}
                    </div>
                    <div className="relative z-10 flex h-3.5 w-full items-center">
                      {m.completed > 0 && (
                        <div
                          className="h-full bg-[#66d243]"
                          style={{ width: `${Math.min(100, (m.completed / maxAxis) * 100)}%` }}
                        />
                      )}
                      {m.remaining > 0 && (
                        <div
                          className="h-full bg-[#2cc6d6]"
                          style={{ width: `${Math.min(100, (m.remaining / maxAxis) * 100)}%` }}
                        />
                      )}
                      {m.overdue > 0 && (
                        <div
                          className="h-full bg-[#ef4444]"
                          style={{ width: `${Math.min(100, (m.overdue / maxAxis) * 100)}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center pl-[74px] font-mono text-[9.5px] text-slate-300 tabular-nums">
              <div className="flex w-full justify-between">
                {[0, 2, 4, 6, 8].map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>
            </div>
          </div>
        );
      };

      const renderGrossSalesChart = (compact: boolean) => {
        const w = 430;
        const h = compact ? 136 : 198;
        const padL = 34;
        const padR = 10;
        const padT = 10;
        const padB = 22;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const colW = plotW / em.monthlySales.length;
        const yFor = (k: number) => padT + plotH - (Math.max(0, Math.min(100, k)) / 100) * plotH;
        const linePts = em.monthlySales
          .map((pt, idx) => `${(padL + idx * colW + colW * 0.5).toFixed(1)},${yFor(pt.prevYearK).toFixed(1)}`)
          .join(' ');

        return (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="min-h-0 w-full flex-1"
            role="img"
            aria-label="Gross sales actual vs planned and previous year"
          >
            {[0, 20, 40, 60, 80, 100].map((tick) => {
              const yy = yFor(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={yy}
                    x2={w - padR}
                    y2={yy}
                    stroke="#1f2433"
                    strokeWidth="0.8"
                  />
                  <text
                    x={padL - 4}
                    y={yy + 3}
                    textAnchor="end"
                    fill="#7c8594"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    {tick}k
                  </text>
                </g>
              );
            })}
            {em.monthlySales.map((pt, idx) => {
              const cx = padL + idx * colW;
              const isFocus = idx === selMonthIdx;
              const yAct = yFor(pt.actualK);
              const yPlan = yFor(pt.plannedK);
              const baseY = yFor(0);
              return (
                <g key={pt.month}>
                  {isFocus && (
                    <rect
                      x={cx + 1}
                      y={padT}
                      width={colW - 2}
                      height={plotH}
                      rx={2}
                      fill="rgba(102, 210, 67, 0.1)"
                      stroke="rgba(102, 210, 67, 0.45)"
                      strokeWidth="0.8"
                    />
                  )}
                  <rect
                    x={cx + colW * 0.18}
                    y={yAct}
                    width={Math.max(4, colW * 0.28)}
                    height={Math.max(1, baseY - yAct)}
                    rx={1}
                    fill="#66d243"
                  />
                  <rect
                    x={cx + colW * 0.52}
                    y={yPlan}
                    width={Math.max(4, colW * 0.28)}
                    height={Math.max(1, baseY - yPlan)}
                    rx={1}
                    fill="#2cc6d6"
                  />
                  <text
                    x={cx + colW * 0.5}
                    y={h - 6}
                    textAnchor="middle"
                    fill={isFocus ? '#66d243' : '#7c8594'}
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {pt.month}
                  </text>
                </g>
              );
            })}
            <polyline fill="none" stroke="#1d9bf0" strokeWidth="1.5" points={linePts} />
            {em.monthlySales.map((pt, idx) => (
              <circle
                key={`dot-${pt.month}`}
                cx={padL + idx * colW + colW * 0.5}
                cy={yFor(pt.prevYearK)}
                r={idx === selMonthIdx ? 3.2 : 2.3}
                fill={idx === selMonthIdx ? '#66d243' : '#1d9bf0'}
              />
            ))}
          </svg>
        );
      };

      const renderLiquidityChart = (compact: boolean) => {
        const w = 430;
        const h = compact ? 112 : 196;
        const padL = 34;
        const padR = 10;
        const padT = 8;
        const padB = 20;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const colW = plotW / em.monthlyLiquidity.length;
        const yFor = (k: number) => {
          const clamped = Math.max(-10, Math.min(35, k));
          return padT + ((35 - clamped) / 45) * plotH;
        };
        const zeroY = yFor(0);
        const linePts = em.monthlyLiquidity
          .map((pt, idx) => `${(padL + idx * colW + colW * 0.5).toFixed(1)},${yFor(pt.netAmountK).toFixed(1)}`)
          .join(' ');

        return (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="min-h-0 w-full flex-1"
            role="img"
            aria-label="Monthly liquidity cash in vs cash out and net amount"
          >
            {[30, 20, 10, 0, -10].map((tick) => {
              const yy = yFor(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={yy}
                    x2={w - padR}
                    y2={yy}
                    stroke={tick === 0 ? '#32394e' : '#1f2433'}
                    strokeWidth="0.8"
                  />
                  <text
                    x={padL - 4}
                    y={yy + 3}
                    textAnchor="end"
                    fill="#7c8594"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    {tick}k
                  </text>
                </g>
              );
            })}
            {em.monthlyLiquidity.map((pt, idx) => {
              const cx = padL + idx * colW;
              const isFocus = idx === selMonthIdx;
              const yOut = yFor(pt.cashOutK);
              const yIn = yFor(pt.cashInK);
              return (
                <g key={pt.month}>
                  {isFocus && (
                    <rect
                      x={cx + 1}
                      y={padT}
                      width={colW - 2}
                      height={plotH}
                      rx={2}
                      fill="rgba(44, 198, 214, 0.1)"
                      stroke="rgba(44, 198, 214, 0.45)"
                      strokeWidth="0.8"
                    />
                  )}
                  <rect
                    x={cx + colW * 0.24}
                    y={yIn}
                    width={Math.max(6, colW * 0.5)}
                    height={Math.max(1, zeroY - yIn)}
                    rx={1}
                    fill="#66d243"
                  />
                  <rect
                    x={cx + colW * 0.24}
                    y={yOut}
                    width={Math.max(6, colW * 0.5)}
                    height={Math.max(1, zeroY - yOut)}
                    rx={1}
                    fill="#2cc6d6"
                    opacity={0.92}
                  />
                  <text
                    x={cx + colW * 0.5}
                    y={h - 5}
                    textAnchor="middle"
                    fill={isFocus ? '#2cc6d6' : '#7c8594'}
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {pt.month}
                  </text>
                </g>
              );
            })}
            <polyline fill="none" stroke="#1d9bf0" strokeWidth="1.5" points={linePts} />
            {em.monthlyLiquidity.map((pt, idx) => (
              <circle
                key={`liq-${pt.month}`}
                cx={padL + idx * colW + colW * 0.5}
                cy={yFor(pt.netAmountK)}
                r={idx === selMonthIdx ? 3.2 : 2.3}
                fill={idx === selMonthIdx ? '#66d243' : '#1d9bf0'}
              />
            ))}
          </svg>
        );
      };

      // 01/08: Dynamic Enterprise Project Management ERP Dashboard (Concept -> Production -> Registrar -> Market -> Data-Bank + 6-Panel KPIs)
      if (tid === 'erp-dashboard') {
        return (
          <div
            data-testid="vault-erp-view"
            className="flex h-full w-full flex-col gap-1 overflow-hidden rounded-lg border border-[#1f2433] bg-[#0b0e17] p-1"
          >
            {/* Enterprise Automation Lifecycle Strip: Concept -> Production -> Registrar -> Market -> Data-Bank */}
            <div className="flex shrink-0 items-center justify-between rounded-md border border-[#1f2433] bg-[#10121a] px-2.5 py-1 font-mono text-[9px]">
              <span className="font-semibold tracking-wider text-slate-300">
                ERP ENTERPRISE PIPELINE
              </span>
              <div className="flex items-center gap-1.5">
                {agent.cmsMetrics.erpFlowBreakdown.map((st, idx) => (
                  <React.Fragment key={st.stage}>
                    <span
                      className="rounded px-1.5 py-0.5 font-semibold tabular-nums"
                      style={{
                        color: st.colorHex,
                        backgroundColor: `${st.colorHex}1C`,
                      }}
                    >
                      {st.stage.toUpperCase()} ({st.count})
                    </span>
                    {idx < agent.cmsMetrics.erpFlowBreakdown.length - 1 && (
                      <span className="text-slate-600">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <span className="text-[#10B981] tabular-nums">
                {agent.cmsMetrics.publishedCount}/{agent.cmsMetrics.totalRecords} IN DATA-BANK
              </span>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-px overflow-hidden rounded-md bg-[#1f2433]">
              {renderHealthPanel(focusPanelIdx === 0)}
              {renderTasksDonutPanel(focusPanelIdx === 1)}
              {renderProgressPanel(focusPanelIdx === 2)}
              {renderTimePanel(focusPanelIdx === 3)}
              {renderCostPanel(focusPanelIdx === 4)}
              {renderWorkloadPanel(focusPanelIdx === 5)}
            </div>
          </div>
        );
      }

      // 02/08: Blended General Phase Progress + Gross Sales Velocity
      if (tid === 'erp-sales') {
        const ytdActual = em.monthlySales.reduce((s, p) => s + p.actualK, 0);
        const ytdPlan = em.monthlySales.reduce((s, p) => s + p.plannedK, 0);
        return (
          <div
            data-testid="vault-erp-view"
            className="grid h-full w-full grid-cols-12 gap-px overflow-hidden rounded-lg border border-[#1f2433] bg-[#1f2433]"
          >
            <div className="col-span-5 flex flex-col justify-between bg-[#10121a]">
              {renderProgressPanel(false)}
            </div>
            <div className="col-span-7 flex flex-col justify-between bg-[#10121a] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">
                  Revenue & Procurement Velocity
                </span>
                <div className="flex items-center gap-3 text-[10.5px] text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#66d243]" />
                    Actual (${selSales?.actualK}k)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2cc6d6]" />
                    Planned (${selSales?.plannedK}k)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1d9bf0]" />
                    Prior
                  </span>
                </div>
              </div>
              {renderGrossSalesChart(false)}
              <div className="flex items-center justify-between border-t border-[#1f2433] pt-2 font-mono text-[10px] text-slate-400 tabular-nums">
                <span>
                  Focus <strong className="text-[#66d243]">{selSales?.month}</strong> · YTD ${ytdActual}k / ${ytdPlan}k
                </span>
                <span>
                  Scenario <strong className="text-[#2cc6d6]">{em.scenario}</strong>
                </span>
              </div>
            </div>
          </div>
        );
      }

      // 03/08: Blended Time Variance + Liquidity Cash Flow
      if (tid === 'erp-liquidity') {
        return (
          <div
            data-testid="vault-erp-view"
            className="grid h-full w-full grid-cols-12 gap-px overflow-hidden rounded-lg border border-[#1f2433] bg-[#1f2433]"
          >
            <div className="col-span-5 flex flex-col justify-between bg-[#10121a]">
              {renderTimePanel(false)}
            </div>
            <div className="col-span-7 flex flex-col justify-between bg-[#10121a] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">
                  Liquidity & Working Capital
                </span>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="text-slate-200">
                    Bank <strong className="text-[#66d243]">${Math.round(em.totalBankBalanceUsd / 1000)}K</strong>
                  </span>
                  <span className="text-slate-200">
                    Capital <strong className="text-[#2cc6d6]">${Math.round(em.workingCapitalUsd / 1000)}K</strong>
                  </span>
                </div>
              </div>
              {renderLiquidityChart(false)}
              <div className="flex items-center justify-between border-t border-[#1f2433] pt-2 font-mono text-[10px] text-slate-400 tabular-nums">
                <span>
                  {selLiq?.month} In/Out: <strong className="text-[#66d243]">${selLiq?.cashInK}k</strong> /{' '}
                  <strong className="text-[#2cc6d6]">${selLiq?.cashOutK}k</strong>
                </span>
                <span>
                  Schedule: <strong className="text-[#66d243]">{em.healthSummary.timeText}</strong>
                </span>
              </div>
            </div>
          </div>
        );
      }

      // 04/08: Blended Cost Comparison + Account Classes Ledger
      if (tid === 'erp-income') {
        return (
          <div
            data-testid="vault-erp-view"
            className="grid h-full w-full grid-cols-12 gap-px overflow-hidden rounded-lg border border-[#1f2433] bg-[#1f2433]"
          >
            <div className="col-span-5 flex flex-col justify-between bg-[#10121a]">
              {renderCostPanel(false)}
            </div>
            <div className="col-span-7 flex flex-col justify-between bg-[#10121a] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight text-slate-100">
                  Cost & Account Classes Ledger
                </span>
                <span className="font-mono text-[10.5px] text-[#66d243] tabular-nums">
                  {em.healthSummary.costText}
                </span>
              </div>

              <div className="my-2 flex-1 overflow-hidden rounded border border-[#1f2433] bg-[#0c0e15]">
                <table className="h-full w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1f2433] text-[10.5px] font-semibold text-slate-300">
                      <th className="px-3.5 py-2">Account classes</th>
                      <th className="border-l border-[#1f2433] px-3.5 py-2 text-center">FYID</th>
                      <th className="border-l border-[#1f2433] px-3.5 py-2 text-center">Prior year</th>
                      <th className="border-l border-[#1f2433] px-3.5 py-2 text-right">Variance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {em.incomeExpenses.map((row, rIdx) => {
                      const delta = row.fyidK - row.prevYearK;
                      const isRowFocus = rIdx === agent.selectedIncomeRowIdx;
                      return (
                        <tr
                          key={row.accountClass}
                          className={`border-b border-[#1f2433]/80 last:border-b-0 ${
                            isRowFocus ? 'bg-[#171b29]' : ''
                          }`}
                        >
                          <td className="px-3.5 py-2 font-medium text-slate-100">{row.accountClass}</td>
                          <td className="border-l border-[#1f2433]/80 px-3.5 py-2 text-center font-mono text-slate-100 tabular-nums">
                            ${row.fyidK}k
                          </td>
                          <td className="border-l border-[#1f2433]/80 px-3.5 py-2 text-center font-mono text-slate-400 tabular-nums">
                            ${row.prevYearK}k
                          </td>
                          <td
                            className={`border-l border-[#1f2433]/80 px-3.5 py-2 text-right font-mono tabular-nums ${
                              delta >= 0 ? 'text-[#66d243]' : 'text-[#ef4444]'
                            }`}
                          >
                            {delta >= 0 ? '+' : ''}
                            ${delta}k
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                <span>
                  Focus: <strong className="text-slate-200">{selIncomeRow?.accountClass}</strong> (${selIncomeRow?.fyidK}k)
                </span>
                <span>
                  Margins: <strong className="text-[#66d243]">{em.crossProfitMarginPct}% Gross</strong> ·{' '}
                  <strong className="text-[#2cc6d6]">{em.netProfitMarginPct}% Net</strong>
                </span>
              </div>
            </div>
          </div>
        );
      }

      // 05/08 (erp-projects), 06/08 (erp-budget), 07/08 (erp-risks), 08/08 (erp-velocity):
      // Blended Project Management widgets on the left + live wired Project/Budget/Risk/Audit inspector on the right
      return (
        <div
          data-testid="vault-erp-view"
          className="grid h-full w-full grid-cols-12 gap-px overflow-hidden rounded-lg border border-[#1f2433] bg-[#1f2433]"
        >
          <div className="col-span-5 flex flex-col justify-between bg-[#10121a]">
            {tid === 'erp-budget'
              ? renderWorkloadPanel(false)
              : tid === 'erp-risks'
                ? renderHealthPanel(false)
                : renderTasksDonutPanel(false)}
          </div>

          <div className="col-span-7 flex flex-col justify-between bg-[#10121a] px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium tracking-tight text-slate-100">
                {tool.name}
              </span>
              <span className="font-mono text-[10.5px] text-[#2cc6d6] tabular-nums">
                {agent.erpPhaseFilter} · ${em.totalPortfolioSpentUsd.toLocaleString()} / $
                {em.totalPortfolioBudgetUsd.toLocaleString()}
              </span>
            </div>

            <div className="my-2 grid grid-cols-2 gap-2">
              {agent.filteredErpProjects.slice(0, 4).map((p, idx) => {
                const isSelected = idx === agent.selectedErpIndex;
                const phaseColor =
                  p.phase === 'Blocked'
                    ? '#ef4444'
                    : p.phase === 'Done'
                      ? '#66d243'
                      : p.phase === 'In Progress'
                        ? '#2cc6d6'
                        : '#7c8594';
                return (
                  <div
                    key={p.id}
                    className={`rounded border px-3 py-2 ${
                      isSelected
                        ? 'border-[#66d243]/80 bg-[#161925]'
                        : 'border-[#1f2433] bg-[#0c0e15]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[9.5px]">
                      <span className="text-slate-400 tabular-nums">
                        {p.code} · {p.owner}
                      </span>
                      <span className="uppercase" style={{ color: phaseColor }}>
                        {p.phase}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] font-medium text-slate-100">
                      {p.title}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-[1px] bg-[#1f2433]">
                        <div
                          className="h-full"
                          style={{ width: `${p.progressPct}%`, backgroundColor: phaseColor }}
                        />
                      </div>
                      <span className="font-mono text-[9.5px] text-slate-300 tabular-nums">
                        {p.progressPct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {sel ? (
              <div className="flex flex-col gap-2 rounded border border-[#1f2433] bg-[#0c0e15] p-3">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#66d243]">
                    {sel.code} · {sel.vendorPo}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    DUE {sel.deadline} · ALLOC {sel.allocationPct}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div className="rounded border border-[#1f2433] bg-[#10121a] px-2.5 py-1.5">
                    <div className="text-[8.5px] uppercase text-[#7c8594]">Actual Spend</div>
                    <div className="mt-0.5 font-semibold text-[#66d243] tabular-nums">
                      ${sel.spentUsd.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded border border-[#1f2433] bg-[#10121a] px-2.5 py-1.5">
                    <div className="text-[8.5px] uppercase text-[#7c8594]">Remaining</div>
                    <div className="mt-0.5 font-semibold text-[#2cc6d6] tabular-nums">
                      ${Math.max(0, sel.budgetUsd - sel.spentUsd).toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded border border-[#1f2433] bg-[#10121a] px-2.5 py-1.5">
                    <div className="text-[8.5px] uppercase text-[#7c8594]">Budget</div>
                    <div className="mt-0.5 font-semibold text-[#1d9bf0] tabular-nums">
                      ${sel.budgetUsd.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-300">
                  <strong className="font-mono text-[10px] uppercase text-slate-400">
                    {tid === 'erp-risks' ? 'Gate / Risk:' : 'Milestone:'}
                  </strong>{' '}
                  {tid === 'erp-risks' ? sel.riskNote : sel.milestoneNote}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
                Open Settings to add or edit an ERP project.
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#1f2433] pt-2 font-mono text-[10px] text-slate-400 tabular-nums">
              <span>
                Contracts: <strong className="text-[#66d243]">100%</strong> · CRM Team:{' '}
                <strong className="text-[#2cc6d6]">{agent.crmContacts.length} linked</strong>
              </span>
              <span className={blockedCount > 0 ? 'text-[#ef4444]' : 'text-[#66d243]'}>
                {blockedCount} BLOCKED · {agent.vault.length} CRYPT PROOFS
              </span>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 4D. REGISTRAR WORKBENCH (Left Knob 04 — 5 Right-Knob Tools)
    //     100% Read-Only CRT Chassis + Live Signal Monitor Oscilloscope
    // ------------------------------------------------------------------------
    if (tid.startsWith('reg-') || tid.startsWith('host-')) {
      const domains = agent.registrarDomains;
      const selDom = agent.selectedRegistrarDomain ?? domains[0];
      const selHolo = agent.selectedHolo ?? agent.stagedHolos[0];
      const routing = agent.registrarRouting;
      const isRedZone = tid === 'reg-tombstones' || Boolean(agent.pendingRevocation);
      const isTrustAlert = tid === 'reg-routing' && !routing.localCaTrusted;
      const accentHex =
        isRedZone || isTrustAlert
          ? '#ef4444'
          : tid === 'reg-contract'
            ? '#f59e0b'
            : tid === 'reg-deploy'
              ? '#10b981'
              : '#06b6d4';

      const subtitleByTool: Record<string, string> = {
        'reg-domains': 'ACTIVE DOMAINS MODE — TOPOLOGICAL REAL ESTATE & κ-LABELS',
        'reg-contract': 'CONTRACT EDITOR MODE — DOMAIN.AV MANIFEST WIRING & GEARS',
        'reg-routing': 'DNS & TLS ROUTING MODE — PRIME-SERVER & LOCAL ROOT CA',
        'reg-tombstones': 'TOMBSTONES & REVOCATION MODE — RED ZONE',
        'reg-deploy': 'ARTIFACT DEPLOYMENT MODE — .HOLO LOADING DOCK & PWEH',
      };
      const workbenchSubtitle =
        subtitleByTool[tid] ?? 'SOVEREIGN .AV DOMAIN CONTRACTS & LOCAL RESOLVER';

      const systemStatusLabel = agent.pendingRevocation
        ? 'ED25519 INTERLOCK'
        : tid === 'reg-tombstones'
          ? 'LOCKDOWN'
          : !routing.localCaTrusted
            ? 'CA TRUST DRIFT'
            : 'SOVEREIGN';

      // Build live SVG waveform path for the Right-Panel Oscilloscope
      const buildOscilloscopeWaveform = (): {
        title: string;
        centerPrimary: string;
        centerSecondary: string;
        ampLabel: string;
        freqLabel: string;
        statusTitle: string;
        statusDetail: string;
        wavePath: string;
        strokeHex: string;
      } => {
        if (tid === 'reg-tombstones') {
          // Red Zone ECG-style 410 Gone spike waveform matching reference image
          const pts =
            'M 6,54 L 38,54 L 44,47 L 50,58 L 57,16 L 63,89 L 69,36 L 75,62 L 81,54 L 178,54 L 184,47 L 190,58 L 197,18 L 203,88 L 209,37 L 215,62 L 221,54 L 254,54';
          return {
            title: 'REVOCATION SIGNAL MONITOR',
            centerPrimary: '410 Gone',
            centerSecondary: selDom?.suspended503
              ? `503 SUSPENDED · ${selDom.domain}`
              : `${agent.retractedArtifacts.length} RETRACTED · TOMBSTONE PROOF`,
            ampLabel: 'AMPLITUDE: -42.7 dB',
            freqLabel: 'FREQUENCY: 410 Hz',
            statusTitle: 'REVOKE STATUS',
            statusDetail: agent.pendingRevocation
              ? 'AWAITING ED25519 SIGNATURE CONFIRMATION'
              : selDom?.suspended503
                ? `${selDom.domain.toUpperCase()} TEMPORARILY SUSPENDED (503)`
                : 'ALL ARTIFACTS TERMINATED',
            wavePath: pts,
            strokeHex: '#ef4444',
          };
        }

        if (tid === 'reg-contract') {
          // High-harmonic cryptographic ed25519 signature wave
          const sigSeed = selDom?.ed25519Signature.charCodeAt(0) ?? 55;
          const coords: string[] = [];
          for (let i = 0; i <= 48; i++) {
            const x = 6 + (i / 48) * 248;
            const phase = i * 0.48 + (sigSeed % 7) * 0.6;
            const env = Math.sin((i / 48) * Math.PI);
            const y =
              54 +
              Math.sin(phase) * 22 * env +
              Math.cos(phase * 2.7) * 11 * env;
            coords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
          }
          return {
            title: 'AUTHORITY SIGNATURE MONITOR',
            centerPrimary: `ed25519:${selDom?.ed25519Signature.slice(0, 16) ?? '7a4e91c3b82d4019'}…`,
            centerSecondary: `MODE: ${selDom?.contractMode ?? 'IMMUTABLE'} · ${selDom?.kappaLabel ?? 'κ-01'}`,
            ampLabel: 'KEY: ED25519-VAULT',
            freqLabel: `MODE: ${selDom?.contractMode ?? 'IMMUTABLE'}`,
            statusTitle: 'CONTRACT GEAR INTERLOCK',
            statusDetail: `BTN 1: IMMUTABLE · BTN 2: HEAD-POINTER · BTN 3: PWEH-DAG`,
            wavePath: coords.join(' '),
            strokeHex: '#f59e0b',
          };
        }

        if (tid === 'reg-routing') {
          // TLS 1.3 Handshake packet-burst train
          const coords: string[] = [];
          for (let i = 0; i <= 52; i++) {
            const x = 6 + (i / 52) * 248;
            const packetWindow =
              (i >= 6 && i <= 14) || (i >= 21 && i <= 31) || (i >= 38 && i <= 46);
            const y = packetWindow
              ? 54 + (i % 2 === 0 ? -24 : 24) * (routing.localCaTrusted ? 1 : 0.45)
              : 54 + Math.sin(i * 0.4) * 3;
            coords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
          }
          return {
            title: 'TLS 1.3 HANDSHAKE MONITOR',
            centerPrimary: routing.localCaTrusted
              ? `TLS 1.3 · ${routing.tlsHandshakeMs.toFixed(1)} ms`
              : 'CA TRUST LOST · RE-SYNC',
            centerSecondary: `${routing.resolverPath} → ${routing.primeServerEndpoint}`,
            ampLabel: `CIPHER: X25519/ED25519`,
            freqLabel: `CA: ${routing.localCaTrusted ? 'TRUSTED' : 'UNTRUSTED'}`,
            statusTitle: 'OS RESOLVER & TRUST STORE',
            statusDetail: routing.localCaTrusted
              ? 'LOCAL ROOT CA & /ETC/RESOLVER/AV VERIFIED'
              : 'WARNING: OS LOST CA TRUST — PRESS LOOP (BTN 6)',
            wavePath: coords.join(' '),
            strokeHex: routing.localCaTrusted ? '#06b6d4' : '#ef4444',
          };
        }

        if (tid === 'reg-deploy') {
          // PWEH witness state-transition wave scaled by Left Dimmer Parent Hash Depth
          const depth = agent.registrarLiveParentDepth;
          const coords: string[] = [];
          for (let i = 0; i <= 50; i++) {
            const x = 6 + (i / 50) * 248;
            const freq = 0.25 + (depth / 32) * 0.65;
            const y =
              54 +
              Math.sin(i * freq) * 23 * Math.sin((i / 50) * Math.PI) +
              Math.cos(i * 0.9) * 7;
            coords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
          }
          return {
            title: 'PWEH WITNESS GENERATOR',
            centerPrimary: `Witness Depth: ${depth} Blocks`,
            centerSecondary: selHolo
              ? `${selHolo.fileName} · ${selDom?.pwehWitnessHash.slice(0, 22) ?? 'pweh:4b2277'}`
              : 'pweh::8f3c...e912',
            ampLabel: `AV.LOCK: ${selDom?.avLockHash.slice(0, 12) ?? 'e3b0c44298fc'}…`,
            freqLabel: `FLUSHED: ${routing.dnsCacheFlushedAt.slice(11, 19)}`,
            statusTitle: 'LOADING DOCK STATUS',
            statusDetail: `READY TO PUBLISH TO ${selDom?.domain.toUpperCase() ?? 'MYAPP.AV'}`,
            wavePath: coords.join(' '),
            strokeHex: '#10b981',
          };
        }

        // Default: reg-domains (Active Domains heartbeat)
        const coords: string[] = [];
        for (let i = 0; i <= 48; i++) {
          const x = 6 + (i / 48) * 248;
          const beat =
            i === 12 || i === 28 || i === 40
              ? -28
              : i === 13 || i === 29 || i === 41
                ? 26
                : Math.sin(i * 0.36) * 8;
          const y = 54 + beat;
          coords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
        }
        return {
          title: 'DOMAIN HEARTBEAT MONITOR',
          centerPrimary: 'Requests: 42 | Local TLS: Valid | Proof Layer: Active',
          centerSecondary: `TTL: ${agent.registrarLiveCacheTtlSec}s · Bot-Budget: ${agent.registrarLiveBotBudget}/m`,
          ampLabel: `DOMAINS: ${domains.length} .AV`,
          freqLabel: `REQ/MIN: ${selDom?.requestsPerMin ?? 42}/m`,
          statusTitle: 'LOCAL RESOLVER STATUS',
          statusDetail: `ACTIVE FOCUS: ${selDom?.domain.toUpperCase()} (${selDom?.kappaLabel})`,
          wavePath: coords.join(' '),
          strokeHex: '#06b6d4',
        };
      };

      const osc = buildOscilloscopeWaveform();

      const modeBadgeStyle = (mode: string, suspended?: boolean) => {
        if (suspended) {
          return 'border-amber-500/70 bg-amber-950/60 text-amber-300';
        }
        switch (mode) {
          case 'IMMUTABLE':
            return 'border-cyan-500/70 bg-cyan-950/50 text-cyan-200';
          case 'HEAD-POINTER':
            return 'border-emerald-500/70 bg-emerald-950/50 text-emerald-200';
          case 'PWEH-DAG':
            return 'border-amber-500/70 bg-amber-950/50 text-amber-200';
          case 'TOMBSTONE':
          default:
            return 'border-red-500/80 bg-red-950/60 text-red-300';
        }
      };

      // Render left main canvas per Right-Knob tool
      const renderRegistrarMainCanvas = () => {
        // 1. ACTIVE DOMAINS (Right Knob position 1)
        if (tid === 'reg-domains') {
          return (
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-1.5">
                <div className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-slate-100 uppercase">
                    TOPOLOGICAL .AV REAL ESTATE ({domains.length} DOMAINS)
                  </span>
                </div>
                <span className="font-mono text-[9.5px] text-cyan-300 tabular-nums">
                  DIM-A TTL: {agent.registrarLiveCacheTtlSec}s · DIM-B BOT-BUDGET:{' '}
                  {agent.registrarLiveBotBudget}/m
                </span>
              </div>

              <div className="my-1.5 grid flex-1 grid-cols-2 gap-2 overflow-hidden">
                {domains.map((dom, idx) => {
                  const isFocused = idx === agent.selectedRegistrarDomainIdx;
                  return (
                    <div
                      key={dom.id}
                      data-testid={`registrar-domain-card-${dom.domain}`}
                      className={`flex flex-col justify-between rounded border px-2.5 py-2 transition-all ${
                        isFocused
                          ? 'border-cyan-400/90 bg-[#121927] shadow-[0_0_16px_rgba(6,182,212,0.22)]'
                          : 'border-[#252b3b] bg-[#0b0e16]/90'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              dom.contractMode === 'TOMBSTONE'
                                ? 'bg-red-500'
                                : dom.suspended503
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                            }`}
                          />
                          <span className="truncate font-mono text-xs font-bold text-white">
                            {dom.domain}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${modeBadgeStyle(
                            dom.contractMode,
                            dom.suspended503,
                          )}`}
                        >
                          {dom.suspended503 ? '503 SUSPENDED' : dom.contractMode}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between font-mono text-[9.5px]">
                        <span className="text-cyan-300">{dom.kappaLabel}</span>
                        <span className="text-slate-400 tabular-nums">
                          .holo: <strong className="text-slate-200">{dom.proofStatus}</strong>
                        </span>
                      </div>

                      <div className="mt-1 grid grid-cols-3 gap-1 rounded border border-slate-800/90 bg-[#070a10] px-1.5 py-1 font-mono text-[8.5px] text-slate-300 tabular-nums">
                        <div>
                          <span className="text-slate-500">REQ/M:</span> {dom.requestsPerMin}
                        </div>
                        <div>
                          <span className="text-slate-500">TTL:</span>{' '}
                          {isFocused ? agent.registrarLiveCacheTtlSec : dom.cacheTtlSec}s
                        </div>
                        <div>
                          <span className="text-slate-500">BOT:</span>{' '}
                          {isFocused ? agent.registrarLiveBotBudget : dom.botBudgetLimit}/m
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/90 pt-1 font-mono text-[9.5px] text-slate-400 tabular-nums">
                <span>
                  ◄/► FOCUS: <strong className="text-white">{selDom?.domain}</strong> ({selDom?.activeHoloName})
                </span>
                <span className="text-cyan-300">
                  SCROLL: {agent.registrarScrollPct}% · ZOOM: {Math.round(agent.registrarZoomScale * 100)}%
                </span>
              </div>
            </div>
          );
        }

        // 2. CONTRACT EDITOR (Right Knob position 2)
        if (tid === 'reg-contract') {
          const modes: Array<{
            btn: string;
            mode: 'IMMUTABLE' | 'HEAD-POINTER' | 'PWEH-DAG';
            desc: string;
          }> = [
            {
              btn: 'BTN 1',
              mode: 'IMMUTABLE',
              desc: 'Permanent state lock · Zero mutation allowed',
            },
            {
              btn: 'BTN 2',
              mode: 'HEAD-POINTER',
              desc: 'Mutable signed pointer · Serves latest .holo',
            },
            {
              btn: 'BTN 3',
              mode: 'PWEH-DAG',
              desc: 'Requires continuous PWEH DAG history proof',
            },
          ];
          return (
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-1.5">
                <div className="flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-amber-400" />
                  <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-slate-100 uppercase">
                    DOMAIN.AV MANIFEST WIRING BOARD — {selDom?.domain}
                  </span>
                </div>
                <span className="font-mono text-[9.5px] text-amber-300">
                  GEAR: {selDom?.contractMode}
                </span>
              </div>

              {/* Physical Mode Gear Indicators mapped to Buttons 1, 2, 3 */}
              <div className="my-1.5 grid grid-cols-3 gap-2">
                {modes.map((g) => {
                  const active = selDom?.contractMode === g.mode;
                  return (
                    <div
                      key={g.mode}
                      className={`rounded border px-2.5 py-1.5 ${
                        active
                          ? 'border-amber-400/90 bg-amber-950/35 shadow-[0_0_14px_rgba(245,158,11,0.22)]'
                          : 'border-[#252b3b] bg-[#0b0e16]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[9px]">
                        <span className="text-amber-400 font-bold">{g.btn}</span>
                        <span
                          className={
                            active ? 'text-emerald-300 font-bold' : 'text-slate-500'
                          }
                        >
                          {active ? 'ENGAGED' : 'STANDBY'}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] font-bold text-white">
                        {g.mode}
                      </div>
                      <div className="mt-0.5 truncate text-[9px] text-slate-400">{g.desc}</div>
                    </div>
                  );
                })}
              </div>

              {/* Schema Wiring Board */}
              <div className="flex-1 rounded border border-[#252b3b] bg-[#080b11] p-2.5 font-mono text-[10px]">
                <div className="flex items-center justify-between text-[9px] text-slate-400 uppercase">
                  <span>SCHEMA MANIFEST: {selDom?.domain}/domain.av</span>
                  <span className="text-amber-300">
                    AV.LOCK: {selDom?.avLockHash.slice(0, 16)}…
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                  <div className="flex items-center justify-between border-b border-slate-800/80 py-0.5">
                    <span className="text-slate-400">authority_key</span>
                    <span className="truncate pl-2 text-slate-100">{selDom?.authorityKeyPub}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800/80 py-0.5">
                    <span className="text-slate-400">contract_mode</span>
                    <span className="font-bold text-amber-300">{selDom?.contractMode}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800/80 py-0.5">
                    <span className="text-slate-400">kappa_label</span>
                    <span className="text-cyan-300">{selDom?.kappaLabel}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800/80 py-0.5">
                    <span className="text-slate-400">active_holo</span>
                    <span className="text-emerald-300">{selDom?.activeHoloName}</span>
                  </div>
                  <div className="col-span-2 flex items-center justify-between pt-0.5">
                    <span className="text-slate-400">ed25519_sig</span>
                    <span className="truncate pl-2 text-amber-200">{selDom?.ed25519Signature}</span>
                  </div>
                </div>
              </div>

              <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                <span>BTN 1/2/3: SHIFT CONTRACT MODE GEARS</span>
                <span className="text-amber-300">BTN 4 (RECORD): RE-SIGN ED25519</span>
              </div>
            </div>
          );
        }

        // 3. DNS & TLS ROUTING (Right Knob position 3)
        if (tid === 'reg-routing') {
          return (
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-1.5">
                <div className="flex items-center gap-2">
                  <Server className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-slate-100 uppercase">
                    DNS & TLS PLUMBING — {selDom?.domain}
                  </span>
                </div>
                <span
                  className={`font-mono text-[9.5px] font-bold ${
                    routing.localCaTrusted ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {routing.localCaTrusted
                    ? 'OS TRUST STORE: SYNCED'
                    : 'OS TRUST LOST — BTN 6 BLINKING RED'}
                </span>
              </div>

              {/* 3-Stage Topological Plumbing Pipeline */}
              <div className="my-1.5 grid grid-cols-3 gap-2">
                <div className="rounded border border-cyan-500/40 bg-[#0b101b] p-2">
                  <div className="font-mono text-[8.5px] text-cyan-400 uppercase">
                    STAGE 1 · OS DNS RESOLVER
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-white">
                    {routing.resolverPath}
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] text-slate-300">
                    nameserver 127.0.0.1:5353
                  </div>
                  <div className="mt-1 font-mono text-[8.5px] text-emerald-400">
                    ● .AV TLD INTERCEPT ACTIVE
                  </div>
                </div>

                <div className="rounded border border-cyan-500/40 bg-[#0b101b] p-2">
                  <div className="font-mono text-[8.5px] text-cyan-400 uppercase">
                    STAGE 2 · SOVEREIGN HOST
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-white">
                    {routing.primeServerEndpoint}
                  </div>
                  <div className="mt-1 truncate font-mono text-[9.5px] text-slate-300">
                    https://{selDom?.domain} → {selDom?.activeHoloName}
                  </div>
                  <div className="mt-1 font-mono text-[8.5px] text-cyan-300">
                    ● PWEH VERIFIER MIDDLEWARE
                  </div>
                </div>

                <div
                  className={`rounded border p-2 ${
                    routing.localCaTrusted
                      ? 'border-emerald-500/50 bg-[#0b101b]'
                      : 'border-red-500/80 bg-red-950/30'
                  }`}
                >
                  <div className="font-mono text-[8.5px] text-emerald-400 uppercase">
                    STAGE 3 · LOCAL ROOT CA
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-bold text-white">
                    {routing.localCaName}
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] text-slate-300">
                    SN: {routing.localCaSerial}
                  </div>
                  <div
                    className={`mt-1 font-mono text-[8.5px] font-bold ${
                      routing.localCaTrusted ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    ● {routing.localCaTrusted ? 'LEAF SAN ISSUED (*.av)' : 'CA UNTRUSTED'}
                  </div>
                </div>
              </div>

              <div className="rounded border border-[#252b3b] bg-[#080b11] px-3 py-2 font-mono text-[10px]">
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    SCRIPT: <strong className="text-cyan-300">npm run trust</strong>
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    LAST SYNC: {routing.lastTrustSyncAt}
                  </span>
                </div>
                <div className="mt-1 text-[9.5px] text-slate-400">
                  Verifies <span className="text-slate-200">/etc/resolver/av</span> mapping and
                  bind-mounts Local Root CA into the host OS certificate trust store.
                </div>
              </div>

              <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                <span>◄/► SELECT .AV ROUTE ({selDom?.domain})</span>
                <span className="text-cyan-300">BTN 6 (LOOP): RE-RUN NPM RUN TRUST</span>
              </div>
            </div>
          );
        }

        // 4. TOMBSTONES & REVOCATION — RED ZONE (Right Knob position 4 — matches reference image)
        if (tid === 'reg-tombstones') {
          return (
            <div className="flex h-full flex-col justify-between rounded border border-red-500/70 bg-[#140709]/90 p-2.5 shadow-[inset_0_0_28px_rgba(239,68,68,0.22)]">
              <div className="flex items-center justify-between border-b border-red-900/70 pb-1.5">
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-red-400" />
                  <span className="font-mono text-xs font-bold tracking-[0.14em] text-slate-100 uppercase">
                    RETRACTED ARTIFACTS LOG
                  </span>
                </div>
                <span className="font-mono text-[9.5px] text-red-300">
                  TARGET: <strong className="text-white">{selDom?.domain}</strong> (
                  {selDom?.suspended503 ? '503 SUSPENDED' : selDom?.contractMode})
                </span>
              </div>

              <div className="my-1 flex-1 overflow-hidden">
                <table className="w-full border-collapse text-left font-mono text-[10px]">
                  <thead>
                    <tr className="border-b border-red-950/90 text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="py-1 pr-2">ARTIFACT ID</th>
                      <th className="px-2 py-1">DOMAIN CONTRACT</th>
                      <th className="px-2 py-1">RETRACTED</th>
                      <th className="px-2 py-1">REASON</th>
                      <th className="py-1 pl-2 text-right">STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agent.retractedArtifacts.slice(0, 5).map((item, idx) => {
                      const isRowFocus = idx === agent.selectedRetractedIdx;
                      return (
                        <tr
                          key={item.id}
                          className={`border-b border-red-950/60 last:border-b-0 ${
                            isRowFocus ? 'bg-red-950/45' : ''
                          }`}
                        >
                          <td className="py-1.5 pr-2 font-bold text-slate-100 tabular-nums">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="inline-block h-2.5 w-2 rounded-t-full border border-red-400/80 bg-red-950" />
                              {item.artifactId}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 text-slate-200">{item.domainContract}</td>
                          <td className="px-2 py-1.5 text-[9.5px] text-slate-300 tabular-nums">
                            {item.retractedAt}
                          </td>
                          <td className="px-2 py-1.5 text-red-400">{item.reason}</td>
                          <td className="py-1.5 pl-2 text-right">
                            <span className="inline-block rounded border border-red-500/70 bg-red-950/80 px-2 py-0.5 font-mono text-[9.5px] font-bold text-red-300">
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-red-900/70 pt-1 font-mono text-[9.5px] tracking-wider text-slate-300 uppercase">
                <span>
                  {agent.retractedArtifacts.length} ARTIFACTS RETRACTED | ALL RESOURCES RETURN 410 GONE
                </span>
                <span className="text-red-400">TOMBSTONE.AV PROOF ACTIVE</span>
              </div>
            </div>
          );
        }

        // 5. ARTIFACT DEPLOYMENT — LOADING DOCK (Right Knob position 5)
        return (
          <div className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-800/90 pb-1.5">
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-slate-100 uppercase">
                  .HOLO LOADING DOCK — ARTS STUDIO → {selDom?.domain}
                </span>
              </div>
              <span className="font-mono text-[9.5px] text-emerald-300 tabular-nums">
                DIM-A PARENT HASH DEPTH: {agent.registrarLiveParentDepth} BLOCKS
              </span>
            </div>

            <div className="my-1.5 grid flex-1 grid-cols-12 gap-2 overflow-hidden">
              <div className="col-span-7 flex flex-col justify-between space-y-1.5 overflow-hidden">
                {agent.stagedHolos.slice(0, 3).map((holo, idx) => {
                  const isSelected = idx === agent.selectedHoloIdx;
                  return (
                    <div
                      key={holo.id}
                      className={`flex flex-col justify-between rounded border px-2.5 py-1.5 ${
                        isSelected
                          ? 'border-emerald-400/90 bg-emerald-950/30 shadow-[0_0_14px_rgba(16,185,129,0.2)]'
                          : 'border-[#252b3b] bg-[#0b0e16]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10.5px]">
                        <span className="font-bold text-white">{holo.fileName}</span>
                        <span className="text-emerald-300 tabular-nums">{holo.sizeKb} KB</span>
                      </div>
                      <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                        <span>ORIGIN: {holo.studioOrigin}</span>
                        <span className="text-cyan-300">κ: {holo.kappaTarget}</span>
                      </div>
                      <div className="truncate font-mono text-[8.5px] text-slate-400 tabular-nums">
                        PARENT: {holo.parentHash.slice(0, 16)}… · SHA256: {holo.bundleSha256.slice(0, 16)}…
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="col-span-5 flex flex-col justify-between rounded border border-[#252b3b] bg-[#080b11] p-2.5 font-mono text-[9.5px]">
                <div>
                  <div className="text-[8.5px] text-emerald-400 uppercase">
                    ATOMIC AV.LOCK TRANSITION
                  </div>
                  <div className="mt-1 font-bold text-white">{selDom?.domain}</div>
                  <div className="mt-0.5 text-slate-400">
                    MODE: <strong className="text-slate-200">{selDom?.contractMode}</strong>
                  </div>
                </div>

                <div className="space-y-1 border-y border-slate-800 py-1.5 text-[9px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">PARENT DEPTH</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {agent.registrarLiveParentDepth} BLOCKS
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">CURRENT LOCK</span>
                    <span className="text-slate-200">{selDom?.avLockHash.slice(0, 12)}…</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">DNS FLUSHED</span>
                    <span className="text-cyan-300">{routing.dnsCacheFlushedAt.slice(11, 19)}</span>
                  </div>
                </div>

                <div className="text-[8.5px] text-slate-400">
                  BTN 2 (PLAY) updates <span className="text-slate-200">av.lock</span>; BTN 3 (FF)
                  flushes local DNS cache immediately.
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800/90 pt-1 font-mono text-[9.5px] text-slate-400">
              <span>
                STAGED: <strong className="text-white">{selHolo?.fileName}</strong>
              </span>
              <span className="text-emerald-300">
                BTN 2 (PLAY): PUBLISH · BTN 3 (FF): FLUSH DNS
              </span>
            </div>
          </div>
        );
      };

      // Render Lower 3 Read-Only Mechanical Status Bays (matching bottom of reference image)
      const renderBottomHardwareBays = () => {
        if (tid === 'reg-tombstones') {
          return (
            <div className="grid shrink-0 grid-cols-12 gap-2.5">
              {/* Left Bay: REWIND */}
              <div className="col-span-4 flex flex-col justify-between rounded border border-[#2d323e] bg-[#12151d] px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-wider text-slate-200 uppercase">
                  <RefreshCw className="h-3.5 w-3.5 text-slate-300" />
                  <span>REWIND (BTN 1 · ◄)</span>
                </div>
                <div className="text-[8.5px] font-mono tracking-wider text-slate-400 uppercase">
                  SELECT .AV ARTIFACT TARGET
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex-1 truncate rounded border border-slate-700 bg-[#090b10] px-2 py-1 font-mono text-[10px] text-slate-100">
                    {selDom?.domain} ({selDom?.activeHoloName})
                  </div>
                  <div className="flex h-7 w-8 shrink-0 items-center justify-center rounded border border-slate-700 bg-[#1a1f2b] font-mono text-xs text-slate-200">
                    ◄◄
                  </div>
                </div>
              </div>

              {/* Center Bay: RECORD AS KILL SWITCH */}
              <div className="col-span-4 flex flex-col items-center justify-between rounded border border-red-500/80 bg-[#1c090c] px-3 py-2 shadow-[0_0_24px_rgba(239,68,68,0.28)]">
                <div className="flex w-full items-center justify-center gap-2 rounded border-2 border-red-500/90 bg-gradient-to-b from-red-900/80 to-red-950/95 px-3 py-2 shadow-[inset_0_0_14px_rgba(239,68,68,0.45)]">
                  <Power className="h-4 w-4 text-red-200" />
                  <span className="font-mono text-xs font-bold tracking-[0.14em] text-red-100 uppercase">
                    RECORD AS KILL SWITCH
                  </span>
                </div>
                <div className="mt-1 font-mono text-[8.5px] font-bold tracking-[0.12em] text-red-400 uppercase">
                  PERMANENT | IRREVOCABLE | NON-RECOVERABLE
                </div>
              </div>

              {/* Right Bay: MUTE / TEMPORARY SUSPEND */}
              <div className="col-span-4 flex flex-col justify-between rounded border border-[#2d323e] bg-[#12151d] px-3 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-wider text-slate-200 uppercase">
                    <VolumeX className="h-3.5 w-3.5 text-amber-400" />
                    <span>MUTE (BTN 5)</span>
                  </div>
                  <span className="font-mono text-[8.5px] tracking-wider text-slate-400 uppercase">
                    TEMPORARY SUSPEND
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2.5">
                  <div className="flex h-8 w-9 shrink-0 items-center justify-center rounded border border-slate-700 bg-[#1a1f2b]">
                    <VolumeX className="h-4 w-4 text-slate-300" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        selDom?.suspended503
                          ? 'bg-amber-400 shadow-[0_0_10px_#f59e0b]'
                          : 'bg-amber-500/60'
                      }`}
                    />
                    <span className="font-mono text-[9px] leading-tight text-slate-300 uppercase">
                      {selDom?.suspended503
                        ? '503 SERVICE UNAVAILABLE ACTIVE'
                        : 'SUSPENDS DOMAIN (503) WITHOUT TOMBSTONING'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        // Standard 3 Read-Only Mechanical Bays for tools 1, 2, 3, 5
        const leftTitle =
          tid === 'reg-contract'
            ? 'BTN 1/2/3 · MODE GEARS'
            : tid === 'reg-deploy'
              ? 'DIMMER A · HASH DEPTH'
              : '◄ / ► · TAB & SHIFT-TAB';
        const leftSub =
          tid === 'reg-contract'
            ? `ACTIVE GEAR: ${selDom?.contractMode}`
            : tid === 'reg-deploy'
              ? `VERIFY DEPTH: ${agent.registrarLiveParentDepth} BLOCKS`
              : `FOCUS: ${selDom?.domain} (${agent.selectedRegistrarDomainIdx + 1}/${domains.length})`;

        const centerTitle =
          tid === 'reg-contract'
            ? 'RECORD · RE-SIGN ED25519'
            : tid === 'reg-routing'
              ? 'LOOP · NPM RUN TRUST'
              : tid === 'reg-deploy'
                ? 'PLAY · PUBLISH .HOLO'
                : 'RECORD · APPLY TTL & BUDGET';
        const centerSub =
          tid === 'reg-contract'
            ? 'VAULT ED25519 AUTHORITY SIGNATURE'
            : tid === 'reg-routing'
              ? 'SYNC /ETC/RESOLVER/AV & OS TRUST STORE'
              : tid === 'reg-deploy'
                ? 'UPDATES AV.LOCK & LOCAL RESOLVER'
                : 'COMMITS DIMMER A/B RESOLVER PARAMS';

        const rightTitle =
          tid === 'reg-deploy'
            ? 'FAST-FORWARD · FLUSH DNS'
            : tid === 'reg-routing'
              ? 'CA TRUST MONITOR (BTN 6)'
              : 'DIMMERS · SCROLL & ZOOM';
        const rightSub =
          tid === 'reg-deploy'
            ? `INSTANT CACHE FLUSH (${routing.dnsCacheFlushedAt.slice(11, 19)})`
            : tid === 'reg-routing'
              ? routing.localCaTrusted
                ? 'LOCAL ROOT CA VERIFIED IN OS'
                : 'ALERT: BUTTON 6 BLINKING RED'
              : `SCROLL ${agent.registrarScrollPct}% · ZOOM ${Math.round(agent.registrarZoomScale * 100)}%`;

        return (
          <div className="grid shrink-0 grid-cols-12 gap-2.5">
            <div className="col-span-4 flex flex-col justify-between rounded border border-[#2d323e] bg-[#12151d] px-3 py-2">
              <div className="font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
                {leftTitle}
              </div>
              <div className="mt-1 truncate rounded border border-slate-700 bg-[#090b10] px-2 py-1 font-mono text-[10px] text-cyan-300">
                {leftSub}
              </div>
            </div>

            <div
              className="col-span-4 flex flex-col items-center justify-between rounded border px-3 py-2"
              style={{
                borderColor: accentHex,
                backgroundColor: '#111622',
                boxShadow: `0 0 18px ${accentHex}2e`,
              }}
            >
              <div
                className="flex w-full items-center justify-center gap-2 rounded border px-3 py-1.5"
                style={{ borderColor: accentHex, backgroundColor: '#0b0f18' }}
              >
                {tid === 'reg-deploy' ? (
                  <Play className="h-3.5 w-3.5 text-emerald-300" />
                ) : tid === 'reg-routing' ? (
                  <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-white uppercase">
                  {centerTitle}
                </span>
              </div>
              <div className="mt-1 font-mono text-[8.5px] tracking-wider text-slate-300 uppercase">
                {centerSub}
              </div>
            </div>

            <div className="col-span-4 flex flex-col justify-between rounded border border-[#2d323e] bg-[#12151d] px-3 py-2">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
                <span>{rightTitle}</span>
                {tid === 'reg-deploy' && <FastForward className="h-3.5 w-3.5 text-emerald-400" />}
              </div>
              <div className="mt-1 truncate rounded border border-slate-700 bg-[#090b10] px-2 py-1 font-mono text-[10px] text-slate-200">
                {rightSub}
              </div>
            </div>
          </div>
        );
      };

      return (
        <div
          data-testid="vault-registrar-view"
          data-registrar-tool={tid}
          className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border-2 border-[#2a2f3a] bg-[#0c0e13] p-2.5 text-slate-100 shadow-2xl"
        >
          {/* Top Hazard Stripe Accent Bar */}
          <div
            className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 opacity-80"
            style={{
              backgroundImage: `repeating-linear-gradient(-45deg, ${accentHex}, ${accentHex} 8px, #0c0e13 8px, #0c0e13 16px)`,
            }}
          />

          {/* Top Industrial Chassis Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#262b36] pb-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border bg-[#141821]"
                style={{ borderColor: accentHex }}
              >
                <ShieldAlert className="h-4 w-4" style={{ color: accentHex }} />
              </div>
              <div>
                <div className="font-mono text-sm font-bold tracking-[0.14em] text-slate-100 uppercase">
                  REGISTRAR WORKBENCH
                </div>
                <div
                  className="font-mono text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: accentHex }}
                >
                  {workbenchSubtitle}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-right font-mono">
              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                  SYSTEM STATUS:{' '}
                  <span style={{ color: accentHex }}>{systemStatusLabel}</span>
                </div>
                <div className="text-[9px] tracking-wider text-slate-400 uppercase">
                  USER: ADMIN_REVOKE | CLEARANCE: OMEGA-7 | DIAL R: 0{toolIdx + 1}/0
                  {studio.tools.length}
                </div>
              </div>
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border bg-[#141821]"
                style={{ borderColor: accentHex }}
              >
                <AlertTriangle className="h-4 w-4" style={{ color: accentHex }} />
              </div>
            </div>
          </div>

          {/* Ed25519 Revocation Confirmation Flash Interlock */}
          {agent.pendingRevocation && (
            <div
              data-testid="registrar-revocation-interlock"
              className="my-1.5 flex shrink-0 items-center justify-between rounded border-2 border-red-500 bg-red-950/90 px-3 py-1.5 font-mono shadow-[0_0_25px_rgba(239,68,68,0.45)]"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-300" />
                <div>
                  <div className="text-xs font-bold tracking-wide text-white">
                    Signing revocation with local ed25519 key. Action is final. Proceed?
                  </div>
                  <div className="text-[9.5px] text-red-200">
                    TARGET: {agent.pendingRevocation.domain} ({agent.pendingRevocation.artifactId}) ·
                    CONFIRM IN SETTINGS (BTN 6) OR PRESS RECORD (BTN 4) · PRESS ◄ REWIND TO ABORT
                  </div>
                </div>
              </div>
              <span className="rounded border border-red-400 bg-red-900/80 px-2 py-0.5 text-[9.5px] font-bold text-red-100 uppercase">
                ED25519 ARMED
              </span>
            </div>
          )}

          {/* Middle Workspace: Left Main Canvas (7 cols) + Right Signal Monitor Oscilloscope (5 cols) */}
          <div className="my-1.5 grid min-h-0 flex-1 grid-cols-12 gap-2.5 overflow-hidden">
            {/* Left Main Canvas with Dimmer-Controlled Zoom & Scroll Indicator */}
            <div className="col-span-7 flex flex-col overflow-hidden rounded border border-[#2a2f3d] bg-[#10131c] p-2.5">
              <div
                className="h-full w-full origin-top transition-transform duration-150"
                style={{
                  transform: `scale(${agent.registrarZoomScale}) translateY(-${Math.round(
                    agent.registrarScrollPct * 0.08,
                  )}px)`,
                }}
              >
                {renderRegistrarMainCanvas()}
              </div>
            </div>

            {/* Right Signal Monitor Oscilloscope & Status Indicator */}
            <div className="col-span-5 flex flex-col justify-between gap-2 overflow-hidden">
              <div className="flex flex-1 flex-col justify-between rounded border border-[#2d3342] bg-[#11141d] p-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-slate-200 uppercase">
                    <Activity className="h-3.5 w-3.5" style={{ color: osc.strokeHex }} />
                    {osc.title}
                  </span>
                  <span
                    className="font-mono text-[8.5px] font-bold uppercase"
                    style={{ color: osc.strokeHex }}
                  >
                    LIVE · 60HZ
                  </span>
                </div>

                {/* Recessed CRT Oscilloscope Screen */}
                <div className="relative my-1.5 flex flex-1 flex-col items-center justify-center overflow-hidden rounded border border-slate-800 bg-[#07090e] px-2 py-1.5">
                  <svg
                    viewBox="0 0 260 108"
                    className="h-full w-full"
                    role="img"
                    aria-label={osc.title}
                  >
                    {/* Phosphor Grid Lines */}
                    {[18, 36, 54, 72, 90].map((gy) => (
                      <line
                        key={`gy-${gy}`}
                        x1="0"
                        y1={gy}
                        x2="260"
                        y2={gy}
                        stroke={osc.strokeHex}
                        strokeOpacity="0.14"
                        strokeWidth="0.7"
                      />
                    ))}
                    {[32, 65, 98, 130, 162, 195, 228].map((gx) => (
                      <line
                        key={`gx-${gx}`}
                        x1={gx}
                        y1="0"
                        x2={gx}
                        y2="108"
                        stroke={osc.strokeHex}
                        strokeOpacity="0.14"
                        strokeWidth="0.7"
                      />
                    ))}
                    {/* Outer Glow Waveform */}
                    <path
                      d={osc.wavePath}
                      fill="none"
                      stroke={osc.strokeHex}
                      strokeOpacity="0.32"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Crisp Core Waveform */}
                    <path
                      d={osc.wavePath}
                      fill="none"
                      stroke={osc.strokeHex}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* Center Readout Overlay */}
                  <div className="pointer-events-none absolute inset-x-2 top-1.5 flex flex-col items-center text-center">
                    <div
                      data-testid="registrar-oscilloscope-primary"
                      className="rounded bg-[#07090e]/85 px-2 py-0.5 font-mono text-xs font-bold tracking-wider shadow"
                      style={{ color: osc.strokeHex }}
                    >
                      {osc.centerPrimary}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[8.5px] text-slate-300">
                      {osc.centerSecondary}
                    </div>
                  </div>

                  {/* Amplitude & Frequency Readout Footer inside Oscilloscope */}
                  <div className="mt-auto flex w-full items-center justify-between font-mono text-[8.5px] text-slate-400 uppercase tabular-nums">
                    <span>{osc.ampLabel}</span>
                    <span>{osc.freqLabel}</span>
                  </div>
                </div>
              </div>

              {/* Status Indicator Box under Oscilloscope */}
              <div className="flex items-center justify-between rounded border border-[#2d3342] bg-[#11141d] px-3 py-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: osc.strokeHex }} />
                  <div className="min-w-0">
                    <div className="font-mono text-[8.5px] tracking-wider text-slate-400 uppercase">
                      {osc.statusTitle}
                    </div>
                    <div
                      className="truncate font-mono text-[10px] font-bold tracking-wider uppercase"
                      style={{ color: osc.strokeHex }}
                    >
                      {osc.statusDetail}
                    </div>
                  </div>
                </div>
                <div
                  className="h-2 w-7 shrink-0 rounded-sm"
                  style={{
                    backgroundColor: osc.strokeHex,
                    boxShadow: `0 0 10px ${osc.strokeHex}`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Bottom 3 Read-Only Mechanical Hardware Bays */}
          {renderBottomHardwareBays()}

          {/* Bottom Chassis Ledger Audit Strip */}
          <div className="mt-1 flex shrink-0 items-center justify-between border-t border-[#262b36] pt-1 font-mono text-[8.5px] tracking-[0.14em] text-slate-400 uppercase">
            <span>AUDIT LOG: ENABLED | IMMUTABLE LEDGER: ACTIVE</span>
            <span>
              VAULT INTERLOCK: UNLOCKED | ED25519 AUTHORITY: {selDom?.authorityKeyPub}
            </span>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 5. 2FA AUTHENTICATOR & PROVISIONING
    // ------------------------------------------------------------------------
    if (
      tid === 'sig-2fa-totp' ||
      tid === 'sig-2fa-verify' ||
      tid === 'key-totp-seed' ||
      tid === 'key-otp-uri' ||
      tid === 'key-session-seal' ||
      tid === 'key-import-check' ||
      tid === 'key-privacy-lock' ||
      tid === 'ver-totp-window'
    ) {
      return (
        <div className="grid h-full grid-cols-12 gap-3.5">
          <div className="col-span-7 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-4">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 font-medium uppercase tracking-wider text-slate-200">
                  <KeyRound className="h-3.5 w-3.5 text-[#06B6D4]" />
                  RFC 6238 TOTP · HMAC-SHA1 · 30s
                </span>
                <span className="font-mono text-xs tabular-nums text-[#06B6D4]">
                  {agent.totpRemaining}s REMAINING
                </span>
              </div>

              <div
                data-testid="agent-totp-code"
                className="mt-3 font-mono text-6xl font-semibold tracking-[0.2em] text-slate-50 tabular-nums"
              >
                {agent.totpCode.slice(0, 3)} {agent.totpCode.slice(3)}
              </div>

              <div className="mt-4 grid grid-cols-30 gap-0.5">
                {Array.from({ length: 30 }).map((_, idx) => {
                  const lit = idx < agent.totpRemaining;
                  return (
                    <div
                      key={idx}
                      className="h-2 rounded-[1px]"
                      style={{
                        backgroundColor: lit ? '#06B6D4' : 'rgba(30, 41, 59, 0.9)',
                        opacity: lit ? 0.92 : 0.6,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Issuer</div>
                <div className="mt-1 truncate font-mono text-xs text-slate-200">
                  {agent.totpProfile.issuer}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">2FA Session</div>
                <div
                  className={`mt-1 font-mono text-xs uppercase ${
                    agent.totpProfile.lastVerifiedAt ? 'text-[#10B981]' : 'text-slate-400'
                  }`}
                >
                  {agent.totpProfile.lastVerifiedAt ? 'VERIFIED SEAL' : 'UNVERIFIED'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Verify</div>
                <div
                  className={`mt-1 font-mono text-xs uppercase ${
                    agent.verifyStatus === 'valid'
                      ? 'text-[#10B981]'
                      : agent.verifyStatus === 'invalid'
                        ? 'text-[#D45B6A]'
                        : 'text-slate-300'
                  }`}
                >
                  {agent.verifyStatus === 'valid'
                    ? 'VALID'
                    : agent.verifyStatus === 'invalid'
                      ? 'MISMATCH'
                      : 'STANDBY'}
                </div>
              </div>
            </div>

            <div className="mt-auto space-y-2.5">
              <FieldReadout
                label="Authenticator Account Label (Edit in Settings)"
                value={agent.totpProfile.accountLabel}
                placeholder="operator@avprime.local"
                isFocused={focusedId === 'accountLabel'}
                mono
              />

              <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                  <span>160-Bit Local Base32 Seed</span>
                  <span className="font-mono text-[#06B6D4]">
                    {state.agentSecretRevealed ? 'REVEALED (DIM-B)' : 'MASKED (DIM-B)'}
                  </span>
                </div>
                <div className="mt-1 truncate font-mono text-sm tracking-wider text-slate-100 tabular-nums">
                  {maskedSecret}
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-5 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4 text-center">
            <div className="flex w-full items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
              <span>Offline QR Matrix</span>
              <span className="font-mono text-[#10B981]">100% LOCAL SVG</span>
            </div>

            <div className="my-auto flex flex-col items-center justify-center py-2">
              <LocalQrSvg matrix={agent.qrMatrix} sizePx={208} />
              <p className="mt-3 text-xs text-slate-400">
                Scan with any RFC 6238 authenticator app. Secret remains local.
              </p>
            </div>

            <div className="w-full rounded-xl border border-slate-800 bg-[#090D16] px-2.5 py-2 text-left">
              <div className="text-[9px] uppercase tracking-wider text-slate-500">
                Provisioning URI
              </div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-slate-300">
                {agent.otpAuthUri}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 6. DIGITAL SIGNATURE & MULTI-HASH SUITE
    // ------------------------------------------------------------------------
    if (
      tid === 'sig-digital-sha2' ||
      tid === 'sig-digital-modern' ||
      tid === 'key-alg-matrix' ||
      tid === 'ver-canonical' ||
      tid === 'ver-sha256' ||
      tid === 'ver-sha3' ||
      tid === 'ver-blake2s' ||
      tid === 'dsp-hash-card'
    ) {
      return (
        <div className="grid h-full grid-cols-12 gap-3.5">
          <div className="col-span-6 flex flex-col gap-2.5 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-200">
                <Fingerprint className="h-3.5 w-3.5 text-[#06B6D4]" />
                Attestation Metadata
              </span>
              <span className="font-mono text-[10px] text-[#06B6D4]">SETTINGS INPUTS</span>
            </div>

            <div className="space-y-2">
              <FieldReadout
                label="1 · Signer Name"
                value={agent.sigName}
                placeholder="Operator PRIME"
                isFocused={focusedId === 'sigName'}
              />
              <FieldReadout
                label="2 · Signing Date"
                value={agent.sigDate}
                placeholder="YYYY-MM-DD"
                isFocused={focusedId === 'sigDate'}
                mono
              />
              <FieldReadout
                label="3 · Location"
                value={agent.sigLocation}
                placeholder="Local Device"
                isFocused={focusedId === 'sigLocation'}
              />
              <FieldReadout
                label="4 · Memo / Statement"
                value={agent.sigMemo}
                placeholder="Attestation statement..."
                isFocused={focusedId === 'sigMemo'}
              />
            </div>

            <div className="mt-auto grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">Payload</div>
                <div className="mt-0.5 font-mono text-xs text-slate-200 tabular-nums">
                  {agent.canonicalPayload.length} B
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">2FA Seal</div>
                <div className="mt-0.5 font-mono text-xs text-[#10B981]">
                  {agent.totpProfile.lastVerifiedAt ? 'ATTACHED' : 'LOCAL'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">Crypt</div>
                <div className="mt-0.5 font-mono text-xs text-slate-200 tabular-nums">
                  {agent.vault.length} SAVED
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-6 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2 text-[10px] uppercase tracking-wider text-slate-400">
              <span>Active Cipher Suite (DIM-B)</span>
              <span className="font-mono text-xs font-semibold text-[#06B6D4]">
                {shortAlgLabel(agent.activeHashAlg)} ({HASH_ALGORITHMS.length} SUITES)
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                <span>Canonical JSON Payload</span>
                <span className="font-mono text-slate-500">avprime.signature.v1</span>
              </div>
              <div className="mt-2 break-all font-mono text-xs leading-relaxed text-slate-200">
                {agent.canonicalPayload}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#10B981]/35 bg-[#090D16] p-3.5">
              <div>
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                  <span className="text-[#10B981]">{agent.activeHashAlg} Live Digest</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {agent.sigDigestHex.length * 4}-BIT HEX
                  </span>
                </div>
                <div
                  data-testid="agent-digital-digest"
                  className="mt-2.5 break-all font-mono text-xs leading-relaxed tracking-wider text-slate-100 tabular-nums"
                >
                  {agent.sigDigestHex || 'Computing client-side digest…'}
                </div>
              </div>
              <div className="mt-3 border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-400">
                Select Step 04 + Fingerprint to seal proof in Crypt
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 7. ANALOG EXECUTION CODE & WET-INK CAMERA / UPLOAD
    // ------------------------------------------------------------------------
    if (
      tid === 'sig-analog-code' ||
      tid === 'sig-analog-capture' ||
      tid === 'key-analog-seed' ||
      tid === 'ver-analog-file' ||
      tid === 'med-evidence-cam' ||
      tid === 'med-paper-preview' ||
      tid === 'dsp-code-card'
    ) {
      return (
        <div className="grid h-full grid-cols-12 gap-3.5">
          <div className="col-span-6 flex flex-col gap-2.5 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="rounded-xl border border-[#06B6D4]/35 bg-[#090D16] p-3.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <PenTool className="h-3.5 w-3.5 text-[#06B6D4]" />
                  9-Char Wet-Ink Execution Code
                </span>
                <span className="font-mono text-[#06B6D4]">UNAMBIGUOUS</span>
              </div>
              <div
                data-testid="agent-analog-code"
                className="mt-2 font-mono text-4xl font-semibold tracking-[0.16em] text-slate-50 tabular-nums"
              >
                {agent.analogExec?.formattedCode ?? '--- · --- · ---'}
              </div>
              <div className="mt-1.5 truncate font-mono text-[10px] text-slate-500 tabular-nums">
                SHA-256 SEED: {agent.analogExec?.executionHashFull ?? 'initializing...'}
              </div>
            </div>

            <div className="space-y-2">
              <FieldReadout
                label="1 · Document Title"
                value={agent.analogDocTitle}
                placeholder="Wet-Ink Agreement"
                isFocused={focusedId === 'analogDocTitle'}
              />
              <div className="grid grid-cols-2 gap-2">
                <FieldReadout
                  label="2 · Signer"
                  value={agent.analogSigner}
                  placeholder="Operator PRIME"
                  isFocused={focusedId === 'analogSigner'}
                />
                <FieldReadout
                  label="3 · Location"
                  value={agent.analogLocation}
                  placeholder="Local Desk"
                  isFocused={focusedId === 'analogLocation'}
                />
              </div>
              <FieldReadout
                label="4 · Paper Notes"
                value={agent.analogNotes}
                placeholder="Witness notes in Settings"
                isFocused={focusedId === 'analogNotes'}
              />
            </div>
          </div>

          <div className="col-span-6 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-200">
                <Camera className="h-3.5 w-3.5 text-[#06B6D4]" />
                {agent.cameraActive
                  ? 'Live Device Camera Feed'
                  : agent.analogCapture
                    ? `Ingested (${agent.analogCapture.captureSource.toUpperCase()})`
                    : 'Wet-Ink Capture Monitor'}
              </span>
              <span className="font-mono text-slate-500">CAM BUTTON · UPLOAD</span>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
              {agent.cameraActive ? (
                <video
                  ref={agent.videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              ) : agent.analogCapture?.previewDataUrl ? (
                <img
                  src={agent.analogCapture.previewDataUrl}
                  alt="Ingested wet-ink paper signature preview"
                  className="max-h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center px-6 text-center">
                  <FileCheck2 className="h-11 w-11 text-slate-600" />
                  <p className="mt-3 text-sm font-medium text-slate-200">
                    Write the 9-char code as your paper signature.
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    Press <span className="font-mono text-slate-200">CAM</span> for live camera snap
                    or <span className="font-mono text-slate-200">UPLOAD</span> to ingest a signed photo.
                  </p>
                  {agent.cameraError && (
                    <p className="mt-2 font-mono text-[11px] text-[#D99B38]">
                      {agent.cameraError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                <span>
                  {agent.analogCapture ? agent.analogCapture.fileName : 'File SHA-256 Fingerprint'}
                </span>
                {agent.analogCapture && (
                  <span className="font-mono text-slate-500 tabular-nums">
                    {Math.max(1, Math.round(agent.analogCapture.fileSizeBytes / 1024))} KB
                  </span>
                )}
              </div>
              <div className="mt-1 truncate font-mono text-xs text-slate-200 tabular-nums">
                {agent.analogCapture?.fileSha256 ?? 'Pending image capture or upload'}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ------------------------------------------------------------------------
    // 8. MEDIA / VOICE / TALK-BACK TELEMETRY (Studio 04)
    // ------------------------------------------------------------------------
    return (
      <div className="grid h-full grid-cols-12 gap-3.5">
        <div className="col-span-7 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
          <div>
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-200">
                <Mic className="h-4 w-4 text-[#06B6D4]" />
                {tool.name}
              </span>
              <span className="font-mono text-[#06B6D4]">
                {state.voiceListening ? 'VOICE LISTEN' : 'STANDBY'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{tool.summary}</p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Camera</div>
              <div className="mt-1 font-mono text-sm text-slate-100">
                {agent.cameraActive ? 'LIVE' : agent.analogCapture ? 'CAPTURED' : 'IDLE'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Push-to-Talk</div>
              <div className="mt-1 font-mono text-sm text-slate-100">
                {state.voiceListening ? 'ACTIVE' : 'READY'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Talk-Back</div>
              <div className="mt-1 font-mono text-sm text-slate-100">
                {state.talkBackEnabled ? 'ENABLED' : 'MUTED'}
              </div>
            </div>
          </div>

          <div className="mt-auto rounded-xl border border-slate-800 bg-[#090D16] p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Latest Voice Transcript / Upload
            </div>
            <div className="mt-1 truncate font-mono text-sm text-slate-200">
              {state.voiceTranscript ||
                state.uploadedFileName ||
                'Use Push-to-Talk, Camera, Upload, or Talk-Back'}
            </div>
          </div>
        </div>

        <div className="col-span-5 flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F172A] p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Active VΛULT Pipeline</span>
            <Radio className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">2FA Code</span>
              <span className="font-mono text-slate-100 tabular-nums">{agent.totpCode}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Analog Code</span>
              <span className="font-mono text-slate-100 tabular-nums">
                {agent.analogExec?.formattedCode ?? '---'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Crypt Records</span>
              <span className="font-mono text-slate-100 tabular-nums">{agent.vault.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Storage Mode</span>
              <span className="font-mono text-[#10B981]">LOCAL ONLY</span>
            </div>
          </div>
          <div className="mt-auto text-xs text-slate-500">
            All audio, voice, and camera buffers remain strictly in local browser memory.
          </div>
        </div>
      </div>
    );
  };

  const glitchLevel = getActiveGlitchLevel(state);
  const titleSizeClass =
    dashTheme.titleScale === 'lg'
      ? 'text-base'
      : dashTheme.titleScale === 'sm'
        ? 'text-xs'
        : 'text-sm';
  const headerAlignClass =
    dashTheme.headerAlign === 'center'
      ? 'flex-col items-center text-center'
      : dashTheme.headerAlign === 'left'
        ? 'flex-col items-start text-left'
        : 'items-center justify-between';

  return (
    <section
      data-testid="agent-studio-display"
      data-vault-name="VΛULT"
      data-vault-tool={tool.id}
      data-vault-dashboard={activeDashboardId}
      data-vault-theme={dashTheme.presetId}
      data-vault-layout={dashTheme.layoutMode}
      data-vault-step={currentStep}
      data-glitch-level={Math.round(glitchLevel * 100)}
      data-vd-surface={isCustomThemed ? dashTheme.surfaceStyle : undefined}
      data-vd-pattern={isCustomThemed ? dashTheme.backgroundPattern : undefined}
      data-vd-light={isCustomThemed && dashTheme.isLightMode ? 'true' : undefined}
      aria-label={`VΛULT ${studio.name} ${tool.name} Read-Only CRT Monitor`}
      style={{
        ...(isCustomThemed ? (dashCssVars as React.CSSProperties) : {}),
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        fontFamily: isCustomThemed
          ? FONT_PRESET_STACKS[dashTheme.fontFamily]
          : "'Plus Jakarta Sans', system-ui, sans-serif",
        backgroundColor: isCustomThemed ? dashTheme.colors.canvasBg : undefined,
        color: isCustomThemed ? dashTheme.colors.textPrimary : undefined,
      }}
      className={`pointer-events-none select-none fixed z-20 flex flex-col overflow-hidden rounded-xl ${
        isCustomThemed ? 'vault-custom-themed' : 'bg-[#090D16] text-slate-100'
      }`}
    >
      {/* Transient Hardware Action Confirmation Banner */}
      {agent.statusBanner && (
        <div
          data-testid="agent-status-banner"
          className="shrink-0 border-b border-[#06B6D4]/30 bg-[#06B6D4]/10 px-4 py-1.5 font-mono text-[11px] text-[#06B6D4]"
        >
          {agent.statusBanner}
        </div>
      )}

      {/* Optional User-Authored Custom Dashboard Header Banner */}
      {isDashboardView && dashTheme.showCustomHeader && (
        <header
          data-testid="vault-custom-dashboard-header"
          style={{
            borderColor: dashTheme.colors.borderColor,
            backgroundColor: dashCssVars['--vd-surface'],
            color: dashTheme.colors.textPrimary,
          }}
          className={`flex shrink-0 gap-2 border-b px-4 py-2 ${headerAlignClass}`}
        >
          <div className="min-w-0">
            <h1 className={`truncate font-bold tracking-tight ${titleSizeClass}`}>
              {dashTheme.customTitle || `${studio.name} Dashboard`}
            </h1>
            {dashTheme.customSubtitle && (
              <p
                className="truncate text-[11px]"
                style={{ color: dashTheme.colors.textMuted }}
              >
                {dashTheme.customSubtitle}
              </p>
            )}
          </div>
          {dashTheme.headerAlign === 'split' && (
            <div
              className="shrink-0 font-mono text-[10px] tabular-nums"
              style={{ color: dashTheme.colors.accentPrimary }}
            >
              {dashTheme.layoutMode === 'custom-canvas'
                ? 'CUSTOM CANVAS'
                : dashTheme.presetId.toUpperCase()}
            </div>
          )}
        </header>
      )}

      {/* Main Read-Only Workspace */}
      <div
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
        style={{
          padding: isCustomThemed ? dashCssVars['--vd-pad'] : '0.875rem',
          gap: isCustomThemed ? dashCssVars['--vd-gap'] : '0.5rem',
        }}
      >
        {isDashboardView && dashTheme.layoutMode === 'custom-canvas' ? (
          <CustomDashboardCanvas config={dashTheme} agent={agent} variant="full" />
        ) : (
          <>
            {isDashboardView &&
              dashTheme.layoutMode === 'hybrid' &&
              dashTheme.customWidgetPosition === 'top' && (
                <CustomDashboardCanvas config={dashTheme} agent={agent} variant="strip" />
              )}
            <div className="min-h-0 flex-1 overflow-hidden">{renderMainBody()}</div>
            {isDashboardView &&
              dashTheme.layoutMode === 'hybrid' &&
              dashTheme.customWidgetPosition === 'bottom' && (
                <CustomDashboardCanvas config={dashTheme} agent={agent} variant="strip" />
              )}
          </>
        )}

        {/* Optional CRT Scanline Texture Overlay */}
        {isCustomThemed && dashTheme.scanlineOverlay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0.5) 1px, transparent 1px, transparent 3px)',
            }}
          />
        )}

        {/* Live Camera PiP Feed when Camera activated outside Analog Capture */}
        {agent.cameraActive &&
          tool.id !== 'sig-analog-capture' &&
          tool.id !== 'sig-analog-code' &&
          tool.id !== 'ver-analog-file' &&
          tool.id !== 'med-evidence-cam' && (
            <div className="absolute bottom-5 right-5 h-36 w-52 overflow-hidden rounded-xl border border-[#06B6D4]/70 bg-[#090D16] shadow-xl">
              <div className="border-b border-slate-800 bg-[#0F172A] px-2.5 py-1 font-mono text-[9px] uppercase text-[#06B6D4]">
                CAM LIVE · PRESS CAM TO CAPTURE
              </div>
              <video
                ref={agent.videoRef}
                autoPlay
                playsInline
                muted
                className="h-28 w-full object-cover"
              />
            </div>
          )}
      </div>

      {/* Bottom Read-Only Hardware Legend (omitted on pure Data-Bank, Library CMS, Device CMS, CRM, ERP, Registrar, and Blank views) */}
      {tool.id !== 'vault-databank' &&
        tool.id !== 'vault-low-sensory' &&
        !tool.id.includes('blank') &&
        !studio.id.startsWith('blank-') &&
        !tool.id.startsWith('lib-') &&
        !tool.id.startsWith('dcms-') &&
        !tool.id.startsWith('crm-') &&
        !tool.id.startsWith('erp-') &&
        !tool.id.startsWith('reg-') && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-800/80 bg-[#090D16] px-4 py-2 font-mono text-[10px] text-slate-400 tabular-nums">
          <div className="flex items-center gap-3 truncate">
            <span>
              <strong className="text-slate-200">DIAL L</strong>{' '}
              {state.demoMode ? 'VAULT CORE (DOWN)' : `${studio.number}/${AGENT_STUDIOS.length} ${studio.name}`}
            </span>
            <span>
              <strong className="text-slate-200">DIAL R</strong> 0{toolIdx + 1}/0{studio.tools.length}{' '}
              {tool.name}
            </span>
            <span>
              <strong className="text-slate-200">DIM A</strong> {tool.dimmerALabel}
            </span>
            <span>
              <strong className="text-slate-200">DIM B</strong> {tool.dimmerBLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-[#06B6D4]">PTT: Co-Pilot</span>
            <span className="text-slate-300">
              ◄/► 0{currentStep + 1}/04 {steps[currentStep]}
            </span>
            <span className="text-[#10B981]">UNLOCK: Exit VΛULT</span>
          </div>
        </div>
      )}
    </section>
  );
}
