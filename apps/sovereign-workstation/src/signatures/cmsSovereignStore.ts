export type CmsRefinementStage =
  | 'Raw Intake'
  | 'Refining'
  | 'Formulated'
  | 'Sealed .av'
  | 'In Data-Bank';

export type CmsContentChannel =
  | 'Research Monograph'
  | 'Protocol Spec'
  | 'Interactive Guide'
  | 'Media Broadcast'
  | 'Civic Dataset';

export type CmsContentFormat =
  | 'Blueprint .av'
  | 'EPUB Volume'
  | 'Audio-Visual Deck'
  | 'Structured Dataset';

export type ErpLifecycleStage =
  | 'Concept'
  | 'Production'
  | 'Registrar'
  | 'Market'
  | 'Data-Bank';

export const CMS_REFINEMENT_STAGES: readonly CmsRefinementStage[] = [
  'Raw Intake',
  'Refining',
  'Formulated',
  'Sealed .av',
  'In Data-Bank',
] as const;

export const ERP_LIFECYCLE_STAGES: readonly ErpLifecycleStage[] = [
  'Concept',
  'Production',
  'Registrar',
  'Market',
  'Data-Bank',
] as const;

export interface CmsContentRecord {
  id: string;
  slug: string;
  fileName: string;
  title: string;
  author: string;
  channel: CmsContentChannel;
  format: CmsContentFormat;
  stage: CmsRefinementStage;
  refinementScorePct: number;
  signalToNoisePct: number;
  schemaCompliancePct: number;
  projectedAvcYield: number;
  bodyDraft: string;
  formulaSpec: string;
  tags: string[];
  contentHash: string;
  ed25519Signature: string;
  linkedErpStage: ErpLifecycleStage;
  linkedErpProjectCode: string;
  linkedRegistrarDomain?: string;
  crmEngagements: number;
  crmEngagedClients: string[];
  publishedToDataBank: boolean;
  publishedAt?: string;
  updatedAt: string;
}

export interface CmsDailyTrendPoint {
  dateLabel: string;
  refinedSignalsK: number;
  formulatedAvcK: number;
  callout?: string;
}

export interface CmsChannelBar {
  id: string;
  channel: string;
  fulfillmentPct: number;
  recordsCount: number;
  projectedAvc: number;
  colorHex: string;
}

export interface CmsPipelineShareRow {
  id: string;
  label: string;
  sharePct: number;
  count: number;
  colorHex: string;
  badgeText: string;
  isPrimaryRank?: boolean;
}

export interface CmsDashboardMetrics {
  totalRecords: number;
  refinedCount: number;
  publishedCount: number;
  avgRefinementPct: number;
  avgSignalToNoisePct: number;
  avgSchemaCompliancePct: number;
  dataBankPushRatePct: number;
  totalProjectedAvc: number;
  totalProjectedUsdK: number;
  totalCrmEngagements: number;
  pipelineVelocityMultiplier: number;
  targetThresholdPct: number;
  dailyTrend: CmsDailyTrendPoint[];
  channelBars: CmsChannelBar[];
  stageShareRows: CmsPipelineShareRow[];
  erpFlowBreakdown: {
    stage: ErpLifecycleStage;
    count: number;
    pct: number;
    colorHex: string;
  }[];
  topFormulations: CmsContentRecord[];
}

export const CMS_RECORDS_STORAGE_KEY = 'avprime_vault_cms_records_v1';

export const DEFAULT_CMS_CONTENT_RECORDS: readonly CmsContentRecord[] = [
  {
    id: 'cms-01',
    slug: 'pweh-consensus-field-manual',
    fileName: 'pweh-consensus-field-manual.av',
    title: 'PWEH Consensus & Local Witness Field Manual',
    author: 'Operator PRIME',
    channel: 'Protocol Spec',
    format: 'Blueprint .av',
    stage: 'In Data-Bank',
    refinementScorePct: 97,
    signalToNoisePct: 95,
    schemaCompliancePct: 100,
    projectedAvcYield: 1850,
    bodyDraft:
      'Canonical specification for deterministic local Proof-of-Work Execution Hash witnesses, Merkle inclusion proofs, and zero-cloud client handoffs.',
    formulaSpec: 'PWEH(m, d) = SHA256(ed25519_sig(m) || merkle_root(d))',
    tags: ['PWEH', 'Merkle-DAG', 'CSL-Gate'],
    contentHash: '9f8c41d7a2b56e0c3f8a124d90e7b6a15c4e8f32a19d70b4c6e8a13f20914a2e',
    ed25519Signature: 'ed25519:vault:8a4f91c2d0e7b3156a92f4c8e1d70b5392a1c4f0',
    linkedErpStage: 'Data-Bank',
    linkedErpProjectCode: 'PRJ-01',
    linkedRegistrarDomain: 'prime.av',
    crmEngagements: 42,
    crmEngagedClients: ['Elena Rostova', 'Marcus Vance', 'Sora Lindqvist'],
    publishedToDataBank: true,
    publishedAt: '2026-12-08T14:20:00.000Z',
    updatedAt: '2026-12-09T11:30:00.000Z',
  },
  {
    id: 'cms-02',
    slug: 'sovereign-crm-informational-personhood',
    fileName: 'sovereign-crm-informational-personhood.av',
    title: 'Informational Personhood & Retractable Consent Guide',
    author: 'Operator PRIME',
    channel: 'Research Monograph',
    format: 'EPUB Volume',
    stage: 'Sealed .av',
    refinementScorePct: 92,
    signalToNoisePct: 91,
    schemaCompliancePct: 98,
    projectedAvcYield: 1420,
    bodyDraft:
      'Operational blueprint explaining customer-signed .av client records, append-only tombstone.av retractions, and cryptographic refusal guardrails.',
    formulaSpec: 'CONSENT_STATE(c) = foldl(append_dag, GENESIS, timeline(c))',
    tags: ['CRM', 'Tombstone', 'Personhood'],
    contentHash: '7b41c92e80d3a51f6e204b89c1d7a3f5092e8c4b1a6d7f2390e5c8a14b72e901',
    ed25519Signature: 'ed25519:vault:5c2e80d4b7a1f93620e4d8c1b5a973f204e6a8d1',
    linkedErpStage: 'Market',
    linkedErpProjectCode: 'PRJ-02',
    linkedRegistrarDomain: 'commons.av',
    crmEngagements: 31,
    crmEngagedClients: ['Elena Rostova', 'Devon Patel'],
    publishedToDataBank: false,
    updatedAt: '2026-12-09T16:45:00.000Z',
  },
  {
    id: 'cms-03',
    slug: 'local-first-erp-automation-matrix',
    fileName: 'local-first-erp-automation-matrix.av',
    title: 'Concept-to-Data-Bank ERP Pipeline Automation Matrix',
    author: 'Operator PRIME',
    channel: 'Interactive Guide',
    format: 'Blueprint .av',
    stage: 'Formulated',
    refinementScorePct: 86,
    signalToNoisePct: 88,
    schemaCompliancePct: 94,
    projectedAvcYield: 1180,
    bodyDraft:
      'Step-by-step enterprise workflow connecting content formulation, automated QA checkpoints, Registrar .holo publishing, market distribution, and Data-Bank minting.',
    formulaSpec: 'FLOW(p) = Concept -> Production -> Registrar -> Market -> DataBank',
    tags: ['ERP', 'Automation', 'Registrar'],
    contentHash: '3d91a6f4c820e5b719d4a2f803c6e1b974a2d8f05c3e91b6a4d702e8c5f19b34',
    ed25519Signature: 'ed25519:vault:9d1a4c7e20b5f8361a9e4d2c70b8f351a6e9c2d4',
    linkedErpStage: 'Registrar',
    linkedErpProjectCode: 'PRJ-03',
    linkedRegistrarDomain: 'studio.av',
    crmEngagements: 24,
    crmEngagedClients: ['Marcus Vance', 'Tariq Al-Mansoor'],
    publishedToDataBank: false,
    updatedAt: '2026-12-10T09:10:00.000Z',
  },
  {
    id: 'cms-04',
    slug: 'av-broadcast-story-script-deck',
    fileName: 'av-broadcast-story-script-deck.av',
    title: 'Architectural Vectors 9-Chapter Broadcast Master Deck',
    author: 'Operator PRIME',
    channel: 'Media Broadcast',
    format: 'Audio-Visual Deck',
    stage: 'In Data-Bank',
    refinementScorePct: 95,
    signalToNoisePct: 94,
    schemaCompliancePct: 99,
    projectedAvcYield: 1640,
    bodyDraft:
      'Complete synchronized narration, CRT vector schematics, and chapter timecodes powering the workstation Welcome Intro broadcast channel.',
    formulaSpec: 'FRAME(t) = CRT_STAGE(slide(t), pweh_clock(t), scroll, zoom)',
    tags: ['Broadcast', 'Intro-Deck', 'CRT'],
    contentHash: '5e2a89c1d4f07b63a19e5c2d84f07b1a63e9c2d4f801b7a53e9c2d4f80b17a63',
    ed25519Signature: 'ed25519:vault:2b7c9e40a1d5f8362c9e4a1d70b5f8362a9e4c1d',
    linkedErpStage: 'Data-Bank',
    linkedErpProjectCode: 'PRJ-01',
    linkedRegistrarDomain: 'broadcast.av',
    crmEngagements: 58,
    crmEngagedClients: ['Elena Rostova', 'Marcus Vance', 'Devon Patel', 'Sora Lindqvist'],
    publishedToDataBank: true,
    publishedAt: '2026-12-07T18:05:00.000Z',
    updatedAt: '2026-12-10T10:50:00.000Z',
  },
  {
    id: 'cms-05',
    slug: 'civic-mesh-resolver-dataset',
    fileName: 'civic-mesh-resolver-dataset.av',
    title: 'Neighborhood .av Mesh Resolver & Telemetry Corpus',
    author: 'Commons Engineering Guild',
    channel: 'Civic Dataset',
    format: 'Structured Dataset',
    stage: 'Refining',
    refinementScorePct: 74,
    signalToNoisePct: 79,
    schemaCompliancePct: 86,
    projectedAvcYield: 960,
    bodyDraft:
      'Normalized latency, local root CA handshake proofs, and cooperative DNS resolution tables undergoing noise removal and deduplication.',
    formulaSpec: 'SNR(D) = 10 * log10(verified_records / raw_ingest_bytes)',
    tags: ['Civic-Mesh', 'Dataset', 'DNS'],
    contentHash: 'a14c7e90b3d52f816a4c9e0b3d52f816a4c9e0b3d52f816a4c9e0b3d52f81609',
    ed25519Signature: 'ed25519:vault:7f3a1c9e0b4d2856a1c9e0b4d2856f3a1c9e0b4d',
    linkedErpStage: 'Production',
    linkedErpProjectCode: 'PRJ-04',
    crmEngagements: 15,
    crmEngagedClients: ['Tariq Al-Mansoor'],
    publishedToDataBank: false,
    updatedAt: '2026-12-10T08:15:00.000Z',
  },
  {
    id: 'cms-06',
    slug: 'zero-cloud-telemetry-notes',
    fileName: 'zero-cloud-telemetry-notes.av',
    title: 'Zero-Cloud Signal Harvest & Formulation Scratchpad',
    author: 'Operator PRIME',
    channel: 'Research Monograph',
    format: 'Structured Dataset',
    stage: 'Raw Intake',
    refinementScorePct: 48,
    signalToNoisePct: 54,
    schemaCompliancePct: 62,
    projectedAvcYield: 640,
    bodyDraft:
      'Unrefined raw capture notes from local hardware oscillator benchmarks and offline cryptographic verification benchmarks awaiting structuring.',
    formulaSpec: 'INGEST(raw) -> CLEAN -> NORMALIZE -> FORMULATE(.av)',
    tags: ['Raw-Intake', 'Benchmarks'],
    contentHash: 'c820f4b19a6e3d75c820f4b19a6e3d75c820f4b19a6e3d75c820f4b19a6e3d75',
    ed25519Signature: 'ed25519:vault:3e9b1d75c820f4a63e9b1d75c820f4a63e9b1d75',
    linkedErpStage: 'Concept',
    linkedErpProjectCode: 'PRJ-04',
    crmEngagements: 7,
    crmEngagedClients: ['Sora Lindqvist'],
    publishedToDataBank: false,
    updatedAt: '2026-12-10T10:15:00.000Z',
  },
];

function slugifyCms(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'content-artifact'
  );
}

export function loadCmsContentRecords(): CmsContentRecord[] {
  try {
    if (typeof localStorage === 'undefined') {
      return DEFAULT_CMS_CONTENT_RECORDS.map((r) => ({
        ...r,
        tags: [...r.tags],
        crmEngagedClients: [...r.crmEngagedClients],
      }));
    }
    const raw = localStorage.getItem(CMS_RECORDS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_CMS_CONTENT_RECORDS.map((r) => ({
        ...r,
        tags: [...r.tags],
        crmEngagedClients: [...r.crmEngagedClients],
      }));
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_CMS_CONTENT_RECORDS.map((r) => ({
        ...r,
        tags: [...r.tags],
        crmEngagedClients: [...r.crmEngagedClients],
      }));
    }
    return parsed as CmsContentRecord[];
  } catch {
    return DEFAULT_CMS_CONTENT_RECORDS.map((r) => ({
      ...r,
      tags: [...r.tags],
      crmEngagedClients: [...r.crmEngagedClients],
    }));
  }
}

export function saveCmsContentRecords(records: readonly CmsContentRecord[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CMS_RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function upsertCmsContentRecord(
  records: readonly CmsContentRecord[],
  input: {
    id?: string;
    title: string;
    author?: string;
    channel: CmsContentChannel;
    format: CmsContentFormat;
    stage?: CmsRefinementStage;
    bodyDraft: string;
    formulaSpec: string;
    tags?: string[];
    projectedAvcYield?: number;
    linkedErpProjectCode?: string;
    digestHex: string;
    signatureHex: string;
    nowIso?: string;
  },
): { records: CmsContentRecord[]; saved: CmsContentRecord } {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const cleanTitle = input.title.trim() || 'Untitled .av Formulation';
  const slug = slugifyCms(cleanTitle);
  const hash = input.digestHex.padEnd(64, 'a').slice(0, 64);
  const sig = `ed25519:vault:${input.signatureHex.slice(0, 40)}`;
  const existing = input.id ? records.find((r) => r.id === input.id) : undefined;

  if (existing) {
    const nextStage = input.stage ?? existing.stage;
    const saved: CmsContentRecord = {
      ...existing,
      slug,
      fileName: `${slug}.av`,
      title: cleanTitle,
      author: input.author?.trim() || existing.author,
      channel: input.channel,
      format: input.format,
      stage: nextStage,
      bodyDraft: input.bodyDraft.trim() || existing.bodyDraft,
      formulaSpec: input.formulaSpec.trim() || existing.formulaSpec,
      tags: input.tags && input.tags.length > 0 ? input.tags : existing.tags,
      projectedAvcYield: Math.max(100, Math.round(input.projectedAvcYield ?? existing.projectedAvcYield)),
      linkedErpProjectCode: input.linkedErpProjectCode?.trim() || existing.linkedErpProjectCode,
      contentHash: hash,
      ed25519Signature: sig,
      updatedAt: nowIso,
    };
    return {
      records: records.map((r) => (r.id === existing.id ? saved : r)),
      saved,
    };
  }

  const stage: CmsRefinementStage = input.stage ?? 'Raw Intake';
  const stageIdx = CMS_REFINEMENT_STAGES.indexOf(stage);
  const baseRefinement = Math.min(98, 52 + stageIdx * 11);
  const saved: CmsContentRecord = {
    id: `cms-${Date.now().toString(36)}`,
    slug,
    fileName: `${slug}.av`,
    title: cleanTitle,
    author: input.author?.trim() || 'Operator PRIME',
    channel: input.channel,
    format: input.format,
    stage,
    refinementScorePct: baseRefinement,
    signalToNoisePct: Math.min(97, baseRefinement + 3),
    schemaCompliancePct: Math.min(100, baseRefinement + 8),
    projectedAvcYield: Math.max(250, Math.round(input.projectedAvcYield ?? 850)),
    bodyDraft:
      input.bodyDraft.trim() ||
      'Structured local data formulation staged for verification and Data-Bank minting.',
    formulaSpec: input.formulaSpec.trim() || 'FORMULATE(raw_signal) -> verified_artifact.av',
    tags: input.tags && input.tags.length > 0 ? input.tags : [input.channel.split(' ')[0] ?? 'CMS', 'Local'],
    contentHash: hash,
    ed25519Signature: sig,
    linkedErpStage: ERP_LIFECYCLE_STAGES[Math.min(stageIdx, ERP_LIFECYCLE_STAGES.length - 1)] ?? 'Concept',
    linkedErpProjectCode: input.linkedErpProjectCode?.trim() || 'PRJ-01',
    crmEngagements: 1,
    crmEngagedClients: ['Elena Rostova'],
    publishedToDataBank: stage === 'In Data-Bank',
    publishedAt: stage === 'In Data-Bank' ? nowIso : undefined,
    updatedAt: nowIso,
  };

  return {
    records: [saved, ...records],
    saved,
  };
}

export function advanceCmsRefinementStage(
  records: readonly CmsContentRecord[],
  recordId: string,
  params: {
    digestHex: string;
    signatureHex: string;
    forcePublishToDataBank?: boolean;
    nowIso?: string;
  },
): {
  ok: boolean;
  publishedNow: boolean;
  mintedAvc: number;
  reason: string;
  records: CmsContentRecord[];
  updated?: CmsContentRecord;
} {
  const target = records.find((r) => r.id === recordId);
  if (!target) {
    return {
      ok: false,
      publishedNow: false,
      mintedAvc: 0,
      reason: 'No CMS content artifact selected',
      records: [...records],
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const currentIdx = CMS_REFINEMENT_STAGES.indexOf(target.stage);
  const nextIdx = params.forcePublishToDataBank
    ? CMS_REFINEMENT_STAGES.length - 1
    : Math.min(CMS_REFINEMENT_STAGES.length - 1, currentIdx + 1);
  const nextStage = CMS_REFINEMENT_STAGES[nextIdx];
  const wasPublished = target.publishedToDataBank;
  const isNowPublished = nextStage === 'In Data-Bank';
  const publishedNow = !wasPublished && isNowPublished;

  const nextErpIdx = Math.max(
    ERP_LIFECYCLE_STAGES.indexOf(target.linkedErpStage),
    Math.min(ERP_LIFECYCLE_STAGES.length - 1, nextIdx),
  );
  const nextErpStage = isNowPublished ? 'Data-Bank' : ERP_LIFECYCLE_STAGES[nextErpIdx];

  const updated: CmsContentRecord = {
    ...target,
    stage: nextStage,
    refinementScorePct: isNowPublished
      ? Math.max(96, target.refinementScorePct)
      : Math.min(99, target.refinementScorePct + 12),
    signalToNoisePct: isNowPublished
      ? Math.max(95, target.signalToNoisePct)
      : Math.min(99, target.signalToNoisePct + 10),
    schemaCompliancePct: isNowPublished
      ? 100
      : Math.min(100, target.schemaCompliancePct + 9),
    contentHash: params.digestHex.padEnd(64, 'e').slice(0, 64),
    ed25519Signature: `ed25519:vault:${params.signatureHex.slice(0, 40)}`,
    linkedErpStage: nextErpStage,
    publishedToDataBank: isNowPublished || wasPublished,
    publishedAt: isNowPublished ? target.publishedAt ?? nowIso : target.publishedAt,
    updatedAt: nowIso,
  };

  const mintedAvc = publishedNow ? updated.projectedAvcYield : 0;
  return {
    ok: true,
    publishedNow,
    mintedAvc,
    reason: publishedNow
      ? `Published ${updated.fileName} to Data-Bank (+${mintedAvc.toLocaleString()} ΛVC minted) & synced ERP (${updated.linkedErpProjectCode})`
      : `Refined ${updated.fileName} → ${nextStage} (${updated.refinementScorePct}% quality · ERP ${updated.linkedErpStage})`,
    records: records.map((r) => (r.id === recordId ? updated : r)),
    updated,
  };
}

export function advanceCmsErpLifecycle(
  records: readonly CmsContentRecord[],
  recordId: string,
  nowIso = new Date().toISOString(),
): { records: CmsContentRecord[]; updated?: CmsContentRecord; reason: string } {
  const target = records.find((r) => r.id === recordId);
  if (!target) {
    return { records: [...records], reason: 'No CMS content record selected' };
  }
  const idx = ERP_LIFECYCLE_STAGES.indexOf(target.linkedErpStage);
  const nextStage = ERP_LIFECYCLE_STAGES[(idx + 1) % ERP_LIFECYCLE_STAGES.length];
  const updated: CmsContentRecord = {
    ...target,
    linkedErpStage: nextStage,
    updatedAt: nowIso,
  };
  return {
    records: records.map((r) => (r.id === recordId ? updated : r)),
    updated,
    reason: `${updated.fileName} ERP pipeline → ${nextStage} (${updated.linkedErpProjectCode})`,
  };
}

export function recordCmsCrmEngagement(
  records: readonly CmsContentRecord[],
  recordId: string,
  clientName: string,
): CmsContentRecord[] {
  const cleanClient = clientName.trim() || 'Sovereign Counterparty';
  return records.map((r) => {
    if (r.id !== recordId) return r;
    const clients = r.crmEngagedClients.includes(cleanClient)
      ? r.crmEngagedClients
      : [cleanClient, ...r.crmEngagedClients];
    return {
      ...r,
      crmEngagements: r.crmEngagements + 1,
      crmEngagedClients: clients,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function computeCmsDashboardMetrics(
  records: readonly CmsContentRecord[],
  totalCrmActiveClients = 5,
): CmsDashboardMetrics {
  const totalRecords = records.length;
  const publishedCount = records.filter((r) => r.publishedToDataBank || r.stage === 'In Data-Bank').length;
  const refinedCount = records.filter(
    (r) =>
      r.stage === 'Formulated' || r.stage === 'Sealed .av' || r.stage === 'In Data-Bank',
  ).length;

  const avgRefinementPct =
    totalRecords > 0
      ? Math.round(records.reduce((s, r) => s + r.refinementScorePct, 0) / totalRecords)
      : 0;
  const avgSignalToNoisePct =
    totalRecords > 0
      ? Math.round(records.reduce((s, r) => s + r.signalToNoisePct, 0) / totalRecords)
      : 0;
  const avgSchemaCompliancePct =
    totalRecords > 0
      ? Math.round(records.reduce((s, r) => s + r.schemaCompliancePct, 0) / totalRecords)
      : 0;
  const dataBankPushRatePct =
    totalRecords > 0 ? Math.round((publishedCount / totalRecords) * 100) : 0;

  const totalProjectedAvc = records.reduce((s, r) => s + r.projectedAvcYield, 0);
  const totalProjectedUsdK = Number(((totalProjectedAvc * 3.15) / 1000).toFixed(1));
  const totalCrmEngagements =
    records.reduce((s, r) => s + r.crmEngagements, 0) + totalCrmActiveClients * 4;
  const pipelineVelocityMultiplier = Number(
    (1.45 + (avgRefinementPct / 100) * 1.15 + publishedCount * 0.14).toFixed(2),
  );

  const dailyTrend: CmsDailyTrendPoint[] = [
    { dateLabel: 'Dec 01', refinedSignalsK: 34, formulatedAvcK: 26 },
    { dateLabel: 'Dec 03', refinedSignalsK: 46, formulatedAvcK: 38 },
    { dateLabel: 'Dec 05', refinedSignalsK: 58, formulatedAvcK: 49, callout: 'Schema Pass' },
    { dateLabel: 'Dec 07', refinedSignalsK: 64, formulatedAvcK: 55 },
    { dateLabel: 'Dec 08', refinedSignalsK: 76, formulatedAvcK: 68, callout: 'Data-Bank Push' },
    { dateLabel: 'Dec 09', refinedSignalsK: 82, formulatedAvcK: 74 },
    {
      dateLabel: 'Dec 10',
      refinedSignalsK: Math.min(98, 66 + refinedCount * 7),
      formulatedAvcK: Math.min(95, 58 + publishedCount * 11),
      callout: `${totalProjectedAvc} ΛVC`,
    },
  ];

  const channels: readonly { name: CmsContentChannel; short: string; colorHex: string }[] = [
    { name: 'Protocol Spec', short: 'Protocol', colorHex: '#06B6D4' },
    { name: 'Research Monograph', short: 'Research', colorHex: '#818CF8' },
    { name: 'Interactive Guide', short: 'Guides', colorHex: '#10B981' },
    { name: 'Media Broadcast', short: 'Broadcast', colorHex: '#EC4899' },
    { name: 'Civic Dataset', short: 'Datasets', colorHex: '#F97316' },
  ];

  const channelBars: CmsChannelBar[] = channels.map((ch) => {
    const items = records.filter((r) => r.channel === ch.name);
    const avg =
      items.length > 0
        ? Math.round(items.reduce((s, r) => s + r.refinementScorePct, 0) / items.length)
        : 45;
    return {
      id: ch.short.toLowerCase(),
      channel: ch.short,
      fulfillmentPct: avg,
      recordsCount: items.length,
      projectedAvc: items.reduce((s, r) => s + r.projectedAvcYield, 0),
      colorHex: ch.colorHex,
    };
  });

  const stagePalette: Record<CmsRefinementStage, string> = {
    'In Data-Bank': '#10B981',
    'Sealed .av': '#06B6D4',
    Formulated: '#818CF8',
    Refining: '#F59E0B',
    'Raw Intake': '#EC4899',
  };

  const stageShareRows: CmsPipelineShareRow[] = (
    ['In Data-Bank', 'Sealed .av', 'Formulated', 'Refining', 'Raw Intake'] as const
  ).map((stage) => {
    const count = records.filter((r) => r.stage === stage).length;
    const sharePct = totalRecords > 0 ? Math.max(4, Math.round((count / totalRecords) * 100)) : 0;
    return {
      id: stage.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      label: stage,
      sharePct,
      count,
      colorHex: stagePalette[stage],
      badgeText: `${count} .av`,
      isPrimaryRank: stage === 'In Data-Bank',
    };
  });

  const erpPalette: Record<ErpLifecycleStage, string> = {
    Concept: '#EC4899',
    Production: '#F59E0B',
    Registrar: '#06B6D4',
    Market: '#818CF8',
    'Data-Bank': '#10B981',
  };

  const erpFlowBreakdown = ERP_LIFECYCLE_STAGES.map((stage) => {
    const count = records.filter((r) => r.linkedErpStage === stage).length;
    const pct = totalRecords > 0 ? Math.max(8, Math.round((count / totalRecords) * 100)) : 20;
    return {
      stage,
      count,
      pct,
      colorHex: erpPalette[stage],
    };
  });

  const topFormulations = [...records].sort((a, b) => b.projectedAvcYield - a.projectedAvcYield);

  return {
    totalRecords,
    refinedCount,
    publishedCount,
    avgRefinementPct,
    avgSignalToNoisePct,
    avgSchemaCompliancePct,
    dataBankPushRatePct,
    totalProjectedAvc,
    totalProjectedUsdK,
    totalCrmEngagements,
    pipelineVelocityMultiplier,
    targetThresholdPct: 85,
    dailyTrend,
    channelBars,
    stageShareRows,
    erpFlowBreakdown,
    topFormulations,
  };
}

// ============================================================================
// DEVICE CMS (LEFT KNOB #06) — 100% CUSTOMIZABLE EXTERNAL DEVICE CONTENT
// Everything outside the Vault is customizable; Vault core remains strictly isolated.
// ============================================================================

export interface DeviceSlideOverride {
  title?: string;
  onScreenText?: string;
  narration?: string;
  accentHex?: string;
  secondaryHex?: string;
}

export interface DeviceChannelOverride {
  shortName?: string;
  headerTitle?: string;
  welcomeKicker?: string;
  welcomeTitle?: string;
  welcomeSubtitle?: string;
  accentHex?: string;
  secondaryHex?: string;
  slides?: Record<number, DeviceSlideOverride>;
}

export interface DeviceStudioOverride {
  name?: string;
  tagline?: string;
  accentHex?: string;
  customText?: string;
}

export interface DeviceCmsIdentity {
  stationCallSign: string;
  workstationBanner: string;
  marqueeTicker: string;
  defaultAccentHex: string;
  defaultSecondaryHex: string;
  epubGuideHeadline: string;
}

export interface DeviceCmsConfig {
  version: 1;
  vaultBoundaryLocked: true; // Always true: Device CMS never touches Vault core
  identity: DeviceCmsIdentity;
  channelOverrides: Record<number, DeviceChannelOverride>;
  studioOverrides: Record<number, DeviceStudioOverride>;
  updatedAt: string;
}

export interface DeviceCmsDashboardMetrics {
  customizableSurfacesTotal: number;
  customizedSurfacesCount: number;
  customizationCoveragePct: number;
  customizedChannelsCount: number;
  customizedSlidesCount: number;
  customizedStudiosCount: number;
  vaultBoundaryIntegrityPct: 100;
  remoteCalls: 0;
  surfaceBars: {
    id: string;
    label: string;
    coveragePct: number;
    detail: string;
    colorHex: string;
  }[];
  allocationRows: {
    id: string;
    label: string;
    sharePct: number;
    badgeText: string;
    colorHex: string;
    isPrimaryRank?: boolean;
  }[];
  trendPoints: {
    label: string;
    customPct: number;
    syncPct: number;
    callout?: string;
  }[];
}

export const DEVICE_CMS_STORAGE_KEY = 'avprime_device_cms_config_v1';

export const DEFAULT_DEVICE_CMS_IDENTITY: DeviceCmsIdentity = {
  stationCallSign: 'ΛV-PRIME',
  workstationBanner: 'Architectural Vectors Workstation',
  marqueeTicker: 'LOCAL-FIRST BROADCAST · EVERYTHING OUTSIDE THE VAULT IS 100% CUSTOMIZABLE',
  defaultAccentHex: '#38bdf8',
  defaultSecondaryHex: '#f59e0b',
  epubGuideHeadline: 'EPUB Channel Guide & Personal Reading Library',
};

export function createDefaultDeviceCmsConfig(): DeviceCmsConfig {
  return {
    version: 1,
    vaultBoundaryLocked: true,
    identity: { ...DEFAULT_DEVICE_CMS_IDENTITY },
    channelOverrides: {},
    studioOverrides: {},
    updatedAt: '2026-12-10T10:00:00.000Z',
  };
}

let activeDeviceCmsCache: DeviceCmsConfig | null = null;

export function loadDeviceCmsConfig(): DeviceCmsConfig {
  if (activeDeviceCmsCache) return activeDeviceCmsCache;
  try {
    if (typeof localStorage === 'undefined') {
      activeDeviceCmsCache = createDefaultDeviceCmsConfig();
      return activeDeviceCmsCache;
    }
    const raw = localStorage.getItem(DEVICE_CMS_STORAGE_KEY);
    if (!raw) {
      activeDeviceCmsCache = createDefaultDeviceCmsConfig();
      return activeDeviceCmsCache;
    }
    const parsed = JSON.parse(raw) as Partial<DeviceCmsConfig>;
    activeDeviceCmsCache = {
      version: 1,
      vaultBoundaryLocked: true,
      identity: {
        ...DEFAULT_DEVICE_CMS_IDENTITY,
        ...(parsed.identity ?? {}),
      },
      channelOverrides: parsed.channelOverrides ?? {},
      studioOverrides: parsed.studioOverrides ?? {},
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
    return activeDeviceCmsCache;
  } catch {
    activeDeviceCmsCache = createDefaultDeviceCmsConfig();
    return activeDeviceCmsCache;
  }
}

export function getActiveDeviceCmsConfig(): DeviceCmsConfig {
  return loadDeviceCmsConfig();
}

export function saveDeviceCmsConfig(config: DeviceCmsConfig): DeviceCmsConfig {
  const safe: DeviceCmsConfig = {
    ...config,
    version: 1,
    vaultBoundaryLocked: true,
    updatedAt: new Date().toISOString(),
  };
  activeDeviceCmsCache = safe;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEVICE_CMS_STORAGE_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage quota restrictions
  }
  return safe;
}

export function resetDeviceCmsConfig(): DeviceCmsConfig {
  const fresh = createDefaultDeviceCmsConfig();
  return saveDeviceCmsConfig(fresh);
}

export function applyDeviceIdentityPatch(
  config: DeviceCmsConfig,
  patch: Partial<DeviceCmsIdentity>,
): DeviceCmsConfig {
  return saveDeviceCmsConfig({
    ...config,
    identity: {
      ...config.identity,
      ...patch,
    },
  });
}

export function applyDeviceChannelOverride(
  config: DeviceCmsConfig,
  channelIndex: number,
  patch: Partial<Omit<DeviceChannelOverride, 'slides'>>,
): DeviceCmsConfig {
  const existing = config.channelOverrides[channelIndex] ?? {};
  const next: DeviceChannelOverride = {
    ...existing,
    ...patch,
  };
  return saveDeviceCmsConfig({
    ...config,
    channelOverrides: {
      ...config.channelOverrides,
      [channelIndex]: next,
    },
  });
}

export function applyDeviceSlideOverride(
  config: DeviceCmsConfig,
  channelIndex: number,
  slideIndex: number,
  patch: Partial<DeviceSlideOverride>,
): DeviceCmsConfig {
  const existingCh = config.channelOverrides[channelIndex] ?? {};
  const existingSlides = existingCh.slides ?? {};
  const existingSlide = existingSlides[slideIndex] ?? {};
  return saveDeviceCmsConfig({
    ...config,
    channelOverrides: {
      ...config.channelOverrides,
      [channelIndex]: {
        ...existingCh,
        slides: {
          ...existingSlides,
          [slideIndex]: {
            ...existingSlide,
            ...patch,
          },
        },
      },
    },
  });
}

export function applyDeviceStudioOverride(
  config: DeviceCmsConfig,
  studioIndex: number,
  patch: Partial<DeviceStudioOverride>,
): DeviceCmsConfig {
  const existing = config.studioOverrides[studioIndex] ?? {};
  return saveDeviceCmsConfig({
    ...config,
    studioOverrides: {
      ...config.studioOverrides,
      [studioIndex]: {
        ...existing,
        ...patch,
      },
    },
  });
}

export function computeDeviceCmsDashboardMetrics(
  config: DeviceCmsConfig,
): DeviceCmsDashboardMetrics {
  const channelKeys = Object.keys(config.channelOverrides);
  let customizedChannelsCount = 0;
  let customizedSlidesCount = 0;

  for (const key of channelKeys) {
    const ov = config.channelOverrides[Number(key)];
    if (!ov) continue;
    const hasMeta = Boolean(
      ov.shortName ||
        ov.headerTitle ||
        ov.welcomeKicker ||
        ov.welcomeTitle ||
        ov.welcomeSubtitle ||
        ov.accentHex ||
        ov.secondaryHex,
    );
    const slideEntries = Object.values(ov.slides ?? {}).filter((s) =>
      Boolean(s.title || s.onScreenText || s.narration || s.accentHex || s.secondaryHex),
    );
    if (hasMeta || slideEntries.length > 0) customizedChannelsCount++;
    customizedSlidesCount += slideEntries.length;
  }

  const customizedStudiosCount = Object.values(config.studioOverrides).filter((s) =>
    Boolean(s.name || s.tagline || s.accentHex || s.customText),
  ).length;

  const identityCustomized =
    config.identity.stationCallSign !== DEFAULT_DEVICE_CMS_IDENTITY.stationCallSign ||
    config.identity.workstationBanner !== DEFAULT_DEVICE_CMS_IDENTITY.workstationBanner ||
    config.identity.marqueeTicker !== DEFAULT_DEVICE_CMS_IDENTITY.marqueeTicker ||
    config.identity.defaultAccentHex !== DEFAULT_DEVICE_CMS_IDENTITY.defaultAccentHex ||
    config.identity.epubGuideHeadline !== DEFAULT_DEVICE_CMS_IDENTITY.epubGuideHeadline;

  // Total external surfaces: 7 Broadcast Channels + 6 Global Studios + 1 Device Shell = 14 primary surfaces
  const customizableSurfacesTotal = 14;
  const customizedSurfacesCount =
    customizedChannelsCount + customizedStudiosCount + (identityCustomized ? 1 : 0);
  const customizationCoveragePct = Math.round(
    (customizedSurfacesCount / customizableSurfacesTotal) * 100,
  );

  const introSlideOverrides = Object.keys(config.channelOverrides[0]?.slides ?? {}).length;
  const introPct = Math.min(100, Math.round((introSlideOverrides / 9) * 100));
  const channelsPct = Math.min(100, Math.round((customizedChannelsCount / 7) * 100));
  const studiosPct = Math.min(100, Math.round((customizedStudiosCount / 6) * 100));
  const identityPct = identityCustomized ? 100 : 35;

  return {
    customizableSurfacesTotal,
    customizedSurfacesCount,
    customizationCoveragePct,
    customizedChannelsCount,
    customizedSlidesCount,
    customizedStudiosCount,
    vaultBoundaryIntegrityPct: 100,
    remoteCalls: 0,
    surfaceBars: [
      {
        id: 'intro-deck',
        label: 'Intro 9x',
        coveragePct: Math.max(18, introPct),
        detail: `${introSlideOverrides}/9 scenes`,
        colorHex: '#EC4899',
      },
      {
        id: 'channels',
        label: 'CH 00-06',
        coveragePct: Math.max(22, channelsPct),
        detail: `${customizedChannelsCount}/7 decks`,
        colorHex: '#06B6D4',
      },
      {
        id: 'studios',
        label: '6 Studios',
        coveragePct: Math.max(20, studiosPct),
        detail: `${customizedStudiosCount}/6 AV`,
        colorHex: '#818CF8',
      },
      {
        id: 'identity',
        label: 'Shell ID',
        coveragePct: identityPct,
        detail: config.identity.stationCallSign,
        colorHex: '#F97316',
      },
      {
        id: 'vault-guard',
        label: 'Vault Lock',
        coveragePct: 100,
        detail: 'ISOLATED',
        colorHex: '#10B981',
      },
    ],
    allocationRows: [
      {
        id: 'broadcast-decks',
        label: 'Broadcast Channels (CH 00–06)',
        sharePct: 42,
        badgeText: '100% EDIT',
        colorHex: '#06B6D4',
        isPrimaryRank: true,
      },
      {
        id: 'intro-chapters',
        label: 'Welcome Intro Video (9 Scenes)',
        sharePct: 24,
        badgeText: 'LIVE SYNC',
        colorHex: '#EC4899',
      },
      {
        id: 'global-studios',
        label: 'Global AV Studios (6×8 Tools)',
        sharePct: 20,
        badgeText: '100% EDIT',
        colorHex: '#818CF8',
      },
      {
        id: 'shell-identity',
        label: 'Device Call-Sign & Theme Shell',
        sharePct: 14,
        badgeText: 'ACTIVE',
        colorHex: '#F97316',
      },
    ],
    trendPoints: [
      { label: 'Boot', customPct: 12, syncPct: 100 },
      { label: 'Intro', customPct: Math.max(24, introPct), syncPct: 100 },
      { label: 'CH 01', customPct: Math.max(36, channelsPct), syncPct: 100, callout: 'Live CRT' },
      { label: 'CH 02-06', customPct: Math.max(44, channelsPct + 12), syncPct: 100 },
      { label: 'Studios', customPct: Math.max(52, studiosPct + 20), syncPct: 100 },
      {
        label: 'Now',
        customPct: Math.max(32, customizationCoveragePct + 24),
        syncPct: 100,
        callout: '0 Remote',
      },
    ],
  };
}
