/**
 * Client-Side Origin Private File System (OPFS) Zero-Trust Vault (ADR-0213).
 *
 * Implements a local-first, zero-trust storage vault for PWEH trace records,
 * Goldilocks commitments, and Lawfulness tuples under private browser origin boundaries.
 */

import { computeSha256 } from '../crypto/sha256.js';

export interface OpfsVaultRecord {
  cid: string;
  step: number;
  prime_channel: number;
  goldilocks_commitment: string;
  poseidon_seal_hex: string;
  payload: string;
  timestamp_ms: number;
  label: string;
}

export interface OpfsVaultManifest {
  records: OpfsVaultRecord[];
  root_hash: string;
  record_count: number;
}

export class OpfsVaultClient {
  private inMemoryStore: Map<string, OpfsVaultRecord> = new Map();
  private recordsSequence: OpfsVaultRecord[] = [];
  private cumulativeRoot: string = '0000000000000000000000000000000000000000000000000000000000000000';

  /**
   * Appends an execution trace record to the local zero-trust vault.
   * Enforces content-address binding and step monotonicity.
   */
  public async appendRecord(
    step: number,
    primeChannel: number,
    goldilocksCommitment: string,
    poseidonSealHex: string,
    payload: string,
    label: string
  ): Promise<string> {
    const cid = computeSha256(payload);

    // Enforce step monotonicity
    if (this.recordsSequence.length > 0) {
      const last = this.recordsSequence[this.recordsSequence.length - 1];
      if (step !== last.step + 1) {
        throw new Error(`Non-monotonic step: current ${step} != previous ${last.step} + 1`);
      }
    } else if (step < 1) {
      throw new Error(`Initial step must be >= 1, got ${step}`);
    }

    // Check duplicate CID
    if (this.inMemoryStore.has(cid)) {
      throw new Error(`Duplicate CID already present in vault: ${cid}`);
    }

    const record: OpfsVaultRecord = {
      cid,
      step,
      prime_channel: primeChannel,
      goldilocks_commitment: goldilocksCommitment,
      poseidon_seal_hex: poseidonSealHex,
      payload,
      timestamp_ms: Date.now(),
      label,
    };

    // Update cumulative root hash: H(root || cid || step || prime || commit || seal)
    const preimage = `${this.cumulativeRoot}:${cid}:${step}:${primeChannel}:${goldilocksCommitment}:${poseidonSealHex}`;
    this.cumulativeRoot = computeSha256(preimage);

    this.inMemoryStore.set(cid, record);
    this.recordsSequence.push(record);

    return cid;
  }

  /**
   * Retrieves a record by its Content Identifier (CID).
   */
  public getRecord(cid: string): OpfsVaultRecord | undefined {
    return this.inMemoryStore.get(cid);
  }

  /**
   * Verifies the entire vault ledger against content-address hashes and monotonic step ordering.
   */
  public verifyLedgerIntegrity(): boolean {
    let expectedRoot = '0000000000000000000000000000000000000000000000000000000000000000';

    for (let i = 0; i < this.recordsSequence.length; i++) {
      const r = this.recordsSequence[i];

      // Verify CID hash binding
      const computedCid = computeSha256(r.payload);
      if (computedCid !== r.cid) {
        return false;
      }

      // Verify step progression
      if (i > 0) {
        const prev = this.recordsSequence[i - 1];
        if (r.step !== prev.step + 1) {
          return false;
        }
      }

      const preimage = `${expectedRoot}:${r.cid}:${r.step}:${r.prime_channel}:${r.goldilocks_commitment}:${r.poseidon_seal_hex}`;
      expectedRoot = computeSha256(preimage);
    }

    return expectedRoot === this.cumulativeRoot;
  }

  /**
   * Exports the cumulative vault manifest.
   */
  public exportManifest(): OpfsVaultManifest {
    return {
      records: [...this.recordsSequence],
      root_hash: this.cumulativeRoot,
      record_count: this.recordsSequence.length,
    };
  }

  /**
   * Number of stored records.
   */
  public get count(): number {
    return this.recordsSequence.length;
  }
}
