process.env.NODE_ENV = 'test';
import http from 'node:http';
import app from '../src/server/index.js';

const PORT = 3567;

console.log('=== MULTIPLICITY E2E SERVER & API GATE HARNESS (F4, F5) ===');

const server = app.listen(PORT, '127.0.0.1', async () => {
  console.log(`Test server running on port ${PORT}`);
  let failures = 0;

  function assert(cond: boolean, msg: string) {
    if (cond) {
      console.log(`[PASS] ${msg}`);
    } else {
      console.error(`[FAIL] ${msg}`);
      failures++;
    }
  }

  async function getJson(endpoint: string) {
    const res = await fetch(`http://127.0.0.1:${PORT}${endpoint}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} on ${endpoint}`);
    return res.json();
  }

  try {
    // 1. Health check
    const health = await getJson('/api/health');
    assert(health.status === 'ok', `Health endpoint responded ok (version: ${health.version})`);

    // 2. Claims endpoint
    const claims = await getJson('/api/claims');
    assert(claims.totalClaims >= 30, `Claims endpoint returned ${claims.totalClaims} claims`);
    assert(claims.toolchain.length >= 3, `Claims endpoint returned ${claims.toolchain.length} toolchain locks`);

    // 3. Claims pin verification endpoint
    const pins = await getJson('/api/claims/verify-pins');
    assert(pins.matchingCount >= 50, `Pin verification endpoint: ${pins.matchingCount}/${pins.totalChecked} pins matched`);

    // 4. Axiom Ledger endpoint
    const ledger = await getJson('/api/ledger');
    assert(ledger.openDebts.length === 4, `Ledger endpoint returned ${ledger.openDebts.length} open debts`);
    assert(ledger.enforcementGaps.length >= 8, `Ledger endpoint returned ${ledger.enforcementGaps.length} gaps`);

    // 5. Model Lifecycle endpoint
    const lifecycle = await getJson('/api/lifecycle');
    assert(lifecycle.stages.length >= 10, `Lifecycle endpoint returned ${lifecycle.stages.length} stages`);
    assert(lifecycle.evidenceItems.length >= 4, `Lifecycle endpoint returned ${lifecycle.evidenceItems.length} evidence items`);

    // 6. Receipts endpoint
    const receipts = await getJson('/api/receipts');
    assert(receipts.length >= 5, `Receipts endpoint returned ${receipts.length} receipts`);

    // 7. Binding Gate F4: Mutation endpoint
    console.log('\n--- Gate F4: Mutation Append ---');
    const mutationPayload = {
      check: 'frontend-automated-evolution-test',
      perturbation: 'Automated test perturbation for Gate F4',
      falsified: true,
      detail: 'Machine-checked verification gate executed successfully via test harness'
    };
    const mutationRes = await fetch(`http://127.0.0.1:${PORT}/api/mutations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mutationPayload)
    });
    assert(mutationRes.ok, `Mutation API responded 200 OK`);
    const mutationJson = await mutationRes.json();
    assert(mutationJson.success === true, `Mutation appended: ${mutationJson.appended}`);

    // 8. Static file serving (HTML)
    console.log('\n--- Gate F5: E2E Static UI Serving ---');
    const htmlRes = await fetch(`http://127.0.0.1:${PORT}/`);
    const htmlText = await htmlRes.text();
    assert(htmlText.includes('<div id="root"></div>'), `HTML includes root container`);
    assert(htmlText.includes('/bundle.js'), `HTML links to client bundle`);

    const bundleRes = await fetch(`http://127.0.0.1:${PORT}/bundle.js`);
    assert(bundleRes.ok, `Client bundle /bundle.js is accessible (HTTP 200)`);
    const bundleText = await bundleRes.text();
    assert(bundleText.length > 50000, `Client bundle size: ${bundleText.length} bytes`);

  } catch (err: any) {
    console.error('[ERROR] E2E test failure:', err.message);
    failures++;
  } finally {
    server.close(() => {
      console.log('\n=== E2E TEST SUMMARY ===');
      if (failures === 0) {
        console.log('ALL E2E SERVER & UI GATES PASSED! Gates F4 and F5 SATISFIED.');
        process.exit(0);
      } else {
        console.error(`${failures} E2E TEST(S) FAILED.`);
        process.exit(1);
      }
    });
  }
});
