import * as personalChildren from "./personalChildren";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as bottleCapacity from "./bottleCapacity";
import {
  DEFAULT_BOTTLE_CAPACITY,
  isBottleCapacity,
  parseBottleCapacity,
} from "./bottleCapacity";
import { initialState } from "./domain";

test("bottle capacity defaults to 250 and accepts only integer capacities from 1 through 2000", () => {
  assert.equal(DEFAULT_BOTTLE_CAPACITY, 250);
  for (const value of [1, 150, 250, 301, 2000]) {
    assert.equal(isBottleCapacity(value), true);
    assert.equal(parseBottleCapacity(value), value);
    assert.equal(parseBottleCapacity(String(value)), value);
  }
  for (const value of [
    undefined,
    null,
    true,
    false,
    [],
    {},
    0,
    -1,
    2001,
    249.5,
    NaN,
    Infinity,
    "",
    " ",
    "250mL",
    "1.5",
    "1e2",
    "0",
    "2001",
  ]) {
    assert.equal(isBottleCapacity(value), false);
    assert.equal(parseBottleCapacity(value), 250);
  }
  assert.equal(isBottleCapacity("300"), false);
});

type CapacityStorage = Pick<
  typeof import("./storage.web"),
  | "loadBottleCapacity"
  | "saveBottleCapacity"
  | "clearPersonalForFamilyActivation"
>;

function storageFixture(platform: "native" | "web") {
  const rows = new Map<string, string>();
  let failRead = false;
  let failWrite = false;
  let writes = 0;
  const key = (name: string) =>
    platform === "native"
      ? name
      : name === "state"
        ? "little-days-v1"
        : `little-days-v1-${name}`;
  const run = async (sql: string, ...values: string[]) => {
    if (failWrite) throw new Error("disk_full");
    writes++;
    if (sql.startsWith("DELETE FROM app_data WHERE key NOT IN")) {
      assert.equal((sql.match(/\?/g) ?? []).length, values.length);
      for (const name of rows.keys())
        if (!values.includes(name)) rows.delete(name);
    } else if (sql.startsWith("INSERT OR REPLACE"))
      rows.set(values[0], values[1]);
    else throw new Error(`Unexpected SQL ${sql}`);
  };
  const database = {
    execAsync: async () => {},
    getFirstAsync: async (_sql: string, name: string) => {
      if (failRead) throw new Error("read_failed");
      return rows.has(name) ? { value: rows.get(name) } : null;
    },
    // Activation cleanup lists every child's stored photo location.
    getAllAsync: async () =>
      [...rows]
        .filter(
          ([key]) =>
            key === "avatar-uri" || /^child:[^:]+:avatar-uri$/.test(key),
        )
        .map(([, value]) => ({ value })),
    runAsync: run,
    withExclusiveTransactionAsync: async (
      operation: (tx: { runAsync: typeof run }) => Promise<void>,
    ) => operation({ runAsync: run }),
  };
  const dependencies: Record<string, unknown> = {
    "expo-sqlite": { openDatabaseAsync: async () => database },
    "expo-crypto": {},
    "./family/storageProtection": {},
    "./watchProtocol": {},
    "./personalWrites": {
      personalWrite: async () => {
        throw new Error("personal_storage_blocked");
      },
      personalMaintenance: async (operation: () => Promise<void>) =>
        operation(),
      setPersonalStorageBlocked: () => {},
      drainReminderWrites: async () => {},
    },
    "./domain": { initialState },
    "./personalChildren": personalChildren,
    "./reminderSettings": {},
    "./locales": {},
    "./recordCalendar": {},
    "./recordPreferences": {},
    "./bottleCapacity": bottleCapacity,
    "./learning": {},
    "expo-notifications": {
      cancelAllScheduledNotificationsAsync: async () => {},
      dismissAllNotificationsAsync: async () => {},
    },
    "./avatar": { deleteAvatarFile: async () => {} },
  };
  const module = { exports: {} };
  const file = platform === "native" ? "src/storage.ts" : "src/storage.web.ts";
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      localStorage: {
        get length() {
          return rows.size;
        },
        key: (index: number) => [...rows.keys()][index] ?? null,
        getItem: (name: string) => {
          if (failRead) throw new Error("read_failed");
          return rows.get(name) ?? null;
        },
        setItem: (name: string, value: string) => {
          if (failWrite) throw new Error("disk_full");
          writes++;
          rows.set(name, value);
        },
        removeItem: (name: string) => rows.delete(name),
      },
      require: (name: string) => {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  return {
    storage: module.exports as CapacityStorage,
    rows,
    key,
    writes: () => writes,
    setFailRead: (value: boolean) => {
      failRead = value;
    },
    setFailWrite: (value: boolean) => {
      failWrite = value;
    },
  };
}

for (const platform of ["native", "web"] as const) {
  test(`${platform} bottle capacity read defaults without writes and preserves malformed stored data`, async () => {
    const f = storageFixture(platform);
    assert.equal(await f.storage.loadBottleCapacity(), 250);
    assert.equal(f.rows.size, 0);
    f.rows.set(f.key("bottle-capacity"), "corrupt");
    assert.equal(await f.storage.loadBottleCapacity(), 250);
    assert.equal(f.rows.get(f.key("bottle-capacity")), "corrupt");
    assert.equal(f.writes(), 0);
    f.setFailRead(true);
    await assert.rejects(f.storage.loadBottleCapacity(), /read_failed/);
    assert.equal(f.writes(), 0);
  });

  test(`${platform} bottle capacity saves device-local choice while personal writes are blocked and rejects invalid writes`, async () => {
    const f = storageFixture(platform);
    f.rows.set(f.key("state"), "existing records");
    await f.storage.saveBottleCapacity(301);
    assert.equal(await f.storage.loadBottleCapacity(), 301);
    assert.equal(f.rows.get(f.key("bottle-capacity")), "301");
    assert.equal(f.rows.get(f.key("state")), "existing records");
    for (const invalid of [0, -1, 2001, 250.5, NaN, Infinity])
      await assert.rejects(f.storage.saveBottleCapacity(invalid), /invalid/);
    assert.equal(f.writes(), 1);
    assert.equal(await f.storage.loadBottleCapacity(), 301);
  });

  test(`${platform} bottle capacity write failure retains durable value and can retry`, async () => {
    const f = storageFixture(platform);
    f.rows.set(f.key("bottle-capacity"), "180");
    f.setFailWrite(true);
    await assert.rejects(f.storage.saveBottleCapacity(300), /disk_full/);
    assert.equal(await f.storage.loadBottleCapacity(), 180);
    f.setFailWrite(false);
    await f.storage.saveBottleCapacity(300);
    assert.equal(await f.storage.loadBottleCapacity(), 300);
  });

  test(`${platform} family activation preserves bottle capacity and existing preferences while removing personal content`, async () => {
    const f = storageFixture(platform);
    for (const [name, value] of [
      ["bottle-capacity", "180"],
      ["dark", "true"],
      ["language", "zh"],
      ["record-view", "bars"],
      ["record-expansion-defaults", '{"overview":true}'],
      ["state", "old records"],
      ["recovery", "old recovery"],
      ["play-favorites", "old play"],
    ])
      f.rows.set(f.key(name), value);
    const unrelated = platform === "web" ? "another-app-key" : undefined;
    if (unrelated) f.rows.set(unrelated, "unrelated");
    await f.storage.clearPersonalForFamilyActivation();
    assert.equal(await f.storage.loadBottleCapacity(), 180);
    for (const [name, value] of [
      ["dark", "true"],
      ["language", "zh"],
      ["record-view", "bars"],
      ["record-expansion-defaults", '{"overview":true}'],
    ])
      assert.equal(f.rows.get(f.key(name)), value);
    assert.deepEqual(JSON.parse(f.rows.get(f.key("state"))!), initialState);
    assert.equal(f.rows.has(f.key("recovery")), false);
    assert.equal(f.rows.has(f.key("play-favorites")), false);
    if (unrelated) assert.equal(f.rows.get(unrelated), "unrelated");
  });
}
