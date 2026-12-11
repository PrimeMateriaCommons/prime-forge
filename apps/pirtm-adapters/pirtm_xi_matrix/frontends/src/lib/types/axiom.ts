export type AxiomStatus = 'OPEN' | 'CLOSED' | 'RETIRED';

export interface AxiomDebt {
  id: string;
  declaration: string;
  location: string;
  obligation: string;
  blocker: string;
  status: AxiomStatus;
}

export interface RetiredAxiomDebt {
  id: string;
  declaration: string;
  was: string;
  resolution: string;
  evidence: string;
  status: AxiomStatus;
}

export interface EnforcementGap {
  id: string;
  gap: string;
  requiredControl: string;
  evidence: string;
  status: AxiomStatus;
}

export interface AxiomLedgerData {
  toolchain: {
    lean: string;
    evidence: string;
  };
  openDebts: AxiomDebt[];
  retiredDebts: RetiredAxiomDebt[];
  enforcementGaps: EnforcementGap[];
  lastParsed: string;
}
