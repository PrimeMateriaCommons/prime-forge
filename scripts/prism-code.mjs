#!/usr/bin/env node
/**
 * prism-code CLI wrapper — provides `inspect` subcommand for the replay gate.
 *
 * The vendored prism-code (compliance/try/vendor/prism-code) is a library,
 * not a CLI. This wrapper adds the `inspect` subcommand that
 * check_replay_identity.py needs: it prints the BLAKE3 digest of the
 * artifact file as JSON, matching the `prism-code inspect --json` contract
 * the replay gate expects.
 */
import { readFileSync } from 'node:fs';
import { blake3Hex } from '../compliance/try/vendor/prism-code/src/blake3.mjs';

const args = process.argv.slice(2);
const cmd = args[0];

if (cmd === 'inspect') {
  const path = args[1];
  try {
    const data = readFileSync(path);
    // The replay gate compares against the BLAKE3 of the full .holo file.
    const digest = blake3Hex(data);
    console.log(JSON.stringify({ digest: { blake3: digest } }, null, 2));
  } catch (e) {
    console.error(`prism-code inspect: ${e.message}`);
    process.exit(1);
  }
} else {
  console.error(`prism-code: unknown command '${cmd}'. Supported: inspect`);
  process.exit(1);
}