import fs from 'node:fs';
import path from 'node:path';
import type { AxiomLedgerData, AxiomDebt, RetiredAxiomDebt, EnforcementGap, AxiomStatus } from '../types/axiom.js';

export function parseAxiomLedger(markdownContent: string): AxiomLedgerData {
  const lines = markdownContent.split('\n');

  const openDebts: AxiomDebt[] = [];
  const retiredDebts: RetiredAxiomDebt[] = [];
  const enforcementGaps: EnforcementGap[] = [];

  let toolchain = {
    lean: 'leanprover/lean4:v4.34.0-rc2',
    evidence: ''
  };

  let currentSection = '';
  let inTable = false;
  let tableRows: string[][] = [];

  const flushTable = () => {
    if (!inTable || tableRows.length === 0) return;

    if (currentSection.includes('Open proof debts')) {
      for (const row of tableRows) {
        if (row.length >= 6) {
          openDebts.push({
            id: row[0].replace(/`/g, '').trim(),
            declaration: row[1].replace(/`/g, '').trim(),
            location: row[2].replace(/`/g, '').trim(),
            obligation: row[3].trim(),
            blocker: row[4].trim(),
            status: (row[5].replace(/`/g, '').trim().toUpperCase() as AxiomStatus) || 'OPEN'
          });
        }
      }
    } else if (currentSection.includes('Retired and closed proof debts')) {
      for (const row of tableRows) {
        if (row.length >= 6) {
          retiredDebts.push({
            id: row[0].replace(/`/g, '').trim(),
            declaration: row[1].replace(/`/g, '').trim(),
            was: row[2].trim(),
            resolution: row[3].trim(),
            evidence: row[4].trim(),
            status: (row[5].replace(/`/g, '').trim().toUpperCase() as AxiomStatus) || 'RETIRED'
          });
        }
      }
    } else if (currentSection.includes('Enforcement gaps')) {
      for (const row of tableRows) {
        if (row.length >= 5) {
          enforcementGaps.push({
            id: row[0].replace(/`/g, '').trim(),
            gap: row[1].trim(),
            requiredControl: row[2].trim(),
            evidence: row[3].trim(),
            status: (row[4].replace(/`/g, '').trim().toUpperCase() as AxiomStatus) || 'CLOSED'
          });
        }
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
      continue;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map(c => c.trim());

      if (cells.every(c => /^:?-+:?$/.test(c))) {
        inTable = true;
        continue;
      }

      if (inTable) {
        tableRows.push(cells);
      }
    } else if (inTable && line === '') {
      flushTable();
    }
  }

  flushTable();

  return {
    toolchain,
    openDebts,
    retiredDebts,
    enforcementGaps,
    lastParsed: new Date().toISOString()
  };
}

export function loadAndParseAxiomLedger(filePath?: string): AxiomLedgerData {
  const targetPath = filePath || path.resolve(process.cwd(), 'docs/PIRTM-axiom-ledger.md');
  const content = fs.readFileSync(targetPath, 'utf8');
  return parseAxiomLedger(content);
}
