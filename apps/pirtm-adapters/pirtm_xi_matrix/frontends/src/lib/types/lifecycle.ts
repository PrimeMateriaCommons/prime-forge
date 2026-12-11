export interface EvidenceItem {
  id: string;
  name: string;
  metric: string;
  value: string;
  status: 'ESTABLISHED' | 'QUALIFIED' | 'REJECTED' | 'NOT_RUN' | 'PASS';
  evidenceGrade: 'E0' | 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6';
  description: string;
}

export interface LifecycleStage {
  id: string;
  name: string;
  stepNumber: number;
  description: string;
  status: 'Complete' | 'Active' | 'Pending' | 'Rejected';
  benchmarkRef?: string;
  heldOutMetric?: string;
}

export interface ModelLifecycleData {
  currentTruth: string;
  evidenceItems: EvidenceItem[];
  stages: LifecycleStage[];
  rawText: string;
}
