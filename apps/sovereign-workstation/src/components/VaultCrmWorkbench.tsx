import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { truncateSha256 } from '../signatures/crmSovereignStore';
import type { AgentStudioController } from '../signatures/useAgentStudio';

interface VaultCrmWorkbenchProps {
  toolId: string;
  agent: AgentStudioController;
}

const ACCENT_GRADIENTS = {
  magenta: 'linear-gradient(90deg, #EC4899 0%, #D946EF 100%)',
  violet: 'linear-gradient(90deg, #8B5CF6 0%, #38BDF8 100%)',
  orange: 'linear-gradient(90deg, #F97316 0%, #F59E0B 100%)',
} as const;

const ACCENT_HEX = {
  magenta: '#EC4899',
  violet: '#8B5CF6',
  orange: '#FB923C',
  cyan: '#22D3EE',
} as const;

function buildSmoothAreaPath(values: number[], width: number, height: number): {
  linePath: string;
  areaPath: string;
  coords: { x: number; y: number }[];
} {
  const padX = 6;
  const padY = 10;
  const spanX = width - padX * 2;
  const spanY = height - padY * 2;
  const coords = values.map((v, idx) => {
    const x = padX + (idx / Math.max(1, values.length - 1)) * spanX;
    const y = height - padY - (Math.max(0, Math.min(100, v)) / 100) * spanY;
    return { x, y };
  });

  if (coords.length === 0) {
    return { linePath: '', areaPath: '', coords: [] };
  }

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${d} L ${last.x.toFixed(1)} ${(height - 2).toFixed(1)} L ${first.x.toFixed(1)} ${(height - 2).toFixed(1)} Z`;
  return { linePath: d, areaPath, coords };
}

function buildSparklinePoints(values: number[], width: number, height: number): string {
  const pad = 3;
  return values
    .map((v, idx) => {
      const x = pad + (idx / Math.max(1, values.length - 1)) * (width - pad * 2);
      const y = height - pad - (Math.max(0, Math.min(100, v)) / 100) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const VaultCrmWorkbench: React.FC<VaultCrmWorkbenchProps> = ({ toolId, agent }) => {
  const m = agent.crmDashboardMetrics;
  const sel = agent.selectedCrmClient;

  const modeLabel =
    toolId === 'crm-dashboard'
      ? '01 · CRM DASHBOARD'
      : toolId === 'crm-records'
        ? '02 · CLIENT RECORDS (READ)'
        : toolId === 'crm-tombstones'
          ? '03 · CONSENT TOMBSTONES (APPEND)'
          : '04 · COMMUNICATION LOGS (VERIFY)';

  // ---------------------------------------------------------------------------
  // RIGHT KNOB POS 01: 9-WIDGET SOVEREIGN CRM DASHBOARD (Reference-Inspired)
  // ---------------------------------------------------------------------------
  const renderDashboard = () => {
    // Widget 01: Radial segmented tick-ring progress (Active Consent %)
    const r1 = 42;
    const c1 = 2 * Math.PI * r1;
    const dash1 = c1 * (m.activeConsentPct / 100);

    // Widget 02: Dotted orbital progress dial (Proof Depth 1..32)
    const r2 = 42;
    const c2 = 2 * Math.PI * r2;
    const dash2 = c2 * (m.proofDepthPct / 100);

    // Widget 03: Concentric triple-arc rings
    const ringSpecs = [
      { r: 41, pct: m.ringCommsPct, color: '#8B5CF6', label: 'Signed .av' },
      { r: 34, pct: m.ringTombstonesPct, color: '#FB923C', label: 'Tombstones' },
      { r: 27, pct: m.ringGrantsPct, color: '#EC4899', label: 'Active' },
    ];

    // Widget 05: Layered waveforms (wide natural aspect ratio matching 5-col card)
    const waveW = 360;
    const waveH = 116;
    const wGrants = buildSmoothAreaPath(m.waveform.grants, waveW, waveH);
    const wComms = buildSmoothAreaPath(m.waveform.comms, waveW, waveH);
    const wTomb = buildSmoothAreaPath(m.waveform.tombstones, waveW, waveH);

    // Widget 09: Twin mini rings
    const miniR = 22;
    const miniC = 2 * Math.PI * miniR;

    return (
      <div
        data-testid="vault-crm-dashboard"
        className="grid min-h-0 flex-1 grid-cols-12 grid-rows-3 gap-2.5 overflow-hidden"
      >
        {/* CARD 01: Tick-Ring Consent Health Gauge (4 cols) */}
        <div className="col-span-4 flex min-h-0 items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-4 py-2.5">
          <div className="flex h-full min-w-0 flex-col justify-between py-0.5">
            <div>
              <div className="font-mono text-base font-bold leading-none text-[#EC4899] tabular-nums">01</div>
              <div className="mt-1 text-sm font-semibold leading-tight text-slate-100">Consent Health</div>
              <div className="mt-0.5 font-mono text-[10px] tracking-wider text-slate-400">ACTIVE .AV GRANTS</div>
            </div>
            <div className="space-y-1 font-mono text-[11px] font-semibold tabular-nums">
              <div className="text-[#10B981]">{m.activeClients} ACTIVE</div>
              <div className="text-[#FB923C]">{m.tombstoneClients} TOMBSTONE</div>
            </div>
          </div>
          <div className="flex h-full min-h-0 flex-1 items-center justify-end">
            <svg viewBox="0 0 108 108" className="h-full max-h-[158px] w-auto max-w-full aspect-square shrink-0">
              <defs>
                <linearGradient id="crmGrad01" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EC4899" />
                  <stop offset="55%" stopColor="#D946EF" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              {/* Outer subtle track */}
              <circle cx="54" cy="54" r={r1} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="2.8" />
              {/* Radial tick marks */}
              {Array.from({ length: 48 }).map((_, idx) => {
                const ang = (idx / 48) * Math.PI * 2 - Math.PI / 2;
                const filled = idx / 48 <= m.activeConsentPct / 100;
                const x1 = 54 + Math.cos(ang) * 32;
                const y1 = 54 + Math.sin(ang) * 32;
                const x2 = 54 + Math.cos(ang) * 37.2;
                const y2 = 54 + Math.sin(ang) * 37.2;
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={filled ? '#EC4899' : 'rgba(148,163,184,0.22)'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                );
              })}
              {/* Glowing progress arc */}
              <circle
                cx="54"
                cy="54"
                r={r1}
                fill="none"
                stroke="url(#crmGrad01)"
                strokeWidth="3.4"
                strokeDasharray={`${dash1} ${c1}`}
                strokeLinecap="round"
                transform="rotate(-90 54 54)"
              />
              <text
                x="54"
                y="52"
                textAnchor="middle"
                fill="#F472B6"
                fontSize="20"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
              >
                {m.activeConsentPct}%
              </text>
              <text
                x="54"
                y="64"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="6.8"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                PERSONHOOD OK
              </text>
            </svg>
          </div>
        </div>

        {/* CARD 02: Dotted Orbital Proof Depth Dial (4 cols) */}
        <div className="col-span-4 flex min-h-0 items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-4 py-2.5">
          <div className="flex h-full min-w-0 flex-col justify-between py-0.5">
            <div>
              <div className="font-mono text-base font-bold leading-none text-[#A855F7] tabular-nums">02</div>
              <div className="mt-1 text-sm font-semibold leading-tight text-slate-100">Merkle Depth</div>
              <div className="mt-0.5 font-mono text-[10px] tracking-wider text-slate-400">DIM-A · PWEH PROOF</div>
            </div>
            <div className="space-y-1 font-mono text-[11px] font-semibold tabular-nums">
              <div className="text-[#22D3EE]">{m.merkleDagNodes} DAG NODES</div>
              <div className="text-slate-400">{agent.crmSigningSuiteShort}</div>
            </div>
          </div>
          <div className="flex h-full min-h-0 flex-1 items-center justify-end">
            <svg viewBox="0 0 108 108" className="h-full max-h-[158px] w-auto max-w-full aspect-square shrink-0">
              <defs>
                <linearGradient id="crmGrad02" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EC4899" />
                  <stop offset="50%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#22D3EE" />
                </linearGradient>
              </defs>
              <circle cx="54" cy="54" r={r2} fill="none" stroke="rgba(139,92,246,0.22)" strokeWidth="2.2" />
              <circle cx="54" cy="54" r="30" fill="none" stroke="rgba(139,92,246,0.34)" strokeWidth="1.4" />
              {/* 24 orbital dots */}
              {Array.from({ length: 24 }).map((_, idx) => {
                const ang = (idx / 24) * Math.PI * 2 - Math.PI / 2;
                const active = idx / 24 <= m.proofDepthPct / 100;
                const cx = 54 + Math.cos(ang) * 36;
                const cy = 54 + Math.sin(ang) * 36;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={active ? 2.2 : 1.3}
                    fill={active ? '#F8FAFC' : 'rgba(139,92,246,0.45)'}
                  />
                );
              })}
              <circle
                cx="54"
                cy="54"
                r={r2}
                fill="none"
                stroke="url(#crmGrad02)"
                strokeWidth="3.2"
                strokeDasharray={`${dash2} ${c2}`}
                strokeLinecap="round"
                transform="rotate(-90 54 54)"
              />
              <text
                x="54"
                y="52"
                textAnchor="middle"
                fill="#C084FC"
                fontSize="17"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
              >
                D-{m.proofDepth}
              </text>
              <text
                x="54"
                y="64"
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="6.8"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                PWEH INCLUSION
              </text>
            </svg>
          </div>
        </div>

        {/* CARD 03: Concentric Triple-Arc Artifact Integrity Rings (4 cols) */}
        <div className="col-span-4 flex min-h-0 items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-4 py-2.5">
          <div className="flex h-full min-w-0 flex-col justify-between py-0.5">
            <div>
              <div className="font-mono text-base font-bold leading-none text-[#FB923C] tabular-nums">03</div>
              <div className="mt-1 text-sm font-semibold leading-tight text-slate-100">DAG Posture</div>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] font-medium tabular-nums">
              <div className="flex items-center gap-2 text-slate-100">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#EC4899]" />
                <span>{m.ringGrantsPct}% Grants</span>
              </div>
              <div className="flex items-center gap-2 text-slate-100">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#FB923C]" />
                <span>{m.ringTombstonesPct}% Tomb</span>
              </div>
              <div className="flex items-center gap-2 text-slate-100">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#8B5CF6]" />
                <span>{m.ringCommsPct}% Comms</span>
              </div>
            </div>
          </div>
          <div className="flex h-full min-h-0 flex-1 items-center justify-end">
            <svg viewBox="0 0 108 108" className="h-full max-h-[158px] w-auto max-w-full aspect-square shrink-0">
              <circle cx="54" cy="54" r="21" fill="#0B0C1A" stroke="rgba(34,211,238,0.28)" strokeWidth="1.2" />
              {ringSpecs.map((ring) => {
                const circ = 2 * Math.PI * ring.r;
                const dash = circ * (ring.pct / 100);
                return (
                  <g key={ring.label}>
                    <circle
                      cx="54"
                      cy="54"
                      r={ring.r}
                      fill="none"
                      stroke="rgba(148,163,184,0.14)"
                      strokeWidth="3.6"
                    />
                    <circle
                      cx="54"
                      cy="54"
                      r={ring.r}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="3.6"
                      strokeDasharray={`${dash} ${circ}`}
                      strokeLinecap="round"
                      transform="rotate(-90 54 54)"
                    />
                  </g>
                );
              })}
              <text
                x="54"
                y="56.5"
                textAnchor="middle"
                fill="#22D3EE"
                fontSize="7.6"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
              >
                ED25519
              </text>
            </svg>
          </div>
        </div>

        {/* CARD 04: Equalizer Vertical Pill-Bar Spectrum Chart (4 cols) */}
        <div className="col-span-4 flex flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-3.5 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-sm font-semibold text-[#EC4899] tabular-nums">04</span>
              <span className="text-[11px] font-medium text-slate-200">Artifact Spectrum</span>
            </div>
            <span className="font-mono text-[9px] text-slate-400 tabular-nums">
              {m.totalSignedComms} SIGNED .AV
            </span>
          </div>
          <div className="relative flex flex-1 items-end justify-between gap-[3px] pt-3 pb-0.5">
            {m.spectrumBars.map((bar) => (
              <div key={bar.id} className="relative flex h-full flex-1 flex-col items-center justify-end">
                {bar.peakLabel && (
                  <span className="pointer-events-none absolute -top-2.5 whitespace-nowrap font-mono text-[7.5px] text-slate-300">
                    {bar.peakLabel}
                  </span>
                )}
                <div
                  className="w-full rounded-full"
                  style={{
                    height: `${bar.heightPct}%`,
                    background:
                      bar.accent === 'magenta'
                        ? 'linear-gradient(180deg, #EC4899 0%, #8B5CF6 100%)'
                        : bar.accent === 'orange'
                          ? 'linear-gradient(180deg, #FB923C 0%, #EC4899 100%)'
                          : 'linear-gradient(180deg, #8B5CF6 0%, #3B82F6 100%)',
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* CARD 05: Layered Glowing Bezier Waveform Chart (5 cols) */}
        <div className="col-span-5 flex min-h-0 flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-4 py-2.5">
          <div className="flex shrink-0 items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-bold text-[#D946EF] tabular-nums">05</span>
              <span className="text-xs font-semibold text-slate-100">Consent & Proof Velocity</span>
            </div>
            <span className="font-mono text-[10px] font-medium text-[#22D3EE]">PWEH MERKLE STREAM</span>
          </div>
          <div className="my-1 min-h-0 flex-1">
            <svg
              viewBox={`0 0 ${waveW} ${waveH}`}
              className="h-full w-full overflow-visible"
            >
              <defs>
                <linearGradient id="waveMagenta" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#EC4899" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#EC4899" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="waveViolet" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="waveOrange" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FB923C" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#FB923C" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[26, 58, 90].map((gy) => (
                <line
                  key={gy}
                  x1="6"
                  y1={gy}
                  x2={waveW - 6}
                  y2={gy}
                  stroke="rgba(148,163,184,0.12)"
                  strokeDasharray="3 4"
                />
              ))}
              <path d={wGrants.areaPath} fill="url(#waveViolet)" />
              <path d={wComms.areaPath} fill="url(#waveMagenta)" />
              <path d={wTomb.areaPath} fill="url(#waveOrange)" />
              <path d={wGrants.linePath} fill="none" stroke="#8B5CF6" strokeWidth="2.5" />
              <path d={wComms.linePath} fill="none" stroke="#EC4899" strokeWidth="2.5" />
              <path d={wTomb.linePath} fill="none" stroke="#FB923C" strokeWidth="2.2" />
              {[wGrants.coords[4], wComms.coords[3], wTomb.coords[2]].map(
                (pt, idx) =>
                  pt && (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r="4"
                      fill="#F8FAFC"
                      stroke={idx === 0 ? '#8B5CF6' : idx === 1 ? '#EC4899' : '#FB923C'}
                      strokeWidth="2"
                    />
                  ),
              )}
            </svg>
          </div>
          <div className="flex shrink-0 items-center justify-between border-t border-slate-800/70 pt-1.5 font-mono text-[10.5px] font-medium tabular-nums">
            <span className="flex items-center gap-1.5 text-slate-100">
              <span className="h-2 w-2 rounded-full bg-[#EC4899]" />
              {m.activeClients} Active Grants
            </span>
            <span className="flex items-center gap-1.5 text-slate-100">
              <span className="h-2 w-2 rounded-full bg-[#FB923C]" />
              {m.tombstoneClients} Tombstones
            </span>
            <span className="flex items-center gap-1.5 text-slate-100">
              <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
              {m.merkleDagNodes} DAG Nodes
            </span>
          </div>
        </div>

        {/* CARD 06: Hardware Console Parameter Sliders (3 cols) */}
        <div className="col-span-3 flex flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-3 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-sm font-semibold text-[#FB923C] tabular-nums">06</span>
              <span className="text-[10.5px] font-medium text-slate-200">Console Tuners</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
            </div>
          </div>
          <div className="space-y-2.5 py-0.5">
            {m.sliders.map((sl) => {
              const pct = Math.max(12, Math.min(92, Math.round((sl.value / Math.max(1, sl.max)) * 100)));
              return (
                <div key={sl.id}>
                  <div className="mb-1 flex items-center justify-between font-mono text-[8.5px] text-slate-400">
                    <span>{sl.label}</span>
                    <span className="text-slate-200 tabular-nums">{sl.value}</span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-slate-200/90">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: ACCENT_GRADIENTS[sl.accent],
                      }}
                    />
                    <div
                      className="absolute top-1/2 flex h-4.5 w-4.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-[#F8FAFC] font-mono text-[8px] font-bold text-[#0F172A] tabular-nums shadow"
                      style={{
                        left: `${pct}%`,
                        borderColor: ACCENT_HEX[sl.accent],
                      }}
                    >
                      {sl.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CARD 07: Multi-Series Sparkline Metrics Table (4 cols) */}
        <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-4 py-2.5">
          <div className="flex shrink-0 items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-bold text-[#EC4899] tabular-nums">07</span>
              <span className="text-xs font-semibold text-slate-100">Ledger Telemetry</span>
            </div>
            <span className="font-mono text-[9.5px] font-medium text-[#FB923C]">LOCAL .AV STATS</span>
          </div>
          <div className="mt-1 flex min-h-0 flex-1 flex-col justify-evenly">
            {m.sparklines.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-12 items-center gap-2 font-mono text-xs tabular-nums"
              >
                <span className="col-span-4 truncate font-semibold text-slate-100">{row.valueDisplay}</span>
                <svg viewBox="0 0 120 26" className="col-span-5 h-7 w-full overflow-visible">
                  <polyline
                    fill="none"
                    stroke={row.accentHex}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={buildSparklinePoints(row.points, 120, 26)}
                  />
                </svg>
                <span
                  className="col-span-3 text-right text-[11px] font-semibold"
                  style={{ color: row.positive ? '#10B981' : '#FB923C' }}
                >
                  {row.deltaLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CARD 08: Cryptographic Event Calendar Grid (4 cols) */}
        <div className="col-span-4 flex flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-3.5 py-2">
          <div className="flex items-center justify-between border-b border-[#EC4899]/35 pb-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-sm font-semibold text-[#EC4899] tabular-nums">08</span>
              <span className="text-[11px] font-medium text-slate-200">Consent Calendar</span>
            </div>
            <span className="font-mono text-[8.5px] text-slate-400">DEC 2026</span>
          </div>
          <div className="grid grid-cols-7 gap-y-0.5 text-center font-mono text-[8.5px] tabular-nums">
            {['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].map((d) => (
              <span key={d} className="text-[7.5px] text-[#EC4899]/80">
                {d}
              </span>
            ))}
            {m.calendarDays.slice(0, 21).map((cell) => {
              const bg =
                cell.eventKind === 'tombstone'
                  ? 'bg-[#FB923C] text-[#090D16] font-bold'
                  : cell.eventKind === 'verified'
                    ? 'bg-[#EC4899] text-white font-bold'
                    : cell.eventKind === 'grant'
                      ? 'bg-[#8B5CF6] text-white font-bold'
                      : 'text-slate-400';
              return (
                <div key={cell.day} className="flex items-center justify-center">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[8px] ${bg}`}
                  >
                    {cell.day}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between font-mono text-[8px] text-slate-400">
            <span className="text-[#8B5CF6]">● GRANT</span>
            <span className="text-[#FB923C]">● TOMBSTONE</span>
            <span className="text-[#EC4899]">● VERIFIED</span>
          </div>
        </div>

        {/* CARD 09: Composite Dot-Matrix DAG & Twin Mini Rings (4 cols) */}
        <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#160F2A] via-[#0E0F21] to-[#090B17] px-3.5 py-2.5">
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-bold text-[#FB923C] tabular-nums">09</span>
              <span className="text-xs font-semibold text-slate-100">PWEH Node Matrix</span>
            </div>
            <span className="truncate font-mono text-[9.5px] font-medium text-[#22D3EE]">
              {sel ? sel.fileName : 'LOCAL VAULT'}
            </span>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-12 items-stretch gap-2.5 pt-2">
            {/* Left 5 cols: 4x7 glowing dot-matrix filling card height cleanly */}
            <div className="col-span-5 flex min-w-0 flex-col justify-between rounded-lg border border-[#8B5CF6]/30 bg-[#090B17]/85 p-2">
              <div className="grid flex-1 grid-cols-7 place-items-center gap-1">
                {m.dotMatrix.map((dot) => (
                  <span
                    key={dot.id}
                    className="aspect-square w-full max-w-[12px] rounded-full"
                    style={{
                      backgroundColor: dot.active
                        ? ACCENT_HEX[dot.accent]
                        : 'rgba(148,163,184,0.16)',
                    }}
                  />
                ))}
              </div>
              <div className="mt-1.5 truncate font-mono text-[9px] font-semibold text-slate-300 tabular-nums">
                {m.merkleDagNodes} PWEH NODES
              </div>
            </div>

            {/* Right 7 cols: Enlarged twin radial rings + taller micro equalizer bars */}
            <div className="col-span-7 flex min-h-0 flex-col justify-between gap-1.5">
              <div className="flex min-h-0 flex-1 items-center justify-around gap-1">
                <svg viewBox="0 0 54 54" className="h-full max-h-[76px] w-auto aspect-square">
                  <circle cx="27" cy="27" r={miniR} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="3.2" />
                  <circle
                    cx="27"
                    cy="27"
                    r={miniR}
                    fill="none"
                    stroke="#FB923C"
                    strokeWidth="3.4"
                    strokeDasharray={`${miniC * (m.verifiedSigPct / 100)} ${miniC}`}
                    strokeLinecap="round"
                    transform="rotate(-90 27 27)"
                  />
                  <text
                    x="27"
                    y="27"
                    textAnchor="middle"
                    fill="#FB923C"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {m.verifiedSigPct}%
                  </text>
                  <text
                    x="27"
                    y="35.5"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="5.2"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    ED25519
                  </text>
                </svg>

                <svg viewBox="0 0 54 54" className="h-full max-h-[76px] w-auto aspect-square">
                  <circle cx="27" cy="27" r={miniR} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="3.2" />
                  <circle
                    cx="27"
                    cy="27"
                    r={miniR}
                    fill="none"
                    stroke="#EC4899"
                    strokeWidth="3.4"
                    strokeDasharray={`${miniC} ${miniC}`}
                    strokeLinecap="round"
                    transform="rotate(-90 27 27)"
                  />
                  <text
                    x="27"
                    y="27"
                    textAnchor="middle"
                    fill="#F472B6"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    100%
                  </text>
                  <text
                    x="27"
                    y="35.5"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="5.2"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    LOCAL
                  </text>
                </svg>
              </div>
              <div className="flex h-9 shrink-0 items-end gap-[3px] px-1">
                {m.microBars.map((b, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full"
                    style={{
                      height: `${b.heightPct}%`,
                      backgroundColor: ACCENT_HEX[b.accent],
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // RIGHT KNOB POS 02: CLIENT RECORDS (READ-ONLY TWO-PANE WORKBENCH)
  // ---------------------------------------------------------------------------
  const renderClientRecords = () => (
    <div
      data-testid="vault-crm-records-view"
      className="grid min-h-0 flex-1 grid-cols-12 gap-3 overflow-hidden"
    >
      {/* Left Panel (6 cols): Signed Client Artifacts (.av) Table */}
      <div className="col-span-6 flex min-h-0 flex-col rounded-xl border border-[#06B6D4]/30 bg-[#0B101D] p-3">
        <div className="flex items-center justify-between border-b border-slate-800/90 pb-2">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#22D3EE]">
            Signed Client Artifacts (.av) · {agent.crmClients.length} Records
          </span>
          <span className="font-mono text-[9.5px] text-slate-400 tabular-nums">
            ◄/► STEP · READ-ONLY
          </span>
        </div>

        {/* Column Headers */}
        <div className="mt-2 grid grid-cols-12 gap-1.5 border-b border-slate-800/80 px-2 pb-1.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-400">
          <span className="col-span-3">Name</span>
          <span className="col-span-2">Artifact ID</span>
          <span className="col-span-2">Consent</span>
          <span className="col-span-2">Signature</span>
          <span className="col-span-2">Last Event</span>
          <span className="col-span-1 text-right">Local</span>
        </div>

        {/* Rows */}
        <div className="pointer-events-auto mt-1.5 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
          {agent.crmClients.map((client, idx) => {
            const isSelected = idx === agent.selectedCrmClientIdx;
            const isTomb = client.consentStatus === 'TOMBSTONE';
            return (
              <button
                key={client.id}
                type="button"
                data-testid={`crm-artifact-row-${idx}`}
                onClick={() => agent.selectCrmClient(idx)}
                className={`grid w-full grid-cols-12 items-center gap-1.5 rounded-lg border px-2 py-2 text-left font-mono text-[9.5px] tabular-nums transition-colors duration-150 ${
                  isSelected
                    ? isTomb
                      ? 'border-[#FB923C]/85 bg-[#FB923C]/10 text-slate-100'
                      : 'border-[#22D3EE]/85 bg-[#06B6D4]/12 text-slate-100'
                    : 'border-slate-800/80 bg-[#090D16]/75 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="col-span-3 truncate">
                  <div className="truncate font-sans text-[11px] font-semibold text-slate-100">
                    {client.name}
                  </div>
                  <div className="truncate text-[8.5px] text-slate-400">{client.fileName}</div>
                </div>
                <span className="col-span-2 truncate text-[9px] text-[#22D3EE]">
                  {truncateSha256(client.artifactId, 4, 4)}
                </span>
                <span
                  className={`col-span-2 font-semibold ${
                    isTomb ? 'text-[#FB923C]' : 'text-[#10B981]'
                  }`}
                >
                  {client.consentStatus}
                </span>
                <span className="col-span-2 truncate text-[8.5px] text-[#10B981]">
                  {client.signatureVerified ? 'ed25519 ok' : 'unverified'}
                </span>
                <span className="col-span-2 truncate text-[8.5px] text-slate-400">
                  {client.lastEvent.slice(5)}
                </span>
                <span className="col-span-1 text-right text-[8.5px] text-[#22D3EE]">
                  {client.storageLocality}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Panel (6 cols): Informational Personhood Record */}
      <div className="col-span-6 flex min-h-0 flex-col rounded-xl border border-[#06B6D4]/30 bg-[#0B101D] p-3">
        {sel ? (
          <>
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/90 pb-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#22D3EE]">
                    Informational Personhood · {sel.fileName}
                  </span>
                  <span
                    className={`font-mono text-[9.5px] font-semibold ${
                      sel.consentStatus === 'TOMBSTONE' ? 'text-[#FB923C]' : 'text-[#10B981]'
                    }`}
                  >
                    {sel.consentStatus}
                  </span>
                </div>
                <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-100">
                  {sel.name} · <span className="font-normal text-slate-400">{sel.org}</span>
                </h3>
                <div className="mt-0.5 truncate font-mono text-[9.5px] text-slate-400 tabular-nums">
                  KEY {sel.customerPublicKey.slice(0, 36)}… · SHA-256 {truncateSha256(sel.artifactId)}
                </div>
              </div>
              <div className="shrink-0 text-right font-mono text-[9px] tabular-nums">
                <div className="flex items-center justify-end gap-1 text-[#10B981]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>ED25519 VERIFIED</span>
                </div>
                <div className="mt-0.5 text-[#22D3EE]">
                  PWEH DAG · DEPTH {agent.crmProofDepth}
                </div>
              </div>
            </div>

            {/* Active Verification / Refusal Notice */}
            {agent.crmLastRefusal && agent.crmLastRefusal.clientId === sel.id && (
              <div
                data-testid="crm-refusal-notice"
                className="mt-2 flex items-center gap-2 rounded-lg border border-[#FB923C]/70 bg-[#FB923C]/12 px-2.5 py-1.5 font-mono text-[9.5px] text-[#FDBA74]"
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FB923C]" />
                <span className="truncate">{agent.crmLastRefusal.message}</span>
              </div>
            )}

            {/* Consent Timeline: grant -> active -> tombstone */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                <span>Consent Timeline (grant → active → tombstone)</span>
                <span className="text-[#8B5CF6] tabular-nums">
                  {sel.consentTimeline.length} DAG TRANSITIONS
                </span>
              </div>
              <div className="mt-1.5 space-y-1.5">
                {sel.consentTimeline.slice(-3).map((ev) => {
                  const isTomb = ev.type === 'tombstone';
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-[9.5px] tabular-nums ${
                        isTomb
                          ? 'border-[#FB923C]/55 bg-[#FB923C]/10'
                          : 'border-slate-800 bg-[#090D16]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-semibold uppercase ${
                            isTomb
                              ? 'text-[#FB923C]'
                              : ev.type === 'grant'
                                ? 'text-[#A855F7]'
                                : 'text-[#10B981]'
                          }`}
                        >
                          {ev.type} · {ev.artifactName}
                        </span>
                        <span className="text-[8.5px] text-slate-400">
                          {ev.timestamp.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-sans text-[10.5px] text-slate-200">
                        {ev.summary}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[8.5px] text-slate-400">
                        <span>HASH {truncateSha256(ev.artifactHash, 5, 5)}</span>
                        <span className="text-[#10B981]">
                          ✓ {ev.ed25519Signature.slice(0, 22)}…
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Proof-Only Signed Communication Log */}
            <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                <span>Signed Artifact Log (Proof-Only · Zero Free-Text Notes)</span>
                <span className="text-[#22D3EE] tabular-nums">
                  {sel.signedComms.length} .AV PROOFS
                </span>
              </div>
              <div className="mt-1.5 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {sel.signedComms.map((comm) => (
                  <div
                    key={comm.id}
                    className="rounded-lg border border-slate-800/90 bg-[#090D16] px-2.5 py-1.5 font-mono text-[9.5px] tabular-nums"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[#22D3EE]">
                        {comm.fileName}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-[8.5px] text-[#10B981]">
                        <CheckCircle2 className="h-3 w-3" />
                        VERIFIED · H{comm.merkleHeight}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-sans text-[10.5px] text-slate-200">
                      {comm.subject}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[8.5px] text-slate-500">
                      <span>{comm.pwehWitnessId.slice(0, 28)}…</span>
                      <span>{comm.timestamp.slice(0, 10)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center font-mono text-xs text-slate-500">
            Stage a signed client .av artifact in Settings.
          </div>
        )}
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // RIGHT KNOB POS 03: CONSENT TOMBSTONES (APPEND & REFUSAL GUARDRAIL)
  // ---------------------------------------------------------------------------
  const renderConsentTombstones = () => {
    const isTomb = sel?.consentStatus === 'TOMBSTONE';
    return (
      <div
        data-testid="vault-crm-tombstones-view"
        className="grid min-h-0 flex-1 grid-cols-12 gap-3 overflow-hidden"
      >
        {/* Left Panel (5 cols): Consent State & Retraction Queue */}
        <div className="col-span-5 flex min-h-0 flex-col rounded-xl border border-[#FB923C]/35 bg-[#0B101D] p-3">
          <div className="flex items-center justify-between border-b border-slate-800/90 pb-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#FB923C]">
              Consent Retraction Ledger
            </span>
            <span className="font-mono text-[9.5px] text-slate-400 tabular-nums">
              {m.tombstoneClients} TOMBSTONED / {m.activeClients} ACTIVE
            </span>
          </div>

          <div className="pointer-events-auto mt-2 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {agent.crmClients.map((c, idx) => {
              const selected = idx === agent.selectedCrmClientIdx;
              const tomb = c.consentStatus === 'TOMBSTONE';
              return (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`crm-tomb-row-${idx}`}
                  onClick={() => agent.selectCrmClient(idx)}
                  className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 ${
                    selected
                      ? tomb
                        ? 'border-[#FB923C]/90 bg-[#FB923C]/14'
                        : 'border-[#22D3EE]/85 bg-[#06B6D4]/10'
                      : 'border-slate-800/80 bg-[#090D16]/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] tabular-nums">
                    <span className="truncate font-sans text-xs font-semibold text-slate-100">
                      {c.name}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        tomb ? 'text-[#FB923C]' : 'text-[#10B981]'
                      }`}
                    >
                      {c.consentStatus}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[8.5px] text-slate-400 tabular-nums">
                    <span className="truncate">{c.fileName}</span>
                    <span>
                      {tomb ? `REFUSALS: ${c.refusalCount}` : `DAG H${c.consentTimeline.length}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Panel (7 cols): Tombstone Append Inspector & Refusal Engine */}
        <div className="col-span-7 flex min-h-0 flex-col justify-between rounded-xl border border-[#FB923C]/35 bg-[#0B101D] p-3.5">
          {sel ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                    {isTomb ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-[#FB923C]" />
                    ) : (
                      <FileCheck2 className="h-3.5 w-3.5 text-[#10B981]" />
                    )}
                    <span className={isTomb ? 'text-[#FB923C]' : 'text-[#10B981]'}>
                      {isTomb
                        ? 'IMMUTABLE TOMBSTONE.AV RECORDED (410 GONE)'
                        : 'ACTIVE GRANT — READY FOR APPEND-ONLY TRANSITION'}
                    </span>
                  </div>
                  <div className="mt-1 text-base font-semibold text-slate-100">
                    {sel.name} · <span className="font-mono text-xs text-[#22D3EE]">{sel.fileName}</span>
                  </div>
                </div>
                <div className="text-right font-mono text-[9.5px] text-slate-400 tabular-nums">
                  <div>ROOT {truncateSha256(sel.merkleRootHash, 5, 5)}</div>
                  <div className="text-[#22D3EE]">
                    {agent.crmSigningSuiteShort} · D-{agent.crmProofDepth}
                  </div>
                </div>
              </div>

              {isTomb ? (
                <div className="my-2.5 flex-1 space-y-2.5 overflow-y-auto">
                  <div className="rounded-lg border border-[#FB923C]/65 bg-[#FB923C]/10 p-3">
                    <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-[#FB923C] tabular-nums">
                      <span>Retraction Event & Signature</span>
                      <span>{sel.tombstonedAt?.slice(0, 19).replace('T', ' ')} UTC</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                      {sel.tombstoneReason}
                    </p>
                    <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-[#FDBA74] tabular-nums">
                      <span>SIG {sel.tombstoneSignature?.slice(0, 34)}…</span>
                      <span>PRIOR ARTIFACTS PRESERVED: {sel.consentTimeline.length - 1}</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-[#090D16] p-3 font-mono text-[10px]">
                    <div className="flex items-center justify-between text-[#FB923C]">
                      <span>CRYPTOGRAPHIC REFUSAL GUARDRAIL: ENFORCED</span>
                      <span className="tabular-nums">REFUSED OPS: {sel.refusalCount}</span>
                    </div>
                    <p className="mt-1 font-sans text-xs text-slate-300">
                      All historical .av grants remain verifiable in the PWEH Merkle-DAG. Any new grant
                      extension or outbound email.av reply against {sel.fileName} is automatically refused.
                    </p>
                    {agent.crmLastRefusal && agent.crmLastRefusal.clientId === sel.id && (
                      <div
                        data-testid="crm-tombstone-refusal-banner"
                        className="mt-2 rounded border border-[#FB923C]/60 bg-[#FB923C]/10 px-2.5 py-1.5 text-[9.5px] text-[#FDBA74]"
                      >
                        {agent.crmLastRefusal.message}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="my-2.5 flex-1 space-y-2.5 overflow-y-auto">
                  <div className="rounded-lg border border-[#10B981]/40 bg-[#090D16] p-3">
                    <div className="font-mono text-[9.5px] uppercase text-[#10B981]">
                      Current Active Consent Scope (Read-Only Until Append)
                    </div>
                    <div className="mt-1 text-xs text-slate-100">{sel.consentScope}</div>
                    <div className="mt-1.5 font-mono text-[9px] text-slate-400 tabular-nums">
                      PARENT HASH {truncateSha256(sel.merkleRootHash, 8, 8)} · ED25519 VERIFIED
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#FB923C]/45 bg-[#090D16] p-3">
                    <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-[#FB923C]">
                      <span>Staged tombstone.av Retraction Payload (Edit in Settings)</span>
                      <span>APPEND-ONLY</span>
                    </div>
                    <div className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {agent.crmTombstoneReasonDraft}
                    </div>
                    <div className="mt-2 font-mono text-[9px] text-slate-400">
                      Press Console Cap 2 to sign & append tombstone.av · Press Settings to edit payload
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-800 pt-2 font-mono text-[9.5px] text-slate-400 tabular-nums">
                <span>CAP 2: APPEND TOMBSTONE.AV · CAP 3: TEST REFUSAL GUARD</span>
                <span className="text-[#22D3EE]">CAP 4: SEAL DAG TO CRYPT</span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // RIGHT KNOB POS 04: COMMUNICATION LOGS (VERIFY PROOF-ONLY .AV LOG)
  // ---------------------------------------------------------------------------
  const renderCommunicationLogs = () => {
    const selectedMail = agent.selectedClientEmail;
    const matchedClient =
      (selectedMail?.crmContactId
        ? agent.crmClients.find((c) => c.id === selectedMail.crmContactId)
        : null) ?? sel;
    const isTombBlocked = matchedClient?.consentStatus === 'TOMBSTONE';

    return (
      <div
        data-testid="vault-crm-communication-logs-view"
        className="grid min-h-0 flex-1 grid-cols-12 gap-3 overflow-hidden"
      >
        {/* Left 4 Cols: Client Signed .av Thread Queue */}
        <div className="col-span-4 flex min-h-0 flex-col rounded-xl border border-[#06B6D4]/30 bg-[#0B101D] p-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              Signed Client Comms ({agent.clientCommunicationEmails.length})
            </span>
            <span className="font-mono text-[9px] text-[#10B981]">PROOF-ONLY</span>
          </div>

          <div className="pointer-events-auto mt-2 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {agent.clientCommunicationEmails.map((mail, idx) => {
              const isSelected = idx === agent.selectedClientEmailIdx;
              const linked = agent.crmClients.find((c) => c.id === mail.crmContactId);
              const tomb = linked?.consentStatus === 'TOMBSTONE';
              return (
                <button
                  key={mail.id}
                  type="button"
                  data-testid={`crm-comm-row-${idx}`}
                  onClick={() => agent.selectClientEmail(idx)}
                  className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 ${
                    isSelected
                      ? tomb
                        ? 'border-[#FB923C]/85 bg-[#FB923C]/10'
                        : 'border-[#10B981]/80 bg-[#090D16]'
                      : 'border-slate-800/80 bg-[#090D16]/65 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[9px] tabular-nums">
                    <span className="truncate text-[#22D3EE]">{mail.fromAddress}</span>
                    <span className={tomb ? 'text-[#FB923C]' : 'text-[#10B981]'}>
                      {tomb ? 'TOMBSTONE' : 'VERIFIED'}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-medium text-slate-100">
                    {mail.subject}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[8.5px] text-slate-400 tabular-nums">
                    {mail.fileName} · {mail.linkedInvoiceCode}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center 4 Cols: Selected email.av Proof & Refusal-Gated Reply */}
        <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-[#06B6D4]/30 bg-[#0B101D] p-3">
          {selectedMail ? (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                <div className="flex items-center justify-between font-mono text-[9px] tabular-nums">
                  <span className="truncate text-[#10B981]">{selectedMail.fileName}</span>
                  <span className={isTombBlocked ? 'text-[#FB923C]' : 'text-[#22D3EE]'}>
                    {isTombBlocked ? 'TOMBSTONED · BLOCKED' : 'ED25519 + CSL OK'}
                  </span>
                </div>
                <h3 className="mt-1 text-xs font-semibold text-slate-100">
                  {selectedMail.subject}
                </h3>
                <div className="mt-0.5 font-mono text-[9px] text-slate-400">
                  {selectedMail.fromAddress} → {selectedMail.toAddress}
                </div>
                <div className="mt-2 rounded-lg border border-slate-800 bg-[#090D16] p-2.5 text-[11px] leading-relaxed text-slate-200">
                  {selectedMail.body}
                </div>

                {selectedMail.replyBody && (
                  <div className="mt-2 rounded-lg border border-[#10B981]/50 bg-[#090D16] p-2">
                    <div className="font-mono text-[9px] text-[#10B981] tabular-nums">
                      SIGNED REPLY · {selectedMail.replyArtifactName}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-200">{selectedMail.replyBody}</p>
                    <div className="mt-0.5 truncate font-mono text-[8.5px] text-slate-400">
                      {selectedMail.replySignature}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-2 border-t border-slate-800 pt-2 font-mono text-[9px]">
                {isTombBlocked ? (
                  <div className="rounded-lg border border-[#FB923C]/65 bg-[#FB923C]/12 px-2.5 py-2 text-[#FDBA74]">
                    OUTBOUND REPLY REFUSED: Client consent is TOMBSTONED.
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>STAGED REPLY (EDIT IN SETTINGS)</span>
                      <span className="text-[#10B981]">CAP 2: SIGN & SEND</span>
                    </div>
                    <div className="truncate rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5 font-sans text-[11px] text-slate-200">
                      {agent.mailReplyDraft}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center font-mono text-xs text-slate-500">
              No signed client communications loaded.
            </div>
          )}
        </div>

        {/* Right 4 Cols: Merkle Proof, ERP Invoice & PWEH Witnesses */}
        <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-xl border border-[#06B6D4]/30 bg-[#0B101D] p-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              Proof Chain · ERP & PWEH
            </span>
            <span className="font-mono text-[9px] text-slate-400 tabular-nums">
              {agent.crmSigningSuiteShort}
            </span>
          </div>

          {selectedMail ? (
            <div className="my-2 flex-1 space-y-2 overflow-y-auto font-mono text-[9.5px] tabular-nums">
              <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                <div className="text-[8.5px] uppercase text-[#10B981]">
                  1. Ed25519 Signature & Contract
                </div>
                <div className="mt-1 font-sans text-xs font-semibold text-slate-100">
                  {selectedMail.clientName}
                </div>
                <div className="mt-0.5 text-[#22D3EE]">{selectedMail.linkedContractCode}</div>
                <div className="mt-0.5 truncate text-[8.5px] text-slate-400">
                  {selectedMail.ed25519Signature}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                <div className="text-[8.5px] uppercase text-[#FB923C]">
                  2. Linked ERP .av Invoice
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-slate-100">{selectedMail.linkedInvoiceCode}</span>
                  <span className="text-sm font-semibold text-[#10B981]">
                    ${(selectedMail.linkedInvoiceAmountUsd ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="mt-0.5 text-[8.5px] text-slate-400">
                  ERP {selectedMail.linkedErpProjectCode} · DOUBLE-ENTRY SEALED
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                <div className="text-[8.5px] uppercase text-[#8B5CF6]">
                  3. PWEH Merkle Witnesses
                </div>
                <div className="mt-1 space-y-1 text-[8.5px]">
                  <div className="truncate text-[#10B981]">✓ {selectedMail.pwehWitnessId}</div>
                  {(selectedMail.previousPwehWitnesses ?? []).map((w) => (
                    <div key={w} className="truncate text-slate-400">
                      ↳ {w}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <div className="border-t border-slate-800 pt-1.5 font-mono text-[8.5px] text-slate-500">
            ZERO FREE-TEXT NOTES · EVERY ENTRY IS A SIGNED .AV ARTIFACT
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="vault-crm-workbench"
      data-crm-tool={toolId}
      className="relative flex h-full flex-col gap-2 overflow-hidden rounded-lg bg-[#070912] p-2.5 text-slate-100"
      style={{
        boxShadow:
          'inset 0 0 28px rgba(6,182,212,0.08), inset 0 0 1px rgba(139,92,246,0.35)',
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 3px)',
      }}
    >
      {/* Top Bezel Frame Indicator Strip (Vault Unlocked · Local-Only · Active Hardware Detent) */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-1.5 font-mono text-[9.5px] tabular-nums">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-semibold text-[#10B981]">
            <Unlock className="h-3 w-3" />
            VAULT UNLOCKED
          </span>
          <span className="text-slate-600">/</span>
          <span className="flex items-center gap-1 font-semibold text-[#22D3EE]">
            <Lock className="h-3 w-3" />
            LOCAL-ONLY
          </span>
          <span className="text-slate-600">/</span>
          <span className="font-semibold text-slate-200">L-02 CRM · {modeLabel}</span>
        </div>
        <div className="flex items-center gap-3 text-slate-300">
          {agent.crmVerificationReport && (
            <span className="text-[#10B981]">
              ✓ {agent.crmVerificationReport.clientName.split(' ')[0]} VERIFIED
            </span>
          )}
          <span className="text-[#A855F7]">{agent.crmSigningSuiteShort}</span>
          <span className="text-[#22D3EE]">DEPTH {agent.crmProofDepth}</span>
        </div>
      </div>

      {/* Main Active Right-Knob Surface */}
      {toolId === 'crm-dashboard'
        ? renderDashboard()
        : toolId === 'crm-records'
          ? renderClientRecords()
          : toolId === 'crm-tombstones'
            ? renderConsentTombstones()
            : renderCommunicationLogs()}

      {/* Fixed Blueprint Status Bar: Merkle-DAG size, Encrypted storage used, Remote Calls: 0 */}
      <div
        data-testid="vault-crm-status-bar"
        className="flex shrink-0 items-center justify-between border-t border-slate-800/90 pt-1.5 font-mono text-[9.5px] text-slate-400 tabular-nums"
      >
        <div className="flex items-center gap-3">
          <span>
            MERKLE-DAG <strong className="text-[#22D3EE]">{m.merkleDagNodes} NODES</strong>
          </span>
          <span className="text-slate-700">·</span>
          <span>
            ENCRYPTED STORAGE{' '}
            <strong className="text-[#A855F7]">{m.encryptedStorageLabel}</strong>
          </span>
          <span className="text-slate-700">·</span>
          <span>
            CLIENTS{' '}
            <strong className="text-[#10B981]">{m.activeClients} ACTIVE</strong>
            {' / '}
            <strong className="text-[#FB923C]">{m.tombstoneClients} TOMBSTONE</strong>
          </span>
          <span className="text-slate-700">·</span>
          <span>
            CMS ENGAGEMENTS{' '}
            <strong className="text-[#EC4899]">{agent.cmsMetrics.totalCrmEngagements}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-300">
            DIM-A DEPTH {agent.crmProofDepth} · DIM-B {agent.crmSigningSuiteShort}
          </span>
          <span className="text-slate-700">·</span>
          <span data-testid="crm-remote-calls" className="font-semibold text-[#10B981]">
            REMOTE CALLS: {m.remoteCalls}
          </span>
        </div>
      </div>
    </div>
  );
};
