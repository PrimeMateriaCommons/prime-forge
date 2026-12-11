import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  FolderPlus,
  Home,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  HASH_ALGORITHMS,
  base32Decode,
  computeDigestHex,
  generateBase32Secret,
  generateTotpCode,
  getTotpRemainingSeconds,
  type HashAlgorithm,
} from '../signatures/cryptoEngine';
import type {
  ErpPhase,
  HostingEnv,
  HostingTargetKind,
  LibraryCopyType,
  LibraryFormat,
  LibraryMemberRole,
  LibraryMemberStatus,
  LibraryStatus,
} from '../signatures/vaultWorkspaceStore';
import type { AgentStudioController, SettingsInputTab } from '../signatures/useAgentStudio';
import {
  CMS_REFINEMENT_STAGES,
  type CmsContentChannel,
  type CmsContentFormat,
  type CmsRefinementStage,
} from '../signatures/cmsSovereignStore';
import {
  CHANNEL_APP_PRESETS,
  buildLinkedChannelApp,
  type EpubBookRecord,
  type EpubChannelCategory,
  type LinkedChannelApp,
} from '../tv/epubLibraryStore';
import {
  VAULT_DASHBOARD_META,
  resolveDashboardIdFromSettingsTab,
  resolveVaultDashboardId,
  type VaultDashboardId,
} from '../signatures/dashboardThemeStore';
import { getBroadcastChannelDeck } from '../tv/introVideoData';
import type { ScreenRect } from '../tv/tvScene';
import { STUDIOS, type AuthUser, type CryptSetupSeedMode } from '../tv/tvState';
import { VaultDashboardStudioPanel } from './VaultDashboardStudioPanel';

export interface CryptSetupHardwareActions {
  submitPlayEntry: () => void;
  stepInputBoxFocus: (delta: 1 | -1) => void;
  focusOrCycleInputBoxes: () => void;
  rollEntropySeed: () => void;
  toggleRevealSeed: () => void;
}

interface SettingsLoginFlyoutProps {
  rect: ScreenRect | null;
  authUser: AuthUser | null;
  agent: AgentStudioController;
  isAgentMode: boolean;
  cryptSetupOpen: boolean;
  cryptSetupMode: CryptSetupSeedMode;
  settingsInputsActive: boolean;
  selectedAlgIndex: number;
  activeToolId: string;
  requestedTab?: SettingsInputTab | null;
  audioEnabled: boolean;
  talkBackEnabled: boolean;
  cryptActionsRef?: React.MutableRefObject<CryptSetupHardwareActions | null>;
  epubChannels?: readonly EpubChannelCategory[];
  epubImportedBooks?: readonly EpubBookRecord[];
  epubLibraryFocus?: boolean;
  onSetEpubLibraryFocus?: (focused: boolean) => void;
  onImportEpubFile?: (
    file: File,
    options: { channelId: string; customTitle?: string; customAuthor?: string },
  ) => Promise<EpubBookRecord>;
  onCreateEpubChannel?: (params: {
    genreName: string;
    description?: string;
    taxonomyTags?: string[];
    linkedApp?: LinkedChannelApp;
  }) => EpubChannelCategory;
  onLinkAppToEpubChannel?: (
    channelId: string,
    linkedApp: LinkedChannelApp | null,
  ) => void;
  onDeleteImportedEpubBook?: (bookId: string) => void;
  onOpenBookInCrtReader?: (bookId: string) => void;
  onChangeCryptSetupMode: (mode: CryptSetupSeedMode) => void;
  onChangeHashAlgIndex: (index: number) => void;
  onOpenCryptSetup: () => void;
  onProvisionVault: (params: {
    user: AuthUser;
    token: string;
    operatorAlias: string;
    secretBase32: string;
    accountLabel: string;
    hashAlg: HashAlgorithm;
  }) => Promise<void>;
  onSignOut: () => void;
  onOpenAgentStudio: () => void;
  onExitToHome?: () => void;
  onToggleTalkBack: () => void;
  onToggleAudio: () => void;
  onClose: () => void;
}

function shortAlgName(alg: HashAlgorithm): string {
  if (alg === 'BLAKE2s-256') return 'BLAKE2s';
  return alg;
}

function defaultTabForTool(toolId: string): SettingsInputTab {
  if (toolId === 'vault-databank' || toolId === 'vault-low-sensory') return 'databank';
  if (toolId === 'vault-mail') return 'mail';
  if (toolId.startsWith('lib-')) return 'library';
  if (toolId.startsWith('dcms-')) return 'device-cms';
  if (toolId.startsWith('crm-')) return 'crm';
  if (toolId.startsWith('erp-')) return 'erp';
  if (toolId.startsWith('reg-') || toolId.startsWith('host-')) return 'hosting';
  if (toolId === 'vault-contract') return 'contract';
  if (toolId === 'vault-calculator' || toolId === 'vault-crypt' || toolId === 'vault-ledger') {
    return 'sim-crypt';
  }
  if (
    toolId === 'sig-2fa-totp' ||
    toolId === 'sig-2fa-verify' ||
    toolId.startsWith('key-') ||
    toolId === 'ver-totp-window'
  ) {
    return '2fa';
  }
  if (toolId.startsWith('sig-analog') || toolId === 'ver-analog-file' || toolId.startsWith('med-')) {
    return 'analog';
  }
  if (toolId.startsWith('sig-digital') || toolId.startsWith('ver-')) {
    return 'digital';
  }
  return 'databank';
}

export function SettingsLoginFlyout({
  rect,
  authUser,
  agent,
  isAgentMode,
  cryptSetupOpen,
  cryptSetupMode,
  settingsInputsActive,
  selectedAlgIndex,
  activeToolId,
  requestedTab,
  audioEnabled,
  talkBackEnabled,
  cryptActionsRef,
  epubChannels = [],
  epubImportedBooks = [],
  epubLibraryFocus = false,
  onSetEpubLibraryFocus,
  onImportEpubFile,
  onCreateEpubChannel,
  onLinkAppToEpubChannel,
  onDeleteImportedEpubBook,
  onOpenBookInCrtReader,
  onChangeCryptSetupMode,
  onChangeHashAlgIndex,
  onOpenCryptSetup,
  onProvisionVault,
  onSignOut,
  onOpenAgentStudio,
  onExitToHome,
  onToggleTalkBack,
  onToggleAudio,
  onClose,
}: SettingsLoginFlyoutProps) {
  const [reconfiguring, setReconfiguring] = useState<boolean>(false);
  const [epubViewActive, setEpubViewActive] = useState<boolean>(() => Boolean(epubLibraryFocus));
  const [epubTargetChannelId, setEpubTargetChannelId] = useState<string>('ch-personal-library');
  const [epubCustomTitle, setEpubCustomTitle] = useState<string>('');
  const [epubCustomAuthor, setEpubCustomAuthor] = useState<string>('');
  const [epubImporting, setEpubImporting] = useState<boolean>(false);
  const [epubStatusMsg, setEpubStatusMsg] = useState<string>('');
  const [newChannelGenreName, setNewChannelGenreName] = useState<string>('');
  const [newChannelDescription, setNewChannelDescription] = useState<string>('');
  const [newChannelTags, setNewChannelTags] = useState<string>('Custom, EPUB, Reading');
  const [newChannelAppPresetId, setNewChannelAppPresetId] = useState<string>('none');
  const [newChannelCustomAppName, setNewChannelCustomAppName] = useState<string>('');
  const [newChannelCustomAppUrl, setNewChannelCustomAppUrl] = useState<string>('');
  const [linkExistingChannelId, setLinkExistingChannelId] = useState<string>('ch-personal-library');
  const [linkExistingPresetId, setLinkExistingPresetId] = useState<string>('app-pluto-tv');
  const [linkExistingCustomAppName, setLinkExistingCustomAppName] = useState<string>('');
  const [linkExistingCustomAppUrl, setLinkExistingCustomAppUrl] = useState<string>('');
  const epubFileInputRef = useRef<HTMLInputElement | null>(null);
  const [signedInSection, setSignedInSection] = useState<'inputs' | 'studio' | 'vault'>(() =>
    isAgentMode ? 'inputs' : 'vault',
  );
  const [studioDashboardId, setStudioDashboardId] = useState<VaultDashboardId>(() =>
    resolveVaultDashboardId(activeToolId),
  );
  const [inputTab, setInputTab] = useState<SettingsInputTab>(
    () => requestedTab ?? defaultTabForTool(activeToolId),
  );

  const setupMode: CryptSetupSeedMode = cryptSetupMode;
  const normalizedAlgIdx = ((selectedAlgIndex % HASH_ALGORITHMS.length) + HASH_ALGORITHMS.length) % HASH_ALGORITHMS.length;
  const selectedAlg: HashAlgorithm = HASH_ALGORITHMS[normalizedAlgIdx] ?? 'SHA-256';

  const [operatorAlias, setOperatorAlias] = useState<string>(
    () => authUser?.name || 'Operator PRIME',
  );
  const [accountLabel, setAccountLabel] = useState<string>(
    () => agent.totpProfile.accountLabel || 'operator@avprime.local',
  );
  const [secretBase32, setSecretBase32] = useState<string>(
    () => agent.totpProfile.secretBase32 || generateBase32Secret(20),
  );
  const [importSeedRaw, setImportSeedRaw] = useState<string>('');
  const [passphrase, setPassphrase] = useState<string>('');
  const [revealSeed, setRevealSeed] = useState<boolean>(false);
  const [copiedSeed, setCopiedSeed] = useState<boolean>(false);
  const [keyFingerprint, setKeyFingerprint] = useState<string>('');
  const [liveTotp, setLiveTotp] = useState<string>('------');
  const [totpRemaining, setTotpRemaining] = useState<number>(() => getTotpRemainingSeconds());
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [cryptInputFocusIdx, setCryptInputFocusIdx] = useState<number>(0);
  const [toolInputFocusIdx, setToolInputFocusIdx] = useState<number>(0);

  const aliasInputRef = useRef<HTMLInputElement | null>(null);
  const namespaceInputRef = useRef<HTMLInputElement | null>(null);
  const importSeedInputRef = useRef<HTMLInputElement | null>(null);
  const passphraseInputRef = useRef<HTMLInputElement | null>(null);
  const dialogContainerRef = useRef<HTMLElement | null>(null);

  // Library CMS & Librarian Management draft inputs (Formulate, Books, Members, Policy)
  const [libSubTab, setLibSubTab] = useState<'formulate' | 'books' | 'members' | 'policy'>(() =>
    activeToolId === 'lib-members'
      ? 'members'
      : activeToolId === 'lib-settings' || activeToolId === 'lib-security'
        ? 'policy'
        : 'formulate',
  );
  const [cmsEditId, setCmsEditId] = useState<string>('');
  const [cmsTitle, setCmsTitle] = useState<string>('');
  const [cmsChannel, setCmsChannel] = useState<CmsContentChannel>('Protocol Spec');
  const [cmsFormat, setCmsFormat] = useState<CmsContentFormat>('Blueprint .av');
  const [cmsStage, setCmsStage] = useState<CmsRefinementStage>('Raw Intake');
  const [cmsYield, setCmsYield] = useState<number>(1200);
  const [cmsErpCode, setCmsErpCode] = useState<string>('PRJ-01');
  const [cmsFormula, setCmsFormula] = useState<string>('FORMULATE(signal) -> verified_asset.av');
  const [cmsBody, setCmsBody] = useState<string>('');

  // Device CMS (#06) live external device customization drafts (Vault core strictly isolated)
  const [dcmsCallSign, setDcmsCallSign] = useState<string>(
    () => agent.deviceCmsConfig.identity.stationCallSign,
  );
  const [dcmsBanner, setDcmsBanner] = useState<string>(
    () => agent.deviceCmsConfig.identity.workstationBanner,
  );
  const [dcmsTicker, setDcmsTicker] = useState<string>(
    () => agent.deviceCmsConfig.identity.marqueeTicker,
  );
  const [dcmsEpubHeadline, setDcmsEpubHeadline] = useState<string>(
    () => agent.deviceCmsConfig.identity.epubGuideHeadline,
  );
  const [dcmsAccentHex, setDcmsAccentHex] = useState<string>(
    () => agent.deviceCmsConfig.identity.defaultAccentHex,
  );
  const [dcmsSecondaryHex, setDcmsSecondaryHex] = useState<string>(
    () => agent.deviceCmsConfig.identity.defaultSecondaryHex,
  );
  const [dcmsChannelIdx, setDcmsChannelIdx] = useState<number>(0);
  const [dcmsSlideIdx, setDcmsSlideIdx] = useState<number>(0);
  const [dcmsChShortName, setDcmsChShortName] = useState<string>(
    () => getBroadcastChannelDeck(0).shortName,
  );
  const [dcmsChHeaderTitle, setDcmsChHeaderTitle] = useState<string>(
    () => getBroadcastChannelDeck(0).headerTitle,
  );
  const [dcmsChWelcomeTitle, setDcmsChWelcomeTitle] = useState<string>(
    () => getBroadcastChannelDeck(0).welcomeTitle,
  );
  const [dcmsChWelcomeSubtitle, setDcmsChWelcomeSubtitle] = useState<string>(
    () => getBroadcastChannelDeck(0).welcomeSubtitle,
  );
  const [dcmsSlideTitle, setDcmsSlideTitle] = useState<string>(
    () => getBroadcastChannelDeck(0).slides[0]?.title ?? '',
  );
  const [dcmsSlideHeadline, setDcmsSlideHeadline] = useState<string>(
    () => getBroadcastChannelDeck(0).slides[0]?.onScreenText ?? '',
  );
  const [dcmsSlideNarration, setDcmsSlideNarration] = useState<string>(
    () => getBroadcastChannelDeck(0).slides[0]?.narration ?? '',
  );
  const [dcmsSlideAccent, setDcmsSlideAccent] = useState<string>(
    () => getBroadcastChannelDeck(0).slides[0]?.accentHex ?? '#38bdf8',
  );
  const [dcmsStudioIdx, setDcmsStudioIdx] = useState<number>(0);
  const [dcmsStudioName, setDcmsStudioName] = useState<string>(
    () => agent.deviceCmsConfig.studioOverrides[0]?.name ?? STUDIOS[0].name,
  );
  const [dcmsStudioTagline, setDcmsStudioTagline] = useState<string>(
    () => agent.deviceCmsConfig.studioOverrides[0]?.tagline ?? STUDIOS[0].tagline,
  );
  const [dcmsStudioAccent, setDcmsStudioAccent] = useState<string>(
    () => agent.deviceCmsConfig.studioOverrides[0]?.accentHex ?? STUDIOS[0].accentHex,
  );
  const [libEditId, setLibEditId] = useState<string>('');
  const [libTitle, setLibTitle] = useState<string>('');
  const [libAuthor, setLibAuthor] = useState<string>('');
  const [libFormat, setLibFormat] = useState<LibraryFormat>('Book');
  const [libStatus, setLibStatus] = useState<LibraryStatus>('Reference');
  const [libCopyType, setLibCopyType] = useState<LibraryCopyType>('Both');
  const [libTotalCopies, setLibTotalCopies] = useState<number>(6);
  const [libTag, setLibTag] = useState<string>('Systems');
  const [libNotes, setLibNotes] = useState<string>('');

  const [memEditId, setMemEditId] = useState<string>('');
  const [memCode, setMemCode] = useState<string>('LIB-2601');
  const [memName, setMemName] = useState<string>('');
  const [memDept, setMemDept] = useState<string>('Computer Science');
  const [memRole, setMemRole] = useState<LibraryMemberRole>('Student');
  const [memLoans, setMemLoans] = useState<number>(1);
  const [memOverdueDays, setMemOverdueDays] = useState<number>(0);
  const [memFineAmount, setMemFineAmount] = useState<number>(0);
  const [memStatus, setMemStatus] = useState<LibraryMemberStatus>('Active');

  const [polInstitution, setPolInstitution] = useState<string>(() => agent.libraryPolicy.institution);
  const [polLoanDays, setPolLoanDays] = useState<number>(() => agent.libraryPolicy.loanDays);
  const [polDailyFine, setPolDailyFine] = useState<number>(() => agent.libraryPolicy.dailyFineAmount);
  const [polMaxLoans, setPolMaxLoans] = useState<number>(() => agent.libraryPolicy.maxConcurrentLoans);

  // Sovereign CRM .av client grant payload drafts
  const [crmName, setCrmName] = useState<string>('');
  const [crmRole, setCrmRole] = useState<string>('');
  const [crmOrg, setCrmOrg] = useState<string>('');
  const [crmHandle, setCrmHandle] = useState<string>('');
  const [crmConsentScope, setCrmConsentScope] = useState<string>(
    'Sovereign advisory ledger + quarterly signed invoices (ed25519 local-only)',
  );

  // ERP Project draft inputs
  const [erpEditId, setErpEditId] = useState<string>('');
  const [erpCode, setErpCode] = useState<string>('PRJ-05');
  const [erpTitle, setErpTitle] = useState<string>('');
  const [erpOwner, setErpOwner] = useState<string>('Operator PRIME');
  const [erpPhase, setErpPhase] = useState<ErpPhase>('In Progress');
  const [erpProgress, setErpProgress] = useState<number>(25);
  const [erpBudget, setErpBudget] = useState<number>(10000);
  const [erpSpent, setErpSpent] = useState<number>(0);
  const [erpDeadline, setErpDeadline] = useState<string>('2026-07-01');
  const [erpMilestone, setErpMilestone] = useState<string>('');
  const [erpRisk, setErpRisk] = useState<string>('');
  const [erpVendorPo, setErpVendorPo] = useState<string>('PO-2026-NEW');

  // Web Hosting assignment draft inputs
  const [hostSiteId, setHostSiteId] = useState<string>(
    () => agent.selectedHostingSite?.id || agent.hostingSites[0]?.id || 'new',
  );
  const [hostDomain, setHostDomain] = useState<string>(
    () => agent.selectedHostingSite?.domain || 'node.avprime.local',
  );
  const [hostRoute, setHostRoute] = useState<string>(
    () => agent.selectedHostingSite?.routePath || '/',
  );
  const [hostEnv, setHostEnv] = useState<HostingEnv>(
    () => agent.selectedHostingSite?.environment || 'Production',
  );
  const [hostTargetChoice, setHostTargetChoice] = useState<string>('lib:lib-01');

  // Public Contact Form (<form> -> prime-server -> contact@myapp.av) simulator inputs
  const [publicFormDomain, setPublicFormDomain] = useState<string>('myapp.av');
  const [publicFormVisitorName, setPublicFormVisitorName] = useState<string>('Sora Vance');
  const [publicFormVisitorEmail, setPublicFormVisitorEmail] = useState<string>('sora@visitor.av');
  const [publicFormSubject, setPublicFormSubject] = useState<string>(
    'Commission inquiry via myapp.av <form>',
  );
  const [publicFormMessage, setPublicFormMessage] = useState<string>(
    'Submitted from public Arts Studio artifact: requesting a signed .av print release and PWEH provenance certificate.',
  );

  useEffect(() => {
    setEpubViewActive(Boolean(epubLibraryFocus));
  }, [epubLibraryFocus]);

  useEffect(() => {
    if (requestedTab) {
      setSignedInSection('inputs');
      setInputTab(requestedTab);
    } else if (isAgentMode) {
      setSignedInSection('inputs');
      setInputTab(defaultTabForTool(activeToolId));
    }
    setStudioDashboardId(resolveVaultDashboardId(activeToolId));
    if (activeToolId === 'lib-members') setLibSubTab('members');
    else if (activeToolId === 'lib-settings' || activeToolId === 'lib-security') setLibSubTab('policy');
    else if (activeToolId.startsWith('lib-')) setLibSubTab('books');
  }, [requestedTab, isAgentMode, activeToolId]);

  const handleEpubFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportEpubFile) return;
    setEpubImporting(true);
    setEpubStatusMsg('');
    try {
      const imported = await onImportEpubFile(file, {
        channelId: epubTargetChannelId || 'ch-personal-library',
        customTitle: epubCustomTitle.trim() || undefined,
        customAuthor: epubCustomAuthor.trim() || undefined,
      });
      setEpubCustomTitle('');
      setEpubCustomAuthor('');
      setEpubStatusMsg(
        `Imported "${imported.title}" (${imported.epubFileName}, ${imported.chapters.length} ${imported.chapters.length === 1 ? 'chapter' : 'chapters'}) into EPUB Channel Guide.`,
      );
    } catch {
      setEpubStatusMsg('Failed to parse .epub file. Please verify the file is a valid EPUB or text document.');
    } finally {
      setEpubImporting(false);
    }
  };

  const handleCreateCustomChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateEpubChannel) return;
    const linkedApp = buildLinkedChannelApp({
      presetId: newChannelAppPresetId,
      customAppName: newChannelCustomAppName,
      customAppUrl: newChannelCustomAppUrl,
    });
    const cleanName =
      newChannelGenreName.trim() ||
      (linkedApp ? `${linkedApp.name} Broadcast Channel` : '');
    if (!cleanName) {
      setEpubStatusMsg('Enter a genre name or choose a linked app (e.g. Pluto TV) to create a channel.');
      return;
    }
    const tags = newChannelTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const created = onCreateEpubChannel({
      genreName: cleanName,
      description:
        newChannelDescription.trim() ||
        (linkedApp ? `Linked ${linkedApp.name} live stream and broadcast guide channel.` : undefined),
      taxonomyTags:
        tags.length > 0
          ? linkedApp
            ? [linkedApp.name, ...tags]
            : tags
          : ['Custom', 'EPUB'],
      linkedApp,
    });
    setEpubTargetChannelId(created.id);
    setLinkExistingChannelId(created.id);
    setNewChannelGenreName('');
    setNewChannelDescription('');
    setNewChannelCustomAppName('');
    setNewChannelCustomAppUrl('');
    setEpubStatusMsg(
      linkedApp
        ? `Created ${created.callSign} · ${created.name} linked to ${linkedApp.name} (${linkedApp.url}).`
        : `Created new genre channel ${created.callSign} · ${created.name}.`,
    );
  };

  const handleQuickCreatePlutoChannel = () => {
    if (!onCreateEpubChannel) return;
    const plutoApp = buildLinkedChannelApp({ presetId: 'app-pluto-tv' });
    const created = onCreateEpubChannel({
      genreName: newChannelGenreName.trim() || 'Pluto TV Live Network',
      description:
        'Live FAST TV feeds, sci-fi, news, and history streams linked to Pluto TV in the CRT Channel Guide.',
      taxonomyTags: ['Pluto TV', 'Live Stream', 'FAST TV'],
      linkedApp: plutoApp,
    });
    setEpubTargetChannelId(created.id);
    setLinkExistingChannelId(created.id);
    setNewChannelGenreName('');
    setEpubStatusMsg(
      `Created ${created.callSign} · ${created.name} linked to Pluto TV (https://pluto.tv).`,
    );
  };

  const handleLinkAppToExistingChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLinkAppToEpubChannel) return;
    const linkedApp = buildLinkedChannelApp({
      presetId: linkExistingPresetId,
      customAppName: linkExistingCustomAppName,
      customAppUrl: linkExistingCustomAppUrl,
    });
    const targetCh = epubChannels.find((c) => c.id === linkExistingChannelId);
    onLinkAppToEpubChannel(linkExistingChannelId, linkedApp ?? null);
    if (linkedApp) {
      setEpubStatusMsg(
        `Linked ${linkedApp.name} (${linkedApp.url}) to ${targetCh?.callSign ?? linkExistingChannelId} · ${targetCh?.name ?? ''}.`,
      );
    } else {
      setEpubStatusMsg(
        `Unlinked external app from ${targetCh?.callSign ?? linkExistingChannelId}.`,
      );
    }
  };

  const activeHostId = agent.selectedHostingSite?.id || '';
  useEffect(() => {
    if (!agent.selectedHostingSite) return;
    setHostSiteId(agent.selectedHostingSite.id);
    setHostDomain(agent.selectedHostingSite.domain);
    setHostRoute(agent.selectedHostingSite.routePath);
    setHostEnv(agent.selectedHostingSite.environment);
  }, [activeHostId, agent.selectedHostingSite]);

  const effectiveSeed =
    setupMode === 'import'
      ? importSeedRaw.toUpperCase().replace(/[\s=-]+/g, '')
      : secretBase32;

  useEffect(() => {
    let cancelled = false;
    const seedToHash = effectiveSeed || secretBase32;
    const canonicalVaultMaterial = `avprime.vault.v1|${operatorAlias.trim() || 'Operator PRIME'}|${accountLabel.trim() || 'operator@avprime.local'}|${seedToHash}|${passphrase ? 'passphrase-sealed' : 'hardware-entropy'}`;
    void computeDigestHex(selectedAlg, canonicalVaultMaterial)
      .then((hex) => {
        if (!cancelled) setKeyFingerprint(hex);
      })
      .catch(() => {
        if (!cancelled) setKeyFingerprint('');
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSeed, secretBase32, operatorAlias, accountLabel, selectedAlg, passphrase]);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      const now = Date.now();
      setTotpRemaining(getTotpRemainingSeconds(now));
      try {
        const candidateSeed = effectiveSeed.length >= 16 ? effectiveSeed : secretBase32;
        const code = await generateTotpCode(candidateSeed, now);
        if (!cancelled) setLiveTotp(code);
      } catch {
        if (!cancelled) setLiveTotp('------');
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [effectiveSeed, secretBase32]);

  const handleRollEntropy = () => {
    setErrorMsg('');
    const fresh = generateBase32Secret(20);
    setSecretBase32(fresh);
  };

  const handleCopySeed = async () => {
    const target = effectiveSeed || secretBase32;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(target);
      }
      setCopiedSeed(true);
      window.setTimeout(() => setCopiedSeed(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const executeProvisionVault = async (allowImportFallback: boolean) => {
    setErrorMsg('');

    const cleanAlias = operatorAlias.trim() || 'Operator PRIME';
    const cleanAccount = accountLabel.trim() || 'operator@avprime.local';
    const rawImport = importSeedRaw.toUpperCase().replace(/[\s=-]+/g, '');
    const cleanSeed = (
      setupMode === 'import'
        ? rawImport.length === 0 && allowImportFallback
          ? secretBase32
          : rawImport
        : secretBase32
    )
      .toUpperCase()
      .replace(/[\s=-]+/g, '');

    if (cleanSeed.length < 16) {
      setErrorMsg('Vault Base32 seed must be at least 16 characters (80+ bits).');
      return;
    }

    try {
      const decoded = base32Decode(cleanSeed);
      if (decoded.length < 10) {
        setErrorMsg('Decoded Base32 seed entropy is too short.');
        return;
      }
    } catch {
      setErrorMsg('Invalid Base32 seed characters. Use A–Z and 2–7 only.');
      return;
    }

    setSubmitting(true);
    try {
      const fpShort = (keyFingerprint || cleanSeed).slice(0, 12).toUpperCase();
      const user: AuthUser = {
        id: `vault_${fpShort.toLowerCase()}`,
        email: cleanAccount,
        name: cleanAlias,
        provider: 'email',
      };
      const sessionToken = `vault_seal_${fpShort}_${Date.now()}`;

      await onProvisionVault({
        user,
        token: sessionToken,
        operatorAlias: cleanAlias,
        secretBase32: cleanSeed,
        accountLabel: cleanAccount,
        hashAlg: selectedAlg,
      });
      setPassphrase('');
      setReconfiguring(false);
    } catch {
      setErrorMsg('Failed to initialize cryptographic vault.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeProvisionVault(false);
  };

  const showSetupForm = cryptSetupOpen || !authUser || reconfiguring;
  const activeCryptInputs =
    setupMode === 'import'
      ? [
          { ref: aliasInputRef, label: '01 · Operator Alias' },
          { ref: namespaceInputRef, label: '02 · Vault Namespace' },
          { ref: importSeedInputRef, label: '03 · Base32 Import Seed' },
          { ref: passphraseInputRef, label: '04 · Key Passphrase' },
        ]
      : [
          { ref: aliasInputRef, label: '01 · Operator Alias' },
          { ref: namespaceInputRef, label: '02 · Vault Namespace' },
          { ref: passphraseInputRef, label: '03 · Key Passphrase' },
        ];

  const focusCryptInputAt = (idx: number) => {
    const count = activeCryptInputs.length;
    const wrapped = ((idx % count) + count) % count;
    setCryptInputFocusIdx(wrapped);
    const targetEl = activeCryptInputs[wrapped]?.ref.current;
    if (targetEl) {
      targetEl.focus();
      try {
        targetEl.select();
      } catch {
        // Ignore selection errors on password/synthetic inputs
      }
    }
  };

  const focusActiveToolInputAt = (delta: 1 | -1 | 0) => {
    const root = dialogContainerRef.current;
    if (!root) return;
    const inputs = Array.from(
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
      ),
    );
    if (inputs.length === 0) return;
    const nextIdx =
      delta === 0
        ? 0
        : (((toolInputFocusIdx + delta) % inputs.length) + inputs.length) % inputs.length;
    setToolInputFocusIdx(nextIdx);
    const target = inputs[nextIdx] ?? inputs[0];
    target?.focus();
  };

  useEffect(() => {
    if (showSetupForm && settingsInputsActive) {
      if (setupMode === 'import') {
        focusCryptInputAt(2);
      } else {
        focusCryptInputAt(cryptInputFocusIdx);
      }
    } else if (!showSetupForm && settingsInputsActive) {
      const t = window.setTimeout(() => focusActiveToolInputAt(0), 25);
      return () => window.clearTimeout(t);
    }
  }, [showSetupForm, settingsInputsActive, setupMode, inputTab]);

  if (cryptActionsRef) {
    cryptActionsRef.current = {
      submitPlayEntry: () => {
        void executeProvisionVault(true);
      },
      stepInputBoxFocus: (delta: 1 | -1) => {
        if (showSetupForm) {
          focusCryptInputAt(cryptInputFocusIdx + delta);
        } else {
          focusActiveToolInputAt(delta);
        }
      },
      focusOrCycleInputBoxes: () => {
        if (showSetupForm) {
          focusCryptInputAt(settingsInputsActive ? cryptInputFocusIdx + 1 : 0);
        } else {
          focusActiveToolInputAt(1);
        }
      },
      rollEntropySeed: handleRollEntropy,
      toggleRevealSeed: () => setRevealSeed((v) => !v),
    };
  }

  if (!rect) return null;

  const maskedSeedDisplay = (() => {
    const s = effectiveSeed || secretBase32;
    if (revealSeed) return s.replace(/(.{4})/g, '$1 ').trim();
    if (s.length <= 8) return s;
    return `${s.slice(0, 4)} •••• •••• •••• •••• •••• ${s.slice(-4)}`;
  })();

  const isFullCrtSetup = showSetupForm;
  const flyoutW = isFullCrtSetup
    ? rect.width
    : Math.min(500, Math.max(350, Math.round(rect.width * 0.52)));

  return (
    <div
      data-testid="settings-flyout-backdrop"
      style={{
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      }}
      className="pointer-events-auto fixed z-30 overflow-hidden rounded-xl"
    >
      {!isFullCrtSetup && (
        <button
          type="button"
          aria-label="Close Cryptographic Vault Settings"
          onClick={onClose}
          className="absolute inset-0 h-full w-full cursor-default bg-[#03050a]/65 backdrop-blur-[2px]"
        />
      )}

      <section
        ref={dialogContainerRef}
        role="dialog"
        aria-label={isFullCrtSetup ? 'Full-CRT Cryptographic Vault Setup' : 'Cryptographic Vault Settings'}
        data-testid="settings-login-flyout"
        data-layout={isFullCrtSetup ? 'full-crt' : 'drawer'}
        style={{ width: isFullCrtSetup ? '100%' : `${flyoutW}px` }}
        className={
          isFullCrtSetup
            ? 'absolute inset-0 flex h-full w-full flex-col border border-slate-700/80 bg-[#070B13] text-slate-100 shadow-2xl'
            : 'absolute right-0 top-0 bottom-0 flex flex-col border-l border-slate-800 bg-[#090D16]/98 text-slate-100 shadow-2xl backdrop-blur-xl'
        }
      >
        <header className="flex items-center justify-between border-b border-slate-800 bg-[#090E18] px-5 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-[#10B981] uppercase">
              <span>
                {epubViewActive
                  ? 'ΛV-PRIME // DOCUMENT LIBRARY · EPUB CHANNEL GUIDE & READING LIBRARY'
                  : isFullCrtSetup
                    ? 'ΛV-PRIME // FULL-CRT VAULT CRYPT SETUP'
                    : 'ΛV-PRIME · VAULT TOOL INPUT CONTROLLER'}
              </span>
              {isFullCrtSetup && !epubViewActive && (
                <>
                  <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] text-emerald-200">
                    DIAL L: {setupMode === 'import' ? '02 IMPORT SEED' : '01 INITIALIZE SEED'}
                  </span>
                  <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 text-[9px] text-cyan-200">
                    DIAL R: {selectedAlg}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] ${
                      settingsInputsActive
                        ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    SETTINGS [⚙]: INPUT ENTRIES
                  </span>
                  <span className="rounded border border-emerald-400/60 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] text-emerald-100">
                    PLAY [▶]: ENTER VΛULT
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-0.5 text-base font-semibold tracking-wide text-slate-100">
              {epubViewActive
                ? 'EPUB Reading Library & Channel Guide Taxonomy Manager'
                : !isFullCrtSetup
                  ? isAgentMode
                    ? `Tool Input Box Entries (${activeToolId.toUpperCase()})`
                    : 'Cryptographic Vault Sealed'
                  : 'Cryptographic Vault Setup — Full CRT Terminal'}
            </h2>
          </div>
          <button
            type="button"
            data-testid="settings-close-btn"
            aria-label="Close Vault Settings"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#0F172A] text-slate-400 transition-colors duration-150 hover:border-slate-600 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3">
          <div
            data-testid="settings-lock-status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-xs ${
              authUser && !reconfiguring && !cryptSetupOpen
                ? 'border-[#10B981]/35 bg-[#10B981]/10 text-emerald-100'
                : 'border-[#D99B38]/35 bg-[#D99B38]/10 text-amber-100'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {authUser && !reconfiguring && !cryptSetupOpen ? (
                <Unlock className="h-4 w-4 shrink-0 text-[#10B981]" />
              ) : (
                <Lock className="h-4 w-4 shrink-0 text-[#D99B38]" />
              )}
              <div className="min-w-0">
                <div className="font-mono text-[11px] font-semibold tracking-wider uppercase">
                  {authUser && !reconfiguring && !cryptSetupOpen ? 'VΛULT Unlocked' : 'VΛULT Crypt Setup Active'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300/85">
                  {authUser && !reconfiguring && !cryptSetupOpen
                    ? `Settings button [⚙] controls input box entries for active tool (${activeToolId}).`
                    : 'Left Knob switches Initialize / Import Seed · Right Knob changes Cipher Suites · Settings [⚙] controls input entries · Play [▶] enters VΛULT.'}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-testid="settings-view-vault-btn"
                onClick={() => {
                  setEpubViewActive(false);
                  onSetEpubLibraryFocus?.(false);
                }}
                className={`rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                  !epubViewActive
                    ? 'border-[#10B981]/70 bg-[#10B981]/20 text-emerald-100'
                    : 'border-slate-700 bg-[#090D16] text-slate-400 hover:text-slate-200'
                }`}
              >
                {authUser && !reconfiguring && !cryptSetupOpen ? 'Tool Inputs' : 'Vault Setup'}
              </button>
              <button
                type="button"
                data-testid="settings-toggle-epub-library-btn"
                onClick={() => {
                  const next = !epubViewActive;
                  setEpubViewActive(next);
                  onSetEpubLibraryFocus?.(next);
                }}
                className={`flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                  epubViewActive
                    ? 'border-[#06B6D4]/80 bg-[#06B6D4]/20 text-cyan-100'
                    : 'border-slate-700 bg-[#090D16] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200'
                }`}
              >
                <BookOpen className="h-3 w-3" />
                <span>EPUB Library ({epubImportedBooks.length})</span>
              </button>
            </div>
          </div>

          {epubViewActive ? (
            <div
              data-testid="settings-epub-library-panel"
              className="grid grid-cols-1 gap-3.5 lg:grid-cols-12"
            >
              {/* LEFT COLUMN: Import .epub into Personal Reading Library & Create Unlimited Genre Channels */}
              <div className="space-y-3 lg:col-span-6">
                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                      <Upload className="h-3.5 w-3.5" />
                      1. Import .epub Volume into Reading Library
                    </span>
                    <span className="font-mono text-[10px] text-[#10B981]">
                      LOCAL PERSISTENCE
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-300/90">
                    Upload any <code className="text-cyan-300">.epub</code> (or text/markdown/HTML) file to parse its chapters locally into your Document Library CRT Channel Guide. Use the hardware arrow buttons (<code className="text-cyan-300">◄</code> / <code className="text-cyan-300">►</code>) to highlight and <code className="text-emerald-300">Play [▶]</code> to read &amp; listen on the CRT screen.
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="epub-channel-select"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Target Genre Channel
                      </label>
                      <select
                        id="epub-channel-select"
                        data-testid="settings-epub-channel-select"
                        value={epubTargetChannelId}
                        onChange={(e) => setEpubTargetChannelId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                      >
                        {epubChannels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.callSign} · {ch.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="epub-author-override"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Author Override (Optional)
                      </label>
                      <input
                        id="epub-author-override"
                        data-testid="settings-epub-author-input"
                        type="text"
                        value={epubCustomAuthor}
                        onChange={(e) => setEpubCustomAuthor(e.target.value)}
                        placeholder="Auto-detected from OPF metadata"
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#06B6D4]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="epub-title-override"
                      className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                    >
                      Book Title Override (Optional)
                    </label>
                    <input
                      id="epub-title-override"
                      data-testid="settings-epub-title-input"
                      type="text"
                      value={epubCustomTitle}
                      onChange={(e) => setEpubCustomTitle(e.target.value)}
                      placeholder="Auto-detected from .epub OPF package or filename"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#06B6D4]"
                    />
                  </div>

                  <input
                    ref={epubFileInputRef}
                    data-testid="settings-epub-file-input"
                    type="file"
                    accept=".epub,.txt,.md,.html,.xhtml,application/epub+zip"
                    onChange={(e) => void handleEpubFileInputChange(e)}
                    className="block w-full rounded-lg border border-dashed border-cyan-500/45 bg-[#090D16] px-3 py-2 font-mono text-xs text-slate-200 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#06B6D4]/20 file:px-2.5 file:py-1 file:font-mono file:text-[10px] file:uppercase file:text-cyan-200 hover:border-cyan-400"
                  />

                  {epubImporting && (
                    <div className="font-mono text-[11px] text-cyan-300">
                      Parsing .epub archive and extracting chapters…
                    </div>
                  )}

                  {epubStatusMsg && (
                    <div
                      data-testid="settings-epub-status-msg"
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] text-emerald-200"
                    >
                      {epubStatusMsg}
                    </div>
                  )}
                </div>

                {/* Create Unlimited Genre Taxonomy Channel & Link External App (e.g. Pluto TV) */}
                <form
                  onSubmit={handleCreateCustomChannelSubmit}
                  className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                      <FolderPlus className="h-3.5 w-3.5" />
                      2. Create Channel &amp; Link App (CH {101 + epubChannels.length}+)
                    </span>
                    <button
                      type="button"
                      data-testid="settings-epub-quick-pluto-btn"
                      onClick={handleQuickCreatePlutoChannel}
                      className="rounded-md border border-amber-500/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      + Quick-Add Pluto TV Channel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="epub-new-channel-name"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Genre / Channel Name
                      </label>
                      <input
                        id="epub-new-channel-name"
                        data-testid="settings-epub-new-channel-name"
                        type="text"
                        value={newChannelGenreName}
                        onChange={(e) => setNewChannelGenreName(e.target.value)}
                        placeholder="e.g. Pluto TV Sci-Fi or Ecological Mesh"
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#10B981]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="epub-new-channel-app"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Link External App to Channel (Optional)
                      </label>
                      <select
                        id="epub-new-channel-app"
                        data-testid="settings-epub-new-channel-app-preset"
                        value={newChannelAppPresetId}
                        onChange={(e) => setNewChannelAppPresetId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                      >
                        <option value="none">None (EPUB Reading Channel)</option>
                        {CHANNEL_APP_PRESETS.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {preset.name} ({preset.url})
                          </option>
                        ))}
                        <option value="custom">Custom App / Stream URL…</option>
                      </select>
                    </div>
                  </div>

                  {newChannelAppPresetId === 'custom' && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="epub-custom-app-name"
                          className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                        >
                          Custom App Name
                        </label>
                        <input
                          id="epub-custom-app-name"
                          data-testid="settings-epub-custom-app-name"
                          type="text"
                          value={newChannelCustomAppName}
                          onChange={(e) => setNewChannelCustomAppName(e.target.value)}
                          placeholder="e.g. Pluto TV / Jellyfin / Plex"
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#10B981]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="epub-custom-app-url"
                          className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                        >
                          App / Stream URL
                        </label>
                        <input
                          id="epub-custom-app-url"
                          data-testid="settings-epub-custom-app-url"
                          type="text"
                          value={newChannelCustomAppUrl}
                          onChange={(e) => setNewChannelCustomAppUrl(e.target.value)}
                          placeholder="https://pluto.tv/live-tv"
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#10B981]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="epub-new-channel-tags"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Taxonomy Tags (Comma-Separated)
                      </label>
                      <input
                        id="epub-new-channel-tags"
                        data-testid="settings-epub-new-channel-tags"
                        type="text"
                        value={newChannelTags}
                        onChange={(e) => setNewChannelTags(e.target.value)}
                        placeholder="Pluto TV, Live, Mesh"
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#10B981]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="epub-new-channel-desc"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Channel Guide Taxonomy Description
                      </label>
                      <input
                        id="epub-new-channel-desc"
                        data-testid="settings-epub-new-channel-desc"
                        type="text"
                        value={newChannelDescription}
                        onChange={(e) => setNewChannelDescription(e.target.value)}
                        placeholder="Field manuals, live app streams, and monographs."
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#10B981]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    data-testid="settings-epub-create-channel-btn"
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    <span>Create Genre Channel in Guide</span>
                  </button>
                </form>
              </div>

              {/* RIGHT COLUMN: Link App to Existing Channel, Personal Reading Library & Channel Taxonomy Directory */}
              <div className="space-y-3 lg:col-span-6">
                {/* Link an App (like Pluto TV) to Any Existing Channel */}
                <form
                  onSubmit={handleLinkAppToExistingChannelSubmit}
                  data-testid="settings-epub-link-existing-form"
                  className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                      3. Link App (e.g. Pluto TV) to Any Existing Channel
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      APP STREAM SEGMENTS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="epub-link-existing-channel"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        Select Existing Channel
                      </label>
                      <select
                        id="epub-link-existing-channel"
                        data-testid="settings-epub-link-existing-channel"
                        value={linkExistingChannelId}
                        onChange={(e) => setLinkExistingChannelId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-amber-400"
                      >
                        {epubChannels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.callSign} · {ch.name}
                            {ch.linkedApp ? ` [Linked: ${ch.linkedApp.name}]` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="epub-link-existing-preset"
                        className="block font-mono text-[9px] uppercase tracking-wider text-slate-400"
                      >
                        App to Link
                      </label>
                      <select
                        id="epub-link-existing-preset"
                        data-testid="settings-epub-link-existing-preset"
                        value={linkExistingPresetId}
                        onChange={(e) => setLinkExistingPresetId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-amber-400"
                      >
                        {CHANNEL_APP_PRESETS.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {preset.name} ({preset.url})
                          </option>
                        ))}
                        <option value="custom">Custom App / Stream URL…</option>
                        <option value="none">Unlink External App</option>
                      </select>
                    </div>
                  </div>

                  {linkExistingPresetId === 'custom' && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        data-testid="settings-epub-link-existing-custom-name"
                        type="text"
                        value={linkExistingCustomAppName}
                        onChange={(e) => setLinkExistingCustomAppName(e.target.value)}
                        placeholder="Custom App Name (e.g. Pluto TV)"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                      <input
                        data-testid="settings-epub-link-existing-custom-url"
                        type="text"
                        value={linkExistingCustomAppUrl}
                        onChange={(e) => setLinkExistingCustomAppUrl(e.target.value)}
                        placeholder="https://pluto.tv/live-tv"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    data-testid="settings-epub-link-existing-btn"
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <span>
                      {linkExistingPresetId === 'none'
                        ? 'Unlink App from Selected Channel'
                        : 'Link App to Selected Channel'}
                    </span>
                  </button>
                </form>

                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                      <BookOpen className="h-3.5 w-3.5" />
                      4. Personal Reading Library ({epubImportedBooks.length} Imported .epub Volumes)
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      CH 106+ · USER ARCHIVE
                    </span>
                  </div>

                  {epubImportedBooks.length === 0 ? (
                    <div
                      data-testid="settings-epub-empty-state"
                      className="rounded-lg border border-slate-800 bg-[#090D16] px-3 py-3 text-center text-xs text-slate-400"
                    >
                      No custom <code className="text-cyan-300">.epub</code> books imported yet. Upload a <code className="text-cyan-300">.epub</code> file on the left to add it to your Personal Reading Library (CH 106) or any genre channel.
                    </div>
                  ) : (
                    <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                      {epubImportedBooks.map((book) => {
                        const ch = epubChannels.find((c) => c.id === book.channelId);
                        return (
                          <div
                            key={book.id}
                            data-testid={`settings-epub-book-${book.id}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase">
                                <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 text-cyan-200">
                                  {ch?.callSign ?? 'CH 106'}
                                </span>
                                <span className="text-emerald-300">{book.epubFileName}</span>
                                <span className="text-slate-400">
                                  · {book.chapters.length} {book.chapters.length === 1 ? 'CH' : 'CHS'}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-xs font-semibold text-slate-100">
                                {book.title}
                              </div>
                              <div className="truncate font-mono text-[10px] text-slate-400">
                                {book.author}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`settings-epub-open-${book.id}`}
                                onClick={() => onOpenBookInCrtReader?.(book.id)}
                                className="flex items-center gap-1 rounded-md border border-[#10B981]/60 bg-[#10B981]/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-emerald-200 hover:bg-[#10B981]/25 cursor-pointer"
                              >
                                <Play className="h-2.5 w-2.5 fill-current" />
                                <span>Read on CRT</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`settings-epub-delete-${book.id}`}
                                aria-label={`Remove ${book.title}`}
                                onClick={() => onDeleteImportedEpubBook?.(book.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Active Channel Guide Taxonomy Directory */}
                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <span>Channel Guide Genre Taxonomy ({epubChannels.length})</span>
                    <span className="text-[#10B981]">RIGHT KNOB: CCW ▼ / CW ▲</span>
                  </div>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                    {epubChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-lg border border-slate-800/90 bg-[#090D16] px-2.5 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-cyan-200">
                            {ch.callSign} · {ch.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {ch.linkedApp && (
                              <span className="rounded border border-amber-500/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase text-amber-200">
                                APP: {ch.linkedApp.name}
                              </span>
                            )}
                            <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[8px] uppercase text-slate-300">
                              {ch.taxonomyPath}
                            </span>
                          </div>
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-400">{ch.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : !showSetupForm && authUser ? (
            <div className="space-y-3.5">
              {/* Top Section Toggle: Process Inputs | Dashboard Studio | Vault Seal */}
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-[#0F172A] p-1">
                <button
                  type="button"
                  data-testid="settings-section-inputs"
                  onClick={() => setSignedInSection('inputs')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    signedInSection === 'inputs'
                      ? 'bg-[#090D16] text-[#06B6D4] border border-slate-700/80'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5 shrink-0" />
                  <span>Process Inputs</span>
                </button>
                <button
                  type="button"
                  data-testid="settings-section-studio"
                  onClick={() => {
                    const mapped =
                      resolveDashboardIdFromSettingsTab(inputTab) ??
                      resolveVaultDashboardId(activeToolId);
                    setStudioDashboardId(mapped);
                    setSignedInSection('studio');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    signedInSection === 'studio'
                      ? 'bg-[#090D16] text-amber-300 border border-amber-500/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5 shrink-0" />
                  <span>Dashboard Studio</span>
                </button>
                <button
                  type="button"
                  data-testid="settings-section-vault"
                  onClick={() => setSignedInSection('vault')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    signedInSection === 'vault'
                      ? 'bg-[#090D16] text-[#10B981] border border-slate-700/80'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Vault Seal</span>
                </button>
              </div>

              {signedInSection === 'studio' ? (
                <VaultDashboardStudioPanel
                  initialDashboardId={studioDashboardId}
                />
              ) : signedInSection === 'inputs' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg border border-cyan-500/35 bg-cyan-950/25 px-3 py-1.5 font-mono text-[10px] text-cyan-200">
                    <span>SETTINGS [⚙] ACTIVE TOOL INPUT BOXES :: {activeToolId.toUpperCase()}</span>
                    <button
                      type="button"
                      data-testid="settings-cycle-tool-input-btn"
                      onClick={() => focusActiveToolInputAt(1)}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[9px] text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      Step Input Box [⚙]
                    </button>
                  </div>
                  {/* Process Input Sub-Tabs */}
                  <div className="grid grid-cols-6 gap-1 rounded-xl border border-slate-800 bg-[#0F172A] p-1">
                    {(
                      [
                        { id: 'databank', label: 'Data-Bank' },
                        { id: 'mail', label: 'Mail Router' },
                        { id: 'library', label: 'Lib CMS' },
                        { id: 'crm', label: 'CRM' },
                        { id: 'erp', label: 'ERP' },
                        { id: 'hosting', label: 'Registrar' },
                        { id: 'device-cms', label: 'Device CMS' },
                        { id: 'contract', label: 'Contract' },
                        { id: '2fa', label: '2FA' },
                        { id: 'digital', label: 'Digital' },
                        { id: 'analog', label: 'Analog' },
                        { id: 'sim-crypt', label: 'Sim/Crypt' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`settings-input-tab-${t.id}`}
                        onClick={() => setInputTab(t.id)}
                        className={`rounded-lg px-1 py-1.5 font-mono text-[10px] uppercase tracking-wide transition-colors duration-150 cursor-pointer ${
                          inputTab === t.id
                            ? 'bg-[#06B6D4]/20 text-[#06B6D4] border border-[#06B6D4]/50'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Per-Dashboard 1-Click Look & Feel Customizer Launch Strip */}
                  {(() => {
                    const tabDashId = resolveDashboardIdFromSettingsTab(inputTab);
                    if (!tabDashId) return null;
                    const dashMeta =
                      VAULT_DASHBOARD_META.find((m) => m.id === tabDashId) ??
                      VAULT_DASHBOARD_META[0];
                    return (
                      <div
                        data-testid={`settings-dashboard-customize-bar-${tabDashId}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-amber-100">
                            {dashMeta.label} — Look, Feel &amp; Custom Builder
                          </div>
                          <div className="truncate font-mono text-[10px] text-amber-200/75">
                            Customize colors, glass/CRT surfaces, fonts, headers, or build your own custom widget layout.
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`settings-open-studio-for-${tabDashId}`}
                          onClick={() => {
                            setStudioDashboardId(tabDashId);
                            setSignedInSection('studio');
                          }}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 font-mono text-[10px] font-semibold text-amber-100 transition-colors hover:bg-amber-500/30 cursor-pointer whitespace-nowrap"
                        >
                          <Palette className="h-3.5 w-3.5" />
                          <span>Customize Dashboard</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* SOVEREIGN MAIL ROUTER & PUBLIC CONTACT FORM SIMULATOR */}
                  {inputTab === 'mail' && (
                    <div
                      data-testid="settings-mail-panel"
                      className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                          1. Default Vault Identity &amp; Local ed25519 Keys
                        </span>
                        <button
                          type="button"
                          data-testid="settings-mail-rotate-key-btn"
                          onClick={() => void agent.rotateMailEd25519Key()}
                          className="font-mono text-[10px] text-[#06B6D4] hover:underline cursor-pointer"
                        >
                          Rotate ed25519 Key
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="mail-sovereign-address"
                            className="block font-mono text-[9px] uppercase text-slate-400"
                          >
                            Sovereign Address
                          </label>
                          <input
                            id="mail-sovereign-address"
                            data-testid="settings-mail-address-input"
                            type="text"
                            value={agent.mailIdentity.address}
                            onChange={(e) =>
                              void agent.updateMailIdentity({ address: e.target.value })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="mail-primary-domain"
                            className="block font-mono text-[9px] uppercase text-slate-400"
                          >
                            Bound .av Domain
                          </label>
                          <input
                            id="mail-primary-domain"
                            type="text"
                            value={agent.mailIdentity.domain}
                            onChange={(e) =>
                              void agent.updateMailIdentity({ domain: e.target.value })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                        </div>
                      </div>

                      {/* Reply Composer */}
                      <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                            2. Sign &amp; Reply to Selected email.av ({agent.selectedRouterEmail?.fromAddress ?? 'bob@bob.av'})
                          </span>
                          <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                            {agent.mailIdentity.ed25519KeyFingerprint}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            data-testid="settings-mail-reply-input"
                            value={agent.mailReplyDraft}
                            onChange={(e) => agent.setMailReplyDraft(e.target.value)}
                            placeholder="Write sovereign email.av reply…"
                            className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                          <button
                            type="button"
                            data-testid="settings-mail-send-reply-btn"
                            onClick={() => void agent.sendSovereignEmailReply()}
                            className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[10px] uppercase text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                          >
                            Sign &amp; Reply
                          </button>
                        </div>
                      </div>

                      {/* Public Contact Form Simulator */}
                      <div className="space-y-2 border-t border-slate-800 pt-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#D99B38]">
                            3. The Front (Arts Studio): Public Contact &lt;form&gt; → prime-server
                          </span>
                          <span className="font-mono text-[9px] text-slate-400">
                            contact@{publicFormDomain || 'myapp.av'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            data-testid="settings-mail-form-domain-input"
                            value={publicFormDomain}
                            onChange={(e) => setPublicFormDomain(e.target.value)}
                            placeholder="myapp.av"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <input
                            type="text"
                            value={publicFormVisitorName}
                            onChange={(e) => setPublicFormVisitorName(e.target.value)}
                            placeholder="Visitor Name"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <input
                            type="text"
                            value={publicFormVisitorEmail}
                            onChange={(e) => setPublicFormVisitorEmail(e.target.value)}
                            placeholder="visitor@domain"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <input
                          type="text"
                          data-testid="settings-mail-form-subject-input"
                          value={publicFormSubject}
                          onChange={(e) => setPublicFormSubject(e.target.value)}
                          placeholder="Public form subject…"
                          className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                        <textarea
                          rows={2}
                          value={publicFormMessage}
                          onChange={(e) => setPublicFormMessage(e.target.value)}
                          placeholder="Visitor message submitted via public .av <form>…"
                          className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                        <button
                          type="button"
                          data-testid="settings-mail-public-form-submit-btn"
                          onClick={() =>
                            void agent.submitPublicContactForm({
                              hostedDomain: publicFormDomain,
                              visitorName: publicFormVisitorName,
                              visitorEmail: publicFormVisitorEmail,
                              subject: publicFormSubject,
                              message: publicFormMessage,
                            })
                          }
                          className="w-full rounded-lg border border-[#06B6D4]/70 bg-[#06B6D4]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                        >
                          Submit Public &lt;form&gt; (Mint contact@{publicFormDomain || 'myapp.av'} + Chime &amp; Oscilloscope Spike)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DATA-BANK VALUATION CONTROLS */}
                  {inputTab === 'databank' && (
                    <div
                      data-testid="settings-databank-panel"
                      className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          Data-Bank Valuation & Currency Controls (ΛVC + USD)
                        </span>
                        <span className="font-mono text-[10px] text-[#10B981] tabular-nums">
                          {agent.dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC · $
                          {agent.dataBankMetrics.dataEquityUsdK.toFixed(1)}K
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-[#090D16] p-2.5 font-mono text-[10px] tabular-nums">
                        <div>
                          <div className="text-slate-500">MINTED CREDITS</div>
                          <div className="mt-0.5 text-sm font-bold text-white">
                            {agent.dataBankMetrics.mintedCreditsAvc.toLocaleString()} ΛVC
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">DATA EQUITY (USD)</div>
                          <div className="mt-0.5 text-sm font-bold text-[#10B981]">
                            ${agent.dataBankMetrics.dataEquityUsd.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">BLENDED YIELD</div>
                          <div className="mt-0.5 text-sm font-bold text-[#F97316]">
                            {agent.dataBankMetrics.blendedYieldMultiplier.toFixed(2)}x
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="databank-base-credits"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Base Minted Credits (ΛVC)
                          </label>
                          <input
                            id="databank-base-credits"
                            data-testid="settings-databank-base-credits"
                            type="number"
                            min={100}
                            step={250}
                            value={agent.dataBankConfig.baseMintedCredits}
                            onChange={(e) =>
                              void agent.updateDataBankConfig({
                                baseMintedCredits: Math.max(100, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="databank-exchange-rate"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Exchange Rate ($ USD / ΛVC)
                          </label>
                          <input
                            id="databank-exchange-rate"
                            data-testid="settings-databank-exchange-rate"
                            type="number"
                            min={0.1}
                            step={0.25}
                            value={agent.dataBankConfig.exchangeRateUsdPerCredit}
                            onChange={(e) =>
                              void agent.updateDataBankConfig({
                                exchangeRateUsdPerCredit: Math.max(0.01, Number(e.target.value) || 1),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label
                            htmlFor="databank-reserve-stake"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Reserve Stake ($ USD)
                          </label>
                          <input
                            id="databank-reserve-stake"
                            data-testid="settings-databank-reserve-stake"
                            type="number"
                            min={1000}
                            step={1000}
                            value={agent.dataBankConfig.reserveStakeUsd}
                            onChange={(e) =>
                              void agent.updateDataBankConfig({
                                reserveStakeUsd: Math.max(1000, Number(e.target.value) || 1000),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="databank-target-threshold"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            KPI Threshold (%)
                          </label>
                          <input
                            id="databank-target-threshold"
                            data-testid="settings-databank-target-threshold"
                            type="number"
                            min={10}
                            max={99}
                            value={agent.dataBankConfig.targetThresholdPct}
                            onChange={(e) =>
                              void agent.updateDataBankConfig({
                                targetThresholdPct: Math.max(
                                  10,
                                  Math.min(99, Number(e.target.value) || 75),
                                ),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="databank-volume-target"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Volume Target (M)
                          </label>
                          <input
                            id="databank-volume-target"
                            data-testid="settings-databank-volume-target"
                            type="number"
                            min={1}
                            step={0.5}
                            value={agent.dataBankConfig.volumeTargetMillions}
                            onChange={(e) =>
                              void agent.updateDataBankConfig({
                                volumeTargetMillions: Math.max(1, Number(e.target.value) || 35),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          data-testid="settings-databank-mint-btn"
                          onClick={() => void agent.mintDataBankCredits(500)}
                          className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#10B981] transition-colors duration-150 hover:bg-[#10B981]/25 cursor-pointer"
                        >
                          Mint +500 ΛVC
                        </button>
                        <button
                          type="button"
                          data-testid="settings-databank-lens-btn"
                          onClick={() => void agent.cycleDataBankLens()}
                          className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#06B6D4] transition-colors duration-150 hover:bg-[#06B6D4]/25 cursor-pointer"
                        >
                          Lens: {agent.dataBankLens}
                        </button>
                        <button
                          type="button"
                          data-testid="settings-databank-seal-btn"
                          onClick={() => void agent.sealDataBankToCrypt()}
                          className="rounded-lg border border-[#F97316]/60 bg-[#F97316]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#F97316] transition-colors duration-150 hover:bg-[#F97316]/25 cursor-pointer"
                        >
                          Seal Snapshot
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CONTRACT TEXT INPUTS */}
                  {inputTab === 'contract' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          <FileText className="h-3.5 w-3.5" />
                          Contract Template & Draft Inputs
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {agent.contractTemplates.length} TEMPLATES
                        </span>
                      </div>

                      <div>
                        <label
                          htmlFor="contract-template-select"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Select Pre-Made or Custom Template
                        </label>
                        <select
                          id="contract-template-select"
                          data-testid="settings-contract-template-select"
                          value={agent.selectedTemplateIndex}
                          onChange={(e) => agent.selectContractTemplate(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        >
                          {agent.contractTemplates.map((tpl, idx) => (
                            <option key={tpl.id} value={idx}>
                              {tpl.code} — {tpl.title} {tpl.isCustom ? '(Custom)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="contract-code-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Code
                          </label>
                          <input
                            id="contract-code-input"
                            data-testid="settings-contract-code-input"
                            type="text"
                            value={agent.contractCode}
                            onChange={(e) => agent.setContractCode(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <div className="col-span-2">
                          <label
                            htmlFor="contract-title-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Agreement Title
                          </label>
                          <input
                            id="contract-title-input"
                            data-testid="settings-contract-title-input"
                            type="text"
                            value={agent.contractTitle}
                            onChange={(e) => agent.setContractTitle(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="contract-partya-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Party A (Signer)
                          </label>
                          <input
                            id="contract-partya-input"
                            type="text"
                            value={agent.contractPartyA}
                            onChange={(e) => agent.setContractPartyA(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="contract-partyb-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Party B (Counterparty)
                          </label>
                          <input
                            id="contract-partyb-input"
                            type="text"
                            value={agent.contractPartyB}
                            onChange={(e) => agent.setContractPartyB(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="contract-jurisdiction-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Jurisdiction
                          </label>
                          <input
                            id="contract-jurisdiction-input"
                            type="text"
                            value={agent.contractJurisdiction}
                            onChange={(e) => agent.setContractJurisdiction(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="contract-date-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Effective Date
                          </label>
                          <input
                            id="contract-date-input"
                            type="text"
                            value={agent.contractDate}
                            onChange={(e) => agent.setContractDate(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="contract-body-input"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Contract Clauses
                        </label>
                        <textarea
                          id="contract-body-input"
                          data-testid="settings-contract-body-input"
                          rows={4}
                          value={agent.contractBody}
                          onChange={(e) => agent.setContractBody(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          data-testid="settings-contract-save-template-btn"
                          onClick={() => void agent.createCustomContractTemplate()}
                          className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#06B6D4] transition-colors duration-150 hover:bg-[#06B6D4]/25 cursor-pointer"
                        >
                          Save New Template
                        </button>
                        <button
                          type="button"
                          data-testid="settings-contract-seal-btn"
                          onClick={() => void agent.signAndSealContract()}
                          className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#10B981] transition-colors duration-150 hover:bg-[#10B981]/25 cursor-pointer"
                        >
                          Sign & Seal Contract
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 2FA TEXT INPUTS */}
                  {inputTab === '2fa' && (
                    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                        RFC 6238 2FA Authenticator Inputs
                      </div>
                      <div>
                        <label
                          htmlFor="tfa-account-label"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Authenticator Account Label
                        </label>
                        <input
                          id="tfa-account-label"
                          type="text"
                          value={agent.totpProfile.accountLabel}
                          onChange={(e) => agent.setAccountLabel(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div className="col-span-2">
                          <label
                            htmlFor="tfa-verify-input"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            6-Digit Verify Code
                          </label>
                          <input
                            id="tfa-verify-input"
                            data-testid="settings-2fa-verify-input"
                            type="text"
                            maxLength={6}
                            value={agent.verifyInput}
                            onChange={(e) =>
                              agent.setVerifyInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder={agent.totpCode}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs tracking-widest text-slate-100 tabular-nums outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => void agent.verifyTotpNow()}
                          className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                        >
                          Verify
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div className="col-span-2">
                          <label
                            htmlFor="tfa-import-seed"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Import Base32 Secret
                          </label>
                          <input
                            id="tfa-import-seed"
                            type="text"
                            value={agent.importSeedInput}
                            onChange={(e) => agent.setImportSeedInput(e.target.value.toUpperCase())}
                            placeholder="JBSWY3DPEHPK3PXP"
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs uppercase text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => void agent.importTotpSeed()}
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-[#06B6D4] cursor-pointer"
                        >
                          Import
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void agent.rotateTotpSeed()}
                        className="w-full rounded-lg border border-[#D99B38]/50 bg-[#D99B38]/10 px-3 py-1.5 font-mono text-[11px] text-[#D99B38] hover:bg-[#D99B38]/20 cursor-pointer"
                      >
                        Rotate 160-Bit Base32 Seed
                      </button>
                    </div>
                  )}

                  {/* DIGITAL SIGNATURE TEXT INPUTS */}
                  {inputTab === 'digital' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                        Digital Signature Attestation Inputs
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="dig-name"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Signer Name
                          </label>
                          <input
                            id="dig-name"
                            type="text"
                            value={agent.sigName}
                            onChange={(e) => agent.setSigName(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="dig-date"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Signing Date
                          </label>
                          <input
                            id="dig-date"
                            type="text"
                            value={agent.sigDate}
                            onChange={(e) => agent.setSigDate(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="dig-location"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Signing Location
                        </label>
                        <input
                          id="dig-location"
                          type="text"
                          value={agent.sigLocation}
                          onChange={(e) => agent.setSigLocation(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="dig-memo"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Attestation Memo
                        </label>
                        <textarea
                          id="dig-memo"
                          rows={2}
                          value={agent.sigMemo}
                          onChange={(e) => agent.setSigMemo(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void agent.handleSaveDigital()}
                        className="w-full rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                      >
                        Seal Digital Signature ({agent.activeHashAlg})
                      </button>
                    </div>
                  )}

                  {/* ANALOG PAPER TEXT INPUTS */}
                  {inputTab === 'analog' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                        Analog Wet-Ink Capture Inputs
                      </div>
                      <div>
                        <label
                          htmlFor="ana-title"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Document Title
                        </label>
                        <input
                          id="ana-title"
                          type="text"
                          value={agent.analogDocTitle}
                          onChange={(e) => agent.setAnalogDocTitle(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="ana-signer"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Wet-Ink Signer
                          </label>
                          <input
                            id="ana-signer"
                            type="text"
                            value={agent.analogSigner}
                            onChange={(e) => agent.setAnalogSigner(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="ana-loc"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Execution Location
                          </label>
                          <input
                            id="ana-loc"
                            type="text"
                            value={agent.analogLocation}
                            onChange={(e) => agent.setAnalogLocation(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="ana-notes"
                          className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                        >
                          Witness / Paper Notes
                        </label>
                        <textarea
                          id="ana-notes"
                          rows={2}
                          value={agent.analogNotes}
                          onChange={(e) => agent.setAnalogNotes(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void agent.handleSaveAnalog()}
                        className="w-full rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                      >
                        Seal Analog Proof to Crypt
                      </button>
                    </div>
                  )}

                  {/* CALCULATOR / CRYPT FILTER INPUTS */}
                  {inputTab === 'sim-crypt' && (
                    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="space-y-2">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          Calculator · RK4 Kuramoto & Qiskit Label
                        </div>
                        <input
                          id="sim-label-input"
                          data-testid="settings-sim-label-input"
                          type="text"
                          value={agent.simLabel}
                          onChange={(e) => agent.setSimLabel(e.target.value)}
                          placeholder="Experiment label…"
                          className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={agent.toggleSimRunning}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-[#06B6D4] cursor-pointer"
                          >
                            {agent.simRunning ? 'Pause RK4' : 'Run RK4'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void agent.saveSimulationSnapshot()}
                            className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-2.5 py-1.5 font-mono text-[11px] text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                          >
                            Snapshot to Crypt
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-800 pt-3 space-y-2">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          Crypt Explorer Search Filter
                        </div>
                        <div className="flex gap-2">
                          <input
                            id="crypt-search-input"
                            data-testid="settings-crypt-search-input"
                            type="text"
                            value={agent.cryptSearchQuery}
                            onChange={(e) => agent.setCryptSearchQuery(e.target.value)}
                            placeholder="Filter artifacts by title, hash, or kind…"
                            className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          {agent.cryptSearchQuery && (
                            <button
                              type="button"
                              onClick={() => agent.setCryptSearchQuery('')}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LIBRARIAN DASHBOARD INPUTS (Books, Members, Policy & Search) */}
                  {inputTab === 'library' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          Library CMS · Data Refinement &amp; Formulation
                        </span>
                        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090D16] p-0.5 font-mono text-[10px]">
                          {(['formulate', 'books', 'members', 'policy'] as const).map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => setLibSubTab(sub)}
                              className={`rounded-md px-2 py-0.5 uppercase cursor-pointer ${
                                libSubTab === sub
                                  ? 'bg-[#06B6D4]/20 text-[#06B6D4]'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {sub}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={agent.librarySearchQuery}
                          onChange={(e) => agent.setLibrarySearchQuery(e.target.value)}
                          placeholder="Filter .av Formulations, Books & Members…"
                          className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                        />
                        {agent.librarySearchQuery && (
                          <button
                            type="button"
                            onClick={() => agent.setLibrarySearchQuery('')}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[10px] text-slate-300 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {libSubTab === 'formulate' && (
                        <div
                          data-testid="settings-library-cms-formulate"
                          className="space-y-2 border-t border-slate-800 pt-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-slate-300">
                              .av Data Formulation → Data-Bank Mint
                            </span>
                            <div className="flex items-center gap-2">
                              {agent.selectedCmsRecord && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const r = agent.selectedCmsRecord!;
                                    setCmsEditId(r.id);
                                    setCmsTitle(r.title);
                                    setCmsChannel(r.channel);
                                    setCmsFormat(r.format);
                                    setCmsStage(r.stage);
                                    setCmsYield(r.projectedAvcYield);
                                    setCmsErpCode(r.linkedErpProjectCode);
                                    setCmsFormula(r.formulaSpec);
                                    setCmsBody(r.bodyDraft);
                                  }}
                                  className="font-mono text-[10px] text-[#06B6D4] hover:underline cursor-pointer"
                                >
                                  Load Selected
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setCmsEditId('');
                                  setCmsTitle('');
                                  setCmsBody('');
                                }}
                                className="font-mono text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                              >
                                + New Draft
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              data-testid="settings-cms-title"
                              value={cmsTitle}
                              onChange={(e) => setCmsTitle(e.target.value)}
                              placeholder="Formulation Title (e.g. Local Mesh Benchmark Spec)"
                              className="col-span-2 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <select
                              value={cmsChannel}
                              onChange={(e) => setCmsChannel(e.target.value as CmsContentChannel)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100"
                            >
                              <option value="Protocol Spec">Protocol Spec</option>
                              <option value="Research Monograph">Research Monograph</option>
                              <option value="Interactive Guide">Interactive Guide</option>
                              <option value="Media Broadcast">Media Broadcast</option>
                              <option value="Civic Dataset">Civic Dataset</option>
                            </select>
                            <select
                              value={cmsFormat}
                              onChange={(e) => setCmsFormat(e.target.value as CmsContentFormat)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100"
                            >
                              <option value="Blueprint .av">Blueprint .av</option>
                              <option value="EPUB Volume">EPUB Volume</option>
                              <option value="Audio-Visual Deck">Audio-Visual Deck</option>
                              <option value="Structured Dataset">Structured Dataset</option>
                            </select>
                            <select
                              value={cmsStage}
                              onChange={(e) => setCmsStage(e.target.value as CmsRefinementStage)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100"
                            >
                              {CMS_REFINEMENT_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-1.5">
                              <input
                                type="number"
                                min={100}
                                step={50}
                                value={cmsYield}
                                onChange={(e) => setCmsYield(Number(e.target.value) || 500)}
                                placeholder="ΛVC Yield"
                                className="w-1/2 rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-[#10B981]"
                              />
                              <input
                                type="text"
                                value={cmsErpCode}
                                onChange={(e) => setCmsErpCode(e.target.value)}
                                placeholder="PRJ-01"
                                className="w-1/2 rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-200"
                              />
                            </div>
                          </div>

                          <input
                            type="text"
                            value={cmsFormula}
                            onChange={(e) => setCmsFormula(e.target.value)}
                            placeholder="Formula / Schema Spec"
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[11px] text-[#818CF8] outline-none focus:border-[#06B6D4]"
                          />
                          <textarea
                            rows={2}
                            value={cmsBody}
                            onChange={(e) => setCmsBody(e.target.value)}
                            placeholder="Structured content body draft to refine and mint into the Data-Bank…"
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />

                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              data-testid="settings-cms-save-btn"
                              onClick={() =>
                                void agent.saveCmsRecord({
                                  id: cmsEditId || undefined,
                                  title: cmsTitle || 'Sovereign Local Data Formulation',
                                  channel: cmsChannel,
                                  format: cmsFormat,
                                  stage: cmsStage,
                                  projectedAvcYield: cmsYield,
                                  linkedErpProjectCode: cmsErpCode,
                                  formulaSpec: cmsFormula,
                                  bodyDraft: cmsBody,
                                })
                              }
                              className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/20 px-2 py-1.5 font-mono text-[10px] font-semibold text-[#06B6D4] cursor-pointer hover:bg-[#06B6D4]/30"
                            >
                              Save .av Draft
                            </button>
                            <button
                              type="button"
                              onClick={() => void agent.refineSelectedCmsRecord()}
                              className="rounded-lg border border-[#818CF8]/60 bg-[#818CF8]/20 px-2 py-1.5 font-mono text-[10px] text-[#818CF8] cursor-pointer hover:bg-[#818CF8]/30"
                            >
                              Refine +1 Stage
                            </button>
                            <button
                              type="button"
                              data-testid="settings-cms-publish-databank-btn"
                              onClick={() => void agent.publishSelectedCmsToDataBank()}
                              className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/20 px-2 py-1.5 font-mono text-[10px] font-semibold text-[#10B981] cursor-pointer hover:bg-[#10B981]/30"
                            >
                              Push → Data-Bank
                            </button>
                          </div>
                        </div>
                      )}

                      {libSubTab === 'books' && (
                        <div className="space-y-2 border-t border-slate-800 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-slate-400">
                              Catalog Book Entry
                            </span>
                            <div className="flex items-center gap-2">
                              {agent.selectedLibraryItem && (
                                <button
                                  type="button"
                                  onClick={() => void agent.checkoutLibraryBook()}
                                  className="font-mono text-[10px] text-[#10B981] hover:underline cursor-pointer"
                                >
                                  Checkout +1
                                </button>
                              )}
                              {agent.selectedLibraryItem && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const s = agent.selectedLibraryItem!;
                                    setLibEditId(s.id);
                                    setLibTitle(s.title);
                                    setLibAuthor(s.author);
                                    setLibFormat(s.format);
                                    setLibStatus(s.status);
                                    setLibCopyType(s.copyType);
                                    setLibTotalCopies(s.totalCopies);
                                    setLibTag(s.tag);
                                    setLibNotes(s.notes);
                                  }}
                                  className="font-mono text-[10px] text-slate-300 hover:text-[#06B6D4] cursor-pointer"
                                >
                                  Load Highlighted
                                </button>
                              )}
                            </div>
                          </div>
                          <input
                            type="text"
                            data-testid="settings-library-title-input"
                            value={libTitle}
                            onChange={(e) => setLibTitle(e.target.value)}
                            placeholder="Book / Work Title…"
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={libAuthor}
                              onChange={(e) => setLibAuthor(e.target.value)}
                              placeholder="Author / Source…"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <input
                              type="text"
                              value={libTag}
                              onChange={(e) => setLibTag(e.target.value)}
                              placeholder="Category Tag…"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={libFormat}
                              onChange={(e) => setLibFormat(e.target.value as LibraryFormat)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            >
                              <option value="Book">Book</option>
                              <option value="Paper">Paper</option>
                              <option value="Note">Note</option>
                              <option value="Bookmark">Bookmark</option>
                            </select>
                            <select
                              value={libCopyType}
                              onChange={(e) => setLibCopyType(e.target.value as LibraryCopyType)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            >
                              <option value="Physical">Physical</option>
                              <option value="Digital">Digital</option>
                              <option value="Both">Both</option>
                            </select>
                            <input
                              type="number"
                              min={1}
                              value={libTotalCopies}
                              onChange={(e) => setLibTotalCopies(Number(e.target.value) || 1)}
                              placeholder="Copies"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={libNotes}
                            onChange={(e) => setLibNotes(e.target.value)}
                            placeholder="Catalog synopsis & margin notes…"
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              data-testid="settings-library-save-btn"
                              onClick={() =>
                                void agent
                                  .saveLibraryItem({
                                    id: libEditId || undefined,
                                    title: libTitle,
                                    author: libAuthor,
                                    format: libFormat,
                                    tag: libTag,
                                    status: libStatus,
                                    copyType: libCopyType,
                                    totalCopies: libTotalCopies,
                                    notes: libNotes,
                                  })
                                  .then(() => {
                                    setLibEditId('');
                                    setLibTitle('');
                                    setLibAuthor('');
                                    setLibNotes('');
                                  })
                              }
                              className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-3 py-1.5 font-mono text-[11px] text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                            >
                              {libEditId ? 'Update Book' : 'Add Book'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void agent.sealLibraryToCrypt()}
                              className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[11px] text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                            >
                              Seal Snapshot
                            </button>
                          </div>
                        </div>
                      )}

                      {libSubTab === 'members' && (
                        <div className="space-y-2 border-t border-slate-800 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-slate-400">
                              Member & Fine Management
                            </span>
                            <div className="flex items-center gap-2">
                              {agent.selectedLibraryMember && (
                                <button
                                  type="button"
                                  onClick={() => void agent.settleMemberFine()}
                                  className="font-mono text-[10px] text-[#10B981] hover:underline cursor-pointer"
                                >
                                  Settle Fine
                                </button>
                              )}
                              {agent.selectedLibraryMember && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const m = agent.selectedLibraryMember!;
                                    setMemEditId(m.id);
                                    setMemCode(m.memberId);
                                    setMemName(m.name);
                                    setMemDept(m.department);
                                    setMemRole(m.role);
                                    setMemLoans(m.activeLoans);
                                    setMemOverdueDays(m.overdueDays);
                                    setMemFineAmount(m.fineAmount);
                                    setMemStatus(m.status);
                                  }}
                                  className="font-mono text-[10px] text-slate-300 hover:text-[#06B6D4] cursor-pointer"
                                >
                                  Load Highlighted
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={memCode}
                              onChange={(e) => setMemCode(e.target.value)}
                              placeholder="LIB-2601"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <input
                              type="text"
                              value={memName}
                              onChange={(e) => setMemName(e.target.value)}
                              placeholder="Member Full Name…"
                              className="col-span-2 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={memDept}
                              onChange={(e) => setMemDept(e.target.value)}
                              placeholder="Department…"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <select
                              value={memRole}
                              onChange={(e) => setMemRole(e.target.value as LibraryMemberRole)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            >
                              <option value="Student">Student</option>
                              <option value="Faculty">Faculty</option>
                              <option value="Researcher">Researcher</option>
                              <option value="Admin">Admin</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="number"
                              min={0}
                              value={memLoans}
                              onChange={(e) => setMemLoans(Number(e.target.value) || 0)}
                              placeholder="Loans"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <input
                              type="number"
                              min={0}
                              value={memOverdueDays}
                              onChange={(e) => setMemOverdueDays(Number(e.target.value) || 0)}
                              placeholder="Overdue d"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <select
                              value={memStatus}
                              onChange={(e) => setMemStatus(e.target.value as LibraryMemberStatus)}
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#06B6D4]"
                            >
                              <option value="Active">Active</option>
                              <option value="Overdue">Overdue</option>
                              <option value="Suspended">Suspended</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void agent
                                  .saveLibraryMember({
                                    id: memEditId || undefined,
                                    memberId: memCode,
                                    name: memName,
                                    department: memDept,
                                    role: memRole,
                                    activeLoans: memLoans,
                                    overdueDays: memOverdueDays,
                                    fineAmount: memFineAmount,
                                    status: memStatus,
                                  })
                                  .then(() => {
                                    setMemEditId('');
                                    setMemName('');
                                    setMemFineAmount(0);
                                  })
                              }
                              className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-3 py-1.5 font-mono text-[11px] text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                            >
                              {memEditId ? 'Update Member' : 'Add Member'}
                            </button>
                            {agent.selectedLibraryMember ? (
                              <button
                                type="button"
                                onClick={() => void agent.removeLibraryMember(agent.selectedLibraryMember!.id)}
                                className="rounded-lg border border-[#D45B6A]/60 bg-[#D45B6A]/15 px-3 py-1.5 font-mono text-[11px] text-[#D45B6A] hover:bg-[#D45B6A]/25 cursor-pointer"
                              >
                                Remove Highlighted
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void agent.sealLibraryToCrypt()}
                                className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[11px] text-[#10B981] cursor-pointer"
                              >
                                Seal Snapshot
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {libSubTab === 'policy' && (
                        <div className="space-y-2 border-t border-slate-800 pt-2">
                          <input
                            type="text"
                            value={polInstitution}
                            onChange={(e) => setPolInstitution(e.target.value)}
                            placeholder="Institution Header…"
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="number"
                              min={1}
                              value={polLoanDays}
                              onChange={(e) => setPolLoanDays(Number(e.target.value) || 14)}
                              placeholder="Loan Days"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <input
                              type="number"
                              min={0}
                              value={polDailyFine}
                              onChange={(e) => setPolDailyFine(Number(e.target.value) || 0)}
                              placeholder="Daily Fine"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                            <input
                              type="number"
                              min={1}
                              value={polMaxLoans}
                              onChange={(e) => setPolMaxLoans(Number(e.target.value) || 5)}
                              placeholder="Max Loans"
                              className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void agent.updateLibraryPolicy({
                                  institution: polInstitution,
                                  loanDays: polLoanDays,
                                  dailyFineAmount: polDailyFine,
                                  maxConcurrentLoans: polMaxLoans,
                                })
                              }
                              className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-3 py-1.5 font-mono text-[11px] text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                            >
                              Save Policy
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void agent.updateLibraryPolicy({
                                  rbacStrict: !agent.libraryPolicy.rbacStrict,
                                })
                              }
                              className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[11px] text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                            >
                              RBAC: {agent.libraryPolicy.rbacStrict ? 'Strict' : 'Standard'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DEVICE CMS (LEFT KNOB #06) — 100% CUSTOMIZABLE EXTERNAL DEVICE CONTENT */}
                  {inputTab === 'device-cms' && (
                    <div
                      data-testid="settings-device-cms-panel"
                      className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#EC4899]">
                          Device CMS (#06) · 100% Customizable Outside Vault
                        </span>
                        <span className="rounded border border-[#10B981]/40 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[9px] text-[#10B981]">
                          VAULT CORE LOCKED
                        </span>
                      </div>

                      {/* 1. Device Shell & Identity */}
                      <div className="space-y-2 rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                        <div className="font-mono text-[9.5px] uppercase text-[#06B6D4]">
                          1. External Device Shell &amp; Theme Identity
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            data-testid="settings-dcms-callsign"
                            value={dcmsCallSign}
                            onChange={(e) => setDcmsCallSign(e.target.value)}
                            placeholder="Station Call-Sign (e.g. ΛV-PRIME)"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#EC4899]"
                          />
                          <input
                            type="text"
                            value={dcmsBanner}
                            onChange={(e) => setDcmsBanner(e.target.value)}
                            placeholder="Workstation Banner"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#EC4899]"
                          />
                          <input
                            type="text"
                            value={dcmsEpubHeadline}
                            onChange={(e) => setDcmsEpubHeadline(e.target.value)}
                            placeholder="EPUB Channel Guide Headline"
                            className="col-span-2 rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#EC4899]"
                          />
                          <input
                            type="text"
                            value={dcmsTicker}
                            onChange={(e) => setDcmsTicker(e.target.value)}
                            placeholder="Broadcast Marquee Ticker"
                            className="col-span-2 rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 outline-none focus:border-[#EC4899]"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={dcmsAccentHex}
                              onChange={(e) => setDcmsAccentHex(e.target.value)}
                              className="h-7 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                            <span className="font-mono text-[10px] text-slate-300">
                              Primary {dcmsAccentHex}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={dcmsSecondaryHex}
                              onChange={(e) => setDcmsSecondaryHex(e.target.value)}
                              className="h-7 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                            <span className="font-mono text-[10px] text-slate-300">
                              Secondary {dcmsSecondaryHex}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid="settings-dcms-save-identity-btn"
                          onClick={() =>
                            void agent.updateDeviceCmsIdentity({
                              stationCallSign: dcmsCallSign,
                              workstationBanner: dcmsBanner,
                              epubGuideHeadline: dcmsEpubHeadline,
                              marqueeTicker: dcmsTicker,
                              defaultAccentHex: dcmsAccentHex,
                              defaultSecondaryHex: dcmsSecondaryHex,
                            })
                          }
                          className="w-full rounded-lg border border-[#EC4899]/50 bg-[#EC4899]/15 py-1.5 font-mono text-[10px] font-semibold text-[#EC4899] cursor-pointer hover:bg-[#EC4899]/25"
                        >
                          Apply Live Device Shell Identity
                        </button>
                      </div>

                      {/* 2. Welcome Intro & Broadcast Channels (CH 00-06) */}
                      <div className="space-y-2 rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-[#06B6D4]">
                          <span>2. Broadcast Channels &amp; Intro Scenes (CH 00–06)</span>
                          <select
                            value={dcmsChannelIdx}
                            onChange={(e) => {
                              const nextCh = Number(e.target.value);
                              setDcmsChannelIdx(nextCh);
                              setDcmsSlideIdx(0);
                              agent.selectDeviceChannel(nextCh);
                              const d = getBroadcastChannelDeck(nextCh);
                              setDcmsChShortName(d.shortName);
                              setDcmsChHeaderTitle(d.headerTitle);
                              setDcmsChWelcomeTitle(d.welcomeTitle);
                              setDcmsChWelcomeSubtitle(d.welcomeSubtitle);
                              const s0 = d.slides[0];
                              setDcmsSlideTitle(s0?.title ?? '');
                              setDcmsSlideHeadline(s0?.onScreenText ?? '');
                              setDcmsSlideNarration(s0?.narration ?? '');
                              setDcmsSlideAccent(s0?.accentHex ?? '#38bdf8');
                            }}
                            className="rounded border border-slate-700 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-100"
                          >
                            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                              <option key={idx} value={idx}>
                                CH 0{idx} · {getBroadcastChannelDeck(idx).shortName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={dcmsChShortName}
                            onChange={(e) => setDcmsChShortName(e.target.value)}
                            placeholder="Channel Short Name"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={dcmsChHeaderTitle}
                            onChange={(e) => setDcmsChHeaderTitle(e.target.value)}
                            placeholder="Header Title"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={dcmsChWelcomeTitle}
                            onChange={(e) => setDcmsChWelcomeTitle(e.target.value)}
                            placeholder="Welcome Title"
                            className="col-span-2 rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={dcmsChWelcomeSubtitle}
                            onChange={(e) => setDcmsChWelcomeSubtitle(e.target.value)}
                            placeholder="Welcome Subtitle"
                            className="col-span-2 rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void agent.updateDeviceCmsChannel(dcmsChannelIdx, {
                              shortName: dcmsChShortName,
                              headerTitle: dcmsChHeaderTitle,
                              welcomeTitle: dcmsChWelcomeTitle,
                              welcomeSubtitle: dcmsChWelcomeSubtitle,
                            })
                          }
                          className="w-full rounded-lg border border-[#06B6D4]/50 bg-[#06B6D4]/15 py-1 font-mono text-[10px] text-[#06B6D4] cursor-pointer"
                        >
                          Save CH 0{dcmsChannelIdx} Channel Deck
                        </button>

                        {/* Slide / Scene Editor */}
                        <div className="border-t border-slate-800 pt-2 space-y-1.5">
                          <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                            <span>Edit Active Scene / Slide</span>
                            <select
                              value={dcmsSlideIdx}
                              onChange={(e) => {
                                const sIdx = Number(e.target.value);
                                setDcmsSlideIdx(sIdx);
                                agent.selectDeviceSlide(sIdx);
                                const s = getBroadcastChannelDeck(dcmsChannelIdx).slides[sIdx];
                                setDcmsSlideTitle(s?.title ?? '');
                                setDcmsSlideHeadline(s?.onScreenText ?? '');
                                setDcmsSlideNarration(s?.narration ?? '');
                                setDcmsSlideAccent(s?.accentHex ?? '#38bdf8');
                              }}
                              className="rounded border border-slate-700 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-100"
                            >
                              {getBroadcastChannelDeck(dcmsChannelIdx).slides.map((s, idx) => (
                                <option key={s.slideNumber} value={idx}>
                                  Scene 0{idx + 1} · {s.title}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={dcmsSlideTitle}
                              onChange={(e) => setDcmsSlideTitle(e.target.value)}
                              placeholder="Scene Title"
                              className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                            />
                            <input
                              type="text"
                              value={dcmsSlideHeadline}
                              onChange={(e) => setDcmsSlideHeadline(e.target.value)}
                              placeholder="On-Screen Headline"
                              className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={dcmsSlideNarration}
                            onChange={(e) => setDcmsSlideNarration(e.target.value)}
                            placeholder="Scene voiceover narration & caption script…"
                            className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void agent.updateDeviceCmsSlide(dcmsChannelIdx, dcmsSlideIdx, {
                                title: dcmsSlideTitle,
                                onScreenText: dcmsSlideHeadline,
                                narration: dcmsSlideNarration,
                                accentHex: dcmsSlideAccent,
                              })
                            }
                            className="w-full rounded-lg border border-[#818CF8]/50 bg-[#818CF8]/15 py-1 font-mono text-[10px] text-[#818CF8] cursor-pointer"
                          >
                            Apply Scene 0{dcmsSlideIdx + 1} Override Live
                          </button>
                        </div>
                      </div>

                      {/* 3. External Global AV Studios (01-06 Outside Vault) */}
                      <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-[#06B6D4]">
                          <span>3. External Global AV Studios (01–06)</span>
                          <select
                            value={dcmsStudioIdx}
                            onChange={(e) => {
                              const idx = Number(e.target.value);
                              setDcmsStudioIdx(idx);
                              agent.selectDeviceStudio(idx);
                              const st = STUDIOS[idx] ?? STUDIOS[0];
                              const ov = agent.deviceCmsConfig.studioOverrides[idx];
                              setDcmsStudioName(ov?.name ?? st.name);
                              setDcmsStudioTagline(ov?.tagline ?? st.tagline);
                              setDcmsStudioAccent(ov?.accentHex ?? st.accentHex);
                            }}
                            className="rounded border border-slate-700 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-100"
                          >
                            {STUDIOS.map((st, idx) => (
                              <option key={st.id} value={idx}>
                                Studio {st.number} · {st.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={dcmsStudioName}
                            onChange={(e) => setDcmsStudioName(e.target.value)}
                            placeholder="Studio Display Name"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={dcmsStudioTagline}
                            onChange={(e) => setDcmsStudioTagline(e.target.value)}
                            placeholder="Studio Tagline"
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-xs text-slate-100"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void agent.updateDeviceCmsStudio(dcmsStudioIdx, {
                                name: dcmsStudioName,
                                tagline: dcmsStudioTagline,
                                accentHex: dcmsStudioAccent,
                              })
                            }
                            className="flex-1 rounded-lg border border-[#06B6D4]/50 bg-[#06B6D4]/15 py-1 font-mono text-[10px] text-[#06B6D4] cursor-pointer"
                          >
                            Save Studio 0{dcmsStudioIdx + 1}
                          </button>
                          <button
                            type="button"
                            onClick={() => void agent.resetDeviceCmsToDefaults()}
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1 font-mono text-[10px] text-slate-300 cursor-pointer"
                          >
                            Reset All
                          </button>
                          <button
                            type="button"
                            onClick={() => void agent.sealDeviceCmsToCrypt()}
                            className="rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-2.5 py-1 font-mono text-[10px] text-[#10B981] cursor-pointer"
                          >
                            Seal
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SOVEREIGN CRM .AV PAYLOAD EDITOR */}
                  {inputTab === 'crm' && (
                    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      {/* Header + Active Client Selector */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#22D3EE]">
                            Sovereign CRM · .AV Payload Editor
                          </div>
                          <div className="font-mono text-[9px] text-slate-400 tabular-nums">
                            {agent.crmSigningSuiteShort} · PROOF DEPTH {agent.crmProofDepth} · REMOTE CALLS: 0
                          </div>
                        </div>
                        <select
                          aria-label="Select Sovereign Client Artifact"
                          data-testid="settings-crm-client-select"
                          value={agent.selectedCrmClientIdx}
                          onChange={(e) => agent.selectCrmClient(Number(e.target.value))}
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-[10px] text-slate-200 outline-none focus:border-[#06B6D4]"
                        >
                          {agent.crmClients.map((client, idx) => (
                            <option key={client.id} value={idx}>
                              {client.name} ({client.consentStatus})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 1. Stage & Append Customer-Signed Client .av Grant */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                            1. Append Customer-Signed Client .av Grant
                          </span>
                          <span className="font-mono text-[9px] text-slate-500">
                            HARDWARE BTN 4 TRIGGERS APPEND
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            data-testid="settings-crm-name-input"
                            value={crmName}
                            onChange={(e) => setCrmName(e.target.value)}
                            placeholder="Client Full Name…"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                          <input
                            type="text"
                            data-testid="settings-crm-org-input"
                            value={crmOrg}
                            onChange={(e) => setCrmOrg(e.target.value)}
                            placeholder="Organization…"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={crmRole}
                            onChange={(e) => setCrmRole(e.target.value)}
                            placeholder="Role / Capacity…"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                          <input
                            type="text"
                            value={crmHandle}
                            onChange={(e) => setCrmHandle(e.target.value)}
                            placeholder="Sovereign handle (client@domain.av)…"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                        </div>
                        <input
                          type="text"
                          data-testid="settings-crm-scope-input"
                          value={crmConsentScope}
                          onChange={(e) => setCrmConsentScope(e.target.value)}
                          placeholder="Signed consent scope…"
                          className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                        />
                        <button
                          type="button"
                          data-testid="settings-crm-save-btn"
                          onClick={() =>
                            void agent
                              .appendNewCrmClientGrant({
                                name: crmName,
                                role: crmRole,
                                org: crmOrg,
                                handle: crmHandle,
                                consentScope: crmConsentScope,
                              })
                              .then(() => {
                                setCrmName('');
                                setCrmRole('');
                                setCrmOrg('');
                                setCrmHandle('');
                              })
                          }
                          className="w-full rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[11px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                        >
                          Sign &amp; Append New Client .av Artifact
                        </button>

                        {/* Extend Scope on Selected Client */}
                        {agent.selectedCrmClient && (
                          <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
                            <div className="flex items-center justify-between font-mono text-[9px] uppercase text-slate-400">
                              <span>
                                Extend Scope · {agent.selectedCrmClient.fileName}
                              </span>
                              <span
                                className={
                                  agent.selectedCrmClient.consentStatus === 'TOMBSTONE'
                                    ? 'text-[#FB923C]'
                                    : 'text-[#10B981]'
                                }
                              >
                                {agent.selectedCrmClient.consentStatus}
                              </span>
                            </div>
                            <div className="mt-1.5 flex gap-2">
                              <input
                                type="text"
                                data-testid="settings-crm-extend-scope-input"
                                value={agent.crmGrantScopeDraft}
                                onChange={(e) => agent.setCrmGrantScopeDraft(e.target.value)}
                                placeholder="Additional signed grant scope…"
                                className="flex-1 rounded-lg border border-slate-700 bg-[#0B1220] px-2.5 py-1 text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                              />
                              <button
                                type="button"
                                data-testid="settings-crm-extend-scope-btn"
                                onClick={() => void agent.appendSelectedCrmGrantScope()}
                                className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-2.5 py-1 font-mono text-[10px] uppercase text-[#22D3EE] hover:bg-[#06B6D4]/25 cursor-pointer"
                              >
                                Append Grant
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 2. Consent Tombstone (tombstone.av) Retraction Payload */}
                      <div className="space-y-2 border-t border-slate-800 pt-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#FB923C]">
                            2. Consent Tombstone (tombstone.av)
                          </span>
                          <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                            {agent.selectedCrmClient?.fileName ?? 'No client'}
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          data-testid="settings-crm-tombstone-reason-input"
                          value={agent.crmTombstoneReasonDraft}
                          onChange={(e) => agent.setCrmTombstoneReasonDraft(e.target.value)}
                          placeholder="Retraction notice recorded in tombstone.av…"
                          className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#FB923C]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            data-testid="settings-crm-retract-btn"
                            onClick={() => void agent.retractSelectedCrmClient()}
                            className="flex-1 rounded-lg border border-[#FB923C]/65 bg-[#FB923C]/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#FB923C] hover:bg-[#FB923C]/25 cursor-pointer"
                          >
                            Append tombstone.av (Retract)
                          </button>
                          <button
                            type="button"
                            data-testid="settings-crm-test-refusal-btn"
                            onClick={() => void agent.testCrmTombstoneRefusal()}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-[10px] uppercase text-slate-300 hover:border-[#EC4899]/60 hover:text-[#EC4899] cursor-pointer"
                          >
                            Test Refusal
                          </button>
                        </div>
                        {agent.crmLastRefusal && (
                          <div
                            data-testid="settings-crm-refusal-notice"
                            className="rounded-lg border border-[#FB923C]/50 bg-[#FB923C]/10 px-2.5 py-1.5 font-mono text-[10px] text-[#FDBA74]"
                          >
                            {agent.crmLastRefusal.message}
                          </div>
                        )}
                      </div>

                      {/* 3. Signed Communication (email.av) Reply Draft */}
                      <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                            3. Signed Comm Log Reply ({agent.selectedClientEmail?.fromAddress ?? 'client@corp.com'})
                          </span>
                          <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                            {agent.mailIdentity.address}
                          </span>
                        </div>
                        {agent.selectedCrmClient?.consentStatus === 'TOMBSTONE' && (
                          <div className="rounded-lg border border-[#FB923C]/45 bg-[#FB923C]/10 px-2.5 py-1 font-mono text-[9px] uppercase text-[#FB923C]">
                            SELECTED ARTIFACT IS TOMBSTONED — NEW OUTBOUND OPERATIONS REFUSED
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            data-testid="settings-crm-comm-reply-input"
                            value={agent.mailReplyDraft}
                            onChange={(e) => agent.setMailReplyDraft(e.target.value)}
                            placeholder="Draft client email.av reply (signed by Vault ed25519 key)…"
                            className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#10B981]"
                          />
                          <button
                            type="button"
                            data-testid="settings-crm-comm-send-btn"
                            onClick={() => void agent.sendSovereignEmailReply()}
                            className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1.5 font-mono text-[10px] uppercase text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                          >
                            Sign &amp; Send email.av
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ERP FINANCIAL KPI & PROJECT MANAGEMENT INPUTS */}
                  {inputTab === 'erp' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5">
                      <div className="space-y-2 border-b border-slate-800 pb-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                            ERP Financial KPIs & Liquidity
                          </span>
                          <span className="font-mono text-[10px] text-[#06B6D4]">
                            {agent.erpScenario}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Bank Balance $</span>
                            <input
                              type="number"
                              min={0}
                              value={agent.erpFinancials.bankBalanceUsd}
                              onChange={(e) =>
                                agent.updateErpFinancials({ bankBalanceUsd: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Working Capital $</span>
                            <input
                              type="number"
                              min={0}
                              value={agent.erpFinancials.workingCapitalUsd}
                              onChange={(e) =>
                                agent.updateErpFinancials({ workingCapitalUsd: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Gross Sales FY $</span>
                            <input
                              type="number"
                              min={0}
                              value={agent.erpFinancials.grossSalesFyUsd}
                              onChange={(e) =>
                                agent.updateErpFinancials({ grossSalesFyUsd: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Operating Cost FY $</span>
                            <input
                              type="number"
                              min={0}
                              value={agent.erpFinancials.operatingCostFyUsd}
                              onChange={(e) =>
                                agent.updateErpFinancials({ operatingCostFyUsd: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Cross Margin %</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={agent.erpFinancials.grossMarginOverridePct}
                              onChange={(e) =>
                                agent.updateErpFinancials({ grossMarginOverridePct: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Op Ratio %</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={agent.erpFinancials.operatingRatioOverridePct}
                              onChange={(e) =>
                                agent.updateErpFinancials({ operatingRatioOverridePct: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                          <div>
                            <span className="font-mono text-[9px] text-slate-400">Net Margin %</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={agent.erpFinancials.netMarginOverridePct}
                              onChange={(e) =>
                                agent.updateErpFinancials({ netMarginOverridePct: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#10B981]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => void agent.recordErpSale(5000)}
                            className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-2 py-1 font-mono text-[10px] text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                          >
                            + $5k Sale
                          </button>
                          <button
                            type="button"
                            onClick={() => void agent.cycleErpScenario()}
                            className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-2 py-1 font-mono text-[10px] text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                          >
                            Scenario
                          </button>
                          <button
                            type="button"
                            onClick={() => void agent.sealErpToCrypt()}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-[10px] text-slate-200 hover:border-[#10B981] cursor-pointer"
                          >
                            Seal Snapshot
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#D99B38]">
                          ERP Project & Resource Plan
                        </span>
                        {agent.selectedErpProject && (
                          <button
                            type="button"
                            onClick={() => {
                              const p = agent.selectedErpProject!;
                              setErpEditId(p.id);
                              setErpCode(p.code);
                              setErpTitle(p.title);
                              setErpOwner(p.owner);
                              setErpPhase(p.phase);
                              setErpProgress(p.progressPct);
                              setErpBudget(p.budgetUsd);
                              setErpSpent(p.spentUsd);
                              setErpDeadline(p.deadline);
                              setErpMilestone(p.milestoneNote);
                              setErpRisk(p.riskNote);
                              setErpVendorPo(p.vendorPo);
                            }}
                            className="font-mono text-[10px] text-slate-300 hover:text-[#D99B38] cursor-pointer"
                          >
                            Load Highlighted
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={erpCode}
                          onChange={(e) => setErpCode(e.target.value)}
                          placeholder="PRJ-05"
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        />
                        <input
                          type="text"
                          data-testid="settings-erp-title-input"
                          value={erpTitle}
                          onChange={(e) => setErpTitle(e.target.value)}
                          placeholder="Project Title…"
                          className="col-span-2 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={erpOwner}
                          onChange={(e) => setErpOwner(e.target.value)}
                          placeholder="Owner…"
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        />
                        <select
                          value={erpPhase}
                          onChange={(e) => setErpPhase(e.target.value as ErpPhase)}
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        >
                          <option value="Planned">Planned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Blocked">Blocked</option>
                          <option value="Done">Done</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <span className="font-mono text-[9px] text-slate-400">Progress %</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={erpProgress}
                            onChange={(e) => setErpProgress(Number(e.target.value))}
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                          />
                        </div>
                        <div>
                          <span className="font-mono text-[9px] text-slate-400">Budget $</span>
                          <input
                            type="number"
                            min={0}
                            value={erpBudget}
                            onChange={(e) => setErpBudget(Number(e.target.value))}
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                          />
                        </div>
                        <div>
                          <span className="font-mono text-[9px] text-slate-400">Spent $</span>
                          <input
                            type="number"
                            min={0}
                            value={erpSpent}
                            onChange={(e) => setErpSpent(Number(e.target.value))}
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={erpDeadline}
                          onChange={(e) => setErpDeadline(e.target.value)}
                          placeholder="YYYY-MM-DD"
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        />
                        <input
                          type="text"
                          value={erpVendorPo}
                          onChange={(e) => setErpVendorPo(e.target.value)}
                          placeholder="Vendor PO…"
                          className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                        />
                      </div>
                      <input
                        type="text"
                        value={erpMilestone}
                        onChange={(e) => setErpMilestone(e.target.value)}
                        placeholder="Milestone checkpoint note…"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                      />
                      <input
                        type="text"
                        value={erpRisk}
                        onChange={(e) => setErpRisk(e.target.value)}
                        placeholder="Risk / blocker note…"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-[#D99B38]"
                      />
                      <button
                        type="button"
                        data-testid="settings-erp-save-btn"
                        onClick={() =>
                          void agent
                            .saveErpProject({
                              id: erpEditId || undefined,
                              code: erpCode,
                              title: erpTitle,
                              owner: erpOwner,
                              phase: erpPhase,
                              progressPct: erpProgress,
                              budgetUsd: erpBudget,
                              spentUsd: erpSpent,
                              allocationPct: 20,
                              deadline: erpDeadline,
                              milestoneNote: erpMilestone,
                              riskNote: erpRisk,
                              vendorPo: erpVendorPo,
                            })
                            .then(() => {
                              setErpEditId('');
                              setErpTitle('');
                              setErpMilestone('');
                              setErpRisk('');
                            })
                        }
                        className="w-full rounded-lg border border-[#D99B38]/60 bg-[#D99B38]/15 px-3 py-1.5 font-mono text-[11px] font-medium text-[#D99B38] hover:bg-[#D99B38]/25 cursor-pointer"
                      >
                        {erpEditId ? 'Update Project' : 'Save ERP Project'}
                      </button>
                    </div>
                  )}

                  {/* REGISTRAR WORKBENCH & ED25519 INTERLOCK CONTROLS */}
                  {inputTab === 'hosting' && (
                    <div
                      data-testid="settings-registrar-panel"
                      className="space-y-3 rounded-xl border border-slate-800 bg-[#0F172A] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                          #04 REGISTRAR · Domain Contracts & Hardware Controls
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          ◄/► FOCUS #{agent.settingsFocusIdx + 1}
                        </span>
                      </div>

                      {/* ED25519 REVOCATION KILL-SWITCH CONFIRMATION INTERLOCK */}
                      <div
                        data-testid="settings-registrar-revocation-box"
                        className={`rounded-xl border p-3 ${
                          agent.pendingRevocation
                            ? 'border-red-500 bg-red-950/80 shadow-[0_0_20px_rgba(239,68,68,0.35)]'
                            : 'border-red-900/60 bg-[#14080b]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                          <span className="font-bold text-red-300">
                            Tombstone & Revocation Interlock (Ed25519 Kill Switch)
                          </span>
                          <span className="text-red-400">
                            {agent.pendingRevocation ? 'ARMED · AWAITING CONFIRM' : 'RED ZONE'}
                          </span>
                        </div>
                        <div className="mt-1.5 font-mono text-xs font-bold text-white">
                          Signing revocation with local ed25519 key. Action is final. Proceed?
                        </div>
                        <div className="mt-1 font-mono text-[10px] text-red-200/90">
                          Target:{' '}
                          <strong>
                            {agent.pendingRevocation?.domain ??
                              agent.selectedRegistrarDomain?.domain ??
                              'myapp.av'}
                          </strong>{' '}
                          (
                          {agent.pendingRevocation?.artifactId ??
                            agent.selectedRegistrarDomain?.activeHoloName}
                          ) — Generates permanent <span className="underline">tombstone.av</span>{' '}
                          proof and serves HTTP 410 Gone.
                        </div>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          {agent.pendingRevocation ? (
                            <>
                              <button
                                type="button"
                                data-testid="settings-registrar-confirm-revoke-btn"
                                onClick={() => void agent.confirmRegistrarTombstoneKillSwitch()}
                                className="rounded-lg border border-red-400 bg-red-600/90 px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-red-500 cursor-pointer"
                              >
                                Confirm Ed25519 Revocation (410 Gone)
                              </button>
                              <button
                                type="button"
                                data-testid="settings-registrar-cancel-revoke-btn"
                                onClick={() => agent.cancelRegistrarTombstoneKillSwitch()}
                                className="rounded-lg border border-slate-600 bg-[#090D16] px-3 py-1.5 font-mono text-[11px] text-slate-200 hover:border-slate-400 cursor-pointer"
                              >
                                Abort Kill Switch
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                data-testid="settings-registrar-arm-revoke-btn"
                                onClick={() => agent.requestRegistrarTombstoneKillSwitch()}
                                className="rounded-lg border border-red-500/80 bg-red-950/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-red-200 hover:bg-red-900/80 cursor-pointer"
                              >
                                Arm Kill Switch (BTN 4 · Record)
                              </button>
                              <button
                                type="button"
                                data-testid="settings-registrar-suspend-btn"
                                onClick={() => void agent.toggleRegistrar503Suspend()}
                                className="rounded-lg border border-amber-500/60 bg-amber-950/40 px-3 py-1.5 font-mono text-[11px] font-medium text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                              >
                                {agent.selectedRegistrarDomain?.suspended503
                                  ? 'Resume Domain (Clear 503)'
                                  : 'Mute / 503 Temporary Suspend'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* ACTIVE .AV DOMAIN SELECTOR & CONTRACT MODE GEARS */}
                      <div className="space-y-2 rounded-xl border border-slate-800 bg-[#090D16] p-3">
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                          <span className="text-slate-300">
                            Active .AV Domain (◄/► Tab Navigation)
                          </span>
                          <span className="text-[#06B6D4]">
                            {agent.selectedRegistrarDomain?.kappaLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {agent.registrarDomains.map((dom, idx) => {
                            const active = idx === agent.selectedRegistrarDomainIdx;
                            return (
                              <button
                                key={dom.id}
                                type="button"
                                data-testid={`settings-registrar-domain-${dom.domain}`}
                                onClick={() => agent.selectRegistrarDomain(idx)}
                                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                                  active
                                    ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-white'
                                    : 'border-slate-800 bg-[#0F172A] text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <span className="truncate font-semibold">{dom.domain}</span>
                                <span className="text-[9px] uppercase text-cyan-300">
                                  {dom.suspended503 ? '503' : dom.contractMode}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-1 font-mono text-[10px] uppercase text-slate-400">
                          Contract Editor Mode Gears (Physical Buttons 1 · 2 · 3)
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { mode: 'IMMUTABLE', btn: 'BTN 1' },
                              { mode: 'HEAD-POINTER', btn: 'BTN 2' },
                              { mode: 'PWEH-DAG', btn: 'BTN 3' },
                            ] as const
                          ).map((g) => {
                            const active = agent.selectedRegistrarDomain?.contractMode === g.mode;
                            return (
                              <button
                                key={g.mode}
                                type="button"
                                data-testid={`settings-registrar-mode-${g.mode}`}
                                onClick={() => void agent.setRegistrarContractMode(g.mode)}
                                className={`rounded-lg border px-2 py-1.5 font-mono text-[10px] font-semibold cursor-pointer ${
                                  active
                                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                    : 'border-slate-800 bg-[#0F172A] text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {g.btn} · {g.mode}
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            data-testid="settings-registrar-resign-btn"
                            onClick={() => void agent.resignRegistrarContractEd25519()}
                            className="rounded-lg border border-amber-500/60 bg-amber-500/15 px-2.5 py-1.5 font-mono text-[10.5px] font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                          >
                            BTN 4 (Record): Re-Sign Ed25519
                          </button>
                          <button
                            type="button"
                            data-testid="settings-registrar-trust-btn"
                            onClick={() => void agent.runRegistrarTrustSync()}
                            className="rounded-lg border border-[#06B6D4]/60 bg-[#06B6D4]/15 px-2.5 py-1.5 font-mono text-[10.5px] font-medium text-[#06B6D4] hover:bg-[#06B6D4]/25 cursor-pointer"
                          >
                            BTN 6 (Loop): npm run trust
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <button
                            type="button"
                            data-testid="settings-registrar-publish-holo-btn"
                            onClick={() => void agent.publishHoloToRegistrarDomain()}
                            className="rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-2.5 py-1.5 font-mono text-[10.5px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                          >
                            BTN 2 (Play): Publish .holo
                          </button>
                          <button
                            type="button"
                            data-testid="settings-registrar-flush-dns-btn"
                            onClick={() => void agent.flushRegistrarLocalDnsCache()}
                            className="rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 font-mono text-[10.5px] text-slate-200 hover:border-[#06B6D4] cursor-pointer"
                          >
                            BTN 3 (FF): Flush DNS Cache
                          </button>
                        </div>
                      </div>

                      {/* LEGACY / CUSTOM ROUTE ASSIGNMENT COMPATIBILITY */}
                      <div className="space-y-2 border-t border-slate-800 pt-2.5">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          Assign Artifact or Dossier Route
                        </div>
                        <div>
                          <label
                            htmlFor="host-site-select"
                            className="block font-mono text-[10px] uppercase tracking-wider text-slate-400"
                          >
                            Target Hosting Slot
                          </label>
                          <select
                            id="host-site-select"
                            data-testid="settings-hosting-site-select"
                            value={hostSiteId}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHostSiteId(val);
                              const existing = agent.hostingSites.find((s) => s.id === val);
                              if (existing) {
                                setHostDomain(existing.domain);
                                setHostRoute(existing.routePath);
                                setHostEnv(existing.environment);
                              } else {
                                setHostDomain('custom.avprime.local');
                                setHostRoute('/');
                                setHostEnv('Staging');
                              }
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          >
                            {agent.hostingSites.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.domain}
                                {s.routePath} ({s.environment})
                              </option>
                            ))}
                            <option value="new">+ Create New Domain Route…</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            data-testid="settings-hosting-domain-input"
                            value={hostDomain}
                            onChange={(e) => setHostDomain(e.target.value)}
                            placeholder="domain.avprime.local"
                            className="col-span-2 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                          <input
                            type="text"
                            value={hostRoute}
                            onChange={(e) => setHostRoute(e.target.value)}
                            placeholder="/route"
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={hostEnv}
                            onChange={(e) => setHostEnv(e.target.value as HostingEnv)}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          >
                            <option value="Production">Production</option>
                            <option value="Staging">Staging</option>
                            <option value="Preview">Preview</option>
                          </select>
                          <select
                            data-testid="settings-hosting-target-select"
                            value={hostTargetChoice}
                            onChange={(e) => setHostTargetChoice(e.target.value)}
                            className="rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-[#06B6D4]"
                          >
                            <optgroup label="Personal Library Dossiers">
                              {agent.libraryItems.map((lib) => (
                                <option key={lib.id} value={`lib:${lib.id}`}>
                                  LIB · {lib.title.slice(0, 26)}
                                </option>
                              ))}
                            </optgroup>
                            {agent.vault.length > 0 && (
                              <optgroup label="Crypt Sealed Artifacts">
                                {agent.vault.map((v) => (
                                  <option key={v.id} value={`crypt:${v.id}`}>
                                    CRYPT · {v.kind.toUpperCase()} ({v.id.slice(0, 8)})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <optgroup label="Workstation Manifest">
                              <option value="custom:manifest-v1">CUSTOM · VΛULT Manifest v1</option>
                            </optgroup>
                          </select>
                        </div>

                        <button
                          type="button"
                          data-testid="settings-hosting-assign-btn"
                          onClick={() => {
                            const [kindRaw, targetId] = hostTargetChoice.split(':');
                            let assignedKind: HostingTargetKind = 'Custom';
                            let assignedLabel = 'VΛULT Verification Manifest v1';
                            let assignedDigest: string | undefined;
                            if (kindRaw === 'lib') {
                              const item = agent.libraryItems.find((i) => i.id === targetId);
                              assignedKind = 'Library';
                              assignedLabel = item?.title || 'Library Entry';
                            } else if (kindRaw === 'crypt') {
                              const entry = agent.vault.find((v) => v.id === targetId);
                              assignedKind = 'Crypt';
                              if (entry) {
                                assignedLabel =
                                  entry.kind === 'contract'
                                    ? `${entry.templateCode} · ${entry.title}`
                                    : entry.kind === 'simulation'
                                      ? entry.label
                                      : entry.kind === 'analog'
                                        ? entry.documentTitle
                                        : entry.kind === 'artifact'
                                          ? entry.fileName
                                          : entry.name;
                                assignedDigest =
                                  entry.kind === 'analog' || entry.kind === 'artifact'
                                    ? entry.fileSha256
                                    : entry.digestHex;
                              }
                            }
                            const finalId =
                              hostSiteId === 'new' ? `host-${Date.now().toString(36)}` : hostSiteId;
                            void agent.assignHostingTarget({
                              siteId: finalId,
                              domain: hostDomain,
                              routePath: hostRoute,
                              environment: hostEnv,
                              assignedKind,
                              assignedId: targetId || 'manifest',
                              assignedLabel,
                              assignedDigest,
                            });
                          }}
                          className="w-full rounded-lg border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-2 font-mono text-[11px] font-medium text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                        >
                          Assign Target & Deploy Route
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[0.16em] text-slate-400 uppercase">
                        Active Vault Seal
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#10B981]/35 bg-[#10B981]/15 px-2 py-0.5 font-mono text-[10px] text-[#10B981] uppercase">
                        <ShieldCheck className="h-3 w-3" />
                        {agent.activeHashAlg}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-slate-100">{authUser.name}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-400 break-all">
                        {agent.totpProfile.accountLabel}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                        <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                          RFC 6238 Token ({totpRemaining}s)
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tracking-widest text-[#10B981] tabular-nums">
                          {liveTotp.slice(0, 3)} {liveTotp.slice(3)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                        <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                          Crypt Artifacts
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold text-[#06B6D4] tabular-nums">
                          {agent.vault.length} {agent.vault.length === 1 ? 'RECORD' : 'RECORDS'}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2">
                      <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                        Key Fingerprint ({agent.activeHashAlg})
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-slate-200 tabular-nums">
                        {keyFingerprint || 'Computing digest…'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="vault-reconfigure-btn"
                    onClick={() => {
                      setReconfiguring(true);
                      onOpenCryptSetup();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0F172A] px-4 py-2 text-xs font-medium text-slate-200 transition-colors duration-150 hover:border-[#06B6D4] hover:text-white cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#06B6D4]" />
                    <span>Re-Key / Reconfigure Cryptographic Vault</span>
                  </button>
                </div>
              )}

              {/* Shared Quick Navigation & Utilities */}
              <div className="space-y-2 border-t border-slate-800 pt-3">
                {!isAgentMode ? (
                  <button
                    type="button"
                    data-testid="settings-enter-agent-btn"
                    onClick={onOpenAgentStudio}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#10B981]/70 bg-[#10B981]/20 px-4 py-2.5 text-sm font-semibold tracking-wide text-emerald-100 transition-colors duration-150 hover:bg-[#10B981]/30 cursor-pointer"
                  >
                    <Fingerprint className="h-4 w-4" />
                    <span>Enter VΛULT</span>
                  </button>
                ) : (
                  onExitToHome && (
                    <button
                      type="button"
                      data-testid="settings-exit-vault-btn"
                      onClick={onExitToHome}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0F172A] px-4 py-2 text-xs font-medium text-slate-200 transition-colors duration-150 hover:border-slate-500 cursor-pointer"
                    >
                      <Home className="h-3.5 w-3.5 text-[#06B6D4]" />
                      <span>Exit Vault to Home Display</span>
                    </button>
                  )
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onToggleAudio}
                    className={`rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-colors duration-150 cursor-pointer ${
                      audioEnabled
                        ? 'border-[#06B6D4]/60 bg-[#06B6D4]/15 text-cyan-200'
                        : 'border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Audio: {audioEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTalkBack}
                    className={`rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-colors duration-150 cursor-pointer ${
                      talkBackEnabled
                        ? 'border-[#10B981]/60 bg-[#10B981]/15 text-emerald-200'
                        : 'border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Speech: {talkBackEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="settings-signout-btn"
                  onClick={onSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D45B6A]/45 bg-[#D45B6A]/15 px-4 py-2 text-xs font-semibold tracking-wide text-rose-200 transition-colors duration-150 hover:bg-[#D45B6A]/25 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Lock Cryptographic Vault</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleProvisionSubmit(e)}
              className="grid grid-cols-1 gap-3.5 lg:grid-cols-12"
              noValidate
            >
              {/* LEFT COLUMN: Hardware Knobs (Left Knob = Seed Mode, Right Knob = Cipher Suite) & Live Telemetry */}
              <div className="space-y-3 lg:col-span-6">
                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase">
                    <span>Left Knob [DIAL L] · Seed Source Mode</span>
                    <span className="text-[#10B981]">
                      {setupMode === 'import' ? '02 IMPORT SEED' : '01 INITIALIZE VAULT'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-[#090D16] p-1">
                    <button
                      type="button"
                      data-testid="vault-tab-create"
                      onClick={() => {
                        onChangeCryptSetupMode('create');
                        setErrorMsg('');
                      }}
                      className={`rounded-md py-1.5 font-mono text-[11px] font-semibold tracking-wider uppercase transition-colors cursor-pointer ${
                        setupMode === 'create'
                          ? 'border border-[#10B981]/60 bg-[#10B981]/15 text-[#10B981]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      01 Initialize Vault
                    </button>
                    <button
                      type="button"
                      data-testid="vault-tab-import"
                      onClick={() => {
                        onChangeCryptSetupMode('import');
                        setErrorMsg('');
                      }}
                      className={`rounded-md py-1.5 font-mono text-[11px] font-semibold tracking-wider uppercase transition-colors cursor-pointer ${
                        setupMode === 'import'
                          ? 'border border-[#06B6D4]/60 bg-[#06B6D4]/15 text-[#06B6D4]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      02 Import Seed
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase">
                    <span>Right Knob [DIAL R] · Primary Cipher Suite</span>
                    <span className="text-[#10B981]">{selectedAlg}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {HASH_ALGORITHMS.map((alg, idx) => {
                      const active = alg === selectedAlg;
                      return (
                        <button
                          key={alg}
                          type="button"
                          data-testid={`vault-cipher-${alg}`}
                          onClick={() => onChangeHashAlgIndex(idx)}
                          className={`rounded-lg border px-1 py-1.5 font-mono text-[10px] tracking-tight transition-colors cursor-pointer ${
                            active
                              ? 'border-[#10B981]/80 bg-[#10B981]/15 text-emerald-200'
                              : 'border-slate-800 bg-[#090D16] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          {shortAlgName(alg)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase">
                      {setupMode === 'import'
                        ? 'Active Base32 Seed Buffer'
                        : '160-Bit CSPRNG Base32 Seed'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="vault-setup-reveal-btn"
                        aria-label={revealSeed ? 'Mask seed' : 'Reveal seed'}
                        onClick={() => setRevealSeed((v) => !v)}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 bg-[#090D16] text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
                      >
                        {revealSeed ? (
                          <EyeOff className="h-3 w-3" />
                        ) : (
                          <Eye className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        data-testid="vault-setup-copy-btn"
                        aria-label="Copy Base32 seed"
                        onClick={() => void handleCopySeed()}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 bg-[#090D16] text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
                      >
                        {copiedSeed ? (
                          <Check className="h-3 w-3 text-[#10B981]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        data-testid="vault-setup-roll-entropy-btn"
                        onClick={handleRollEntropy}
                        className="flex h-6 items-center gap-1 rounded-md border border-[#10B981]/45 bg-[#10B981]/15 px-2 font-mono text-[10px] text-[#10B981] hover:bg-[#10B981]/25 cursor-pointer"
                      >
                        <RefreshCw className="h-2.5 w-2.5" />
                        <span>Roll</span>
                      </button>
                    </div>
                  </div>
                  <div
                    data-testid="vault-setup-seed-display"
                    className="break-all rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-2 font-mono text-xs tracking-wider text-emerald-200 tabular-nums"
                  >
                    {maskedSeedDisplay}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <span>Live Key Fingerprint ({selectedAlg})</span>
                    <span className="text-[#10B981] tabular-nums">
                      TOTP {liveTotp.slice(0, 3)} {liveTotp.slice(3)} ({totpRemaining}s)
                    </span>
                  </div>
                  <div
                    data-testid="vault-setup-fingerprint"
                    className="break-all font-mono text-[11px] leading-relaxed text-slate-200 tabular-nums"
                  >
                    {keyFingerprint || 'Deriving cryptographic digest…'}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Settings [⚙] Input Box Entries Controller & Play [▶] Vault Entry Button */}
              <div className="flex flex-col justify-between space-y-3 rounded-xl border border-slate-800 bg-[#0B111E] p-3.5 lg:col-span-6">
                <div className="space-y-3">
                  <div
                    data-testid="crypt-settings-input-controller"
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-[10px] uppercase tracking-wider ${
                      settingsInputsActive
                        ? 'border-[#06B6D4]/70 bg-[#06B6D4]/15 text-cyan-100'
                        : 'border-slate-800 bg-[#090D16] text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Settings className="h-3.5 w-3.5 text-[#06B6D4]" />
                      <span>
                        Settings [⚙] Input Box Controller ·{' '}
                        {activeCryptInputs[cryptInputFocusIdx % activeCryptInputs.length]?.label ??
                          '01 · Operator Alias'}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="crypt-step-input-btn"
                      onClick={() => focusCryptInputAt(cryptInputFocusIdx + 1)}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[9px] text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      Next Entry [⚙]
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vault-operator-alias"
                        className="block font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase"
                      >
                        01 · Operator Alias
                      </label>
                      <input
                        ref={aliasInputRef}
                        id="vault-operator-alias"
                        data-testid="vault-setup-alias-input"
                        type="text"
                        value={operatorAlias}
                        onFocus={() => setCryptInputFocusIdx(0)}
                        onChange={(e) => setOperatorAlias(e.target.value)}
                        placeholder="Operator PRIME"
                        className={`mt-1 w-full rounded-lg border bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#06B6D4] ${
                          settingsInputsActive && cryptInputFocusIdx === 0
                            ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/50'
                            : 'border-slate-700/90'
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="vault-account-label"
                        className="block font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase"
                      >
                        02 · Vault Namespace
                      </label>
                      <input
                        ref={namespaceInputRef}
                        id="vault-account-label"
                        data-testid="vault-setup-namespace-input"
                        type="text"
                        value={accountLabel}
                        onFocus={() => setCryptInputFocusIdx(1)}
                        onChange={(e) => setAccountLabel(e.target.value)}
                        placeholder="operator@avprime.local"
                        className={`mt-1 w-full rounded-lg border bg-[#0F172A] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#06B6D4] ${
                          settingsInputsActive && cryptInputFocusIdx === 1
                            ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/50'
                            : 'border-slate-700/90'
                        }`}
                      />
                    </div>
                  </div>

                  {setupMode === 'import' && (
                    <div>
                      <label
                        htmlFor="vault-import-seed"
                        className="block font-mono text-[10px] tracking-[0.14em] text-cyan-300 uppercase"
                      >
                        03 · Paste Existing Base32 Seed (A–Z, 2–7)
                      </label>
                      <input
                        ref={importSeedInputRef}
                        id="vault-import-seed"
                        data-testid="vault-setup-import-input"
                        type="text"
                        required
                        value={importSeedRaw}
                        onFocus={() => setCryptInputFocusIdx(2)}
                        onChange={(e) => setImportSeedRaw(e.target.value)}
                        placeholder="JBSWY3DPEHPK3PXP..."
                        className={`mt-1 w-full rounded-lg border bg-[#0F172A] px-3 py-2 font-mono text-xs uppercase tracking-wider text-slate-100 placeholder-slate-600 outline-none focus:border-[#06B6D4] ${
                          settingsInputsActive && cryptInputFocusIdx === 2
                            ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/50'
                            : 'border-slate-700/90'
                        }`}
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="vault-passphrase"
                      className="block font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase"
                    >
                      {setupMode === 'import' ? '04' : '03'} · Local Key Passphrase (Optional Salt)
                    </label>
                    <input
                      ref={passphraseInputRef}
                      id="vault-passphrase"
                      data-testid="vault-setup-passphrase-input"
                      type="password"
                      value={passphrase}
                      onFocus={() => setCryptInputFocusIdx(setupMode === 'import' ? 3 : 2)}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="Optional local entropy salt…"
                      autoComplete="new-password"
                      className={`mt-1 w-full rounded-lg border bg-[#0F172A] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#06B6D4] ${
                        settingsInputsActive &&
                        cryptInputFocusIdx === (setupMode === 'import' ? 3 : 2)
                          ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/50'
                          : 'border-slate-700/90'
                      }`}
                    />
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      data-testid="login-error-alert"
                      className="rounded-lg border border-[#D45B6A]/45 bg-[#D45B6A]/15 px-3 py-2 text-xs text-rose-200"
                    >
                      {errorMsg}
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                    <span>PLAY [▶] BUTTON = ENTRY FOR VΛULT</span>
                    <span className="text-slate-400">READY TO SEAL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {reconfiguring && authUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setReconfiguring(false);
                          onClose();
                        }}
                        className="rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2.5 text-xs font-medium text-slate-300 hover:border-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      data-testid="vault-setup-submit-btn"
                      disabled={submitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#10B981]/80 bg-[#10B981]/20 px-4 py-2.5 text-sm font-semibold tracking-wide text-emerald-100 transition-colors hover:bg-[#10B981]/30 disabled:opacity-50 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>
                        {submitting
                          ? 'Sealing Vault…'
                          : setupMode === 'import'
                            ? 'Play [▶] · Import Seed & Enter VΛULT'
                            : 'Play [▶] · Initialize & Enter VΛULT'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
