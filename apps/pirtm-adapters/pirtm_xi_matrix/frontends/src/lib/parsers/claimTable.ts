import fs from 'node:fs';
import path from 'node:path';
import type { ClaimTableData, ClaimRow, ToolchainLock, ProgramGate, WorkstreamSection, ClaimStatus } from '../types/claim.js';

export function parseClaimStatus(statusStr: string): { status: ClaimStatus; raw: string } {
  const trimmed = statusStr.trim();
  if (trimmed.includes('✅') || trimmed.toLowerCase().includes('complete')) {
    return { status: 'Complete', raw: trimmed };
  }
  if (trimmed.includes('⚠️') || trimmed.toLowerCase().includes('partial')) {
    return { status: 'Partial', raw: trimmed };
  }
  if (trimmed.includes('⏳') || trimmed.toLowerCase().includes('in progress')) {
    return { status: 'InProgress', raw: trimmed };
  }
  if (trimmed.includes('❌') || trimmed.toLowerCase().includes('broken')) {
    return { status: 'Broken', raw: trimmed };
  }
  return { status: 'InProgress', raw: trimmed };
}

function parsePathAndSha(cell: string): { path: string; sha256?: string } | undefined {
  if (!cell || cell === '—' || cell === '-' || cell.trim() === '') return undefined;

  // Pattern like `path` `sha256` or `path`
  const codeBlocks = Array.from(cell.matchAll(/`([^`]+)`/g)).map(m => m[1]);
  if (codeBlocks.length >= 2) {
    return { path: codeBlocks[0], sha256: codeBlocks[1] };
  }
  if (codeBlocks.length === 1) {
    // Check if the single code block is a sha or path
    if (/^[a-f0-9]{64}$/i.test(codeBlocks[0])) {
      return { path: '', sha256: codeBlocks[0] };
    }
    return { path: codeBlocks[0] };
  }
  return { path: cell.trim() };
}

export function parseClaimTable(markdownContent: string): ClaimTableData {
  const lines = markdownContent.split('\n');

  const toolchain: ToolchainLock[] = [];
  const programGates: ProgramGate[] = [];
  const workstreams: WorkstreamSection[] = [];

  let currentSection = '';
  let currentAdrId = '';
  let currentAdrSha = '';
  let inTable = false;
  let headers: string[] = [];
  let tableRows: string[][] = [];

  const flushTable = () => {
    if (!inTable || tableRows.length === 0) return;

    if (currentSection.includes('Toolchain lock')) {
      for (const row of tableRows) {
        if (row.length >= 3) {
          toolchain.push({
            component: row[0].replace(/`/g, '').trim(),
            pinnedValue: row[1].replace(/`/g, '').trim(),
            evidence: row[2].replace(/`/g, '').trim()
          });
        }
      }
    } else if (currentSection.includes('Program gates')) {
      for (const row of tableRows) {
        if (row.length >= 3) {
          const resultText = row[2];
          const passed = resultText.includes('✅') || resultText.toLowerCase().includes('pass') || resultText.toLowerCase().includes('success');
          programGates.push({
            gate: row[0].replace(/`/g, '').trim(),
            command: row[1].replace(/`/g, '').trim(),
            result: resultText.trim(),
            passed
          });
        }
      }
    } else if (currentSection.includes('matrix') || currentSection.includes('Workstream') || currentSection.includes('Foundation')) {
      const claims: ClaimRow[] = [];
      for (const row of tableRows) {
        if (row.length >= 4) {
          const id = row[0].replace(/`/g, '').trim();
          const subsystem = row[1].trim();
          const claim = row[2].trim();
          const statusParsed = parseClaimStatus(row[3]);

          let leanCore;
          let runtimeCrate;
          let verification = '';
          let receipt;

          if (row.length >= 8) {
            leanCore = parsePathAndSha(row[4]);
            runtimeCrate = parsePathAndSha(row[5]);
            verification = row[6].trim();
            const receiptParsed = parsePathAndSha(row[7]);
            if (receiptParsed) {
              receipt = {
                name: receiptParsed.path,
                sha256: receiptParsed.sha256
              };
            }
          } else if (row.length >= 5) {
            verification = row[4].trim();
          }

          claims.push({
            id,
            subsystem,
            claim,
            status: statusParsed.status,
            statusRaw: statusParsed.raw,
            leanCore,
            runtimeCrate,
            verification,
            receipt
          });
        }
      }

      if (claims.length > 0) {
        workstreams.push({
          adrId: currentAdrId || currentSection,
          title: currentSection,
          sha256: currentAdrSha,
          claims
        });
      }
    }

    tableRows = [];
    inTable = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith('## ')) {
      flushTable();
      currentSection = line.substring(3).trim();
      currentAdrId = '';
      currentAdrSha = '';

      const adrMatch = currentSection.match(/(ADR-[0-9A-Za-z.\-]+)/);
      if (adrMatch) {
        currentAdrId = adrMatch[1];
      }
      continue;
    }

    if (line.includes('SHA-256:') || line.includes('document SHA-256:')) {
      const shaMatch = line.match(/`([a-f0-9]{64})`/);
      if (shaMatch) {
        currentAdrSha = shaMatch[1];
      }
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map(c => c.trim());

      // Check if separator line
      if (cells.every(c => /^:?-+:?$/.test(c))) {
        inTable = true;
        continue;
      }

      if (!inTable) {
        headers = cells;
      } else {
        tableRows.push(cells);
      }
    } else if (inTable && line === '') {
      flushTable();
    }
  }

  flushTable();

  let completeCount = 0;
  let partialCount = 0;
  let inProgressCount = 0;
  let brokenCount = 0;
  let totalClaims = 0;

  for (const ws of workstreams) {
    for (const c of ws.claims) {
      totalClaims++;
      if (c.status === 'Complete') completeCount++;
      else if (c.status === 'Partial') partialCount++;
      else if (c.status === 'InProgress') inProgressCount++;
      else if (c.status === 'Broken') brokenCount++;
    }
  }

  return {
    title: 'PIRTM README — Canonical Claim Table',
    toolchain,
    programGates,
    workstreams,
    totalClaims,
    completeCount,
    partialCount,
    inProgressCount,
    brokenCount,
    lastParsed: new Date().toISOString()
  };
}

export function loadAndParseClaimTable(filePath?: string): ClaimTableData {
  const targetPath = filePath || path.resolve(process.cwd(), 'docs/PIRTM-README-Claim-Table.md');
  const content = fs.readFileSync(targetPath, 'utf8');
  return parseClaimTable(content);
}
