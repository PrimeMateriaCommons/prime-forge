import React from 'react';
import {
  CheckCircle2,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Layers,
  Lock,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ERP_LIFECYCLE_STAGES,
  type CmsRefinementStage,
} from '../signatures/cmsSovereignStore';
import { getBroadcastChannelDeck } from '../tv/introVideoData';
import { STUDIOS } from '../tv/tvState';
import type { AgentStudioController } from '../signatures/useAgentStudio';

interface VaultCmsWorkbenchProps {
  toolId: string;
  agent: AgentStudioController;
}

function RingGauge({
  pct,
  color,
  centerText,
}: {
  pct: number;
  color: string;
  centerText?: string;
}) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const dash = c * (clamped / 100);
  return (
    <div className="relative h-12 w-12 shrink-0">
      <svg viewBox="0 0 52 52" className="h-12 w-12 -rotate-90">
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="#1E293B"
          strokeWidth="5"
        />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${dash.toFixed(1)} ${c.toFixed(1)}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-mono text-[10.5px] font-bold text-slate-100 tabular-nums">
        {centerText ?? `${Math.round(clamped)}%`}
      </div>
    </div>
  );
}

function stageBadgeColor(stage: CmsRefinementStage): string {
  switch (stage) {
    case 'In Data-Bank':
      return '#10B981';
    case 'Sealed .av':
      return '#06B6D4';
    case 'Formulated':
      return '#818CF8';
    case 'Refining':
      return '#F59E0B';
    default:
      return '#EC4899';
  }
}

export const VaultCmsWorkbench: React.FC<VaultCmsWorkbenchProps> = ({ toolId, agent }) => {
  const isDeviceCms = toolId.startsWith('dcms-');

  // ===========================================================================
  // LEFT KNOB #06: DEVICE CMS (100% CUSTOMIZABLE EXTERNAL DEVICE CONTENT)
  // ===========================================================================
  if (isDeviceCms) {
    const dm = agent.deviceCmsMetrics;
    const cfg = agent.deviceCmsConfig;
    const chIdx = agent.selectedDeviceChannelIdx;
    const activeDeck = getBroadcastChannelDeck(chIdx);
    const introDeck = getBroadcastChannelDeck(0);
    const activeSlide =
      activeDeck.slides[Math.min(activeDeck.slides.length - 1, agent.selectedDeviceSlideIdx)] ??
      activeDeck.slides[0];
    const introSlide =
      introDeck.slides[Math.min(introDeck.slides.length - 1, agent.selectedDeviceSlideIdx)] ??
      introDeck.slides[0];
    const activeStudio = STUDIOS[agent.selectedDeviceStudioIdx] ?? STUDIOS[0];
    const activeStudioOv = cfg.studioOverrides[agent.selectedDeviceStudioIdx];

    const modeTitle =
      toolId === 'dcms-dashboard'
        ? '01 · DEVICE CMS DASHBOARD'
        : toolId === 'dcms-intro'
          ? '02 · WELCOME INTRO DECK (9 SCENES)'
          : toolId === 'dcms-channels'
            ? '03 · BROADCAST CHANNELS (CH 00–06)'
            : toolId === 'dcms-studios'
              ? '04 · EXTERNAL GLOBAL STUDIOS (01–06)'
              : toolId === 'dcms-identity'
                ? '05 · DEVICE SHELL & THEME IDENTITY'
                : '06 · VAULT BOUNDARY GUARDRAIL';

    // Dual curve points for Device CMS trend (taller coordinate canvas)
    const trendW = 320;
    const trendH = 148;
    const padX = 20;
    const padY = 18;
    const pts = dm.trendPoints;
    const customLine = pts
      .map((p, i) => {
        const x = padX + (i / Math.max(1, pts.length - 1)) * (trendW - padX * 2);
        const y = trendH - padY - (p.customPct / 100) * (trendH - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const syncLine = pts
      .map((p, i) => {
        const x = padX + (i / Math.max(1, pts.length - 1)) * (trendW - padX * 2);
        const y = trendH - padY - (p.syncPct / 100) * (trendH - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <div
        data-testid="vault-device-cms-view"
        className="flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#090D16] p-2.5"
      >
        {/* Top Hardware Workbench Strip */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-1.5 font-mono text-[10px]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#EC4899] shadow-[0_0_8px_#EC4899]" />
            <span className="font-semibold tracking-wider text-slate-100">
              DEVICE CMS · {modeTitle}
            </span>
            <span className="rounded border border-[#10B981]/40 bg-[#10B981]/10 px-1.5 py-0.5 text-[9px] text-[#10B981]">
              VAULT CORE ISOLATED 100%
            </span>
          </div>
          <div className="flex items-center gap-2 text-[9.5px] text-slate-400">
            <span className="text-[#06B6D4]">SHELL: {cfg.identity.stationCallSign}</span>
            <span>·</span>
            <span className="text-[#EC4899]">
              {dm.customizedSurfacesCount}/{dm.customizableSurfacesTotal} CUSTOMIZED
            </span>
            <span>·</span>
            <span className="text-[#10B981]">REMOTE CALLS: 0</span>
          </div>
        </div>

        {/* Main Surface */}
        {toolId === 'dcms-dashboard' && (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5">
            {/* Row 1: 7 Data-Bank-Style KPI Ring Cards */}
            <div className="grid shrink-0 grid-cols-7 gap-2">
              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Device Custom
                </div>
                <div className="my-1 flex items-center justify-between gap-1.5">
                  <RingGauge pct={Math.max(12, dm.customizationCoveragePct)} color="#EC4899" />
                  <div className="min-w-0 text-right">
                    <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                      {dm.customizedSurfacesCount}/{dm.customizableSurfacesTotal}
                    </div>
                  </div>
                </div>
                <div className="truncate font-mono text-[9px] font-semibold text-[#EC4899]">100% editable</div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  CH 00–06
                </div>
                <div className="my-1 flex items-center justify-between gap-1.5">
                  <RingGauge
                    pct={Math.round((dm.customizedChannelsCount / 7) * 100)}
                    color="#06B6D4"
                    centerText={`${dm.customizedChannelsCount}/7`}
                  />
                  <div className="min-w-0 text-right">
                    <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                      {dm.customizedChannelsCount}/7
                    </div>
                  </div>
                </div>
                <div className="truncate font-mono text-[9px] font-semibold text-[#06B6D4]">Live decks</div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Intro Scenes
                </div>
                <div className="my-1 flex items-center justify-between gap-1.5">
                  <RingGauge
                    pct={Math.min(100, Math.round((dm.customizedSlidesCount / 9) * 100))}
                    color="#818CF8"
                    centerText={`${dm.customizedSlidesCount}`}
                  />
                  <div className="min-w-0 text-right">
                    <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                      {dm.customizedSlidesCount}
                    </div>
                  </div>
                </div>
                <div className="truncate font-mono text-[9px] font-semibold text-[#818CF8]">Overrides</div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  AV Studios
                </div>
                <div className="my-1 flex items-center justify-between gap-1.5">
                  <RingGauge
                    pct={Math.round((dm.customizedStudiosCount / 6) * 100)}
                    color="#F97316"
                    centerText={`${dm.customizedStudiosCount}/6`}
                  />
                  <div className="min-w-0 text-right">
                    <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                      {dm.customizedStudiosCount}/6
                    </div>
                  </div>
                </div>
                <div className="truncate font-mono text-[9px] font-semibold text-[#F97316]">External</div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  <span className="truncate">Call-Sign</span>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: cfg.identity.defaultAccentHex }}
                  />
                </div>
                <div className="my-1 truncate font-mono text-lg font-bold leading-none text-white">
                  {cfg.identity.stationCallSign}
                </div>
                <div className="truncate font-mono text-[9px] text-slate-400">
                  {cfg.identity.defaultAccentHex}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#10B981]/35 bg-[#0F172A] px-2.5 py-2">
                <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Vault Guard
                </div>
                <div className="my-1 flex items-center justify-between gap-1.5">
                  <RingGauge pct={100} color="#10B981" centerText="100%" />
                  <div className="min-w-0 text-right font-mono text-sm font-bold leading-none text-[#10B981]">
                    LOCKED
                  </div>
                </div>
                <div className="truncate font-mono text-[9px] text-slate-400">Immutable</div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Sync Bus</span>
                  <Radio className="h-4 w-4 text-[#06B6D4]" />
                </div>
                <div className="my-1 font-mono text-lg font-bold leading-none text-[#06B6D4]">LOCAL</div>
                <div className="truncate font-mono text-[9px] font-semibold text-[#10B981]">0 remote calls</div>
              </div>
            </div>

            {/* Row 2: 3 Middle Analytical Panels (Data-Bank Mirror) */}
            <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
              {/* Left Col 4: Live Device Override Sync Curve */}
              <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
                <div className="flex shrink-0 items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    External Surface Sync & Coverage
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#EC4899]">LIVE CRT</span>
                </div>
                <div className="my-1.5 min-h-0 flex-1">
                  <svg viewBox={`0 0 ${trendW} ${trendH}`} className="h-full w-full overflow-visible">
                    <defs>
                      <linearGradient id="dcmsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EC4899" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#EC4899" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {[28, 66, 104].map((y) => (
                      <line
                        key={y}
                        x1="14"
                        y1={y}
                        x2={trendW - 14}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
                      />
                    ))}
                    <polyline
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.4"
                      strokeDasharray="5 3"
                      points={syncLine}
                    />
                    <polygon
                      fill="url(#dcmsGrad)"
                      points={`${padX},${trendH - padY} ${customLine} ${trendW - padX},${trendH - padY}`}
                    />
                    <polyline
                      fill="none"
                      stroke="#EC4899"
                      strokeWidth="2.8"
                      points={customLine}
                    />
                    {pts.map((p, i) => {
                      const x = padX + (i / Math.max(1, pts.length - 1)) * (trendW - padX * 2);
                      const y = trendH - padY - (p.customPct / 100) * (trendH - padY * 2);
                      return (
                        <g key={p.label}>
                          <circle cx={x} cy={y} r="3.8" fill="#EC4899" stroke="#090D16" strokeWidth="1.4" />
                          <text
                            x={x}
                            y={trendH - 3}
                            textAnchor="middle"
                            className="fill-slate-400 font-mono text-[8.5px]"
                          >
                            {p.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                <div className="flex shrink-0 items-center justify-between font-mono text-[10px] text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EC4899]" /> Custom Overrides
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Local Sync 100%
                  </span>
                </div>
              </div>

              {/* Center Col 4: 5-Surface Bar Chart vs Target */}
              <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
                <div className="flex shrink-0 items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    Customizable Device Surfaces
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#06B6D4]">OUTSIDE VAULT</span>
                </div>
                <div className="my-1.5 flex min-h-0 flex-1 items-end gap-3 px-1 pt-2">
                  {dm.surfaceBars.map((bar) => (
                    <div key={bar.id} className="flex h-full flex-1 flex-col items-center gap-1.5">
                      <span className="shrink-0 font-mono text-[10.5px] font-semibold text-slate-200 tabular-nums">
                        {bar.coveragePct}%
                      </span>
                      <div className="relative flex min-h-0 w-full flex-1 items-end rounded-md bg-[#090D16] p-1">
                        <div
                          className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[#10B981]/50"
                          style={{ bottom: '80%' }}
                        />
                        <div
                          className="w-full rounded transition-all"
                          style={{
                            height: `${Math.max(12, bar.coveragePct)}%`,
                            backgroundColor: bar.colorHex,
                          }}
                        />
                      </div>
                      <span className="shrink-0 truncate font-mono text-[9.5px] text-slate-300">
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex shrink-0 items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>Edit in Settings → Device CMS</span>
                  <span className="font-semibold text-[#10B981]">Vault Lock 100%</span>
                </div>
              </div>

              {/* Right Col 4: External Surface Allocation SOV + Vault Protection */}
              <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
                <div className="flex shrink-0 items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    External Content Footprint
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#10B981]">100% MODULAR</span>
                </div>
                <div className="mt-2 flex h-4 w-full shrink-0 overflow-hidden rounded-full bg-[#090D16]">
                  {dm.allocationRows.map((row) => (
                    <div
                      key={row.id}
                      style={{ width: `${row.sharePct}%`, backgroundColor: row.colorHex }}
                    />
                  ))}
                </div>
                <div className="my-2 flex min-h-0 flex-1 flex-col justify-evenly">
                  {dm.allocationRows.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between font-mono text-[11px]"
                    >
                      <span className="flex items-center gap-2 truncate text-slate-100">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: row.colorHex }}
                        />
                        <span className="truncate">{row.label}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-slate-300">{row.badgeText}</span>
                    </div>
                  ))}
                </div>
                <div className="flex shrink-0 items-center justify-between rounded-lg border border-[#10B981]/35 bg-[#090D16] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#10B981]">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" /> VAULT BOUNDARY
                  </span>
                  <span>PROTECTED / READ-ONLY</span>
                </div>
              </div>
            </div>

            {/* Row 3: External Broadcast Channel Directory + Selected Surface Inspector */}
            <div className="grid shrink-0 grid-cols-12 gap-2.5" style={{ height: '164px' }}>
              <div className="col-span-7 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] uppercase text-slate-400">
                  <span>External Broadcast Channels (CH 00–06)</span>
                  <span className="text-[#06B6D4]">Click or ◄/► to inspect</span>
                </div>
                <div className="grid flex-1 grid-cols-2 gap-1.5 overflow-hidden">
                  {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                    const d = getBroadcastChannelDeck(idx);
                    const hasOv = Boolean(cfg.channelOverrides[idx]);
                    const isSel = idx === chIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => agent.selectDeviceChannel(idx)}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left font-mono text-[10.5px] transition-colors ${
                          isSel
                            ? 'border-[#EC4899]/80 bg-[#090D16] text-slate-100'
                            : 'border-slate-800/80 bg-[#090D16]/60 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate">
                          <span className="text-[#06B6D4]">CH {d.knobLabel}</span> {d.shortName}
                        </span>
                        <span
                          className={`ml-1 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                            hasOv
                              ? 'bg-[#EC4899]/20 text-[#EC4899]'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {hasOv ? 'CUSTOM' : `${d.slides.length}x`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-5 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
                <div>
                  <div className="flex items-center justify-between font-mono text-[10.5px]">
                    <span className="font-semibold text-[#EC4899]">
                      CH {activeDeck.knobLabel} · {activeDeck.shortName}
                    </span>
                    <span className="text-slate-400">{activeDeck.slides.length} SCENES</span>
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold text-slate-100">
                    {activeDeck.welcomeTitle}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
                    {activeDeck.welcomeSubtitle}
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => void agent.cycleDeviceCmsAccentPreset()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#EC4899]/40 bg-[#EC4899]/10 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#EC4899] hover:bg-[#EC4899]/20"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Cycle Theme
                  </button>
                  <button
                    type="button"
                    onClick={() => void agent.sealDeviceCmsToCrypt()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#06B6D4] hover:bg-[#06B6D4]/20"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Seal Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {toolId === 'dcms-intro' && (
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            <div className="col-span-5 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-2.5">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-300">
                <span>CH 00 WELCOME INTRO (9 SCENES)</span>
                <span className="text-[#EC4899]">100% EDITABLE</span>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                {introDeck.slides.map((s, idx) => {
                  const isSel = idx === agent.selectedDeviceSlideIdx;
                  const isCustom = Boolean(cfg.channelOverrides[0]?.slides?.[idx]);
                  return (
                    <button
                      key={s.slideNumber}
                      type="button"
                      onClick={() => {
                        agent.selectDeviceChannel(0);
                        agent.selectDeviceSlide(idx);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-2 py-1.5 text-left font-mono text-[10px] ${
                        isSel
                          ? 'border-[#EC4899]/80 bg-[#090D16] text-slate-100'
                          : 'border-slate-800/70 bg-[#090D16]/60 text-slate-300'
                      }`}
                    >
                      <span className="truncate">
                        <span className="text-[#06B6D4]">0{idx + 1}</span> {s.title}
                      </span>
                      <span
                        className={`ml-1 shrink-0 rounded px-1 text-[8.5px] ${
                          isCustom
                            ? 'bg-[#EC4899]/20 text-[#EC4899]'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isCustom ? 'EDITED' : `${s.durationSec}s`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#EC4899]">
                    SCENE 0{agent.selectedDeviceSlideIdx + 1} / 09 · LIVE CRT PREVIEW
                  </span>
                  <span
                    className="rounded px-2 py-0.5 text-[9px] text-slate-950 font-semibold"
                    style={{ backgroundColor: introSlide.accentHex }}
                  >
                    {introSlide.accentHex}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="font-mono text-[10px] text-slate-400">SCENE TITLE</div>
                  <div className="mt-0.5 text-[14px] font-semibold text-slate-100">
                    {introSlide.title}
                  </div>
                  <div className="mt-2 font-mono text-[10px] text-slate-400">ON-SCREEN HEADLINE</div>
                  <div
                    className="mt-0.5 font-mono text-[12px] font-semibold"
                    style={{ color: introSlide.accentHex }}
                  >
                    {introSlide.onScreenText}
                  </div>
                  <div className="mt-2 font-mono text-[10px] text-slate-400">VOICEOVER SCRIPT</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {introSlide.narration}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D16] px-3 py-2 font-mono text-[9.5px] text-slate-400">
                <span>Open Settings → Device CMS to rewrite this scene live outside the Vault.</span>
                <span className="text-[#10B981]">SYNC READY</span>
              </div>
            </div>
          </div>
        )}

        {toolId === 'dcms-channels' && (
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            <div className="col-span-5 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-2.5">
              <div className="mb-1.5 font-mono text-[10px] text-slate-300">
                DEFAULT BROADCAST DECKS (CH 00–06)
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto">
                {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                  const d = getBroadcastChannelDeck(idx);
                  const isSel = idx === chIdx;
                  const hasOv = Boolean(cfg.channelOverrides[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => agent.selectDeviceChannel(idx)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left ${
                        isSel
                          ? 'border-[#06B6D4]/80 bg-[#090D16]'
                          : 'border-slate-800/70 bg-[#090D16]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[9.5px]">
                        <span className="text-[#06B6D4]">
                          CH {d.knobLabel} · {d.shortName}
                        </span>
                        <span className={hasOv ? 'text-[#EC4899]' : 'text-slate-500'}>
                          {hasOv ? 'CUSTOMIZED' : `${d.slides.length} slides`}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-medium text-slate-200">
                        {d.headerTitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#06B6D4]">
                    CH {activeDeck.knobLabel} · {activeDeck.headerTitle}
                  </span>
                  <span className="text-slate-400">{activeDeck.welcomeKicker}</span>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="text-[13px] font-semibold text-slate-100">
                    {activeDeck.welcomeTitle}
                  </div>
                  <div className="mt-1 text-[10.5px] text-slate-400">
                    {activeDeck.welcomeSubtitle}
                  </div>
                  <div className="mt-2.5 border-t border-slate-800 pt-2">
                    <div className="font-mono text-[9.5px] text-[#EC4899]">
                      ACTIVE SLIDE PREVIEW ({activeSlide?.title})
                    </div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-300">
                      {activeSlide?.narration}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                <span>All 7 public broadcast decks sync live outside the Vault.</span>
                <button
                  type="button"
                  onClick={() => void agent.resetDeviceCmsToDefaults()}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-[#090D16] px-2 py-1 text-slate-300 hover:border-[#EC4899]/60"
                >
                  <RefreshCw className="h-3 w-3" /> Reset Defaults
                </button>
              </div>
            </div>
          </div>
        )}

        {toolId === 'dcms-studios' && (
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            <div className="col-span-6 grid grid-cols-2 gap-2 overflow-hidden">
              {STUDIOS.map((st, idx) => {
                const ov = cfg.studioOverrides[idx];
                const isSel = idx === agent.selectedDeviceStudioIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => agent.selectDeviceStudio(idx)}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 text-left ${
                      isSel
                        ? 'border-[#EC4899]/80 bg-[#0F172A]'
                        : 'border-slate-800/80 bg-[#0F172A]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[9.5px]">
                      <span className="text-slate-400">STUDIO {st.number}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: ov?.accentHex || st.accentHex }}
                      />
                    </div>
                    <div className="mt-1 font-mono text-[13px] font-semibold text-slate-100">
                      {ov?.name || st.name}
                    </div>
                    <div className="mt-0.5 truncate text-[9.5px] text-slate-400">
                      {ov?.tagline || st.tagline}
                    </div>
                    <div className="mt-1.5 font-mono text-[8.5px] text-[#06B6D4]">
                      {ov ? 'CUSTOM OVERRIDE ACTIVE' : `${st.tools.length} AV tools · Default`}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="col-span-6 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#EC4899]">
                    EXTERNAL STUDIO {activeStudio.number} INSPECTOR
                  </span>
                  <span className="text-[#10B981]">OUTSIDE VAULT</span>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                  <div className="font-mono text-[15px] font-semibold text-slate-100">
                    {activeStudioOv?.name || activeStudio.name}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-300">
                    {activeStudioOv?.tagline || activeStudio.tagline}
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[9.5px]">
                    {activeStudio.tools.slice(0, 6).map((t, i) => (
                      <div
                        key={t.id}
                        className="rounded border border-slate-800/80 bg-[#0F172A] px-2 py-1 text-slate-300"
                      >
                        0{i + 1} · {t.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-3 py-2 font-mono text-[9.5px] text-slate-400">
                Customize Studio Display Name, Tagline, Accent Color & Banner Text in Settings → Device CMS.
              </div>
            </div>
          </div>
        )}

        {toolId === 'dcms-identity' && (
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            <div className="col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#06B6D4]">
                  <span>EXTERNAL DEVICE SHELL & BRANDING</span>
                  <span>LIVE OUTSIDE VAULT</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                    <div className="font-mono text-[9px] text-slate-400">STATION CALL-SIGN</div>
                    <div className="mt-0.5 font-mono text-[14px] font-semibold text-slate-100">
                      {cfg.identity.stationCallSign}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                    <div className="font-mono text-[9px] text-slate-400">PRIMARY / SECONDARY HEX</div>
                    <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-slate-200">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: cfg.identity.defaultAccentHex }}
                      />
                      {cfg.identity.defaultAccentHex}
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: cfg.identity.defaultSecondaryHex }}
                      />
                      {cfg.identity.defaultSecondaryHex}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="font-mono text-[9px] text-slate-400">WORKSTATION BANNER</div>
                  <div className="mt-0.5 text-[12px] font-medium text-slate-100">
                    {cfg.identity.workstationBanner}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="font-mono text-[9px] text-slate-400">MARQUEE BROADCAST TICKER</div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-[#06B6D4]">
                    {cfg.identity.marqueeTicker}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="font-mono text-[9px] text-slate-400">EPUB CHANNEL GUIDE HEADLINE</div>
                  <div className="mt-0.5 text-[11px] text-slate-200">
                    {cfg.identity.epubGuideHeadline}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void agent.cycleDeviceCmsAccentPreset()}
                  className="flex-1 rounded-lg border border-[#EC4899]/50 bg-[#EC4899]/15 py-1.5 font-mono text-[10px] text-[#EC4899]"
                >
                  Cycle Palette Preset
                </button>
                <button
                  type="button"
                  onClick={() => void agent.resetDeviceCmsToDefaults()}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] py-1.5 font-mono text-[10px] text-slate-300"
                >
                  Restore Factory Defaults
                </button>
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-between rounded-xl border border-[#10B981]/35 bg-[#0F172A] p-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#10B981]">
                  <Lock className="h-3.5 w-3.5" /> VAULT ISOLATION GUARANTEE
                </div>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-300">
                  Every external screen—Intro Video, CH 00–06 Broadcasts, EPUB Guide, Global AV Studios 01–06, and Device Shell—is 100% customizable here. The Vault Core, Crypt, Data-Bank, Library CMS, CRM, ERP, and Registrar remain cryptographically isolated and untouched.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void agent.sealDeviceCmsToCrypt()}
                className="w-full rounded-lg border border-[#06B6D4]/50 bg-[#06B6D4]/15 py-2 font-mono text-[10px] font-semibold text-[#06B6D4]"
              >
                Seal Device Customization Profile to Crypt
              </button>
            </div>
          </div>
        )}

        {toolId === 'dcms-guardrail' && (
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            <div className="col-span-6 flex flex-col justify-between rounded-xl border border-[#06B6D4]/40 bg-[#0F172A] p-3">
              <div className="font-mono text-[10.5px] font-semibold text-[#06B6D4]">
                100% CUSTOMIZABLE EXTERNAL DEVICE SURFACES
              </div>
              <div className="my-2 flex-1 space-y-1.5 font-mono text-[10px]">
                {[
                  ['CH 00 Welcome Intro Video (9 Scenes)', 'LIVE EDITABLE'],
                  ['CH 01–06 Broadcast Decks & Policies', 'LIVE EDITABLE'],
                  ['EPUB Channel Guide Headline & Labels', 'LIVE EDITABLE'],
                  ['Global AV Studios 01–06 Names & Accents', 'LIVE EDITABLE'],
                  ['Device Call-Sign, Banner & Marquee Ticker', 'LIVE EDITABLE'],
                  ['External CRT Theme Accent Swatches', 'LIVE EDITABLE'],
                ].map(([label, badge]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5"
                  >
                    <span className="text-slate-200">{label}</span>
                    <span className="text-[#10B981]">{badge}</span>
                  </div>
                ))}
              </div>
              <div className="font-mono text-[9px] text-slate-400">
                Changes persist locally via Device CMS store with zero remote calls.
              </div>
            </div>

            <div className="col-span-6 flex flex-col justify-between rounded-xl border border-[#10B981]/40 bg-[#0F172A] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#10B981]">
                <Lock className="h-3.5 w-3.5" /> PROTECTED VAULT CORE (IMMUTABLE)
              </div>
              <div className="my-2 flex-1 space-y-1.5 font-mono text-[10px]">
                {[
                  ['Vault Core (00) · Data-Bank & Crypt', 'ISOLATED · LOCKED'],
                  ['Left Knob #01 · Library CMS Engine', 'ISOLATED · LOCKED'],
                  ['Left Knob #02 · Sovereign CRM DAG', 'ISOLATED · LOCKED'],
                  ['Left Knob #03 · Enterprise ERP Engine', 'ISOLATED · LOCKED'],
                  ['Left Knob #04 · Sovereign Registrar', 'ISOLATED · LOCKED'],
                  ['Cryptographic Signing & Ledger Chain', 'ISOLATED · LOCKED'],
                ].map(([label, badge]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-lg border border-[#10B981]/25 bg-[#090D16] px-2.5 py-1.5"
                  >
                    <span className="text-slate-300">{label}</span>
                    <span className="text-[#F59E0B]">{badge}</span>
                  </div>
                ))}
              </div>
              <div className="font-mono text-[9px] text-[#10B981]">
                vaultBoundaryLocked = true · Verified local runtime guardrail.
              </div>
            </div>
          </div>
        )}

        {/* Fixed Status Bar */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-800/80 pt-1.5 font-mono text-[9.5px] text-slate-400 tabular-nums">
          <div className="flex items-center gap-3">
            <span>
              KNOB L <strong className="text-[#EC4899]">06 DEVICE CMS</strong>
            </span>
            <span>·</span>
            <span>
              EXTERNAL SURFACES{' '}
              <strong className="text-[#06B6D4]">
                {dm.customizedSurfacesCount}/{dm.customizableSurfacesTotal} CUSTOM
              </strong>
            </span>
            <span>·</span>
            <span>
              VAULT GUARD <strong className="text-[#10B981]">100% LOCKED</strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>◄/► STEP · BTN 3 STEP/THEME · BTN 5 SEAL · SETTINGS: EDIT LIVE</span>
            <span className="font-semibold text-[#10B981]">REMOTE CALLS: 0</span>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // LEFT KNOB #01: LIBRARY CONTENT MANAGEMENT SYSTEM (DATA REFINEMENT -> DATA-BANK)
  // ===========================================================================
  const cm = agent.cmsMetrics;
  const sel = agent.selectedCmsRecord;
  const modeTitle =
    toolId === 'lib-dashboard'
      ? '01 · CMS REFINEMENT DASHBOARD'
      : toolId === 'lib-books'
        ? '02 · CONTENT STUDIO (.av FORMULATION)'
        : toolId === 'lib-statistics'
          ? '03 · ENTERPRISE REFINEMENT PIPELINE'
          : toolId === 'lib-members'
            ? '04 · AUDIENCE & CRM SYNC'
            : toolId === 'lib-settings'
              ? '05 · FORMULATION & SCHEMA RULES'
              : toolId === 'lib-security'
                ? '06 · PROVENANCE & ED25519 SIGNING'
                : toolId === 'lib-help'
                  ? '07 · SOVEREIGN LIFECYCLE MAP'
                  : '08 · PUBLISH TO DATA-BANK & SEAL';

  const trendW = 320;
  const trendH = 148;
  const padX = 20;
  const padY = 18;
  const trendPts = cm.dailyTrend;
  const refinedLine = trendPts
    .map((p, i) => {
      const x = padX + (i / Math.max(1, trendPts.length - 1)) * (trendW - padX * 2);
      const y = trendH - padY - (p.refinedSignalsK / 100) * (trendH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const avcLine = trendPts
    .map((p, i) => {
      const x = padX + (i / Math.max(1, trendPts.length - 1)) * (trendW - padX * 2);
      const y = trendH - padY - (p.formulatedAvcK / 100) * (trendH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      data-testid="vault-library-view"
      className="flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#090D16] p-2.5"
    >
      {/* Top Workbench Header Strip */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-1.5 font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
          <span className="font-semibold tracking-wider text-slate-100">
            LIBRARY CMS · {modeTitle}
          </span>
          <span className="rounded border border-[#06B6D4]/35 bg-[#06B6D4]/10 px-1.5 py-0.5 text-[9px] text-[#06B6D4]">
            STAGE FILTER: {agent.cmsStageFilter.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[9.5px] text-slate-400 tabular-nums">
          <span className="text-[#10B981]">
            DATA-BANK: {agent.dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC
          </span>
          <span>·</span>
          <span className="text-[#818CF8]">CRM ENGAGEMENTS: {cm.totalCrmEngagements}</span>
          <span>·</span>
          <span className="text-[#10B981]">REMOTE CALLS: 0</span>
        </div>
      </div>

      {/* RIGHT KNOB 01: DATA-BANK-STYLE CMS REFINEMENT & FORMULATION DASHBOARD */}
      {toolId === 'lib-dashboard' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5">
          {/* Row 1: 7 Data-Bank-Style KPI Ring Cards */}
          <div className="grid shrink-0 grid-cols-7 gap-2">
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Refinement
              </div>
              <div className="my-1 flex items-center justify-between gap-1.5">
                <RingGauge pct={cm.avgRefinementPct} color="#F97316" />
                <div className="min-w-0 text-right">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {cm.avgRefinementPct}%
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#F97316]">Target 85%</div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Signal / Noise
              </div>
              <div className="my-1 flex items-center justify-between gap-1.5">
                <RingGauge pct={cm.avgSignalToNoisePct} color="#0EA5E9" />
                <div className="min-w-0 text-right">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {cm.avgSignalToNoisePct}%
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#0EA5E9]">Cleaned</div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Schema Pass
              </div>
              <div className="my-1 flex items-center justify-between gap-1.5">
                <RingGauge pct={cm.avgSchemaCompliancePct} color="#06B6D4" />
                <div className="min-w-0 text-right">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {cm.avgSchemaCompliancePct}%
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#06B6D4]">.av Ready</div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Data-Bank Push
              </div>
              <div className="my-1 flex items-center justify-between gap-1.5">
                <RingGauge pct={cm.dataBankPushRatePct} color="#10B981" />
                <div className="min-w-0 text-right">
                  <div className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                    {cm.publishedCount}/{cm.totalRecords}
                  </div>
                </div>
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#10B981]">Minted</div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-[#10B981]/35 bg-[#0F172A] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="truncate">Yield Pool</span>
                <Database className="h-4 w-4 shrink-0 text-[#10B981]" />
              </div>
              <div className="my-1 truncate font-mono text-lg font-bold leading-none text-[#10B981] tabular-nums">
                {cm.totalProjectedAvc.toLocaleString()} ΛVC
              </div>
              <div className="truncate font-mono text-[9px] text-slate-400 tabular-nums">
                ≈ ${cm.totalProjectedUsdK}K equity
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="truncate">Formulated</span>
                <Layers className="h-4 w-4 shrink-0 text-[#818CF8]" />
              </div>
              <div className="my-1 font-mono text-lg font-bold leading-none text-white tabular-nums">
                {cm.refinedCount} / {cm.totalRecords}
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#818CF8] tabular-nums">
                {cm.pipelineVelocityMultiplier}× velocity
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="truncate">CRM Engage</span>
                <Users className="h-4 w-4 shrink-0 text-[#EC4899]" />
              </div>
              <div className="my-1 font-mono text-lg font-bold leading-none text-white tabular-nums">
                {cm.totalCrmEngagements}
              </div>
              <div className="truncate font-mono text-[9px] font-semibold text-[#EC4899]">Tracked in #02</div>
            </div>
          </div>

          {/* Row 2: 3 Middle Analytical Panels (Data-Bank Mirror — full-height charts & visuals) */}
          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
            {/* Left Col 4: Daily Refinement & Formulation Trend */}
            <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
              <div className="flex shrink-0 items-center justify-between">
                <span className="text-xs font-semibold text-slate-100">
                  Daily Refinement & ΛVC Formulation
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#06B6D4]">SIGNAL → ASSET</span>
              </div>
              <div className="my-1.5 min-h-0 flex-1">
                <svg viewBox={`0 0 ${trendW} ${trendH}`} className="h-full w-full overflow-visible">
                  <defs>
                    <linearGradient id="cmsRefGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[28, 66, 104].map((y) => (
                    <line
                      key={y}
                      x1="14"
                      y1={y}
                      x2={trendW - 14}
                      y2={y}
                      stroke="#1E293B"
                      strokeDasharray="3 3"
                    />
                  ))}
                  <polygon
                    fill="url(#cmsRefGrad)"
                    points={`${padX},${trendH - padY} ${refinedLine} ${trendW - padX},${trendH - padY}`}
                  />
                  <polyline fill="none" stroke="#06B6D4" strokeWidth="2.8" points={refinedLine} />
                  <polyline fill="none" stroke="#10B981" strokeWidth="2.8" points={avcLine} />
                  {trendPts.map((p, i) => {
                    const x = padX + (i / Math.max(1, trendPts.length - 1)) * (trendW - padX * 2);
                    const y = trendH - padY - (p.refinedSignalsK / 100) * (trendH - padY * 2);
                    return (
                      <g key={p.dateLabel}>
                        <circle cx={x} cy={y} r="3.8" fill="#06B6D4" stroke="#090D16" strokeWidth="1.4" />
                        <text
                          x={x}
                          y={trendH - 3}
                          textAnchor="middle"
                          className="fill-slate-400 font-mono text-[8.5px]"
                        >
                          {p.dateLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex shrink-0 items-center justify-between font-mono text-[10px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#06B6D4]" /> Refined Signals
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Data-Bank ΛVC
                </span>
              </div>
            </div>

            {/* Center Col 4: Refinement Yield vs Target by Channel */}
            <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
              <div className="flex shrink-0 items-center justify-between">
                <span className="text-xs font-semibold text-slate-100">
                  Channel Formulation vs Target (85%)
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#F97316]">QUALITY</span>
              </div>
              <div className="my-1.5 flex min-h-0 flex-1 items-end gap-3 px-1 pt-2">
                {cm.channelBars.map((bar) => (
                  <div key={bar.id} className="flex h-full flex-1 flex-col items-center gap-1.5">
                    <span className="shrink-0 font-mono text-[10.5px] font-semibold text-slate-200 tabular-nums">
                      {bar.fulfillmentPct}%
                    </span>
                    <div className="relative flex min-h-0 w-full flex-1 items-end rounded-md bg-[#090D16] p-1">
                      <div
                        className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[#F97316]/65"
                        style={{ bottom: `${cm.targetThresholdPct}%` }}
                      />
                      <div
                        className="w-full rounded transition-all"
                        style={{
                          height: `${Math.max(12, bar.fulfillmentPct)}%`,
                          backgroundColor: bar.colorHex,
                        }}
                      />
                    </div>
                    <span className="shrink-0 truncate font-mono text-[9.5px] text-slate-300">
                      {bar.channel}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex shrink-0 items-center justify-between font-mono text-[10px] text-slate-400">
                <span>5 Content Channels</span>
                <span className="font-semibold text-[#F97316]">Dashed = 85% Data-Bank Gate</span>
              </div>
            </div>

            {/* Right Col 4: Pipeline Stage SOV + Enterprise ERP Lifecycle Strip */}
            <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3.5">
              <div className="flex shrink-0 items-center justify-between">
                <span className="text-xs font-semibold text-slate-100">
                  Formulation Stage Share (SOV %)
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#10B981]">→ DATA-BANK</span>
              </div>
              <div className="mt-2 flex h-4 w-full shrink-0 overflow-hidden rounded-full bg-[#090D16]">
                {cm.stageShareRows.map((row) => (
                  <div
                    key={row.id}
                    style={{ width: `${row.sharePct}%`, backgroundColor: row.colorHex }}
                  />
                ))}
              </div>
              <div className="my-2 flex min-h-0 flex-1 flex-col justify-evenly">
                {cm.stageShareRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between font-mono text-[11px]"
                  >
                    <span className="flex items-center gap-2 text-slate-100">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.colorHex }}
                      />
                      {row.label}
                    </span>
                    <span className="font-semibold text-slate-300 tabular-nums">
                      {row.badgeText} ({row.sharePct}%)
                    </span>
                  </div>
                ))}
              </div>
              <div className="shrink-0 rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2 font-mono text-[9.5px]">
                <div className="mb-1 flex items-center justify-between text-slate-400">
                  <span className="font-semibold">ERP ENTERPRISE FLOW</span>
                  <span className="text-[#06B6D4]">5 STAGES</span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[9px]">
                  {cm.erpFlowBreakdown.map((step) => (
                    <span
                      key={step.stage}
                      className="rounded px-1.5 py-0.5 font-semibold"
                      style={{
                        color: step.colorHex,
                        backgroundColor: `${step.colorHex}18`,
                      }}
                    >
                      {step.stage} ({step.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Formulations Queue + Active Artifact Inspector */}
          <div className="grid shrink-0 grid-cols-12 gap-2.5" style={{ height: '164px' }}>
            <div className="col-span-7 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] uppercase text-slate-400">
                <span>Active .av Formulations ({agent.filteredCmsRecords.length})</span>
                <span className="text-[#06B6D4]">Select to Refine or Publish to Data-Bank</span>
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {agent.filteredCmsRecords.map((rec, idx) => {
                  const isSel = sel?.id === rec.id;
                  const sColor = stageBadgeColor(rec.stage);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => agent.selectCmsRecord(idx)}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left font-mono text-[10.5px] transition-colors ${
                        isSel
                          ? 'border-[#06B6D4]/80 bg-[#090D16] text-slate-100'
                          : 'border-slate-800/70 bg-[#090D16]/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-semibold text-slate-100">{rec.title}</span>
                      </span>
                      <div className="ml-2 flex shrink-0 items-center gap-2.5 tabular-nums">
                        <span
                          className="rounded px-1.5 py-0.5 text-[9.5px] font-semibold"
                          style={{ color: sColor, backgroundColor: `${sColor}1A` }}
                        >
                          {rec.stage}
                        </span>
                        <span className="text-slate-400">ERP:{rec.linkedErpStage}</span>
                        <span className="font-semibold text-[#10B981]">{rec.projectedAvcYield} ΛVC</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
              {sel ? (
                <>
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="truncate font-semibold text-[#06B6D4]">{sel.fileName}</span>
                      <span className="shrink-0 font-semibold text-[#10B981]">
                        {sel.refinementScorePct}% · {sel.projectedAvcYield} ΛVC
                      </span>
                    </div>
                    <div className="mt-1.5 truncate rounded bg-[#090D16] px-2.5 py-1.5 font-mono text-[10px] text-[#818CF8]">
                      {sel.formulaSpec}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
                      <span>
                        ERP: <strong className="text-slate-200">{sel.linkedErpProjectCode}</strong> (
                        {sel.linkedErpStage})
                      </span>
                      <span>
                        CRM: <strong className="text-[#EC4899]">{sel.crmEngagements}</strong> engagements
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => void agent.refineSelectedCmsRecord()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#06B6D4]/45 bg-[#06B6D4]/15 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#06B6D4] hover:bg-[#06B6D4]/25"
                    >
                      <Sliders className="h-3.5 w-3.5" /> Refine +1
                    </button>
                    <button
                      type="button"
                      onClick={() => void agent.publishSelectedCmsToDataBank()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#10B981] hover:bg-[#10B981]/25"
                    >
                      <Database className="h-3.5 w-3.5" /> Push Data-Bank
                    </button>
                  </div>
                </>
              ) : (
                <div className="font-mono text-[11px] text-slate-400">
                  No CMS formulation selected.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RIGHT KNOB 02: CONTENT STUDIO (.av FORMULATION & REFINEMENT WORKBENCH) */}
      {toolId === 'lib-books' && (
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
          <div className="col-span-5 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-2.5">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-300">
              <span>.AV CONTENT FORMULATIONS ({agent.filteredCmsRecords.length})</span>
              <span className="text-[#06B6D4]">DIM-B FILTER</span>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {agent.filteredCmsRecords.map((rec, idx) => {
                const isSel = sel?.id === rec.id;
                const sColor = stageBadgeColor(rec.stage);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => agent.selectCmsRecord(idx)}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left ${
                      isSel
                        ? 'border-[#06B6D4]/80 bg-[#090D16]'
                        : 'border-slate-800/80 bg-[#090D16]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[9px]">
                      <span className="text-slate-400">{rec.channel}</span>
                      <span style={{ color: sColor }}>{rec.stage}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-semibold text-slate-100">
                      {rec.title}
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-slate-400">
                      <span>{rec.fileName}</span>
                      <span className="text-[#10B981]">{rec.projectedAvcYield} ΛVC</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
            {sel && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#06B6D4]">{sel.fileName}</span>
                    <span
                      className="rounded px-2 py-0.5 text-[9px] font-semibold"
                      style={{
                        color: stageBadgeColor(sel.stage),
                        backgroundColor: `${stageBadgeColor(sel.stage)}22`,
                      }}
                    >
                      {sel.stage}
                    </span>
                  </div>
                  <div className="text-[14px] font-semibold text-slate-100">{sel.title}</div>
                  <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                    <div className="font-mono text-[9px] text-slate-400">DATA FORMULATION BODY</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                      {sel.bodyDraft}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                    <div className="font-mono text-[9px] text-[#818CF8]">FORMULA / SCHEMA SPEC</div>
                    <div className="mt-1 font-mono text-[10.5px] text-slate-100">
                      {sel.formulaSpec}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[9.5px]">
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
                      <div className="text-slate-400">Refinement</div>
                      <div className="mt-0.5 text-[13px] font-semibold text-[#F97316]">
                        {sel.refinementScorePct}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
                      <div className="text-slate-400">Signal / Noise</div>
                      <div className="mt-0.5 text-[13px] font-semibold text-[#06B6D4]">
                        {sel.signalToNoisePct}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
                      <div className="text-slate-400">Data-Bank Mint</div>
                      <div className="mt-0.5 text-[13px] font-semibold text-[#10B981]">
                        +{sel.projectedAvcYield} ΛVC
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                    <span>SHA-256: {sel.contentHash.slice(0, 20)}…</span>
                    <span>ERP {sel.linkedErpProjectCode} · {sel.linkedErpStage}</span>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void agent.refineSelectedCmsRecord()}
                    className="flex-1 rounded-lg border border-[#06B6D4]/50 bg-[#06B6D4]/15 py-1.5 font-mono text-[10px] text-[#06B6D4]"
                  >
                    Refine +1 Stage
                  </button>
                  <button
                    type="button"
                    onClick={() => void agent.advanceSelectedCmsErpStage()}
                    className="flex-1 rounded-lg border border-[#818CF8]/50 bg-[#818CF8]/15 py-1.5 font-mono text-[10px] text-[#818CF8]"
                  >
                    Advance ERP Stage
                  </button>
                  <button
                    type="button"
                    onClick={() => void agent.publishSelectedCmsToDataBank()}
                    className="flex-1 rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 py-1.5 font-mono text-[10px] font-semibold text-[#10B981]"
                  >
                    Publish → Data-Bank
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* RIGHT KNOB 03: ENTERPRISE REFINEMENT PIPELINE (CONCEPT -> PRODUCTION -> REGISTRAR -> MARKET -> DATA-BANK) */}
      {toolId === 'lib-statistics' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5">
          <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
            {ERP_LIFECYCLE_STAGES.map((stage, sIdx) => {
              const items = agent.cmsRecords.filter((r) => r.linkedErpStage === stage);
              const stageColors = ['#EC4899', '#F59E0B', '#06B6D4', '#818CF8', '#10B981'];
              const col = stageColors[sIdx] ?? '#06B6D4';
              return (
                <div
                  key={stage}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-2"
                >
                  <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1 font-mono text-[9.5px]">
                    <span className="font-semibold" style={{ color: col }}>
                      0{sIdx + 1} {stage.toUpperCase()}
                    </span>
                    <span className="text-slate-400">{items.length}</span>
                  </div>
                  <div className="flex-1 space-y-1.5 overflow-y-auto">
                    {items.map((item) => {
                      const isSel = sel?.id === item.id;
                      const fullIdx = agent.filteredCmsRecords.findIndex((x) => x.id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (fullIdx >= 0) agent.selectCmsRecord(fullIdx);
                          }}
                          className={`w-full rounded-lg border p-2 text-left font-mono text-[9px] ${
                            isSel
                              ? 'border-[#06B6D4] bg-[#090D16]'
                              : 'border-slate-800/80 bg-[#090D16]/70'
                          }`}
                        >
                          <div className="truncate font-semibold text-slate-100">{item.title}</div>
                          <div className="mt-1 flex items-center justify-between text-[8.5px] text-slate-400">
                            <span>{item.linkedErpProjectCode}</span>
                            <span className="text-[#10B981]">{item.projectedAvcYield} ΛVC</span>
                          </div>
                        </button>
                      );
                    })}
                    {items.length === 0 && (
                      <div className="rounded-lg border border-dashed border-slate-800 p-2 text-center font-mono text-[8.5px] text-slate-500">
                        Stage clear
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] px-3 py-2 font-mono text-[10px]">
            <div className="flex items-center gap-2 text-slate-300">
              <GitBranch className="h-4 w-4 text-[#06B6D4]" />
              <span>
                ACTIVE: <strong className="text-slate-100">{sel?.fileName ?? 'None'}</strong> →{' '}
                <strong className="text-[#818CF8]">{sel?.linkedErpStage}</strong> (
                {sel?.linkedErpProjectCode})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void agent.advanceSelectedCmsErpStage()}
                className="rounded-lg border border-[#818CF8]/50 bg-[#818CF8]/15 px-3 py-1 text-[#818CF8]"
              >
                Advance Enterprise Stage
              </button>
              <button
                type="button"
                onClick={() => void agent.publishSelectedCmsToDataBank()}
                className="rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-3 py-1 text-[#10B981]"
              >
                Push Directly to Data-Bank
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RIGHT KNOB 04: AUDIENCE & CRM CONTENT ENGAGEMENT SYNC */}
      {toolId === 'lib-members' && (
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
          <div className="col-span-6 flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#EC4899]">
              <span>CRM COUNTERPARTIES ENGAGING WITH CONTENT (#02)</span>
              <span>{agent.crmClients.length} SIGNED .AV</span>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {agent.crmClients.map((cl) => (
                <div
                  key={cl.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2 font-mono text-[9.5px]"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100">{cl.name}</div>
                    <div className="truncate text-[8.5px] text-slate-400">
                      {cl.org} · {cl.handle}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[8.5px] ${
                        cl.consentStatus === 'ACTIVE'
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                      }`}
                    >
                      {cl.consentStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => void agent.logSelectedCmsEngagement(cl.name)}
                      className="rounded border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-2 py-0.5 text-[8.5px] text-[#06B6D4] hover:bg-[#06B6D4]/20"
                    >
                      + Log
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-6 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
            {sel && (
              <>
                <div className="space-y-2">
                  <div className="font-mono text-[10px] text-[#06B6D4]">
                    CONTENT ENGAGEMENT LEDGER · {sel.fileName}
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#090D16] p-3">
                    <div className="text-[13px] font-semibold text-slate-100">{sel.title}</div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[11px]">
                      <span className="text-slate-400">Total Verified Engagements</span>
                      <span className="text-[16px] font-semibold text-[#EC4899]">
                        {sel.crmEngagements}
                      </span>
                    </div>
                    <div className="mt-2.5 font-mono text-[9px] text-slate-400">
                      ENGAGED COUNTERPARTIES (SYNCED TO CRM #02)
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {sel.crmEngagedClients.map((name) => (
                        <span
                          key={name}
                          className="rounded border border-[#EC4899]/40 bg-[#EC4899]/10 px-2 py-0.5 font-mono text-[9.5px] text-[#EC4899]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void agent.logSelectedCmsEngagement()}
                  className="w-full rounded-lg border border-[#EC4899]/50 bg-[#EC4899]/15 py-2 font-mono text-[10px] font-semibold text-[#EC4899]"
                >
                  Record New CRM Engagement on Selected Artifact
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* RIGHT KNOB 05–08: RULES, PROVENANCE, LIFECYCLE MAP, PUBLISH & SEAL */}
      {(toolId === 'lib-settings' ||
        toolId === 'lib-security' ||
        toolId === 'lib-help' ||
        toolId === 'lib-logout') && (
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5">
          <div className="col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0F172A] p-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold text-[#06B6D4]">
                {toolId === 'lib-security' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : toolId === 'lib-help' ? (
                  <Cpu className="h-4 w-4" />
                ) : toolId === 'lib-logout' ? (
                  <Database className="h-4 w-4" />
                ) : (
                  <FileCode2 className="h-4 w-4" />
                )}
                <span>{modeTitle}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="text-slate-400">01 · LIBRARY CMS</div>
                  <div className="mt-1 text-slate-200">
                    Data refinement & .av formulation engine feeding the Data-Bank.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="text-slate-400">02 · SOVEREIGN CRM</div>
                  <div className="mt-1 text-slate-200">
                    Tracks signed counterparties who engage with formulated content.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="text-slate-400">03 · ENTERPRISE ERP</div>
                  <div className="mt-1 text-slate-200">
                    Automates Concept → Production → Registrar → Market → Data-Bank.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                  <div className="text-slate-400">06 · DEVICE CMS</div>
                  <div className="mt-1 text-slate-200">
                    100% customizes external device content while keeping Vault isolated.
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D16] px-3 py-2 font-mono text-[9.5px] text-slate-400">
              <span>RBAC Strict: {agent.libraryPolicy.rbacStrict ? 'ENFORCED' : 'STANDARD'}</span>
              <span>Schema Gate: {cm.targetThresholdPct}%</span>
              <span className="text-[#10B981]">ed25519 Verified</span>
            </div>
          </div>

          <div className="col-span-5 flex flex-col justify-between rounded-xl border border-[#10B981]/35 bg-[#0F172A] p-3">
            <div className="space-y-2 font-mono text-[10px]">
              <div className="flex items-center gap-1.5 font-semibold text-[#10B981]">
                <CheckCircle2 className="h-4 w-4" /> PUBLISH TO DATA-BANK CHECKPOINT
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5 text-slate-300">
                <div>Selected: {sel?.fileName ?? 'None'}</div>
                <div className="mt-1 text-[#06B6D4]">Stage: {sel?.stage ?? '—'}</div>
                <div className="mt-1 text-[#10B981]">
                  Mint Yield: +{sel?.projectedAvcYield ?? 0} ΛVC
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => void agent.publishSelectedCmsToDataBank()}
                className="w-full rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 py-2 font-mono text-[10px] font-semibold text-[#10B981]"
              >
                Publish Selected .av to Data-Bank (+ΛVC)
              </button>
              <button
                type="button"
                onClick={() => void agent.sealCmsToCrypt()}
                className="w-full rounded-lg border border-[#06B6D4]/50 bg-[#06B6D4]/15 py-2 font-mono text-[10px] text-[#06B6D4]"
              >
                Seal CMS Bundle to Vault Crypt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed CMS Status Bar */}
      <div className="flex shrink-0 items-center justify-between border-t border-slate-800/80 pt-1.5 font-mono text-[9.5px] text-slate-400 tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            KNOB L <strong className="text-[#06B6D4]">01 LIBRARY CMS</strong>
          </span>
          <span>·</span>
          <span>
            FORMULATIONS <strong className="text-slate-200">{cm.totalRecords} .av</strong>
          </span>
          <span>·</span>
          <span>
            DATA-BANK MINTED{' '}
            <strong className="text-[#10B981]">{cm.publishedCount} PUBLISHED</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span>◄/► SELECT · BTN 3 REFINE · BTN 4 PUSH DATA-BANK · BTN 5 SEAL</span>
          <span className="font-semibold text-[#10B981]">REMOTE CALLS: 0</span>
        </div>
      </div>
    </div>
  );
};
