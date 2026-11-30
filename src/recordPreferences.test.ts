import * as personalChildren from "./personalChildren";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { initialState } from "./domain";
import * as preferences from "./recordPreferences";
import {
  DEFAULT_RECORD_EXPANSION_DEFAULTS,
  parseRecordExpansionDefaults,
  type RecordExpansionDefaults,
} from "./recordPreferences";

const collapsed = { overview: false, rhythm: false, pastDays: false };

test("record expansion defaults are all collapsed and malformed payloads fail closed", () => {
  assert.deepEqual(DEFAULT_RECORD_EXPANSION_DEFAULTS, collapsed);
  for (const value of [
    undefined,
    null,
    "",
    "{",
    "null",
    "true",
    "[]",
    '"preferences"',
    true,
    1,
    [],
  ]) {
    assert.deepEqual(parseRecordExpansionDefaults(value), collapsed);
  }
});

test("record expansion fields accept only true booleans and preserve valid siblings", () => {
  for (const invalid of [undefined, null, "true", "false", 1, 0, [], {}]) {
    for (const field of ["overview", "rhythm", "pastDays"] as const) {
      assert.deepEqual(
        parseRecordExpansionDefaults({
          overview: true,
          rhythm: true,
          pastDays: true,
          futureSetting: true,
          [field]: invalid,
        }),
        { overview: true, rhythm: true, pastDays: true, [field]: false },
      );
    }
  }
  assert.deepEqual(parseRecordExpansionDefaults({ overview: true }), {
    overview: true,
    rhythm: false,
    pastDays: false,
  });
  assert.deepEqual(parseRecordExpansionDefaults({}), collapsed);
});

test("record expansion preferences round trip every independent boolean combination", () => {
  for (const overview of [false, true]) {
    for (const rhythm of [false, true]) {
      for (const pastDays of [false, true]) {
        const value = { overview, rhythm, pastDays };
        assert.deepEqual(parseRecordExpansionDefaults(value), value);
        assert.deepEqual(
          parseRecordExpansionDefaults(JSON.stringify(value)),
          value,
        );
      }
    }
  }
});

test("record expansion parsing never exposes mutable shared defaults or input objects", () => {
  const fallback = parseRecordExpansionDefaults(null);
  fallback.overview = true;
  assert.deepEqual(parseRecordExpansionDefaults(null), collapsed);
  assert.deepEqual(DEFAULT_RECORD_EXPANSION_DEFAULTS, collapsed);
  const input = { overview: true, rhythm: true, pastDays: true };
  const parsed = parseRecordExpansionDefaults(input);
  parsed.rhythm = false;
  assert.deepEqual(input, { overview: true, rhythm: true, pastDays: true });
});

type PreferenceStorage = Pick<
  typeof import("./storage.web"),
  | "loadRecordExpansionDefaults"
  | "saveRecordExpansionDefaults"
  | "clearPersonalForFamilyActivation"
>;

// Run both real storage modules at isolated persistence boundaries, following
// watchStorage.test.ts. No native modules or real family stores are touched.
function storageHarness(platform: "native" | "web") {
  const rows = new Map<string, string>();
  const events: string[] = [];
  let failWrite = false;
  const key = (name: string) =>
    platform === "native"
      ? name
      : name === "state"
        ? "little-days-v1"
        : `little-days-v1-${name}`;
  const run = async (sql: string, ...values: string[]) => {
    if (failWrite) throw new Error("disk_full");
    if (sql.startsWith("DELETE FROM app_data WHERE key NOT IN")) {
      assert.equal((sql.match(/\?/g) ?? []).length, values.length);
      for (const name of rows.keys()) {
        if (!values.includes(name)) rows.delete(name);
      }
    } else if (sql.startsWith("INSERT OR REPLACE")) {
      rows.set(values[0], values[1]);
    } else {
      throw new Error(`Unexpected SQL ${sql}`);
    }
  };
  const database = {
    execAsync: async () => {},
    getFirstAsync: async (_sql: string, name: string) =>
      rows.has(name) ? { value: rows.get(name) } : null,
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
  const mocks: Record<string, unknown> = {
    "expo-sqlite": { openDatabaseAsync: async () => database },
    "expo-crypto": {},
    "./family/storageProtection": {},
    "./watchProtocol": {},
    "./personalWrites": {
      personalWrite: async (operation: () => Promise<unknown>) => operation(),
      personalMaintenance: async (operation: () => Promise<unknown>) => {
        events.push("maintenance");
        return operation();
      },
      setPersonalStorageBlocked: () => events.push("block"),
      drainReminderWrites: async () => events.push("drain reminders"),
    },
    "./domain": { initialState },
    "./personalChildren": personalChildren,
    "./reminderSettings": {},
    "./locales": {},
    "./recordCalendar": {},
    "./recordPreferences": preferences,
    "./bottleCapacity": {},
    "./learning": {},
    "expo-notifications": {
      cancelAllScheduledNotificationsAsync: async () =>
        events.push("cancel reminders"),
      dismissAllNotificationsAsync: async () => events.push("dismiss alerts"),
    },
    "./avatar": {
      deleteAvatarFile: async (uri: string | null) => {
        assert.equal(
          uri,
          events.includes("delete avatar")
            ? null
            : "file:///fictional-avatar.jpg",
        );
        events.push("delete avatar");
      },
    },
  };
  const file = path.join(
    process.cwd(),
    "src",
    platform === "native" ? "storage.ts" : "storage.web.ts",
  );
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(
    code,
    {
      module,
      exports: module.exports,
      Map,
      Set,
      Promise,
      JSON,
      localStorage: {
        get length() {
          return rows.size;
        },
        key: (index: number) => [...rows.keys()][index] ?? null,
        getItem: (name: string) => rows.get(name) ?? null,
        setItem: (name: string, value: string) => {
          if (failWrite) throw new Error("disk_full");
          rows.set(name, value);
        },
        removeItem: (name: string) => rows.delete(name),
      },
      require: (specifier: string) => {
        if (specifier in mocks) return mocks[specifier];
        throw new Error(`Unstubbed module ${specifier}`);
      },
    },
    { filename: file },
  );
  return {
    storage: module.exports as PreferenceStorage,
    rows,
    events,
    key,
    failWrites: () => {
      failWrite = true;
    },
  };
}

for (const platform of ["native", "web"] as const) {
  test(`${platform} storage loads and saves sanitized record expansion defaults at its device-local key`, async () => {
    const h = storageHarness(platform);
    h.rows.set(h.key("record-view"), "bars");
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), collapsed);
    const value = { overview: true, rhythm: false, pastDays: true };
    await h.storage.saveRecordExpansionDefaults(value);
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), value);
    assert.deepEqual(
      JSON.parse(h.rows.get(h.key("record-expansion-defaults"))!),
      value,
    );
    assert.equal(h.rows.get(h.key("record-view")), "bars");
    assert.equal(h.rows.size, 2);
    h.rows.set(h.key("record-expansion-defaults"), "corrupt");
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), collapsed);
    await h.storage.saveRecordExpansionDefaults({
      overview: "true",
      rhythm: true,
      pastDays: 1,
    } as unknown as RecordExpansionDefaults);
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), {
      overview: false,
      rhythm: true,
      pastDays: false,
    });
  });

  test(`${platform} record preference write failure propagates without changing the previous saved choice`, async () => {
    const h = storageHarness(platform);
    const previous = { overview: true, rhythm: false, pastDays: true };
    await h.storage.saveRecordExpansionDefaults(previous);
    h.failWrites();
    await assert.rejects(
      h.storage.saveRecordExpansionDefaults(collapsed),
      /disk_full/,
    );
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), previous);
  });

  test(`${platform} family activation preserves record expansion defaults while clearing personal content`, async () => {
    const h = storageHarness(platform);
    const value = { overview: true, rhythm: false, pastDays: true };
    await h.storage.saveRecordExpansionDefaults(value);
    for (const [name, saved] of [
      ["dark", "true"],
      ["language", "zh"],
      ["record-view", "bars"],
      ["state", "fictional personal data"],
      ["recovery", "fictional previous data"],
      ["avatar-uri", "file:///fictional-avatar.jpg"],
      ["reminder-settings", "fictional reminder"],
    ]) {
      h.rows.set(h.key(name), saved);
    }
    if (platform === "web") {
      h.rows.set("little-days-family-activation", "pending journal");
      h.rows.set("unrelated-app", "untouched");
    }
    await h.storage.clearPersonalForFamilyActivation();
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), value);
    assert.equal(h.rows.get(h.key("dark")), "true");
    assert.equal(h.rows.get(h.key("language")), "zh");
    assert.equal(h.rows.get(h.key("record-view")), "bars");
    assert.deepEqual(JSON.parse(h.rows.get(h.key("state"))!), initialState);
    assert.equal(h.rows.has(h.key("recovery")), false);
    assert.equal(h.rows.has(h.key("avatar-uri")), false);
    assert.equal(h.rows.has(h.key("reminder-settings")), false);
    if (platform === "web") {
      assert.equal(
        h.rows.get("little-days-family-activation"),
        "pending journal",
      );
      assert.equal(h.rows.get("unrelated-app"), "untouched");
    } else {
      assert.deepEqual(h.events, [
        "block",
        "drain reminders",
        "maintenance",
        "cancel reminders",
        "dismiss alerts",
        "delete avatar",
      ]);
    }
    await h.storage.clearPersonalForFamilyActivation();
    assert.deepEqual(await h.storage.loadRecordExpansionDefaults(), value);
    assert.deepEqual(JSON.parse(h.rows.get(h.key("state"))!), initialState);
  });
}
