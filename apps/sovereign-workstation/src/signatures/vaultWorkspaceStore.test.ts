import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_DATABANK_CONFIG,
  DEFAULT_ERP_FINANCIALS,
  DEFAULT_ERP_PROJECTS,
  DEFAULT_HOSTING_SITES,
  DEFAULT_LIBRARY_ITEMS,
  DEFAULT_LIBRARY_MEMBERS,
  DEFAULT_REGISTRAR_DOMAINS,
  DEFAULT_REGISTRAR_ROUTING,
  DEFAULT_RETRACTED_ARTIFACTS,
  DEFAULT_STAGED_HOLO_ARTIFACTS,
  assignTargetToHostingSite,
  computeDataBankMetrics,
  computeErpDashboardMetrics,
  computeLibraryDashboardMetrics,
} from './vaultWorkspaceStore';

test('Registrar Workbench defaults provide .av domain contracts, 5 retracted 410 Gone artifacts, staged .holo artifacts, and /etc/resolver/av routing', () => {
  assert.equal(DEFAULT_REGISTRAR_DOMAINS.length, 4);
  assert.deepEqual(
    DEFAULT_REGISTRAR_DOMAINS.map((d) => d.domain),
    ['constitution.av', 'myapp.av', 'meta-theorem.av', 'sovereign-mesh.av'],
  );
  assert.equal(DEFAULT_REGISTRAR_DOMAINS[0].contractMode, 'IMMUTABLE');
  assert.equal(DEFAULT_REGISTRAR_DOMAINS[1].contractMode, 'HEAD-POINTER');
  assert.equal(DEFAULT_REGISTRAR_DOMAINS[2].contractMode, 'PWEH-DAG');

  assert.equal(DEFAULT_RETRACTED_ARTIFACTS.length, 5);
  assert.equal(DEFAULT_RETRACTED_ARTIFACTS[0].artifactId, 'ART-7F3A-9C1D');
  assert.equal(DEFAULT_RETRACTED_ARTIFACTS[0].domainContract, 'auth.domain-contracts.core');
  for (const item of DEFAULT_RETRACTED_ARTIFACTS) {
    assert.equal(item.status, '410 Gone');
  }

  assert.equal(DEFAULT_STAGED_HOLO_ARTIFACTS.length, 4);
  assert.equal(DEFAULT_STAGED_HOLO_ARTIFACTS[0].fileName, 'constitution-v4.holo');
  assert.equal(DEFAULT_REGISTRAR_ROUTING.resolverPath, '/etc/resolver/av');
  assert.equal(DEFAULT_REGISTRAR_ROUTING.localCaTrusted, true);
});

test('assignTargetToHostingSite updates an existing hosting site with Crypt/Library target and increments releaseNum', () => {
  const initial = [...DEFAULT_HOSTING_SITES];
  const updated = assignTargetToHostingSite(initial, 'host-03', {
    assignedKind: 'Crypt',
    assignedId: 'crypt-99',
    assignedLabel: 'Signed NDA-01 Proof',
    assignedDigest: 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    domain: 'NDA.AVPRIME.LOCAL',
    routePath: 'contracts/nda-01',
    environment: 'Production',
  });

  assert.equal(updated.length, initial.length);
  const site = updated.find((s) => s.id === 'host-03');
  assert.ok(site);
  assert.equal(site.domain, 'nda.avprime.local');
  assert.equal(site.routePath, '/contracts/nda-01');
  assert.equal(site.environment, 'Production');
  assert.equal(site.tlsStatus, 'Issued');
  assert.equal(site.assignedKind, 'Crypt');
  assert.equal(site.assignedId, 'crypt-99');
  assert.equal(site.assignedLabel, 'Signed NDA-01 Proof');
  assert.equal(site.releaseNum, initial[2].releaseNum + 1);
});

test('assignTargetToHostingSite sets Preview TLS to Pending and creates a new route when siteId is custom', () => {
  const initial = [...DEFAULT_HOSTING_SITES];
  const updated = assignTargetToHostingSite(initial, 'host-custom-new', {
    assignedKind: 'Library',
    assignedId: 'lib-01',
    assignedLabel: 'Synchronization in Coupled Oscillators',
    assignedDigest: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    domain: 'papers.avprime.local',
    routePath: '/kuramoto',
    environment: 'Preview',
  });

  assert.equal(updated.length, initial.length + 1);
  const created = updated[0];
  assert.equal(created.id, 'host-custom-new');
  assert.equal(created.domain, 'papers.avprime.local');
  assert.equal(created.routePath, '/kuramoto');
  assert.equal(created.environment, 'Preview');
  assert.equal(created.tlsStatus, 'Pending');
  assert.equal(created.assignedKind, 'Library');
  assert.equal(created.releaseNum, 1);
});

test('computeLibraryDashboardMetrics aggregates Top 10 books, overdue fine buckets, and collection ratio', () => {
  const m = computeLibraryDashboardMetrics(DEFAULT_LIBRARY_ITEMS, DEFAULT_LIBRARY_MEMBERS);
  assert.equal(m.top10Books.length, 10);
  assert.equal(m.top10Books[0].title, 'The Alchemist');
  assert.equal(m.top10Books[0].checkouts, 214);
  assert.equal(m.outstandingFinesTotal, 38750);
  assert.equal(m.fines0to7, 12400);
  assert.equal(m.fines8to30, 18750);
  assert.equal(m.fines30plus, 7600);
  assert.equal(m.wifiSessionsMonth, 2914);
  assert.ok(m.totalCheckouts >= 3842);
  assert.equal(m.physicalPct + m.digitalPct, 100);
});

test('computeErpDashboardMetrics provides baseline KPI dashboard data and reacts to scenario & sales updates', () => {
  const base = computeErpDashboardMetrics(DEFAULT_ERP_PROJECTS, DEFAULT_ERP_FINANCIALS, 'Base');
  assert.equal(base.crossProfitMarginPct, 65);
  assert.equal(base.operatingRatioPct, 37);
  assert.equal(base.netProfitMarginPct, 39);
  assert.equal(base.totalBankBalanceUsd, 364000);
  assert.equal(base.workingCapitalUsd, 260000);
  assert.equal(base.monthlySales.length, 12);
  assert.equal(base.monthlyLiquidity.length, 12);
  assert.equal(base.incomeExpenses.length, 5);
  assert.equal(base.incomeExpenses[0].fyidK, 617);
  assert.equal(base.incomeExpenses[2].fyidK, 229);

  // Project Management ERP 6-panel telemetry
  assert.equal(base.healthSummary.timeText, '14% ahead of schedule.');
  assert.equal(base.healthSummary.tasksText, '12 tasks to be completed.');
  assert.equal(base.healthSummary.workloadText, '0 tasks overdue.');
  assert.equal(base.healthSummary.progressText, '14% complete.');
  assert.equal(base.healthSummary.costText, '42% under budget.');
  assert.deepEqual(base.taskBreakdown, {
    notStarted: 10,
    complete: 6,
    inProgress: 2,
    total: 18,
  });
  assert.deepEqual(
    base.phaseProgress.map((p) => ({ label: p.label, pct: p.pct })),
    [
      { label: 'Contracts', pct: 100 },
      { label: 'Design', pct: 80 },
      { label: 'Procurement', pct: 19 },
      { label: 'Execution', pct: 0 },
      { label: 'QA Review', pct: 0 },
      { label: 'Project Closeout', pct: 0 },
    ],
  );
  assert.equal(base.timeVariance.plannedCompletionPct, 0);
  assert.equal(base.timeVariance.actualCompletionPct, 14);
  assert.equal(base.timeVariance.variancePct, 14);
  assert.equal(base.costComparison.actualK, 3.48);
  assert.equal(base.costComparison.plannedK, 4.6);
  assert.equal(base.costComparison.budgetK, 6);
  assert.equal(base.teamWorkload.length, 5);

  const boosted = computeErpDashboardMetrics(
    DEFAULT_ERP_PROJECTS,
    { ...DEFAULT_ERP_FINANCIALS, salesDeltaUsd: 25000 },
    'Growth +12%',
  );
  assert.ok(boosted.totalBankBalanceUsd > base.totalBankBalanceUsd);
  assert.ok(boosted.incomeExpenses[0].fyidK > base.incomeExpenses[0].fyidK);
  assert.ok(boosted.monthlySales[11].actualK > base.monthlySales[11].actualK);
  assert.ok(boosted.phaseProgress[2].pct > base.phaseProgress[2].pct);
});

test('computeDataBankMetrics returns live data-as-currency valuation in AV credits and USD', () => {
  const base = computeDataBankMetrics({
    config: DEFAULT_DATABANK_CONFIG,
    vaultCount: 0,
    ledgerCount: 1,
    libraryCount: DEFAULT_LIBRARY_ITEMS.length,
    crmCount: 4,
    erpProjectCount: DEFAULT_ERP_PROJECTS.length,
    hostingSiteCount: DEFAULT_HOSTING_SITES.length,
  });

  assert.equal(base.mintedCreditsAvc, 42850);
  assert.equal(base.dataEquityUsdK, 684.2);
  assert.equal(base.blendedYieldMultiplier, 4.71);
  assert.equal(base.dailyTrend.length, 7);
  assert.equal(base.domainBars.length, 5);
  assert.equal(base.sovRows.length, 5);
  assert.equal(base.topAssets.length, 5);
  assert.equal(base.tierDistribution.length, 4);
  assert.equal(base.ledgerTags.length, 3);
  assert.equal(base.alerts.length, 4);

  const minted = computeDataBankMetrics({
    config: { ...DEFAULT_DATABANK_CONFIG, baseMintedCredits: 43850, exchangeRateUsdPerCredit: 20 },
    vaultCount: 2,
    ledgerCount: 4,
    libraryCount: DEFAULT_LIBRARY_ITEMS.length + 2,
    crmCount: 6,
    erpProjectCount: DEFAULT_ERP_PROJECTS.length + 1,
    hostingSiteCount: DEFAULT_HOSTING_SITES.length + 1,
  });
  assert.ok(minted.mintedCreditsAvc > base.mintedCreditsAvc);
  assert.ok(minted.dataEquityUsd > base.dataEquityUsd);
});

test('Sovereign Email separates Default Vault Message Router transport from CRM Communication Logs client context and Public Contact Form submissions', async () => {
  const {
    DEFAULT_CRM_CONTACTS,
    DEFAULT_SOVEREIGN_EMAILS,
    DEFAULT_SOVEREIGN_MAIL_IDENTITY,
    buildPublicContactFormEmailArtifact,
    createSignedEmailReply,
    filterCrmClientCommunicationEmails,
    filterRouterEmails,
  } = await import('./vaultWorkspaceStore');

  assert.equal(DEFAULT_SOVEREIGN_MAIL_IDENTITY.address, 'alice@alice.av');
  assert.ok(DEFAULT_SOVEREIGN_MAIL_IDENTITY.ed25519PublicKey.startsWith('ed25519:'));

  // Default Vault Message Router holds personal emails (bob@bob.av), client emails, public form packets, and system alerts
  const allRouter = filterRouterEmails(DEFAULT_SOVEREIGN_EMAILS, 'all');
  assert.equal(allRouter.length, 8);
  assert.ok(allRouter.some((e) => e.fromAddress === 'bob@bob.av' && e.category === 'personal'));
  assert.ok(
    allRouter.some(
      (e) => e.category === 'system-alert' && e.subject.includes('Domain myapp.av tombstoned'),
    ),
  );

  const alertsOnly = filterRouterEmails(DEFAULT_SOVEREIGN_EMAILS, 'system-alerts');
  assert.equal(alertsOnly.length, 3);
  assert.ok(alertsOnly.every((e) => e.category === 'system-alert'));

  // CRM Communication Logs filters out personal emails (bob@bob.av) and system alerts, keeping only client-linked email.av threads
  const crmLogs = filterCrmClientCommunicationEmails(
    DEFAULT_SOVEREIGN_EMAILS,
    DEFAULT_CRM_CONTACTS,
  );
  assert.equal(crmLogs.length, 3);
  assert.ok(crmLogs.every((e) => e.category === 'client'));
  assert.ok(!crmLogs.some((e) => e.fromAddress === 'bob@bob.av'));
  const corpMail = crmLogs.find((e) => e.fromAddress === 'client@corp.com');
  assert.ok(corpMail);
  assert.equal(corpMail.linkedInvoiceCode, 'INV-2026-104.av');
  assert.equal(corpMail.linkedContractCode, 'NDA-01 / MSA-CORP-2026');
  assert.ok((corpMail.previousPwehWitnesses ?? []).length >= 2);

  // Signing a reply uses the Vault's ed25519 identity
  const replied = createSignedEmailReply({
    email: DEFAULT_SOVEREIGN_EMAILS[0],
    replyBody: 'Count me in for the ridge cabin trip!',
    identity: DEFAULT_SOVEREIGN_MAIL_IDENTITY,
    signatureHex: '99887766554433221100aabbccddeeff99887766554433221100aabbccddeeff',
  });
  assert.ok(replied.replyArtifactName?.endsWith('.email.av'));
  assert.ok(replied.replySignature?.startsWith('ed25519:'));

  // Public Contact Form submission generates a locally signed email.av from contact@myapp.av
  const formMail = buildPublicContactFormEmailArtifact({
    hostedDomain: 'myapp.av',
    visitorName: 'Ada Lovelace',
    visitorEmail: 'ada@analytical.av',
    subject: 'Public form test',
    message: 'Testing prime-server <form> endpoint.',
    toAddress: DEFAULT_SOVEREIGN_MAIL_IDENTITY.address,
    contentHashHex: '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff',
    signatureHex: 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899',
    pwehHex: 'ffeeddccbbaa99887766554433221100ffeeddccbbaa99887766554433221100',
  });
  assert.equal(formMail.fromAddress, 'contact@myapp.av');
  assert.equal(formMail.category, 'contact-form');
  assert.equal(formMail.cslGatePassed, true);
});

