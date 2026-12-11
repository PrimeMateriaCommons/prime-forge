/**
 * Client-side cryptographic engine for the ΛV-905 Three-in-One Signatures Studio:
 * - RFC 6238 TOTP Authenticator (Base32 + HMAC-SHA1 via Web Crypto)
 * - SHA-256, SHA-384, SHA-512 (Web Crypto)
 * - FIPS 202 SHA3-256 (Keccak-f[1600], pure TypeScript)
 * - RFC 7693 BLAKE2s-256 (pure TypeScript)
 * - Cryptographically derived 9-character unambiguous alphanumeric Execution Hash
 */

export type HashAlgorithm =
  | 'SHA-256'
  | 'SHA-384'
  | 'SHA-512'
  | 'SHA3-256'
  | 'BLAKE2s-256';

export const HASH_ALGORITHMS: readonly HashAlgorithm[] = [
  'SHA-256',
  'SHA-384',
  'SHA-512',
  'SHA3-256',
  'BLAKE2s-256',
] as const;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
// Unambiguous handwriting alphabet (omits 0/O and 1/I)
export const ANALOG_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

const textEncoder = new TextEncoder();

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function getRandomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

// ============================================================================
// Base32 & RFC 6238 TOTP (HMAC-SHA1, 6 digits, 30-second period)
// ============================================================================

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

export function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${clean[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function generateBase32Secret(numBytes = 20): string {
  return base32Encode(getRandomBytes(numBytes));
}

export function buildOtpAuthUri(
  secretBase32: string,
  accountLabel: string,
  issuer = 'ΛV-PRIME Signatures',
): string {
  const cleanSecret = secretBase32.toUpperCase().replace(/[\s=-]+/g, '');
  const safeIssuer = encodeURIComponent(issuer.trim() || 'AV-PRIME');
  const safeAccount = encodeURIComponent(accountLabel.trim() || 'operator@avprime.local');
  return `otpauth://totp/${safeIssuer}:${safeAccount}?secret=${cleanSecret}&issuer=${safeIssuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function generateTotpCode(
  secretBase32: string,
  epochMs = Date.now(),
  stepSec = 30,
  digits = 6,
): Promise<string> {
  const keyBytes = base32Decode(secretBase32);
  if (keyBytes.length === 0) {
    throw new Error('Empty TOTP secret');
  }

  const counter = Math.floor(epochMs / 1000 / stepSec);
  const msg = new Uint8Array(8);
  let c = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    msg[i] = Number(c & 0xffn);
    c >>= 8n;
  }

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const sigBuf = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, msg);
  const hmac = new Uint8Array(sigBuf);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const mod = 10 ** digits;
  return String(binary % mod).padStart(digits, '0');
}

export async function verifyTotpCode(
  secretBase32: string,
  candidate: string,
  epochMs = Date.now(),
  windowSteps = 1,
): Promise<boolean> {
  const clean = candidate.replace(/\D/g, '');
  if (clean.length !== 6) return false;
  for (let offset = -windowSteps; offset <= windowSteps; offset++) {
    const expected = await generateTotpCode(secretBase32, epochMs + offset * 30_000);
    if (expected === clean) return true;
  }
  return false;
}

export function getTotpRemainingSeconds(epochMs = Date.now(), periodSec = 30): number {
  const elapsedInWindow = Math.floor(epochMs / 1000) % periodSec;
  return periodSec - elapsedInWindow;
}

// ============================================================================
// FIPS 202 SHA3-256 (Keccak-f[1600], rate = 136 bytes, domain suffix = 0x06)
// ============================================================================

const KECCAK_RC: readonly bigint[] = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];

const KECCAK_ROT: readonly number[] = [
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14,
];

const MASK64 = 0xffffffffffffffffn;

function rotl64(x: bigint, n: number): bigint {
  if (n === 0) return x;
  const bn = BigInt(n);
  return ((x << bn) | (x >> (64n - bn))) & MASK64;
}

function keccakF1600(state: BigUint64Array): void {
  const c = new BigUint64Array(5);
  const d = new BigUint64Array(5);
  const b = new BigUint64Array(25);

  for (let round = 0; round < 24; round++) {
    // Theta
    for (let x = 0; x < 5; x++) {
      c[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
    }
    for (let x = 0; x < 5; x++) {
      d[x] = c[(x + 4) % 5] ^ rotl64(c[(x + 1) % 5], 1);
    }
    for (let i = 0; i < 25; i++) {
      state[i] ^= d[i % 5];
    }

    // Rho and Pi
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const idx = x + 5 * y;
        const newX = y;
        const newY = (2 * x + 3 * y) % 5;
        b[newX + 5 * newY] = rotl64(state[idx], KECCAK_ROT[idx]);
      }
    }

    // Chi
    for (let y = 0; y < 5; y++) {
      const row = 5 * y;
      for (let x = 0; x < 5; x++) {
        state[row + x] =
          b[row + x] ^ ((~b[row + ((x + 1) % 5)] & MASK64) & b[row + ((x + 2) % 5)]);
      }
    }

    // Iota
    state[0] ^= KECCAK_RC[round];
  }
}

export function sha3_256(data: Uint8Array): Uint8Array {
  const rate = 136; // (1600 - 512) / 8
  const state = new BigUint64Array(25);
  const block = new Uint8Array(rate);

  let offset = 0;
  while (offset + rate <= data.length) {
    for (let i = 0; i < rate / 8; i++) {
      const base = offset + i * 8;
      const lane =
        BigInt(data[base]) |
        (BigInt(data[base + 1]) << 8n) |
        (BigInt(data[base + 2]) << 16n) |
        (BigInt(data[base + 3]) << 24n) |
        (BigInt(data[base + 4]) << 32n) |
        (BigInt(data[base + 5]) << 40n) |
        (BigInt(data[base + 6]) << 48n) |
        (BigInt(data[base + 7]) << 56n);
      state[i] ^= lane;
    }
    keccakF1600(state);
    offset += rate;
  }

  // Final padded block (SHA-3 domain separation 0x06 ... 0x80)
  block.fill(0);
  const rem = data.length - offset;
  if (rem > 0) {
    block.set(data.subarray(offset), 0);
  }
  block[rem] ^= 0x06;
  block[rate - 1] ^= 0x80;

  for (let i = 0; i < rate / 8; i++) {
    const base = i * 8;
    const lane =
      BigInt(block[base]) |
      (BigInt(block[base + 1]) << 8n) |
      (BigInt(block[base + 2]) << 16n) |
      (BigInt(block[base + 3]) << 24n) |
      (BigInt(block[base + 4]) << 32n) |
      (BigInt(block[base + 5]) << 40n) |
      (BigInt(block[base + 6]) << 48n) |
      (BigInt(block[base + 7]) << 56n);
    state[i] ^= lane;
  }
  keccakF1600(state);

  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    let lane = state[i];
    for (let b = 0; b < 8; b++) {
      out[i * 8 + b] = Number(lane & 0xffn);
      lane >>= 8n;
    }
  }
  return out;
}

// ============================================================================
// RFC 7693 BLAKE2s-256 (32-byte digest, unkeyed)
// ============================================================================

const BLAKE2S_IV = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

const BLAKE2S_SIGMA: readonly (readonly number[])[] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
];

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function blake2sCompress(
  h: Uint32Array,
  block: Uint8Array,
  tLow: number,
  tHigh: number,
  isLast: boolean,
): void {
  const m = new Uint32Array(16);
  for (let i = 0; i < 16; i++) {
    const b = i * 4;
    m[i] =
      (block[b] |
        (block[b + 1] << 8) |
        (block[b + 2] << 16) |
        (block[b + 3] << 24)) >>>
      0;
  }

  const v = new Uint32Array(16);
  v.set(h, 0);
  v.set(BLAKE2S_IV, 8);
  v[12] ^= tLow >>> 0;
  v[13] ^= tHigh >>> 0;
  if (isLast) {
    v[14] = (~v[14]) >>> 0;
  }

  const mix = (a: number, b: number, c: number, d: number, x: number, y: number) => {
    v[a] = (v[a] + v[b] + x) >>> 0;
    v[d] = rotr32(v[d] ^ v[a], 16);
    v[c] = (v[c] + v[d]) >>> 0;
    v[b] = rotr32(v[b] ^ v[c], 12);
    v[a] = (v[a] + v[b] + y) >>> 0;
    v[d] = rotr32(v[d] ^ v[a], 8);
    v[c] = (v[c] + v[d]) >>> 0;
    v[b] = rotr32(v[b] ^ v[c], 7);
  };

  for (let r = 0; r < 10; r++) {
    const s = BLAKE2S_SIGMA[r];
    mix(0, 4, 8, 12, m[s[0]], m[s[1]]);
    mix(1, 5, 9, 13, m[s[2]], m[s[3]]);
    mix(2, 6, 10, 14, m[s[4]], m[s[5]]);
    mix(3, 7, 11, 15, m[s[6]], m[s[7]]);
    mix(0, 5, 10, 15, m[s[8]], m[s[9]]);
    mix(1, 6, 11, 12, m[s[10]], m[s[11]]);
    mix(2, 7, 8, 13, m[s[12]], m[s[13]]);
    mix(3, 4, 9, 14, m[s[14]], m[s[15]]);
  }

  for (let i = 0; i < 8; i++) {
    h[i] = (h[i] ^ v[i] ^ v[i + 8]) >>> 0;
  }
}

export function blake2s256(data: Uint8Array): Uint8Array {
  const h = new Uint32Array(BLAKE2S_IV);
  // Parameter block word 0: fanout=1, depth=1, digest_length=32 => 0x01010020
  h[0] ^= 0x01010020;

  const block = new Uint8Array(64);
  let total = 0;

  if (data.length === 0) {
    blake2sCompress(h, block, 0, 0, true);
  } else {
    let offset = 0;
    while (offset + 64 < data.length) {
      block.set(data.subarray(offset, offset + 64), 0);
      total += 64;
      blake2sCompress(h, block, total >>> 0, Math.floor(total / 0x100000000) >>> 0, false);
      offset += 64;
    }
    block.fill(0);
    const rem = data.length - offset;
    block.set(data.subarray(offset), 0);
    total += rem;
    blake2sCompress(h, block, total >>> 0, Math.floor(total / 0x100000000) >>> 0, true);
  }

  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) {
    out[i * 4] = h[i] & 0xff;
    out[i * 4 + 1] = (h[i] >>> 8) & 0xff;
    out[i * 4 + 2] = (h[i] >>> 16) & 0xff;
    out[i * 4 + 3] = (h[i] >>> 24) & 0xff;
  }
  return out;
}

// ============================================================================
// Unified Multi-Algorithm Hashing & Canonical Digital Signature Payloads
// ============================================================================

export async function computeDigestHex(
  algorithm: HashAlgorithm,
  input: string | Uint8Array,
): Promise<string> {
  const bytes = typeof input === 'string' ? textEncoder.encode(input) : input;

  if (algorithm === 'SHA3-256') {
    return bytesToHex(sha3_256(bytes));
  }
  if (algorithm === 'BLAKE2s-256') {
    return bytesToHex(blake2s256(bytes));
  }

  const digest = await globalThis.crypto.subtle.digest(
    algorithm,
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
  );
  return bytesToHex(new Uint8Array(digest));
}

export interface DigitalSignatureFields {
  name: string;
  date: string;
  location: string;
  memo?: string;
}

export function buildCanonicalSignaturePayload(fields: DigitalSignatureFields): string {
  return JSON.stringify({
    schema: 'avprime.signature.v1',
    name: fields.name.trim(),
    date: fields.date.trim(),
    location: fields.location.trim(),
    memo: (fields.memo ?? '').trim(),
  });
}

// ============================================================================
// Analog Signature Ingest: 9-Character Unambiguous Alphanumeric Execution Code
// ============================================================================

export interface AnalogExecutionHash {
  executionCode9: string;
  formattedCode: string;
  executionHashFull: string;
  generatedAt: string;
}

export function formatAnalogCode9(code9: string): string {
  const clean = code9.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)} · ${clean.slice(3)}`;
  return `${clean.slice(0, 3)} · ${clean.slice(3, 6)} · ${clean.slice(6, 9)}`;
}

export async function generateAnalogExecutionHash(
  signerHint = '',
): Promise<AnalogExecutionHash> {
  const nonceHex = bytesToHex(getRandomBytes(16));
  const generatedAt = new Date().toISOString();
  const seed = `av905.analog.v1|${generatedAt}|${nonceHex}|${signerHint.trim()}`;
  const executionHashFull = await computeDigestHex('SHA-256', seed);

  // Derive 9 unambiguous characters directly from the SHA-256 execution digest bytes
  let code = '';
  for (let i = 0; i < 9; i++) {
    const byteVal = parseInt(executionHashFull.slice(i * 2, i * 2 + 2), 16);
    code += ANALOG_CODE_ALPHABET[byteVal % ANALOG_CODE_ALPHABET.length];
  }

  return {
    executionCode9: code,
    formattedCode: formatAnalogCode9(code),
    executionHashFull,
    generatedAt,
  };
}
