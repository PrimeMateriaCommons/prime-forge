import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { WorkstreamReceipt } from '../types/receipt.js';

export function computeSha256(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function computeFileSha256(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return computeSha256(content);
}

export interface VerificationCheck {
  artifact: string;
  expectedHash: string;
  actualHash?: string;
  exists: boolean;
  matches: boolean;
}

export interface VerifiedReceiptResult {
  receiptFile: string;
  receiptSha256: string;
  receipt: WorkstreamReceipt;
  allArtifactsMatch: boolean;
  checks: VerificationCheck[];
}

export function verifyReceiptOnTree(receiptPath: string, repoRoot: string = process.cwd()): VerifiedReceiptResult {
  const receiptContent = fs.readFileSync(receiptPath, 'utf8');
  const receiptSha256 = computeSha256(receiptContent);
  const receipt = JSON.parse(receiptContent) as WorkstreamReceipt;

  receipt.receipt_filename = path.basename(receiptPath);
  receipt.receipt_sha256 = receiptSha256;

  const checks: VerificationCheck[] = [];
  let allArtifactsMatch = true;

  if (receipt.artifacts) {
    for (const [key, artifact] of Object.entries(receipt.artifacts)) {
      if (!artifact || !artifact.path) continue;
      const fullPath = path.resolve(repoRoot, artifact.path);
      const exists = fs.existsSync(fullPath);
      let actualHash: string | undefined;
      let matches = false;

      if (exists) {
        try {
          actualHash = computeFileSha256(fullPath);
          matches = actualHash === artifact.sha256;
        } catch {
          matches = false;
        }
      }

      if (!matches) {
        allArtifactsMatch = false;
      }

      checks.push({
        artifact: `${key} (${artifact.path})`,
        expectedHash: artifact.sha256,
        actualHash,
        exists,
        matches
      });
    }
  }

  receipt.on_tree_verified = allArtifactsMatch;
  receipt.on_tree_details = checks;

  return {
    receiptFile: path.basename(receiptPath),
    receiptSha256,
    receipt,
    allArtifactsMatch,
    checks
  };
}

export function verifyAllReceipts(receiptsDir?: string, repoRoot: string = process.cwd()): VerifiedReceiptResult[] {
  const targetDir = receiptsDir || path.resolve(repoRoot, 'artifacts/receipts');
  if (!fs.existsSync(targetDir)) return [];

  const files = fs.readdirSync(targetDir).filter(f => f.endsWith('.json'));
  return files.map(f => verifyReceiptOnTree(path.join(targetDir, f), repoRoot));
}

export interface ClaimPinVerification {
  claimId: string;
  artifactPath: string;
  expectedSha: string;
  actualSha?: string;
  exists: boolean;
  matches: boolean;
}

export function verifyClaimTablePins(
  claims: { id: string; leanCore?: { path: string; sha256?: string }; runtimeCrate?: { path: string; sha256?: string } }[],
  repoRoot: string = process.cwd()
): { allMatch: boolean; checks: ClaimPinVerification[] } {
  const checks: ClaimPinVerification[] = [];
  let allMatch = true;

  for (const c of claims) {
    if (c.leanCore?.path && c.leanCore.sha256) {
      const fullPath = path.resolve(repoRoot, c.leanCore.path);
      const exists = fs.existsSync(fullPath);
      let actualSha: string | undefined;
      let matches = false;

      if (exists) {
        try {
          actualSha = computeFileSha256(fullPath);
          matches = actualSha === c.leanCore.sha256;
        } catch {
          matches = false;
        }
      }

      if (!matches) allMatch = false;

      checks.push({
        claimId: c.id,
        artifactPath: c.leanCore.path,
        expectedSha: c.leanCore.sha256,
        actualSha,
        exists,
        matches
      });
    }

    if (c.runtimeCrate?.path && c.runtimeCrate.sha256) {
      const fullPath = path.resolve(repoRoot, c.runtimeCrate.path);
      const exists = fs.existsSync(fullPath);
      let actualSha: string | undefined;
      let matches = false;

      if (exists) {
        try {
          actualSha = computeFileSha256(fullPath);
          matches = actualSha === c.runtimeCrate.sha256;
        } catch {
          matches = false;
        }
      }

      if (!matches) allMatch = false;

      checks.push({
        claimId: c.id,
        artifactPath: c.runtimeCrate.path,
        expectedSha: c.runtimeCrate.sha256,
        actualSha,
        exists,
        matches
      });
    }
  }

  return { allMatch, checks };
}
