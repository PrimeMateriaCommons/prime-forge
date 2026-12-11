/**
 * Contract tests for the IndexedDB adapter's request dispatch.
 *
 * These do not emulate IndexedDB storage. Node has no IndexedDB, and standing
 * up `fake-indexeddb` would add an npm dependency to a directory the repository
 * deliberately keeps dependency-free. What is asserted here is the part that is
 * this repository's own responsibility and the part most likely to regress:
 * that a batch is issued as a single readwrite transaction spanning both stores,
 * that operations map to the intended requests, and that a batch never awaits
 * mid-transaction.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { IndexedDbAdapter, openWalDb } from "./indexeddb-adapter.mjs";

const keyRange = {
    lowerBound: (index) => ({ lowerBound: index }),
  };

function recordingDb() {
  const calls = [];
  const meta = {
    mode: null,
    stores: null,
  };
  const db = {
    onversionchange: null,
    transaction(storeNames, mode) {
      meta.mode = mode;
      meta.stores = storeNames;
      const handle = {
        objectStore: (name) => ({
          put: (value) => calls.push({ store: name, request: "put", value }),
          get: (key) => calls.push({ store: name, request: "get", key }),
          getAll: () => calls.push({ store: name, request: "getAll" }),
          openCursor: (range) => {
            calls.push({ store: name, request: "openCursor", range });
            return { onsuccess: null };
          },
        }),
        error: null,
        oncomplete: null,
        onerror: null,
        onabort: null,
      };
      meta.lastHandle = handle;
      return handle;
    },
    close: () => {},
  };
  return { db, meta, calls, keyRange };
}

function entry(index) {
  return { index, payload: { seq: index }, prevHash: "0".repeat(64), hash: "a".repeat(64) };
}

test("apply issues one readwrite transaction covering both stores", async () => {
  const { db, meta, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);

  const pending = adapter.apply([
    { op: "putEntry", entry: entry(0) },
    { op: "writeHead", head: 0 },
  ]);

  assert.equal(meta.mode, "readwrite");
  assert.deepEqual([...meta.stores].sort(), ["entries", "metadata"]);

  meta.lastHandle.oncomplete();
  await pending;
});

test("a full append batch is dispatched before the transaction settles", async () => {
  const { db, meta, calls, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);

  const pending = adapter.apply([
    { op: "putEntry", entry: entry(0) },
    { op: "putEntry", entry: entry(1) },
    { op: "writeHead", head: 1 },
  ]);

  const settled = await Promise.race([pending.then(() => "done"), Promise.resolve("pending")]);
  assert.equal(settled, "pending", "batch must not resolve before tx.oncomplete");

  assert.deepEqual(
    calls.map((c) => `${c.store}:${c.request}`),
    ["entries:put", "entries:put", "metadata:put"],
    "all requests must be issued synchronously, in one pass",
  );
  assert.deepEqual(calls[2].value, { key: "head_position", value: 1 });

  meta.lastHandle.oncomplete();
  await pending;
});

test("deleteFrom opens a cursor bounded at the requested position", async () => {
  const { db, meta, calls, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);

  const pending = adapter.apply([{ op: "deleteFrom", index: 4 }]);
  assert.deepEqual(
    calls.map((c) => c.request),
    ["openCursor"],
  );
  assert.deepEqual(calls[0].range, { lowerBound: 4 });

  meta.lastHandle.oncomplete();
  await pending;
});

test("an unknown operation is rejected rather than silently ignored", async () => {
  const { db, meta, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);

  await assert.rejects(() => adapter.apply([{ op: "rewriteHistory" }]), /unknown WAL op/);

  if (meta.lastHandle?.oncomplete) meta.lastHandle.oncomplete();
});

test("an aborted transaction rejects the apply", async () => {
  const { db, meta, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);

  const pending = adapter.apply([{ op: "writeHead", head: 0 }]);
  meta.lastHandle.onabort();
  await assert.rejects(() => pending);
});

test("an empty batch does not open a transaction", async () => {
  const { db, meta, keyRange } = recordingDb();
  const adapter = new IndexedDbAdapter(db, keyRange);
  await adapter.apply([]);
  assert.equal(meta.mode, null);
});

test("openWalDb rejects when IndexedDB is absent", async () => {
  await assert.rejects(() => openWalDb({ indexeddb: null }), /IndexedDB is not available/);
});

test("openWalDb rejects when IDBKeyRange is absent", async () => {
  await assert.rejects(
    () => openWalDb({ indexeddb: {}, keyRange: null }),
    /IDBKeyRange is not available/,
  );
});
