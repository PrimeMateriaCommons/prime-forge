export interface ContractTemplate {
  id: string;
  code: string;
  title: string;
  category: string;
  partyA: string;
  partyB: string;
  jurisdiction: string;
  body: string;
  isCustom?: boolean;
  createdAt: string;
}

export const PREMADE_CONTRACT_TEMPLATES: readonly ContractTemplate[] = [
  {
    id: 'tpl-mnda-01',
    code: 'MNDA-01',
    title: 'Mutual Non-Disclosure Agreement',
    category: 'Confidentiality',
    partyA: 'Operator PRIME',
    partyB: 'Counterparty Node',
    jurisdiction: 'Delaware, US',
    createdAt: '2026-01-01T00:00:00.000Z',
    body:
      '1. Confidential Material: Both Parties agree to safeguard all technical specifications, cryptographic keys, circuit parameters, and source artifacts disclosed under this seal.\n' +
      '2. Non-Use & Custody: Recipient shall restrict access strictly to verified keyholders and apply hardware-local SHA-256 / SHA3-256 integrity checks prior to transfer.\n' +
      '3. Term & Survival: Confidentiality obligations remain binding for five (5) years from the cryptographic timestamp recorded in the Vault Ledger.',
  },
  {
    id: 'tpl-escrow-02',
    code: 'ESCR-02',
    title: 'Autonomous Compute & Verification Escrow',
    category: 'Settlement',
    partyA: 'Operator PRIME',
    partyB: 'Compute Provider',
    jurisdiction: 'Zurich, CH',
    createdAt: '2026-01-01T00:00:00.000Z',
    body:
      '1. Deliverable Proof: Release of escrowed milestones occurs solely upon deterministic verification of RK4 physics convergence and Qiskit circuit fidelity >= 0.850.\n' +
      '2. Fail-Closed Custody: Any digest mismatch between local Crypt records and counterparty attestation halts settlement automatically.\n' +
      '3. Audit Trail: All state transitions, timestamps, and cryptographic signatures are anchored permanently inside the Vault Ledger.',
  },
  {
    id: 'tpl-zktransfer-03',
    code: 'ZKTR-03',
    title: 'Zero-Knowledge Research Transfer',
    category: 'IP Transfer',
    partyA: 'Operator PRIME',
    partyB: 'Research Consortium',
    jurisdiction: 'Singapore, SG',
    createdAt: '2026-01-01T00:00:00.000Z',
    body:
      '1. Artifact Provenance: Assignor transfers non-exclusive evaluation rights to the sealed datasets, proofs, and parameter manifests identified by cryptographic digest.\n' +
      '2. No Cloud Exfiltration: Verification takes place on air-gapped or strictly browser-local hardware without third-party telemetry.\n' +
      '3. Execution Binding: Digital signature digest and RFC 6238 TOTP seal establish mutual execution integrity.',
  },
  {
    id: 'tpl-custody-04',
    code: 'CUST-04',
    title: 'Dual-Control Hardware Custody Protocol',
    category: 'Governance',
    partyA: 'Operator PRIME',
    partyB: 'Hardware Witness',
    jurisdiction: 'London, UK',
    createdAt: '2026-01-01T00:00:00.000Z',
    body:
      '1. Dual Attestation: Critical crypt modifications require both a canonical digital digest seal and an optional wet-ink physical witness capture.\n' +
      '2. Key Rotation: 160-bit Base32 TOTP seeds rotate immediately upon suspected device exposure, invalidating prior temporary tokens.\n' +
      '3. Chain Continuity: Every custody action appends a SHA-256 hash-linked entry into the Vault Ledger.',
  },
] as const;

const CUSTOM_TEMPLATES_STORAGE_KEY = 'av905_custom_contract_templates_v1';

export function loadCustomContractTemplates(): ContractTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ContractTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomContractTemplates(templates: ContractTemplate[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildCanonicalContractPayload(params: {
  templateCode: string;
  title: string;
  partyA: string;
  partyB: string;
  jurisdiction: string;
  effectiveDate: string;
  body: string;
}): string {
  return JSON.stringify({
    schema: 'avprime.contract.v1',
    templateCode: params.templateCode.trim(),
    title: params.title.trim(),
    partyA: params.partyA.trim(),
    partyB: params.partyB.trim(),
    jurisdiction: params.jurisdiction.trim(),
    effectiveDate: params.effectiveDate.trim(),
    body: params.body.trim(),
  });
}
