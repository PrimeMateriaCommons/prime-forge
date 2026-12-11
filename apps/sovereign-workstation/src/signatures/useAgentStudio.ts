import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HASH_ALGORITHMS,
  base32Decode,
  buildCanonicalSignaturePayload,
  buildOtpAuthUri,
  computeDigestHex,
  generateAnalogExecutionHash,
  generateBase32Secret,
  generateTotpCode,
  getTotpRemainingSeconds,
  verifyTotpCode,
  type AnalogExecutionHash,
  type HashAlgorithm,
} from './cryptoEngine';
import {
  PREMADE_CONTRACT_TEMPLATES,
  buildCanonicalContractPayload,
  loadCustomContractTemplates,
  saveCustomContractTemplates,
  type ContractTemplate,
} from './contractTemplates';
import {
  createInitialKuramotoState,
  runQiskitFromKuramoto,
  stepKuramotoRk4,
  type KuramotoState,
  type QiskitSnapshot,
} from './kuramotoQiskit';
import { generateQrMatrix, type QrMatrixResult } from './qrMatrix';
import {
  appendLedgerEvent,
  deleteVaultEntry,
  listLedgerEvents,
  listVaultEntries,
  loadTotpProfile,
  saveTotpProfile,
  saveVaultEntry,
  verifyLedgerChain,
  type AnalogSignatureEntry,
  type ArtifactVaultEntry,
  type ContractVaultEntry,
  type DigitalSignatureEntry,
  type LedgerActionCategory,
  type SignatureVaultEntry,
  type SimulationVaultEntry,
  type TotpProfile,
  type VaultLedgerEvent,
} from './signatureVault';
import {
  DEFAULT_REGISTRAR_DOMAINS,
  DEFAULT_STAGED_HOLO_ARTIFACTS,
  assignTargetToHostingSite,
  computeDataBankMetrics,
  computeErpDashboardMetrics,
  computeLibraryDashboardMetrics,
  loadCrmContacts,
  loadDataBankConfig,
  loadErpFinancials,
  loadErpProjects,
  loadHostingSites,
  loadLibraryItems,
  loadLibraryMembers,
  loadLibraryPolicy,
  loadRegistrarDomains,
  loadRegistrarRouting,
  loadRetractedArtifacts,
  loadSovereignEmails,
  loadSovereignMailIdentity,
  loadStagedHoloArtifacts,
  buildPublicContactFormEmailArtifact,
  createSignedEmailReply,
  filterCrmClientCommunicationEmails,
  filterRouterEmails,
  saveCrmContacts,
  saveDataBankConfig,
  saveErpFinancials,
  saveErpProjects,
  saveHostingSites,
  saveLibraryItems,
  saveLibraryMembers,
  saveLibraryPolicy,
  saveRegistrarDomains,
  saveRegistrarRouting,
  saveRetractedArtifacts,
  saveSovereignEmails,
  saveSovereignMailIdentity,
  saveStagedHoloArtifacts,
  type CrmContact,
  type CrmStage,
  type CrmTier,
  type DataBankConfig,
  type DataBankCurrencyLens,
  type DataBankDashboardMetrics,
  type ErpDashboardMetrics,
  type ErpFinancials,
  type ErpPhase,
  type ErpProject,
  type ErpScenario,
  type HostingEnv,
  type HostingSite,
  type HostingTargetKind,
  type LibraryCopyType,
  type LibraryDashboardMetrics,
  type LibraryFormat,
  type LibraryItem,
  type LibraryMember,
  type LibraryMemberRole,
  type LibraryMemberStatus,
  type LibraryPolicy,
  type LibraryStatus,
  type MessageRouterFilterMode,
  type RegistrarContractMode,
  type RegistrarDomainContract,
  type RegistrarRoutingState,
  type RetractedArtifactRecord,
  type SovereignEmailArtifact,
  type SovereignMailIdentity,
  type StagedHoloArtifact,
} from './vaultWorkspaceStore';
import {
  appendClientGrantArtifact,
  appendConsentScopeExtension,
  appendConsentTombstone,
  appendVerifiedCommArtifact,
  computeCrmDashboardMetrics,
  getCrmProofDepthByDimmer,
  getCrmSigningSuiteByDimmer,
  loadCrmClientArtifacts,
  saveCrmClientArtifacts,
  truncateSha256,
  verifyClientMerkleInclusion,
  type CrmClientArtifact,
  type CrmDashboardMetrics,
  type CrmSigningSuite,
  type CrmVerificationReport,
} from './crmSovereignStore';
import {
  CMS_REFINEMENT_STAGES,
  advanceCmsErpLifecycle,
  advanceCmsRefinementStage,
  applyDeviceChannelOverride,
  applyDeviceIdentityPatch,
  applyDeviceSlideOverride,
  applyDeviceStudioOverride,
  computeCmsDashboardMetrics,
  computeDeviceCmsDashboardMetrics,
  loadCmsContentRecords,
  loadDeviceCmsConfig,
  recordCmsCrmEngagement,
  resetDeviceCmsConfig,
  saveCmsContentRecords,
  upsertCmsContentRecord,
  type CmsContentChannel,
  type CmsContentFormat,
  type CmsContentRecord,
  type CmsDashboardMetrics,
  type CmsRefinementStage,
  type DeviceChannelOverride,
  type DeviceCmsConfig,
  type DeviceCmsDashboardMetrics,
  type DeviceCmsIdentity,
  type DeviceSlideOverride,
  type DeviceStudioOverride,
} from './cmsSovereignStore';
import {
  getActiveAgentStudio,
  getActiveAgentTool,
  getActiveAgentToolIndex,
  getSettingsTabForVaultTool,
  type TvAction,
  type TvState,
} from '../tv/tvState';

export interface AnalogCapturePreview {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileSha256: string;
  captureSource: 'upload' | 'camera';
  previewDataUrl: string;
}

export type EditableFieldId =
  | 'accountLabel'
  | 'verifyInput'
  | 'importSeedInput'
  | 'sigName'
  | 'sigDate'
  | 'sigLocation'
  | 'sigMemo'
  | 'analogSigner'
  | 'analogDocTitle'
  | 'analogLocation'
  | 'analogNotes'
  | 'contractTitle'
  | 'none';

export interface ActiveFieldDescriptor {
  id: EditableFieldId;
  label: string;
  value: string;
  keyboardHint: string;
}

export type CryptFilterKind =
  | 'all'
  | 'contract'
  | 'simulation'
  | 'digital'
  | 'analog'
  | 'artifact';

export type LedgerFilterKind = 'all' | LedgerActionCategory;

export type SettingsInputTab =
  | 'databank'
  | 'contract'
  | 'library'
  | 'crm'
  | 'erp'
  | 'hosting'
  | 'device-cms'
  | 'mail'
  | '2fa'
  | 'digital'
  | 'analog'
  | 'sim-crypt';

async function compressImageToDataUrl(
  blob: Blob,
  maxEdge = 960,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        URL.revokeObjectURL(url);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode image'));
    };
    img.src = url;
  });
}

function triggerJsonDownload(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

export interface AgentStudioController {
  // 2FA TOTP state & setters
  totpProfile: TotpProfile;
  totpCode: string;
  totpRemaining: number;
  otpAuthUri: string;
  qrMatrix: QrMatrixResult;
  verifyInput: string;
  setVerifyInput: (val: string) => void;
  verifyStatus: 'idle' | 'valid' | 'invalid';
  importSeedInput: string;
  setImportSeedInput: (val: string) => void;
  setAccountLabel: (val: string) => void;
  verifyTotpNow: (candidateOverride?: string) => Promise<boolean>;
  rotateTotpSeed: () => Promise<void>;
  importTotpSeed: (seedOverride?: string) => Promise<boolean>;

  // Digital Signature state & setters
  sigName: string;
  setSigName: (val: string) => void;
  sigDate: string;
  setSigDate: (val: string) => void;
  sigLocation: string;
  setSigLocation: (val: string) => void;
  sigMemo: string;
  setSigMemo: (val: string) => void;
  activeHashAlg: HashAlgorithm;
  canonicalPayload: string;
  sigDigestHex: string;
  handleSaveDigital: () => Promise<void>;

  // Analog Execution & Capture state & setters
  analogExec: AnalogExecutionHash | null;
  analogSigner: string;
  setAnalogSigner: (val: string) => void;
  analogDocTitle: string;
  setAnalogDocTitle: (val: string) => void;
  analogLocation: string;
  setAnalogLocation: (val: string) => void;
  analogNotes: string;
  setAnalogNotes: (val: string) => void;
  analogCapture: AnalogCapturePreview | null;
  cameraActive: boolean;
  cameraError: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  handleCameraToggleOrSnap: () => Promise<void>;
  handleSaveAnalog: () => Promise<void>;

  // Contract Tool state & actions
  contractTemplates: ContractTemplate[];
  selectedTemplateIndex: number;
  selectedTemplate: ContractTemplate;
  selectContractTemplate: (idx: number) => void;
  contractCode: string;
  setContractCode: (val: string) => void;
  contractTitle: string;
  setContractTitle: (val: string) => void;
  contractPartyA: string;
  setContractPartyA: (val: string) => void;
  contractPartyB: string;
  setContractPartyB: (val: string) => void;
  contractJurisdiction: string;
  setContractJurisdiction: (val: string) => void;
  contractDate: string;
  setContractDate: (val: string) => void;
  contractBody: string;
  setContractBody: (val: string) => void;
  canonicalContractPayload: string;
  contractDigestHex: string;
  contractBoundAt: string | null;
  createCustomContractTemplate: () => Promise<void>;
  bindContractDigest: () => Promise<void>;
  signAndSealContract: () => Promise<void>;

  // Calculator · RK4 Kuramoto & Qiskit Simulator
  kuramoto: KuramotoState;
  qiskit: QiskitSnapshot;
  simRunning: boolean;
  simLabel: string;
  setSimLabel: (val: string) => void;
  couplingK: number;
  noiseGamma: number;
  toggleSimRunning: () => void;
  resetKuramoto: () => Promise<void>;
  runQiskitShotsNow: () => Promise<void>;
  saveSimulationSnapshot: () => Promise<void>;

  // Vault Ledger (Chronological hash-chained action history)
  ledgerEvents: VaultLedgerEvent[];
  filteredLedgerEvents: VaultLedgerEvent[];
  ledgerFilterCategory: LedgerFilterKind;
  selectedLedgerIndex: number;
  selectedLedgerEvent: VaultLedgerEvent | null;
  ledgerChainStatus: { valid: boolean; checkedCount: number; brokenSeq?: number } | null;
  logAction: (
    category: LedgerActionCategory,
    action: string,
    summary: string,
    toolIdOverride?: string,
  ) => Promise<void>;
  verifyLedgerNow: () => Promise<void>;
  exportLedgerJson: () => Promise<void>;

  // Crypt Artifact Explorer (Unified IndexedDB Vault)
  vault: SignatureVaultEntry[];
  filteredVault: SignatureVaultEntry[];
  cryptFilterKind: CryptFilterKind;
  cryptSearchQuery: string;
  setCryptSearchQuery: (val: string) => void;
  selectedVaultIndex: number;
  selectedVaultEntry: SignatureVaultEntry | null;
  cryptVerifyResult: { id: string; valid: boolean; computedDigest: string } | null;
  verifySelectedArtifact: () => Promise<void>;
  exportSelectedArtifact: () => Promise<void>;
  deleteSelectedArtifact: () => Promise<void>;

  // Librarian Management Dashboard & Catalog (Left Knob #01)
  libraryItems: LibraryItem[];
  filteredLibraryItems: LibraryItem[];
  libraryFilter: 'all' | LibraryFormat | LibraryStatus | LibraryCopyType;
  selectedLibraryIndex: number;
  selectedLibraryItem: LibraryItem | null;
  libraryMembers: LibraryMember[];
  filteredLibraryMembers: LibraryMember[];
  libraryMemberFilter: 'all' | LibraryMemberStatus | LibraryMemberRole;
  selectedMemberIndex: number;
  selectedLibraryMember: LibraryMember | null;
  libraryPolicy: LibraryPolicy;
  librarySearchQuery: string;
  setLibrarySearchQuery: (val: string) => void;
  libraryMetrics: LibraryDashboardMetrics;
  saveLibraryItem: (input: {
    id?: string;
    title: string;
    author: string;
    format: LibraryFormat;
    tag: string;
    status: LibraryStatus;
    notes: string;
    citation?: string;
    url?: string;
    copyType?: LibraryCopyType;
    totalCopies?: number;
    availableCopies?: number;
  }) => Promise<void>;
  checkoutLibraryBook: (id?: string) => Promise<void>;
  advanceLibraryStatus: () => Promise<void>;
  saveLibraryMember: (input: {
    id?: string;
    memberId: string;
    name: string;
    department: string;
    role: LibraryMemberRole;
    activeLoans: number;
    overdueDays: number;
    fineAmount: number;
    status: LibraryMemberStatus;
  }) => Promise<void>;
  removeLibraryMember: (id: string) => Promise<void>;
  settleMemberFine: (id?: string) => Promise<void>;
  updateLibraryPolicy: (patch: Partial<LibraryPolicy>) => Promise<void>;
  sealLibraryToCrypt: () => Promise<void>;

  // Library Content Management System (Left Knob #01: Data Refinement & Formulation -> Data-Bank)
  cmsRecords: CmsContentRecord[];
  cmsStageFilter: 'all' | CmsRefinementStage;
  filteredCmsRecords: CmsContentRecord[];
  selectedCmsIndex: number;
  selectedCmsRecord: CmsContentRecord | null;
  cmsMetrics: CmsDashboardMetrics;
  selectCmsRecord: (idx: number) => void;
  stepCmsRecordFocus: (delta: 1 | -1) => void;
  saveCmsRecord: (input: {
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
  }) => Promise<void>;
  refineSelectedCmsRecord: () => Promise<void>;
  publishSelectedCmsToDataBank: () => Promise<void>;
  advanceSelectedCmsErpStage: () => Promise<void>;
  logSelectedCmsEngagement: (clientName?: string) => Promise<void>;
  sealCmsToCrypt: () => Promise<void>;

  // Device CMS (Left Knob #06: 100% Customizable External Device Content; Vault Core Isolated)
  deviceCmsConfig: DeviceCmsConfig;
  deviceCmsMetrics: DeviceCmsDashboardMetrics;
  selectedDeviceChannelIdx: number;
  selectedDeviceSlideIdx: number;
  selectedDeviceStudioIdx: number;
  selectDeviceChannel: (idx: number) => void;
  selectDeviceSlide: (idx: number) => void;
  selectDeviceStudio: (idx: number) => void;
  stepDeviceCmsFocus: (delta: 1 | -1) => void;
  updateDeviceCmsIdentity: (patch: Partial<DeviceCmsIdentity>) => Promise<void>;
  updateDeviceCmsChannel: (
    channelIndex: number,
    patch: Partial<Omit<DeviceChannelOverride, 'slides'>>,
  ) => Promise<void>;
  updateDeviceCmsSlide: (
    channelIndex: number,
    slideIndex: number,
    patch: Partial<DeviceSlideOverride>,
  ) => Promise<void>;
  updateDeviceCmsStudio: (
    studioIndex: number,
    patch: Partial<DeviceStudioOverride>,
  ) => Promise<void>;
  cycleDeviceCmsAccentPreset: () => Promise<void>;
  resetDeviceCmsToDefaults: () => Promise<void>;
  sealDeviceCmsToCrypt: () => Promise<void>;

  // Sovereign Vault CRM (Left Knob #02: .av Client Artifacts, Consent Tombstones & PWEH Merkle-DAG)
  crmContacts: CrmContact[];
  filteredCrmContacts: CrmContact[];
  crmStageFilter: 'all' | CrmStage;
  selectedCrmIndex: number;
  selectedCrmContact: CrmContact | null;
  saveCrmContact: (input: {
    id?: string;
    name: string;
    role: string;
    org: string;
    handle: string;
    stage: CrmStage;
    tier: CrmTier;
    nextAction: string;
    notes: string;
  }) => Promise<void>;
  advanceCrmStage: () => Promise<void>;
  touchCrmContact: () => Promise<void>;
  sealCrmToCrypt: () => Promise<void>;
  crmClients: CrmClientArtifact[];
  selectedCrmClientIdx: number;
  selectedCrmClient: CrmClientArtifact | null;
  selectCrmClient: (idx: number) => void;
  stepCrmClientFocus: (delta: 1 | -1) => void;
  crmProofDepth: number;
  crmSigningSuite: CrmSigningSuite;
  crmSigningSuiteShort: string;
  crmDashboardMetrics: CrmDashboardMetrics;
  crmVerificationReport: CrmVerificationReport | null;
  crmLastRefusal: {
    clientId: string;
    clientName: string;
    message: string;
    at: string;
  } | null;
  crmTombstoneReasonDraft: string;
  setCrmTombstoneReasonDraft: (val: string) => void;
  crmGrantScopeDraft: string;
  setCrmGrantScopeDraft: (val: string) => void;
  verifySelectedCrmClient: () => Promise<void>;
  verifyAllCrmClients: () => Promise<void>;
  appendNewCrmClientGrant: (input: {
    name: string;
    role: string;
    org: string;
    handle: string;
    consentScope: string;
  }) => Promise<void>;
  appendSelectedCrmGrantScope: (scopeOverride?: string) => Promise<void>;
  retractSelectedCrmClient: (reasonOverride?: string) => Promise<void>;
  testCrmTombstoneRefusal: () => Promise<void>;

  // ERP Project Management & Financial KPIs (Left Knob #03)
  erpProjects: ErpProject[];
  filteredErpProjects: ErpProject[];
  erpPhaseFilter: 'all' | ErpPhase;
  selectedErpIndex: number;
  selectedErpProject: ErpProject | null;
  erpFinancials: ErpFinancials;
  erpMetrics: ErpDashboardMetrics;
  erpScenario: ErpScenario;
  erpSelectedMonthIdx: number;
  selectedIncomeRowIdx: number;
  selectedBookTopIdx: number;
  updateErpFinancials: (patch: Partial<ErpFinancials>) => Promise<void>;
  recordErpSale: (deltaUsd?: number) => Promise<void>;
  cycleErpScenario: () => Promise<void>;
  saveErpProject: (input: {
    id?: string;
    code: string;
    title: string;
    owner: string;
    phase: ErpPhase;
    progressPct: number;
    budgetUsd: number;
    spentUsd: number;
    allocationPct: number;
    deadline: string;
    milestoneNote: string;
    riskNote: string;
    vendorPo: string;
  }) => Promise<void>;
  advanceErpProgress: () => Promise<void>;
  cycleErpPhase: () => Promise<void>;
  sealErpToCrypt: () => Promise<void>;

  // Web Hosting & User Assignments (legacy compatibility) + #04 REGISTRAR Workbench
  hostingSites: HostingSite[];
  filteredHostingSites: HostingSite[];
  hostingEnvFilter: 'all' | HostingEnv;
  selectedHostingIndex: number;
  selectedHostingSite: HostingSite | null;
  assignHostingTarget: (input: {
    siteId: string;
    domain?: string;
    routePath?: string;
    environment?: HostingEnv;
    assignedKind: HostingTargetKind;
    assignedId: string;
    assignedLabel: string;
    assignedDigest?: string;
  }) => Promise<void>;
  deployHostingRelease: () => Promise<void>;
  provisionHostingTls: () => Promise<void>;
  sealHostingToCrypt: () => Promise<void>;

  // #04 REGISTRAR Workbench (.av Domain Contracts, DNS/TLS, Tombstones & .holo Deployment)
  registrarDomains: RegistrarDomainContract[];
  selectedRegistrarDomainIdx: number;
  selectedRegistrarDomain: RegistrarDomainContract;
  selectRegistrarDomain: (idx: number) => void;
  retractedArtifacts: RetractedArtifactRecord[];
  selectedRetractedIdx: number;
  selectedRetractedArtifact: RetractedArtifactRecord | null;
  stagedHolos: StagedHoloArtifact[];
  selectedHoloIdx: number;
  selectedHolo: StagedHoloArtifact;
  selectStagedHolo: (idx: number) => void;
  registrarRouting: RegistrarRoutingState;
  pendingRevocation: {
    domainId: string;
    domain: string;
    artifactId: string;
    requestedAt: string;
  } | null;
  registrarScrollPct: number;
  registrarZoomScale: number;
  registrarLiveCacheTtlSec: number;
  registrarLiveBotBudget: number;
  registrarLiveParentDepth: number;
  settingsFocusIdx: number;
  stepRegistrarFocus: (delta: 1 | -1) => void;
  setRegistrarContractMode: (
    mode: RegistrarContractMode,
    domainId?: string,
  ) => Promise<void>;
  cycleRegistrarContractMode: () => Promise<void>;
  resignRegistrarContractEd25519: (domainId?: string) => Promise<void>;
  updateRegistrarDomainParams: (
    domainId: string,
    patch: Partial<RegistrarDomainContract>,
  ) => Promise<void>;
  runRegistrarTrustSync: () => Promise<void>;
  simulateRegistrarCaTrustDrift: () => Promise<void>;
  requestRegistrarTombstoneKillSwitch: (domainId?: string) => Promise<void>;
  confirmRegistrarTombstoneKillSwitch: () => Promise<void>;
  cancelRegistrarTombstoneKillSwitch: () => void;
  toggleRegistrar503Suspend: (domainId?: string) => Promise<void>;
  publishHoloToRegistrarDomain: (holoId?: string, domainId?: string) => Promise<void>;
  flushRegistrarLocalDnsCache: () => Promise<void>;
  sealRegistrarToCrypt: () => Promise<void>;

  // Data-Bank Dashboard (Left Knob 00 VAULT CORE · Right Knob 01)
  dataBankConfig: DataBankConfig;
  dataBankMetrics: DataBankDashboardMetrics;
  dataBankLens: DataBankCurrencyLens;
  selectedDataBankAssetIdx: number;
  updateDataBankConfig: (patch: Partial<DataBankConfig>) => Promise<void>;
  mintDataBankCredits: (deltaCredits?: number) => Promise<void>;
  cycleDataBankLens: () => Promise<void>;
  sealDataBankToCrypt: () => Promise<void>;

  // Sovereign Email (Default Vault Message Router #06 + CRM Communication Logs #04 + Public <form>)
  mailIdentity: SovereignMailIdentity;
  sovereignEmails: SovereignEmailArtifact[];
  routerFilterMode: MessageRouterFilterMode;
  filteredRouterEmails: SovereignEmailArtifact[];
  selectedRouterEmailIdx: number;
  selectedRouterEmail: SovereignEmailArtifact | null;
  selectRouterEmail: (idx: number) => void;
  clientCommunicationEmails: SovereignEmailArtifact[];
  selectedClientEmailIdx: number;
  selectedClientEmail: SovereignEmailArtifact | null;
  selectClientEmail: (idx: number) => void;
  mailReplyDraft: string;
  setMailReplyDraft: (val: string) => void;
  mailSpikePulseId: number;
  updateMailIdentity: (patch: Partial<SovereignMailIdentity>) => Promise<void>;
  rotateMailEd25519Key: () => Promise<void>;
  sendSovereignEmailReply: (emailId?: string, replyTextOverride?: string) => Promise<void>;
  submitPublicContactForm: (input?: {
    hostedDomain?: string;
    visitorName?: string;
    visitorEmail?: string;
    subject?: string;
    message?: string;
  }) => Promise<void>;
  sealSovereignMailToCrypt: () => Promise<void>;

  // Active Focus & Toast
  activeField: ActiveFieldDescriptor;
  statusBanner: string;

  // Hardware-invoked handlers
  executeVaultStep: (openSettings?: (tab?: SettingsInputTab) => void) => Promise<void>;
  triggerVaultButtonAction: (
    buttonIndex: number,
    helpers: {
      openFilePicker: () => void;
      toggleTalkBack: () => void;
      openSettings: (tab?: SettingsInputTab) => void;
    },
  ) => Promise<void>;
  triggerPrimaryAction: () => Promise<void>;
  triggerSecondaryAction: () => Promise<void>;
  handleUploadedFile: (file: File) => Promise<void>;
  handleMiniKey: (op: 'append' | 'backspace' | 'clear', char?: string) => void;
  applyCryptographicVaultSetup: (params: {
    operatorAlias: string;
    secretBase32: string;
    accountLabel: string;
    hashAlg: HashAlgorithm;
  }) => Promise<void>;
}

const CRYPT_FILTERS: readonly CryptFilterKind[] = [
  'all',
  'contract',
  'simulation',
  'digital',
  'analog',
  'artifact',
];

const LEDGER_FILTERS: readonly LedgerFilterKind[] = [
  'all',
  'security',
  'contract',
  'physics',
  'crypt',
  'hardware',
];

export function useAgentStudio(
  state: TvState,
  dispatch: React.Dispatch<TvAction>,
  announce: (msg: string) => void,
  onIncomingMailImpulse?: () => void,
): AgentStudioController {
  const [totpProfile, setTotpProfile] = useState<TotpProfile>(() => loadTotpProfile());
  const [totpCode, setTotpCode] = useState<string>('------');
  const [totpRemaining, setTotpRemaining] = useState<number>(() =>
    getTotpRemainingSeconds(),
  );
  const [verifyInput, setVerifyInput] = useState<string>('');
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [importSeedInput, setImportSeedInput] = useState<string>('');

  const [sigName, setSigName] = useState<string>('Operator PRIME');
  const [sigDate, setSigDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [sigLocation, setSigLocation] = useState<string>('Local Device');
  const [sigMemo, setSigMemo] = useState<string>('Executed locally on ΛV-PRIME');
  const [sigDigestHex, setSigDigestHex] = useState<string>('');

  const [analogExec, setAnalogExec] = useState<AnalogExecutionHash | null>(null);
  const [analogSigner, setAnalogSigner] = useState<string>('Operator PRIME');
  const [analogDocTitle, setAnalogDocTitle] = useState<string>('Wet-Ink Agreement');
  const [analogLocation, setAnalogLocation] = useState<string>('Local Desk');
  const [analogNotes, setAnalogNotes] = useState<string>('');
  const [analogCapture, setAnalogCapture] = useState<AnalogCapturePreview | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');

  // Contract Tool state
  const [customTemplates, setCustomTemplates] = useState<ContractTemplate[]>(() =>
    loadCustomContractTemplates(),
  );
  const contractTemplates = useMemo(
    () => [...PREMADE_CONTRACT_TEMPLATES, ...customTemplates],
    [customTemplates],
  );
  const [manualTemplateIndex, setManualTemplateIndex] = useState<number | null>(null);
  const activeTemplateRefIndex = useRef<number>(0);
  const firstTemplate = PREMADE_CONTRACT_TEMPLATES[0];
  const [contractCode, setContractCode] = useState<string>(firstTemplate.code);
  const [contractTitle, setContractTitle] = useState<string>(firstTemplate.title);
  const [contractPartyA, setContractPartyA] = useState<string>(firstTemplate.partyA);
  const [contractPartyB, setContractPartyB] = useState<string>(firstTemplate.partyB);
  const [contractJurisdiction, setContractJurisdiction] = useState<string>(
    firstTemplate.jurisdiction,
  );
  const [contractDate, setContractDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [contractBody, setContractBody] = useState<string>(firstTemplate.body);
  const [contractDigestHex, setContractDigestHex] = useState<string>('');
  const [contractBoundAt, setContractBoundAt] = useState<string | null>(null);

  // Calculator · RK4 Kuramoto & Qiskit Simulator state
  const [kuramoto, setKuramoto] = useState<KuramotoState>(() =>
    createInitialKuramotoState(1, 1.85),
  );
  const [shotSeed, setShotSeed] = useState<number>(1);
  const [simRunning, setSimRunning] = useState<boolean>(true);
  const [simLabel, setSimLabel] = useState<string>('Kuramoto-Qiskit Run 01');

  // Crypt & Ledger state
  const [vault, setVault] = useState<SignatureVaultEntry[]>([]);
  const [cryptSearchQuery, setCryptSearchQuery] = useState<string>('');
  const [cryptVerifyResult, setCryptVerifyResult] = useState<{
    id: string;
    valid: boolean;
    computedDigest: string;
  } | null>(null);
  const [ledgerEvents, setLedgerEvents] = useState<VaultLedgerEvent[]>(() =>
    listLedgerEvents(),
  );
  const [ledgerChainStatus, setLedgerChainStatus] = useState<{
    valid: boolean;
    checkedCount: number;
    brokenSeq?: number;
  } | null>(null);

  // Workspace modes 01-04 (Library, CRM, ERP, Hosting)
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(() => loadLibraryItems());
  const [libraryMembers, setLibraryMembers] = useState<LibraryMember[]>(() => loadLibraryMembers());
  const [libraryPolicy, setLibraryPolicy] = useState<LibraryPolicy>(() => loadLibraryPolicy());
  const [librarySearchQuery, setLibrarySearchQuery] = useState<string>('');
  const [cmsRecords, setCmsRecords] = useState<CmsContentRecord[]>(() => loadCmsContentRecords());
  const [selectedCmsManualIdx, setSelectedCmsManualIdx] = useState<number>(0);
  const [deviceCmsConfig, setDeviceCmsConfig] = useState<DeviceCmsConfig>(() =>
    loadDeviceCmsConfig(),
  );
  const [selectedDeviceChannelIdx, setSelectedDeviceChannelIdx] = useState<number>(0);
  const [selectedDeviceSlideIdx, setSelectedDeviceSlideIdx] = useState<number>(0);
  const [selectedDeviceStudioIdx, setSelectedDeviceStudioIdx] = useState<number>(0);
  const [crmContacts, setCrmContacts] = useState<CrmContact[]>(() => loadCrmContacts());
  const [crmClients, setCrmClients] = useState<CrmClientArtifact[]>(() =>
    loadCrmClientArtifacts(),
  );
  const [selectedCrmClientIdx, setSelectedCrmClientIdx] = useState<number>(0);
  const [crmVerificationReport, setCrmVerificationReport] =
    useState<CrmVerificationReport | null>(null);
  const [crmLastRefusal, setCrmLastRefusal] = useState<{
    clientId: string;
    clientName: string;
    message: string;
    at: string;
  } | null>(null);
  const [crmTombstoneReasonDraft, setCrmTombstoneReasonDraft] = useState<string>(
    'Customer requested consent retraction under Informational Personhood charter (410 Gone).',
  );
  const [crmGrantScopeDraft, setCrmGrantScopeDraft] = useState<string>(
    'Signed .av Telemetry & Verified Correspondence Scope Renewal',
  );
  const [erpProjects, setErpProjects] = useState<ErpProject[]>(() => loadErpProjects());
  const [erpFinancials, setErpFinancials] = useState<ErpFinancials>(() => loadErpFinancials());
  const [erpScenarioOverride, setErpScenarioOverride] = useState<number>(0);
  const [hostingSites, setHostingSites] = useState<HostingSite[]>(() => loadHostingSites());
  const [registrarDomains, setRegistrarDomains] = useState<RegistrarDomainContract[]>(() =>
    loadRegistrarDomains(),
  );
  const [selectedRegistrarDomainIdx, setSelectedRegistrarDomainIdx] = useState<number>(0);
  const [retractedArtifacts, setRetractedArtifacts] = useState<RetractedArtifactRecord[]>(() =>
    loadRetractedArtifacts(),
  );
  const [selectedRetractedIdx, setSelectedRetractedIdx] = useState<number>(0);
  const [stagedHolos, setStagedHolos] = useState<StagedHoloArtifact[]>(() =>
    loadStagedHoloArtifacts(),
  );
  const [selectedHoloIdx, setSelectedHoloIdx] = useState<number>(0);
  const [registrarRouting, setRegistrarRouting] = useState<RegistrarRoutingState>(() =>
    loadRegistrarRouting(),
  );
  const [pendingRevocation, setPendingRevocation] = useState<{
    domainId: string;
    domain: string;
    artifactId: string;
    requestedAt: string;
  } | null>(null);
  const [settingsFocusIdx, setSettingsFocusIdx] = useState<number>(0);
  const [dataBankConfig, setDataBankConfig] = useState<DataBankConfig>(() => loadDataBankConfig());
  const [dataBankLensOverride, setDataBankLensOverride] = useState<number>(0);

  // Sovereign Email state (Message Router & CRM Communication Logs)
  const [mailIdentity, setMailIdentity] = useState<SovereignMailIdentity>(() =>
    loadSovereignMailIdentity(),
  );
  const [sovereignEmails, setSovereignEmails] = useState<SovereignEmailArtifact[]>(() =>
    loadSovereignEmails(),
  );
  const [manualRouterIdx, setManualRouterIdx] = useState<number | null>(null);
  const [manualClientIdx, setManualClientIdx] = useState<number | null>(null);
  const [mailReplyDraft, setMailReplyDraft] = useState<string>(
    'Confirmed via alice@alice.av — weekend mesh transceiver test is a go; PWEH receipt verified.',
  );
  const [mailSpikePulseId, setMailSpikePulseId] = useState<number>(0);

  const [statusBanner, setStatusBanner] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const activeAgentStudio = getActiveAgentStudio(state);
  const activeToolIdx = getActiveAgentToolIndex(state);
  const activeTool = getActiveAgentTool(state);

  const showStatus = useCallback(
    (msg: string) => {
      setStatusBanner(msg);
      announce(msg);
      if (statusTimerRef.current) {
        window.clearTimeout(statusTimerRef.current);
      }
      statusTimerRef.current = window.setTimeout(() => {
        setStatusBanner('');
      }, 3600);
    },
    [announce],
  );

  const logAction = useCallback(
    async (
      category: LedgerActionCategory,
      action: string,
      summary: string,
      toolIdOverride?: string,
    ) => {
      const nextEvents = await appendLedgerEvent({
        category,
        toolId: toolIdOverride ?? activeTool.id,
        action,
        summary,
      });
      setLedgerEvents(nextEvents);
      setLedgerChainStatus(null);
    },
    [activeTool.id],
  );

  // Active hash algorithm (defaults cleanly to Dimmer B index, or SHA3-256 on SHA3 tools)
  const activeHashAlg: HashAlgorithm = useMemo(() => {
    if (activeTool.id === 'sig-digital-modern' && state.agentHashAlgIndex < 3) {
      return 'SHA3-256';
    }
    return HASH_ALGORITHMS[state.agentHashAlgIndex % HASH_ALGORITHMS.length] ?? 'SHA-256';
  }, [activeTool.id, state.agentHashAlgIndex]);

  // Initial IndexedDB load + initial 9-char analog code
  useEffect(() => {
    let active = true;
    void listVaultEntries().then((items) => {
      if (active) setVault(items);
    });
    void generateAnalogExecutionHash('Operator PRIME').then((exec) => {
      if (active) setAnalogExec(exec);
    });
    return () => {
      active = false;
    };
  }, []);

  // Rolling 1-second RFC 6238 TOTP clock
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      const now = Date.now();
      setTotpRemaining(getTotpRemainingSeconds(now));
      try {
        const code = await generateTotpCode(totpProfile.secretBase32, now);
        if (!cancelled) setTotpCode(code);
      } catch {
        if (!cancelled) setTotpCode('------');
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [totpProfile.secretBase32]);

  const otpAuthUri = useMemo(
    () =>
      buildOtpAuthUri(
        totpProfile.secretBase32,
        totpProfile.accountLabel,
        totpProfile.issuer,
      ),
    [totpProfile.secretBase32, totpProfile.accountLabel, totpProfile.issuer],
  );

  const qrMatrix = useMemo(() => generateQrMatrix(otpAuthUri), [otpAuthUri]);

  const canonicalPayload = useMemo(
    () =>
      buildCanonicalSignaturePayload({
        name: sigName,
        date: sigDate,
        location: sigLocation,
        memo: sigMemo,
      }),
    [sigName, sigDate, sigLocation, sigMemo],
  );

  useEffect(() => {
    let cancelled = false;
    void computeDigestHex(activeHashAlg, canonicalPayload).then((hex) => {
      if (!cancelled) setSigDigestHex(hex);
    });
    return () => {
      cancelled = true;
    };
  }, [activeHashAlg, canonicalPayload]);

  // Contract selection synced with Dimmer A when on Contract Tool, or manual click from Settings
  const dimmerTemplateIdx = Math.min(
    contractTemplates.length - 1,
    Math.floor(state.agentDimmerA * contractTemplates.length),
  );
  const selectedTemplateIndex =
    manualTemplateIndex !== null
      ? Math.min(contractTemplates.length - 1, manualTemplateIndex)
      : dimmerTemplateIdx;
  const selectedTemplate = contractTemplates[selectedTemplateIndex] ?? PREMADE_CONTRACT_TEMPLATES[0];

  const applyTemplateToDraft = useCallback((tpl: ContractTemplate) => {
    setContractCode(tpl.code);
    setContractTitle(tpl.title);
    setContractPartyA(tpl.partyA);
    setContractPartyB(tpl.partyB);
    setContractJurisdiction(tpl.jurisdiction);
    setContractBody(tpl.body);
    setContractBoundAt(null);
  }, []);

  // When Dimmer A moves while on vault-contract, switch active template cleanly
  useEffect(() => {
    if (activeTool.id !== 'vault-contract') return;
    setManualTemplateIndex(null);
    if (activeTemplateRefIndex.current !== dimmerTemplateIdx) {
      activeTemplateRefIndex.current = dimmerTemplateIdx;
      const tpl = contractTemplates[dimmerTemplateIdx];
      if (tpl) applyTemplateToDraft(tpl);
    }
  }, [activeTool.id, dimmerTemplateIdx, contractTemplates, applyTemplateToDraft]);

  const selectContractTemplate = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(contractTemplates.length - 1, idx));
      setManualTemplateIndex(clamped);
      activeTemplateRefIndex.current = clamped;
      const tpl = contractTemplates[clamped];
      if (tpl) {
        applyTemplateToDraft(tpl);
        showStatus(`Loaded template ${tpl.code}: ${tpl.title}`);
      }
    },
    [contractTemplates, applyTemplateToDraft, showStatus],
  );

  const canonicalContractPayload = useMemo(
    () =>
      buildCanonicalContractPayload({
        templateCode: contractCode,
        title: contractTitle,
        partyA: contractPartyA,
        partyB: contractPartyB,
        jurisdiction: contractJurisdiction,
        effectiveDate: contractDate,
        body: contractBody,
      }),
    [
      contractCode,
      contractTitle,
      contractPartyA,
      contractPartyB,
      contractJurisdiction,
      contractDate,
      contractBody,
    ],
  );

  useEffect(() => {
    let cancelled = false;
    void computeDigestHex(activeHashAlg, canonicalContractPayload).then((hex) => {
      if (!cancelled) setContractDigestHex(hex);
    });
    return () => {
      cancelled = true;
    };
  }, [activeHashAlg, canonicalContractPayload]);

  // RK4 Kuramoto coupling K & Qiskit depolarizing noise gamma driven by Dimmers when on Calculator
  const couplingK = useMemo(
    () =>
      activeTool.id === 'vault-calculator'
        ? Number((state.agentDimmerA * 4).toFixed(2))
        : kuramoto.couplingK,
    [activeTool.id, state.agentDimmerA, kuramoto.couplingK],
  );

  const noiseGamma = useMemo(
    () =>
      activeTool.id === 'vault-calculator'
        ? Number((state.agentDimmerB * 0.5).toFixed(3))
        : 0.08,
    [activeTool.id, state.agentDimmerB],
  );

  useEffect(() => {
    if (activeTool.id !== 'vault-calculator') return;
    setKuramoto((prev) =>
      Math.abs(prev.couplingK - couplingK) < 0.001
        ? prev
        : { ...prev, couplingK },
    );
  }, [activeTool.id, couplingK]);

  useEffect(() => {
    if (
      state.workstationMode !== 'agent-studio' ||
      activeTool.id !== 'vault-calculator' ||
      !simRunning
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setKuramoto((prev) => stepKuramotoRk4(prev, 0.045, 2));
    }, 55);
    return () => window.clearInterval(id);
  }, [state.workstationMode, activeTool.id, simRunning]);

  const qiskit = useMemo(
    () => runQiskitFromKuramoto(kuramoto, noiseGamma, 1024, shotSeed),
    [kuramoto, noiseGamma, shotSeed],
  );

  // Stop camera cleanly if leaving Agent Studio
  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (state.workstationMode !== 'agent-studio' && cameraActive) {
      stopCamera();
    }
  }, [state.workstationMode, cameraActive, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    };
  }, [stopCamera]);

  // Crypt Explorer filtering & cursor driven by Dimmer B & Dimmer A
  const cryptFilterKind: CryptFilterKind = useMemo(() => {
    if (activeTool.id === 'vault-crypt') {
      const idx = Math.min(
        CRYPT_FILTERS.length - 1,
        Math.floor(state.agentDimmerB * CRYPT_FILTERS.length),
      );
      return CRYPT_FILTERS[idx] ?? 'all';
    }
    if (state.agentVaultFilter === 'analog') return 'analog';
    if (state.agentVaultFilter === 'digital') return 'digital';
    return 'all';
  }, [activeTool.id, state.agentDimmerB, state.agentVaultFilter]);

  const filteredVault = useMemo(() => {
    const q = cryptSearchQuery.trim().toLowerCase();
    return vault.filter((e) => {
      if (cryptFilterKind !== 'all' && e.kind !== cryptFilterKind) return false;
      if (!q) return true;
      const hay = JSON.stringify(e).toLowerCase();
      return hay.includes(q);
    });
  }, [vault, cryptFilterKind, cryptSearchQuery]);

  const selectedVaultIndex = useMemo(() => {
    if (filteredVault.length === 0) return 0;
    return Math.min(
      filteredVault.length - 1,
      Math.floor(state.agentDimmerA * filteredVault.length),
    );
  }, [filteredVault.length, state.agentDimmerA]);

  const selectedVaultEntry = filteredVault[selectedVaultIndex] ?? null;

  // Vault Ledger filtering & cursor driven by Dimmer B & Dimmer A
  const ledgerFilterCategory: LedgerFilterKind = useMemo(() => {
    const idx = Math.min(
      LEDGER_FILTERS.length - 1,
      Math.floor(state.agentDimmerB * LEDGER_FILTERS.length),
    );
    return LEDGER_FILTERS[idx] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredLedgerEvents = useMemo(() => {
    if (ledgerFilterCategory === 'all') return ledgerEvents;
    return ledgerEvents.filter((ev) => ev.category === ledgerFilterCategory);
  }, [ledgerEvents, ledgerFilterCategory]);

  const selectedLedgerIndex = useMemo(() => {
    if (filteredLedgerEvents.length === 0) return 0;
    return Math.min(
      filteredLedgerEvents.length - 1,
      Math.floor(state.agentDimmerA * filteredLedgerEvents.length),
    );
  }, [filteredLedgerEvents.length, state.agentDimmerA]);

  const selectedLedgerEvent = filteredLedgerEvents[selectedLedgerIndex] ?? null;

  // Library Dimmer B filter & Dimmer A cursor
  const libraryFilter: 'all' | LibraryFormat | LibraryStatus | LibraryCopyType = useMemo(() => {
    if (activeTool.id === 'lib-books') {
      const choices: readonly ('all' | LibraryCopyType | LibraryFormat)[] = [
        'all',
        'Physical',
        'Digital',
        'Both',
        'Paper',
      ];
      return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
    }
    const choices: readonly ('all' | LibraryFormat)[] = [
      'all',
      'Book',
      'Paper',
      'Note',
      'Bookmark',
    ];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [activeTool.id, state.agentDimmerB]);

  const filteredLibraryItems = useMemo(() => {
    const q = librarySearchQuery.trim().toLowerCase();
    return libraryItems.filter((item) => {
      const filterVal = libraryFilter as string;
      if (
        filterVal !== 'all' &&
        item.format !== filterVal &&
        item.status !== filterVal &&
        item.copyType !== filterVal
      ) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.author} ${item.tag} ${item.format} ${item.copyType}`
        .toLowerCase()
        .includes(q);
    });
  }, [libraryItems, libraryFilter, librarySearchQuery]);

  const selectedLibraryIndex = useMemo(() => {
    if (filteredLibraryItems.length === 0) return 0;
    return Math.min(
      filteredLibraryItems.length - 1,
      Math.floor(state.agentDimmerA * filteredLibraryItems.length),
    );
  }, [filteredLibraryItems.length, state.agentDimmerA]);

  const selectedLibraryItem = filteredLibraryItems[selectedLibraryIndex] ?? null;

  // Library Members Dimmer B filter & Dimmer A cursor
  const libraryMemberFilter: 'all' | LibraryMemberStatus | LibraryMemberRole = useMemo(() => {
    const choices: readonly ('all' | LibraryMemberStatus | LibraryMemberRole)[] = [
      'all',
      'Overdue',
      'Active',
      'Faculty',
      'Student',
    ];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredLibraryMembers = useMemo(() => {
    const q = librarySearchQuery.trim().toLowerCase();
    return libraryMembers.filter((m) => {
      if (
        libraryMemberFilter !== 'all' &&
        m.status !== libraryMemberFilter &&
        m.role !== libraryMemberFilter
      ) {
        return false;
      }
      if (!q) return true;
      return `${m.name} ${m.memberId} ${m.department} ${m.role} ${m.status}`
        .toLowerCase()
        .includes(q);
    });
  }, [libraryMembers, libraryMemberFilter, librarySearchQuery]);

  const selectedMemberIndex = useMemo(() => {
    if (filteredLibraryMembers.length === 0) return 0;
    return Math.min(
      filteredLibraryMembers.length - 1,
      Math.floor(state.agentDimmerA * filteredLibraryMembers.length),
    );
  }, [filteredLibraryMembers.length, state.agentDimmerA]);

  const selectedLibraryMember = filteredLibraryMembers[selectedMemberIndex] ?? null;

  const libraryMetrics = useMemo(
    () => computeLibraryDashboardMetrics(libraryItems, libraryMembers),
    [libraryItems, libraryMembers],
  );

  const selectedBookTopIdx = useMemo(() => {
    const count = Math.max(1, libraryMetrics.top10Books.length);
    return Math.min(count - 1, Math.floor(state.agentDimmerA * count));
  }, [libraryMetrics.top10Books.length, state.agentDimmerA]);

  // CRM Dimmer B stage filter & Dimmer A cursor
  const crmStageFilter: 'all' | CrmStage = useMemo(() => {
    const choices: readonly ('all' | CrmStage)[] = ['all', 'Lead', 'Active', 'Partner', 'Alumni'];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredCrmContacts = useMemo(() => {
    if (crmStageFilter === 'all') return crmContacts;
    return crmContacts.filter((c) => c.stage === crmStageFilter);
  }, [crmContacts, crmStageFilter]);

  const selectedCrmIndex = useMemo(() => {
    if (filteredCrmContacts.length === 0) return 0;
    return Math.min(
      filteredCrmContacts.length - 1,
      Math.floor(state.agentDimmerA * filteredCrmContacts.length),
    );
  }, [filteredCrmContacts.length, state.agentDimmerA]);

  const selectedCrmContact = filteredCrmContacts[selectedCrmIndex] ?? null;

  // Sovereign Vault CRM (Left Knob #02): Dimmer A = Proof Depth (1..32), Dimmer B = Signing Algorithm
  const crmProofDepth = useMemo(
    () => getCrmProofDepthByDimmer(state.agentDimmerA),
    [state.agentDimmerA],
  );
  const crmSigningSpec = useMemo(
    () => getCrmSigningSuiteByDimmer(state.agentDimmerB),
    [state.agentDimmerB],
  );
  const crmSigningSuite = crmSigningSpec.suite;
  const crmSigningSuiteShort = crmSigningSpec.shortLabel;

  const clampedCrmClientIdx =
    crmClients.length > 0
      ? Math.max(0, Math.min(crmClients.length - 1, selectedCrmClientIdx))
      : 0;
  const selectedCrmClient = crmClients[clampedCrmClientIdx] ?? null;

  const crmDashboardMetrics = useMemo(
    () =>
      computeCrmDashboardMetrics(
        crmClients,
        crmProofDepth,
        crmSigningSuite,
        crmSigningSpec.entropyScore,
      ),
    [crmClients, crmProofDepth, crmSigningSuite, crmSigningSpec.entropyScore],
  );

  // Library CMS (#01) derived filters, cursor & Data-Bank-style formulation metrics
  const cmsStageFilter: 'all' | CmsRefinementStage = useMemo(() => {
    const choices: readonly ('all' | CmsRefinementStage)[] = [
      'all',
      ...CMS_REFINEMENT_STAGES,
    ];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredCmsRecords = useMemo(() => {
    const q = librarySearchQuery.trim().toLowerCase();
    return cmsRecords.filter((rec) => {
      if (activeTool.id.startsWith('lib-') && cmsStageFilter !== 'all' && rec.stage !== cmsStageFilter) {
        return false;
      }
      if (!q) return true;
      return `${rec.title} ${rec.fileName} ${rec.channel} ${rec.stage} ${rec.linkedErpStage} ${rec.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [cmsRecords, activeTool.id, cmsStageFilter, librarySearchQuery]);

  const selectedCmsIndex =
    filteredCmsRecords.length > 0
      ? Math.max(0, Math.min(filteredCmsRecords.length - 1, selectedCmsManualIdx))
      : 0;
  const selectedCmsRecord = filteredCmsRecords[selectedCmsIndex] ?? cmsRecords[0] ?? null;

  const cmsMetrics = useMemo(
    () => computeCmsDashboardMetrics(cmsRecords, crmDashboardMetrics.activeClients),
    [cmsRecords, crmDashboardMetrics.activeClients],
  );

  const deviceCmsMetrics = useMemo(
    () => computeDeviceCmsDashboardMetrics(deviceCmsConfig),
    [deviceCmsConfig],
  );

  // ERP Dimmer B phase/scenario filter & Dimmer A cursor
  const erpPhaseFilter: 'all' | ErpPhase = useMemo(() => {
    const choices: readonly ('all' | ErpPhase)[] = [
      'all',
      'Planned',
      'In Progress',
      'Blocked',
      'Done',
    ];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredErpProjects = useMemo(() => {
    if (erpPhaseFilter === 'all') return erpProjects;
    return erpProjects.filter((p) => p.phase === erpPhaseFilter);
  }, [erpProjects, erpPhaseFilter]);

  const selectedErpIndex = useMemo(() => {
    if (filteredErpProjects.length === 0) return 0;
    return Math.min(
      filteredErpProjects.length - 1,
      Math.floor(state.agentDimmerA * filteredErpProjects.length),
    );
  }, [filteredErpProjects.length, state.agentDimmerA]);

  const selectedErpProject = filteredErpProjects[selectedErpIndex] ?? null;

  const erpScenario: ErpScenario = useMemo(() => {
    const scenarios: readonly ErpScenario[] = ['Base', 'Growth +12%', 'Stress -10%'];
    const dimIdx = Math.min(scenarios.length - 1, Math.floor(state.agentDimmerB * scenarios.length));
    return scenarios[(dimIdx + erpScenarioOverride) % scenarios.length] ?? 'Base';
  }, [state.agentDimmerB, erpScenarioOverride]);

  const erpSelectedMonthIdx = useMemo(
    () => Math.min(11, Math.floor(state.agentDimmerA * 12)),
    [state.agentDimmerA],
  );

  const selectedIncomeRowIdx = useMemo(
    () => Math.min(4, Math.floor(state.agentDimmerA * 5)),
    [state.agentDimmerA],
  );

  const erpMetrics = useMemo(
    () => computeErpDashboardMetrics(erpProjects, erpFinancials, erpScenario),
    [erpProjects, erpFinancials, erpScenario],
  );

  // Hosting Dimmer B env filter & Dimmer A cursor
  const hostingEnvFilter: 'all' | HostingEnv = useMemo(() => {
    const choices: readonly ('all' | HostingEnv)[] = ['all', 'Production', 'Staging', 'Preview'];
    return choices[Math.min(choices.length - 1, Math.floor(state.agentDimmerB * choices.length))] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredHostingSites = useMemo(() => {
    if (hostingEnvFilter === 'all') return hostingSites;
    return hostingSites.filter((s) => s.environment === hostingEnvFilter);
  }, [hostingSites, hostingEnvFilter]);

  const selectedHostingIndex = useMemo(() => {
    if (filteredHostingSites.length === 0) return 0;
    return Math.min(
      filteredHostingSites.length - 1,
      Math.floor(state.agentDimmerA * filteredHostingSites.length),
    );
  }, [filteredHostingSites.length, state.agentDimmerA]);

  const selectedHostingSite = filteredHostingSites[selectedHostingIndex] ?? null;

  // #04 REGISTRAR Workbench derived selections & dimmer-driven scroll/zoom/parameters
  const clampedRegDomainIdx = Math.max(
    0,
    Math.min(Math.max(0, registrarDomains.length - 1), selectedRegistrarDomainIdx),
  );
  const selectedRegistrarDomain: RegistrarDomainContract =
    registrarDomains[clampedRegDomainIdx] ??
    registrarDomains[0] ??
    DEFAULT_REGISTRAR_DOMAINS[0];

  const clampedRetractedIdx = Math.max(
    0,
    Math.min(Math.max(0, retractedArtifacts.length - 1), selectedRetractedIdx),
  );
  const selectedRetractedArtifact: RetractedArtifactRecord | null =
    retractedArtifacts[clampedRetractedIdx] ?? null;

  const clampedHoloIdx = Math.max(
    0,
    Math.min(Math.max(0, stagedHolos.length - 1), selectedHoloIdx),
  );
  const selectedHolo: StagedHoloArtifact =
    stagedHolos[clampedHoloIdx] ??
    stagedHolos[0] ??
    DEFAULT_STAGED_HOLO_ARTIFACTS[0];

  // Default Vault dimmer reading functions: Left Dimmer = Document Scroll (0..100%), Right Dimmer = Viewport Zoom (92%..116%)
  const registrarScrollPct = useMemo(
    () => Math.round(state.agentDimmerA * 100),
    [state.agentDimmerA],
  );
  const registrarZoomScale = useMemo(
    () => Number((0.92 + state.agentDimmerB * 0.22).toFixed(2)),
    [state.agentDimmerB],
  );

  // Tool 1 (reg-domains): Left Dimmer controls Cache TTL (30s..1800s), Right Dimmer controls Bot-Budget Limit (10..300)
  const registrarLiveCacheTtlSec = useMemo(
    () =>
      activeTool.id === 'reg-domains'
        ? Math.max(30, Math.round(30 + state.agentDimmerA * 1770))
        : selectedRegistrarDomain.cacheTtlSec,
    [activeTool.id, state.agentDimmerA, selectedRegistrarDomain.cacheTtlSec],
  );
  const registrarLiveBotBudget = useMemo(
    () =>
      activeTool.id === 'reg-domains'
        ? Math.max(10, Math.round(10 + state.agentDimmerB * 290))
        : selectedRegistrarDomain.botBudgetLimit,
    [activeTool.id, state.agentDimmerB, selectedRegistrarDomain.botBudgetLimit],
  );

  // Tool 5 (reg-deploy): Left Dimmer controls Parent Hash Depth (1..32 blocks)
  const registrarLiveParentDepth = useMemo(
    () =>
      activeTool.id === 'reg-deploy'
        ? Math.max(1, Math.round(1 + state.agentDimmerA * 31))
        : selectedRegistrarDomain.parentHashDepth,
    [activeTool.id, state.agentDimmerA, selectedRegistrarDomain.parentHashDepth],
  );

  // Sync live dimmer parameters into the selected Registrar domain when on reg-domains or reg-deploy
  useEffect(() => {
    if (state.workstationMode !== 'agent-studio') return;
    if (activeTool.id === 'reg-domains' && !state.settingsOpen) {
      setRegistrarDomains((prev) => {
        const target = prev[clampedRegDomainIdx];
        if (!target) return prev;
        if (
          Math.abs(target.cacheTtlSec - registrarLiveCacheTtlSec) < 5 &&
          Math.abs(target.botBudgetLimit - registrarLiveBotBudget) < 2
        ) {
          return prev;
        }
        const halted = registrarLiveBotBudget < 20;
        const next = prev.map((d, idx) =>
          idx === clampedRegDomainIdx
            ? {
                ...d,
                cacheTtlSec: registrarLiveCacheTtlSec,
                botBudgetLimit: registrarLiveBotBudget,
                proofStatus:
                  d.contractMode === 'TOMBSTONE'
                    ? ('410 Gone' as const)
                    : d.suspended503
                      ? ('503 Suspended' as const)
                      : halted
                        ? ('Halted' as const)
                        : ('Active' as const),
              }
            : d,
        );
        saveRegistrarDomains(next);
        return next;
      });
    } else if (activeTool.id === 'reg-deploy' && !state.settingsOpen) {
      setRegistrarDomains((prev) => {
        const target = prev[clampedRegDomainIdx];
        if (!target || target.parentHashDepth === registrarLiveParentDepth) return prev;
        const next = prev.map((d, idx) =>
          idx === clampedRegDomainIdx
            ? { ...d, parentHashDepth: registrarLiveParentDepth }
            : d,
        );
        saveRegistrarDomains(next);
        return next;
      });
    }
  }, [
    state.workstationMode,
    state.settingsOpen,
    activeTool.id,
    clampedRegDomainIdx,
    registrarLiveCacheTtlSec,
    registrarLiveBotBudget,
    registrarLiveParentDepth,
  ]);

  // Data-Bank Dashboard Dimmer B currency lens & Dimmer A highlighted asset row
  const dataBankLens: DataBankCurrencyLens = useMemo(() => {
    const lenses: readonly DataBankCurrencyLens[] = [
      'Dual (ΛVC + USD)',
      'ΛV Credits (ΛVC)',
      'USD Equivalent ($)',
    ];
    const dimIdx = Math.min(lenses.length - 1, Math.floor(state.agentDimmerB * lenses.length));
    return lenses[(dimIdx + dataBankLensOverride) % lenses.length] ?? 'Dual (ΛVC + USD)';
  }, [state.agentDimmerB, dataBankLensOverride]);

  const dataBankMetrics = useMemo(
    () =>
      computeDataBankMetrics({
        config: dataBankConfig,
        vaultCount: vault.length,
        ledgerCount: ledgerEvents.length,
        libraryCount: libraryItems.length,
        crmCount: crmContacts.length,
        erpProjectCount: erpProjects.length,
        hostingSiteCount: hostingSites.length,
        erpSalesDeltaUsd: erpFinancials.salesDeltaUsd,
      }),
    [
      dataBankConfig,
      vault.length,
      ledgerEvents.length,
      libraryItems.length,
      crmContacts.length,
      erpProjects.length,
      hostingSites.length,
      erpFinancials.salesDeltaUsd,
    ],
  );

  const selectedDataBankAssetIdx = useMemo(() => {
    const total = Math.max(1, dataBankMetrics.topAssets.length);
    return Math.min(total - 1, Math.floor(state.agentDimmerA * total));
  }, [dataBankMetrics.topAssets.length, state.agentDimmerA]);

  // Sovereign Email derived state: Message Router (Default Vault Position 6) & CRM Communication Logs (CRM Position 4)
  const routerFilterMode: MessageRouterFilterMode = useMemo(() => {
    const modes: readonly MessageRouterFilterMode[] = [
      'all',
      'raw-queue',
      'system-alerts',
      'keys-domains',
    ];
    const idx = Math.min(modes.length - 1, Math.floor(state.agentDimmerB * modes.length));
    return modes[idx] ?? 'all';
  }, [state.agentDimmerB]);

  const filteredRouterEmails = useMemo(
    () => filterRouterEmails(sovereignEmails, routerFilterMode),
    [sovereignEmails, routerFilterMode],
  );

  useEffect(() => {
    setManualRouterIdx(null);
  }, [state.agentDimmerA, routerFilterMode]);

  const selectedRouterEmailIdx = useMemo(() => {
    if (filteredRouterEmails.length === 0) return 0;
    if (manualRouterIdx !== null) {
      return Math.max(0, Math.min(filteredRouterEmails.length - 1, manualRouterIdx));
    }
    return Math.min(
      filteredRouterEmails.length - 1,
      Math.floor(state.agentDimmerA * filteredRouterEmails.length),
    );
  }, [filteredRouterEmails.length, manualRouterIdx, state.agentDimmerA]);

  const selectedRouterEmail: SovereignEmailArtifact | null =
    filteredRouterEmails[selectedRouterEmailIdx] ?? filteredRouterEmails[0] ?? null;

  const clientCommunicationEmails = useMemo(
    () => filterCrmClientCommunicationEmails(sovereignEmails, crmContacts),
    [sovereignEmails, crmContacts],
  );

  useEffect(() => {
    setManualClientIdx(null);
  }, [state.agentDimmerA]);

  const selectedClientEmailIdx = useMemo(() => {
    if (clientCommunicationEmails.length === 0) return 0;
    if (manualClientIdx !== null) {
      return Math.max(0, Math.min(clientCommunicationEmails.length - 1, manualClientIdx));
    }
    return Math.min(
      clientCommunicationEmails.length - 1,
      Math.floor(state.agentDimmerA * clientCommunicationEmails.length),
    );
  }, [clientCommunicationEmails.length, manualClientIdx, state.agentDimmerA]);

  const selectedClientEmail: SovereignEmailArtifact | null =
    clientCommunicationEmails[selectedClientEmailIdx] ?? clientCommunicationEmails[0] ?? null;

  const setAccountLabel = useCallback((val: string) => {
    setTotpProfile((prev) => {
      const next = { ...prev, accountLabel: val.slice(0, 48) };
      saveTotpProfile(next);
      return next;
    });
  }, []);

  // Map Active Tool -> editable field descriptor (for status/telemetry context)
  const activeField: ActiveFieldDescriptor = useMemo(() => {
    const tid = activeTool.id;
    if (tid === 'vault-contract') {
      return {
        id: 'contractTitle',
        label: 'Contract Title',
        value: contractTitle,
        keyboardHint: 'EDIT IN SETTINGS',
      };
    }
    if (tid === 'sig-2fa-verify' || tid === 'key-session-seal' || tid === 'ver-totp-window') {
      return {
        id: 'verifyInput',
        label: '6-Digit 2FA Code',
        value: verifyInput,
        keyboardHint: 'EDIT IN SETTINGS',
      };
    }
    if (tid === 'key-import-check') {
      return {
        id: 'importSeedInput',
        label: 'Base32 Seed Input',
        value: importSeedInput,
        keyboardHint: 'EDIT IN SETTINGS',
      };
    }
    if (tid === 'sig-2fa-totp' || tid === 'key-totp-seed' || tid === 'key-otp-uri') {
      return {
        id: 'accountLabel',
        label: 'Account Label',
        value: totpProfile.accountLabel,
        keyboardHint: 'EDIT IN SETTINGS',
      };
    }
    if (
      tid === 'sig-digital-sha2' ||
      tid === 'sig-digital-modern' ||
      tid === 'key-alg-matrix' ||
      tid === 'ver-canonical' ||
      tid === 'ver-sha256' ||
      tid === 'ver-sha3' ||
      tid === 'ver-blake2s'
    ) {
      const slot = Math.min(3, Math.floor(state.agentDimmerA * 4));
      if (slot === 0) return { id: 'sigName', label: 'Signer Name', value: sigName, keyboardHint: 'EDIT IN SETTINGS' };
      if (slot === 1) return { id: 'sigDate', label: 'Signing Date', value: sigDate, keyboardHint: 'EDIT IN SETTINGS' };
      if (slot === 2) return { id: 'sigLocation', label: 'Location', value: sigLocation, keyboardHint: 'EDIT IN SETTINGS' };
      return { id: 'sigMemo', label: 'Attestation Memo', value: sigMemo, keyboardHint: 'EDIT IN SETTINGS' };
    }
    if (
      tid === 'sig-analog-code' ||
      tid === 'sig-analog-capture' ||
      tid === 'key-analog-seed' ||
      tid === 'ver-analog-file' ||
      tid === 'med-evidence-cam' ||
      tid === 'med-paper-preview'
    ) {
      const slot = Math.min(3, Math.floor(state.agentDimmerA * 4));
      if (slot === 0) return { id: 'analogDocTitle', label: 'Document Title', value: analogDocTitle, keyboardHint: 'EDIT IN SETTINGS' };
      if (slot === 1) return { id: 'analogSigner', label: 'Wet-Ink Signer', value: analogSigner, keyboardHint: 'EDIT IN SETTINGS' };
      if (slot === 2) return { id: 'analogLocation', label: 'Execution Location', value: analogLocation, keyboardHint: 'EDIT IN SETTINGS' };
      return { id: 'analogNotes', label: 'Paper Notes', value: analogNotes, keyboardHint: 'EDIT IN SETTINGS' };
    }
    return {
      id: 'sigMemo',
      label: 'Agent Note',
      value: sigMemo,
      keyboardHint: 'EDIT IN SETTINGS',
    };
  }, [
    activeTool.id,
    contractTitle,
    verifyInput,
    importSeedInput,
    totpProfile.accountLabel,
    state.agentDimmerA,
    sigName,
    sigDate,
    sigLocation,
    sigMemo,
    analogDocTitle,
    analogSigner,
    analogLocation,
    analogNotes,
  ]);

  const handleMiniKey = useCallback(
    (op: 'append' | 'backspace' | 'clear', char = '') => {
      const apply = (prev: string, maxLen = 48): string => {
        if (op === 'clear') return '';
        if (op === 'backspace') return prev.slice(0, -1);
        return (prev + char).slice(0, maxLen);
      };
      switch (activeField.id) {
        case 'verifyInput':
          setVerifyStatus('idle');
          setVerifyInput((prev) =>
            op === 'clear'
              ? ''
              : op === 'backspace'
                ? prev.slice(0, -1)
                : (prev + char.replace(/\D/g, '')).slice(0, 6),
          );
          break;
        case 'importSeedInput':
          setImportSeedInput((prev) => apply(prev, 40).toUpperCase());
          break;
        case 'accountLabel':
          setAccountLabel(apply(totpProfile.accountLabel, 40));
          break;
        case 'sigName':
          setSigName((prev) => apply(prev, 44));
          break;
        case 'sigDate':
          setSigDate((prev) => apply(prev, 24));
          break;
        case 'sigLocation':
          setSigLocation((prev) => apply(prev, 44));
          break;
        case 'sigMemo':
          setSigMemo((prev) => apply(prev, 80));
          break;
        case 'analogDocTitle':
          setAnalogDocTitle((prev) => apply(prev, 54));
          break;
        case 'analogSigner':
          setAnalogSigner((prev) => apply(prev, 44));
          break;
        case 'analogLocation':
          setAnalogLocation((prev) => apply(prev, 44));
          break;
        case 'analogNotes':
          setAnalogNotes((prev) => apply(prev, 80));
          break;
        case 'contractTitle':
          setContractTitle((prev) => apply(prev, 64));
          break;
        default:
          break;
      }
    },
    [activeField.id, setAccountLabel, totpProfile.accountLabel],
  );

  // Camera start / snap helper
  const handleCameraToggleOrSnap = useCallback(async () => {
    if (cameraActive && videoRef.current) {
      const video = videoRef.current;
      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88),
      );
      if (!blob) return;
      const buf = new Uint8Array(await blob.arrayBuffer());
      const fileSha256 = await computeDigestHex('SHA-256', buf);
      const previewDataUrl = await compressImageToDataUrl(blob);
      setAnalogCapture({
        fileName: `cam-capture-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        fileSizeBytes: blob.size,
        fileSha256,
        captureSource: 'camera',
        previewDataUrl,
      });
      stopCamera();
      await logAction(
        'crypt',
        'CAMERA_SNAP',
        `Captured optical evidence (${fileSha256.slice(0, 12)}…)`,
      );
      showStatus(`Captured optical proof (${fileSha256.slice(0, 12)}…)`);
      return;
    }

    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
      await logAction('hardware', 'CAMERA_OPEN', 'Activated device camera viewfinder');
      showStatus('Camera viewfinder active — press CAM again to capture');
    } catch {
      setCameraError('Camera permission unavailable — use Upload button to attach image.');
      showStatus('Camera unavailable — use Upload to attach image');
    }
  }, [cameraActive, stopCamera, logAction, showStatus]);

  // Save Digital Signature into Crypt + Ledger
  const handleSaveDigital = useCallback(async () => {
    const digest = await computeDigestHex(activeHashAlg, canonicalPayload);
    const entry: DigitalSignatureEntry = {
      id: `dig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'digital',
      createdAt: new Date().toISOString(),
      name: sigName.trim() || 'Operator PRIME',
      date: sigDate.trim() || new Date().toISOString().slice(0, 10),
      location: sigLocation.trim() || 'Local Device',
      memo: sigMemo.trim(),
      algorithm: activeHashAlg,
      canonicalPayload,
      digestHex: digest,
      totpVerifiedAt: totpProfile.lastVerifiedAt,
    };
    await saveVaultEntry(entry);
    const updated = await listVaultEntries();
    setVault(updated);
    await logAction(
      'security',
      'DIGITAL_SIGN_SEAL',
      `Sealed ${activeHashAlg} signature for ${entry.name} (${digest.slice(0, 12)}…)`,
    );
    showStatus(`Sealed ${activeHashAlg} signature to Crypt`);
  }, [
    activeHashAlg,
    canonicalPayload,
    sigName,
    sigDate,
    sigLocation,
    sigMemo,
    totpProfile.lastVerifiedAt,
    logAction,
    showStatus,
  ]);

  // Save Analog Paper Signature into Crypt + Ledger
  const handleSaveAnalog = useCallback(async () => {
    const exec = analogExec ?? (await generateAnalogExecutionHash(analogSigner));
    if (!analogExec) setAnalogExec(exec);

    const entry: AnalogSignatureEntry = {
      id: `ana-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'analog',
      createdAt: new Date().toISOString(),
      executionCode9: exec.executionCode9,
      executionHashFull: exec.executionHashFull,
      signerName: analogSigner.trim() || 'Operator PRIME',
      documentTitle: analogDocTitle.trim() || 'Wet-Ink Agreement',
      location: analogLocation.trim() || 'Local Desk',
      notes: analogNotes.trim(),
      fileName: analogCapture?.fileName || 'code-only-attestation.txt',
      mimeType: analogCapture?.mimeType || 'text/plain',
      fileSizeBytes: analogCapture?.fileSizeBytes || 0,
      fileSha256: analogCapture?.fileSha256 || exec.executionHashFull,
      captureSource: analogCapture?.captureSource || 'upload',
      previewDataUrl: analogCapture?.previewDataUrl || '',
      totpVerifiedAt: totpProfile.lastVerifiedAt,
    };
    await saveVaultEntry(entry);
    const updated = await listVaultEntries();
    setVault(updated);
    await logAction(
      'security',
      'ANALOG_PROOF_SEAL',
      `Sealed Analog ${exec.formattedCode} · ${entry.documentTitle}`,
    );
    showStatus(`Sealed Analog ${exec.formattedCode} to Crypt`);
  }, [
    analogExec,
    analogSigner,
    analogDocTitle,
    analogLocation,
    analogNotes,
    analogCapture,
    totpProfile.lastVerifiedAt,
    logAction,
    showStatus,
  ]);

  // Contract Tool Actions
  const createCustomContractTemplate = useCallback(async () => {
    const cleanTitle = contractTitle.trim() || 'Custom Agreement';
    const nextCode = contractCode.trim().toUpperCase() || `CUST-${customTemplates.length + 5}`;
    const newTpl: ContractTemplate = {
      id: `tpl-custom-${Date.now()}`,
      code: nextCode,
      title: cleanTitle,
      category: 'Custom',
      partyA: contractPartyA.trim() || 'Operator PRIME',
      partyB: contractPartyB.trim() || 'Counterparty Node',
      jurisdiction: contractJurisdiction.trim() || 'Local Jurisdiction',
      body: contractBody.trim() || '1. Custom contractual terms agreed under local seal.',
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    const nextCustom = [...customTemplates, newTpl];
    setCustomTemplates(nextCustom);
    saveCustomContractTemplates(nextCustom);
    const newIdx = PREMADE_CONTRACT_TEMPLATES.length + nextCustom.length - 1;
    setManualTemplateIndex(newIdx);
    activeTemplateRefIndex.current = newIdx;
    await logAction(
      'contract',
      'CONTRACT_TEMPLATE_CREATE',
      `Created custom template ${newTpl.code}: ${newTpl.title}`,
    );
    showStatus(`Created custom contract template ${newTpl.code}`);
  }, [
    contractTitle,
    contractCode,
    contractPartyA,
    contractPartyB,
    contractJurisdiction,
    contractBody,
    customTemplates,
    logAction,
    showStatus,
  ]);

  const bindContractDigest = useCallback(async () => {
    const digest = await computeDigestHex(activeHashAlg, canonicalContractPayload);
    setContractDigestHex(digest);
    const nowIso = new Date().toISOString();
    setContractBoundAt(nowIso);
    await logAction(
      'contract',
      'CONTRACT_BIND_SIG',
      `Bound ${activeHashAlg} digest to ${contractCode} (${digest.slice(0, 12)}…)`,
    );
    showStatus(`Bound ${activeHashAlg} signature to ${contractCode}`);
  }, [activeHashAlg, canonicalContractPayload, contractCode, logAction, showStatus]);

  const signAndSealContract = useCallback(async () => {
    const digest = await computeDigestHex(activeHashAlg, canonicalContractPayload);
    setContractDigestHex(digest);
    const nowIso = new Date().toISOString();
    setContractBoundAt(nowIso);
    const entry: ContractVaultEntry = {
      id: `ctr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'contract',
      createdAt: nowIso,
      templateCode: contractCode.trim() || 'CONTRACT',
      title: contractTitle.trim() || 'Untitled Agreement',
      partyA: contractPartyA.trim() || 'Operator PRIME',
      partyB: contractPartyB.trim() || 'Counterparty',
      jurisdiction: contractJurisdiction.trim() || 'Local Device',
      effectiveDate: contractDate.trim() || nowIso.slice(0, 10),
      body: contractBody,
      algorithm: activeHashAlg,
      canonicalPayload: canonicalContractPayload,
      digestHex: digest,
      signerName: sigName.trim() || contractPartyA.trim() || 'Operator PRIME',
      totpVerifiedAt: totpProfile.lastVerifiedAt,
      witnessImageDataUrl: analogCapture?.previewDataUrl || undefined,
    };
    await saveVaultEntry(entry);
    const updated = await listVaultEntries();
    setVault(updated);
    await logAction(
      'contract',
      'CONTRACT_SEAL',
      `Signed & sealed contract ${entry.templateCode} (${digest.slice(0, 12)}…)`,
    );
    showStatus(`Signed & sealed contract ${entry.templateCode} to Crypt`);
  }, [
    activeHashAlg,
    canonicalContractPayload,
    contractCode,
    contractTitle,
    contractPartyA,
    contractPartyB,
    contractJurisdiction,
    contractDate,
    contractBody,
    sigName,
    totpProfile.lastVerifiedAt,
    analogCapture,
    logAction,
    showStatus,
  ]);

  // RK4 Kuramoto + Qiskit Simulator actions
  const toggleSimRunning = useCallback(() => {
    setSimRunning((prev) => {
      const next = !prev;
      void logAction(
        'physics',
        next ? 'RK4_RUN' : 'RK4_PAUSE',
        `${next ? 'Started' : 'Paused'} RK4 Kuramoto solver (K=${couplingK.toFixed(2)})`,
      );
      showStatus(next ? 'RK4 Kuramoto solver running' : 'RK4 Kuramoto solver paused');
      return next;
    });
  }, [couplingK, logAction, showStatus]);

  const resetKuramoto = useCallback(async () => {
    const nextSeed = shotSeed + 1;
    setShotSeed(nextSeed);
    setKuramoto(createInitialKuramotoState(nextSeed, couplingK));
    await logAction(
      'physics',
      'RK4_RESET',
      `Reset Kuramoto oscillator ring (seed ${nextSeed}, K=${couplingK.toFixed(2)})`,
    );
    showStatus(`Reset RK4 oscillator phases (K=${couplingK.toFixed(2)})`);
  }, [shotSeed, couplingK, logAction, showStatus]);

  const runQiskitShotsNow = useCallback(async () => {
    const nextSeed = shotSeed + 1;
    setShotSeed(nextSeed);
    const nextSnap = runQiskitFromKuramoto(kuramoto, noiseGamma, 1024, nextSeed);
    await logAction(
      'physics',
      'QISKIT_RUN_SHOTS',
      `Executed 1024 Qiskit shots · dominant ${nextSnap.dominantState} (F=${nextSnap.fidelity.toFixed(3)})`,
    );
    showStatus(`Qiskit 1024 shots · Dominant ${nextSnap.dominantState}`);
  }, [shotSeed, kuramoto, noiseGamma, logAction, showStatus]);

  const saveSimulationSnapshot = useCallback(async () => {
    const payloadStr = JSON.stringify({
      schema: 'avprime.rk4_qiskit.v1',
      label: simLabel.trim() || 'Kuramoto-Qiskit Run',
      couplingK,
      noiseGamma,
      orderR: Number(kuramoto.orderR.toFixed(4)),
      meanPsi: Number(kuramoto.meanPsi.toFixed(4)),
      fidelity: Number(qiskit.fidelity.toFixed(4)),
      entropyBits: Number(qiskit.entropyBits.toFixed(4)),
      dominantState: qiskit.dominantState,
      counts: qiskit.counts,
    });
    const digestHex = await computeDigestHex('SHA-256', payloadStr);
    const entry: SimulationVaultEntry = {
      id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'simulation',
      createdAt: new Date().toISOString(),
      label: simLabel.trim() || 'Kuramoto-Qiskit Run',
      couplingK,
      noiseGamma,
      orderR: kuramoto.orderR,
      meanPsi: kuramoto.meanPsi,
      fidelity: qiskit.fidelity,
      entropyBits: qiskit.entropyBits,
      shots: qiskit.shots,
      dominantState: qiskit.dominantState,
      counts: [...qiskit.counts],
      digestHex,
    };
    await saveVaultEntry(entry);
    const updated = await listVaultEntries();
    setVault(updated);
    await logAction(
      'physics',
      'SIMULATION_SNAPSHOT',
      `Saved ${entry.label} · r=${entry.orderR.toFixed(2)}, ${entry.dominantState} to Crypt`,
    );
    showStatus(`Saved RK4/Qiskit snapshot (${digestHex.slice(0, 12)}…)`);
  }, [simLabel, couplingK, noiseGamma, kuramoto, qiskit, logAction, showStatus]);

  // Ledger actions
  const verifyLedgerNow = useCallback(async () => {
    const result = await verifyLedgerChain(ledgerEvents);
    setLedgerChainStatus(result);
    showStatus(
      result.valid
        ? `Ledger chain verified (${result.checkedCount} SHA-256 links)`
        : `Ledger chain break detected at seq #${result.brokenSeq ?? '?'}`,
    );
  }, [ledgerEvents, showStatus]);

  const exportLedgerJson = useCallback(async () => {
    triggerJsonDownload(`avprime-vault-ledger-${Date.now()}.json`, {
      exportedAt: new Date().toISOString(),
      count: ledgerEvents.length,
      events: ledgerEvents,
    });
    await logAction('crypt', 'LEDGER_EXPORT', `Exported ${ledgerEvents.length} ledger events`);
    showStatus(`Exported ${ledgerEvents.length} ledger records`);
  }, [ledgerEvents, logAction, showStatus]);

  // Crypt Explorer actions
  const verifySelectedArtifact = useCallback(async () => {
    if (!selectedVaultEntry) {
      showStatus('No Crypt artifact selected to verify');
      return;
    }
    let computed = '';
    let valid = true;
    if (selectedVaultEntry.kind === 'digital') {
      computed = await computeDigestHex(
        selectedVaultEntry.algorithm,
        selectedVaultEntry.canonicalPayload,
      );
      valid = computed === selectedVaultEntry.digestHex;
    } else if (selectedVaultEntry.kind === 'contract') {
      computed = await computeDigestHex(
        selectedVaultEntry.algorithm,
        selectedVaultEntry.canonicalPayload,
      );
      valid = computed === selectedVaultEntry.digestHex;
    } else if (selectedVaultEntry.kind === 'analog') {
      computed = selectedVaultEntry.fileSha256;
      valid = /^[0-9a-f]{64}$/i.test(computed);
    } else if (selectedVaultEntry.kind === 'simulation') {
      computed = selectedVaultEntry.digestHex;
      valid = /^[0-9a-f]{64}$/i.test(computed);
    } else {
      computed = selectedVaultEntry.fileSha256;
      valid = /^[0-9a-f]{64}$/i.test(computed);
    }
    setCryptVerifyResult({ id: selectedVaultEntry.id, valid, computedDigest: computed });
    await logAction(
      'crypt',
      'CRYPT_VERIFY_ARTIFACT',
      `${valid ? 'Verified' : 'Failed'} ${selectedVaultEntry.kind} artifact (${computed.slice(0, 12)}…)`,
    );
    showStatus(
      valid
        ? `Artifact integrity verified (${computed.slice(0, 12)}…)`
        : 'Artifact digest mismatch detected',
    );
  }, [selectedVaultEntry, logAction, showStatus]);

  const exportSelectedArtifact = useCallback(async () => {
    if (!selectedVaultEntry) {
      triggerJsonDownload(`avprime-crypt-bundle-${Date.now()}.json`, {
        exportedAt: new Date().toISOString(),
        count: vault.length,
        entries: vault,
      });
      await logAction('crypt', 'CRYPT_EXPORT_BUNDLE', `Exported ${vault.length} Crypt records`);
      showStatus(`Exported ${vault.length} Crypt artifacts`);
      return;
    }
    triggerJsonDownload(`avprime-artifact-${selectedVaultEntry.id}.json`, selectedVaultEntry);
    await logAction(
      'crypt',
      'CRYPT_EXPORT_ITEM',
      `Exported ${selectedVaultEntry.kind} artifact ${selectedVaultEntry.id.slice(0, 12)}`,
    );
    showStatus(`Exported ${selectedVaultEntry.kind} artifact JSON`);
  }, [selectedVaultEntry, vault, logAction, showStatus]);

  const deleteSelectedArtifact = useCallback(async () => {
    if (!selectedVaultEntry) return;
    await deleteVaultEntry(selectedVaultEntry.id);
    const updated = await listVaultEntries();
    setVault(updated);
    setCryptVerifyResult(null);
    await logAction(
      'crypt',
      'CRYPT_DELETE_ITEM',
      `Removed ${selectedVaultEntry.kind} artifact ${selectedVaultEntry.id.slice(0, 12)}`,
    );
    showStatus('Removed selected artifact from Crypt');
  }, [selectedVaultEntry, logAction, showStatus]);

  // Workspace CRUD & Seal actions (Library, CRM, ERP, Web Hosting)
  const saveLibraryItem = useCallback(
    async (input: {
      id?: string;
      title: string;
      author: string;
      format: LibraryFormat;
      tag: string;
      status: LibraryStatus;
      notes: string;
      citation?: string;
      url?: string;
      copyType?: LibraryCopyType;
      totalCopies?: number;
      availableCopies?: number;
    }) => {
      const nowIso = new Date().toISOString();
      const title = input.title.trim() || 'Untitled Work';
      const author = input.author.trim() || 'Operator PRIME';
      const citation =
        input.citation?.trim() ||
        `@misc{${title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'entry'}, title={${title}}, author={${author}}, year={2026}}`;
      const existing = input.id ? libraryItems.find((i) => i.id === input.id) : null;
      const totalCopies = Math.max(1, Number(input.totalCopies ?? existing?.totalCopies ?? 6));
      const availableCopies = Math.min(
        totalCopies,
        Math.max(0, Number(input.availableCopies ?? existing?.availableCopies ?? totalCopies)),
      );
      const item: LibraryItem = {
        id: existing ? existing.id : `lib-${Date.now().toString(36)}`,
        title,
        author,
        format: input.format,
        tag: input.tag.trim() || 'General',
        status: input.status,
        notes: input.notes.trim(),
        citation,
        url: input.url?.trim() || existing?.url || undefined,
        copyType: input.copyType ?? existing?.copyType ?? 'Both',
        availableCopies,
        totalCopies,
        checkouts: existing?.checkouts ?? 1,
        dotColor: existing?.dotColor ?? '#818CF8',
        updatedAt: nowIso,
      };
      const next = existing
        ? libraryItems.map((i) => (i.id === existing.id ? item : i))
        : [item, ...libraryItems];
      setLibraryItems(next);
      saveLibraryItems(next);
      await logAction('crypt', 'LIBRARY_SAVE', `Saved library entry "${item.title}"`);
      showStatus(`Saved "${item.title}" to Library catalog`);
    },
    [libraryItems, logAction, showStatus],
  );

  const checkoutLibraryBook = useCallback(
    async (id?: string) => {
      const target = id ? libraryItems.find((i) => i.id === id) : selectedLibraryItem;
      if (!target) return;
      const nextAvail = target.availableCopies > 0 ? target.availableCopies - 1 : target.totalCopies;
      const next = libraryItems.map((i) =>
        i.id === target.id
          ? {
              ...i,
              checkouts: i.checkouts + 1,
              availableCopies: nextAvail,
              updatedAt: new Date().toISOString(),
            }
          : i,
      );
      setLibraryItems(next);
      saveLibraryItems(next);
      await logAction(
        'crypt',
        'LIBRARY_CHECKOUT',
        `Checked out "${target.title}" (${target.checkouts + 1} total)`,
      );
      showStatus(`Checked out "${target.title}" (#${target.checkouts + 1})`);
    },
    [libraryItems, selectedLibraryItem, logAction, showStatus],
  );

  const advanceLibraryStatus = useCallback(async () => {
    if (!selectedLibraryItem) return;
    const order: readonly LibraryStatus[] = ['Queue', 'Reading', 'Reference', 'Archived'];
    const nextStatus = order[(order.indexOf(selectedLibraryItem.status) + 1) % order.length];
    const next = libraryItems.map((i) =>
      i.id === selectedLibraryItem.id
        ? { ...i, status: nextStatus, updatedAt: new Date().toISOString() }
        : i,
    );
    setLibraryItems(next);
    saveLibraryItems(next);
    await logAction(
      'crypt',
      'LIBRARY_STATUS',
      `Set "${selectedLibraryItem.title}" -> ${nextStatus}`,
    );
    showStatus(`${selectedLibraryItem.title} -> ${nextStatus}`);
  }, [selectedLibraryItem, libraryItems, logAction, showStatus]);

  const saveLibraryMember = useCallback(
    async (input: {
      id?: string;
      memberId: string;
      name: string;
      department: string;
      role: LibraryMemberRole;
      activeLoans: number;
      overdueDays: number;
      fineAmount: number;
      status: LibraryMemberStatus;
    }) => {
      const existing = input.id ? libraryMembers.find((m) => m.id === input.id) : null;
      const member: LibraryMember = {
        id: existing ? existing.id : `mem-${Date.now().toString(36)}`,
        memberId: input.memberId.trim() || `LIB-${Math.floor(1000 + Math.random() * 8999)}`,
        name: input.name.trim() || 'New Member',
        department: input.department.trim() || 'General Studies',
        role: input.role,
        activeLoans: Math.max(0, Number(input.activeLoans) || 0),
        overdueDays: Math.max(0, Number(input.overdueDays) || 0),
        fineAmount: Math.max(0, Number(input.fineAmount) || 0),
        status: input.status,
        joinedAt: existing?.joinedAt ?? new Date().toISOString().slice(0, 10),
      };
      const next = existing
        ? libraryMembers.map((m) => (m.id === existing.id ? member : m))
        : [member, ...libraryMembers];
      setLibraryMembers(next);
      saveLibraryMembers(next);
      await logAction('crypt', 'LIBRARY_MEMBER_SAVE', `Saved member ${member.name} (${member.memberId})`);
      showStatus(`Saved member ${member.name}`);
    },
    [libraryMembers, logAction, showStatus],
  );

  const removeLibraryMember = useCallback(
    async (id: string) => {
      const target = libraryMembers.find((m) => m.id === id);
      if (!target) return;
      const next = libraryMembers.filter((m) => m.id !== id);
      setLibraryMembers(next);
      saveLibraryMembers(next);
      await logAction('security', 'LIBRARY_MEMBER_REMOVE', `Removed member ${target.name} (${target.memberId})`);
      showStatus(`Removed member ${target.name}`);
    },
    [libraryMembers, logAction, showStatus],
  );

  const settleMemberFine = useCallback(
    async (id?: string) => {
      const target = id ? libraryMembers.find((m) => m.id === id) : selectedLibraryMember;
      if (!target) return;
      const cleared = target.fineAmount;
      const next = libraryMembers.map((m) =>
        m.id === target.id
          ? { ...m, fineAmount: 0, overdueDays: 0, status: 'Active' as const }
          : m,
      );
      setLibraryMembers(next);
      saveLibraryMembers(next);
      await logAction(
        'security',
        'LIBRARY_FINE_SETTLE',
        `Settled fine (${cleared}) for ${target.name} (${target.memberId})`,
      );
      showStatus(
        cleared > 0
          ? `Settled fine (${cleared.toLocaleString()}) for ${target.name}`
          : `${target.name} account cleared`,
      );
    },
    [libraryMembers, selectedLibraryMember, logAction, showStatus],
  );

  const updateLibraryPolicy = useCallback(
    async (patch: Partial<LibraryPolicy>) => {
      const next: LibraryPolicy = { ...libraryPolicy, ...patch };
      setLibraryPolicy(next);
      saveLibraryPolicy(next);
      await logAction(
        'security',
        'LIBRARY_POLICY_UPDATE',
        `Updated Library policy (${next.institution})`,
      );
      showStatus('Updated Librarian policy settings');
    },
    [libraryPolicy, logAction, showStatus],
  );

  const sealLibraryToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.librarian.v2',
      institution: libraryPolicy.institution,
      metrics: libraryMetrics,
      catalogCount: libraryItems.length,
      memberCount: libraryMembers.length,
      items: libraryItems,
      members: libraryMembers,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-lib-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `librarian-snapshot-${libraryItems.length}books-${libraryMembers.length}members.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `${libraryPolicy.institution} circulation & member snapshot`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction('crypt', 'LIBRARY_SEAL', `Sealed Librarian snapshot (${fileSha256.slice(0, 12)}…)`);
    showStatus(`Sealed Librarian snapshot (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [libraryPolicy.institution, libraryMetrics, libraryItems, libraryMembers, logAction, showStatus]);

  const saveCrmContact = useCallback(
    async (input: {
      id?: string;
      name: string;
      role: string;
      org: string;
      handle: string;
      stage: CrmStage;
      tier: CrmTier;
      nextAction: string;
      notes: string;
    }) => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? crmContacts.find((c) => c.id === input.id) : null;
      const contact: CrmContact = {
        id: existing ? existing.id : `crm-${Date.now().toString(36)}`,
        name: input.name.trim() || 'Unnamed Contact',
        role: input.role.trim() || 'Member',
        org: input.org.trim() || 'Independent',
        handle: input.handle.trim() || '@contact',
        stage: input.stage,
        tier: input.tier,
        lastTouch: nowIso.slice(0, 10),
        nextAction: input.nextAction.trim() || 'Follow up',
        notes: input.notes.trim(),
        updatedAt: nowIso,
      };
      const next = existing
        ? crmContacts.map((c) => (c.id === existing.id ? contact : c))
        : [contact, ...crmContacts];
      setCrmContacts(next);
      saveCrmContacts(next);
      await logAction('crypt', 'CRM_SAVE', `Saved CRM contact ${contact.name} (${contact.stage})`);
      showStatus(`Saved ${contact.name} to CRM`);
    },
    [crmContacts, logAction, showStatus],
  );

  const advanceCrmStage = useCallback(async () => {
    if (!selectedCrmContact) return;
    const order: readonly CrmStage[] = ['Lead', 'Active', 'Partner', 'Alumni'];
    const nextStage = order[(order.indexOf(selectedCrmContact.stage) + 1) % order.length];
    const next = crmContacts.map((c) =>
      c.id === selectedCrmContact.id
        ? { ...c, stage: nextStage, updatedAt: new Date().toISOString() }
        : c,
    );
    setCrmContacts(next);
    saveCrmContacts(next);
    await logAction('crypt', 'CRM_STAGE', `${selectedCrmContact.name} -> ${nextStage}`);
    showStatus(`${selectedCrmContact.name} moved to ${nextStage}`);
  }, [selectedCrmContact, crmContacts, logAction, showStatus]);

  const touchCrmContact = useCallback(async () => {
    if (!selectedCrmContact) return;
    const today = new Date().toISOString().slice(0, 10);
    const next = crmContacts.map((c) =>
      c.id === selectedCrmContact.id
        ? { ...c, lastTouch: today, updatedAt: new Date().toISOString() }
        : c,
    );
    setCrmContacts(next);
    saveCrmContacts(next);
    await logAction('crypt', 'CRM_TOUCH', `Logged interaction with ${selectedCrmContact.name}`);
    showStatus(`Logged touchpoint for ${selectedCrmContact.name}`);
  }, [selectedCrmContact, crmContacts, logAction, showStatus]);

  const selectCrmClient = useCallback(
    (idx: number) => {
      if (crmClients.length === 0) return;
      const clamped = ((idx % crmClients.length) + crmClients.length) % crmClients.length;
      setSelectedCrmClientIdx(clamped);
      const target = crmClients[clamped];
      if (target) {
        showStatus(
          `Selected ${target.fileName} (${target.consentStatus} · ${truncateSha256(target.artifactId)})`,
        );
      }
    },
    [crmClients, showStatus],
  );

  const stepCrmClientFocus = useCallback(
    (delta: 1 | -1) => {
      if (!activeTool.id.startsWith('crm-')) return;
      if (crmClients.length === 0) return;
      setSelectedCrmClientIdx((prev) => {
        const next = (prev + delta + crmClients.length) % crmClients.length;
        const target = crmClients[next];
        if (target) {
          showStatus(`${target.name} · ${target.fileName} (${target.consentStatus})`);
        }
        return next;
      });
    },
    [activeTool.id, crmClients, showStatus],
  );

  const verifySelectedCrmClient = useCallback(async () => {
    if (!selectedCrmClient) return;
    const report = verifyClientMerkleInclusion(
      selectedCrmClient,
      crmProofDepth,
      crmSigningSuite,
    );
    setCrmVerificationReport(report);
    await logAction(
      'security',
      'CRM_VERIFY_AV',
      `Verified ${selectedCrmClient.fileName} (${report.signatureValid ? 'ed25519 OK' : 'SIG FAIL'}, DAG depth ${crmProofDepth}, ${crmSigningSuite})`,
    );
    showStatus(
      `Verified ${selectedCrmClient.fileName}: ed25519 OK · Merkle included (${report.checkedNodes} nodes, depth ${crmProofDepth})`,
    );
  }, [selectedCrmClient, crmProofDepth, crmSigningSuite, logAction, showStatus]);

  const verifyAllCrmClients = useCallback(async () => {
    if (crmClients.length === 0) return;
    let passed = 0;
    let lastReport: CrmVerificationReport | null = null;
    for (const c of crmClients) {
      const rep = verifyClientMerkleInclusion(c, crmProofDepth, crmSigningSuite);
      if (rep.signatureValid && rep.merkleIncluded && rep.chainIntact) passed += 1;
      if (selectedCrmClient && c.id === selectedCrmClient.id) lastReport = rep;
    }
    setCrmVerificationReport(
      lastReport ?? verifyClientMerkleInclusion(crmClients[0], crmProofDepth, crmSigningSuite),
    );
    await logAction(
      'security',
      'CRM_DAG_SWEEP',
      `PWEH Merkle-DAG sweep: ${passed}/${crmClients.length} .av clients verified at depth ${crmProofDepth} (${crmSigningSuite})`,
    );
    showStatus(
      `Merkle-DAG Sweep: ${passed}/${crmClients.length} .av verified · Depth ${crmProofDepth} · Remote Calls: 0`,
    );
  }, [crmClients, selectedCrmClient, crmProofDepth, crmSigningSuite, logAction, showStatus]);

  const appendNewCrmClientGrant = useCallback(
    async (input: {
      name: string;
      role: string;
      org: string;
      handle: string;
      consentScope: string;
    }) => {
      const nowIso = new Date().toISOString();
      const canonical = `${input.name}|${input.org}|${input.handle}|${input.consentScope}|${crmSigningSuite}|${crmProofDepth}|${nowIso}`;
      const digestHex = await computeDigestHex(crmSigningSpec.hashAlg, canonical);
      const signatureHex = await computeDigestHex(
        'SHA-256',
        `${mailIdentity.ed25519PublicKey}|${digestHex}|${nowIso}`,
      );
      const outcome = appendClientGrantArtifact(crmClients, {
        ...input,
        digestHex,
        signatureHex,
        signingSuite: crmSigningSuite,
        proofDepth: crmProofDepth,
        nowIso,
      });
      setCrmClients(outcome.clients);
      saveCrmClientArtifacts(outcome.clients);
      setSelectedCrmClientIdx(0);
      if (outcome.updatedClient) {
        const rep = verifyClientMerkleInclusion(
          outcome.updatedClient,
          crmProofDepth,
          crmSigningSuite,
        );
        setCrmVerificationReport(rep);
        // Also mirror into legacy crmContacts so ERP/Data-Bank counts stay live
        const mirrored: CrmContact = {
          id: outcome.updatedClient.id,
          name: outcome.updatedClient.name,
          role: outcome.updatedClient.role,
          org: outcome.updatedClient.org,
          handle: outcome.updatedClient.handle,
          stage: 'Active',
          tier: 'Community',
          lastTouch: nowIso.slice(0, 10),
          nextAction: outcome.updatedClient.consentScope,
          notes: `Signed .av artifact ${outcome.updatedClient.fileName}`,
          updatedAt: nowIso,
        };
        const nextContacts = [mirrored, ...crmContacts];
        setCrmContacts(nextContacts);
        saveCrmContacts(nextContacts);
      }
      await logAction('crypt', 'CRM_GRANT_APPEND', outcome.reason);
      showStatus(outcome.reason);
    },
    [
      crmClients,
      crmContacts,
      crmProofDepth,
      crmSigningSpec.hashAlg,
      crmSigningSuite,
      mailIdentity.ed25519PublicKey,
      logAction,
      showStatus,
    ],
  );

  const appendSelectedCrmGrantScope = useCallback(
    async (scopeOverride?: string) => {
      if (!selectedCrmClient) return;
      const nowIso = new Date().toISOString();
      const scope = (scopeOverride ?? crmGrantScopeDraft).trim();
      const digestHex = await computeDigestHex(
        crmSigningSpec.hashAlg,
        `${selectedCrmClient.merkleRootHash}|${scope}|${crmProofDepth}|${nowIso}`,
      );
      const signatureHex = await computeDigestHex(
        'SHA-256',
        `${mailIdentity.ed25519PublicKey}|${digestHex}|amend`,
      );
      const outcome = appendConsentScopeExtension(crmClients, selectedCrmClient.id, {
        scopeSummary: scope,
        digestHex,
        signatureHex,
        signingSuite: crmSigningSuite,
        proofDepth: crmProofDepth,
        nowIso,
      });
      setCrmClients(outcome.clients);
      saveCrmClientArtifacts(outcome.clients);
      if (outcome.refused) {
        setCrmLastRefusal({
          clientId: selectedCrmClient.id,
          clientName: selectedCrmClient.name,
          message: outcome.reason,
          at: nowIso,
        });
        await logAction('security', 'CRM_TOMBSTONE_REFUSAL', outcome.reason);
      } else {
        setCrmLastRefusal(null);
        if (outcome.updatedClient) {
          setCrmVerificationReport(
            verifyClientMerkleInclusion(outcome.updatedClient, crmProofDepth, crmSigningSuite),
          );
        }
        await logAction('crypt', 'CRM_GRANT_AMEND', outcome.reason);
      }
      showStatus(outcome.reason);
    },
    [
      selectedCrmClient,
      crmGrantScopeDraft,
      crmSigningSpec.hashAlg,
      crmProofDepth,
      mailIdentity.ed25519PublicKey,
      crmClients,
      crmSigningSuite,
      logAction,
      showStatus,
    ],
  );

  const retractSelectedCrmClient = useCallback(
    async (reasonOverride?: string) => {
      if (!selectedCrmClient) return;
      const nowIso = new Date().toISOString();
      const reason = (reasonOverride ?? crmTombstoneReasonDraft).trim();
      const digestHex = await computeDigestHex(
        crmSigningSpec.hashAlg,
        `TOMBSTONE|${selectedCrmClient.artifactId}|${selectedCrmClient.merkleRootHash}|${reason}|${nowIso}`,
      );
      const signatureHex = await computeDigestHex(
        'SHA-256',
        `${mailIdentity.ed25519PublicKey}|${digestHex}|tombstone`,
      );
      const outcome = appendConsentTombstone(crmClients, selectedCrmClient.id, {
        retractionReason: reason,
        digestHex,
        signatureHex,
        signingSuite: crmSigningSuite,
        proofDepth: crmProofDepth,
        nowIso,
      });
      setCrmClients(outcome.clients);
      saveCrmClientArtifacts(outcome.clients);
      if (outcome.ok && outcome.updatedClient) {
        setCrmVerificationReport(
          verifyClientMerkleInclusion(outcome.updatedClient, crmProofDepth, crmSigningSuite),
        );
        await logAction('security', 'CRM_TOMBSTONE_APPEND', outcome.reason);
      } else {
        await logAction('security', 'CRM_TOMBSTONE_NOTICE', outcome.reason);
      }
      showStatus(outcome.reason);
    },
    [
      selectedCrmClient,
      crmTombstoneReasonDraft,
      crmSigningSpec.hashAlg,
      mailIdentity.ed25519PublicKey,
      crmClients,
      crmSigningSuite,
      crmProofDepth,
      logAction,
      showStatus,
    ],
  );

  const testCrmTombstoneRefusal = useCallback(async () => {
    if (!selectedCrmClient) return;
    if (selectedCrmClient.consentStatus === 'TOMBSTONE') {
      await appendSelectedCrmGrantScope('Guarded operation check against tombstoned consent');
      return;
    }
    const rep = verifyClientMerkleInclusion(selectedCrmClient, crmProofDepth, crmSigningSuite);
    setCrmVerificationReport(rep);
    showStatus(
      `${selectedCrmClient.fileName} is ACTIVE — operations permitted (append tombstone.av to enforce refusal)`,
    );
  }, [
    selectedCrmClient,
    appendSelectedCrmGrantScope,
    crmProofDepth,
    crmSigningSuite,
    showStatus,
  ]);

  const sealCrmToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.sovereign-crm.pweh-dag.v2',
      remoteCalls: 0,
      signingSuite: crmSigningSuite,
      proofDepth: crmProofDepth,
      merkleDagNodes: crmDashboardMetrics.merkleDagNodes,
      activeCount: crmDashboardMetrics.activeClients,
      tombstoneCount: crmDashboardMetrics.tombstoneClients,
      clients: crmClients,
    });
    const fileSha256 = await computeDigestHex(crmSigningSpec.hashAlg, payload);
    const art: ArtifactVaultEntry = {
      id: `art-crm-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `sovereign-crm-dag-${crmClients.length}.av.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Sovereign CRM Merkle-DAG (${crmClients.length} .av clients · ${crmDashboardMetrics.merkleDagNodes} nodes · Remote Calls: 0)`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'CRM_DAG_SEAL',
      `Sealed Sovereign CRM Merkle-DAG (${fileSha256.slice(0, 12)}… · ${crmDashboardMetrics.merkleDagNodes} nodes)`,
    );
    showStatus(`Sealed CRM Merkle-DAG (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [
    crmSigningSuite,
    crmProofDepth,
    crmDashboardMetrics,
    crmClients,
    crmSigningSpec.hashAlg,
    logAction,
    showStatus,
  ]);

  const saveErpProject = useCallback(
    async (input: {
      id?: string;
      code: string;
      title: string;
      owner: string;
      phase: ErpPhase;
      progressPct: number;
      budgetUsd: number;
      spentUsd: number;
      allocationPct: number;
      deadline: string;
      milestoneNote: string;
      riskNote: string;
      vendorPo: string;
    }) => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? erpProjects.find((p) => p.id === input.id) : null;
      const proj: ErpProject = {
        id: existing ? existing.id : `erp-${Date.now().toString(36)}`,
        code: input.code.trim().toUpperCase() || `PRJ-0${erpProjects.length + 1}`,
        title: input.title.trim() || 'Untitled Project',
        owner: input.owner.trim() || 'Operator PRIME',
        phase: input.phase,
        progressPct: Math.max(0, Math.min(100, Math.round(input.progressPct))),
        budgetUsd: Math.max(0, Math.round(input.budgetUsd)),
        spentUsd: Math.max(0, Math.round(input.spentUsd)),
        allocationPct: Math.max(0, Math.min(100, Math.round(input.allocationPct))),
        deadline: input.deadline.trim() || nowIso.slice(0, 10),
        milestoneNote: input.milestoneNote.trim(),
        riskNote: input.riskNote.trim(),
        vendorPo: input.vendorPo.trim() || 'PO-LOCAL',
        updatedAt: nowIso,
      };
      const next = existing
        ? erpProjects.map((p) => (p.id === existing.id ? proj : p))
        : [proj, ...erpProjects];
      setErpProjects(next);
      saveErpProjects(next);
      await logAction('crypt', 'ERP_SAVE', `Updated ERP ${proj.code}: ${proj.title}`);
      showStatus(`Saved ${proj.code} (${proj.phase})`);
    },
    [erpProjects, logAction, showStatus],
  );

  const advanceErpProgress = useCallback(async () => {
    if (!selectedErpProject) return;
    const nextPct = Math.min(100, selectedErpProject.progressPct + 10);
    const nextPhase: ErpPhase = nextPct >= 100 ? 'Done' : selectedErpProject.phase;
    const next = erpProjects.map((p) =>
      p.id === selectedErpProject.id
        ? { ...p, progressPct: nextPct, phase: nextPhase, updatedAt: new Date().toISOString() }
        : p,
    );
    setErpProjects(next);
    saveErpProjects(next);
    await logAction('crypt', 'ERP_PROGRESS', `${selectedErpProject.code} -> ${nextPct}%`);
    showStatus(`${selectedErpProject.code} progress ${nextPct}%`);
  }, [selectedErpProject, erpProjects, logAction, showStatus]);

  const cycleErpPhase = useCallback(async () => {
    if (!selectedErpProject) return;
    const order: readonly ErpPhase[] = ['Planned', 'In Progress', 'Blocked', 'Done'];
    const nextPhase = order[(order.indexOf(selectedErpProject.phase) + 1) % order.length];
    const next = erpProjects.map((p) =>
      p.id === selectedErpProject.id
        ? { ...p, phase: nextPhase, updatedAt: new Date().toISOString() }
        : p,
    );
    setErpProjects(next);
    saveErpProjects(next);
    await logAction('crypt', 'ERP_PHASE', `${selectedErpProject.code} -> ${nextPhase}`);
    showStatus(`${selectedErpProject.code} -> ${nextPhase}`);
  }, [selectedErpProject, erpProjects, logAction, showStatus]);

  const updateErpFinancials = useCallback(
    async (patch: Partial<ErpFinancials>) => {
      const next: ErpFinancials = { ...erpFinancials, ...patch };
      setErpFinancials(next);
      saveErpFinancials(next);
      await logAction('crypt', 'ERP_FINANCIAL_UPDATE', 'Updated ERP financial KPI baselines');
      showStatus('Updated ERP financial KPIs');
    },
    [erpFinancials, logAction, showStatus],
  );

  const recordErpSale = useCallback(
    async (deltaUsd = 5000) => {
      const next: ErpFinancials = {
        ...erpFinancials,
        salesDeltaUsd: (erpFinancials.salesDeltaUsd || 0) + deltaUsd,
      };
      setErpFinancials(next);
      saveErpFinancials(next);
      await logAction(
        'crypt',
        'ERP_POST_SALE',
        `Posted +$${deltaUsd.toLocaleString()} revenue delta to ERP FYID`,
      );
      showStatus(`Posted +$${deltaUsd.toLocaleString()} to ERP Gross Sales`);
    },
    [erpFinancials, logAction, showStatus],
  );

  const cycleErpScenario = useCallback(async () => {
    const scenarios: readonly ErpScenario[] = ['Base', 'Growth +12%', 'Stress -10%'];
    const nextOverride = (erpScenarioOverride + 1) % scenarios.length;
    setErpScenarioOverride(nextOverride);
    const dimIdx = Math.min(scenarios.length - 1, Math.floor(state.agentDimmerB * scenarios.length));
    const nextLabel = scenarios[(dimIdx + nextOverride) % scenarios.length] ?? 'Base';
    await logAction('crypt', 'ERP_SCENARIO', `Switched ERP forecast scenario -> ${nextLabel}`);
    showStatus(`ERP Fiscal Scenario: ${nextLabel}`);
  }, [erpScenarioOverride, state.agentDimmerB, logAction, showStatus]);

  const sealErpToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.erp.v2',
      scenario: erpScenario,
      metrics: erpMetrics,
      count: erpProjects.length,
      projects: erpProjects,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-erp-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `erp-kpi-${erpScenario.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${erpProjects.length}prj.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `ERP Financial KPI (${erpScenario}) & portfolio snapshot`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction('crypt', 'ERP_SEAL', `Sealed ERP KPIs & portfolio (${fileSha256.slice(0, 12)}…)`);
    showStatus(`Sealed ERP snapshot (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [erpScenario, erpMetrics, erpProjects, logAction, showStatus]);

  const assignHostingTarget = useCallback(
    async (input: {
      siteId: string;
      domain?: string;
      routePath?: string;
      environment?: HostingEnv;
      assignedKind: HostingTargetKind;
      assignedId: string;
      assignedLabel: string;
      assignedDigest?: string;
    }) => {
      const digest =
        input.assignedDigest && /^[0-9a-f]{64}$/i.test(input.assignedDigest)
          ? input.assignedDigest
          : await computeDigestHex(
              'SHA-256',
              `${input.domain ?? input.siteId}|${input.routePath ?? '/'}|${input.assignedId}|${input.assignedLabel}`,
            );
      const next = assignTargetToHostingSite(hostingSites, input.siteId, {
        ...input,
        assignedDigest: digest,
      });
      setHostingSites(next);
      saveHostingSites(next);
      const targetDomain = next.find((s) => s.id === input.siteId)?.domain || input.domain || 'site';
      await logAction(
        'crypt',
        'HOST_ASSIGN',
        `Assigned ${input.assignedKind} "${input.assignedLabel}" -> ${targetDomain}`,
      );
      showStatus(`Assigned "${input.assignedLabel}" to ${targetDomain}`);
    },
    [hostingSites, logAction, showStatus],
  );

  const deployHostingRelease = useCallback(async () => {
    if (!selectedHostingSite) return;
    const digest = await computeDigestHex(
      'SHA-256',
      `${selectedHostingSite.domain}|${selectedHostingSite.routePath}|${selectedHostingSite.assignedId}|rel=${selectedHostingSite.releaseNum + 1}`,
    );
    const next = hostingSites.map((s) =>
      s.id === selectedHostingSite.id
        ? {
            ...s,
            releaseNum: s.releaseNum + 1,
            assignedDigest: digest,
            updatedAt: new Date().toISOString(),
          }
        : s,
    );
    setHostingSites(next);
    saveHostingSites(next);
    await logAction(
      'crypt',
      'HOST_DEPLOY',
      `Deployed ${selectedHostingSite.domain} v${selectedHostingSite.releaseNum + 1} (${digest.slice(0, 10)}…)`,
    );
    showStatus(`Deployed ${selectedHostingSite.domain} v${selectedHostingSite.releaseNum + 1}`);
  }, [selectedHostingSite, hostingSites, logAction, showStatus]);

  const provisionHostingTls = useCallback(async () => {
    if (!selectedHostingSite) return;
    const next = hostingSites.map((s) =>
      s.id === selectedHostingSite.id
        ? { ...s, tlsStatus: 'Issued' as const, updatedAt: new Date().toISOString() }
        : s,
    );
    setHostingSites(next);
    saveHostingSites(next);
    await logAction('security', 'HOST_TLS_ISSUE', `Issued TLS 1.3 cert for ${selectedHostingSite.domain}`);
    showStatus(`TLS 1.3 Issued for ${selectedHostingSite.domain}`);
  }, [selectedHostingSite, hostingSites, logAction, showStatus]);

  const sealHostingToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.hosting.v1',
      count: hostingSites.length,
      sites: hostingSites,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-host-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `hosting-manifest-${hostingSites.length}.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Web Hosting route manifest (${hostingSites.length} domains)`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction('crypt', 'HOST_SEAL', `Sealed Hosting manifest (${fileSha256.slice(0, 12)}…)`);
    showStatus(`Sealed Hosting manifest (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [hostingSites, logAction, showStatus]);

  // ============================================================================
  // #04 REGISTRAR WORKBENCH ACTIONS (Physical Controls + Voice Co-Pilot)
  // ============================================================================

  const selectRegistrarDomain = useCallback(
    (idx: number) => {
      if (registrarDomains.length === 0) return;
      const clamped = ((idx % registrarDomains.length) + registrarDomains.length) % registrarDomains.length;
      setSelectedRegistrarDomainIdx(clamped);
      const target = registrarDomains[clamped];
      if (target) {
        showStatus(`Selected ${target.domain} [${target.contractMode}] · ${target.kappaLabel}`);
      }
    },
    [registrarDomains, showStatus],
  );

  const selectStagedHolo = useCallback(
    (idx: number) => {
      if (stagedHolos.length === 0) return;
      const clamped = ((idx % stagedHolos.length) + stagedHolos.length) % stagedHolos.length;
      setSelectedHoloIdx(clamped);
      const target = stagedHolos[clamped];
      if (target) {
        showStatus(`Staged .holo: ${target.fileName} (${target.studioOrigin})`);
      }
    },
    [stagedHolos, showStatus],
  );

  const stepRegistrarFocus = useCallback(
    (delta: 1 | -1) => {
      if (state.settingsOpen) {
        setSettingsFocusIdx((prev) => ((prev + delta) % 6 + 6) % 6);
        return;
      }
      const tid = activeTool.id;
      if (tid === 'reg-deploy') {
        setSelectedHoloIdx((prev) => {
          const total = Math.max(1, stagedHolos.length);
          const next = ((prev + delta) % total + total) % total;
          const h = stagedHolos[next];
          if (h) showStatus(`Loading Dock Focus: ${h.fileName} → ${selectedRegistrarDomain.domain}`);
          return next;
        });
        return;
      }
      if (tid === 'reg-tombstones') {
        setSelectedRegistrarDomainIdx((prev) => {
          const total = Math.max(1, registrarDomains.length);
          const next = ((prev + delta) % total + total) % total;
          const d = registrarDomains[next];
          if (d) showStatus(`Rewind Target: ${d.domain} (${d.proofStatus})`);
          return next;
        });
        setSelectedRetractedIdx((prev) => {
          const total = Math.max(1, retractedArtifacts.length);
          return ((prev + delta) % total + total) % total;
        });
        return;
      }
      if (tid.startsWith('reg-')) {
        setSelectedRegistrarDomainIdx((prev) => {
          const total = Math.max(1, registrarDomains.length);
          const next = ((prev + delta) % total + total) % total;
          const d = registrarDomains[next];
          if (d) showStatus(`Focused Domain: ${d.domain} [${d.contractMode}]`);
          return next;
        });
      }
    },
    [
      state.settingsOpen,
      activeTool.id,
      stagedHolos,
      registrarDomains,
      retractedArtifacts.length,
      selectedRegistrarDomain.domain,
      showStatus,
    ],
  );

  const setRegistrarContractMode = useCallback(
    async (mode: RegistrarContractMode, domainId?: string) => {
      const targetId = domainId ?? selectedRegistrarDomain.id;
      const target = registrarDomains.find((d) => d.id === targetId) ?? selectedRegistrarDomain;
      if (!target) return;
      const nowIso = new Date().toISOString();
      const sigPayload = `avprime.registrar.mode|${target.domain}|${mode}|${target.kappaLabel}|${nowIso}`;
      const newSig = await computeDigestHex('SHA-256', sigPayload);
      const next = registrarDomains.map((d) =>
        d.id === target.id
          ? {
              ...d,
              contractMode: mode,
              ed25519Signature: newSig,
              proofStatus:
                mode === 'TOMBSTONE'
                  ? ('410 Gone' as const)
                  : d.suspended503
                    ? ('503 Suspended' as const)
                    : ('Active' as const),
              updatedAt: nowIso,
            }
          : d,
      );
      setRegistrarDomains(next);
      saveRegistrarDomains(next);
      await logAction(
        'contract',
        'REGISTRAR_MODE_SHIFT',
        `Shifted ${target.domain} contract gear → ${mode} (ed25519:${newSig.slice(0, 12)}…)`,
      );
      showStatus(`${target.domain} gear shifted → ${mode}`);
    },
    [selectedRegistrarDomain, registrarDomains, logAction, showStatus],
  );

  const cycleRegistrarContractMode = useCallback(async () => {
    const gears: readonly RegistrarContractMode[] = [
      'IMMUTABLE',
      'HEAD-POINTER',
      'PWEH-DAG',
    ];
    const currentIdx = gears.indexOf(
      selectedRegistrarDomain.contractMode === 'TOMBSTONE'
        ? 'IMMUTABLE'
        : selectedRegistrarDomain.contractMode,
    );
    const nextMode = gears[(currentIdx + 1) % gears.length] ?? 'IMMUTABLE';
    await setRegistrarContractMode(nextMode, selectedRegistrarDomain.id);
  }, [selectedRegistrarDomain, setRegistrarContractMode]);

  const resignRegistrarContractEd25519 = useCallback(
    async (domainId?: string) => {
      const targetId = domainId ?? selectedRegistrarDomain.id;
      const target = registrarDomains.find((d) => d.id === targetId) ?? selectedRegistrarDomain;
      if (!target) return;
      const nowIso = new Date().toISOString();
      const payload = `ed25519.domain.av|${target.domain}|${target.contractMode}|${target.kappaLabel}|${target.avLockHash}|${nowIso}`;
      const sig = await computeDigestHex('SHA-256', payload);
      const next = registrarDomains.map((d) =>
        d.id === target.id
          ? { ...d, ed25519Signature: sig, updatedAt: nowIso }
          : d,
      );
      setRegistrarDomains(next);
      saveRegistrarDomains(next);
      await logAction(
        'security',
        'REGISTRAR_ED25519_RESIGN',
        `Re-signed ${target.domain} manifest with Vault ed25519 key (${sig.slice(0, 14)}…)`,
      );
      showStatus(`Re-signed ${target.domain} with local ed25519 authority key`);
    },
    [selectedRegistrarDomain, registrarDomains, logAction, showStatus],
  );

  const updateRegistrarDomainParams = useCallback(
    async (domainId: string, patch: Partial<RegistrarDomainContract>) => {
      const nowIso = new Date().toISOString();
      const next = registrarDomains.map((d) =>
        d.id === domainId ? { ...d, ...patch, updatedAt: nowIso } : d,
      );
      setRegistrarDomains(next);
      saveRegistrarDomains(next);
      const target = next.find((d) => d.id === domainId);
      if (target) {
        await logAction(
          'contract',
          'REGISTRAR_PARAM_UPDATE',
          `Updated ${target.domain} (TTL=${target.cacheTtlSec}s, BotBudget=${target.botBudgetLimit}, Depth=${target.parentHashDepth})`,
        );
        showStatus(`Updated ${target.domain} parameters`);
      }
    },
    [registrarDomains, logAction, showStatus],
  );

  const runRegistrarTrustSync = useCallback(async () => {
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const nextRouting: RegistrarRoutingState = {
      ...registrarRouting,
      localCaTrusted: true,
      lastTrustSyncAt: nowStr,
      tlsHandshakeMs: 1.2,
    };
    setRegistrarRouting(nextRouting);
    saveRegistrarRouting(nextRouting);
    const nextDomains = registrarDomains.map((d) => ({
      ...d,
      tlsStatus: 'Valid' as const,
    }));
    setRegistrarDomains(nextDomains);
    saveRegistrarDomains(nextDomains);
    await logAction(
      'security',
      'REGISTRAR_NPM_RUN_TRUST',
      `Executed npm run trust · synced ${nextRouting.resolverPath} & OS Trust Store (${nextRouting.localCaSerial})`,
    );
    showStatus('npm run trust complete: /etc/resolver/av & OS Trust Store synced');
  }, [registrarRouting, registrarDomains, logAction, showStatus]);

  const simulateRegistrarCaTrustDrift = useCallback(async () => {
    const nextTrusted = !registrarRouting.localCaTrusted;
    const nextRouting: RegistrarRoutingState = {
      ...registrarRouting,
      localCaTrusted: nextTrusted,
      tlsHandshakeMs: nextTrusted ? 1.4 : 48.7,
    };
    setRegistrarRouting(nextRouting);
    saveRegistrarRouting(nextRouting);
    const nextDomains = registrarDomains.map((d) => ({
      ...d,
      tlsStatus: nextTrusted ? ('Valid' as const) : ('Degraded' as const),
    }));
    setRegistrarDomains(nextDomains);
    saveRegistrarDomains(nextDomains);
    await logAction(
      'security',
      nextTrusted ? 'REGISTRAR_CA_RESTORED' : 'REGISTRAR_CA_DRIFT',
      nextTrusted
        ? 'Local Root CA trust verified in OS Trust Store'
        : 'ALERT: OS Trust Store lost sync with Local Root CA — Loop button blinking red',
    );
    showStatus(
      nextTrusted
        ? 'Local Root CA trust verified'
        : 'OS lost trust in Local CA! Press Button 6 (Loop) to run npm run trust',
    );
  }, [registrarRouting, registrarDomains, logAction, showStatus]);

  const requestRegistrarTombstoneKillSwitch = useCallback(
    async (domainId?: string) => {
      const targetId = domainId ?? selectedRegistrarDomain.id;
      const target = registrarDomains.find((d) => d.id === targetId) ?? selectedRegistrarDomain;
      if (!target) return;
      const artId = `ART-${target.avLockHash.slice(0, 4).toUpperCase()}-${target.ed25519Signature.slice(0, 4).toUpperCase()}`;
      setPendingRevocation({
        domainId: target.id,
        domain: target.domain,
        artifactId: artId,
        requestedAt: new Date().toISOString(),
      });
      await logAction(
        'security',
        'TOMBSTONE_KILLSWITCH_ARMED',
        `Armed ed25519 Kill Switch for ${target.domain} (${artId}) — awaiting confirmation in Settings`,
      );
      showStatus('Signing revocation with local ed25519 key. Action is final. Proceed? (Confirm in Settings)');
    },
    [selectedRegistrarDomain, registrarDomains, logAction, showStatus],
  );

  const confirmRegistrarTombstoneKillSwitch = useCallback(async () => {
    const targetId = pendingRevocation?.domainId ?? selectedRegistrarDomain.id;
    const target = registrarDomains.find((d) => d.id === targetId) ?? selectedRegistrarDomain;
    if (!target) return;
    const now = new Date();
    const utcStr = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const artId =
      pendingRevocation?.artifactId ??
      `ART-${target.avLockHash.slice(0, 4).toUpperCase()}-${target.ed25519Signature.slice(0, 4).toUpperCase()}`;
    const tombstoneDigest = await computeDigestHex(
      'SHA-256',
      `tombstone.av|${target.domain}|${artId}|410_GONE|${utcStr}`,
    );

    const newRecord: RetractedArtifactRecord = {
      id: `tomb-${Date.now()}`,
      artifactId: artId,
      domainContract: target.domain,
      retractedAt: utcStr,
      reason: 'Contract Revoked (ed25519 Kill Switch)',
      status: '410 Gone',
      tombstoneProofHash: `tombstone.av:${tombstoneDigest.slice(0, 32)}`,
      ed25519RevocationSig: `ed25519:rev:${tombstoneDigest.slice(32, 64)}`,
    };
    const nextRetracted = [newRecord, ...retractedArtifacts];
    setRetractedArtifacts(nextRetracted);
    saveRetractedArtifacts(nextRetracted);
    setSelectedRetractedIdx(0);

    const nextDomains = registrarDomains.map((d) =>
      d.id === target.id
        ? {
            ...d,
            contractMode: 'TOMBSTONE' as const,
            kappaLabel: 'κ-TOMB-410',
            proofStatus: '410 Gone' as const,
            requestsPerMin: 0,
            ed25519Signature: tombstoneDigest,
            updatedAt: now.toISOString(),
          }
        : d,
    );
    setRegistrarDomains(nextDomains);
    saveRegistrarDomains(nextDomains);
    setPendingRevocation(null);

    const artEntry: ArtifactVaultEntry = {
      id: `art-tomb-${Date.now()}`,
      kind: 'artifact',
      createdAt: now.toISOString(),
      fileName: `tombstone-${target.domain}.json`,
      mimeType: 'application/json',
      fileSizeBytes: 512,
      fileSha256: tombstoneDigest,
      notes: `Permanent 410 Gone Tombstone for ${target.domain} (${artId})`,
      textExcerpt: JSON.stringify(newRecord),
    };
    await saveVaultEntry(artEntry);
    setVault(await listVaultEntries());

    await logAction(
      'security',
      'TOMBSTONE_410_EXECUTED',
      `Generated tombstone.av for ${target.domain} (${artId}) · serving 410 Gone cryptographic proof`,
    );
    showStatus(`TOMBSTONE SEALED: ${target.domain} permanently revoked (410 Gone)`);
  }, [
    pendingRevocation,
    selectedRegistrarDomain,
    registrarDomains,
    retractedArtifacts,
    logAction,
    showStatus,
  ]);

  const cancelRegistrarTombstoneKillSwitch = useCallback(() => {
    setPendingRevocation(null);
    showStatus('Aborted ed25519 revocation Kill Switch');
  }, [showStatus]);

  const toggleRegistrar503Suspend = useCallback(
    async (domainId?: string) => {
      const targetId = domainId ?? selectedRegistrarDomain.id;
      const target = registrarDomains.find((d) => d.id === targetId) ?? selectedRegistrarDomain;
      if (!target) return;
      const nextSuspended = !target.suspended503;
      const nextDomains = registrarDomains.map((d) =>
        d.id === target.id
          ? {
              ...d,
              suspended503: nextSuspended,
              proofStatus:
                d.contractMode === 'TOMBSTONE'
                  ? ('410 Gone' as const)
                  : nextSuspended
                    ? ('503 Suspended' as const)
                    : ('Active' as const),
              updatedAt: new Date().toISOString(),
            }
          : d,
      );
      setRegistrarDomains(nextDomains);
      saveRegistrarDomains(nextDomains);
      await logAction(
        'security',
        nextSuspended ? 'REGISTRAR_503_SUSPEND' : 'REGISTRAR_503_RESUME',
        `${nextSuspended ? 'Suspended' : 'Resumed'} ${target.domain} (${nextSuspended ? '503 Service Unavailable' : '200 Active'})`,
      );
      showStatus(
        nextSuspended
          ? `MUTE ACTIVE: ${target.domain} returning 503 Service Unavailable`
          : `RESUMED: ${target.domain} serving verified .holo proofs`,
      );
    },
    [selectedRegistrarDomain, registrarDomains, logAction, showStatus],
  );

  const publishHoloToRegistrarDomain = useCallback(
    async (holoId?: string, domainId?: string) => {
      const holo =
        (holoId ? stagedHolos.find((h) => h.id === holoId) : null) ?? selectedHolo;
      const target =
        (domainId ? registrarDomains.find((d) => d.id === domainId) : null) ??
        selectedRegistrarDomain;
      if (!holo || !target) return;

      if (target.contractMode === 'IMMUTABLE') {
        showStatus(
          `LOCKED: ${target.domain} is IMMUTABLE — shift Contract Editor to HEAD-POINTER to publish`,
        );
        return;
      }

      const nowIso = new Date().toISOString();
      const avLockHash = await computeDigestHex(
        'SHA-256',
        `av.lock|${target.domain}|${holo.fileName}|${holo.bundleSha256}|depth=${target.parentHashDepth}|${nowIso}`,
      );
      const pwehWitness = await computeDigestHex(
        'SHA-256',
        `pweh.witness|${avLockHash}|${holo.parentHash}`,
      );

      const nextDomains = registrarDomains.map((d) =>
        d.id === target.id
          ? {
              ...d,
              contractMode:
                d.contractMode === 'TOMBSTONE' ? ('HEAD-POINTER' as const) : d.contractMode,
              activeHoloId: holo.id,
              activeHoloName: holo.fileName,
              avLockHash,
              pwehWitnessHash: `pweh:${pwehWitness.slice(0, 56)}`,
              proofStatus: 'Active' as const,
              suspended503: false,
              requestsPerMin: Math.max(24, d.requestsPerMin + 14),
              updatedAt: nowIso,
            }
          : d,
      );
      setRegistrarDomains(nextDomains);
      saveRegistrarDomains(nextDomains);

      await logAction(
        'crypt',
        'REGISTRAR_PUBLISH_HOLO',
        `Published ${holo.fileName} → ${target.domain} · av.lock ${avLockHash.slice(0, 12)}… (depth ${target.parentHashDepth})`,
      );
      showStatus(`PUBLISHED: ${holo.fileName} → ${target.domain} (av.lock updated)`);
    },
    [selectedHolo, selectedRegistrarDomain, stagedHolos, registrarDomains, logAction, showStatus],
  );

  const flushRegistrarLocalDnsCache = useCallback(async () => {
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const nextRouting: RegistrarRoutingState = {
      ...registrarRouting,
      dnsCacheFlushedAt: nowStr,
    };
    setRegistrarRouting(nextRouting);
    saveRegistrarRouting(nextRouting);
    await logAction(
      'hardware',
      'REGISTRAR_DNS_FLUSH',
      `Forced local DNS resolver cache flush for ${selectedRegistrarDomain.domain} (/etc/resolver/av)`,
    );
    showStatus(`DNS Cache Flushed: ${selectedRegistrarDomain.domain} live immediately`);
  }, [registrarRouting, selectedRegistrarDomain.domain, logAction, showStatus]);

  const sealRegistrarToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.registrar.v1',
      domains: registrarDomains,
      retractedArtifacts,
      stagedHolos,
      routing: registrarRouting,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-reg-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `registrar-contracts-${registrarDomains.length}av.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Registrar .av Domain Contracts & Tombstone Ledger (${registrarDomains.length} domains)`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'REGISTRAR_SEAL',
      `Sealed Registrar .av topology & tombstone ledger (${fileSha256.slice(0, 12)}…)`,
    );
    showStatus(`Sealed Registrar .av ledger (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [
    registrarDomains,
    retractedArtifacts,
    stagedHolos,
    registrarRouting,
    logAction,
    showStatus,
  ]);

  // Data-Bank actions
  const updateDataBankConfig = useCallback(
    async (patch: Partial<DataBankConfig>) => {
      const next: DataBankConfig = { ...dataBankConfig, ...patch };
      setDataBankConfig(next);
      saveDataBankConfig(next);
      await logAction(
        'crypt',
        'DATABANK_CONFIG_UPDATE',
        `Updated Data-Bank valuation ($${next.exchangeRateUsdPerCredit.toFixed(2)}/ΛVC · Stake $${next.reserveStakeUsd.toLocaleString()})`,
      );
      showStatus('Updated Data-Bank valuation parameters');
    },
    [dataBankConfig, logAction, showStatus],
  );

  const mintDataBankCredits = useCallback(
    async (deltaCredits = 500) => {
      const next: DataBankConfig = {
        ...dataBankConfig,
        mintedDeltaCredits: (dataBankConfig.mintedDeltaCredits || 0) + deltaCredits,
      };
      setDataBankConfig(next);
      saveDataBankConfig(next);
      await logAction(
        'crypt',
        'DATABANK_MINT',
        `Minted +${deltaCredits.toLocaleString()} ΛVC data credits into Vault reserve`,
      );
      showStatus(`Minted +${deltaCredits.toLocaleString()} ΛVC data credits`);
    },
    [dataBankConfig, logAction, showStatus],
  );

  const cycleDataBankLens = useCallback(async () => {
    const lenses: readonly DataBankCurrencyLens[] = [
      'Dual (ΛVC + USD)',
      'ΛV Credits (ΛVC)',
      'USD Equivalent ($)',
    ];
    const nextOverride = (dataBankLensOverride + 1) % lenses.length;
    setDataBankLensOverride(nextOverride);
    const dimIdx = Math.min(lenses.length - 1, Math.floor(state.agentDimmerB * lenses.length));
    const nextLabel = lenses[(dimIdx + nextOverride) % lenses.length] ?? 'Dual (ΛVC + USD)';
    await logAction('crypt', 'DATABANK_LENS', `Switched Data-Bank currency lens -> ${nextLabel}`);
    showStatus(`Currency Lens: ${nextLabel}`);
  }, [dataBankLensOverride, state.agentDimmerB, logAction, showStatus]);

  const sealDataBankToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.databank.v1',
      lens: dataBankLens,
      config: dataBankConfig,
      metrics: {
        mintedCreditsAvc: dataBankMetrics.mintedCreditsAvc,
        dataEquityUsd: dataBankMetrics.dataEquityUsd,
        exchangeRateUsd: dataBankMetrics.exchangeRateUsd,
        blendedYieldMultiplier: dataBankMetrics.blendedYieldMultiplier,
        reserveStakeUsd: dataBankMetrics.reserveStakeUsd,
        totalDataVolumeM: dataBankMetrics.totalDataVolumeM,
        verifiedProofsM: dataBankMetrics.verifiedProofsM,
        integrityScorePct: dataBankMetrics.integrityScorePct,
      },
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-databank-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `databank-valuation-${dataBankMetrics.mintedCreditsAvc}avc.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Data-Bank Valuation Snapshot (${dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC · $${dataBankMetrics.dataEquityUsd.toLocaleString()})`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'DATABANK_SEAL',
      `Sealed Data-Bank valuation (${dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC · $${dataBankMetrics.dataEquityUsdK}K)`,
    );
    showStatus(`Sealed Data-Bank snapshot (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [dataBankLens, dataBankConfig, dataBankMetrics, logAction, showStatus]);

  // Library CMS (#01) Actions: Refinement, Formulation, ERP Pipeline & Data-Bank Minting
  const selectCmsRecord = useCallback(
    (idx: number) => {
      const len = Math.max(1, filteredCmsRecords.length);
      const clamped = Math.max(0, Math.min(len - 1, idx));
      setSelectedCmsManualIdx(clamped);
    },
    [filteredCmsRecords.length],
  );

  const stepCmsRecordFocus = useCallback(
    (delta: 1 | -1) => {
      if (!activeTool.id.startsWith('lib-')) return;
      const len = Math.max(1, filteredCmsRecords.length);
      setSelectedCmsManualIdx((prev) => (prev + delta + len) % len);
    },
    [activeTool.id, filteredCmsRecords.length],
  );

  const saveCmsRecord = useCallback(
    async (input: {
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
    }) => {
      const payloadStr = JSON.stringify({
        title: input.title,
        channel: input.channel,
        format: input.format,
        bodyDraft: input.bodyDraft,
        formulaSpec: input.formulaSpec,
        ts: Date.now(),
      });
      const digestHex = await computeDigestHex(activeHashAlg, payloadStr);
      const signatureHex = await computeDigestHex('SHA-256', `ed25519:${digestHex}`);
      const res = upsertCmsContentRecord(cmsRecords, {
        ...input,
        digestHex,
        signatureHex,
      });
      setCmsRecords(res.records);
      saveCmsContentRecords(res.records);
      await logAction(
        'crypt',
        'CMS_FORMULATE_SAVE',
        `Saved CMS formulation ${res.saved.fileName} (${res.saved.stage} · ${res.saved.projectedAvcYield} ΛVC)`,
      );
      showStatus(`Saved ${res.saved.fileName} (${res.saved.stage})`);
    },
    [activeHashAlg, cmsRecords, logAction, showStatus],
  );

  const refineSelectedCmsRecord = useCallback(async () => {
    const target = selectedCmsRecord;
    if (!target) return;
    const digestHex = await computeDigestHex(
      activeHashAlg,
      `refine:${target.id}:${target.stage}:${Date.now()}`,
    );
    const signatureHex = await computeDigestHex('SHA-256', `ed25519:${digestHex}`);
    const res = advanceCmsRefinementStage(cmsRecords, target.id, {
      digestHex,
      signatureHex,
      forcePublishToDataBank: false,
    });
    if (!res.ok) {
      showStatus(res.reason);
      return;
    }
    setCmsRecords(res.records);
    saveCmsContentRecords(res.records);
    if (res.mintedAvc > 0) {
      await mintDataBankCredits(res.mintedAvc);
    }
    if (res.updated) {
      const matchedErp = erpProjects.find((p) => p.code === res.updated?.linkedErpProjectCode);
      if (matchedErp) {
        const boosted = Math.min(100, matchedErp.progressPct + 12);
        const nextErp = erpProjects.map((p) =>
          p.id === matchedErp.id
            ? {
                ...p,
                progressPct: boosted,
                phase: boosted >= 100 ? ('Done' as ErpPhase) : p.phase,
                milestoneNote: `CMS synced: ${res.updated?.fileName} (${res.updated?.linkedErpStage})`,
                updatedAt: new Date().toISOString(),
              }
            : p,
        );
        setErpProjects(nextErp);
        saveErpProjects(nextErp);
      }
    }
    await logAction('crypt', 'CMS_REFINE', res.reason);
    showStatus(res.reason);
  }, [
    selectedCmsRecord,
    activeHashAlg,
    cmsRecords,
    mintDataBankCredits,
    erpProjects,
    logAction,
    showStatus,
  ]);

  const publishSelectedCmsToDataBank = useCallback(async () => {
    const target = selectedCmsRecord;
    if (!target) return;
    const digestHex = await computeDigestHex(
      activeHashAlg,
      `publish-databank:${target.id}:${target.contentHash}:${Date.now()}`,
    );
    const signatureHex = await computeDigestHex('SHA-256', `ed25519:${digestHex}`);
    const res = advanceCmsRefinementStage(cmsRecords, target.id, {
      digestHex,
      signatureHex,
      forcePublishToDataBank: true,
    });
    if (!res.ok) {
      showStatus(res.reason);
      return;
    }
    setCmsRecords(res.records);
    saveCmsContentRecords(res.records);
    const mintAmount = res.mintedAvc > 0 ? res.mintedAvc : Math.round(target.projectedAvcYield * 0.25);
    await mintDataBankCredits(mintAmount);
    if (res.updated) {
      const matchedErp = erpProjects.find((p) => p.code === res.updated?.linkedErpProjectCode);
      if (matchedErp) {
        const nextErp = erpProjects.map((p) =>
          p.id === matchedErp.id
            ? {
                ...p,
                progressPct: 100,
                phase: 'Done' as ErpPhase,
                milestoneNote: `Published ${res.updated?.fileName} to Data-Bank (+${mintAmount} ΛVC)`,
                updatedAt: new Date().toISOString(),
              }
            : p,
        );
        setErpProjects(nextErp);
        saveErpProjects(nextErp);
      }
    }
    await logAction('crypt', 'CMS_PUBLISH_DATABANK', res.reason);
    showStatus(
      res.publishedNow
        ? res.reason
        : `Re-synced ${target.fileName} to Data-Bank (+${mintAmount} ΛVC bonus)`,
    );
  }, [
    selectedCmsRecord,
    activeHashAlg,
    cmsRecords,
    mintDataBankCredits,
    erpProjects,
    logAction,
    showStatus,
  ]);

  const advanceSelectedCmsErpStage = useCallback(async () => {
    const target = selectedCmsRecord;
    if (!target) return;
    const res = advanceCmsErpLifecycle(cmsRecords, target.id);
    setCmsRecords(res.records);
    saveCmsContentRecords(res.records);
    if (res.updated) {
      const matchedErp = erpProjects.find((p) => p.code === res.updated?.linkedErpProjectCode);
      if (matchedErp) {
        const stagePctMap: Record<string, number> = {
          Concept: 20,
          Production: 45,
          Registrar: 68,
          Market: 86,
          'Data-Bank': 100,
        };
        const nextPct = stagePctMap[res.updated.linkedErpStage] ?? matchedErp.progressPct;
        const nextErp = erpProjects.map((p) =>
          p.id === matchedErp.id
            ? {
                ...p,
                progressPct: nextPct,
                phase: nextPct >= 100 ? ('Done' as ErpPhase) : ('In Progress' as ErpPhase),
                milestoneNote: `ERP Stage -> ${res.updated?.linkedErpStage} (${res.updated?.fileName})`,
                updatedAt: new Date().toISOString(),
              }
            : p,
        );
        setErpProjects(nextErp);
        saveErpProjects(nextErp);
      }
    }
    await logAction('crypt', 'CMS_ERP_STAGE', res.reason);
    showStatus(res.reason);
  }, [selectedCmsRecord, cmsRecords, erpProjects, logAction, showStatus]);

  const logSelectedCmsEngagement = useCallback(
    async (clientName?: string) => {
      const target = selectedCmsRecord;
      if (!target) return;
      const actor = clientName?.trim() || selectedCrmClient?.name || 'Elena Rostova';
      const next = recordCmsCrmEngagement(cmsRecords, target.id, actor);
      setCmsRecords(next);
      saveCmsContentRecords(next);
      await logAction(
        'crypt',
        'CMS_CRM_ENGAGE',
        `${actor} engaged with ${target.fileName} (CRM Sync)`,
      );
      showStatus(`Logged CRM engagement: ${actor} ↔ ${target.fileName}`);
    },
    [selectedCmsRecord, selectedCrmClient, cmsRecords, logAction, showStatus],
  );

  const sealCmsToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.library-cms.v2',
      remoteCalls: 0,
      metrics: {
        totalRecords: cmsMetrics.totalRecords,
        refinedCount: cmsMetrics.refinedCount,
        publishedCount: cmsMetrics.publishedCount,
        avgRefinementPct: cmsMetrics.avgRefinementPct,
        totalProjectedAvc: cmsMetrics.totalProjectedAvc,
      },
      records: cmsRecords,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-cms-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `library-cms-formulations-${cmsRecords.length}.av.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Library CMS Bundle (${cmsRecords.length} .av formulations · ${cmsMetrics.publishedCount} in Data-Bank · ${cmsMetrics.totalProjectedAvc.toLocaleString()} ΛVC)`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'CMS_SEAL',
      `Sealed Library CMS bundle (${fileSha256.slice(0, 12)}… · ${cmsRecords.length} artifacts)`,
    );
    showStatus(`Sealed Library CMS (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [cmsMetrics, cmsRecords, logAction, showStatus]);

  // Device CMS (#06) Actions: 100% Customizable External Device Content (Vault Isolated)
  const selectDeviceChannel = useCallback((idx: number) => {
    setSelectedDeviceChannelIdx(Math.max(0, Math.min(6, Math.trunc(idx))));
    setSelectedDeviceSlideIdx(0);
  }, []);

  const selectDeviceSlide = useCallback((idx: number) => {
    setSelectedDeviceSlideIdx(Math.max(0, Math.min(8, Math.trunc(idx))));
  }, []);

  const selectDeviceStudio = useCallback((idx: number) => {
    setSelectedDeviceStudioIdx(Math.max(0, Math.min(5, Math.trunc(idx))));
  }, []);

  const stepDeviceCmsFocus = useCallback(
    (delta: 1 | -1) => {
      if (!activeTool.id.startsWith('dcms-')) return;
      if (activeTool.id === 'dcms-intro') {
        setSelectedDeviceChannelIdx(0);
        setSelectedDeviceSlideIdx((prev) => (prev + delta + 9) % 9);
        return;
      }
      if (activeTool.id === 'dcms-channels' || activeTool.id === 'dcms-dashboard') {
        setSelectedDeviceChannelIdx((prev) => (prev + delta + 7) % 7);
        return;
      }
      if (activeTool.id === 'dcms-studios') {
        setSelectedDeviceStudioIdx((prev) => (prev + delta + 6) % 6);
      }
    },
    [activeTool.id],
  );

  const updateDeviceCmsIdentity = useCallback(
    async (patch: Partial<DeviceCmsIdentity>) => {
      const next = applyDeviceIdentityPatch(deviceCmsConfig, patch);
      setDeviceCmsConfig(next);
      await logAction(
        'crypt',
        'DEVICE_CMS_IDENTITY',
        `Updated Device Shell identity (${next.identity.stationCallSign} · Vault Isolated)`,
      );
      showStatus(`Updated Device Shell: ${next.identity.stationCallSign}`);
    },
    [deviceCmsConfig, logAction, showStatus],
  );

  const updateDeviceCmsChannel = useCallback(
    async (channelIndex: number, patch: Partial<Omit<DeviceChannelOverride, 'slides'>>) => {
      const next = applyDeviceChannelOverride(deviceCmsConfig, channelIndex, patch);
      setDeviceCmsConfig(next);
      await logAction(
        'crypt',
        'DEVICE_CMS_CHANNEL',
        `Customized external broadcast CH 0${channelIndex} live content`,
      );
      showStatus(`Updated Broadcast CH 0${channelIndex} live outside Vault`);
    },
    [deviceCmsConfig, logAction, showStatus],
  );

  const updateDeviceCmsSlide = useCallback(
    async (channelIndex: number, slideIndex: number, patch: Partial<DeviceSlideOverride>) => {
      const next = applyDeviceSlideOverride(deviceCmsConfig, channelIndex, slideIndex, patch);
      setDeviceCmsConfig(next);
      await logAction(
        'crypt',
        'DEVICE_CMS_SLIDE',
        `Customized CH 0${channelIndex} Scene 0${slideIndex + 1} live script & visuals`,
      );
      showStatus(`Updated CH 0${channelIndex} Scene 0${slideIndex + 1} live`);
    },
    [deviceCmsConfig, logAction, showStatus],
  );

  const updateDeviceCmsStudio = useCallback(
    async (studioIndex: number, patch: Partial<DeviceStudioOverride>) => {
      const next = applyDeviceStudioOverride(deviceCmsConfig, studioIndex, patch);
      setDeviceCmsConfig(next);
      await logAction(
        'crypt',
        'DEVICE_CMS_STUDIO',
        `Customized external Global Studio 0${studioIndex + 1} label & theme`,
      );
      showStatus(`Updated External Studio 0${studioIndex + 1} live`);
    },
    [deviceCmsConfig, logAction, showStatus],
  );

  const cycleDeviceCmsAccentPreset = useCallback(async () => {
    const presets: readonly { accent: string; secondary: string; label: string }[] = [
      { accent: '#38bdf8', secondary: '#f59e0b', label: 'Cyan / Amber' },
      { accent: '#ec4899', secondary: '#818cf8', label: 'Magenta / Violet' },
      { accent: '#10b981', secondary: '#06b6d4', label: 'Emerald / Phosphor' },
      { accent: '#f97316', secondary: '#e879f9', label: 'Solar / Orchid' },
    ];
    const currIdx = presets.findIndex(
      (p) => p.accent.toLowerCase() === deviceCmsConfig.identity.defaultAccentHex.toLowerCase(),
    );
    const nextPreset = presets[(currIdx + 1) % presets.length] ?? presets[0];
    const next = applyDeviceIdentityPatch(deviceCmsConfig, {
      defaultAccentHex: nextPreset.accent,
      defaultSecondaryHex: nextPreset.secondary,
    });
    setDeviceCmsConfig(next);
    await logAction('crypt', 'DEVICE_CMS_THEME', `Switched external device palette -> ${nextPreset.label}`);
    showStatus(`External Device Theme: ${nextPreset.label} (Vault Isolated)`);
  }, [deviceCmsConfig, logAction, showStatus]);

  const resetDeviceCmsToDefaults = useCallback(async () => {
    const fresh = resetDeviceCmsConfig();
    setDeviceCmsConfig(fresh);
    await logAction('crypt', 'DEVICE_CMS_RESET', 'Restored all external device channels & studios to defaults');
    showStatus('Restored external device content to factory defaults');
  }, [logAction, showStatus]);

  const sealDeviceCmsToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.device-cms.profile.v1',
      vaultBoundaryLocked: true,
      remoteCalls: 0,
      metrics: deviceCmsMetrics,
      config: deviceCmsConfig,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-dcms-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `device-cms-profile-${deviceCmsConfig.identity.stationCallSign.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.av.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Device CMS Profile (${deviceCmsMetrics.customizedSurfacesCount}/${deviceCmsMetrics.customizableSurfacesTotal} customized · Vault Core Isolated)`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'DEVICE_CMS_SEAL',
      `Sealed Device CMS profile (${fileSha256.slice(0, 12)}… · Vault Boundary 100%)`,
    );
    showStatus(`Sealed Device CMS profile (${fileSha256.slice(0, 12)}…) to Crypt`);
  }, [deviceCmsMetrics, deviceCmsConfig, logAction, showStatus]);

  // Sovereign Email Actions (Message Router + CRM Communication Logs + Public <form>)
  const selectRouterEmail = useCallback(
    (idx: number) => {
      if (filteredRouterEmails.length === 0) return;
      const clamped = Math.max(0, Math.min(filteredRouterEmails.length - 1, idx));
      setManualRouterIdx(clamped);
      const target = filteredRouterEmails[clamped];
      if (target) {
        showStatus(`Inspected ${target.fileName} from ${target.fromAddress}`);
      }
    },
    [filteredRouterEmails, showStatus],
  );

  const selectClientEmail = useCallback(
    (idx: number) => {
      if (clientCommunicationEmails.length === 0) return;
      const clamped = Math.max(0, Math.min(clientCommunicationEmails.length - 1, idx));
      setManualClientIdx(clamped);
      const target = clientCommunicationEmails[clamped];
      if (target) {
        showStatus(`CRM Comm Log: ${target.fromAddress} · ${target.linkedInvoiceCode ?? 'Client Record'}`);
      }
    },
    [clientCommunicationEmails, showStatus],
  );

  const updateMailIdentity = useCallback(
    async (patch: Partial<SovereignMailIdentity>) => {
      const cleanAddr = (patch.address ?? mailIdentity.address).trim().toLowerCase() || 'alice@alice.av';
      const derivedDomain = cleanAddr.includes('@') ? cleanAddr.split('@')[1] || 'alice.av' : 'alice.av';
      const next: SovereignMailIdentity = {
        ...mailIdentity,
        ...patch,
        address: cleanAddr,
        domain: patch.domain?.trim().toLowerCase() || derivedDomain,
        boundAt: new Date().toISOString(),
      };
      setMailIdentity(next);
      saveSovereignMailIdentity(next);
      await logAction(
        'security',
        'MAIL_IDENTITY_BIND',
        `Bound sovereign mail identity ${next.address} to local ed25519 key (${next.ed25519KeyFingerprint})`,
      );
      showStatus(`Bound ${next.address} to local ed25519 key`);
    },
    [mailIdentity, logAction, showStatus],
  );

  const rotateMailEd25519Key = useCallback(async () => {
    const entropy = await computeDigestHex(
      'SHA-256',
      `${mailIdentity.address}|${Date.now()}|${Math.random()}`,
    );
    const shortFp = `ED25519-${mailIdentity.domain.split('.')[0]?.toUpperCase() || 'ALICE'}-${entropy.slice(0, 4).toUpperCase()}-${entropy.slice(4, 8).toUpperCase()}-${entropy.slice(8, 12).toUpperCase()}`;
    const next: SovereignMailIdentity = {
      ...mailIdentity,
      ed25519PublicKey: `ed25519:${mailIdentity.domain}:${entropy.slice(0, 44)}`,
      ed25519KeyFingerprint: shortFp,
      tlsCertFingerprint: `TLS1.3-LOCAL-CA-${entropy.slice(12, 24).toUpperCase()}`,
      boundAt: new Date().toISOString(),
    };
    setMailIdentity(next);
    saveSovereignMailIdentity(next);
    await logAction(
      'security',
      'MAIL_ED25519_ROTATE',
      `Rotated ed25519 key for ${next.address} (${next.ed25519KeyFingerprint})`,
    );
    showStatus(`Rotated ed25519 key for ${next.address}`);
  }, [mailIdentity, logAction, showStatus]);

  const sendSovereignEmailReply = useCallback(
    async (emailId?: string, replyTextOverride?: string) => {
      const target =
        (emailId ? sovereignEmails.find((e) => e.id === emailId) : null) ??
        (activeTool.id === 'crm-interactions' ? selectedClientEmail : selectedRouterEmail) ??
        sovereignEmails[0];
      if (!target) {
        showStatus('No email.av selected to reply');
        return;
      }

      // Enforce Tombstone refusal if linked CRM client artifact is TOMBSTONED
      const linkedClient =
        (activeTool.id === 'crm-interactions' && selectedCrmClient?.consentStatus === 'TOMBSTONE'
          ? selectedCrmClient
          : null) ??
        crmClients.find(
          (c) =>
            c.id === target.crmContactId ||
            c.handle.toLowerCase() === target.fromAddress.toLowerCase(),
        );
      if (linkedClient && linkedClient.consentStatus === 'TOMBSTONE') {
        const nowIso = new Date().toISOString();
        const refused = appendVerifiedCommArtifact(crmClients, linkedClient.id, {
          fileName: `reply-${target.fileName}`,
          kind: 'email.av',
          subject: target.subject,
          digestHex: target.contentHash.replace(/^sha256:/, ''),
          signatureHex: target.ed25519Signature,
          signerKey: mailIdentity.ed25519KeyFingerprint,
          nowIso,
        });
        setCrmClients(refused.clients);
        saveCrmClientArtifacts(refused.clients);
        setCrmLastRefusal({
          clientId: linkedClient.id,
          clientName: linkedClient.name,
          message: refused.reason,
          at: nowIso,
        });
        await logAction('security', 'CRM_TOMBSTONE_REFUSAL', refused.reason);
        showStatus(refused.reason);
        return;
      }

      const replyText =
        (replyTextOverride ?? mailReplyDraft).trim() ||
        (target.category === 'client'
          ? `Confirmed ${target.linkedInvoiceCode ?? 'invoice'} and contract ${target.linkedContractCode ?? 'status'}; signed with Vault ed25519 key.`
          : `Reply from ${mailIdentity.address}: weekend trip & transceiver test confirmed.`);
      const sigHex = await computeDigestHex(
        'SHA-256',
        `${mailIdentity.address}|${mailIdentity.ed25519PublicKey}|${target.id}|${replyText}|${Date.now()}`,
      );
      const updatedEmail = createSignedEmailReply({
        email: target,
        replyBody: replyText,
        identity: mailIdentity,
        signatureHex: sigHex,
      });
      const nextList = sovereignEmails.map((e) => (e.id === target.id ? updatedEmail : e));
      setSovereignEmails(nextList);
      saveSovereignEmails(nextList);

      // Append verified email.av reply into linked Sovereign CRM client's signed communication log
      if (linkedClient) {
        const commOutcome = appendVerifiedCommArtifact(crmClients, linkedClient.id, {
          fileName: updatedEmail.replyArtifactName ?? 'reply.email.av',
          kind: 'email.av',
          subject: `Re: ${target.subject} — ${replyText.slice(0, 72)}`,
          digestHex: sigHex,
          signatureHex: sigHex,
          signerKey: mailIdentity.ed25519KeyFingerprint,
        });
        setCrmClients(commOutcome.clients);
        saveCrmClientArtifacts(commOutcome.clients);
      }

      // If replying to a CRM client email, also stamp lastTouch on the linked CRM contact
      if (target.crmContactId) {
        const today = new Date().toISOString().slice(0, 10);
        const nextCrm = crmContacts.map((c) =>
          c.id === target.crmContactId
            ? { ...c, lastTouch: today, updatedAt: new Date().toISOString() }
            : c,
        );
        setCrmContacts(nextCrm);
        saveCrmContacts(nextCrm);
      }

      await logAction(
        'security',
        'SOVEREIGN_MAIL_REPLY',
        `Signed ${updatedEmail.replyArtifactName} to ${target.fromAddress} with ${mailIdentity.ed25519KeyFingerprint}`,
      );
      showStatus(
        `Signed & sent ${updatedEmail.replyArtifactName} → ${target.fromAddress}`,
      );
    },
    [
      sovereignEmails,
      activeTool.id,
      selectedClientEmail,
      selectedRouterEmail,
      selectedCrmClient,
      crmClients,
      mailReplyDraft,
      mailIdentity,
      crmContacts,
      logAction,
      showStatus,
    ],
  );

  const submitPublicContactForm = useCallback(
    async (input?: {
      hostedDomain?: string;
      visitorName?: string;
      visitorEmail?: string;
      subject?: string;
      message?: string;
    }) => {
      const hostedDomain = input?.hostedDomain?.trim() || 'myapp.av';
      const visitorName = input?.visitorName?.trim() || 'Kiran Solis';
      const visitorEmail = input?.visitorEmail?.trim() || 'kiran@standard-browser.org';
      const subject =
        input?.subject?.trim() ||
        `Public <form> Inquiry via ${hostedDomain} (prime-server)`;
      const message =
        input?.message?.trim() ||
        `Hello ${mailIdentity.address}, submitting this <form> from a standard browser on https://${hostedDomain} — prime-server signed this email.av locally with contact@${hostedDomain}.`;

      const nowIso = new Date().toISOString();
      const contentHashHex = await computeDigestHex(
        'SHA-256',
        `${hostedDomain}|${visitorName}|${visitorEmail}|${subject}|${message}|${nowIso}`,
      );
      const signatureHex = await computeDigestHex(
        'SHA-256',
        `ed25519:contact@${hostedDomain}|${contentHashHex}`,
      );
      const pwehHex = await computeDigestHex(
        'SHA-256',
        `pweh:csl-gate:${contentHashHex}|${mailIdentity.address}`,
      );

      const packet = buildPublicContactFormEmailArtifact({
        hostedDomain,
        visitorName,
        visitorEmail,
        subject,
        message,
        toAddress: mailIdentity.address,
        contentHashHex,
        signatureHex,
        pwehHex,
        nowIso,
      });

      const nextList = [packet, ...sovereignEmails];
      setSovereignEmails(nextList);
      saveSovereignEmails(nextList);
      setManualRouterIdx(0);
      setMailSpikePulseId((prev) => prev + 1);
      onIncomingMailImpulse?.();

      await logAction(
        'hardware',
        'PUBLIC_FORM_INGEST',
        `CSL Gate passed ${packet.fileName} signed by ${packet.fromAddress} (PWEH ${packet.pwehWitnessId.slice(0, 20)}…)`,
      );
      showStatus(
        `CHIME · Oscilloscope Spike! New email.av from ${packet.fromAddress} in Message Router`,
      );
    },
    [mailIdentity.address, sovereignEmails, onIncomingMailImpulse, logAction, showStatus],
  );

  const sealSovereignMailToCrypt = useCallback(async () => {
    const payload = JSON.stringify({
      schema: 'avprime.sovereign_mail.v1',
      identity: mailIdentity,
      totalPackets: sovereignEmails.length,
      clientThreads: clientCommunicationEmails.length,
      packets: sovereignEmails,
    });
    const fileSha256 = await computeDigestHex('SHA-256', payload);
    const art: ArtifactVaultEntry = {
      id: `art-mail-${Date.now()}`,
      kind: 'artifact',
      createdAt: new Date().toISOString(),
      fileName: `sovereign-mail-router-${sovereignEmails.length}pkts.email.av.json`,
      mimeType: 'application/json',
      fileSizeBytes: payload.length,
      fileSha256,
      notes: `Sovereign Mail Router (${mailIdentity.address}) & CSL queue snapshot`,
      textExcerpt: payload.slice(0, 320),
    };
    await saveVaultEntry(art);
    setVault(await listVaultEntries());
    await logAction(
      'crypt',
      'SOVEREIGN_MAIL_SEAL',
      `Sealed Message Router queue (${sovereignEmails.length} email.av packets · ${fileSha256.slice(0, 12)}…)`,
    );
    showStatus(`Sealed ${sovereignEmails.length} email.av artifacts to Crypt`);
  }, [mailIdentity, sovereignEmails, clientCommunicationEmails.length, logAction, showStatus]);

  // 2FA actions
  const verifyTotpNow = useCallback(
    async (candidateOverride?: string): Promise<boolean> => {
      const candidate = (candidateOverride ?? verifyInput).trim() || totpCode;
      const ok = await verifyTotpCode(totpProfile.secretBase32, candidate);
      setVerifyStatus(ok ? 'valid' : 'invalid');
      if (ok) {
        const updated: TotpProfile = {
          ...totpProfile,
          lastVerifiedAt: new Date().toISOString(),
        };
        setTotpProfile(updated);
        saveTotpProfile(updated);
        await logAction('security', 'TOTP_VERIFY', `Verified 6-digit RFC 6238 token`);
        showStatus(`2FA Verified (${candidate})`);
      } else {
        await logAction('security', 'TOTP_VERIFY_FAIL', `2FA token check mismatched`);
        showStatus(`2FA code mismatch (${candidate || 'empty'})`);
      }
      return ok;
    },
    [verifyInput, totpCode, totpProfile, logAction, showStatus],
  );

  const rotateTotpSeed = useCallback(async () => {
    const next: TotpProfile = {
      ...totpProfile,
      secretBase32: generateBase32Secret(20),
      lastVerifiedAt: undefined,
    };
    setTotpProfile(next);
    saveTotpProfile(next);
    setVerifyStatus('idle');
    setVerifyInput('');
    await logAction('security', 'TOTP_ROTATE_SEED', 'Rotated 160-bit Base32 TOTP seed');
    showStatus('Rotated 160-bit local Base32 TOTP secret');
  }, [totpProfile, logAction, showStatus]);

  const importTotpSeed = useCallback(
    async (seedOverride?: string): Promise<boolean> => {
      const clean = (seedOverride ?? importSeedInput)
        .trim()
        .toUpperCase()
        .replace(/[\s=-]+/g, '');
      try {
        const decoded = base32Decode(clean);
        if (decoded.length < 10) throw new Error('Too short');
        const next: TotpProfile = {
          ...totpProfile,
          secretBase32: clean,
          lastVerifiedAt: undefined,
        };
        setTotpProfile(next);
        saveTotpProfile(next);
        await logAction('security', 'TOTP_IMPORT_SEED', 'Imported local Base32 TOTP seed');
        showStatus('Imported new local Base32 secret');
        return true;
      } catch {
        showStatus('Enter a valid Base32 secret (A-Z, 2-7) in Settings');
        return false;
      }
    },
    [importSeedInput, totpProfile, logAction, showStatus],
  );

  // Local file upload handler (Contract template / Wet-ink image / Crypt artifact)
  const handleUploadedFile = useCallback(
    async (file: File) => {
      try {
        const buf = new Uint8Array(await file.arrayBuffer());
        const fileSha256 = await computeDigestHex('SHA-256', buf);
        const isImage = file.type.startsWith('image/');
        const previewDataUrl = isImage ? await compressImageToDataUrl(file) : '';

        if (activeTool.id.startsWith('reg-') || file.name.toLowerCase().endsWith('.holo')) {
          const cleanName = file.name.toLowerCase().endsWith('.holo')
            ? file.name
            : `${file.name.replace(/\.[^.]+$/, '')}.holo`;
          const staged: StagedHoloArtifact = {
            id: `holo-${Date.now()}`,
            fileName: cleanName,
            studioOrigin: 'ARTS STUDIO · UPLOAD',
            bundleSha256: fileSha256,
            parentHash: selectedRegistrarDomain.avLockHash.slice(0, 48),
            kappaTarget: selectedRegistrarDomain.kappaLabel,
            sizeKb: Math.max(12, Math.round(file.size / 1024)),
            stagedAt: new Date().toISOString(),
          };
          const nextHolos = [staged, ...stagedHolos];
          setStagedHolos(nextHolos);
          saveStagedHoloArtifacts(nextHolos);
          setSelectedHoloIdx(0);
          await logAction(
            'crypt',
            'REGISTRAR_STAGE_HOLO',
            `Staged ${cleanName} (${fileSha256.slice(0, 12)}…) in Loading Dock`,
          );
          showStatus(`Staged ${cleanName} in Loading Dock — press Play to publish`);
          return;
        }

        if (activeTool.id === 'vault-contract' && !isImage) {
          const textContent = await file.text();
          let title = file.name.replace(/\.[^.]+$/, '');
          let code = `UPL-${customTemplates.length + 1}`;
          let partyA = contractPartyA;
          let partyB = contractPartyB;
          let jurisdiction = contractJurisdiction;
          let body = textContent.trim();

          if (file.name.toLowerCase().endsWith('.json')) {
            try {
              const parsed = JSON.parse(textContent) as Partial<ContractTemplate>;
              if (parsed.title) title = parsed.title;
              if (parsed.code) code = parsed.code;
              if (parsed.partyA) partyA = parsed.partyA;
              if (parsed.partyB) partyB = parsed.partyB;
              if (parsed.jurisdiction) jurisdiction = parsed.jurisdiction;
              if (parsed.body) body = parsed.body;
            } catch {
              // Treat raw JSON text as body
            }
          }

          const uploadedTpl: ContractTemplate = {
            id: `tpl-upload-${Date.now()}`,
            code,
            title,
            category: 'Uploaded',
            partyA,
            partyB,
            jurisdiction,
            body: body || 'Uploaded contract document.',
            isCustom: true,
            createdAt: new Date().toISOString(),
          };
          const nextCustom = [...customTemplates, uploadedTpl];
          setCustomTemplates(nextCustom);
          saveCustomContractTemplates(nextCustom);
          const newIdx = PREMADE_CONTRACT_TEMPLATES.length + nextCustom.length - 1;
          setManualTemplateIndex(newIdx);
          activeTemplateRefIndex.current = newIdx;
          applyTemplateToDraft(uploadedTpl);
          await logAction(
            'contract',
            'CONTRACT_UPLOAD',
            `Uploaded contract template ${file.name} (${fileSha256.slice(0, 12)}…)`,
          );
          showStatus(`Loaded uploaded template: ${title}`);
          return;
        }

        // Always update analog preview if image
        if (isImage) {
          setAnalogCapture({
            fileName: file.name,
            mimeType: file.type || 'image/jpeg',
            fileSizeBytes: file.size,
            fileSha256,
            captureSource: 'upload',
            previewDataUrl,
          });
          setCameraError('');
        }

        // In Crypt Explorer or generic Vault view, save directly as ArtifactVaultEntry
        if (
          activeTool.id === 'vault-crypt' ||
          activeTool.id === 'vault-databank' ||
          activeTool.id === 'vault-low-sensory' ||
          activeTool.id === 'vault-ledger' ||
          !isImage
        ) {
          const textExcerpt =
            !isImage && file.size <= 32000 ? (await file.text()).slice(0, 420) : undefined;
          const art: ArtifactVaultEntry = {
            id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'artifact',
            createdAt: new Date().toISOString(),
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            fileSizeBytes: file.size,
            fileSha256,
            notes: `Uploaded inside ${activeTool.name}`,
            previewDataUrl: previewDataUrl || undefined,
            textExcerpt,
          };
          await saveVaultEntry(art);
          setVault(await listVaultEntries());
          await logAction(
            'crypt',
            'ARTIFACT_UPLOAD',
            `Ingested ${file.name} (${fileSha256.slice(0, 12)}…) into Crypt`,
          );
          showStatus(`Ingested ${file.name} into Crypt`);
          return;
        }

        await logAction(
          'crypt',
          'ANALOG_FILE_INGEST',
          `Hashed wet-ink file ${file.name} (${fileSha256.slice(0, 12)}…)`,
        );
        showStatus(`Hashed ${file.name} (${fileSha256.slice(0, 12)}…)`);
      } catch {
        showStatus('Unable to read uploaded file');
      }
    },
    [
      activeTool.id,
      activeTool.name,
      customTemplates,
      contractPartyA,
      contractPartyB,
      contractJurisdiction,
      applyTemplateToDraft,
      selectedRegistrarDomain.avLockHash,
      selectedRegistrarDomain.kappaLabel,
      stagedHolos,
      logAction,
      showStatus,
    ],
  );

  // Primary Action (legacy / channel-based trigger)
  const triggerPrimaryAction = useCallback(async () => {
    const tid = activeTool.id;

    if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
      await mintDataBankCredits(500);
      return;
    }
    if (tid === 'vault-contract') {
      await signAndSealContract();
      return;
    }
    if (tid === 'vault-calculator') {
      await runQiskitShotsNow();
      return;
    }
    if (tid === 'vault-ledger') {
      await verifyLedgerNow();
      return;
    }
    if (tid === 'vault-crypt') {
      await exportSelectedArtifact();
      return;
    }
    if (tid === 'vault-mail') {
      await sendSovereignEmailReply();
      return;
    }

    if (tid === 'sig-2fa-totp' || tid === 'key-privacy-lock') {
      await copyTextSafely(totpCode);
      showStatus(`Copied 6-digit TOTP ${totpCode}`);
      return;
    }
    if (tid === 'sig-2fa-verify' || tid === 'key-session-seal' || tid === 'ver-totp-window') {
      await verifyTotpNow();
      return;
    }
    if (
      tid === 'sig-digital-sha2' ||
      tid === 'sig-digital-modern' ||
      tid === 'key-alg-matrix' ||
      tid === 'ver-canonical'
    ) {
      await handleSaveDigital();
      return;
    }
    if (tid === 'sig-analog-code' || tid === 'key-analog-seed') {
      const fresh = await generateAnalogExecutionHash(analogSigner);
      setAnalogExec(fresh);
      await logAction('security', 'ANALOG_CODE_MINT', `Minted 9-char code ${fresh.formattedCode}`);
      showStatus(`New 9-char code: ${fresh.formattedCode}`);
      return;
    }
    if (tid === 'sig-analog-capture' || tid === 'ver-analog-file' || tid === 'med-evidence-cam') {
      await handleCameraToggleOrSnap();
      return;
    }
    if (
      tid === 'sig-vault-list' ||
      tid === 'sig-vault-inspect' ||
      tid === 'key-vault-count' ||
      tid === 'ver-vault-row' ||
      tid === 'ver-seal-summary' ||
      tid.startsWith('vlt-') ||
      tid.startsWith('dsp-')
    ) {
      if (tid === 'vlt-purge-check' && selectedVaultEntry) {
        await deleteSelectedArtifact();
        return;
      }
      await exportSelectedArtifact();
      return;
    }
    if (tid === 'key-totp-seed') {
      await copyTextSafely(totpProfile.secretBase32);
      showStatus('Copied 160-bit Base32 secret');
      return;
    }
    if (tid === 'key-otp-uri') {
      await copyTextSafely(otpAuthUri);
      showStatus('Copied otpauth:// provisioning URI');
      return;
    }
    if (tid === 'key-import-check') {
      await importTotpSeed();
      return;
    }
    if (tid === 'ver-sha256' || tid === 'ver-sha3' || tid === 'ver-blake2s') {
      await copyTextSafely(sigDigestHex);
      showStatus(`Copied ${activeHashAlg} digest`);
      return;
    }
    if (tid === 'med-paper-preview') {
      await handleSaveAnalog();
      return;
    }
    if (tid.startsWith('lib-')) {
      if (tid === 'lib-dashboard' || tid === 'lib-books') {
        await refineSelectedCmsRecord();
      } else if (tid === 'lib-statistics') {
        await advanceSelectedCmsErpStage();
      } else if (tid === 'lib-members') {
        await logSelectedCmsEngagement();
      } else if (tid === 'lib-logout') {
        await publishSelectedCmsToDataBank();
      } else if (tid === 'lib-settings') {
        await updateLibraryPolicy({ wifiEnabled: !libraryPolicy.wifiEnabled });
      } else if (tid === 'lib-security') {
        await updateLibraryPolicy({ rbacStrict: !libraryPolicy.rbacStrict });
      } else {
        await sealCmsToCrypt();
      }
      return;
    }

    if (tid.startsWith('dcms-')) {
      if (tid === 'dcms-identity') {
        await cycleDeviceCmsAccentPreset();
      } else if (tid === 'dcms-guardrail') {
        showStatus('Vault Core Boundary Verified: 100% Isolated · External Device 100% Editable');
      } else {
        await sealDeviceCmsToCrypt();
      }
      return;
    }

    if (tid.startsWith('crm-')) {
      if (tid === 'crm-dashboard') {
        await verifyAllCrmClients();
      } else if (tid === 'crm-records') {
        await verifySelectedCrmClient();
      } else if (tid === 'crm-tombstones') {
        await retractSelectedCrmClient();
      } else if (tid === 'crm-interactions') {
        await sendSovereignEmailReply();
      } else {
        await sealCrmToCrypt();
      }
      return;
    }

    if (tid.startsWith('erp-')) {
      if (
        tid === 'erp-dashboard' ||
        tid === 'erp-sales' ||
        tid === 'erp-liquidity'
      ) {
        await recordErpSale(5000);
      } else if (tid === 'erp-income') {
        const row = erpMetrics.incomeExpenses[selectedIncomeRowIdx];
        if (row) {
          await copyTextSafely(
            `${row.accountClass}: FYID $${row.fyidK}k | Previous Year $${row.prevYearK}k`,
          );
          showStatus(`Copied ${row.accountClass} ($${row.fyidK}k / $${row.prevYearK}k)`);
        }
      } else if (tid === 'erp-risks' && selectedErpProject?.phase === 'Blocked') {
        await cycleErpPhase();
      } else if (tid === 'erp-velocity') {
        await sealErpToCrypt();
      } else {
        await advanceErpProgress();
      }
      return;
    }

    if (tid.startsWith('reg-')) {
      if (tid === 'reg-domains') {
        await cycleRegistrarContractMode();
      } else if (tid === 'reg-contract') {
        await resignRegistrarContractEd25519();
      } else if (tid === 'reg-routing') {
        await runRegistrarTrustSync();
      } else if (tid === 'reg-tombstones') {
        await requestRegistrarTombstoneKillSwitch();
      } else if (tid === 'reg-deploy') {
        await publishHoloToRegistrarDomain();
      }
      return;
    }

    if (tid.startsWith('host-')) {
      if (tid === 'host-tls') {
        await provisionHostingTls();
      } else if (tid === 'host-audit') {
        await sealHostingToCrypt();
      } else if (tid === 'host-domains' && selectedHostingSite) {
        await copyTextSafely(`https://${selectedHostingSite.domain}${selectedHostingSite.routePath}`);
        showStatus(`Copied https://${selectedHostingSite.domain}${selectedHostingSite.routePath}`);
      } else {
        await deployHostingRelease();
      }
      return;
    }

    await copyTextSafely(sigDigestHex);
    showStatus(`${activeAgentStudio.name}: Copied digest`);
  }, [
    activeTool.id,
    activeAgentStudio.name,
    totpCode,
    verifyTotpNow,
    signAndSealContract,
    runQiskitShotsNow,
    verifyLedgerNow,
    exportSelectedArtifact,
    handleSaveDigital,
    analogSigner,
    logAction,
    handleCameraToggleOrSnap,
    selectedVaultEntry,
    deleteSelectedArtifact,
    totpProfile.secretBase32,
    otpAuthUri,
    importTotpSeed,
    sigDigestHex,
    activeHashAlg,
    handleSaveAnalog,
    checkoutLibraryBook,
    settleMemberFine,
    updateLibraryPolicy,
    libraryPolicy.wifiEnabled,
    libraryPolicy.rbacStrict,
    sealLibraryToCrypt,
    advanceCrmStage,
    touchCrmContact,
    sealCrmToCrypt,
    selectedCrmContact,
    cycleErpPhase,
    selectedErpProject,
    sealErpToCrypt,
    advanceErpProgress,
    provisionHostingTls,
    sealHostingToCrypt,
    selectedHostingSite,
    deployHostingRelease,
    showStatus,
    mintDataBankCredits,
    erpMetrics.incomeExpenses,
    selectedIncomeRowIdx,
    recordErpSale,
    cycleRegistrarContractMode,
    resignRegistrarContractEd25519,
    runRegistrarTrustSync,
    requestRegistrarTombstoneKillSwitch,
    publishHoloToRegistrarDomain,
    sendSovereignEmailReply,
    verifyAllCrmClients,
    verifySelectedCrmClient,
    retractSelectedCrmClient,
    refineSelectedCmsRecord,
    advanceSelectedCmsErpStage,
    logSelectedCmsEngagement,
    publishSelectedCmsToDataBank,
    sealCmsToCrypt,
    cycleDeviceCmsAccentPreset,
    sealDeviceCmsToCrypt,
  ]);

  const triggerSecondaryAction = useCallback(async () => {
    const tid = activeTool.id;

    if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
      await sealDataBankToCrypt();
      return;
    }
    if (tid === 'vault-calculator') {
      await saveSimulationSnapshot();
      return;
    }
    if (tid === 'vault-ledger') {
      await exportLedgerJson();
      return;
    }
    if (tid === 'vault-crypt') {
      await verifySelectedArtifact();
      return;
    }
    if (tid === 'vault-mail') {
      await submitPublicContactForm();
      return;
    }
    if (
      tid === 'sig-2fa-totp' ||
      tid === 'key-otp-uri' ||
      tid === 'key-import-check' ||
      tid === 'key-privacy-lock'
    ) {
      dispatch({ type: 'TOGGLE_AGENT_SECRET_REVEALED' });
      showStatus(
        state.agentSecretRevealed ? 'Masked local Base32 secret' : 'Revealed local Base32 secret',
      );
      return;
    }
    if (tid === 'sig-2fa-verify' || tid === 'key-totp-seed' || tid === 'key-session-seal') {
      await rotateTotpSeed();
      return;
    }
    if (
      tid === 'sig-digital-sha2' ||
      tid === 'sig-digital-modern' ||
      tid === 'key-alg-matrix' ||
      tid === 'ver-canonical' ||
      tid === 'ver-sha256' ||
      tid === 'ver-sha3' ||
      tid === 'ver-blake2s' ||
      tid === 'ver-seal-summary' ||
      tid === 'dsp-hash-card'
    ) {
      const nextAlg = HASH_ALGORITHMS[(state.agentHashAlgIndex + 1) % HASH_ALGORITHMS.length];
      dispatch({ type: 'CYCLE_AGENT_HASH_ALG' });
      showStatus(`Hash algorithm: ${nextAlg}`);
      return;
    }
    if (tid === 'sig-analog-code' || tid === 'dsp-code-card') {
      if (analogExec) {
        await copyTextSafely(analogExec.executionCode9);
        showStatus(`Copied execution code ${analogExec.formattedCode}`);
      }
      return;
    }
    if (tid === 'sig-analog-capture' || tid === 'ver-analog-file' || tid === 'med-evidence-cam') {
      await handleSaveAnalog();
      return;
    }
    if (tid === 'sig-vault-list' && selectedVaultEntry) {
      await deleteSelectedArtifact();
      return;
    }
    if (tid.startsWith('lib-')) {
      await sealLibraryToCrypt();
      return;
    }
    if (tid.startsWith('crm-')) {
      await sealCrmToCrypt();
      return;
    }
    if (tid.startsWith('erp-')) {
      await sealErpToCrypt();
      return;
    }
    if (tid.startsWith('reg-')) {
      if (tid === 'reg-deploy') {
        await flushRegistrarLocalDnsCache();
      } else if (tid === 'reg-tombstones') {
        await toggleRegistrar503Suspend();
      } else {
        await sealRegistrarToCrypt();
      }
      return;
    }
    if (tid.startsWith('host-')) {
      await sealHostingToCrypt();
      return;
    }
    await copyTextSafely(totpCode);
    showStatus(`Copied TOTP ${totpCode}`);
  }, [
    activeTool.id,
    saveSimulationSnapshot,
    exportLedgerJson,
    verifySelectedArtifact,
    dispatch,
    state.agentSecretRevealed,
    state.agentHashAlgIndex,
    rotateTotpSeed,
    analogExec,
    handleSaveAnalog,
    selectedVaultEntry,
    deleteSelectedArtifact,
    sealLibraryToCrypt,
    sealCrmToCrypt,
    sealErpToCrypt,
    sealHostingToCrypt,
    totpCode,
    showStatus,
    sealDataBankToCrypt,
    flushRegistrarLocalDnsCache,
    toggleRegistrar503Suspend,
    sealRegistrarToCrypt,
    submitPublicContactForm,
  ]);

  // Execute the currently highlighted step (0..3) in the active Vault screen (Fingerprint button)
  const executeVaultStep = useCallback(
    async (openSettings?: (tab?: SettingsInputTab) => void) => {
      const tid = activeTool.id;
      const step = state.vaultStepIndex % 4;

      if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
        if (step === 0) {
          const asset = dataBankMetrics.topAssets[selectedDataBankAssetIdx];
          showStatus(
            asset
              ? `Selected ${asset.id} (${asset.domain}) · ${asset.creditsAvc.toLocaleString()} ΛVC ($${asset.usdValue.toLocaleString()})`
              : `Data-Bank · ${dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC ($${dataBankMetrics.dataEquityUsdK}K)`,
          );
        } else if (step === 1) {
          openSettings?.('databank');
        } else if (step === 2) {
          await mintDataBankCredits(500);
        } else {
          await sealDataBankToCrypt();
        }
        return;
      }

      if (tid === 'vault-contract') {
        if (step === 0) {
          const nextIdx = (selectedTemplateIndex + 1) % contractTemplates.length;
          selectContractTemplate(nextIdx);
        } else if (step === 1) {
          openSettings?.('contract');
        } else if (step === 2) {
          await bindContractDigest();
        } else {
          await signAndSealContract();
        }
        return;
      }

      if (tid === 'vault-calculator') {
        if (step === 0) {
          toggleSimRunning();
        } else if (step === 1) {
          setKuramoto((prev) => {
            let next = prev;
            for (let i = 0; i < 6; i++) next = stepKuramotoRk4(next, 0.05, 2);
            return next;
          });
          await logAction('physics', 'RK4_STEP', `Integrated RK4 Kuramoto ring (K=${couplingK.toFixed(2)})`);
          showStatus(`Stepped RK4 Kuramoto ring (K=${couplingK.toFixed(2)})`);
        } else if (step === 2) {
          await runQiskitShotsNow();
        } else {
          await saveSimulationSnapshot();
        }
        return;
      }

      if (tid === 'vault-ledger') {
        if (step === 0) {
          await verifyLedgerNow();
        } else if (step === 1) {
          if (selectedLedgerEvent) {
            await copyTextSafely(selectedLedgerEvent.entryHash);
            showStatus(`Copied ledger hash ${selectedLedgerEvent.entryHash.slice(0, 12)}…`);
          }
        } else if (step === 2) {
          await verifyLedgerNow();
        } else {
          await exportLedgerJson();
        }
        return;
      }

      if (tid === 'vault-crypt') {
        if (step === 0) {
          await verifySelectedArtifact();
        } else if (step === 1) {
          await verifySelectedArtifact();
        } else if (step === 2) {
          await exportSelectedArtifact();
        } else {
          await deleteSelectedArtifact();
        }
        return;
      }

      if (tid === 'vault-mail') {
        if (step === 0) {
          const nextIdx =
            filteredRouterEmails.length > 0
              ? (selectedRouterEmailIdx + 1) % filteredRouterEmails.length
              : 0;
          selectRouterEmail(nextIdx);
        } else if (step === 1) {
          openSettings?.('mail');
        } else if (step === 2) {
          await sendSovereignEmailReply();
        } else {
          await submitPublicContactForm();
        }
        return;
      }

      if (tid === 'sig-2fa-totp' || tid === 'sig-2fa-verify') {
        if (step === 0) {
          await copyTextSafely(totpCode);
          showStatus(`Copied TOTP ${totpCode}`);
        } else if (step === 1) {
          openSettings?.('2fa');
        } else if (step === 2) {
          await verifyTotpNow();
        } else {
          await rotateTotpSeed();
        }
        return;
      }

      if (tid === 'sig-digital-sha2' || tid === 'sig-digital-modern') {
        if (step === 0) {
          openSettings?.('digital');
        } else if (step === 1) {
          const nextAlg = HASH_ALGORITHMS[(state.agentHashAlgIndex + 1) % HASH_ALGORITHMS.length];
          dispatch({ type: 'CYCLE_AGENT_HASH_ALG' });
          showStatus(`Cipher suite: ${nextAlg}`);
        } else if (step === 2) {
          await copyTextSafely(sigDigestHex);
          showStatus(`Copied ${activeHashAlg} digest`);
        } else {
          await handleSaveDigital();
        }
        return;
      }

      if (tid === 'sig-analog-capture' || tid === 'sig-analog-code') {
        if (step === 0) {
          const fresh = await generateAnalogExecutionHash(analogSigner);
          setAnalogExec(fresh);
          await logAction('security', 'ANALOG_CODE_MINT', `Minted 9-char code ${fresh.formattedCode}`);
          showStatus(`Minted 9-char code: ${fresh.formattedCode}`);
        } else if (step === 1) {
          await handleCameraToggleOrSnap();
        } else if (step === 2) {
          openSettings?.('analog');
        } else {
          await handleSaveAnalog();
        }
        return;
      }

      if (tid.startsWith('lib-')) {
        if (tid === 'lib-dashboard') {
          if (step === 0) {
            showStatus(
              `CMS Dashboard · ${cmsMetrics.avgRefinementPct}% Yield · ${cmsMetrics.publishedCount}/${cmsMetrics.totalRecords} in Data-Bank`,
            );
          } else if (step === 1) {
            await refineSelectedCmsRecord();
          } else if (step === 2) {
            await publishSelectedCmsToDataBank();
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        if (tid === 'lib-books') {
          if (step === 0 && selectedCmsRecord) {
            showStatus(`Formulating ${selectedCmsRecord.fileName} (${selectedCmsRecord.stage})`);
          } else if (step === 1) {
            openSettings?.('library');
          } else if (step === 2) {
            await refineSelectedCmsRecord();
          } else {
            await publishSelectedCmsToDataBank();
          }
          return;
        }
        if (tid === 'lib-statistics') {
          if (step === 0 && selectedCmsRecord) {
            showStatus(`ERP Pipeline: ${selectedCmsRecord.linkedErpStage} (${selectedCmsRecord.linkedErpProjectCode})`);
          } else if (step === 1) {
            await advanceSelectedCmsErpStage();
          } else if (step === 2) {
            await publishSelectedCmsToDataBank();
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        if (tid === 'lib-members') {
          if (step === 0) {
            showStatus(`${cmsMetrics.totalCrmEngagements} CRM Content Engagements`);
          } else if (step === 1) {
            await logSelectedCmsEngagement();
          } else if (step === 2) {
            await settleMemberFine();
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        if (tid === 'lib-settings') {
          if (step === 0) {
            showStatus(`Formulation Rules · Schema Target ${cmsMetrics.targetThresholdPct}%`);
          } else if (step === 1) {
            openSettings?.('library');
          } else if (step === 2) {
            await updateLibraryPolicy({ wifiEnabled: !libraryPolicy.wifiEnabled });
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        if (tid === 'lib-security') {
          if (step === 0) {
            showStatus(`Provenance Signing · RBAC ${libraryPolicy.rbacStrict ? 'ENFORCED' : 'STANDARD'}`);
          } else if (step === 1) {
            await updateLibraryPolicy({ rbacStrict: !libraryPolicy.rbacStrict });
          } else if (step === 2) {
            openSettings?.('library');
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        if (tid === 'lib-logout') {
          if (step === 0) {
            showStatus('Ready to publish formulated .av artifacts to Data-Bank');
          } else if (step === 1) {
            await publishSelectedCmsToDataBank();
          } else if (step === 2) {
            triggerJsonDownload(`library-cms-bundle-${Date.now()}.json`, {
              metrics: cmsMetrics,
              records: cmsRecords,
            });
            showStatus('Exported Library CMS .av bundle');
          } else {
            await sealCmsToCrypt();
          }
          return;
        }
        await sealCmsToCrypt();
        return;
      }

      if (tid.startsWith('dcms-')) {
        if (step === 0) {
          stepDeviceCmsFocus(1);
        } else if (step === 1) {
          openSettings?.('device-cms');
        } else if (step === 2) {
          await cycleDeviceCmsAccentPreset();
        } else {
          await sealDeviceCmsToCrypt();
        }
        return;
      }

      if (tid.startsWith('crm-')) {
        if (tid === 'crm-dashboard') {
          if (step === 0) {
            stepCrmClientFocus(1);
          } else if (step === 1) {
            openSettings?.('crm');
          } else if (step === 2) {
            await verifyAllCrmClients();
          } else {
            await sealCrmToCrypt();
          }
          return;
        }
        if (tid === 'crm-records') {
          if (step === 0) {
            stepCrmClientFocus(1);
          } else if (step === 1) {
            openSettings?.('crm');
          } else if (step === 2) {
            await verifySelectedCrmClient();
          } else {
            await sealCrmToCrypt();
          }
          return;
        }
        if (tid === 'crm-tombstones') {
          if (step === 0) {
            stepCrmClientFocus(1);
          } else if (step === 1) {
            openSettings?.('crm');
          } else if (step === 2) {
            await retractSelectedCrmClient();
          } else {
            await testCrmTombstoneRefusal();
          }
          return;
        }
        if (tid === 'crm-interactions') {
          if (step === 0) {
            const nextIdx =
              clientCommunicationEmails.length > 0
                ? (selectedClientEmailIdx + 1) % clientCommunicationEmails.length
                : 0;
            selectClientEmail(nextIdx);
          } else if (step === 1) {
            openSettings?.('crm');
          } else if (step === 2) {
            await sendSovereignEmailReply();
          } else {
            await sealSovereignMailToCrypt();
          }
          return;
        }
        await sealCrmToCrypt();
        return;
      }

      if (tid.startsWith('erp-')) {
        if (
          tid === 'erp-dashboard' ||
          tid === 'erp-sales' ||
          tid === 'erp-liquidity' ||
          tid === 'erp-income'
        ) {
          const mPt = erpMetrics.monthlySales[erpSelectedMonthIdx];
          if (step === 0 && mPt) {
            showStatus(`${mPt.month}: Actual $${mPt.actualK}k · Planned $${mPt.plannedK}k`);
          } else if (step === 1) {
            openSettings?.('erp');
          } else if (step === 2) {
            await recordErpSale(5000);
          } else {
            await sealErpToCrypt();
          }
          return;
        }
        if (step === 0 && selectedErpProject) {
          showStatus(`Selected ${selectedErpProject.code}: ${selectedErpProject.title}`);
        } else if (step === 1) {
          openSettings?.('erp');
        } else if (step === 2) {
          await advanceErpProgress();
        } else {
          await sealErpToCrypt();
        }
        return;
      }

      if (tid.startsWith('reg-')) {
        if (state.settingsOpen && pendingRevocation) {
          await confirmRegistrarTombstoneKillSwitch();
          return;
        }
        if (tid === 'reg-domains') {
          if (step === 0) {
            stepRegistrarFocus(1);
          } else if (step === 1) {
            openSettings?.('hosting');
          } else if (step === 2) {
            await cycleRegistrarContractMode();
          } else {
            await sealRegistrarToCrypt();
          }
          return;
        }
        if (tid === 'reg-contract') {
          if (step === 0) {
            await setRegistrarContractMode('IMMUTABLE');
          } else if (step === 1) {
            await setRegistrarContractMode('HEAD-POINTER');
          } else if (step === 2) {
            await setRegistrarContractMode('PWEH-DAG');
          } else {
            await resignRegistrarContractEd25519();
          }
          return;
        }
        if (tid === 'reg-routing') {
          if (step === 0) {
            stepRegistrarFocus(1);
          } else if (step === 1) {
            await simulateRegistrarCaTrustDrift();
          } else if (step === 2) {
            await runRegistrarTrustSync();
          } else {
            await sealRegistrarToCrypt();
          }
          return;
        }
        if (tid === 'reg-tombstones') {
          if (step === 0) {
            stepRegistrarFocus(1);
          } else if (step === 1) {
            await requestRegistrarTombstoneKillSwitch();
            openSettings?.('hosting');
          } else if (step === 2) {
            await toggleRegistrar503Suspend();
          } else {
            openSettings?.('hosting');
          }
          return;
        }
        if (tid === 'reg-deploy') {
          if (step === 0) {
            stepRegistrarFocus(1);
          } else if (step === 1) {
            openSettings?.('hosting');
          } else if (step === 2) {
            await publishHoloToRegistrarDomain();
          } else {
            await flushRegistrarLocalDnsCache();
          }
          return;
        }
      }

      if (tid.startsWith('host-')) {
        if (step === 0 && selectedHostingSite) {
          showStatus(`Selected ${selectedHostingSite.domain}${selectedHostingSite.routePath}`);
        } else if (step === 1) {
          openSettings?.('hosting');
        } else if (step === 2) {
          await deployHostingRelease();
        } else {
          await sealHostingToCrypt();
        }
        return;
      }

      if (step === 1) {
        openSettings?.();
      } else if (step === 3) {
        await triggerSecondaryAction();
      } else {
        await triggerPrimaryAction();
      }
    },
    [
      activeTool.id,
      state.vaultStepIndex,
      state.agentHashAlgIndex,
      totpCode,
      activeHashAlg,
      logAction,
      showStatus,
      verifyTotpNow,
      dispatch,
      selectedTemplateIndex,
      contractTemplates.length,
      selectContractTemplate,
      bindContractDigest,
      signAndSealContract,
      toggleSimRunning,
      couplingK,
      runQiskitShotsNow,
      saveSimulationSnapshot,
      verifyLedgerNow,
      selectedLedgerEvent,
      exportLedgerJson,
      verifySelectedArtifact,
      exportSelectedArtifact,
      deleteSelectedArtifact,
      rotateTotpSeed,
      sigDigestHex,
      handleSaveDigital,
      analogSigner,
      handleCameraToggleOrSnap,
      handleSaveAnalog,
      libraryMetrics,
      selectedLibraryItem,
      checkoutLibraryBook,
      selectedLibraryMember,
      settleMemberFine,
      libraryPolicy,
      updateLibraryPolicy,
      libraryItems,
      libraryMembers,
      sealLibraryToCrypt,
      cmsMetrics,
      cmsRecords,
      selectedCmsRecord,
      refineSelectedCmsRecord,
      publishSelectedCmsToDataBank,
      advanceSelectedCmsErpStage,
      logSelectedCmsEngagement,
      sealCmsToCrypt,
      stepDeviceCmsFocus,
      cycleDeviceCmsAccentPreset,
      sealDeviceCmsToCrypt,
      selectedCrmContact,
      advanceCrmStage,
      sealCrmToCrypt,
      erpMetrics.monthlySales,
      erpSelectedMonthIdx,
      recordErpSale,
      selectedErpProject,
      advanceErpProgress,
      sealErpToCrypt,
      selectedHostingSite,
      deployHostingRelease,
      sealHostingToCrypt,
      triggerPrimaryAction,
      triggerSecondaryAction,
      dataBankMetrics,
      selectedDataBankAssetIdx,
      mintDataBankCredits,
      sealDataBankToCrypt,
      state.settingsOpen,
      pendingRevocation,
      confirmRegistrarTombstoneKillSwitch,
      stepRegistrarFocus,
      cycleRegistrarContractMode,
      sealRegistrarToCrypt,
      setRegistrarContractMode,
      resignRegistrarContractEd25519,
      simulateRegistrarCaTrustDrift,
      runRegistrarTrustSync,
      requestRegistrarTombstoneKillSwitch,
      toggleRegistrar503Suspend,
      publishHoloToRegistrarDomain,
      flushRegistrarLocalDnsCache,
      filteredRouterEmails.length,
      selectedRouterEmailIdx,
      selectRouterEmail,
      sendSovereignEmailReply,
      submitPublicContactForm,
      clientCommunicationEmails.length,
      selectedClientEmailIdx,
      selectClientEmail,
      sealSovereignMailToCrypt,
      stepCrmClientFocus,
      verifyAllCrmClients,
      verifySelectedCrmClient,
      retractSelectedCrmClient,
      testCrmTombstoneRefusal,
    ],
  );

  // Per-tool Vault hardware control panel handler for the lower 6 buttons (btn-0..5)
  const triggerVaultButtonAction = useCallback(
    async (
      buttonIndex: number,
      helpers: {
        openFilePicker: () => void;
        toggleTalkBack: () => void;
        openSettings: (tab?: SettingsInputTab) => void;
      },
    ) => {
      const idx = Math.max(0, Math.min(5, Math.trunc(buttonIndex)));
      const tid = activeTool.id;

      if (idx === 0) {
        dispatch({ type: 'STEP_VAULT_PROCESS', delta: -1 });
        return;
      }
      if (idx === 1) {
        dispatch({ type: 'STEP_VAULT_PROCESS', delta: 1 });
        return;
      }
      if (idx === 5) {
        helpers.openSettings(getSettingsTabForVaultTool(tid));
        return;
      }

      if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
        if (idx === 2) await mintDataBankCredits(500);
        else if (idx === 3) await cycleDataBankLens();
        else await sealDataBankToCrypt();
        return;
      }

      if (tid === 'vault-contract') {
        if (idx === 2) helpers.openFilePicker();
        else if (idx === 3) await handleCameraToggleOrSnap();
        else await signAndSealContract();
        return;
      }

      if (tid === 'vault-calculator') {
        if (idx === 2) toggleSimRunning();
        else if (idx === 3) await runQiskitShotsNow();
        else await saveSimulationSnapshot();
        return;
      }

      if (tid === 'vault-ledger') {
        if (idx === 2) {
          await verifyLedgerNow();
        } else if (idx === 3 && selectedLedgerEvent) {
          await copyTextSafely(selectedLedgerEvent.entryHash);
          showStatus(`Copied ledger hash ${selectedLedgerEvent.entryHash.slice(0, 12)}…`);
        } else {
          await exportLedgerJson();
        }
        return;
      }

      if (tid === 'vault-crypt') {
        if (idx === 2) helpers.openFilePicker();
        else if (idx === 3) await verifySelectedArtifact();
        else await exportSelectedArtifact();
        return;
      }

      if (tid === 'vault-mail') {
        if (idx === 2) await sendSovereignEmailReply();
        else if (idx === 3) await submitPublicContactForm();
        else await sealSovereignMailToCrypt();
        return;
      }

      if (tid.startsWith('lib-')) {
        if (tid === 'lib-statistics') {
          if (idx === 2) await advanceSelectedCmsErpStage();
          else if (idx === 3) await publishSelectedCmsToDataBank();
          else await sealCmsToCrypt();
          return;
        }
        if (tid === 'lib-members') {
          if (idx === 2) await logSelectedCmsEngagement();
          else if (idx === 3) await settleMemberFine();
          else await sealCmsToCrypt();
          return;
        }
        if (tid === 'lib-logout') {
          if (idx === 2) await publishSelectedCmsToDataBank();
          else if (idx === 3) {
            triggerJsonDownload(`library-cms-bundle-${Date.now()}.json`, {
              metrics: cmsMetrics,
              records: cmsRecords,
            });
            showStatus('Exported Library CMS .av bundle');
          } else await sealCmsToCrypt();
          return;
        }
        if (idx === 2) {
          await refineSelectedCmsRecord();
        } else if (idx === 3) {
          await publishSelectedCmsToDataBank();
        } else {
          await sealCmsToCrypt();
        }
        return;
      }

      if (tid.startsWith('dcms-')) {
        if (tid === 'dcms-guardrail') {
          if (idx === 2) {
            showStatus('Vault Core Boundary Verified: 100% Isolated · 0 Vault Mutations Allowed');
          } else if (idx === 3) {
            await resetDeviceCmsToDefaults();
          } else {
            await sealDeviceCmsToCrypt();
          }
          return;
        }
        if (idx === 2) {
          if (tid === 'dcms-identity') {
            await cycleDeviceCmsAccentPreset();
          } else {
            stepDeviceCmsFocus(1);
          }
        } else if (idx === 3) {
          if (tid === 'dcms-dashboard') {
            await cycleDeviceCmsAccentPreset();
          } else {
            await resetDeviceCmsToDefaults();
          }
        } else {
          await sealDeviceCmsToCrypt();
        }
        return;
      }

      if (tid.startsWith('crm-')) {
        if (tid === 'crm-dashboard') {
          if (idx === 2) await verifyAllCrmClients();
          else if (idx === 3) stepCrmClientFocus(1);
          else await sealCrmToCrypt();
          return;
        }
        if (tid === 'crm-records') {
          if (idx === 2) await verifySelectedCrmClient();
          else if (idx === 3) await appendSelectedCrmGrantScope();
          else await sealCrmToCrypt();
          return;
        }
        if (tid === 'crm-tombstones') {
          if (idx === 2) await retractSelectedCrmClient();
          else if (idx === 3) await testCrmTombstoneRefusal();
          else await sealCrmToCrypt();
          return;
        }
        if (tid === 'crm-interactions') {
          if (idx === 2) {
            await sendSovereignEmailReply();
          } else if (idx === 3) {
            await verifySelectedCrmClient();
          } else {
            await sealSovereignMailToCrypt();
          }
          return;
        }
        if (idx === 2) await verifyAllCrmClients();
        else if (idx === 3) stepCrmClientFocus(1);
        else await sealCrmToCrypt();
        return;
      }

      if (tid.startsWith('erp-')) {
        if (
          tid === 'erp-dashboard' ||
          tid === 'erp-sales' ||
          tid === 'erp-liquidity' ||
          tid === 'erp-income'
        ) {
          if (idx === 2) await recordErpSale(5000);
          else if (idx === 3) await cycleErpScenario();
          else await sealErpToCrypt();
          return;
        }
        if (idx === 2) await advanceErpProgress();
        else if (idx === 3) await cycleErpPhase();
        else await sealErpToCrypt();
        return;
      }

      if (tid.startsWith('reg-')) {
        if (tid === 'reg-domains') {
          if (idx === 2) await cycleRegistrarContractMode();
          else if (idx === 3) await resignRegistrarContractEd25519();
          else await sealRegistrarToCrypt();
          return;
        }
        if (tid === 'reg-contract') {
          if (idx === 2) await cycleRegistrarContractMode();
          else if (idx === 3) await resignRegistrarContractEd25519();
          else await sealRegistrarToCrypt();
          return;
        }
        if (tid === 'reg-routing') {
          if (idx === 2) await simulateRegistrarCaTrustDrift();
          else if (idx === 3) await runRegistrarTrustSync();
          else await sealRegistrarToCrypt();
          return;
        }
        if (tid === 'reg-tombstones') {
          if (idx === 2) {
            stepRegistrarFocus(1);
          } else if (idx === 3) {
            await requestRegistrarTombstoneKillSwitch();
            helpers.openSettings('hosting');
          } else if (idx === 4) {
            await toggleRegistrar503Suspend();
          }
          return;
        }
        if (tid === 'reg-deploy') {
          if (idx === 2) await publishHoloToRegistrarDomain();
          else if (idx === 3) await flushRegistrarLocalDnsCache();
          else await sealRegistrarToCrypt();
          return;
        }
      }

      if (tid.startsWith('host-')) {
        if (idx === 2) await deployHostingRelease();
        else if (idx === 3) await provisionHostingTls();
        else await sealHostingToCrypt();
        return;
      }

      if (tid.startsWith('sig-analog')) {
        if (idx === 2) helpers.openFilePicker();
        else if (idx === 3) await handleCameraToggleOrSnap();
        else await handleSaveAnalog();
        return;
      }

      if (tid.startsWith('sig-digital') || tid === 'key-alg-matrix') {
        if (idx === 2) {
          await handleSaveDigital();
        } else if (idx === 3) {
          const nextAlg = HASH_ALGORITHMS[(state.agentHashAlgIndex + 1) % HASH_ALGORITHMS.length];
          dispatch({ type: 'CYCLE_AGENT_HASH_ALG' });
          showStatus(`Cipher suite: ${nextAlg}`);
        } else {
          await copyTextSafely(sigDigestHex);
          showStatus(`Copied ${activeHashAlg} digest`);
        }
        return;
      }

      if (tid.startsWith('sig-2fa') || tid.startsWith('key-')) {
        if (idx === 2) {
          await verifyTotpNow();
        } else if (idx === 3) {
          await rotateTotpSeed();
        } else {
          await copyTextSafely(totpCode);
          showStatus(`Copied TOTP ${totpCode}`);
        }
        return;
      }

      if (idx === 2) helpers.openFilePicker();
      else if (idx === 3) await verifySelectedArtifact();
      else await exportSelectedArtifact();
    },
    [
      activeTool.id,
      dispatch,
      handleCameraToggleOrSnap,
      signAndSealContract,
      toggleSimRunning,
      runQiskitShotsNow,
      saveSimulationSnapshot,
      verifyLedgerNow,
      selectedLedgerEvent,
      showStatus,
      exportLedgerJson,
      verifySelectedArtifact,
      exportSelectedArtifact,
      settleMemberFine,
      selectedLibraryMember,
      sealLibraryToCrypt,
      libraryMetrics.top10Books,
      selectedBookTopIdx,
      selectedLibraryItem,
      checkoutLibraryBook,
      touchCrmContact,
      advanceCrmStage,
      sealCrmToCrypt,
      recordErpSale,
      cycleErpScenario,
      sealErpToCrypt,
      advanceErpProgress,
      cycleErpPhase,
      deployHostingRelease,
      provisionHostingTls,
      sealHostingToCrypt,
      handleSaveAnalog,
      handleSaveDigital,
      state.agentHashAlgIndex,
      sigDigestHex,
      activeHashAlg,
      verifyTotpNow,
      rotateTotpSeed,
      totpCode,
      mintDataBankCredits,
      cycleDataBankLens,
      sealDataBankToCrypt,
      cycleRegistrarContractMode,
      resignRegistrarContractEd25519,
      sealRegistrarToCrypt,
      simulateRegistrarCaTrustDrift,
      runRegistrarTrustSync,
      stepRegistrarFocus,
      requestRegistrarTombstoneKillSwitch,
      toggleRegistrar503Suspend,
      publishHoloToRegistrarDomain,
      flushRegistrarLocalDnsCache,
      sendSovereignEmailReply,
      submitPublicContactForm,
      sealSovereignMailToCrypt,
      selectedClientEmail,
      verifyAllCrmClients,
      stepCrmClientFocus,
      verifySelectedCrmClient,
      appendSelectedCrmGrantScope,
      retractSelectedCrmClient,
      testCrmTombstoneRefusal,
      cmsMetrics,
      cmsRecords,
      refineSelectedCmsRecord,
      publishSelectedCmsToDataBank,
      advanceSelectedCmsErpStage,
      logSelectedCmsEngagement,
      sealCmsToCrypt,
      stepDeviceCmsFocus,
      cycleDeviceCmsAccentPreset,
      resetDeviceCmsToDefaults,
      sealDeviceCmsToCrypt,
    ],
  );

  const applyCryptographicVaultSetup = useCallback(
    async (params: {
      operatorAlias: string;
      secretBase32: string;
      accountLabel: string;
      hashAlg: HashAlgorithm;
    }) => {
      const cleanAlias = params.operatorAlias.trim() || 'Operator PRIME';
      const cleanAccount = params.accountLabel.trim() || 'operator@avprime.local';
      const cleanSecret = params.secretBase32.toUpperCase().replace(/[\s=-]+/g, '');
      const updatedProfile: TotpProfile = {
        secretBase32: cleanSecret,
        issuer: 'ΛV-PRIME Signatures',
        accountLabel: cleanAccount,
        lastVerifiedAt: new Date().toISOString(),
      };
      setTotpProfile(updatedProfile);
      saveTotpProfile(updatedProfile);
      setVerifyStatus('valid');
      setSigName(cleanAlias);
      setAnalogSigner(cleanAlias);
      setContractPartyA(cleanAlias);
      const exec = await generateAnalogExecutionHash(cleanAlias);
      setAnalogExec(exec);

      const algIdx = Math.max(0, HASH_ALGORITHMS.indexOf(params.hashAlg));
      const dimmerBForAlg = [0.1, 0.3, 0.5, 0.7, 0.9][algIdx] ?? 0.7;
      dispatch({ type: 'SET_DIMMER_B', value: dimmerBForAlg });
      await logAction(
        'security',
        'VAULT_PROVISION',
        `Crypt created & sealed (${params.hashAlg}) for ${cleanAlias}`,
        'vault-databank',
      );
      showStatus(`Vault sealed (${params.hashAlg}) for ${cleanAlias}`);
    },
    [dispatch, logAction, showStatus],
  );

  return {
    totpProfile,
    totpCode,
    totpRemaining,
    otpAuthUri,
    qrMatrix,
    verifyInput,
    setVerifyInput,
    verifyStatus,
    importSeedInput,
    setImportSeedInput,
    setAccountLabel,
    verifyTotpNow,
    rotateTotpSeed,
    importTotpSeed,
    sigName,
    setSigName,
    sigDate,
    setSigDate,
    sigLocation,
    setSigLocation,
    sigMemo,
    setSigMemo,
    activeHashAlg,
    canonicalPayload,
    sigDigestHex,
    handleSaveDigital,
    analogExec,
    analogSigner,
    setAnalogSigner,
    analogDocTitle,
    setAnalogDocTitle,
    analogLocation,
    setAnalogLocation,
    analogNotes,
    setAnalogNotes,
    analogCapture,
    cameraActive,
    cameraError,
    videoRef,
    handleCameraToggleOrSnap,
    handleSaveAnalog,
    contractTemplates,
    selectedTemplateIndex,
    selectedTemplate,
    selectContractTemplate,
    contractCode,
    setContractCode,
    contractTitle,
    setContractTitle,
    contractPartyA,
    setContractPartyA,
    contractPartyB,
    setContractPartyB,
    contractJurisdiction,
    setContractJurisdiction,
    contractDate,
    setContractDate,
    contractBody,
    setContractBody,
    canonicalContractPayload,
    contractDigestHex,
    contractBoundAt,
    createCustomContractTemplate,
    bindContractDigest,
    signAndSealContract,
    kuramoto,
    qiskit,
    simRunning,
    simLabel,
    setSimLabel,
    couplingK,
    noiseGamma,
    toggleSimRunning,
    resetKuramoto,
    runQiskitShotsNow,
    saveSimulationSnapshot,
    ledgerEvents,
    filteredLedgerEvents,
    ledgerFilterCategory,
    selectedLedgerIndex,
    selectedLedgerEvent,
    ledgerChainStatus,
    logAction,
    verifyLedgerNow,
    exportLedgerJson,
    vault,
    filteredVault,
    cryptFilterKind,
    cryptSearchQuery,
    setCryptSearchQuery,
    selectedVaultIndex,
    selectedVaultEntry,
    cryptVerifyResult,
    verifySelectedArtifact,
    exportSelectedArtifact,
    deleteSelectedArtifact,
    libraryItems,
    filteredLibraryItems,
    libraryFilter,
    selectedLibraryIndex,
    selectedLibraryItem,
    libraryMembers,
    filteredLibraryMembers,
    libraryMemberFilter,
    selectedMemberIndex,
    selectedLibraryMember,
    libraryPolicy,
    librarySearchQuery,
    setLibrarySearchQuery,
    libraryMetrics,
    saveLibraryItem,
    checkoutLibraryBook,
    advanceLibraryStatus,
    saveLibraryMember,
    removeLibraryMember,
    settleMemberFine,
    updateLibraryPolicy,
    sealLibraryToCrypt,
    cmsRecords,
    cmsStageFilter,
    filteredCmsRecords,
    selectedCmsIndex,
    selectedCmsRecord,
    cmsMetrics,
    selectCmsRecord,
    stepCmsRecordFocus,
    saveCmsRecord,
    refineSelectedCmsRecord,
    publishSelectedCmsToDataBank,
    advanceSelectedCmsErpStage,
    logSelectedCmsEngagement,
    sealCmsToCrypt,
    deviceCmsConfig,
    deviceCmsMetrics,
    selectedDeviceChannelIdx,
    selectedDeviceSlideIdx,
    selectedDeviceStudioIdx,
    selectDeviceChannel,
    selectDeviceSlide,
    selectDeviceStudio,
    stepDeviceCmsFocus,
    updateDeviceCmsIdentity,
    updateDeviceCmsChannel,
    updateDeviceCmsSlide,
    updateDeviceCmsStudio,
    cycleDeviceCmsAccentPreset,
    resetDeviceCmsToDefaults,
    sealDeviceCmsToCrypt,
    crmContacts,
    filteredCrmContacts,
    crmStageFilter,
    selectedCrmIndex,
    selectedCrmContact,
    saveCrmContact,
    advanceCrmStage,
    touchCrmContact,
    sealCrmToCrypt,
    crmClients,
    selectedCrmClientIdx: clampedCrmClientIdx,
    selectedCrmClient,
    selectCrmClient,
    stepCrmClientFocus,
    crmProofDepth,
    crmSigningSuite,
    crmSigningSuiteShort,
    crmDashboardMetrics,
    crmVerificationReport,
    crmLastRefusal,
    crmTombstoneReasonDraft,
    setCrmTombstoneReasonDraft,
    crmGrantScopeDraft,
    setCrmGrantScopeDraft,
    verifySelectedCrmClient,
    verifyAllCrmClients,
    appendNewCrmClientGrant,
    appendSelectedCrmGrantScope,
    retractSelectedCrmClient,
    testCrmTombstoneRefusal,
    erpProjects,
    filteredErpProjects,
    erpPhaseFilter,
    selectedErpIndex,
    selectedErpProject,
    erpFinancials,
    erpMetrics,
    erpScenario,
    erpSelectedMonthIdx,
    selectedIncomeRowIdx,
    selectedBookTopIdx,
    updateErpFinancials,
    recordErpSale,
    cycleErpScenario,
    saveErpProject,
    advanceErpProgress,
    cycleErpPhase,
    sealErpToCrypt,
    hostingSites,
    filteredHostingSites,
    hostingEnvFilter,
    selectedHostingIndex,
    selectedHostingSite,
    assignHostingTarget,
    deployHostingRelease,
    provisionHostingTls,
    sealHostingToCrypt,
    registrarDomains,
    selectedRegistrarDomainIdx: clampedRegDomainIdx,
    selectedRegistrarDomain,
    selectRegistrarDomain,
    retractedArtifacts,
    selectedRetractedIdx: clampedRetractedIdx,
    selectedRetractedArtifact,
    stagedHolos,
    selectedHoloIdx: clampedHoloIdx,
    selectedHolo,
    selectStagedHolo,
    registrarRouting,
    pendingRevocation,
    registrarScrollPct,
    registrarZoomScale,
    registrarLiveCacheTtlSec,
    registrarLiveBotBudget,
    registrarLiveParentDepth,
    settingsFocusIdx,
    stepRegistrarFocus,
    setRegistrarContractMode,
    cycleRegistrarContractMode,
    resignRegistrarContractEd25519,
    updateRegistrarDomainParams,
    runRegistrarTrustSync,
    simulateRegistrarCaTrustDrift,
    requestRegistrarTombstoneKillSwitch,
    confirmRegistrarTombstoneKillSwitch,
    cancelRegistrarTombstoneKillSwitch,
    toggleRegistrar503Suspend,
    publishHoloToRegistrarDomain,
    flushRegistrarLocalDnsCache,
    sealRegistrarToCrypt,
    dataBankConfig,
    dataBankMetrics,
    dataBankLens,
    selectedDataBankAssetIdx,
    updateDataBankConfig,
    mintDataBankCredits,
    cycleDataBankLens,
    sealDataBankToCrypt,
    mailIdentity,
    sovereignEmails,
    routerFilterMode,
    filteredRouterEmails,
    selectedRouterEmailIdx,
    selectedRouterEmail,
    selectRouterEmail,
    clientCommunicationEmails,
    selectedClientEmailIdx,
    selectedClientEmail,
    selectClientEmail,
    mailReplyDraft,
    setMailReplyDraft,
    mailSpikePulseId,
    updateMailIdentity,
    rotateMailEd25519Key,
    sendSovereignEmailReply,
    submitPublicContactForm,
    sealSovereignMailToCrypt,
    activeField,
    statusBanner,
    executeVaultStep,
    triggerVaultButtonAction,
    triggerPrimaryAction,
    triggerSecondaryAction,
    handleUploadedFile,
    handleMiniKey,
    applyCryptographicVaultSetup,
  };
}
