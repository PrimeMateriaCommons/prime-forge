import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CRM_CLIENT_ARTIFACTS,
  appendClientGrantArtifact,
  appendConsentScopeExtension,
  appendConsentTombstone,
  appendVerifiedCommArtifact,
  computeCrmDashboardMetrics,
  verifyClientMerkleInclusion,
} from './crmSovereignStore';

test('default Sovereign CRM artifacts load with local-only verified ed25519 chains and pre-seeded tombstone', () => {
  assert.equal(DEFAULT_CRM_CLIENT_ARTIFACTS.length, 6);
  const active = DEFAULT_CRM_CLIENT_ARTIFACTS.filter((c) => c.consentStatus === 'ACTIVE');
  const tombstoned = DEFAULT_CRM_CLIENT_ARTIFACTS.filter((c) => c.consentStatus === 'TOMBSTONE');
  assert.equal(active.length, 5);
  assert.equal(tombstoned.length, 1);

  for (const client of DEFAULT_CRM_CLIENT_ARTIFACTS) {
    assert.equal(client.storageLocality, 'LOCAL');
    const report = verifyClientMerkleInclusion(client, 16, 'ed25519 + SHA-256');
    assert.equal(report.signatureValid, true, `${client.name} ed25519 signature must verify`);
    assert.equal(report.chainIntact, true, `${client.name} consent DAG parent hashes must link`);
    assert.equal(report.merkleIncluded, true, `${client.name} head must match Merkle root`);
  }
});

test('appending a new customer-signed .av grant creates an ACTIVE proof-carrying artifact', () => {
  const outcome = appendClientGrantArtifact(DEFAULT_CRM_CLIENT_ARTIFACTS, {
    name: 'Lina Takahashi',
    role: 'Protocol Counsel',
    org: 'Kyoto Commons',
    handle: 'lina@kyotocommons.av',
    consentScope: 'Advisory governance + quarterly signed memos',
    digestHex: '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff',
    signatureHex: 'ffeeddccbbaa00998877665544332211ffeeddccbbaa00998877665544332211',
    signingSuite: 'ed25519 + SHA3-256',
    proofDepth: 24,
    nowIso: '2026-12-10T18:00:00.000Z',
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.clients.length, DEFAULT_CRM_CLIENT_ARTIFACTS.length + 1);
  assert.ok(outcome.updatedClient);
  assert.equal(outcome.updatedClient.fileName, 'lina-takahashi.av');
  assert.equal(outcome.updatedClient.consentStatus, 'ACTIVE');
  assert.equal(outcome.updatedClient.consentTimeline.length, 2);
  assert.equal(outcome.updatedClient.signedComms.length, 1);

  const report = verifyClientMerkleInclusion(outcome.updatedClient, 24, 'ed25519 + SHA3-256');
  assert.equal(report.signatureValid, true);
  assert.equal(report.chainIntact, true);
  assert.equal(report.merkleIncluded, true);
});

test('appending tombstone.av preserves prior artifacts and strictly refuses subsequent grants & comms', () => {
  const target = DEFAULT_CRM_CLIENT_ARTIFACTS[0];
  const priorTimelineLen = target.consentTimeline.length;
  const priorCommsLen = target.signedComms.length;

  const retracted = appendConsentTombstone(DEFAULT_CRM_CLIENT_ARTIFACTS, target.id, {
    retractionReason: 'Client retracted consent after audit delivery.',
    digestHex: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    signatureHex: '9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
    signingSuite: 'ed25519 + SHA-512',
    proofDepth: 20,
    nowIso: '2026-12-10T18:10:00.000Z',
  });

  assert.equal(retracted.ok, true);
  assert.ok(retracted.updatedClient);
  assert.equal(retracted.updatedClient.consentStatus, 'TOMBSTONE');
  assert.equal(retracted.updatedClient.consentTimeline.length, priorTimelineLen + 1);
  assert.equal(retracted.updatedClient.signedComms.length, priorCommsLen + 1);

  // Prior timeline intact and DAG verifies
  const report = verifyClientMerkleInclusion(retracted.updatedClient, 20, 'ed25519 + SHA-512');
  assert.equal(report.chainIntact, true);
  assert.equal(report.merkleIncluded, true);

  // Attempting to append a new consent scope grant is refused and increments refusalCount
  const refusedGrant = appendConsentScopeExtension(retracted.clients, target.id, {
    scopeSummary: 'Unauthorized renewal attempt',
    digestHex: '0000111122223333444455556666777788889999aaaabbbbccccddddeeeeffff',
    signatureHex: 'ffff0000111122223333444455556666777788889999aaaabbbbccccddddeeee',
    signingSuite: 'ed25519 + SHA-256',
    proofDepth: 16,
  });
  assert.equal(refusedGrant.ok, false);
  assert.equal(refusedGrant.refused, true);
  assert.equal(refusedGrant.updatedClient?.refusalCount, target.refusalCount + 1);

  // Attempting to transmit a new signed comm is also refused and increments refusalCount again
  const refusedComm = appendVerifiedCommArtifact(refusedGrant.clients, target.id, {
    fileName: 'reply.email.av',
    kind: 'email.av',
    subject: 'Follow-up after tombstone',
    digestHex: 'aaaa111122223333444455556666777788889999aaaabbbbccccddddeeeeffff',
    signatureHex: 'bbbb111122223333444455556666777788889999aaaabbbbccccddddeeeeffff',
    signerKey: 'ed25519:vault:operator',
  });
  assert.equal(refusedComm.ok, false);
  assert.equal(refusedComm.refused, true);
  assert.equal(refusedComm.updatedClient?.refusalCount, target.refusalCount + 2);
});

test('computeCrmDashboardMetrics reports local-only telemetry with Remote Calls strictly 0', () => {
  const metrics = computeCrmDashboardMetrics(
    DEFAULT_CRM_CLIENT_ARTIFACTS,
    18,
    'ed25519 + SHA-256',
    86,
  );
  assert.equal(metrics.remoteCalls, 0);
  assert.equal(metrics.localEncryptionPct, 100);
  assert.equal(metrics.totalClients, 6);
  assert.equal(metrics.activeClients, 5);
  assert.equal(metrics.tombstoneClients, 1);
  assert.equal(metrics.spectrumBars.length, 28);
  assert.equal(metrics.calendarDays.length, 31);
  assert.equal(metrics.dotMatrix.length, 28);
  assert.ok(metrics.merkleDagNodes > 20);
});
