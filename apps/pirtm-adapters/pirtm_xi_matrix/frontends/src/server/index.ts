import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadAndParseClaimTable } from '../lib/parsers/claimTable.js';
import { loadAndParseAxiomLedger } from '../lib/parsers/axiomLedger.js';
import { loadAndParseModelLifecycle } from '../lib/parsers/modelLifecycle.js';
import { verifyReceiptOnTree, verifyAllReceipts, verifyClaimTablePins } from '../lib/crypto/sha256.js';
import { runLeanVerification, runCargoTests, runKaniHarness } from '../lib/runners/verificationRunner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../../');
const publicDir = path.resolve(__dirname, '../../public');

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3400;

app.use(express.json());
app.use(express.static(publicDir));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    repoRoot,
    version: '1.0.0-ADR-0194'
  });
});

// Claims Table endpoint
app.get('/api/claims', (_req: Request, res: Response) => {
  try {
    const tablePath = path.join(repoRoot, 'docs/PIRTM-README-Claim-Table.md');
    const data = loadAndParseClaimTable(tablePath);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load claim table', message: err.message });
  }
});

// Live verification of claim table pins against physical disk
app.get('/api/claims/verify-pins', (_req: Request, res: Response) => {
  try {
    const tablePath = path.join(repoRoot, 'docs/PIRTM-README-Claim-Table.md');
    const table = loadAndParseClaimTable(tablePath);
    const allClaims = table.workstreams.flatMap(w => w.claims);
    const pinResults = verifyClaimTablePins(allClaims, repoRoot);
    res.json({
      totalChecked: pinResults.checks.length,
      matchingCount: pinResults.checks.filter(c => c.matches).length,
      allMatch: pinResults.allMatch,
      checks: pinResults.checks
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to verify claim pins', message: err.message });
  }
});

// Axiom Ledger endpoint
app.get('/api/ledger', (_req: Request, res: Response) => {
  try {
    const ledgerPath = path.join(repoRoot, 'docs/PIRTM-axiom-ledger.md');
    const data = loadAndParseAxiomLedger(ledgerPath);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load axiom ledger', message: err.message });
  }
});

// Model Lifecycle endpoint
app.get('/api/lifecycle', (_req: Request, res: Response) => {
  try {
    const lifecyclePath = path.join(repoRoot, 'docs/MODEL_LIFECYCLE.md');
    const data = loadAndParseModelLifecycle(lifecyclePath);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load model lifecycle', message: err.message });
  }
});

// All receipts with verification
app.get('/api/receipts', (_req: Request, res: Response) => {
  try {
    const receiptsDir = path.join(repoRoot, 'artifacts/receipts');
    const receipts = verifyAllReceipts(receiptsDir, repoRoot);
    res.json(receipts);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load receipts', message: err.message });
  }
});

// Single receipt
app.get('/api/receipts/:id', (req: Request, res: Response) => {
  try {
    const filename = req.params.id.endsWith('.json') ? req.params.id : `${req.params.id}.json`;
    const receiptPath = path.join(repoRoot, 'artifacts/receipts', filename);
    if (!fs.existsSync(receiptPath)) {
      res.status(404).json({ error: 'Receipt not found', filename });
      return;
    }
    const result = verifyReceiptOnTree(receiptPath, repoRoot);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to verify receipt', message: err.message });
  }
});

// Run Lean proof build
app.post('/api/verify/lean', async (_req: Request, res: Response) => {
  try {
    const result = await runLeanVerification(repoRoot);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Lean verification failed', message: err.message });
  }
});

// Run Rust tests
app.post('/api/verify/cargo', async (req: Request, res: Response) => {
  try {
    const crate = req.body?.crate as string | undefined;
    const result = await runCargoTests(crate, repoRoot);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Cargo test failed', message: err.message });
  }
});

// Run Kani model checker
app.post('/api/verify/kani', async (req: Request, res: Response) => {
  try {
    const crate = req.body?.crate as string | undefined;
    const result = await runKaniHarness(crate, repoRoot);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Kani run failed', message: err.message });
  }
});

// SSE Streaming endpoint for real-time verification logs
app.get('/api/verify/stream', async (req: Request, res: Response) => {
  const target = req.query.target as string; // 'lean' | 'cargo' | 'kani'
  const crate = req.query.crate as string | undefined;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('start', { target, crate, timestamp: new Date().toISOString() });

  const onChunk = (chunk: string, isError: boolean) => {
    sendEvent('log', { chunk, isError });
  };

  try {
    let result;
    if (target === 'lean') {
      result = await runLeanVerification(repoRoot, onChunk);
    } else if (target === 'cargo') {
      result = await runCargoTests(crate, repoRoot, onChunk);
    } else if (target === 'kani') {
      result = await runKaniHarness(crate, repoRoot, onChunk);
    } else {
      sendEvent('error', { message: `Unknown verification target: ${target}` });
      res.end();
      return;
    }

    sendEvent('complete', result);
  } catch (err: any) {
    sendEvent('error', { message: err.message });
  } finally {
    res.end();
  }
});

// Append to corpus evolution audit log (ADR-0194)
app.post('/api/mutations', (req: Request, res: Response) => {
  try {
    const { check, perturbation, falsified, detail } = req.body;
    if (!check || !perturbation || falsified === undefined || !detail) {
      res.status(400).json({ error: 'Missing required mutation fields (check, perturbation, falsified, detail)' });
      return;
    }

    const auditLogPath = path.join(repoRoot, 'docs/corpus-evolution-audit-log.md');
    const timestamp = new Date().toISOString();
    const newRow = `| ${timestamp} | \`${check}\` | ${perturbation} | ${falsified ? 'PASS' : 'FAIL'} | ${detail} |\n`;

    // Append to file safely
    fs.appendFileSync(auditLogPath, newRow, 'utf8');

    // Also mirror if artifact path exists
    const artifactMirror = path.join(repoRoot, 'artifacts/docs/corpus-evolution-audit-log.md');
    if (fs.existsSync(artifactMirror)) {
      fs.appendFileSync(artifactMirror, newRow, 'utf8');
    }

    res.json({ success: true, appended: newRow.trim() });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to record corpus evolution audit', message: err.message });
  }
});

// --- GoldWorm Laboratory Integration (ADR-0216) ---
const goldLabDir = path.join(repoRoot, 'Gold_Lab');

app.get('/api/labs/goldworm/status', (_req: Request, res: Response) => {
  try {
    const cubePath = path.join(goldLabDir, 'cube_uor.bin');
    const modelPath = path.join(goldLabDir, 'goldworm_v6_shd_ccp.py');
    const htmlPath = path.join(goldLabDir, 'index.html');

    const cubeExists = fs.existsSync(cubePath);
    const cubeSize = cubeExists ? fs.statSync(cubePath).size : 0;

    res.json({
      status: 'active',
      portfolioClass: 'Experimental / Reference',
      evidenceGrade: 'E2',
      adrs: ['ADR-0214', 'ADR-0215', 'ADR-0216', 'ADR-0217'],
      artifacts: {
        cube: {
          path: cubePath,
          exists: cubeExists,
          sizeBytes: cubeSize,
          expectedSizeBytes: 6544800,
          expectedSha256: 'd3143c6c5c1b6547b953e91f7012f37618b70f6281049e1ed34ab5857c6034f0'
        },
        modelScript: {
          path: modelPath,
          exists: fs.existsSync(modelPath)
        },
        staticLab: {
          path: htmlPath,
          exists: fs.existsSync(htmlPath)
        }
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to inspect Gold_Lab status', message: err.message });
  }
});

// Telemetry endpoint for GoldWorm acting upon Multiplicity/Foundations (ADR-0218)
app.get('/api/labs/goldworm/foundations', (_req: Request, res: Response) => {
  try {
    const telemetryPath = path.join(goldLabDir, 'foundations_telemetry.json');
    const foundationsDir = path.join(repoRoot, 'Foundations');
    const masterPath = path.join(repoRoot, 'Foundations.lean');

    let telemetry = null;
    if (fs.existsSync(telemetryPath)) {
      telemetry = JSON.parse(fs.readFileSync(telemetryPath, 'utf-8'));
    }

    res.json({
      status: 'active',
      corpus: 'Multiplicity/Foundations',
      adr: 'ADR-0218',
      exists: fs.existsSync(foundationsDir),
      masterEntryExists: fs.existsSync(masterPath),
      telemetry
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve Foundations telemetry', message: err.message });
  }
});

// Mount Gold_Lab static application with CSP headers isolating it from OPFS vault storage
app.use(
  '/labs/goldworm',
  (_req: Request, res: Response, next) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://fonts.gstatic.com data: blob:;"
    );
    next();
  },
  express.static(goldLabDir, { index: 'index.html' })
);

// Fallback to single page app index.html for unmatched routes
app.use((_req: Request, res: Response) => {
  const indexPath = path.join(publicDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Not Found');
  }
});

const isMainScript = process.argv[1] && (
  process.argv[1].endsWith('server/index.ts') ||
  process.argv[1].endsWith('server/index.js')
);

if (isMainScript) {
  app.listen(PORT, () => {
    console.log(`[Multiplicity Frontend] Running at http://localhost:${PORT} (dual-stack IPv4/IPv6)`);
    console.log(`[Multiplicity Frontend] Repository root: ${repoRoot}`);
  });
}

export default app;
