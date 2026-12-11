export type ClaimStatus = 'Complete' | 'Partial' | 'InProgress' | 'Broken';

export interface ToolchainLock {
  component: string;
  pinnedValue: string;
  evidence: string;
}

export interface ProgramGate {
  gate: string;
  command: string;
  result: string;
  passed: boolean;
}

export interface ClaimRow {
  id: string;
  subsystem: string;
  claim: string;
  status: ClaimStatus;
  statusRaw: string;
  leanCore?: {
    path: string;
    sha256?: string;
  };
  runtimeCrate?: {
    path: string;
    sha256?: string;
  };
  verification: string;
  receipt?: {
    name: string;
    sha256?: string;
  };
}

export interface WorkstreamSection {
  adrId: string;
  title: string;
  sha256: string;
  claims: ClaimRow[];
}

export interface ClaimTableData {
  title: string;
  toolchain: ToolchainLock[];
  programGates: ProgramGate[];
  workstreams: WorkstreamSection[];
  totalClaims: number;
  completeCount: number;
  partialCount: number;
  inProgressCount: number;
  brokenCount: number;
  lastParsed: string;
}
