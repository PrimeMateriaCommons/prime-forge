import {
  computeDigestHex,
  generateBase32Secret,
  type HashAlgorithm,
} from './cryptoEngine';

export interface TotpProfile {
  secretBase32: string;
  issuer: string;
  accountLabel: string;
  lastVerifiedAt?: string;
}

export interface DigitalSignatureEntry {
  id: string;
  kind: 'digital';
  createdAt: string;
  name: string;
  date: string;
  location: string;
  memo: string;
  algorithm: HashAlgorithm;
  canonicalPayload: string;
  digestHex: string;
  totpVerifiedAt?: string;
}

export interface AnalogSignatureEntry {
  id: string;
  kind: 'analog';
  createdAt: string;
  executionCode9: string;
  executionHashFull: string;
  signerName: string;
  documentTitle: string;
  location: string;
  notes: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileSha256: string;
  captureSource: 'upload' | 'camera';
  previewDataUrl: string;
  totpVerifiedAt?: string;
}

export interface ContractVaultEntry {
  id: string;
  kind: 'contract';
  createdAt: string;
  templateCode: string;
  title: string;
  partyA: string;
  partyB: string;
  jurisdiction: string;
  effectiveDate: string;
  body: string;
  algorithm: HashAlgorithm;
  canonicalPayload: string;
  digestHex: string;
  signerName: string;
  totpVerifiedAt?: string;
  witnessImageDataUrl?: string;
}

export interface SimulationVaultEntry {
  id: string;
  kind: 'simulation';
  createdAt: string;
  label: string;
  couplingK: number;
  noiseGamma: number;
  orderR: number;
  meanPsi: number;
  fidelity: number;
  entropyBits: number;
  shots: number;
  dominantState: string;
  counts: number[];
  digestHex: string;
}

export interface ArtifactVaultEntry {
  id: string;
  kind: 'artifact';
  createdAt: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileSha256: string;
  notes: string;
  previewDataUrl?: string;
  textExcerpt?: string;
}

export type SignatureVaultEntry =
  | DigitalSignatureEntry
  | AnalogSignatureEntry
  | ContractVaultEntry
  | SimulationVaultEntry
  | ArtifactVaultEntry;

export type LedgerActionCategory =
  | 'security'
  | 'contract'
  | 'physics'
  | 'crypt'
  | 'hardware';

export interface VaultLedgerEvent {
  id: string;
  seq: number;
  timestamp: string;
  category: LedgerActionCategory;
  toolId: string;
  action: string;
  summary: string;
  prevHash: string;
  entryHash: string;
}

const TOTP_STORAGE_KEY = 'av905_totp_profile_v1';
const FALLBACK_VAULT_KEY = 'av905_signature_vault_fallback_v1';
const LEDGER_STORAGE_KEY = 'av905_vault_ledger_v1';
const IDB_NAME = 'av905_signature_vault_db';
const IDB_STORE = 'entries';
const IDB_VERSION = 1;

export function loadTotpProfile(): TotpProfile {
  try {
    const raw = window.localStorage.getItem(TOTP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TotpProfile>;
      if (parsed.secretBase32 && parsed.secretBase32.length >= 16) {
        return {
          secretBase32: parsed.secretBase32,
          issuer: parsed.issuer || 'ΛV-PRIME Signatures',
          accountLabel: parsed.accountLabel || 'operator@avprime.local',
          lastVerifiedAt: parsed.lastVerifiedAt,
        };
      }
    }
  } catch {
    // Ignore storage read failures
  }
  const fresh: TotpProfile = {
    secretBase32: generateBase32Secret(20),
    issuer: 'ΛV-PRIME Signatures',
    accountLabel: 'operator@avprime.local',
  };
  saveTotpProfile(fresh);
  return fresh;
}

export function saveTotpProfile(profile: TotpProfile): void {
  try {
    window.localStorage.setItem(TOTP_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors
  }
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallbackVault(): SignatureVaultEntry[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_VAULT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SignatureVaultEntry[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackVault(entries: SignatureVaultEntry[]): void {
  try {
    window.localStorage.setItem(FALLBACK_VAULT_KEY, JSON.stringify(entries));
  } catch {
    // Ignore localStorage quota fallback failures
  }
}

export async function listVaultEntries(): Promise<SignatureVaultEntry[]> {
  try {
    const db = await openVaultDb();
    return await new Promise<SignatureVaultEntry[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as SignatureVaultEntry[]).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readFallbackVault().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function saveVaultEntry(entry: SignatureVaultEntry): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const current = readFallbackVault().filter((item) => item.id !== entry.id);
    writeFallbackVault([entry, ...current]);
  }
}

export async function deleteVaultEntry(id: string): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    writeFallbackVault(readFallbackVault().filter((item) => item.id !== id));
  }
}

export function listLedgerEvents(): VaultLedgerEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VaultLedgerEvent[]) : [];
  } catch {
    return [];
  }
}

function writeLedgerEvents(events: VaultLedgerEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep up to 240 most recent events (newest first) while maintaining chain link from oldest kept
    window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(events.slice(0, 240)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function appendLedgerEvent(params: {
  category: LedgerActionCategory;
  toolId: string;
  action: string;
  summary: string;
}): Promise<VaultLedgerEvent[]> {
  const existing = listLedgerEvents();
  const latest = existing[0];
  const prevHash = latest?.entryHash ?? '0'.repeat(64);
  const seq = (latest?.seq ?? 0) + 1;
  const timestamp = new Date().toISOString();
  const canonical = `${seq}|${timestamp}|${params.category}|${params.toolId}|${params.action}|${params.summary}|${prevHash}`;
  const entryHash = await computeDigestHex('SHA-256', canonical);

  const event: VaultLedgerEvent = {
    id: `led-${seq}-${Date.now().toString(36)}`,
    seq,
    timestamp,
    category: params.category,
    toolId: params.toolId,
    action: params.action,
    summary: params.summary,
    prevHash,
    entryHash,
  };

  const next = [event, ...existing];
  writeLedgerEvents(next);
  return next;
}

export async function verifyLedgerChain(
  events: readonly VaultLedgerEvent[],
): Promise<{ valid: boolean; checkedCount: number; brokenSeq?: number }> {
  if (events.length === 0) {
    return { valid: true, checkedCount: 0 };
  }
  // Events are stored newest-first; reverse to check forward links among contiguous seqs
  const asc = [...events].reverse();
  for (let i = 0; i < asc.length; i++) {
    const ev = asc[i];
    if (i > 0 && ev.seq === asc[i - 1].seq + 1 && ev.prevHash !== asc[i - 1].entryHash) {
      return { valid: false, checkedCount: i + 1, brokenSeq: ev.seq };
    }
    const canonical = `${ev.seq}|${ev.timestamp}|${ev.category}|${ev.toolId}|${ev.action}|${ev.summary}|${ev.prevHash}`;
    const expected = await computeDigestHex('SHA-256', canonical);
    if (expected !== ev.entryHash) {
      return { valid: false, checkedCount: i + 1, brokenSeq: ev.seq };
    }
  }
  return { valid: true, checkedCount: asc.length };
}
