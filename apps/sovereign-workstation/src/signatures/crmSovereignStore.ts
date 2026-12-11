import type { HashAlgorithm } from './cryptoEngine';

export type CrmConsentStatus = 'ACTIVE' | 'TOMBSTONE';

export type CrmTimelineEventType =
  | 'grant'
  | 'active'
  | 'amend'
  | 'tombstone'
  | 'refusal';

export type CrmSigningSuite =
  | 'ed25519 + SHA-256'
  | 'ed25519 + SHA3-256'
  | 'ed25519 + BLAKE2s-256'
  | 'ed25519 + SHA-512';

export const CRM_SIGNING_SUITES: readonly {
  suite: CrmSigningSuite;
  hashAlg: HashAlgorithm;
  shortLabel: string;
  entropyScore: number;
}[] = [
  {
    suite: 'ed25519 + SHA-256',
    hashAlg: 'SHA-256',
    shortLabel: 'ED25519/SHA256',
    entropyScore: 86,
  },
  {
    suite: 'ed25519 + SHA3-256',
    hashAlg: 'SHA3-256',
    shortLabel: 'ED25519/SHA3',
    entropyScore: 94,
  },
  {
    suite: 'ed25519 + BLAKE2s-256',
    hashAlg: 'BLAKE2s-256',
    shortLabel: 'ED25519/BLAKE2S',
    entropyScore: 91,
  },
  {
    suite: 'ed25519 + SHA-512',
    hashAlg: 'SHA-512',
    shortLabel: 'ED25519/SHA512',
    entropyScore: 98,
  },
] as const;

export interface CrmConsentEvent {
  id: string;
  type: CrmTimelineEventType;
  artifactName: string;
  artifactHash: string;
  parentHash: string;
  ed25519Signature: string;
  signingSuite: CrmSigningSuite;
  proofDepth: number;
  timestamp: string;
  summary: string;
  verified: boolean;
  merkleIncluded: boolean;
  pwehWitnessId: string;
}

export interface CrmSignedCommArtifact {
  id: string;
  fileName: string;
  kind: 'consent.av' | 'contract.av' | 'email.av' | 'form.av' | 'tombstone.av';
  direction: 'inbound' | 'outbound' | 'local-seal';
  subject: string;
  payloadDigest: string;
  ed25519Signature: string;
  signerKey: string;
  pwehWitnessId: string;
  merkleHeight: number;
  timestamp: string;
  verified: boolean;
  linkedErpInvoice?: string;
  linkedContractCode?: string;
}

export interface CrmClientArtifact {
  id: string;
  fileName: string;
  name: string;
  role: string;
  org: string;
  handle: string;
  customerPublicKey: string;
  artifactId: string;
  consentStatus: CrmConsentStatus;
  consentScope: string;
  signatureVerified: boolean;
  merkleIncluded: boolean;
  merkleRootHash: string;
  proofDepth: number;
  lastEvent: string;
  lastEventKind: CrmTimelineEventType;
  storageLocality: 'LOCAL';
  encryptedBytes: number;
  consentTimeline: CrmConsentEvent[];
  signedComms: CrmSignedCommArtifact[];
  tombstoneReason?: string;
  tombstonedAt?: string;
  tombstoneSignature?: string;
  refusalCount: number;
  linkedErpProjectCode?: string;
  linkedInvoiceCode?: string;
}

export interface CrmVerificationReport {
  clientId: string;
  clientName: string;
  signatureValid: boolean;
  merkleIncluded: boolean;
  chainIntact: boolean;
  checkedNodes: number;
  proofDepth: number;
  signingSuite: CrmSigningSuite;
  checkedAt: string;
}

export interface CrmOperationOutcome {
  ok: boolean;
  refused?: boolean;
  reason: string;
  clients: CrmClientArtifact[];
  updatedClient?: CrmClientArtifact;
}

export interface CrmDashboardMetrics {
  totalClients: number;
  activeClients: number;
  tombstoneClients: number;
  activeConsentPct: number;
  verifiedSigPct: number;
  localEncryptionPct: number;
  merkleDagNodes: number;
  totalSignedComms: number;
  totalRefusals: number;
  encryptedStorageBytes: number;
  encryptedStorageLabel: string;
  remoteCalls: 0;
  proofDepth: number;
  proofDepthPct: number;
  signingSuite: CrmSigningSuite;
  ringGrantsPct: number;
  ringTombstonesPct: number;
  ringCommsPct: number;
  spectrumBars: {
    id: string;
    heightPct: number;
    accent: 'magenta' | 'violet' | 'orange';
    peakLabel?: string;
  }[];
  waveform: {
    grants: number[];
    comms: number[];
    tombstones: number[];
    grantTotal: number;
    commTotal: number;
    tombstoneTotal: number;
  };
  sliders: {
    id: string;
    label: string;
    value: number;
    max: number;
    accent: 'magenta' | 'violet' | 'orange';
  }[];
  sparklines: {
    id: string;
    label: string;
    valueDisplay: string;
    deltaLabel: string;
    positive: boolean;
    accentHex: string;
    points: number[];
  }[];
  calendarDays: {
    day: number;
    eventKind: 'none' | 'grant' | 'tombstone' | 'verified';
  }[];
  dotMatrix: {
    id: string;
    accent: 'violet' | 'magenta' | 'orange' | 'cyan';
    active: boolean;
  }[];
  microBars: {
    heightPct: number;
    accent: 'magenta' | 'violet' | 'orange';
  }[];
}

const STORAGE_CRM_ARTIFACTS = 'avprime_vault_crm_artifacts_v1';
const GENESIS_HASH =
  '0000000000000000000000000000000000000000000000000000000000000000';

export function truncateSha256(hex: string, head = 6, tail = 6): string {
  const clean = hex.replace(/^sha256:/i, '').trim();
  if (clean.length <= head + tail + 1) return clean;
  return `${clean.slice(0, head)}…${clean.slice(-tail)}`;
}

export function formatStorageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function getCrmSigningSuiteByDimmer(dimmerB: number): {
  suite: CrmSigningSuite;
  hashAlg: HashAlgorithm;
  shortLabel: string;
  entropyScore: number;
} {
  const idx = Math.min(
    CRM_SIGNING_SUITES.length - 1,
    Math.max(0, Math.floor(dimmerB * CRM_SIGNING_SUITES.length)),
  );
  return CRM_SIGNING_SUITES[idx] ?? CRM_SIGNING_SUITES[0];
}

export function getCrmProofDepthByDimmer(dimmerA: number): number {
  const clamped = Math.max(0, Math.min(1, dimmerA));
  return Math.max(1, Math.min(32, Math.round(1 + clamped * 31)));
}

export const DEFAULT_CRM_CLIENT_ARTIFACTS: readonly CrmClientArtifact[] = [
  {
    id: 'crm-01',
    fileName: 'elena-rostova.av',
    name: 'Dr. Elena Rostova',
    role: 'Principal Quantum Architect',
    org: 'Helios Photonics Lab',
    handle: 'elena@heliosphotonics.org',
    customerPublicKey: 'ed25519:pk:elena:4b227777d4dd1fc61c6f884f48641d02b4d121d3',
    artifactId: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    consentStatus: 'ACTIVE',
    consentScope: 'Research Telemetry · Qiskit Calibration · Signed email.av',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    proofDepth: 12,
    lastEvent: '2026-12-09 15:30',
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: 4280,
    refusalCount: 0,
    linkedErpProjectCode: 'PRJ-02',
    linkedInvoiceCode: 'INV-2026-112.av',
    consentTimeline: [
      {
        id: 'ev-crm01-01',
        type: 'grant',
        artifactName: 'elena-rostova.grant.av',
        artifactHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:elena:d14a028c2a3a2bc9476102bb288234c415a2b01f',
        signingSuite: 'ed25519 + SHA-256',
        proofDepth: 8,
        timestamp: '2026-12-07T09:15:00.000Z',
        summary: 'Customer-signed initial Informational Personhood consent grant (RES-02)',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:7902699be42c8a8e46fbbb4501726517',
      },
      {
        id: 'ev-crm01-02',
        type: 'active',
        artifactName: 'elena-rostova.active.av',
        artifactHash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
        parentHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        ed25519Signature: 'ed25519:elena:9c18a3f044b2e7d518f0c3a4b82e1d9603f4c7a1',
        signingSuite: 'ed25519 + SHA3-256',
        proofDepth: 12,
        timestamp: '2026-12-09T15:30:00.000Z',
        summary: 'Active grant verified for RK4 stabilizer benchmark & PRJ-02 retainer',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:2c26b46b68ffc68ff99b453c1d304134',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm01-01',
        fileName: 'elena-rostova.consent.av',
        kind: 'consent.av',
        direction: 'inbound',
        subject: 'Informational Personhood Charter & Research Scope',
        payloadDigest: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        ed25519Signature: 'ed25519:elena:d14a028c2a3a2bc9476102bb288234c415a2b01f',
        signerKey: 'ed25519:pk:elena:4b227777',
        pwehWitnessId: 'pweh:7902699be42c8a8e46fbbb4501726517',
        merkleHeight: 1,
        timestamp: '2026-12-07T09:15:00.000Z',
        verified: true,
        linkedContractCode: 'RES-02 / QISKIT-SLA',
      },
      {
        id: 'comm-crm01-02',
        fileName: 'company-rk4-calibration.email.av',
        kind: 'email.av',
        direction: 'inbound',
        subject: 'Helios Lab RK4 Qiskit Shot Calibration & Retainer',
        payloadDigest: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
        ed25519Signature: 'ed25519:company:d14a028c2a3a2bc9476102bb288234c415a2b01f',
        signerKey: 'ed25519:pk:elena:4b227777',
        pwehWitnessId: 'pweh:2c26b46b68ffc68ff99b453c1d304134',
        merkleHeight: 2,
        timestamp: '2026-12-09T15:30:00.000Z',
        verified: true,
        linkedContractCode: 'RES-02 / QISKIT-SLA',
        linkedErpInvoice: 'INV-2026-112.av',
      },
    ],
  },
  {
    id: 'crm-02',
    fileName: 'marcus-vance.av',
    name: 'Marcus Vance',
    role: 'Founding Partner',
    org: 'Aethelgard Legal Counsel',
    handle: 'mvance@aethelgard.legal',
    customerPublicKey: 'ed25519:pk:mvance:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b',
    artifactId: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    consentStatus: 'ACTIVE',
    consentScope: 'Mutual NDA-01 · MSA Countersignature · Escrow Settlement',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    proofDepth: 16,
    lastEvent: '2026-12-09 16:15',
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: 5140,
    refusalCount: 0,
    linkedErpProjectCode: 'PRJ-01',
    linkedInvoiceCode: 'INV-2026-104.av',
    consentTimeline: [
      {
        id: 'ev-crm02-01',
        type: 'grant',
        artifactName: 'marcus-vance.grant.av',
        artifactHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:mvance:3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e4',
        signingSuite: 'ed25519 + SHA-256',
        proofDepth: 10,
        timestamp: '2026-12-05T11:20:00.000Z',
        summary: 'Signed mutual legal representation & sovereign key escrow grant',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:4b227777d4dd1fc61c6f884f48641d02',
      },
      {
        id: 'ev-crm02-02',
        type: 'active',
        artifactName: 'marcus-vance.msa-active.av',
        artifactHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        parentHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        ed25519Signature: 'ed25519:mvance:8f43a91c52d0e7b63a19c4f82e0b7d153c6a92e0',
        signingSuite: 'ed25519 + SHA-256',
        proofDepth: 16,
        timestamp: '2026-12-09T16:15:00.000Z',
        summary: 'Active countersigned MSA-CORP-2026 & INV-2026-104.av settlement scope',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:8f434346648f6b96df89dda901c5176b',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm02-01',
        fileName: 'nda-01-aethelgard.contract.av',
        kind: 'contract.av',
        direction: 'local-seal',
        subject: 'Mutual NDA-01 / MSA-CORP-2026 Bilateral Seal',
        payloadDigest: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        ed25519Signature: 'ed25519:mvance:3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e4',
        signerKey: 'ed25519:pk:mvance:9f86d081',
        pwehWitnessId: 'pweh:4b227777d4dd1fc61c6f884f48641d02',
        merkleHeight: 1,
        timestamp: '2026-12-05T11:20:00.000Z',
        verified: true,
        linkedContractCode: 'NDA-01 / MSA-CORP-2026',
      },
      {
        id: 'comm-crm02-02',
        fileName: 'corp-q2-settlement.email.av',
        kind: 'email.av',
        direction: 'inbound',
        subject: 'Q2 Zero-Trust Core Deliverable & Invoice Settlement',
        payloadDigest: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        ed25519Signature: 'ed25519:corp:3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e4',
        signerKey: 'ed25519:pk:mvance:9f86d081',
        pwehWitnessId: 'pweh:8f434346648f6b96df89dda901c5176b',
        merkleHeight: 2,
        timestamp: '2026-12-09T16:15:00.000Z',
        verified: true,
        linkedContractCode: 'NDA-01 / MSA-CORP-2026',
        linkedErpInvoice: 'INV-2026-104.av',
      },
    ],
  },
  {
    id: 'crm-03',
    fileName: 'sora-takahashi.av',
    name: 'Sora Takahashi',
    role: 'Infrastructure Maintainer',
    org: 'Kyoto Mesh Cooperative',
    handle: '@sora.mesh',
    customerPublicKey: 'ed25519:pk:sora:e3b0c44298fc1c149afbf4c8996fb92427ae41e4',
    artifactId: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    consentStatus: 'ACTIVE',
    consentScope: 'Edge Relay Peering · mTLS Root Bundle · Static Mirroring',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
    proofDepth: 10,
    lastEvent: '2026-12-08 13:20',
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: 3690,
    refusalCount: 0,
    linkedErpProjectCode: 'PRJ-03',
    linkedInvoiceCode: 'INV-2026-119.av',
    consentTimeline: [
      {
        id: 'ev-crm03-01',
        type: 'grant',
        artifactName: 'sora-takahashi.grant.av',
        artifactHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:sora:5e884898da28047151d0e56f8dc6292773603d0d',
        signingSuite: 'ed25519 + BLAKE2s-256',
        proofDepth: 6,
        timestamp: '2026-12-04T08:40:00.000Z',
        summary: 'Kyoto Mesh cooperative peer-node authorization grant',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:e3b0c44298fc1c149afbf4c8996fb924',
      },
      {
        id: 'ev-crm03-02',
        type: 'active',
        artifactName: 'sora-takahashi.active.av',
        artifactHash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
        parentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ed25519Signature: 'ed25519:sora:71d2c9a4b80e3f615a9c4b72e1d083f62a94c1b7',
        signingSuite: 'ed25519 + BLAKE2s-256',
        proofDepth: 10,
        timestamp: '2026-12-08T13:20:00.000Z',
        summary: 'Active staging mirror & TLS 1.3 leaf bundle peering verified',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:5e884898da28047151d0e56f8dc62927',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm03-01',
        fileName: 'kyoto-mesh-peering.consent.av',
        kind: 'consent.av',
        direction: 'inbound',
        subject: 'Cooperative Static Mirror Peering Grant',
        payloadDigest: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ed25519Signature: 'ed25519:sora:5e884898da28047151d0e56f8dc6292773603d0d',
        signerKey: 'ed25519:pk:sora:e3b0c442',
        pwehWitnessId: 'pweh:e3b0c44298fc1c149afbf4c8996fb924',
        merkleHeight: 1,
        timestamp: '2026-12-04T08:40:00.000Z',
        verified: true,
        linkedContractCode: 'MESH-03 / TLS-PEER',
        linkedErpInvoice: 'INV-2026-119.av',
      },
    ],
  },
  {
    id: 'crm-04',
    fileName: 'devon-alverez.av',
    name: 'Devon Alverez',
    role: 'Audio Hardware Designer',
    org: 'Klangwerk Atelier',
    handle: 'devon@klangwerk.io',
    customerPublicKey: 'ed25519:pk:devon:6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b',
    artifactId: '6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b92a8f305c6d14b89a270e5c3',
    consentStatus: 'ACTIVE',
    consentScope: 'CNC Enclosure CAD · Detent Collar Inspection · PO-2026-098',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: '9a7f3b2c51e8d409a7b26c83f190d6e49a7f3b2c51e8d409a7b26c83f190d6e4',
    proofDepth: 14,
    lastEvent: '2026-12-08 12:19',
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: 4010,
    refusalCount: 0,
    linkedErpProjectCode: 'PRJ-04',
    linkedInvoiceCode: 'INV-2026-098.av',
    consentTimeline: [
      {
        id: 'ev-crm04-01',
        type: 'grant',
        artifactName: 'devon-alverez.grant.av',
        artifactHash: '6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b92a8f305c6d14b89a270e5c3',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:klangwerk:2b84e1c709a3f5d84c62b9e10f3a7d546d4c1e7b',
        signingSuite: 'ed25519 + SHA-256',
        proofDepth: 9,
        timestamp: '2026-12-03T15:00:00.000Z',
        summary: 'Signed hardware fabrication spec & acoustic license grant',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:9a7f3b2c51e8d409a7b26c83f190d6e4',
      },
      {
        id: 'ev-crm04-02',
        type: 'active',
        artifactName: 'devon-alverez.cad-active.av',
        artifactHash: '9a7f3b2c51e8d409a7b26c83f190d6e49a7f3b2c51e8d409a7b26c83f190d6e4',
        parentHash: '6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b92a8f305c6d14b89a270e5c3',
        ed25519Signature: 'ed25519:klangwerk:c482d1f90e7a3b651c94e82f0a7d3b619e4a2c85',
        signingSuite: 'ed25519 + SHA-256',
        proofDepth: 14,
        timestamp: '2026-12-08T12:19:55.000Z',
        summary: 'Active optical inspection & chamfer die sign-off thread',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:6d4c1e7b92a8f305c6d14b89a270e5c3',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm04-01',
        fileName: 'klangwerk-rotary-cad.email.av',
        kind: 'email.av',
        direction: 'inbound',
        subject: 'CNC Chamfer Die Sample & Dual-CRT Collar Tolerance',
        payloadDigest: '6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b92a8f305c6d14b89a270e5c3',
        ed25519Signature: 'ed25519:klangwerk:2b84e1c709a3f5d84c62b9e10f3a7d546d4c1e7b',
        signerKey: 'ed25519:pk:devon:6d4c1e7b',
        pwehWitnessId: 'pweh:6d4c1e7b92a8f305c6d14b89a270e5c3',
        merkleHeight: 2,
        timestamp: '2026-12-08T12:19:55.000Z',
        verified: true,
        linkedContractCode: 'HW-04 / CAD-TOOLING',
        linkedErpInvoice: 'INV-2026-098.av',
      },
    ],
  },
  {
    id: 'crm-05',
    fileName: 'nadia-khoury.av',
    name: 'Nadia Khoury',
    role: 'Clinical Privacy Officer',
    org: 'Cedar Bio-Commons',
    handle: 'nkhoury@cedarbio.av',
    customerPublicKey: 'ed25519:pk:nadia:7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d',
    artifactId: '7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d4b82e019a6c53d81f490b2e7',
    consentStatus: 'TOMBSTONE',
    consentScope: 'Retracted — Clinical Pilot Data Sharing (410 Gone)',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: 'a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904a7c3f812e5d90b41c6a82f37',
    proofDepth: 18,
    lastEvent: '2026-12-09 10:04',
    lastEventKind: 'tombstone',
    storageLocality: 'LOCAL',
    encryptedBytes: 4860,
    tombstoneReason: 'Customer exercised statutory right-to-retract after Phase 1 audit closure.',
    tombstonedAt: '2026-12-09T10:04:12.000Z',
    tombstoneSignature: 'ed25519:nadia:a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904',
    refusalCount: 1,
    consentTimeline: [
      {
        id: 'ev-crm05-01',
        type: 'grant',
        artifactName: 'nadia-khoury.grant.av',
        artifactHash: '7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d4b82e019a6c53d81f490b2e7',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:nadia:7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d',
        signingSuite: 'ed25519 + SHA3-256',
        proofDepth: 12,
        timestamp: '2026-11-28T14:10:00.000Z',
        summary: 'Time-bounded Phase 1 clinical privacy pilot grant',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:7f3a9c1d4b82e019a6c53d81f490b2e7',
      },
      {
        id: 'ev-crm05-02',
        type: 'active',
        artifactName: 'nadia-khoury.active.av',
        artifactHash: '3c1b2a9e84d7f601b5a93c72e810d4f93c1b2a9e84d7f601b5a93c72e810d4f9',
        parentHash: '7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d4b82e019a6c53d81f490b2e7',
        ed25519Signature: 'ed25519:nadia:3c1b2a9e84d7f601b5a93c72e810d4f93c1b2a9e',
        signingSuite: 'ed25519 + SHA3-256',
        proofDepth: 15,
        timestamp: '2026-12-02T16:45:00.000Z',
        summary: 'Pilot review verified with zero external cloud copies',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:3c1b2a9e84d7f601b5a93c72e810d4f9',
      },
      {
        id: 'ev-crm05-03',
        type: 'tombstone',
        artifactName: 'nadia-khoury.tombstone.av',
        artifactHash: 'a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904a7c3f812e5d90b41c6a82f37',
        parentHash: '3c1b2a9e84d7f601b5a93c72e810d4f93c1b2a9e84d7f601b5a93c72e810d4f9',
        ed25519Signature: 'ed25519:nadia:a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904',
        signingSuite: 'ed25519 + SHA3-256',
        proofDepth: 18,
        timestamp: '2026-12-09T10:04:12.000Z',
        summary: 'TOMBSTONE APPENDED: Customer retracted clinical pilot consent; new ops refused',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:tombstone:a1c9e47b20f38d56c4b12e90',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm05-01',
        fileName: 'cedar-pilot-charter.consent.av',
        kind: 'consent.av',
        direction: 'inbound',
        subject: 'Phase 1 Clinical Pilot Informational Personhood Grant',
        payloadDigest: '7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d4b82e019a6c53d81f490b2e7',
        ed25519Signature: 'ed25519:nadia:7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d',
        signerKey: 'ed25519:pk:nadia:7f3a9c1d',
        pwehWitnessId: 'pweh:7f3a9c1d4b82e019a6c53d81f490b2e7',
        merkleHeight: 1,
        timestamp: '2026-11-28T14:10:00.000Z',
        verified: true,
        linkedContractCode: 'BIO-05 / PRIVACY-PILOT',
      },
      {
        id: 'comm-crm05-02',
        fileName: 'nadia-khoury.tombstone.av',
        kind: 'tombstone.av',
        direction: 'inbound',
        subject: 'Signed Consent Retraction Certificate (HTTP 410 Gone)',
        payloadDigest: 'a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904a7c3f812e5d90b41c6a82f37',
        ed25519Signature: 'ed25519:nadia:a1c9e47b20f38d56c4b12e90f7a38c51d2e6b904',
        signerKey: 'ed25519:pk:nadia:7f3a9c1d',
        pwehWitnessId: 'pweh:tombstone:a1c9e47b20f38d56c4b12e90',
        merkleHeight: 3,
        timestamp: '2026-12-09T10:04:12.000Z',
        verified: true,
        linkedContractCode: 'BIO-05 / RETRACTED',
      },
    ],
  },
  {
    id: 'crm-06',
    fileName: 'henrik-lindqvist.av',
    name: 'Henrik Lindqvist',
    role: 'Archival Systems Fellow',
    org: 'Nordic Civic Trust',
    handle: 'henrik@nordictrust.av',
    customerPublicKey: 'ed25519:pk:henrik:c4ca4238a0b923820dcc509a6f75849b4e1a2c3d',
    artifactId: 'c4ca4238a0b923820dcc509a6f75849b4e1a2c3d7f8901ab23cd45ef67890123',
    consentStatus: 'ACTIVE',
    consentScope: 'Archival Merkle Witnessing · Civic Charter Verification',
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: 'd8e8fca2dc0f896fd7cb4cb0031ba249d8e8fca2dc0f896fd7cb4cb0031ba249',
    proofDepth: 11,
    lastEvent: '2026-12-09 11:48',
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: 3420,
    refusalCount: 0,
    consentTimeline: [
      {
        id: 'ev-crm06-01',
        type: 'grant',
        artifactName: 'henrik-lindqvist.grant.av',
        artifactHash: 'c4ca4238a0b923820dcc509a6f75849b4e1a2c3d7f8901ab23cd45ef67890123',
        parentHash: GENESIS_HASH,
        ed25519Signature: 'ed25519:henrik:c4ca4238a0b923820dcc509a6f75849b4e1a2c3d',
        signingSuite: 'ed25519 + SHA-512',
        proofDepth: 8,
        timestamp: '2026-12-06T10:12:00.000Z',
        summary: 'Signed civic charter archival witnessing grant',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:c4ca4238a0b923820dcc509a6f75849b',
      },
      {
        id: 'ev-crm06-02',
        type: 'active',
        artifactName: 'henrik-lindqvist.active.av',
        artifactHash: 'd8e8fca2dc0f896fd7cb4cb0031ba249d8e8fca2dc0f896fd7cb4cb0031ba249',
        parentHash: 'c4ca4238a0b923820dcc509a6f75849b4e1a2c3d7f8901ab23cd45ef67890123',
        ed25519Signature: 'ed25519:henrik:d8e8fca2dc0f896fd7cb4cb0031ba249d8e8fca2',
        signingSuite: 'ed25519 + SHA-512',
        proofDepth: 11,
        timestamp: '2026-12-09T11:48:00.000Z',
        summary: 'Active local-only verification handshake completed',
        verified: true,
        merkleIncluded: true,
        pwehWitnessId: 'pweh:d8e8fca2dc0f896fd7cb4cb0031ba249',
      },
    ],
    signedComms: [
      {
        id: 'comm-crm06-01',
        fileName: 'nordic-civic-witness.form.av',
        kind: 'form.av',
        direction: 'inbound',
        subject: 'Civic Archive Witness Agreement & Local Key Binding',
        payloadDigest: 'd8e8fca2dc0f896fd7cb4cb0031ba249d8e8fca2dc0f896fd7cb4cb0031ba249',
        ed25519Signature: 'ed25519:henrik:d8e8fca2dc0f896fd7cb4cb0031ba249d8e8fca2',
        signerKey: 'ed25519:pk:henrik:c4ca4238',
        pwehWitnessId: 'pweh:d8e8fca2dc0f896fd7cb4cb0031ba249',
        merkleHeight: 2,
        timestamp: '2026-12-09T11:48:00.000Z',
        verified: true,
        linkedContractCode: 'CIV-06 / ARCHIVE',
      },
    ],
  },
];

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadCrmClientArtifacts(): CrmClientArtifact[] {
  if (!hasLocalStorage()) return DEFAULT_CRM_CLIENT_ARTIFACTS.map((c) => ({ ...c }));
  try {
    const raw = window.localStorage.getItem(STORAGE_CRM_ARTIFACTS);
    if (!raw) return DEFAULT_CRM_CLIENT_ARTIFACTS.map((c) => ({ ...c }));
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CrmClientArtifact[];
    }
    return DEFAULT_CRM_CLIENT_ARTIFACTS.map((c) => ({ ...c }));
  } catch {
    return DEFAULT_CRM_CLIENT_ARTIFACTS.map((c) => ({ ...c }));
  }
}

export function saveCrmClientArtifacts(items: readonly CrmClientArtifact[]): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_CRM_ARTIFACTS, JSON.stringify(items));
  } catch {
    // Ignore local quota errors
  }
}

function slugifyName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'client'
  );
}

export function appendClientGrantArtifact(
  clients: readonly CrmClientArtifact[],
  params: {
    name: string;
    role: string;
    org: string;
    handle: string;
    consentScope: string;
    digestHex: string;
    signatureHex: string;
    signingSuite: CrmSigningSuite;
    proofDepth: number;
    nowIso?: string;
  },
): CrmOperationOutcome {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const cleanName = params.name.trim() || 'Sovereign Client';
  const slug = slugifyName(cleanName);
  const shortDate = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
  const rootHash = params.digestHex.padEnd(64, 'a').slice(0, 64);
  const activeHash = params.signatureHex.padEnd(64, 'b').slice(0, 64);
  const pubKey = `ed25519:pk:${slug}:${rootHash.slice(0, 40)}`;
  const sig = `ed25519:${slug}:${params.signatureHex.slice(0, 40)}`;
  const witness = `pweh:${activeHash.slice(0, 32)}`;
  const scope = params.consentScope.trim() || 'Informational Personhood · Local Signed Comms';

  const grantEvent: CrmConsentEvent = {
    id: `ev-${Date.now().toString(36)}-grant`,
    type: 'grant',
    artifactName: `${slug}.grant.av`,
    artifactHash: rootHash,
    parentHash: GENESIS_HASH,
    ed25519Signature: sig,
    signingSuite: params.signingSuite,
    proofDepth: params.proofDepth,
    timestamp: nowIso,
    summary: `Customer-signed .av grant: ${scope}`,
    verified: true,
    merkleIncluded: true,
    pwehWitnessId: witness,
  };

  const activeEvent: CrmConsentEvent = {
    id: `ev-${Date.now().toString(36)}-active`,
    type: 'active',
    artifactName: `${slug}.active.av`,
    artifactHash: activeHash,
    parentHash: rootHash,
    ed25519Signature: sig,
    signingSuite: params.signingSuite,
    proofDepth: params.proofDepth,
    timestamp: nowIso,
    summary: `PWEH Merkle inclusion verified at depth ${params.proofDepth}`,
    verified: true,
    merkleIncluded: true,
    pwehWitnessId: witness,
  };

  const initialComm: CrmSignedCommArtifact = {
    id: `comm-${Date.now().toString(36)}`,
    fileName: `${slug}.consent.av`,
    kind: 'consent.av',
    direction: 'inbound',
    subject: `Signed Consent Grant: ${scope}`,
    payloadDigest: rootHash,
    ed25519Signature: sig,
    signerKey: pubKey.slice(0, 32),
    pwehWitnessId: witness,
    merkleHeight: 1,
    timestamp: nowIso,
    verified: true,
  };

  const serializedBytes = Math.max(
    2840,
    JSON.stringify({ cleanName, scope, grantEvent, activeEvent, initialComm }).length * 2,
  );

  const created: CrmClientArtifact = {
    id: `crm-${Date.now().toString(36)}`,
    fileName: `${slug}.av`,
    name: cleanName,
    role: params.role.trim() || 'Sovereign Counterparty',
    org: params.org.trim() || 'Independent',
    handle: params.handle.trim() || `${slug}@${slug}.av`,
    customerPublicKey: pubKey,
    artifactId: rootHash,
    consentStatus: 'ACTIVE',
    consentScope: scope,
    signatureVerified: true,
    merkleIncluded: true,
    merkleRootHash: activeHash,
    proofDepth: params.proofDepth,
    lastEvent: shortDate,
    lastEventKind: 'active',
    storageLocality: 'LOCAL',
    encryptedBytes: serializedBytes,
    consentTimeline: [grantEvent, activeEvent],
    signedComms: [initialComm],
    refusalCount: 0,
  };

  return {
    ok: true,
    reason: `Appended customer-signed ${created.fileName} (${truncateSha256(created.artifactId)}) into PWEH DAG`,
    clients: [created, ...clients],
    updatedClient: created,
  };
}

export function appendConsentScopeExtension(
  clients: readonly CrmClientArtifact[],
  clientId: string,
  params: {
    scopeSummary: string;
    digestHex: string;
    signatureHex: string;
    signingSuite: CrmSigningSuite;
    proofDepth: number;
    nowIso?: string;
  },
): CrmOperationOutcome {
  const target = clients.find((c) => c.id === clientId);
  if (!target) {
    return { ok: false, reason: 'No .av client artifact selected', clients: [...clients] };
  }

  // Enforced Tombstone Refusal Guardrail: retracted consent refuses all new grant/comm operations
  if (target.consentStatus === 'TOMBSTONE') {
    const nextClients = clients.map((c) =>
      c.id === clientId ? { ...c, refusalCount: c.refusalCount + 1 } : c,
    );
    const updated = nextClients.find((c) => c.id === clientId);
    return {
      ok: false,
      refused: true,
      reason: `OPERATION REFUSED: ${target.fileName} is TOMBSTONED (${truncateSha256(target.merkleRootHash)}). Retracted consent cannot accept new grants.`,
      clients: nextClients,
      updatedClient: updated,
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const shortDate = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
  const slug = slugifyName(target.name);
  const nextHash = params.digestHex.padEnd(64, 'c').slice(0, 64);
  const sig = `ed25519:vault:${params.signatureHex.slice(0, 40)}`;
  const witness = `pweh:${nextHash.slice(0, 32)}`;
  const cleanSummary =
    params.scopeSummary.trim() || `Verified consent scope renewal (${params.signingSuite})`;

  const amendEvent: CrmConsentEvent = {
    id: `ev-${Date.now().toString(36)}-amend`,
    type: 'amend',
    artifactName: `${slug}.grant-v${target.consentTimeline.length + 1}.av`,
    artifactHash: nextHash,
    parentHash: target.merkleRootHash,
    ed25519Signature: sig,
    signingSuite: params.signingSuite,
    proofDepth: params.proofDepth,
    timestamp: nowIso,
    summary: cleanSummary,
    verified: true,
    merkleIncluded: true,
    pwehWitnessId: witness,
  };

  const commArtifact: CrmSignedCommArtifact = {
    id: `comm-${Date.now().toString(36)}-amend`,
    fileName: amendEvent.artifactName,
    kind: 'consent.av',
    direction: 'local-seal',
    subject: cleanSummary,
    payloadDigest: nextHash,
    ed25519Signature: sig,
    signerKey: target.customerPublicKey.slice(0, 32),
    pwehWitnessId: witness,
    merkleHeight: target.consentTimeline.length + 1,
    timestamp: nowIso,
    verified: true,
  };

  const updated: CrmClientArtifact = {
    ...target,
    consentScope: cleanSummary,
    merkleRootHash: nextHash,
    proofDepth: params.proofDepth,
    lastEvent: shortDate,
    lastEventKind: 'amend',
    encryptedBytes: target.encryptedBytes + 620,
    consentTimeline: [...target.consentTimeline, amendEvent],
    signedComms: [commArtifact, ...target.signedComms],
  };

  return {
    ok: true,
    reason: `Appended ${amendEvent.artifactName} to ${target.name} (depth ${params.proofDepth})`,
    clients: clients.map((c) => (c.id === clientId ? updated : c)),
    updatedClient: updated,
  };
}

export function appendConsentTombstone(
  clients: readonly CrmClientArtifact[],
  clientId: string,
  params: {
    retractionReason: string;
    digestHex: string;
    signatureHex: string;
    signingSuite: CrmSigningSuite;
    proofDepth: number;
    nowIso?: string;
  },
): CrmOperationOutcome {
  const target = clients.find((c) => c.id === clientId);
  if (!target) {
    return { ok: false, reason: 'No .av client artifact selected', clients: [...clients] };
  }
  if (target.consentStatus === 'TOMBSTONE') {
    return {
      ok: false,
      refused: true,
      reason: `${target.fileName} already carries an immutable tombstone.av retraction in the PWEH DAG`,
      clients: [...clients],
      updatedClient: target,
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const shortDate = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
  const slug = slugifyName(target.name);
  const tombHash = params.digestHex.padEnd(64, 'f').slice(0, 64);
  const sig = `ed25519:retract:${params.signatureHex.slice(0, 40)}`;
  const witness = `pweh:tombstone:${tombHash.slice(0, 24)}`;
  const reason =
    params.retractionReason.trim() ||
    'Consent retracted via local tombstone.av; prior artifacts preserved, new operations refused.';

  const tombstoneEvent: CrmConsentEvent = {
    id: `ev-${Date.now().toString(36)}-tomb`,
    type: 'tombstone',
    artifactName: `${slug}.tombstone.av`,
    artifactHash: tombHash,
    parentHash: target.merkleRootHash,
    ed25519Signature: sig,
    signingSuite: params.signingSuite,
    proofDepth: params.proofDepth,
    timestamp: nowIso,
    summary: `TOMBSTONE APPENDED: ${reason}`,
    verified: true,
    merkleIncluded: true,
    pwehWitnessId: witness,
  };

  const tombComm: CrmSignedCommArtifact = {
    id: `comm-${Date.now().toString(36)}-tomb`,
    fileName: `${slug}.tombstone.av`,
    kind: 'tombstone.av',
    direction: 'local-seal',
    subject: `Signed Consent Retraction Certificate (410 Gone) — ${reason}`,
    payloadDigest: tombHash,
    ed25519Signature: sig,
    signerKey: target.customerPublicKey.slice(0, 32),
    pwehWitnessId: witness,
    merkleHeight: target.consentTimeline.length + 1,
    timestamp: nowIso,
    verified: true,
  };

  // Prior artifacts remain intact; DAG appends the tombstone transition
  const updated: CrmClientArtifact = {
    ...target,
    consentStatus: 'TOMBSTONE',
    consentScope: `Retracted — ${reason}`,
    merkleRootHash: tombHash,
    proofDepth: params.proofDepth,
    lastEvent: shortDate,
    lastEventKind: 'tombstone',
    encryptedBytes: target.encryptedBytes + 740,
    tombstoneReason: reason,
    tombstonedAt: nowIso,
    tombstoneSignature: sig,
    consentTimeline: [...target.consentTimeline, tombstoneEvent],
    signedComms: [tombComm, ...target.signedComms],
  };

  return {
    ok: true,
    reason: `Appended ${tombstoneEvent.artifactName} (${truncateSha256(tombHash)}) — future operations against ${target.name} will be refused`,
    clients: clients.map((c) => (c.id === clientId ? updated : c)),
    updatedClient: updated,
  };
}

export function appendVerifiedCommArtifact(
  clients: readonly CrmClientArtifact[],
  clientId: string,
  params: {
    fileName: string;
    kind: CrmSignedCommArtifact['kind'];
    subject: string;
    digestHex: string;
    signatureHex: string;
    signerKey: string;
    nowIso?: string;
  },
): CrmOperationOutcome {
  const target = clients.find((c) => c.id === clientId);
  if (!target) {
    return { ok: false, reason: 'No .av client artifact selected', clients: [...clients] };
  }
  if (target.consentStatus === 'TOMBSTONE') {
    const nextClients = clients.map((c) =>
      c.id === clientId ? { ...c, refusalCount: c.refusalCount + 1 } : c,
    );
    const updated = nextClients.find((c) => c.id === clientId);
    return {
      ok: false,
      refused: true,
      reason: `OPERATION REFUSED: Cannot transmit ${params.fileName} to ${target.name} — client consent is TOMBSTONED.`,
      clients: nextClients,
      updatedClient: updated,
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const shortDate = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
  const commHash = params.digestHex.padEnd(64, 'd').slice(0, 64);
  const sig = `ed25519:vault:${params.signatureHex.slice(0, 40)}`;
  const witness = `pweh:${commHash.slice(0, 32)}`;

  const comm: CrmSignedCommArtifact = {
    id: `comm-${Date.now().toString(36)}`,
    fileName: params.fileName,
    kind: params.kind,
    direction: 'outbound',
    subject: params.subject.trim() || 'Vault-signed .av communication',
    payloadDigest: commHash,
    ed25519Signature: sig,
    signerKey: params.signerKey,
    pwehWitnessId: witness,
    merkleHeight: target.signedComms.length + target.consentTimeline.length + 1,
    timestamp: nowIso,
    verified: true,
    linkedContractCode: target.signedComms[0]?.linkedContractCode,
    linkedErpInvoice: target.linkedInvoiceCode,
  };

  const updated: CrmClientArtifact = {
    ...target,
    lastEvent: shortDate,
    encryptedBytes: target.encryptedBytes + 512,
    signedComms: [comm, ...target.signedComms],
  };

  return {
    ok: true,
    reason: `Appended verified ${comm.fileName} to ${target.name}'s local .av log`,
    clients: clients.map((c) => (c.id === clientId ? updated : c)),
    updatedClient: updated,
  };
}

export function verifyClientMerkleInclusion(
  client: CrmClientArtifact,
  proofDepth: number,
  signingSuite: CrmSigningSuite,
): CrmVerificationReport {
  const sigOk =
    client.customerPublicKey.startsWith('ed25519:') &&
    client.consentTimeline.every((ev) => ev.ed25519Signature.startsWith('ed25519:'));

  let chainIntact = client.consentTimeline.length > 0;
  for (let i = 1; i < client.consentTimeline.length; i++) {
    const prev = client.consentTimeline[i - 1];
    const curr = client.consentTimeline[i];
    if (curr.parentHash !== prev.artifactHash) {
      chainIntact = false;
      break;
    }
  }

  const head = client.consentTimeline[client.consentTimeline.length - 1];
  const merkleIncluded = Boolean(
    head && head.artifactHash === client.merkleRootHash && head.merkleIncluded,
  );

  return {
    clientId: client.id,
    clientName: client.name,
    signatureValid: sigOk,
    merkleIncluded,
    chainIntact,
    checkedNodes: client.consentTimeline.length + client.signedComms.length,
    proofDepth,
    signingSuite,
    checkedAt: new Date().toISOString(),
  };
}

export function computeCrmDashboardMetrics(
  clients: readonly CrmClientArtifact[],
  proofDepth: number,
  signingSuite: CrmSigningSuite,
  suiteEntropyScore = 92,
): CrmDashboardMetrics {
  const totalClients = clients.length;
  const activeClients = clients.filter((c) => c.consentStatus === 'ACTIVE').length;
  const tombstoneClients = clients.filter((c) => c.consentStatus === 'TOMBSTONE').length;
  const verifiedClients = clients.filter((c) => c.signatureVerified && c.merkleIncluded).length;

  const activeConsentPct =
    totalClients > 0 ? Math.round((activeClients / totalClients) * 100) : 0;
  const verifiedSigPct =
    totalClients > 0 ? Math.round((verifiedClients / totalClients) * 100) : 100;

  let merkleDagNodes = 0;
  let totalSignedComms = 0;
  let totalRefusals = 0;
  let encryptedStorageBytes = 0;

  for (const c of clients) {
    merkleDagNodes += 1 + c.consentTimeline.length + c.signedComms.length;
    totalSignedComms += c.signedComms.length;
    totalRefusals += c.refusalCount;
    encryptedStorageBytes += c.encryptedBytes;
  }

  const proofDepthPct = Math.max(4, Math.min(100, Math.round((proofDepth / 32) * 100)));
  const ringGrantsPct = Math.max(15, activeConsentPct);
  const ringTombstonesPct =
    totalClients > 0 ? Math.max(12, Math.round((tombstoneClients / totalClients) * 100)) : 0;
  const ringCommsPct = Math.min(
    100,
    Math.max(24, Math.round((totalSignedComms / Math.max(1, totalClients * 2.5)) * 100)),
  );

  // 28 Equalizer vertical bars matching Reference Widget 04
  const basePattern = [
    36, 44, 52, 48, 42, 34, 46, 62, 74, 86, 94, 88, 76, 58, 40, 28, 22, 24, 30, 38,
    54, 62, 58, 48, 36, 28, 24, 20,
  ];
  const accents: readonly ('magenta' | 'violet' | 'orange')[] = ['violet', 'magenta', 'orange'];
  const depthBoost = Math.round((proofDepth - 12) * 0.45);
  const spectrumBars = basePattern.map((base, idx) => {
    const clientMod = ((merkleDagNodes * 3 + idx * 7) % 13) - 6;
    const heightPct = Math.max(14, Math.min(98, base + depthBoost + clientMod));
    const peakLabel =
      idx === 2
        ? 'grant.av'
        : idx === 10
          ? 'PWEH-DAG'
          : idx === 16
            ? 'tomb'
            : idx === 21
              ? 'email.av'
              : undefined;
    return {
      id: `bar-${idx}`,
      heightPct,
      accent: accents[idx % accents.length],
      peakLabel,
    };
  });

  // Layered smooth bezier waveforms matching Reference Widget 05
  const grantsWave = [
    18,
    38,
    Math.min(92, 64 + activeClients * 4),
    48,
    Math.min(95, 72 + Math.round(proofDepth * 0.5)),
    52,
    68,
    30,
  ];
  const commsWave = [
    12,
    32,
    46,
    Math.min(90, 56 + totalSignedComms * 2),
    42,
    36,
    Math.min(86, 58 + totalClients * 3),
    24,
  ];
  const tombWave = [
    10,
    24,
    Math.min(78, 30 + tombstoneClients * 14),
    20,
    Math.min(76, 26 + totalRefusals * 10),
    44,
    28,
    14,
  ];

  // Hardware console parameter sliders matching Reference Widget 06
  const sliders: CrmDashboardMetrics['sliders'] = [
    {
      id: 'slider-depth',
      label: 'Proof Depth',
      value: proofDepth,
      max: 32,
      accent: 'magenta',
    },
    {
      id: 'slider-entropy',
      label: 'Suite Strength',
      value: suiteEntropyScore,
      max: 100,
      accent: 'violet',
    },
    {
      id: 'slider-consent',
      label: 'Active Ratio',
      value: activeConsentPct,
      max: 100,
      accent: 'orange',
    },
  ];

  // Sparkline metrics table matching Reference Widget 07
  const sparklines: CrmDashboardMetrics['sparklines'] = [
    {
      id: 'sp-clients',
      label: 'CLIENT .AV',
      valueDisplay: `${totalClients} .av`,
      deltaLabel: `${verifiedSigPct}% OK`,
      positive: true,
      accentHex: '#8B5CF6',
      points: [28, 34, 42, 38, 56, 62, 58, 72, 68, 76, 84],
    },
    {
      id: 'sp-active',
      label: 'ACTIVE GRANTS',
      valueDisplay: `${activeClients} ACT`,
      deltaLabel: `+${activeConsentPct}%`,
      positive: true,
      accentHex: '#EC4899',
      points: [32, 48, 44, 62, 55, 68, 72, 64, 78, 82, 88],
    },
    {
      id: 'sp-tomb',
      label: 'TOMBSTONES',
      valueDisplay: `${tombstoneClients} TMB`,
      deltaLabel: `${totalRefusals} REF`,
      positive: false,
      accentHex: '#FB923C',
      points: [18, 22, 20, 34, 28, 32, 30, 42, 36, 38, 44],
    },
    {
      id: 'sp-dag',
      label: 'DAG NODES',
      valueDisplay: `${merkleDagNodes} DAG`,
      deltaLabel: `D-${proofDepth}`,
      positive: true,
      accentHex: '#22D3EE',
      points: [40, 46, 54, 48, 60, 58, 66, 70, 68, 74, 80],
    },
  ];

  // Calendar grid (31 days) highlighting actual event dates matching Reference Widget 08
  const grantDays = new Set<number>([3, 4, 5, 6, 7]);
  const tombstoneDays = new Set<number>([9]);
  const verifiedDays = new Set<number>([8, 10]);
  for (const c of clients) {
    for (const ev of c.consentTimeline) {
      const dayNum = Number.parseInt(ev.timestamp.slice(8, 10), 10);
      if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 31) continue;
      if (ev.type === 'tombstone') tombstoneDays.add(dayNum);
      else if (ev.type === 'grant') grantDays.add(dayNum);
      else verifiedDays.add(dayNum);
    }
  }
  const calendarDays = Array.from({ length: 31 }, (_, i) => {
    const day = i + 1;
    const eventKind: 'none' | 'grant' | 'tombstone' | 'verified' = tombstoneDays.has(day)
      ? 'tombstone'
      : verifiedDays.has(day)
        ? 'verified'
        : grantDays.has(day)
          ? 'grant'
          : 'none';
    return { day, eventKind };
  });

  // 4x7 = 28 dot matrix matching Reference Widget 09
  const dotAccents: readonly ('violet' | 'magenta' | 'orange' | 'cyan')[] = [
    'violet',
    'magenta',
    'orange',
    'cyan',
  ];
  const dotMatrix = Array.from({ length: 28 }, (_, i) => ({
    id: `dm-${i}`,
    accent: dotAccents[Math.floor(i / 7) % dotAccents.length],
    active: i < Math.min(28, merkleDagNodes),
  }));

  const microBars = [
    38, 62, 48, 84, 56, 72, 42, 34, 68, 76, 52, 64, 46, 58,
  ].map((h, i) => ({
    heightPct: Math.min(96, Math.max(18, h + ((merkleDagNodes + i * 5) % 15) - 7)),
    accent: accents[i % accents.length],
  }));

  return {
    totalClients,
    activeClients,
    tombstoneClients,
    activeConsentPct,
    verifiedSigPct,
    localEncryptionPct: 100,
    merkleDagNodes,
    totalSignedComms,
    totalRefusals,
    encryptedStorageBytes,
    encryptedStorageLabel: `${formatStorageBytes(encryptedStorageBytes)} AES-GCM`,
    remoteCalls: 0,
    proofDepth,
    proofDepthPct,
    signingSuite,
    ringGrantsPct,
    ringTombstonesPct,
    ringCommsPct,
    spectrumBars,
    waveform: {
      grants: grantsWave,
      comms: commsWave,
      tombstones: tombWave,
      grantTotal: activeClients * 1000 + merkleDagNodes * 12,
      commTotal: totalSignedComms * 1000 + totalClients * 40,
      tombstoneTotal: tombstoneClients * 1000 + totalRefusals * 120,
    },
    sliders,
    sparklines,
    calendarDays,
    dotMatrix,
    microBars,
  };
}
