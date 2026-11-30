/**
 * Failure-injection tests for the WAL recovery pass.
 *
 * Day 2 exit metric: 100% recovery of un-corrupted log entries after a
 * simulated crash. These tests assert that property exhaustively rather than
 * on a few hand-picked cases: every write of every append in a multi-append
 * sequence is used as a crash point, so no ordering of a partial append is
 * left unexercised.
 *
 * Run with: node --test assets/phase-mirror-client/wal/
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { Wal, GENESIS, SimulatedCrash } from "./wal-core.mjs";
import { MemoryAdapter } from "./memory-adapter.mjs";

const WRITES_PER_APPEND = 2;

async function seeded(adapter, count) {
  const wal = new Wal(adapter);
  await wal.recover();
  for (let i = 0; i < count; i++) await wal.append({ seq: i, note: `event-${i}` });
  return wal;
}

test("clean run: every append commits and the chain verifies", async () => {
  const adapter = new MemoryAdapter();
  const wal = await seeded(adapter, 8);

  assert.equal(wal.head, 7);
  assert.equal(wal.committedCount, 8);
  assert.equal(await wal.verify(), true);

  const { report } = await wal.recover();
  assert.deepEqual(report.orphansPurged, []);
  assert.equal(report.chainRepaired, false);
  assert.equal(wal.committedCount, 8);
});

test("fresh install: no metadata and no entries recovers as an empty log", async () => {
  const wal = new Wal(new MemoryAdapter());
  const { head, entries, report } = await wal.recover();

  assert.equal(head, -1);
  assert.deepEqual(entries, []);
  assert.deepEqual(report.orphansPurged, []);
  assert.equal(await wal.verify(), true);
});

test("orphan purge: an entry above head_position is discarded, the prefix survives", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 4);

  const state = await adapter.inspect();
  const orphan = {
    index: 4,
    payload: { seq: 4, note: "never-committed" },
    prevHash: state.entries[3].hash,
    hash: "f".repeat(64),
  };
  await adapter.apply([{ op: "putEntry", entry: orphan }]);

  const wal = new Wal(adapter);
  const { head, entries, report } = await wal.recover();

  assert.deepEqual(report.orphansPurged, [4]);
  assert.equal(head, 3);
  assert.equal(entries.length, 4);
  assert.deepEqual(
    entries.map((e) => e.payload.seq),
    [0, 1, 2, 3],
  );
  assert.equal(await wal.verify(), true);

  const after = await adapter.inspect();
  assert.deepEqual(after.indexes, [0, 1, 2, 3]);
});

test("exhaustive failure injection: 100% of committed entries recovered at every crash point", async () => {
  const APPENDS = 5;
  const totalWrites = APPENDS * WRITES_PER_APPEND;

  for (let crashAt = 0; crashAt <= totalWrites; crashAt++) {
    const adapter = new MemoryAdapter();
    let crashed = false;

    const expected = [];
    for (let i = 0; i < APPENDS; i++) {
      const remaining = (APPENDS - i) * WRITES_PER_APPEND;
      if (crashAt >= totalWrites - remaining + i * WRITES_PER_APPEND) adapter.crashAfterNext(crashAt);
      try {
        const wal = new Wal(adapter);
        await wal.recover();
        await wal.append({ seq: i, note: `event-${i}` });
        if (crashed) continue;
        expected.push(i);
      } catch (err) {
        if (err instanceof SimulatedCrash) {
          crashed = true;
          break;
        }
        throw err;
      }
    }

    adapter.crashAfterNext(Infinity);

    const wal = new Wal(adapter);
    const { entries, report } = await wal.recover();

    const label = `crashAt=${crashAt}`;
    assert.deepEqual(
      entries.map((e) => e.payload.seq),
      expected,
      `${label}: recovered prefix must be exactly the committed appends`,
    );
    assert.equal(report.chainRepaired, false, `${label}: a crash is not chain corruption`);
    assert.equal(await wal.verify(), true, `${label}: recovered chain must verify`);

    const persisted = await adapter.inspect();
    assert.equal(
      persisted.entries.length,
      expected.length,
      `${label}: no orphan may survive recovery`,
    );
    assert.equal(
      persisted.head ?? -1,
      expected.length - 1,
      `${label}: head must match the recovered log`,
    );
  }
});

test("recovery is idempotent: a second pass changes nothing", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 3);
  await adapter.apply([{ op: "putEntry", entry: { index: 3, payload: {}, prevHash: GENESIS, hash: "a".repeat(64) } }]);

  const first = new Wal(adapter);
  const a = await first.recover();
  const second = new Wal(adapter);
  const b = await second.recover();

  assert.deepEqual(b.entries, a.entries);
  assert.equal(b.head, a.head);
  assert.equal(await second.verify(), true);
});

test("appends after recovery continue the chain from the recovered head", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 3);
  await adapter.apply([{ op: "putEntry", entry: { index: 3, payload: {}, prevHash: GENESIS, hash: "b".repeat(64) } }]);

  const wal = new Wal(adapter);
  await wal.recover();
  const entry = await wal.append({ seq: 4, note: "after-recovery" });

  assert.equal(entry.index, 3);
  assert.equal(entry.prevHash, wal.entries[2].hash);
  assert.equal(wal.head, 3);
  assert.equal(await wal.verify(), true);
});

test("tampered payload is detected and truncated at the last valid position", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 5);

  const state = await adapter.inspect();
  const tampered = { ...state.entries[2], payload: { seq: 2, note: "tampered" } };
  await adapter.apply([{ op: "putEntry", entry: tampered }]);

  const wal = new Wal(adapter);
  const { head, entries, report } = await wal.recover();

  assert.equal(report.chainRepaired, true);
  assert.equal(report.truncatedFrom, 2);
  assert.equal(head, 1);
  assert.deepEqual(
    entries.map((e) => e.payload.note),
    ["event-0", "event-1"],
  );
  assert.equal(await wal.verify(), true);
});

test("missing middle entry truncates at the gap without losing the prefix", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 5);

const state = await adapter.inspect();
await adapter.apply([
    { op: "deleteFrom", index: 2 },
    { op: "putEntry", entry: state.entries[3] },
    { op: "putEntry", entry: state.entries[4] },
  ]);

  const wal = new Wal(adapter);
  const { head, entries, report } = await wal.recover();

  assert.equal(report.chainRepaired, true);
  assert.equal(report.truncatedFrom, 2);
  assert.equal(head, 1);
  assert.deepEqual(
    entries.map((e) => e.payload.seq),
    [0, 1],
  );
  assert.equal(await wal.verify(), true);
});

test("absent head metadata discards the whole log, since head_position is canonical", async () => {
  const adapter = new MemoryAdapter();
  await seeded(adapter, 4);
  await adapter.apply([{ op: "writeHead", head: undefined }]);

  const wal = new Wal(adapter);
  const { head, entries, report } = await wal.recover();

  assert.equal(head, -1);
  assert.deepEqual(entries, []);
  assert.deepEqual(report.orphansPurged, [0, 1, 2, 3]);
  assert.equal(await wal.verify(), true);
});

test("canonical hashing makes key order irrelevant but value changes fatal", async () => {
  const adapter = new MemoryAdapter();
  const wal = new Wal(adapter);
  await wal.recover();
  await wal.append({ b: 2, a: 1 });

  const state = await adapter.inspect();
  const reordered = { ...state.entries[0], payload: { a: 1, b: 2 } };
  await adapter.apply([{ op: "putEntry", entry: reordered }]);

  const orderInsensitive = new Wal(adapter);
  await orderInsensitive.recover();
  assert.equal(orderInsensitive.head, 0, "reordering keys must not alter the digest");
  assert.equal(await orderInsensitive.verify(), true);

  const mutated = { ...state.entries[0], payload: { a: 1, b: 3 } };
  await adapter.apply([{ op: "putEntry", entry: mutated }]);

  const valueSensitive = new Wal(adapter);
  const { head, report } = await valueSensitive.recover();
  assert.equal(head, -1, "changing a value must break the chain");
  assert.equal(report.chainRepaired, true);
});