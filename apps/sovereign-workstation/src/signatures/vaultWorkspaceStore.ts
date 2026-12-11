export type LibraryFormat = 'Book' | 'Paper' | 'Note' | 'Bookmark';
export type LibraryStatus = 'Reading' | 'Reference' | 'Queue' | 'Archived';
export type LibraryCopyType = 'Physical' | 'Digital' | 'Both';

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  format: LibraryFormat;
  tag: string;
  status: LibraryStatus;
  notes: string;
  citation: string;
  url?: string;
  copyType: LibraryCopyType;
  availableCopies: number;
  totalCopies: number;
  checkouts: number;
  dotColor: string;
  updatedAt: string;
}

export type LibraryMemberRole = 'Student' | 'Faculty' | 'Researcher' | 'Admin';
export type LibraryMemberStatus = 'Active' | 'Overdue' | 'Suspended';

export interface LibraryMember {
  id: string;
  memberId: string;
  name: string;
  department: string;
  role: LibraryMemberRole;
  activeLoans: number;
  overdueDays: number;
  fineAmount: number;
  status: LibraryMemberStatus;
  joinedAt: string;
}

export interface LibraryPolicy {
  institution: string;
  loanDays: number;
  dailyFineAmount: number;
  maxConcurrentLoans: number;
  wifiEnabled: boolean;
  rbacStrict: boolean;
}

export type CrmStage = 'Lead' | 'Active' | 'Partner' | 'Alumni';
export type CrmTier = 'Core' | 'Advisor' | 'Community';

export interface CrmContact {
  id: string;
  name: string;
  role: string;
  org: string;
  handle: string;
  stage: CrmStage;
  tier: CrmTier;
  lastTouch: string;
  nextAction: string;
  notes: string;
  updatedAt: string;
}

export type ErpPhase = 'Planned' | 'In Progress' | 'Blocked' | 'Done';

export interface ErpProject {
  id: string;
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
  updatedAt: string;
}

export type ErpScenario = 'Base' | 'Growth +12%' | 'Stress -10%';

export interface ErpFinancials {
  bankBalanceUsd: number;
  workingCapitalUsd: number;
  grossSalesFyUsd: number;
  grossSalesPrevUsd: number;
  operatingCostFyUsd: number;
  operatingCostPrevUsd: number;
  rdToolingFyUsd: number;
  rdToolingPrevUsd: number;
  capitalReserveFyUsd: number;
  capitalReservePrevUsd: number;
  grossMarginTargetPct: number;
  operatingRatioTargetPct: number;
  netMarginTargetPct: number;
  grossMarginOverridePct: number;
  operatingRatioOverridePct: number;
  netMarginOverridePct: number;
  salesDeltaUsd: number;
}

export interface ErpMonthlySalesPoint {
  month: string;
  actualK: number;
  plannedK: number;
  prevYearK: number;
}

export interface ErpMonthlyLiquidityPoint {
  month: string;
  cashOutK: number;
  cashInK: number;
  netAmountK: number;
}

export interface ErpIncomeExpenseRow {
  accountClass: string;
  fyidK: number;
  prevYearK: number;
}

export interface ErpHealthSummary {
  timeText: string;
  tasksText: string;
  workloadText: string;
  progressText: string;
  costText: string;
}

export interface ErpTaskBreakdown {
  notStarted: number;
  complete: number;
  inProgress: number;
  total: number;
}

export type ErpGeneralPhaseLabel =
  | 'Contracts'
  | 'Design'
  | 'Procurement'
  | 'Execution'
  | 'QA Review'
  | 'Project Closeout';

export interface ErpPhaseProgressRow {
  label: ErpGeneralPhaseLabel;
  pct: number;
  colorHex: string;
}

export interface ErpTimeVariance {
  plannedCompletionPct: number;
  actualCompletionPct: number;
  variancePct: number;
  status: 'Ahead' | 'Behind' | 'On Time';
}

export interface ErpCostComparison {
  actualK: number;
  plannedK: number;
  budgetK: number;
  underBudgetPct: number;
}

export interface ErpWorkloadMember {
  name: string;
  roleLabel: string;
  completed: number;
  remaining: number;
  overdue: number;
}

export interface ErpDashboardMetrics {
  scenario: ErpScenario;
  crossProfitMarginPct: number;
  crossProfitTargetPct: number;
  operatingRatioPct: number;
  operatingRatioTargetPct: number;
  netProfitMarginPct: number;
  netProfitTargetPct: number;
  totalBankBalanceUsd: number;
  workingCapitalUsd: number;
  monthlySales: ErpMonthlySalesPoint[];
  monthlyLiquidity: ErpMonthlyLiquidityPoint[];
  incomeExpenses: ErpIncomeExpenseRow[];
  totalPortfolioBudgetUsd: number;
  totalPortfolioSpentUsd: number;
  healthSummary: ErpHealthSummary;
  taskBreakdown: ErpTaskBreakdown;
  phaseProgress: ErpPhaseProgressRow[];
  timeVariance: ErpTimeVariance;
  costComparison: ErpCostComparison;
  teamWorkload: ErpWorkloadMember[];
}

export type HostingEnv = 'Production' | 'Staging' | 'Preview';
export type HostingTargetKind = 'Crypt' | 'Library' | 'Custom';

export interface HostingSite {
  id: string;
  domain: string;
  routePath: string;
  environment: HostingEnv;
  tlsStatus: 'Issued' | 'Pending';
  region: string;
  assignedKind: HostingTargetKind;
  assignedId: string;
  assignedLabel: string;
  assignedDigest: string;
  releaseNum: number;
  updatedAt: string;
}

const STORAGE_LIBRARY = 'avprime_vault_library_v2';
const STORAGE_LIB_MEMBERS = 'avprime_vault_lib_members_v1';
const STORAGE_LIB_POLICY = 'avprime_vault_lib_policy_v1';
const STORAGE_CRM = 'avprime_vault_crm_v1';
const STORAGE_ERP = 'avprime_vault_erp_v1';
const STORAGE_ERP_FINANCIALS = 'avprime_vault_erp_financials_v1';
const STORAGE_HOSTING = 'avprime_vault_hosting_v1';

export const DEFAULT_LIBRARY_ITEMS: readonly LibraryItem[] = [
  {
    id: 'lib-101',
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    format: 'Book',
    tag: 'Literature',
    status: 'Reading',
    notes: 'Most circulated fiction volume across campus reading lounges.',
    citation: '@book{coelho1988alchemist, title={The Alchemist}, author={Coelho, Paulo}, year={1988}}',
    copyType: 'Both',
    availableCopies: 4,
    totalCopies: 12,
    checkouts: 214,
    dotColor: '#818CF8',
    updatedAt: '2026-04-08T10:15:00.000Z',
  },
  {
    id: 'lib-102',
    title: 'Atomic Habits',
    author: 'James Clear',
    format: 'Book',
    tag: 'Productivity',
    status: 'Reference',
    notes: 'Compounding behavioral systems & daily habit verification loops.',
    citation: '@book{clear2018atomic, title={Atomic Habits}, author={Clear, James}, year={2018}}',
    copyType: 'Both',
    availableCopies: 5,
    totalCopies: 10,
    checkouts: 193,
    dotColor: '#94A3B8',
    updatedAt: '2026-04-08T09:40:00.000Z',
  },
  {
    id: 'lib-103',
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    format: 'Book',
    tag: 'History',
    status: 'Reference',
    notes: 'Macro-historical synthesis of cognitive, agricultural & scientific eras.',
    citation: '@book{harari2014sapiens, title={Sapiens: A Brief History of Humankind}, author={Harari, Yuval Noah}, year={2014}}',
    copyType: 'Physical',
    availableCopies: 3,
    totalCopies: 9,
    checkouts: 176,
    dotColor: '#10B981',
    updatedAt: '2026-04-07T16:20:00.000Z',
  },
  {
    id: 'lib-104',
    title: 'Rich Dad Poor Dad',
    author: 'Robert T. Kiyosaki',
    format: 'Book',
    tag: 'Finance',
    status: 'Queue',
    notes: 'Personal asset allocation, ledger literacy, and capital stewardship.',
    citation: '@book{kiyosaki1997rich, title={Rich Dad Poor Dad}, author={Kiyosaki, Robert}, year={1997}}',
    copyType: 'Physical',
    availableCopies: 2,
    totalCopies: 8,
    checkouts: 155,
    dotColor: '#D45B6A',
    updatedAt: '2026-04-07T11:10:00.000Z',
  },
  {
    id: 'lib-105',
    title: '1984',
    author: 'George Orwell',
    format: 'Book',
    tag: 'Classics',
    status: 'Reference',
    notes: 'Canonical political dystopia examining surveillance & archival memory.',
    citation: '@book{orwell1949nineteen, title={Nineteen Eighty-Four}, author={Orwell, George}, year={1949}}',
    copyType: 'Both',
    availableCopies: 6,
    totalCopies: 11,
    checkouts: 139,
    dotColor: '#D99B38',
    updatedAt: '2026-04-06T15:05:00.000Z',
  },
  {
    id: 'lib-106',
    title: 'Psychology of Money',
    author: 'Morgan Housel',
    format: 'Book',
    tag: 'Economics',
    status: 'Reading',
    notes: 'Risk psychology, patience compounding, and tail-event resilience.',
    citation: '@book{housel2020psychology, title={The Psychology of Money}, author={Housel, Morgan}, year={2020}}',
    copyType: 'Digital',
    availableCopies: 9,
    totalCopies: 10,
    checkouts: 128,
    dotColor: '#64748B',
    updatedAt: '2026-04-06T12:30:00.000Z',
  },
  {
    id: 'lib-107',
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    format: 'Book',
    tag: 'Literature',
    status: 'Reference',
    notes: 'Jurisprudence ethics and moral courage in classic American prose.',
    citation: '@book{lee1960mockingbird, title={To Kill a Mockingbird}, author={Lee, Harper}, year={1960}}',
    copyType: 'Physical',
    availableCopies: 4,
    totalCopies: 7,
    checkouts: 113,
    dotColor: '#D97706',
    updatedAt: '2026-04-05T14:50:00.000Z',
  },
  {
    id: 'lib-108',
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    format: 'Book',
    tag: 'Cognitive Sci',
    status: 'Reference',
    notes: 'System 1 vs System 2 heuristics, bias calibration & decision noise.',
    citation: '@book{kahneman2011thinking, title={Thinking, Fast and Slow}, author={Kahneman, Daniel}, year={2011}}',
    copyType: 'Both',
    availableCopies: 3,
    totalCopies: 6,
    checkouts: 99,
    dotColor: '#06B6D4',
    updatedAt: '2026-04-05T09:20:00.000Z',
  },
  {
    id: 'lib-109',
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    format: 'Book',
    tag: 'Fiction',
    status: 'Reference',
    notes: 'Illustrated archival edition held in quiet special collections.',
    citation: '@book{tolkien1937hobbit, title={The Hobbit}, author={Tolkien, J.R.R.}, year={1937}}',
    copyType: 'Physical',
    availableCopies: 5,
    totalCopies: 7,
    checkouts: 85,
    dotColor: '#34D399',
    updatedAt: '2026-04-04T18:10:00.000Z',
  },
  {
    id: 'lib-110',
    title: 'Brave New World',
    author: 'Aldous Huxley',
    format: 'Book',
    tag: 'Classics',
    status: 'Queue',
    notes: 'Conditioning, biotechnological governance & leisure society critique.',
    citation: '@book{huxley1932brave, title={Brave New World}, author={Huxley, Aldous}, year={1932}}',
    copyType: 'Digital',
    availableCopies: 8,
    totalCopies: 8,
    checkouts: 64,
    dotColor: '#818CF8',
    updatedAt: '2026-04-04T10:00:00.000Z',
  },
  {
    id: 'lib-01',
    title: 'Synchronization in Coupled Oscillators',
    author: 'Y. Kuramoto',
    format: 'Paper',
    tag: 'Physics · RK4',
    status: 'Reference',
    notes: 'Foundational phase-order parameter equations governing N-oscillator rings and coherence transitions.',
    citation: '@article{kuramoto1975, title={Self-entrainment of coupled oscillators}, author={Kuramoto, Yoshiki}, year={1975}}',
    copyType: 'Digital',
    availableCopies: 12,
    totalCopies: 12,
    checkouts: 58,
    dotColor: '#06B6D4',
    updatedAt: '2026-04-02T10:15:00.000Z',
  },
  {
    id: 'lib-02',
    title: 'Keccak-f[1600] & FIPS 202 Sponge Constructions',
    author: 'G. Bertoni, J. Daemen, G. Van Assche',
    format: 'Paper',
    tag: 'Cryptography',
    status: 'Reading',
    notes: 'Bitrate & capacity bounds for deterministic SHA3-256 local attestation digests.',
    citation: '@techreport{nist2015fips202, title={SHA-3 Standard: Permutation-Based Hash Functions}, institution={NIST}, year={2015}}',
    copyType: 'Digital',
    availableCopies: 10,
    totalCopies: 10,
    checkouts: 49,
    dotColor: '#10B981',
    updatedAt: '2026-04-04T14:20:00.000Z',
  },
  {
    id: 'lib-03',
    title: 'RFC 6238 TOTP: Time-Based One-Time Passwords',
    author: 'D. M’Raihi, S. Machani, M. Pei',
    format: 'Bookmark',
    tag: 'Security',
    status: 'Reference',
    notes: '30-second sliding step verification with zero external identity server dependencies.',
    citation: '@misc{rfc6238, title={TOTP: Time-Based One-Time Password Algorithm}, howpublished={IETF RFC 6238}, year={2011}}',
    url: 'https://datatracker.ietf.org/doc/html/rfc6238',
    copyType: 'Digital',
    availableCopies: 15,
    totalCopies: 15,
    checkouts: 42,
    dotColor: '#818CF8',
    updatedAt: '2026-04-06T09:00:00.000Z',
  },
  {
    id: 'lib-04',
    title: 'The Architecture of Local-First Software',
    author: 'M. Kleppmann, A. Wiggins',
    format: 'Note',
    tag: 'Systems',
    status: 'Queue',
    notes: 'Principles for user-owned cryptographic records, offline durability, and deterministic sync.',
    citation: '@inproceedings{kleppmann2019localfirst, title={Local-first software}, booktitle={Onward!}, year={2019}}',
    copyType: 'Both',
    availableCopies: 4,
    totalCopies: 5,
    checkouts: 36,
    dotColor: '#D99B38',
    updatedAt: '2026-04-08T18:30:00.000Z',
  },
];

export const DEFAULT_LIBRARY_MEMBERS: readonly LibraryMember[] = [
  {
    id: 'mem-01',
    memberId: 'LIB-2041',
    name: 'Amina Rahman',
    department: 'Computer Science',
    role: 'Researcher',
    activeLoans: 3,
    overdueDays: 0,
    fineAmount: 0,
    status: 'Active',
    joinedAt: '2024-09-12',
  },
  {
    id: 'mem-02',
    memberId: 'LIB-1892',
    name: 'Tariq Hassan',
    department: 'Applied Physics',
    role: 'Faculty',
    activeLoans: 4,
    overdueDays: 5,
    fineAmount: 12400,
    status: 'Overdue',
    joinedAt: '2023-02-19',
  },
  {
    id: 'mem-03',
    memberId: 'LIB-2318',
    name: 'Nadia Chowdhury',
    department: 'Economics & Finance',
    role: 'Student',
    activeLoans: 2,
    overdueDays: 14,
    fineAmount: 18750,
    status: 'Overdue',
    joinedAt: '2025-01-08',
  },
  {
    id: 'mem-04',
    memberId: 'LIB-1104',
    name: 'Dr. Elena Rostova',
    department: 'Quantum Optics',
    role: 'Faculty',
    activeLoans: 5,
    overdueDays: 0,
    fineAmount: 0,
    status: 'Active',
    joinedAt: '2022-06-30',
  },
  {
    id: 'mem-05',
    memberId: 'LIB-2589',
    name: 'Karim Siddiqui',
    department: 'Architecture',
    role: 'Student',
    activeLoans: 1,
    overdueDays: 36,
    fineAmount: 7600,
    status: 'Overdue',
    joinedAt: '2025-08-21',
  },
  {
    id: 'mem-06',
    memberId: 'LIB-0001',
    name: 'Operator PRIME',
    department: 'Vault Governance',
    role: 'Admin',
    activeLoans: 2,
    overdueDays: 0,
    fineAmount: 0,
    status: 'Active',
    joinedAt: '2022-01-01',
  },
];

export const DEFAULT_LIBRARY_POLICY: LibraryPolicy = {
  institution: 'DHAKA UNIVERSITY · VΛULT',
  loanDays: 14,
  dailyFineAmount: 25,
  maxConcurrentLoans: 5,
  wifiEnabled: true,
  rbacStrict: true,
};

export const DEFAULT_CRM_CONTACTS: readonly CrmContact[] = [
  {
    id: 'crm-01',
    name: 'Dr. Elena Rostova',
    role: 'Principal Quantum Architect',
    org: 'Helios Photonics Lab',
    handle: 'elena@heliosphotonics.org',
    stage: 'Partner',
    tier: 'Advisor',
    lastTouch: '2026-04-07',
    nextAction: 'Review Qiskit circuit fidelity snapshot',
    notes: 'Advising on noisy depolarization channel calibration & RK4 shot sampling.',
    updatedAt: '2026-04-07T16:10:00.000Z',
  },
  {
    id: 'crm-02',
    name: 'Marcus Vance',
    role: 'Founding Partner',
    org: 'Aethelgard Legal Counsel',
    handle: 'mvance@aethelgard.legal',
    stage: 'Active',
    tier: 'Core',
    lastTouch: '2026-04-06',
    nextAction: 'Co-sign NDA-01 agreement template',
    notes: 'Mutual NDA template approved; waiting on final Party B countersignature.',
    updatedAt: '2026-04-06T11:45:00.000Z',
  },
  {
    id: 'crm-03',
    name: 'Sora Takahashi',
    role: 'Infrastructure Maintainer',
    org: 'Kyoto Mesh Cooperative',
    handle: '@sora.mesh',
    stage: 'Active',
    tier: 'Community',
    lastTouch: '2026-04-05',
    nextAction: 'Assign staging mirror route in Hosting',
    notes: 'Testing decentralized static bundle routing and mutual TLS endpoints.',
    updatedAt: '2026-04-05T13:20:00.000Z',
  },
  {
    id: 'crm-04',
    name: 'Devon Alverez',
    role: 'Audio Hardware Designer',
    org: 'Klangwerk Atelier',
    handle: 'devon@klangwerk.io',
    stage: 'Lead',
    tier: 'Community',
    lastTouch: '2026-04-01',
    nextAction: 'Schedule workstation hardware walkthrough',
    notes: 'Interested in dual-CRT rotary tactile integration and acoustic licensing.',
    updatedAt: '2026-04-01T15:00:00.000Z',
  },
];

export const DEFAULT_ERP_PROJECTS: readonly ErpProject[] = [
  {
    id: 'erp-01',
    code: 'PRJ-01',
    title: 'Zero-Trust Cryptographic Core v2',
    owner: 'Operator PRIME',
    phase: 'In Progress',
    progressPct: 78,
    budgetUsd: 24000,
    spentUsd: 16800,
    allocationPct: 45,
    deadline: '2026-05-15',
    milestoneNote: 'SHA-256 chained ledger verification & offline TOTP audit complete',
    riskNote: 'Low risk — local IndexedDB determinism verified across modern browsers',
    vendorPo: 'PO-2026-104 (Internal)',
    updatedAt: '2026-04-08T12:00:00.000Z',
  },
  {
    id: 'erp-02',
    code: 'PRJ-02',
    title: 'RK4 Kuramoto & Qiskit Solver',
    owner: 'Dr. Elena Rostova',
    phase: 'In Progress',
    progressPct: 64,
    budgetUsd: 18500,
    spentUsd: 11200,
    allocationPct: 30,
    deadline: '2026-05-30',
    milestoneNote: '1024-shot stabilizer statevector sampling benchmarked under 15ms',
    riskNote: 'Monitor depolarization noise gamma > 0.42 stability envelope',
    vendorPo: 'PO-2026-112 (Helios Lab)',
    updatedAt: '2026-04-07T15:40:00.000Z',
  },
  {
    id: 'erp-03',
    code: 'PRJ-03',
    title: 'Edge Hosting & TLS Node Mesh',
    owner: 'Sora Takahashi',
    phase: 'Planned',
    progressPct: 35,
    budgetUsd: 12000,
    spentUsd: 3900,
    allocationPct: 15,
    deadline: '2026-06-20',
    milestoneNote: 'Awaiting final TLS 1.3 leaf bundle assignments for preview domains',
    riskNote: 'DNS propagation TTL requires 24h verification before cutover',
    vendorPo: 'PO-2026-119 (Kyoto Mesh)',
    updatedAt: '2026-04-05T14:15:00.000Z',
  },
  {
    id: 'erp-04',
    code: 'PRJ-04',
    title: 'Hardware Rotary Enclosure Tooling',
    owner: 'Devon Alverez',
    phase: 'Blocked',
    progressPct: 48,
    budgetUsd: 15000,
    spentUsd: 9400,
    allocationPct: 10,
    deadline: '2026-06-05',
    milestoneNote: 'Brushed aluminum detent collar tolerance spec under inspection',
    riskNote: 'BLOCKED: Awaiting CNC chamfer die sample sign-off from fabrication shop',
    vendorPo: 'PO-2026-098 (Klangwerk)',
    updatedAt: '2026-04-03T17:50:00.000Z',
  },
];

export const DEFAULT_HOSTING_SITES: readonly HostingSite[] = [
  {
    id: 'host-01',
    domain: 'prime.avprime.local',
    routePath: '/',
    environment: 'Production',
    tlsStatus: 'Issued',
    region: 'us-west-edge',
    assignedKind: 'Library',
    assignedId: 'lib-01',
    assignedLabel: 'Synchronization in Coupled Oscillators',
    assignedDigest: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    releaseNum: 4,
    updatedAt: '2026-04-08T09:30:00.000Z',
  },
  {
    id: 'host-02',
    domain: 'proofs.avprime.local',
    routePath: '/vault',
    environment: 'Staging',
    tlsStatus: 'Issued',
    region: 'eu-central-edge',
    assignedKind: 'Custom',
    assignedId: 'bundle-core',
    assignedLabel: 'VΛULT Verification Manifest v1',
    assignedDigest: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    releaseNum: 2,
    updatedAt: '2026-04-07T18:10:00.000Z',
  },
  {
    id: 'host-03',
    domain: 'lab.avprime.local',
    routePath: '/sim',
    environment: 'Preview',
    tlsStatus: 'Pending',
    region: 'ap-east-edge',
    assignedKind: 'Library',
    assignedId: 'lib-02',
    assignedLabel: 'Keccak-f[1600] & FIPS 202 Sponge Constructions',
    assignedDigest: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    releaseNum: 1,
    updatedAt: '2026-04-06T11:20:00.000Z',
  },
];

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readJsonList<T>(key: string, fallback: readonly T[]): T[] {
  if (!hasLocalStorage()) return [...fallback];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [...fallback];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : [...fallback];
  } catch {
    return [...fallback];
  }
}

function writeJsonList<T>(key: string, items: T[]): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLibraryItems(): LibraryItem[] {
  const raw = readJsonList(STORAGE_LIBRARY, DEFAULT_LIBRARY_ITEMS);
  return raw.map((item, idx) => ({
    ...item,
    copyType: item.copyType ?? 'Both',
    availableCopies: Number.isFinite(item.availableCopies) ? item.availableCopies : 4,
    totalCopies: Number.isFinite(item.totalCopies) ? item.totalCopies : 6,
    checkouts: Number.isFinite(item.checkouts) ? item.checkouts : Math.max(12, 80 - idx * 5),
    dotColor: item.dotColor || '#818CF8',
  }));
}

export function saveLibraryItems(items: LibraryItem[]): void {
  writeJsonList(STORAGE_LIBRARY, items);
}

export function loadLibraryMembers(): LibraryMember[] {
  return readJsonList(STORAGE_LIB_MEMBERS, DEFAULT_LIBRARY_MEMBERS);
}

export function saveLibraryMembers(members: LibraryMember[]): void {
  writeJsonList(STORAGE_LIB_MEMBERS, members);
}

export function loadLibraryPolicy(): LibraryPolicy {
  if (!hasLocalStorage()) return { ...DEFAULT_LIBRARY_POLICY };
  try {
    const raw = window.localStorage.getItem(STORAGE_LIB_POLICY);
    if (!raw) return { ...DEFAULT_LIBRARY_POLICY };
    return { ...DEFAULT_LIBRARY_POLICY, ...(JSON.parse(raw) as Partial<LibraryPolicy>) };
  } catch {
    return { ...DEFAULT_LIBRARY_POLICY };
  }
}

export function saveLibraryPolicy(policy: LibraryPolicy): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_LIB_POLICY, JSON.stringify(policy));
  } catch {
    // Ignore quota issues
  }
}

export interface LibraryDashboardMetrics {
  totalCheckouts: number;
  activeBorrowers: number;
  outstandingFinesTotal: number;
  wifiSessionsMonth: number;
  wifiSessionsWeeklyTotal: number;
  top10Books: LibraryItem[];
  maxBookCheckouts: number;
  fines0to7: number;
  fines8to30: number;
  fines30plus: number;
  physicalCount: number;
  digitalCount: number;
  totalCollectionSize: number;
  physicalPct: number;
  digitalPct: number;
}

export function computeLibraryDashboardMetrics(
  items: readonly LibraryItem[],
  members: readonly LibraryMember[],
): LibraryDashboardMetrics {
  const defaultSumCheckouts = DEFAULT_LIBRARY_ITEMS.reduce((acc, i) => acc + i.checkouts, 0);
  const currentSumCheckouts = items.reduce((acc, i) => acc + (i.checkouts || 0), 0);
  const totalCheckouts = 3842 + (currentSumCheckouts - defaultSumCheckouts);

  const activeBorrowers = 1205 + Math.max(0, members.filter((m) => m.status !== 'Suspended').length - DEFAULT_LIBRARY_MEMBERS.length);

  let fines0to7 = 0;
  let fines8to30 = 0;
  let fines30plus = 0;
  for (const m of members) {
    if (m.fineAmount <= 0) continue;
    if (m.overdueDays <= 7) fines0to7 += m.fineAmount;
    else if (m.overdueDays <= 30) fines8to30 += m.fineAmount;
    else fines30plus += m.fineAmount;
  }
  const outstandingFinesTotal = fines0to7 + fines8to30 + fines30plus;

  const top10Books = [...items]
    .sort((a, b) => (b.checkouts || 0) - (a.checkouts || 0))
    .slice(0, 10);
  const maxBookCheckouts = Math.max(1, top10Books[0]?.checkouts ?? 214);

  let physicalAdded = 0;
  let digitalAdded = 0;
  for (const it of items) {
    if (it.copyType === 'Physical' || it.copyType === 'Both') physicalAdded += it.totalCopies;
    if (it.copyType === 'Digital' || it.copyType === 'Both') digitalAdded += it.totalCopies;
  }
  const basePhysical = 54320 + Math.max(0, physicalAdded - 86);
  const baseDigital = 18640 + Math.max(0, digitalAdded - 95);
  const totalCollectionSize = basePhysical + baseDigital;
  const physicalPct = Number(((basePhysical / Math.max(1, totalCollectionSize)) * 100).toFixed(1));
  const digitalPct = Number((100 - physicalPct).toFixed(1));

  return {
    totalCheckouts,
    activeBorrowers,
    outstandingFinesTotal,
    wifiSessionsMonth: 2914,
    wifiSessionsWeeklyTotal: 14456,
    top10Books,
    maxBookCheckouts,
    fines0to7,
    fines8to30,
    fines30plus,
    physicalCount: basePhysical,
    digitalCount: baseDigital,
    totalCollectionSize,
    physicalPct,
    digitalPct,
  };
}

export function loadCrmContacts(): CrmContact[] {
  return readJsonList(STORAGE_CRM, DEFAULT_CRM_CONTACTS);
}

export function saveCrmContacts(items: CrmContact[]): void {
  writeJsonList(STORAGE_CRM, items);
}

export const DEFAULT_ERP_FINANCIALS: ErpFinancials = {
  bankBalanceUsd: 364000,
  workingCapitalUsd: 260000,
  grossSalesFyUsd: 617000,
  grossSalesPrevUsd: 789000,
  operatingCostFyUsd: 288000,
  operatingCostPrevUsd: 351000,
  rdToolingFyUsd: 233000,
  rdToolingPrevUsd: 277000,
  capitalReserveFyUsd: 296000,
  capitalReservePrevUsd: 361000,
  grossMarginTargetPct: 350,
  operatingRatioTargetPct: 100,
  netMarginTargetPct: 500,
  grossMarginOverridePct: 65,
  operatingRatioOverridePct: 37,
  netMarginOverridePct: 39,
  salesDeltaUsd: 0,
};

const BASE_ERP_MONTHS = [
  'Apr-22',
  'May-22',
  'Jun-22',
  'Jul-22',
  'Aug-22',
  'Sep-22',
  'Oct-22',
  'Nov-22',
  'Dec-22',
  'Jan-23',
  'Feb-23',
  'Mar-23',
] as const;

const BASE_ERP_SALES_ACTUAL_K = [19, 23, 37, 53, 8, 29, 65, 86, 20, 41, 63, 94] as const;
const BASE_ERP_SALES_PLANNED_K = [30, 30, 34, 42, 46, 42, 44, 51, 47, 45, 32, 37] as const;
const BASE_ERP_SALES_PREV_K = [25, 21, 72, 65, 17, 74, 71, 94, 53, 80, 86, 99] as const;

const BASE_ERP_CASH_OUT_K = [9, 13, 4, 24, 4, 9, 5, 5, 5, 13, 27, 5] as const;
const BASE_ERP_CASH_IN_K = [24, 34, 27, 34, 26, 23, 22, 5, 30, 34, 37, 32] as const;
const BASE_ERP_NET_AMOUNT_K = [5, 8, 21, -2, 22, 10, 10, 2, 18, 12, -2, 22] as const;

export function loadErpProjects(): ErpProject[] {
  return readJsonList(STORAGE_ERP, DEFAULT_ERP_PROJECTS);
}

export function saveErpProjects(items: ErpProject[]): void {
  writeJsonList(STORAGE_ERP, items);
}

export function loadErpFinancials(): ErpFinancials {
  if (!hasLocalStorage()) return { ...DEFAULT_ERP_FINANCIALS };
  try {
    const raw = window.localStorage.getItem(STORAGE_ERP_FINANCIALS);
    if (!raw) return { ...DEFAULT_ERP_FINANCIALS };
    return { ...DEFAULT_ERP_FINANCIALS, ...(JSON.parse(raw) as Partial<ErpFinancials>) };
  } catch {
    return { ...DEFAULT_ERP_FINANCIALS };
  }
}

export function saveErpFinancials(financials: ErpFinancials): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_ERP_FINANCIALS, JSON.stringify(financials));
  } catch {
    // Ignore quota issues
  }
}

export function computeErpDashboardMetrics(
  projects: readonly ErpProject[],
  financials: ErpFinancials,
  scenario: ErpScenario = 'Base',
): ErpDashboardMetrics {
  const scenarioScale = scenario === 'Growth +12%' ? 1.12 : scenario === 'Stress -10%' ? 0.9 : 1;
  const costScale = scenario === 'Growth +12%' ? 1.03 : scenario === 'Stress -10%' ? 1.08 : 1;

  const defaultSpent = DEFAULT_ERP_PROJECTS.reduce((s, p) => s + p.spentUsd, 0);
  const totalPortfolioBudgetUsd = projects.reduce((s, p) => s + (p.budgetUsd || 0), 0);
  const totalPortfolioSpentUsd = projects.reduce((s, p) => s + (p.spentUsd || 0), 0);
  const projectSpendDelta = totalPortfolioSpentUsd - defaultSpent;

  const salesBoostUsd = financials.salesDeltaUsd || 0;
  const grossSalesFyUsd = Math.max(
    0,
    Math.round((financials.grossSalesFyUsd + salesBoostUsd) * scenarioScale),
  );
  const operatingCostFyUsd = Math.max(
    0,
    Math.round((financials.operatingCostFyUsd + Math.max(-80000, projectSpendDelta)) * costScale),
  );
  const isBaseline =
    scenario === 'Base' &&
    salesBoostUsd === 0 &&
    projectSpendDelta === 0 &&
    financials.grossSalesFyUsd === DEFAULT_ERP_FINANCIALS.grossSalesFyUsd &&
    financials.operatingCostFyUsd === DEFAULT_ERP_FINANCIALS.operatingCostFyUsd &&
    financials.bankBalanceUsd === DEFAULT_ERP_FINANCIALS.bankBalanceUsd &&
    financials.workingCapitalUsd === DEFAULT_ERP_FINANCIALS.workingCapitalUsd;

  const grossProfitFyUsd = isBaseline ? 229000 : Math.max(0, grossSalesFyUsd - operatingCostFyUsd);

  const ratioDelta = Math.round((grossSalesFyUsd - financials.grossSalesFyUsd) / 15000);
  const crossProfitMarginPct = Math.max(
    1,
    Math.min(100, financials.grossMarginOverridePct + ratioDelta),
  );
  const operatingRatioPct = Math.max(
    1,
    Math.min(
      100,
      financials.operatingRatioOverridePct + Math.round((operatingCostFyUsd - financials.operatingCostFyUsd) / 14000),
    ),
  );
  const netProfitMarginPct = Math.max(
    1,
    Math.min(100, financials.netMarginOverridePct + ratioDelta - Math.round((costScale - 1) * 40)),
  );

  const totalBankBalanceUsd = Math.max(
    0,
    Math.round((financials.bankBalanceUsd + salesBoostUsd - projectSpendDelta * 0.5) * scenarioScale),
  );
  const workingCapitalUsd = Math.max(
    0,
    Math.round((financials.workingCapitalUsd + salesBoostUsd * 0.65 - projectSpendDelta * 0.4) * scenarioScale),
  );

  const monthlySales: ErpMonthlySalesPoint[] = BASE_ERP_MONTHS.map((month, idx) => {
    const tailExtra = idx === 11 ? Math.round(salesBoostUsd / 1000) : 0;
    return {
      month,
      actualK: Math.max(0, Math.round((BASE_ERP_SALES_ACTUAL_K[idx] + tailExtra) * scenarioScale)),
      plannedK: BASE_ERP_SALES_PLANNED_K[idx],
      prevYearK: BASE_ERP_SALES_PREV_K[idx],
    };
  });

  const monthlyLiquidity: ErpMonthlyLiquidityPoint[] = BASE_ERP_MONTHS.map((month, idx) => {
    const cashOutK = Math.max(0, Math.round(BASE_ERP_CASH_OUT_K[idx] * costScale));
    const cashInK = Math.max(
      0,
      Math.round((BASE_ERP_CASH_IN_K[idx] + (idx === 11 ? salesBoostUsd / 2000 : 0)) * scenarioScale),
    );
    const netAmountK = isBaseline
      ? BASE_ERP_NET_AMOUNT_K[idx]
      : Math.round(cashInK - cashOutK - 6);
    return { month, cashOutK, cashInK, netAmountK };
  });

  const incomeExpenses: ErpIncomeExpenseRow[] = [
    {
      accountClass: 'Gross sales',
      fyidK: Math.round(grossSalesFyUsd / 1000),
      prevYearK: Math.round(financials.grossSalesPrevUsd / 1000),
    },
    {
      accountClass: 'Operating cost',
      fyidK: Math.round(operatingCostFyUsd / 1000),
      prevYearK: Math.round(financials.operatingCostPrevUsd / 1000),
    },
    {
      accountClass: 'Gross profit',
      fyidK: Math.round(grossProfitFyUsd / 1000),
      prevYearK: isBaseline ? 538 : Math.round((financials.grossSalesPrevUsd - financials.operatingCostPrevUsd) / 1000),
    },
    {
      accountClass: 'R&D & Tooling',
      fyidK: Math.round((financials.rdToolingFyUsd * costScale) / 1000),
      prevYearK: Math.round(financials.rdToolingPrevUsd / 1000),
    },
    {
      accountClass: 'Capital reserve',
      fyidK: Math.round((financials.capitalReserveFyUsd * scenarioScale) / 1000),
      prevYearK: Math.round(financials.capitalReservePrevUsd / 1000),
    },
  ];

  // Project Management ERP Dashboard telemetry wired from existing projects & financials
  const defaultAvgProgress =
    DEFAULT_ERP_PROJECTS.reduce((s, p) => s + p.progressPct, 0) /
    Math.max(1, DEFAULT_ERP_PROJECTS.length);
  const currentAvgProgress =
    projects.reduce((s, p) => s + (p.progressPct || 0), 0) / Math.max(1, projects.length);
  const progressDeltaPct = Math.round(currentAvgProgress - defaultAvgProgress);

  const defaultDoneCount = DEFAULT_ERP_PROJECTS.filter((p) => p.phase === 'Done').length;
  const currentDoneCount = projects.filter((p) => p.phase === 'Done').length;
  const doneDelta = currentDoneCount - defaultDoneCount;

  const defaultInProgressCount = DEFAULT_ERP_PROJECTS.filter((p) => p.phase === 'In Progress').length;
  const currentInProgressCount = projects.filter((p) => p.phase === 'In Progress').length;
  const inProgressDelta = currentInProgressCount - defaultInProgressCount;

  const defaultBlockedCount = DEFAULT_ERP_PROJECTS.filter((p) => p.phase === 'Blocked').length;
  const currentBlockedCount = projects.filter((p) => p.phase === 'Blocked').length;
  const extraProjects = Math.max(0, projects.length - DEFAULT_ERP_PROJECTS.length);

  const taskStepsCompleted = Math.max(0, Math.floor(progressDeltaPct / 5)) + Math.max(0, doneDelta * 2);
  const completeTasks = Math.max(0, 6 + taskStepsCompleted);
  const inProgressTasks = Math.max(1, 2 + inProgressDelta + extraProjects);
  const notStartedTasks = Math.max(0, 10 - taskStepsCompleted + extraProjects * 2);
  const totalTasks = notStartedTasks + completeTasks + inProgressTasks;
  const tasksToComplete = notStartedTasks + inProgressTasks;
  const overdueTasks = Math.max(0, currentBlockedCount - defaultBlockedCount);

  const overallCompletionPct = Math.max(
    0,
    Math.min(100, 14 + progressDeltaPct + (scenario === 'Growth +12%' ? 2 : scenario === 'Stress -10%' ? -2 : 0)),
  );
  const plannedCompletionPct = Math.max(0, Math.min(100, progressDeltaPct > 15 ? progressDeltaPct - 14 : 0));
  const variancePct = overallCompletionPct - plannedCompletionPct;
  const scheduleStatus: 'Ahead' | 'Behind' | 'On Time' =
    variancePct > 0 ? 'Ahead' : variancePct < 0 ? 'Behind' : 'On Time';

  const baseBudgetK = Number((6.0 * (totalPortfolioBudgetUsd / 69500)).toFixed(2));
  const basePlannedK = Number((4.6 * (totalPortfolioBudgetUsd / 69500)).toFixed(2));
  const rawActualK = 3.48 * (totalPortfolioSpentUsd / Math.max(1, defaultSpent)) * costScale;
  const actualK = Number(Math.max(0.2, rawActualK).toFixed(2));
  const underBudgetPct = Math.round(((baseBudgetK - actualK) / Math.max(0.1, baseBudgetK)) * 100);

  const contractsPct = 100;
  const designPct = Math.min(100, Math.max(10, 80 + Math.round(progressDeltaPct * 0.6)));
  const procurementPct = Math.min(100, Math.max(5, 19 + Math.round(progressDeltaPct * 1.2) + Math.round(salesBoostUsd / 2500)));
  const executionPct = Math.min(100, Math.max(0, Math.round(Math.max(0, progressDeltaPct) * 1.1)));
  const qaReviewPct = Math.min(100, Math.max(0, doneDelta > 0 ? doneDelta * 25 : Math.round(Math.max(0, progressDeltaPct - 10) * 0.8)));
  const closeoutPct = Math.min(100, Math.max(0, doneDelta > 0 ? doneDelta * 20 : 0));

  const colorForPhasePct = (label: ErpGeneralPhaseLabel, pct: number): string => {
    if (pct <= 0) return '#7c8594';
    if (label === 'Procurement' && pct < 60) return '#d9468f';
    if (pct >= 50) return '#66d243';
    return '#2cc6d6';
  };

  const phaseProgress: ErpPhaseProgressRow[] = [
    { label: 'Contracts', pct: contractsPct, colorHex: colorForPhasePct('Contracts', contractsPct) },
    { label: 'Design', pct: designPct, colorHex: colorForPhasePct('Design', designPct) },
    { label: 'Procurement', pct: procurementPct, colorHex: colorForPhasePct('Procurement', procurementPct) },
    { label: 'Execution', pct: executionPct, colorHex: colorForPhasePct('Execution', executionPct) },
    { label: 'QA Review', pct: qaReviewPct, colorHex: colorForPhasePct('QA Review', qaReviewPct) },
    { label: 'Project Closeout', pct: closeoutPct, colorHex: colorForPhasePct('Project Closeout', closeoutPct) },
  ];

  const teamWorkload: ErpWorkloadMember[] = [
    {
      name: 'Mike',
      roleLabel: projects[0]?.owner ?? 'Operator PRIME',
      completed: 4 + Math.max(0, Math.floor(taskStepsCompleted / 2)),
      remaining: Math.max(0, extraProjects),
      overdue: 0,
    },
    {
      name: 'Jennifer',
      roleLabel: projects[1]?.owner ?? 'Dr. Elena Rostova',
      completed: 2 + Math.max(0, Math.ceil(taskStepsCompleted / 2)),
      remaining: Math.max(0, 2 - Math.floor(taskStepsCompleted / 2)),
      overdue: 0,
    },
    {
      name: 'Brandon',
      roleLabel: projects[2]?.owner ?? 'Sora Takahashi',
      completed: doneDelta > 0 ? 1 : 0,
      remaining: 1,
      overdue: 0,
    },
    {
      name: 'Sam',
      roleLabel: projects[3]?.owner ?? 'Devon Alverez',
      completed: currentBlockedCount === 0 ? 1 : 0,
      remaining: 3,
      overdue: overdueTasks,
    },
    {
      name: 'George',
      roleLabel: 'Vault Counsel',
      completed: 0,
      remaining: 1 + extraProjects,
      overdue: 0,
    },
  ];

  const healthSummary: ErpHealthSummary = {
    timeText:
      variancePct >= 0
        ? `${Math.abs(variancePct)}% ahead of schedule.`
        : `${Math.abs(variancePct)}% behind schedule.`,
    tasksText: `${tasksToComplete} tasks to be completed.`,
    workloadText: `${overdueTasks} tasks overdue.`,
    progressText: `${overallCompletionPct}% complete.`,
    costText:
      underBudgetPct >= 0
        ? `${Math.abs(underBudgetPct)}% under budget.`
        : `${Math.abs(underBudgetPct)}% over budget.`,
  };

  const taskBreakdown: ErpTaskBreakdown = {
    notStarted: notStartedTasks,
    complete: completeTasks,
    inProgress: inProgressTasks,
    total: totalTasks,
  };

  const timeVariance: ErpTimeVariance = {
    plannedCompletionPct,
    actualCompletionPct: overallCompletionPct,
    variancePct,
    status: scheduleStatus,
  };

  const costComparison: ErpCostComparison = {
    actualK,
    plannedK: basePlannedK,
    budgetK: baseBudgetK,
    underBudgetPct,
  };

  return {
    scenario,
    crossProfitMarginPct,
    crossProfitTargetPct: financials.grossMarginTargetPct,
    operatingRatioPct,
    operatingRatioTargetPct: financials.operatingRatioTargetPct,
    netProfitMarginPct,
    netProfitTargetPct: financials.netMarginTargetPct,
    totalBankBalanceUsd,
    workingCapitalUsd,
    monthlySales,
    monthlyLiquidity,
    incomeExpenses,
    totalPortfolioBudgetUsd,
    totalPortfolioSpentUsd,
    healthSummary,
    taskBreakdown,
    phaseProgress,
    timeVariance,
    costComparison,
    teamWorkload,
  };
}

export function loadHostingSites(): HostingSite[] {
  return readJsonList(STORAGE_HOSTING, DEFAULT_HOSTING_SITES);
}

export function saveHostingSites(items: HostingSite[]): void {
  writeJsonList(STORAGE_HOSTING, items);
}

export function assignTargetToHostingSite(
  sites: readonly HostingSite[],
  siteId: string,
  target: {
    assignedKind: HostingTargetKind;
    assignedId: string;
    assignedLabel: string;
    assignedDigest: string;
    domain?: string;
    routePath?: string;
    environment?: HostingEnv;
  },
): HostingSite[] {
  const nowIso = new Date().toISOString();
  const normalizedDomain = (target.domain ?? '').trim().toLowerCase();
  const normalizedRoute = target.routePath?.trim()
    ? target.routePath.trim().startsWith('/')
      ? target.routePath.trim()
      : `/${target.routePath.trim()}`
    : undefined;

  const existing = sites.find((s) => s.id === siteId);
  if (existing) {
    return sites.map((s) =>
      s.id === siteId
        ? {
            ...s,
            domain: normalizedDomain || s.domain,
            routePath: normalizedRoute || s.routePath,
            environment: target.environment ?? s.environment,
            tlsStatus: target.environment === 'Preview' ? 'Pending' : 'Issued',
            assignedKind: target.assignedKind,
            assignedId: target.assignedId,
            assignedLabel: target.assignedLabel,
            assignedDigest: target.assignedDigest,
            releaseNum: s.releaseNum + 1,
            updatedAt: nowIso,
          }
        : s,
    );
  }

  const created: HostingSite = {
    id: siteId || `host-${Date.now()}`,
    domain: normalizedDomain || `node-${sites.length + 1}.avprime.local`,
    routePath: normalizedRoute || '/',
    environment: target.environment ?? 'Staging',
    tlsStatus: target.environment === 'Preview' ? 'Pending' : 'Issued',
    region: 'us-west-edge',
    assignedKind: target.assignedKind,
    assignedId: target.assignedId,
    assignedLabel: target.assignedLabel,
    assignedDigest: target.assignedDigest,
    releaseNum: 1,
    updatedAt: nowIso,
  };
  return [created, ...sites];
}

export type DataBankCurrencyLens =
  | 'Dual (ΛVC + USD)'
  | 'ΛV Credits (ΛVC)'
  | 'USD Equivalent ($)';

export interface DataBankConfig {
  baseMintedCredits: number;
  mintedDeltaCredits: number;
  exchangeRateUsdPerCredit: number;
  reserveStakeUsd: number;
  targetThresholdPct: number;
  volumeTargetMillions: number;
}

export interface DataBankTrendPoint {
  dateLabel: string;
  avcMintedK: number;
  usdValueK: number;
  callout?: string;
}

export interface DataBankDomainBar {
  id: string;
  domain: string;
  fulfillmentPct: number;
  volumeLabel: string;
  creditsAvc: number;
  usdValue: number;
  colorHex: string;
}

export interface DataBankSovRow {
  id: string;
  label: string;
  sharePct: number;
  badgeText: string;
  isPrimaryRank?: boolean;
  colorHex: string;
}

export interface DataBankAssetRow {
  id: string;
  domain: string;
  format: string;
  volumeLabel: string;
  yieldRatePct: number;
  roasMultiplier: number;
  creditsAvc: number;
  usdValue: number;
}

export interface DataBankTierRow {
  tierLabel: string;
  sharePct: number;
  colorHex: string;
}

export interface DataBankTagRow {
  tag: string;
  recordsLabel: string;
  equityLabel: string;
  creditsAvc: number;
  usdValue: number;
}

export interface DataBankAlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  detail: string;
  timestamp: string;
  colorHex: string;
}

export interface DataBankDashboardMetrics {
  totalDataVolumeM: number;
  volumeTargetM: number;
  volumeGaugePct: number;
  volumeDeltaPct: number;
  verifiedProofsM: number;
  proofsGaugePct: number;
  proofsDeltaPct: number;
  proofsFreqPerNode: number;
  yieldVelocityPct: number;
  yieldGaugePct: number;
  yieldDeltaPct: number;
  networkAvgYieldPct: number;
  integrityScorePct: number;
  integrityDeltaPct: number;
  trackedHashesK: number;
  mintedCreditsAvc: number;
  mintedDeltaPct: number;
  dataEquityUsd: number;
  dataEquityUsdK: number;
  equityDeltaPct: number;
  blendedYieldMultiplier: number;
  blendedYieldDelta: number;
  reserveStakeUsd: number;
  exchangeRateUsd: number;
  avgMintCostUsd: number;
  avgCpeUsd: number;
  topAssetClassLabel: string;
  targetThresholdPct: number;
  totalValuationActions: number;
  dailyTrend: DataBankTrendPoint[];
  domainBars: DataBankDomainBar[];
  sovRows: DataBankSovRow[];
  integrityBreakdown: {
    verifiedPct: number;
    pendingPct: number;
    unsealedPct: number;
  };
  topAssets: DataBankAssetRow[];
  tierDistribution: DataBankTierRow[];
  ledgerTags: DataBankTagRow[];
  alerts: DataBankAlertItem[];
}

const STORAGE_DATABANK_CONFIG = 'avprime_vault_databank_config_v1';

export const DEFAULT_DATABANK_CONFIG: DataBankConfig = {
  baseMintedCredits: 42850,
  mintedDeltaCredits: 0,
  exchangeRateUsdPerCredit: 15.9673,
  reserveStakeUsd: 145200,
  targetThresholdPct: 75,
  volumeTargetMillions: 35.0,
};

export function loadDataBankConfig(): DataBankConfig {
  if (!hasLocalStorage()) return { ...DEFAULT_DATABANK_CONFIG };
  try {
    const raw = window.localStorage.getItem(STORAGE_DATABANK_CONFIG);
    if (!raw) return { ...DEFAULT_DATABANK_CONFIG };
    return { ...DEFAULT_DATABANK_CONFIG, ...(JSON.parse(raw) as Partial<DataBankConfig>) };
  } catch {
    return { ...DEFAULT_DATABANK_CONFIG };
  }
}

export function saveDataBankConfig(config: DataBankConfig): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_DATABANK_CONFIG, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues
  }
}

export function computeDataBankMetrics(params: {
  config: DataBankConfig;
  vaultCount: number;
  ledgerCount: number;
  libraryCount: number;
  crmCount: number;
  erpProjectCount: number;
  hostingSiteCount: number;
  erpSalesDeltaUsd?: number;
}): DataBankDashboardMetrics {
  const {
    config,
    vaultCount,
    ledgerCount,
    libraryCount,
    crmCount,
    erpProjectCount,
    hostingSiteCount,
    erpSalesDeltaUsd = 0,
  } = params;

  const extraVaultItems = Math.max(0, vaultCount);
  const extraLibraryItems = Math.max(0, libraryCount - DEFAULT_LIBRARY_ITEMS.length);
  const extraCrmItems = Math.max(0, crmCount - DEFAULT_CRM_CONTACTS.length);
  const extraErpItems = Math.max(0, erpProjectCount - DEFAULT_ERP_PROJECTS.length);
  const extraHostingItems = Math.max(0, hostingSiteCount - DEFAULT_HOSTING_SITES.length);
  const extraLedgerEvents = Math.max(0, ledgerCount - 1);

  const liveActivityCredits =
    extraVaultItems * 120 +
    extraLibraryItems * 45 +
    extraCrmItems * 60 +
    extraErpItems * 95 +
    extraHostingItems * 80 +
    Math.round(Math.max(0, erpSalesDeltaUsd) / 25);

  const mintedCreditsAvc = Math.max(
    100,
    Math.round(
      (config.baseMintedCredits || DEFAULT_DATABANK_CONFIG.baseMintedCredits) +
        (config.mintedDeltaCredits || 0) +
        liveActivityCredits,
    ),
  );

  const exchangeRateUsd = Math.max(
    0.01,
    Number((config.exchangeRateUsdPerCredit || DEFAULT_DATABANK_CONFIG.exchangeRateUsdPerCredit).toFixed(2)),
  );

  const rawEquityUsd = mintedCreditsAvc * (config.exchangeRateUsdPerCredit || DEFAULT_DATABANK_CONFIG.exchangeRateUsdPerCredit);
  const dataEquityUsd = Math.round(rawEquityUsd);
  const dataEquityUsdK = Number((rawEquityUsd / 1000).toFixed(1));

  const reserveStakeUsd = Math.max(1000, Math.round(config.reserveStakeUsd || DEFAULT_DATABANK_CONFIG.reserveStakeUsd));
  const blendedYieldMultiplier = Number((rawEquityUsd / reserveStakeUsd).toFixed(2));
  const blendedYieldDelta = Number(Math.max(0.05, blendedYieldMultiplier - 4.2).toFixed(2));

  const creditScale = mintedCreditsAvc / DEFAULT_DATABANK_CONFIG.baseMintedCredits;

  const volumeTargetM = Math.max(1, Number((config.volumeTargetMillions || 35.0).toFixed(1)));
  const totalDataVolumeM = Number((28.8 * Math.pow(creditScale, 0.35)).toFixed(1));
  const volumeGaugePct = Number(Math.min(99.9, (totalDataVolumeM / volumeTargetM) * 100).toFixed(1));
  const volumeDeltaPct = Number((18.2 + (creditScale - 1) * 12).toFixed(1));

  const verifiedProofsM = Number((14.2 * Math.pow(creditScale, 0.32)).toFixed(1));
  const proofsGaugePct = Number(Math.min(99.9, 86.7 + (creditScale - 1) * 6).toFixed(1));
  const proofsDeltaPct = Number((12.4 + (creditScale - 1) * 8).toFixed(1));
  const proofsFreqPerNode = Number((2.03 + extraVaultItems * 0.02).toFixed(2));

  const yieldVelocityPct = Number(Math.min(25, 6.85 + (creditScale - 1) * 1.4).toFixed(2));
  const yieldGaugePct = Number(yieldVelocityPct.toFixed(1));
  const networkAvgYieldPct = 5.4;
  const yieldDeltaPct = Number((yieldVelocityPct - networkAvgYieldPct).toFixed(2));

  const integrityScorePct = Number(Math.min(99.9, 95.1 + Math.min(3.5, extraVaultItems * 0.2)).toFixed(1));
  const integrityDeltaPct = 3.2;
  const trackedHashesK = Number((24.1 + extraLedgerEvents * 0.1 + extraVaultItems * 0.2).toFixed(1));

  const mintedDeltaPct = Number((8.6 + (creditScale - 1) * 100).toFixed(1));
  const equityDeltaPct = Number((24.1 + (blendedYieldMultiplier - 4.71) * 8).toFixed(1));

  const avgMintCostUsd = Number((reserveStakeUsd / Math.max(1, mintedCreditsAvc)).toFixed(2));
  const avgCpeUsd = Number((reserveStakeUsd / Math.max(1, totalDataVolumeM * 66800)).toFixed(3));
  const targetThresholdPct = Math.max(10, Math.min(99, Math.round(config.targetThresholdPct || 75)));
  const totalValuationActions = Math.round(1942800 * creditScale);

  const dailyTrend: DataBankTrendPoint[] = [
    { dateLabel: 'Oct 1', avcMintedK: Math.round(25 * creditScale), usdValueK: Math.round(15 * creditScale) },
    { dateLabel: 'Oct 6', avcMintedK: Math.round(35 * creditScale), usdValueK: Math.round(25 * creditScale) },
    {
      dateLabel: 'Oct 11',
      avcMintedK: Math.round(90 * creditScale),
      usdValueK: Math.round(65 * creditScale),
      callout: `${Math.round(96 * creditScale)}k Mint`,
    },
    { dateLabel: 'Oct 16', avcMintedK: Math.round(60 * creditScale), usdValueK: Math.round(70 * creditScale) },
    {
      dateLabel: 'Oct 21',
      avcMintedK: Math.round(85 * creditScale),
      usdValueK: Math.round(50 * creditScale),
      callout: `${Math.round(85 * creditScale)}k Proof`,
    },
    { dateLabel: 'Oct 26', avcMintedK: Math.round(55 * creditScale), usdValueK: Math.round(80 * creditScale) },
    { dateLabel: 'Oct 31', avcMintedK: Math.round(75 * creditScale), usdValueK: Math.round(60 * creditScale) },
  ];

  const domainShares = [
    {
      id: 'dom-crypt',
      domain: 'Crypt Proofs',
      basePct: 91.2,
      volM: 11.8,
      weight: 0.34,
      colorHex: '#F97316',
    },
    {
      id: 'dom-contracts',
      domain: 'Contracts',
      basePct: 84.6,
      volM: 9.4,
      weight: 0.25,
      colorHex: '#0EA5E9',
    },
    {
      id: 'dom-erp',
      domain: 'ERP Treasury',
      basePct: 78.4,
      volM: 4.2,
      weight: 0.19,
      colorHex: '#06B6D4',
    },
    {
      id: 'dom-library',
      domain: 'Library IP',
      basePct: 62.1,
      volM: 2.1,
      weight: 0.13,
      colorHex: '#6366F1',
    },
    {
      id: 'dom-crm',
      domain: 'CRM & Nodes',
      basePct: 54.3,
      volM: 1.3,
      weight: 0.09,
      colorHex: '#8B5CF6',
    },
  ];

  const domainBars: DataBankDomainBar[] = domainShares.map((d) => {
    const creditsAvc = Math.round(mintedCreditsAvc * d.weight);
    const usdValue = Math.round(dataEquityUsd * d.weight);
    const fulfillmentPct = Number(
      Math.min(99.9, d.basePct + (creditScale - 1) * 5).toFixed(1),
    );
    return {
      id: d.id,
      domain: d.domain,
      fulfillmentPct,
      volumeLabel: `${(d.volM * Math.pow(creditScale, 0.35)).toFixed(1)}M u`,
      creditsAvc,
      usdValue,
      colorHex: d.colorHex,
    };
  });

  const sovRows: DataBankSovRow[] = [
    {
      id: 'sov-core',
      label: 'ΛV Sovereign Core (Our Vault)',
      sharePct: 34.2,
      badgeText: '↑ #1 Rank',
      isPrimaryRank: true,
      colorHex: '#F97316',
    },
    {
      id: 'sov-qiskit',
      label: 'Quantum RK4 Proofs',
      sharePct: 24.5,
      badgeText: 'Tier A Pool',
      colorHex: '#0EA5E9',
    },
    {
      id: 'sov-contracts',
      label: 'Smart Contracts & Seals',
      sharePct: 18.1,
      badgeText: 'Tier B Pool',
      colorHex: '#8B5CF6',
    },
    {
      id: 'sov-library',
      label: 'Library & Research IP',
      sharePct: 14.3,
      badgeText: 'Tier C Pool',
      colorHex: '#10B981',
    },
    {
      id: 'sov-nodes',
      label: 'Edge Nodes & CRM Combined',
      sharePct: 8.9,
      badgeText: '12 nodes',
      colorHex: '#64748B',
    },
  ];

  const baseAssets = [
    {
      id: '#AV-01',
      domain: 'Crypt Proofs',
      format: 'SHA-256 Seal',
      baseM: 2.41,
      unit: 'M',
      yieldRatePct: 8.92,
      roasMultiplier: 5.24,
      share: 0.28,
    },
    {
      id: '#AV-04',
      domain: 'Contracts',
      format: 'Legal Ledger',
      baseM: 1.85,
      unit: 'M',
      yieldRatePct: 7.41,
      roasMultiplier: 4.81,
      share: 0.24,
    },
    {
      id: '#AV-12',
      domain: 'RK4 Qiskit',
      format: 'Statevector',
      baseM: 1.12,
      unit: 'M',
      yieldRatePct: 6.2,
      roasMultiplier: 4.15,
      share: 0.19,
    },
    {
      id: '#AV-09',
      domain: 'Crypt Proofs',
      format: 'TOTP Seed',
      baseM: 980,
      unit: 'K',
      yieldRatePct: 9.14,
      roasMultiplier: 5.6,
      share: 0.17,
    },
    {
      id: '#AV-22',
      domain: 'Contracts',
      format: 'Wet-Ink Hash',
      baseM: 650,
      unit: 'K',
      yieldRatePct: 5.12,
      roasMultiplier: 3.4,
      share: 0.12,
    },
  ];

  const topAssets: DataBankAssetRow[] = baseAssets.map((a) => {
    const creditsAvc = Math.round(mintedCreditsAvc * a.share);
    const usdValue = Math.round(dataEquityUsd * a.share);
    const scaledVal = a.baseM * Math.pow(creditScale, 0.35);
    const volumeLabel =
      a.unit === 'M' ? `${scaledVal.toFixed(2)}M` : `${Math.round(scaledVal)}K`;
    return {
      id: a.id,
      domain: a.domain,
      format: a.format,
      volumeLabel,
      yieldRatePct: a.yieldRatePct,
      roasMultiplier: Number((a.roasMultiplier * (blendedYieldMultiplier / 4.71)).toFixed(2)),
      creditsAvc,
      usdValue,
    };
  });

  const tierDistribution: DataBankTierRow[] = [
    { tierLabel: 'Tier 1 Proofs', sharePct: 42, colorHex: '#F97316' },
    { tierLabel: 'Tier 2 Contracts', sharePct: 38, colorHex: '#0EA5E9' },
    { tierLabel: 'Tier 3 IP Catalog', sharePct: 12, colorHex: '#06B6D4' },
    { tierLabel: 'Tier 4 Telemetry', sharePct: 8, colorHex: '#64748B' },
  ];

  const ledgerTags: DataBankTagRow[] = [
    {
      tag: '#ZeroTrustProof',
      recordsLabel: `${Math.round(142 * creditScale)}K sealed hashes`,
      equityLabel: `${(4.8 * creditScale).toFixed(1)}M ΛVC`,
      creditsAvc: Math.round(19200 * creditScale),
      usdValue: Math.round(19200 * creditScale * exchangeRateUsd),
    },
    {
      tag: '#KuramotoQiskit',
      recordsLabel: `${Math.round(89 * creditScale)}K shot digests`,
      equityLabel: `${(3.1 * creditScale).toFixed(1)}M ΛVC`,
      creditsAvc: Math.round(13800 * creditScale),
      usdValue: Math.round(13800 * creditScale * exchangeRateUsd),
    },
    {
      tag: '#SovereignData',
      recordsLabel: `${Math.round(45 * creditScale)}K vault blocks`,
      equityLabel: `${(1.6 * creditScale).toFixed(1)}M ΛVC`,
      creditsAvc: Math.round(9850 * creditScale),
      usdValue: Math.round(9850 * creditScale * exchangeRateUsd),
    },
  ];

  const alerts: DataBankAlertItem[] = [
    {
      id: 'alert-spike',
      severity: 'critical',
      title: 'VALUATION SPIKE DETECTED',
      detail: `#ZeroTrustProof reached #1 Sovereign Yield Pool (+310% credit velocity)`,
      timestamp: 'Oct 28, 2026 • 14:32 PST',
      colorHex: '#EF4444',
    },
    {
      id: 'alert-reserve',
      severity: 'warning',
      title: 'RESERVE THRESHOLD WARNING',
      detail: `Vault Reserve Pool reached 92% of allocated daily liquidity stake ($${reserveStakeUsd.toLocaleString()})`,
      timestamp: 'Oct 29, 2026 • 09:15 PST',
      colorHex: '#F59E0B',
    },
    {
      id: 'alert-milestone',
      severity: 'info',
      title: 'MINTING MILESTONE HIT',
      detail: `@operator_prime sealed proof ledger crossed 1.0M verified ΛVC data units`,
      timestamp: 'Oct 30, 2026 • 18:40 PST',
      colorHex: '#3B82F6',
    },
    {
      id: 'alert-exceeded',
      severity: 'success',
      title: 'YIELD TARGET EXCEEDED',
      detail: `Data-Bank direct credit mint goal reached 108% of target (${mintedCreditsAvc.toLocaleString()} ΛVC)`,
      timestamp: 'Oct 31, 2026 • 11:05 PST',
      colorHex: '#10B981',
    },
  ];

  return {
    totalDataVolumeM,
    volumeTargetM,
    volumeGaugePct,
    volumeDeltaPct,
    verifiedProofsM,
    proofsGaugePct,
    proofsDeltaPct,
    proofsFreqPerNode,
    yieldVelocityPct,
    yieldGaugePct,
    yieldDeltaPct,
    networkAvgYieldPct,
    integrityScorePct,
    integrityDeltaPct,
    trackedHashesK,
    mintedCreditsAvc,
    mintedDeltaPct,
    dataEquityUsd,
    dataEquityUsdK,
    equityDeltaPct,
    blendedYieldMultiplier,
    blendedYieldDelta,
    reserveStakeUsd,
    exchangeRateUsd,
    avgMintCostUsd,
    avgCpeUsd,
    topAssetClassLabel: `Crypt Proofs (${topAssets[0]?.roasMultiplier.toFixed(2) ?? '5.24'}x Yield)`,
    targetThresholdPct,
    totalValuationActions,
    dailyTrend,
    domainBars,
    sovRows,
    integrityBreakdown: {
      verifiedPct: 88.5,
      pendingPct: 8.2,
      unsealedPct: 3.3,
    },
    topAssets,
    tierDistribution,
    ledgerTags,
    alerts,
  };
}

// ============================================================================
// #04 REGISTRAR WORKBENCH — .AV DOMAIN CONTRACTS, DNS/TLS, TOMBSTONES & .HOLO
// ============================================================================

export type RegistrarContractMode =
  | 'IMMUTABLE'
  | 'HEAD-POINTER'
  | 'PWEH-DAG'
  | 'TOMBSTONE';

export interface RegistrarDomainContract {
  id: string;
  domain: string;
  contractMode: RegistrarContractMode;
  kappaLabel: string;
  cacheTtlSec: number;
  botBudgetLimit: number;
  parentHashDepth: number;
  authorityKeyPub: string;
  ed25519Signature: string;
  requestsPerMin: number;
  tlsStatus: 'Valid' | 'Degraded';
  proofStatus: 'Active' | 'Halted' | '410 Gone' | '503 Suspended';
  suspended503: boolean;
  activeHoloId: string;
  activeHoloName: string;
  avLockHash: string;
  pwehWitnessHash: string;
  updatedAt: string;
}

export interface RetractedArtifactRecord {
  id: string;
  artifactId: string;
  domainContract: string;
  retractedAt: string;
  reason: string;
  status: '410 Gone';
  tombstoneProofHash: string;
  ed25519RevocationSig: string;
}

export interface StagedHoloArtifact {
  id: string;
  fileName: string;
  studioOrigin: string;
  bundleSha256: string;
  parentHash: string;
  kappaTarget: string;
  sizeKb: number;
  stagedAt: string;
}

export interface RegistrarRoutingState {
  primeServerEndpoint: string;
  resolverPath: string;
  localCaName: string;
  localCaSerial: string;
  localCaTrusted: boolean;
  lastTrustSyncAt: string;
  dnsCacheFlushedAt: string;
  tlsHandshakeMs: number;
}

const STORAGE_REGISTRAR_DOMAINS = 'avprime_vault_registrar_domains_v1';
const STORAGE_REGISTRAR_TOMBSTONES = 'avprime_vault_registrar_tombstones_v1';
const STORAGE_REGISTRAR_HOLOS = 'avprime_vault_registrar_holos_v1';
const STORAGE_REGISTRAR_ROUTING = 'avprime_vault_registrar_routing_v1';

export const DEFAULT_REGISTRAR_DOMAINS: readonly RegistrarDomainContract[] = [
  {
    id: 'av-dom-01',
    domain: 'constitution.av',
    contractMode: 'IMMUTABLE',
    kappaLabel: 'κ-SOVEREIGN-01',
    cacheTtlSec: 600,
    botBudgetLimit: 32,
    parentHashDepth: 16,
    authorityKeyPub: 'ed25519:9f86d081884c7d659a2feaa0c55ad015',
    ed25519Signature:
      '7a4e91c3b82d4019f6a52e81c490d2b73e1f84a69c0d52b1e74f93a8c2d1056e',
    requestsPerMin: 42,
    tlsStatus: 'Valid',
    proofStatus: 'Active',
    suspended503: false,
    activeHoloId: 'holo-01',
    activeHoloName: 'constitution-v4.holo',
    avLockHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    pwehWitnessHash: 'pweh:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fc',
    updatedAt: '2026-04-08T14:22:08.000Z',
  },
  {
    id: 'av-dom-02',
    domain: 'myapp.av',
    contractMode: 'HEAD-POINTER',
    kappaLabel: 'κ-HEAD-04',
    cacheTtlSec: 120,
    botBudgetLimit: 140,
    parentHashDepth: 8,
    authorityKeyPub: 'ed25519:9f86d081884c7d659a2feaa0c55ad015',
    ed25519Signature:
      '3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e41d90f7b3a5e82c14d609f3b2',
    requestsPerMin: 68,
    tlsStatus: 'Valid',
    proofStatus: 'Active',
    suspended503: false,
    activeHoloId: 'holo-02',
    activeHoloName: 'myapp-quantum-ui.holo',
    avLockHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    pwehWitnessHash: 'pweh:8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2',
    updatedAt: '2026-04-08T15:10:00.000Z',
  },
  {
    id: 'av-dom-03',
    domain: 'meta-theorem.av',
    contractMode: 'PWEH-DAG',
    kappaLabel: 'κ-DAG-09',
    cacheTtlSec: 300,
    botBudgetLimit: 85,
    parentHashDepth: 12,
    authorityKeyPub: 'ed25519:9f86d081884c7d659a2feaa0c55ad015',
    ed25519Signature:
      'd14a028c2a3a2bc9476102bb288234c415a2b01f828ea62ac5b3e42f9173e4d1',
    requestsPerMin: 27,
    tlsStatus: 'Valid',
    proofStatus: 'Active',
    suspended503: false,
    activeHoloId: 'holo-03',
    activeHoloName: 'meta-theorem-proof.holo',
    avLockHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    pwehWitnessHash: 'pweh:2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e88',
    updatedAt: '2026-04-07T19:45:00.000Z',
  },
  {
    id: 'av-dom-04',
    domain: 'sovereign-mesh.av',
    contractMode: 'HEAD-POINTER',
    kappaLabel: 'κ-MESH-12',
    cacheTtlSec: 180,
    botBudgetLimit: 96,
    parentHashDepth: 10,
    authorityKeyPub: 'ed25519:9f86d081884c7d659a2feaa0c55ad015',
    ed25519Signature:
      '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
    requestsPerMin: 34,
    tlsStatus: 'Valid',
    proofStatus: 'Active',
    suspended503: false,
    activeHoloId: 'holo-04',
    activeHoloName: 'sovereign-mesh.holo',
    avLockHash: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    pwehWitnessHash: 'pweh:7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49',
    updatedAt: '2026-04-06T11:30:00.000Z',
  },
];

export const DEFAULT_RETRACTED_ARTIFACTS: readonly RetractedArtifactRecord[] = [
  {
    id: 'tomb-01',
    artifactId: 'ART-7F3A-9C1D',
    domainContract: 'auth.domain-contracts.core',
    retractedAt: '2025-05-17 14:22:08 UTC',
    reason: 'Contract Revoked',
    status: '410 Gone',
    tombstoneProofHash: 'tombstone.av:7f3a9c1d4b82e019a6c53d81f490b2e7',
    ed25519RevocationSig: 'ed25519:rev:91a4c7e208b1f5d63c94a8e01f2d7b95',
  },
  {
    id: 'tomb-02',
    artifactId: 'ART-8B2E-7D4F',
    domainContract: 'billing.domain-contracts.sub',
    retractedAt: '2025-05-17 13:58:11 UTC',
    reason: 'Contract Revoked',
    status: '410 Gone',
    tombstoneProofHash: 'tombstone.av:8b2e7d4f19c3a508e7b62d94c180f3a6',
    ed25519RevocationSig: 'ed25519:rev:4e72b9d103c8f6a52d81e4b90c3f7a62',
  },
  {
    id: 'tomb-03',
    artifactId: 'ART-3C1B-2A9E',
    domainContract: 'registry.domain-contracts.root',
    retractedAt: '2025-05-17 13:41:37 UTC',
    reason: 'Contract Revoked',
    status: '410 Gone',
    tombstoneProofHash: 'tombstone.av:3c1b2a9e84d7f601b5a93c72e810d4f9',
    ed25519RevocationSig: 'ed25519:rev:6c31f8a492d0e7b51a83c6f90e2b4d71',
  },
  {
    id: 'tomb-04',
    artifactId: 'ART-6D4C-1E7B',
    domainContract: 'resolver.domain-contracts.ext',
    retractedAt: '2025-05-17 12:19:55 UTC',
    reason: 'Contract Revoked',
    status: '410 Gone',
    tombstoneProofHash: 'tombstone.av:6d4c1e7b92a8f305c6d14b89a270e5c3',
    ed25519RevocationSig: 'ed25519:rev:2b84e1c709a3f5d84c62b9e10f3a7d54',
  },
  {
    id: 'tomb-05',
    artifactId: 'ART-9A7F-3B2C',
    domainContract: 'legacy.domain-contracts.internal',
    retractedAt: '2025-05-17 11:03:22 UTC',
    reason: 'Contract Revoked',
    status: '410 Gone',
    tombstoneProofHash: 'tombstone.av:9a7f3b2c51e8d409a7b26c83f190d6e4',
    ed25519RevocationSig: 'ed25519:rev:8d19a6f304c7e2b95a71d8c30e4f6b29',
  },
];

export const DEFAULT_STAGED_HOLO_ARTIFACTS: readonly StagedHoloArtifact[] = [
  {
    id: 'holo-01',
    fileName: 'constitution-v4.holo',
    studioOrigin: 'ARTS STUDIO · 01',
    bundleSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    parentHash: '00000000000000000003a9f2c8d14b7e91c402a8f6e5d3b1',
    kappaTarget: 'κ-SOVEREIGN-01',
    sizeKb: 428,
    stagedAt: '2026-04-08T14:15:00.000Z',
  },
  {
    id: 'holo-02',
    fileName: 'myapp-quantum-ui.holo',
    studioOrigin: 'ARTS STUDIO · 02',
    bundleSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    parentHash: '7a4e91c3b82d4019f6a52e81c490d2b73e1f84a69c0d52b1',
    kappaTarget: 'κ-HEAD-04',
    sizeKb: 1290,
    stagedAt: '2026-04-08T15:02:00.000Z',
  },
  {
    id: 'holo-03',
    fileName: 'meta-theorem-proof.holo',
    studioOrigin: 'QUANTUM RK4 · 03',
    bundleSha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    parentHash: '3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e41d90f7b3',
    kappaTarget: 'κ-DAG-09',
    sizeKb: 864,
    stagedAt: '2026-04-07T19:30:00.000Z',
  },
  {
    id: 'holo-04',
    fileName: 'sovereign-mesh.holo',
    studioOrigin: 'ARTS STUDIO · 04',
    bundleSha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    parentHash: 'd14a028c2a3a2bc9476102bb288234c415a2b01f828ea62a',
    kappaTarget: 'κ-MESH-12',
    sizeKb: 612,
    stagedAt: '2026-04-06T11:15:00.000Z',
  },
];

export const DEFAULT_REGISTRAR_ROUTING: RegistrarRoutingState = {
  primeServerEndpoint: '127.0.0.1:4433 (prime-server)',
  resolverPath: '/etc/resolver/av',
  localCaName: 'ΛV-PRIME Local Root CA (ed25519)',
  localCaSerial: 'CA-AV-2026-OMEGA-7',
  localCaTrusted: true,
  lastTrustSyncAt: '2026-04-08 15:12:04 UTC',
  dnsCacheFlushedAt: '2026-04-08 15:10:22 UTC',
  tlsHandshakeMs: 1.4,
};

export function loadRegistrarDomains(): RegistrarDomainContract[] {
  return readJsonList(STORAGE_REGISTRAR_DOMAINS, DEFAULT_REGISTRAR_DOMAINS);
}

export function saveRegistrarDomains(items: RegistrarDomainContract[]): void {
  writeJsonList(STORAGE_REGISTRAR_DOMAINS, items);
}

export function loadRetractedArtifacts(): RetractedArtifactRecord[] {
  return readJsonList(STORAGE_REGISTRAR_TOMBSTONES, DEFAULT_RETRACTED_ARTIFACTS);
}

export function saveRetractedArtifacts(items: RetractedArtifactRecord[]): void {
  writeJsonList(STORAGE_REGISTRAR_TOMBSTONES, items);
}

export function loadStagedHoloArtifacts(): StagedHoloArtifact[] {
  return readJsonList(STORAGE_REGISTRAR_HOLOS, DEFAULT_STAGED_HOLO_ARTIFACTS);
}

export function saveStagedHoloArtifacts(items: StagedHoloArtifact[]): void {
  writeJsonList(STORAGE_REGISTRAR_HOLOS, items);
}

export function loadRegistrarRouting(): RegistrarRoutingState {
  if (!hasLocalStorage()) return { ...DEFAULT_REGISTRAR_ROUTING };
  try {
    const raw = window.localStorage.getItem(STORAGE_REGISTRAR_ROUTING);
    if (!raw) return { ...DEFAULT_REGISTRAR_ROUTING };
    return {
      ...DEFAULT_REGISTRAR_ROUTING,
      ...(JSON.parse(raw) as Partial<RegistrarRoutingState>),
    };
  } catch {
    return { ...DEFAULT_REGISTRAR_ROUTING };
  }
}

export function saveRegistrarRouting(routing: RegistrarRoutingState): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_REGISTRAR_ROUTING, JSON.stringify(routing));
  } catch {
    // Ignore storage quota issues
  }
}

// ============================================================================
// SOVEREIGN EMAIL (email.av) — DEFAULT VAULT MESSAGE ROUTER & CRM COMM LOGS
// ============================================================================

export type SovereignEmailCategory =
  | 'personal'
  | 'client'
  | 'system-alert'
  | 'contact-form';

export type MessageRouterFilterMode =
  | 'all'
  | 'raw-queue'
  | 'system-alerts'
  | 'keys-domains';

export interface SovereignMailIdentity {
  address: string;
  domain: string;
  ed25519PublicKey: string;
  ed25519KeyFingerprint: string;
  tlsCertFingerprint: string;
  primeServerEndpoint: string;
  cslGateEnforced: boolean;
  boundAt: string;
}

export interface SovereignEmailArtifact {
  id: string;
  fileName: string;
  category: SovereignEmailCategory;
  fromAddress: string;
  toAddress: string;
  subject: string;
  body: string;
  contentHash: string;
  senderTlsCert: string;
  ed25519Signature: string;
  pwehWitnessId: string;
  cslGatePassed: boolean;
  crmContactId?: string;
  clientName?: string;
  clientOrg?: string;
  linkedContractCode?: string;
  linkedContractStatus?: string;
  linkedInvoiceCode?: string;
  linkedInvoiceAmountUsd?: number;
  linkedErpProjectCode?: string;
  previousPwehWitnesses?: string[];
  repliedAt?: string;
  replyBody?: string;
  replySignature?: string;
  replyArtifactName?: string;
  receivedAt: string;
}

const STORAGE_SOVEREIGN_MAIL_IDENTITY = 'avprime_vault_sovereign_mail_identity_v1';
const STORAGE_SOVEREIGN_EMAILS = 'avprime_vault_sovereign_emails_v1';

export const DEFAULT_SOVEREIGN_MAIL_IDENTITY: SovereignMailIdentity = {
  address: 'alice@alice.av',
  domain: 'alice.av',
  ed25519PublicKey: 'ed25519:alice:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822c',
  ed25519KeyFingerprint: 'ED25519-ALICE-9F86-D081-A3BF-4F1B',
  tlsCertFingerprint: 'TLS1.3-LOCAL-CA-ALICE-7A4E-91C3-B82D',
  primeServerEndpoint: 'https://127.0.0.1:4433/prime-server/csl-gate',
  cslGateEnforced: true,
  boundAt: '2026-04-08T08:00:00.000Z',
};

export const DEFAULT_SOVEREIGN_EMAILS: readonly SovereignEmailArtifact[] = [
  {
    id: 'mail-av-01',
    fileName: 'bob-weekend-trip.email.av',
    category: 'personal',
    fromAddress: 'bob@bob.av',
    toAddress: 'alice@alice.av',
    subject: 'Weekend cabin trip & offline mesh rig',
    body: 'Hey Alice — are we still heading up to the ridge cabin this weekend? I packed the portable sovereign transceiver so we can test peer-to-peer .av packet relays off-grid. Let me know what time you want to depart.',
    contentHash: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    senderTlsCert: 'TLS1.3::CN=bob.av::SHA256:4B22-7777-D4DD-1FC6',
    ed25519Signature: 'ed25519:bob:7a4e91c3b82d4019f6a52e81c490d2b73e1f84a69c0d52b1',
    pwehWitnessId: 'pweh:receipt:9f86d081884c7d659a2feaa0c55ad015',
    cslGatePassed: true,
    receivedAt: '2026-04-08T16:42:10.000Z',
  },
  {
    id: 'mail-av-02',
    fileName: 'corp-q2-settlement.email.av',
    category: 'client',
    fromAddress: 'client@corp.com',
    toAddress: 'alice@alice.av',
    subject: 'Q2 Zero-Trust Core Deliverable & Invoice Settlement',
    body: 'Alice, our security audit board reviewed the latest PWEH witness chain for PRJ-01. Please confirm receipt of our countersigned MSA addendum and let us know if Invoice INV-2026-104.av is cleared for wire settlement.',
    contentHash: 'sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    senderTlsCert: 'TLS1.3::CN=corp.com::SHA256:8F43-4346-648F-6B96',
    ed25519Signature: 'ed25519:corp:3c91a4f7820e1b5d69c42a8e01f3d7b95a2c68e41d90f7b3',
    pwehWitnessId: 'pweh:receipt:8f434346648f6b96df89dda901c5176b',
    cslGatePassed: true,
    crmContactId: 'crm-02',
    clientName: 'Marcus Vance (Corp Counsel)',
    clientOrg: 'Corp Enterprise / Aethelgard Legal',
    linkedContractCode: 'NDA-01 / MSA-CORP-2026',
    linkedContractStatus: 'Countersigned · Active Seal',
    linkedInvoiceCode: 'INV-2026-104.av',
    linkedInvoiceAmountUsd: 16800,
    linkedErpProjectCode: 'PRJ-01',
    previousPwehWitnesses: [
      'pweh:8f434346648f6b96df89dda901c5176b',
      'pweh:4b227777d4dd1fc61c6f884f48641d02',
      'pweh:2c26b46b68ffc68ff99b453c1d304134',
    ],
    receivedAt: '2026-04-08T16:15:00.000Z',
  },
  {
    id: 'mail-av-03',
    fileName: 'company-rk4-calibration.email.av',
    category: 'client',
    fromAddress: 'client@company.com',
    toAddress: 'alice@alice.av',
    subject: 'Helios Lab RK4 Qiskit Shot Calibration & Retainer',
    body: 'Dr. Rostova and the company procurement team approved the 1024-shot stabilizer statevector benchmark. We attached our updated witness hash and are ready to release the PRJ-02 milestone tranche.',
    contentHash: 'sha256:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    senderTlsCert: 'TLS1.3::CN=company.com::SHA256:2C26-B46B-68FF-C68F',
    ed25519Signature: 'ed25519:company:d14a028c2a3a2bc9476102bb288234c415a2b01f828ea62a',
    pwehWitnessId: 'pweh:receipt:2c26b46b68ffc68ff99b453c1d304134',
    cslGatePassed: true,
    crmContactId: 'crm-01',
    clientName: 'Dr. Elena Rostova',
    clientOrg: 'Helios Photonics Lab',
    linkedContractCode: 'RES-02 / QISKIT-SLA',
    linkedContractStatus: 'Sealed · Tier Advisor',
    linkedInvoiceCode: 'INV-2026-112.av',
    linkedInvoiceAmountUsd: 11200,
    linkedErpProjectCode: 'PRJ-02',
    previousPwehWitnesses: [
      'pweh:2c26b46b68ffc68ff99b453c1d304134',
      'pweh:7902699be42c8a8e46fbbb4501726517',
    ],
    receivedAt: '2026-04-08T15:30:00.000Z',
  },
  {
    id: 'mail-av-04',
    fileName: 'contact-form-myapp.email.av',
    category: 'contact-form',
    fromAddress: 'contact@myapp.av',
    toAddress: 'alice@alice.av',
    subject: 'Public <form> Inquiry via myapp.av (prime-server)',
    body: 'Visitor submission from https://myapp.av/contact — Sender: Aria Chen <aria@browser-visitor.net> · Message: "We saw your sovereign .holo portfolio in a standard browser and would love to commission a custom generative synthesizer deck."',
    contentHash: 'sha256:ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    senderTlsCert: 'TLS1.3::CN=myapp.av (Local Domain Key)::SHA256:EF2D-127D-E37B-942B',
    ed25519Signature: 'ed25519:myapp.av:5e884898da28047151d0e56f8dc6292773603d0d6aabbdd6',
    pwehWitnessId: 'pweh:receipt:7902699be42c8a8e46fbbb4501726517',
    cslGatePassed: true,
    receivedAt: '2026-04-08T14:55:00.000Z',
  },
  {
    id: 'mail-av-05',
    fileName: 'sys-alert-tombstone.email.av',
    category: 'system-alert',
    fromAddress: 'kernel@vault.av',
    toAddress: 'alice@alice.av',
    subject: 'Domain myapp.av tombstoned',
    body: 'SYSTEM ALERT [CSL-GATE :: REGISTRAR] — Domain myapp.av tombstoned (HTTP 410 Gone revocation proof staged in Red Zone). Verify ed25519 authority signature in Registrar if this revocation was unscheduled.',
    contentHash: 'sha256:7f3a9c1d4b82e019a6c53d81f490b2e77f3a9c1d4b82e019a6c53d81f490b2e7',
    senderTlsCert: 'TLS1.3::CN=vault.av (Loopback Root CA)::SHA256:CA-AV-2026-OMEGA-7',
    ed25519Signature: 'ed25519:kernel:91a4c7e208b1f5d63c94a8e01f2d7b95a2c68e41d90f7b3a',
    pwehWitnessId: 'pweh:sys:tombstone-7f3a9c1d4b82e019',
    cslGatePassed: true,
    receivedAt: '2026-04-08T14:22:08.000Z',
  },
  {
    id: 'mail-av-06',
    fileName: 'sys-alert-wasm-halted.email.av',
    category: 'system-alert',
    fromAddress: 'runtime@vault.av',
    toAddress: 'alice@alice.av',
    subject: 'WASM runtime halted',
    body: 'SYSTEM ALERT [SANDBOX :: BOT-BUDGET] — WASM runtime halted on isolate κ-HEAD-04 after exceeding deterministic instruction cycle budget. Memory pages zeroed and PWEH fault witness recorded.',
    contentHash: 'sha256:8b2e7d4f19c3a508e7b62d94c180f3a68b2e7d4f19c3a508e7b62d94c180f3a6',
    senderTlsCert: 'TLS1.3::CN=vault.av (Loopback Root CA)::SHA256:CA-AV-2026-OMEGA-7',
    ed25519Signature: 'ed25519:kernel:4e72b9d103c8f6a52d81e4b90c3f7a628b2e7d4f19c3a508',
    pwehWitnessId: 'pweh:sys:wasm-halt-8b2e7d4f19c3a508',
    cslGatePassed: true,
    receivedAt: '2026-04-08T13:58:11.000Z',
  },
  {
    id: 'mail-av-07',
    fileName: 'sys-alert-atlas-sig.email.av',
    category: 'system-alert',
    fromAddress: 'atlas@vault.av',
    toAddress: 'alice@alice.av',
    subject: 'Atlas signature updated',
    body: 'SYSTEM ALERT [ATLAS :: MERKLE ROOT] — Atlas signature updated for local sovereign root manifest. All 6 Vault channels and /etc/resolver/av trust anchors verified against ed25519 key ring.',
    contentHash: 'sha256:3c1b2a9e84d7f601b5a93c72e810d4f93c1b2a9e84d7f601b5a93c72e810d4f9',
    senderTlsCert: 'TLS1.3::CN=vault.av (Loopback Root CA)::SHA256:CA-AV-2026-OMEGA-7',
    ed25519Signature: 'ed25519:kernel:6c31f8a492d0e7b51a83c6f90e2b4d713c1b2a9e84d7f601',
    pwehWitnessId: 'pweh:sys:atlas-sig-3c1b2a9e84d7f601',
    cslGatePassed: true,
    receivedAt: '2026-04-08T13:41:37.000Z',
  },
  {
    id: 'mail-av-08',
    fileName: 'klangwerk-rotary-cad.email.av',
    category: 'client',
    fromAddress: 'devon@klangwerk.io',
    toAddress: 'alice@alice.av',
    subject: 'CNC Chamfer Die Sample & Dual-CRT Collar Tolerance',
    body: 'Alice — the brushed aluminum detent collar sample passed optical inspection. Once you sign off on the chamfer die tolerance in ERP PRJ-04, we will ship the batch and clear PO-2026-098.',
    contentHash: 'sha256:6d4c1e7b92a8f305c6d14b89a270e5c36d4c1e7b92a8f305c6d14b89a270e5c3',
    senderTlsCert: 'TLS1.3::CN=klangwerk.io::SHA256:6D4C-1E7B-92A8-F305',
    ed25519Signature: 'ed25519:klangwerk:2b84e1c709a3f5d84c62b9e10f3a7d546d4c1e7b92a8f305',
    pwehWitnessId: 'pweh:receipt:6d4c1e7b92a8f305c6d14b89a270e5c3',
    cslGatePassed: true,
    crmContactId: 'crm-04',
    clientName: 'Devon Alverez',
    clientOrg: 'Klangwerk Atelier',
    linkedContractCode: 'HW-04 / CAD-TOOLING',
    linkedContractStatus: 'Awaiting Die Sign-Off',
    linkedInvoiceCode: 'INV-2026-098.av',
    linkedInvoiceAmountUsd: 9400,
    linkedErpProjectCode: 'PRJ-04',
    previousPwehWitnesses: [
      'pweh:6d4c1e7b92a8f305c6d14b89a270e5c3',
      'pweh:9a7f3b2c51e8d409a7b26c83f190d6e4',
    ],
    receivedAt: '2026-04-08T12:19:55.000Z',
  },
];

export function loadSovereignMailIdentity(): SovereignMailIdentity {
  if (!hasLocalStorage()) return { ...DEFAULT_SOVEREIGN_MAIL_IDENTITY };
  try {
    const raw = window.localStorage.getItem(STORAGE_SOVEREIGN_MAIL_IDENTITY);
    if (!raw) return { ...DEFAULT_SOVEREIGN_MAIL_IDENTITY };
    return {
      ...DEFAULT_SOVEREIGN_MAIL_IDENTITY,
      ...(JSON.parse(raw) as Partial<SovereignMailIdentity>),
    };
  } catch {
    return { ...DEFAULT_SOVEREIGN_MAIL_IDENTITY };
  }
}

export function saveSovereignMailIdentity(identity: SovereignMailIdentity): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_SOVEREIGN_MAIL_IDENTITY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSovereignEmails(): SovereignEmailArtifact[] {
  return readJsonList(STORAGE_SOVEREIGN_EMAILS, DEFAULT_SOVEREIGN_EMAILS);
}

export function saveSovereignEmails(items: SovereignEmailArtifact[]): void {
  writeJsonList(STORAGE_SOVEREIGN_EMAILS, items);
}

/**
 * Filters the Default Vault's Message Router queue by the active router lens:
 * - 'all': Full transport queue (raw .av packets + system alerts)
 * - 'raw-queue': Incoming .av files that passed the CSL gate (personal, client, contact-form)
 * - 'system-alerts': System-generated alerts (tombstones, WASM halt, Atlas signature)
 * - 'keys-domains': Shows packets bound to the active ed25519 domain identity
 */
export function filterRouterEmails(
  emails: readonly SovereignEmailArtifact[],
  mode: MessageRouterFilterMode,
): SovereignEmailArtifact[] {
  if (mode === 'raw-queue') {
    return emails.filter((e) => e.category !== 'system-alert' && e.cslGatePassed);
  }
  if (mode === 'system-alerts') {
    return emails.filter((e) => e.category === 'system-alert');
  }
  return [...emails];
}

/**
 * Filters the Vault's Message Router down to CRM Communication Logs:
 * Automatically excludes personal emails (e.g. bob@bob.av), system alerts, and unlinked public contact forms,
 * returning only email.av artifacts linked to a CRM Client Record.
 */
export function filterCrmClientCommunicationEmails(
  emails: readonly SovereignEmailArtifact[],
  contacts: readonly CrmContact[],
): SovereignEmailArtifact[] {
  const contactIds = new Set(contacts.map((c) => c.id));
  const contactHandles = new Set(
    contacts.map((c) => c.handle.trim().toLowerCase()).filter(Boolean),
  );
  return emails.filter((email) => {
    if (email.category === 'personal' || email.category === 'system-alert') {
      return false;
    }
    if (email.category === 'client') {
      return true;
    }
    if (email.crmContactId && contactIds.has(email.crmContactId)) {
      return true;
    }
    return contactHandles.has(email.fromAddress.trim().toLowerCase());
  });
}

export function createSignedEmailReply(params: {
  email: SovereignEmailArtifact;
  replyBody: string;
  identity: SovereignMailIdentity;
  signatureHex: string;
  nowIso?: string;
}): SovereignEmailArtifact {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const cleanReply = params.replyBody.trim() || 'Acknowledged and countersigned via VΛULT ed25519 key.';
  const slug = params.email.fromAddress.split('@')[0]?.replace(/[^a-z0-9_-]/gi, '') || 'reply';
  return {
    ...params.email,
    repliedAt: nowIso,
    replyBody: cleanReply,
    replySignature: `ed25519:${params.identity.domain}:${params.signatureHex.slice(0, 48)}`,
    replyArtifactName: `reply-${slug}-${nowIso.slice(11, 19).replace(/:/g, '')}.email.av`,
  };
}

export function buildPublicContactFormEmailArtifact(params: {
  hostedDomain: string;
  visitorName: string;
  visitorEmail: string;
  subject: string;
  message: string;
  toAddress: string;
  contentHashHex: string;
  signatureHex: string;
  pwehHex: string;
  nowIso?: string;
}): SovereignEmailArtifact {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const cleanDomain = (params.hostedDomain.trim().toLowerCase() || 'myapp.av').replace(/^https?:\/\//, '');
  const senderAddress = `contact@${cleanDomain}`;
  const visitorName = params.visitorName.trim() || 'Standard Browser Visitor';
  const visitorEmail = params.visitorEmail.trim() || 'visitor@browser.net';
  const cleanSubject =
    params.subject.trim() || `Public <form> Submission via ${cleanDomain}`;
  const cleanMessage =
    params.message.trim() ||
    'Submitted via public HTML <form> on prime-server and signed locally by website domain key.';

  return {
    id: `mail-av-form-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fileName: `form-${cleanDomain.replace(/[^a-z0-9]/g, '-')}-${nowIso.slice(11, 19).replace(/:/g, '')}.email.av`,
    category: 'contact-form',
    fromAddress: senderAddress,
    toAddress: params.toAddress.trim() || 'alice@alice.av',
    subject: cleanSubject,
    body: `Visitor submission from https://${cleanDomain}/contact — Sender: ${visitorName} <${visitorEmail}> · Message: "${cleanMessage}"`,
    contentHash: `sha256:${params.contentHashHex}`,
    senderTlsCert: `TLS1.3::CN=${cleanDomain} (Website Domain Key)::SHA256:${params.contentHashHex.slice(0, 16).toUpperCase()}`,
    ed25519Signature: `ed25519:${cleanDomain}:${params.signatureHex.slice(0, 48)}`,
    pwehWitnessId: `pweh:receipt:${params.pwehHex.slice(0, 32)}`,
    cslGatePassed: true,
    receivedAt: nowIso,
  };
}



