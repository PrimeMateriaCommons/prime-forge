import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CMS_REFINEMENT_STAGES,
  DEFAULT_CMS_CONTENT_RECORDS,
  DEFAULT_DEVICE_CMS_IDENTITY,
  ERP_LIFECYCLE_STAGES,
  advanceCmsErpLifecycle,
  advanceCmsRefinementStage,
  applyDeviceChannelOverride,
  applyDeviceIdentityPatch,
  applyDeviceSlideOverride,
  applyDeviceStudioOverride,
  computeCmsDashboardMetrics,
  computeDeviceCmsDashboardMetrics,
  createDefaultDeviceCmsConfig,
  recordCmsCrmEngagement,
  resetDeviceCmsConfig,
  upsertCmsContentRecord,
} from './cmsSovereignStore';
import { getBroadcastChannelDeck } from '../tv/introVideoData';

test('Library CMS seeds Data-Bank-ready formulations and computes dashboard metrics', () => {
  const m = computeCmsDashboardMetrics(DEFAULT_CMS_CONTENT_RECORDS, 5);
  assert.equal(m.totalRecords, 6);
  assert.equal(m.publishedCount, 2);
  assert.ok(m.avgRefinementPct >= 75 && m.avgRefinementPct <= 95);
  assert.equal(m.channelBars.length, 5);
  assert.equal(m.stageShareRows.length, CMS_REFINEMENT_STAGES.length);
  assert.equal(m.erpFlowBreakdown.length, ERP_LIFECYCLE_STAGES.length);
  assert.ok(m.totalProjectedAvc > 7000);
});

test('upsertCmsContentRecord creates new .av formulation draft and updates existing records', () => {
  const created = upsertCmsContentRecord(DEFAULT_CMS_CONTENT_RECORDS, {
    title: 'Local Mesh Audio Telemetry Spec',
    channel: 'Protocol Spec',
    format: 'Blueprint .av',
    stage: 'Raw Intake',
    bodyDraft: 'Raw local oscillator telemetry normalized for Data-Bank minting.',
    formulaSpec: 'SNR = 10 * log10(signal / noise)',
    projectedAvcYield: 1350,
    linkedErpProjectCode: 'PRJ-02',
    digestHex: 'abcd1234',
    signatureHex: '99887766',
  });
  assert.equal(created.records.length, DEFAULT_CMS_CONTENT_RECORDS.length + 1);
  assert.equal(created.saved.fileName, 'local-mesh-audio-telemetry-spec.av');
  assert.equal(created.saved.publishedToDataBank, false);
  assert.equal(created.saved.projectedAvcYield, 1350);

  const updated = upsertCmsContentRecord(created.records, {
    id: created.saved.id,
    title: 'Local Mesh Audio Telemetry Spec v2',
    channel: 'Protocol Spec',
    format: 'Blueprint .av',
    stage: 'Formulated',
    bodyDraft: 'Refined telemetry corpus ready for sealing.',
    formulaSpec: 'SNR_v2 = 20 * log10(V_s / V_n)',
    projectedAvcYield: 1500,
    digestHex: 'beef5678',
    signatureHex: '11223344',
  });
  assert.equal(updated.records.length, created.records.length);
  assert.equal(updated.saved.stage, 'Formulated');
  assert.equal(updated.saved.projectedAvcYield, 1500);
});

test('advanceCmsRefinementStage advances stages and mints ΛVC when pushed to Data-Bank', () => {
  const target = DEFAULT_CMS_CONTENT_RECORDS.find((r) => r.stage === 'Raw Intake')!;
  const step1 = advanceCmsRefinementStage(DEFAULT_CMS_CONTENT_RECORDS, target.id, {
    digestHex: '1111aaaa',
    signatureHex: '2222bbbb',
  });
  assert.equal(step1.ok, true);
  assert.equal(step1.publishedNow, false);
  assert.equal(step1.mintedAvc, 0);
  assert.equal(step1.updated?.stage, 'Refining');

  const pushed = advanceCmsRefinementStage(step1.records, target.id, {
    digestHex: '3333cccc',
    signatureHex: '4444dddd',
    forcePublishToDataBank: true,
  });
  assert.equal(pushed.ok, true);
  assert.equal(pushed.publishedNow, true);
  assert.equal(pushed.mintedAvc, target.projectedAvcYield);
  assert.equal(pushed.updated?.stage, 'In Data-Bank');
  assert.equal(pushed.updated?.linkedErpStage, 'Data-Bank');
  assert.equal(pushed.updated?.publishedToDataBank, true);
});

test('advanceCmsErpLifecycle cycles Concept -> Production -> Registrar -> Market -> Data-Bank and logs CRM engagement', () => {
  const raw = DEFAULT_CMS_CONTENT_RECORDS.find((r) => r.linkedErpStage === 'Concept')!;
  const s1 = advanceCmsErpLifecycle(DEFAULT_CMS_CONTENT_RECORDS, raw.id);
  assert.equal(s1.updated?.linkedErpStage, 'Production');
  const s2 = advanceCmsErpLifecycle(s1.records, raw.id);
  assert.equal(s2.updated?.linkedErpStage, 'Registrar');
  const s3 = advanceCmsErpLifecycle(s2.records, raw.id);
  assert.equal(s3.updated?.linkedErpStage, 'Market');
  const s4 = advanceCmsErpLifecycle(s3.records, raw.id);
  assert.equal(s4.updated?.linkedErpStage, 'Data-Bank');

  const engaged = recordCmsCrmEngagement(s4.records, raw.id, 'Elena Rostova');
  const rec = engaged.find((r) => r.id === raw.id)!;
  assert.equal(rec.crmEngagements, raw.crmEngagements + 1);
  assert.ok(rec.crmEngagedClients.includes('Elena Rostova'));
});

test('Device CMS (#06) customizes 100% of external broadcast decks, scenes, studios, and identity while keeping Vault locked', () => {
  const base = resetDeviceCmsConfig();
  assert.equal(base.vaultBoundaryLocked, true);
  assert.equal(base.identity.stationCallSign, DEFAULT_DEVICE_CMS_IDENTITY.stationCallSign);

  let cfg = applyDeviceIdentityPatch(createDefaultDeviceCmsConfig(), {
    stationCallSign: 'SOLAR-09',
    epubGuideHeadline: 'Custom Sovereign Reader Deck',
  });
  cfg = applyDeviceChannelOverride(cfg, 0, {
    shortName: 'CUSTOM INTRO',
    welcomeTitle: 'Welcome to Solar Station 09',
  });
  cfg = applyDeviceSlideOverride(cfg, 0, 0, {
    title: 'Custom Scene 01',
    onScreenText: 'SOLAR MESH ONLINE',
    narration: 'Custom narration rendered live outside the Vault.',
  });
  cfg = applyDeviceStudioOverride(cfg, 2, {
    name: 'ORBIT VECTOR',
    tagline: 'Custom external vector lab',
  });

  const liveIntro = getBroadcastChannelDeck(0);
  assert.equal(liveIntro.shortName, 'CUSTOM INTRO');
  assert.equal(liveIntro.welcomeTitle, 'Welcome to Solar Station 09');
  assert.equal(liveIntro.slides[0].title, 'Custom Scene 01');
  assert.equal(liveIntro.slides[0].onScreenText, 'SOLAR MESH ONLINE');

  const metrics = computeDeviceCmsDashboardMetrics(cfg);
  assert.equal(metrics.vaultBoundaryIntegrityPct, 100);
  assert.equal(metrics.remoteCalls, 0);
  assert.equal(metrics.customizedChannelsCount, 1);
  assert.equal(metrics.customizedSlidesCount, 1);
  assert.equal(metrics.customizedStudiosCount, 1);
  assert.ok(metrics.customizedSurfacesCount >= 3);

  // Restore defaults so subsequent test suites see unmodified default decks
  const restored = resetDeviceCmsConfig();
  assert.equal(restored.vaultBoundaryLocked, true);
  assert.equal(getBroadcastChannelDeck(0).shortName, 'WELCOME INTRO');
});
