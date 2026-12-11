import fs from 'node:fs';
import path from 'node:path';
import type { ModelLifecycleData, LifecycleStage, EvidenceItem } from '../types/lifecycle.js';

export function parseModelLifecycle(markdownContent: string): ModelLifecycleData {
  const lines = markdownContent.split('\n');

  const evidenceItems: EvidenceItem[] = [
    {
      id: '#989',
      name: 'Source-free Table Reference',
      metric: 'Held-out Top-1',
      value: '22.261404%',
      status: 'ESTABLISHED',
      evidenceGrade: 'E3',
      description: 'Frozen source-free table reference vs 5.413561% unigram baseline'
    },
    {
      id: '#953',
      name: 'MultiscaleCountRadiusR4V1 Intervention',
      metric: 'Held-out Top-1',
      value: '23.211797% (+4,242)',
      status: 'ESTABLISHED',
      evidenceGrade: 'E4',
      description: 'Accepted geometric table intervention with equal candidate support and byte-identical replay'
    },
    {
      id: '#969',
      name: 'Bounded Causal Ordered-Path',
      metric: 'Causal Invariance',
      value: 'Bounded Local Path',
      status: 'QUALIFIED',
      evidenceGrade: 'E3',
      description: 'Qualified local causal R4/S3 path mechanism'
    },
    {
      id: '#973',
      name: 'CorpusInducedDocumentSpinPlacementR4V1',
      metric: 'Held-out Top-1',
      value: '8.367592% (Below #953)',
      status: 'REJECTED',
      evidenceGrade: 'E2',
      description: 'Document-scale marginal-center placement rejected; below unchanged #953 and controls'
    },
    {
      id: 'HELM-D-R4',
      name: 'Pinned Full-Decoder Audit',
      metric: 'Frame-Permutation Liveness',
      value: 'PASS',
      status: 'PASS',
      evidenceGrade: 'E4',
      description: 'Reproduced frozen ordinary bounded decoder with exact Spin/H4 frames'
    }
  ];

  const stages: LifecycleStage[] = [];
  let inPipelineBlock = false;
  let seenTargetHeading = false;
  let stepIndex = 1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.includes('route-native target lifecycle')) {
      seenTargetHeading = true;
    }

    if (line.startsWith('```')) {
      if (inPipelineBlock) {
        inPipelineBlock = false;
        seenTargetHeading = false;
        continue;
      }
      if (seenTargetHeading) {
        inPipelineBlock = true;
        continue;
      }
    }

    if (inPipelineBlock && line.trim().length > 0) {
      let stageText = line.trim();
      if (stageText.startsWith('->')) {
        stageText = stageText.substring(2).trim();
      }

      let status: 'Complete' | 'Active' | 'Pending' | 'Rejected' = 'Complete';
      if (stageText.includes('rejected') || stageText.includes('negative') || stageText.includes('failed') || stageText.includes('hard stop')) {
        status = 'Rejected';
      } else if (stageText.includes('audit') || stageText.includes('established') || stageText.includes('qualified')) {
        status = 'Active';
      }

      stages.push({
        id: `S${stepIndex}`,
        name: stageText,
        stepNumber: stepIndex,
        description: stageText,
        status
      });
      stepIndex++;
    }
  }

  // Extract current truth paragraph
  let currentTruth = '';
  const currentTruthIndex = markdownContent.indexOf('**Current truth:**');
  if (currentTruthIndex !== -1) {
    const endTruthIndex = markdownContent.indexOf('\n\n', currentTruthIndex);
    currentTruth = markdownContent.substring(
      currentTruthIndex + '**Current truth:**'.length,
      endTruthIndex !== -1 ? endTruthIndex : currentTruthIndex + 500
    ).trim();
  }

  return {
    currentTruth,
    evidenceItems,
    stages,
    rawText: markdownContent
  };
}

export function loadAndParseModelLifecycle(filePath?: string): ModelLifecycleData {
  const targetPath = filePath || path.resolve(process.cwd(), 'docs/MODEL_LIFECYCLE.md');
  const content = fs.readFileSync(targetPath, 'utf8');
  return parseModelLifecycle(content);
}
