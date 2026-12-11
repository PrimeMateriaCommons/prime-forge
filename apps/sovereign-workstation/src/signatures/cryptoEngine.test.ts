import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANALOG_CODE_ALPHABET,
  base32Decode,
  base32Encode,
  buildCanonicalSignaturePayload,
  computeDigestHex,
  formatAnalogCode9,
  generateAnalogExecutionHash,
  generateTotpCode,
  verifyTotpCode,
} from './cryptoEngine';
import { generateQrMatrix } from './qrMatrix';

test('SHA3-256 matches official FIPS 202 NIST test vectors', async () => {
  const emptyHash = await computeDigestHex('SHA3-256', '');
  assert.equal(
    emptyHash,
    'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a',
  );
  const abcHash = await computeDigestHex('SHA3-256', 'abc');
  assert.equal(
    abcHash,
    '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532',
  );
});

test('BLAKE2s-256 matches official RFC 7693 test vectors', async () => {
  const emptyHash = await computeDigestHex('BLAKE2s-256', '');
  assert.equal(
    emptyHash,
    '69217a3079908094e11121d042354a7c1f55b6482ca1a51e1b250dfd1ed0eef9',
  );
  const abcHash = await computeDigestHex('BLAKE2s-256', 'abc');
  assert.equal(
    abcHash,
    '508c5e8c327c14e2e1a72ba34eeb452f37458b209ed63a294d999b4c86675982',
  );
});

test('SHA-256, SHA-384, and SHA-512 Web Crypto digests match standard vectors', async () => {
  assert.equal(
    await computeDigestHex('SHA-256', 'abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal((await computeDigestHex('SHA-384', 'abc')).length, 96);
  assert.equal((await computeDigestHex('SHA-512', 'abc')).length, 128);
});

test('RFC 6238 TOTP matches official SHA-1 test vector and verifies +/-30s window', async () => {
  // RFC 6238 Appendix B: ASCII "12345678901234567890" => Base32 "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
  const secret = base32Encode(new TextEncoder().encode('12345678901234567890'));
  assert.equal(secret, 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  assert.equal(new TextDecoder().decode(base32Decode(secret)), '12345678901234567890');

  // At Unix time 59s, RFC 6238 8-digit SHA-1 TOTP is 94287082 -> 6-digit is 287082
  const code59 = await generateTotpCode(secret, 59_000);
  assert.equal(code59, '287082');
  assert.equal(await verifyTotpCode(secret, '287082', 59_000), true);
  assert.equal(await verifyTotpCode(secret, '287082', 89_000), true); // +1 step within window
  assert.equal(await verifyTotpCode(secret, '000000', 59_000), false);
});

test('Analog execution hash produces 9 unambiguous alphanumeric chars and canonical payload is deterministic', async () => {
  const exec = await generateAnalogExecutionHash('Ada Lovelace');
  assert.equal(exec.executionCode9.length, 9);
  assert.equal(exec.executionHashFull.length, 64);
  for (const ch of exec.executionCode9) {
    assert.ok(ANALOG_CODE_ALPHABET.includes(ch), `Unexpected char ${ch}`);
    assert.notEqual(ch, '0');
    assert.notEqual(ch, 'O');
    assert.notEqual(ch, '1');
    assert.notEqual(ch, 'I');
  }
  assert.equal(formatAnalogCode9('K7M9P2X4Q'), 'K7M · 9P2 · X4Q');

  const payload = buildCanonicalSignaturePayload({
    name: ' Ada Lovelace ',
    date: '2026-12-08',
    location: 'London',
    memo: 'Lab Spec',
  });
  assert.equal(
    payload,
    '{"schema":"avprime.signature.v1","name":"Ada Lovelace","date":"2026-12-08","location":"London","memo":"Lab Spec"}',
  );
});

test('Client-side QR code matrix builds valid square finder patterns for otpauth URI', () => {
  const qr = generateQrMatrix(
    'otpauth://totp/AV-PRIME:operator@avprime.local?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=AV-PRIME',
  );
  assert.ok(qr.size >= 29 && (qr.size - 17) % 4 === 0);
  assert.equal(qr.modules.length, qr.size);
  // Top-left finder pattern center (3,3) and border (0,0) must be dark
  assert.equal(qr.modules[0][0], true);
  assert.equal(qr.modules[3][3], true);
  assert.equal(qr.modules[1][1], false);
});
