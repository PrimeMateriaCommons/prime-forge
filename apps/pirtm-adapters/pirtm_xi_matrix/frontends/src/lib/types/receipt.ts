export interface ReceiptArtifact {
  path: string;
  sha256: string;
  module?: string;
  namespace?: string;
}

export interface KaniHarnessDetail {
  property: string;
  result: string;
}

export interface KaniSummary {
  harnesses_verified: number;
  checks_failed: number;
  checks_total: number;
  verification_time_seconds?: number;
}

export interface WorkstreamReceipt {
  adr_id: string;
  workstream: string;
  title: string;
  status: string;
  toolchain: {
    lean?: string;
    rustc?: string;
    kani?: string;
  };
  artifacts: Record<string, ReceiptArtifact>;
  formal_proofs?: {
    audit?: {
      clean: boolean;
      sorry_count: number;
      build: string;
      result: string;
    };
    [key: string]: unknown;
  };
  kani_harnesses?: {
    summary?: KaniSummary;
    [key: string]: KaniHarnessDetail | KaniSummary | undefined;
  };
  unit_tests?: {
    command: string;
    passed: number;
    failed: number;
  };
  attestation_status: string;
  receipt_filename: string;
  receipt_sha256?: string;
  on_tree_verified?: boolean;
  on_tree_details?: {
    artifact: string;
    expectedHash: string;
    actualHash?: string;
    exists: boolean;
    matches: boolean;
  }[];
}
