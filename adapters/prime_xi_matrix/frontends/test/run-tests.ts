import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAndParseClaimTable } from '../src/lib/parsers/claimTable.js';
import { loadAndParseAxiomLedger } from '../src/lib/parsers/axiomLedger.js';
import { loadAndParseModelLifecycle } from '../src/lib/parsers/modelLifecycle.js';
import { verifyReceiptOnTree, verifyAllReceipts, verifyClaimTablePins } from '../src/lib/crypto/sha256.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../');

console.log('=== MULTIPLICITY GOVERNANCE FRONTEND TEST HARNESS (ADR-0194) ===');
console.log('Repository root:', repoRoot);

let failures = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`[PASS] ${msg}`);
  } else {
    console.error(`[FAIL] ${msg}`);
    failures++;
  }
}

// 1. Binding Gate F1: Parser Fidelity
console.log('\n--- Gate F1: Parser Fidelity ---');
try {
  const claimData = loadAndParseClaimTable(path.join(repoRoot, 'docs/PIRTM-README-Claim-Table.md'));
  assert(claimData.toolchain.length >= 3, `Parsed ${claimData.toolchain.length} toolchain locks (expected >= 3)`);
  assert(claimData.programGates.length >= 5, `Parsed ${claimData.programGates.length} program gates (expected >= 5)`);
  assert(claimData.workstreams.length >= 5, `Parsed ${claimData.workstreams.length} workstream sections (expected >= 5)`);
  assert(claimData.totalClaims >= 30, `Parsed ${claimData.totalClaims} total claims (expected >= 30)`);
  assert(claimData.completeCount > 0, `Complete claims: ${claimData.completeCount}`);
  console.log(`Summary: Complete=${claimData.completeCount}, Partial=${claimData.partialCount}, InProgress=${claimData.inProgressCount}, Broken=${claimData.brokenCount}`);
} catch (err: any) {
  console.error('[FAIL] Error parsing claim table:', err.message);
  failures++;
}

// 2. Axiom Ledger Parser
console.log('\n--- Axiom Ledger Parser ---');
try {
  const ledgerData = loadAndParseAxiomLedger(path.join(repoRoot, 'docs/PIRTM-axiom-ledger.md'));
  assert(ledgerData.openDebts.length === 4, `Parsed ${ledgerData.openDebts.length} open debts (expected 4: AX-0001..AX-0004)`);
  assert(ledgerData.retiredDebts.length >= 4, `Parsed ${ledgerData.retiredDebts.length} retired debts (expected >= 4)`);
  assert(ledgerData.enforcementGaps.length >= 8, `Parsed ${ledgerData.enforcementGaps.length} enforcement gaps (expected >= 8: ENF-0001..ENF-0008)`);
} catch (err: any) {
  console.error('[FAIL] Error parsing axiom ledger:', err.message);
  failures++;
}

// 3. Model Lifecycle Parser
console.log('\n--- Model Lifecycle Parser ---');
try {
  const lifecycleData = loadAndParseModelLifecycle(path.join(repoRoot, 'docs/MODEL_LIFECYCLE.md'));
  assert(lifecycleData.stages.length >= 10, `Parsed ${lifecycleData.stages.length} lifecycle stages (expected >= 10)`);
  assert(lifecycleData.evidenceItems.length >= 4, `Parsed ${lifecycleData.evidenceItems.length} evidence items (expected >= 4)`);
  assert(lifecycleData.currentTruth.length > 50, `Current truth extracted (${lifecycleData.currentTruth.length} chars)`);
} catch (err: any) {
  console.error('[FAIL] Error parsing model lifecycle:', err.message);
  failures++;
}

// 4. Binding Gate F2: Receipt Verification
console.log('\n--- Gate F2: Receipt Verification ---');
try {
  const receipts = verifyAllReceipts(path.join(repoRoot, 'artifacts/receipts'), repoRoot);
  assert(receipts.length >= 5, `Found and loaded ${receipts.length} receipts (expected >= 5)`);

  const d6Receipt = path.join(repoRoot, 'artifacts/receipts/ADR-0171-D6-type-algebra-receipt.json');
  const d6Verified = verifyReceiptOnTree(d6Receipt, repoRoot);
  assert(d6Verified.checks.length === 5, `D6 receipt contains 5 verified artifact checks`);
  assert(d6Verified.allArtifactsMatch, `D6 on-tree artifacts match physical SHA-256 hashes byte-identically`);

  const deReceipt = path.join(repoRoot, 'artifacts/receipts/ADR-0193-DE-dessins-enfants-receipt.json');
  const deVerified = verifyReceiptOnTree(deReceipt, repoRoot);
  assert(deVerified.checks.length === 9, `ADR-0193 Dessins d'Enfants contains 9 verified artifact checks`);
  assert(deVerified.allArtifactsMatch, `ADR-0193 on-tree artifacts match physical SHA-256 hashes byte-identically`);

  const table = loadAndParseClaimTable(path.join(repoRoot, 'docs/PIRTM-README-Claim-Table.md'));
  const pinResults = verifyClaimTablePins(table.workstreams.flatMap(w => w.claims), repoRoot);
  assert(pinResults.checks.filter(c => c.matches).length >= 50, `At least 50 claim table pins match on-tree SHA-256 (got ${pinResults.checks.filter(c => c.matches).length})`);
} catch (err: any) {
  console.error('[FAIL] Error verifying receipts:', err.message);
  failures++;
}

console.log('\n=== SUMMARY ===');
if (failures === 0) {
  console.log('ALL TESTS PASSED! Gates F1 and F2 are SATISFIED.');
  process.exit(0);
} else {
  console.error(`${failures} TEST(S) FAILED.`);
  process.exit(1);
}
