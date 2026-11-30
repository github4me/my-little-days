import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

function fixture(platform: "native" | "web") {
  const disk = new Map<string, string>();
  let fail = false;
  const write = (key: string, value: string | null) => {
    if (fail) throw new Error("storage_failed");
    if (value === null) disk.delete(key);
    else disk.set(key, value);
  };
  const dependencies: Record<string, unknown> = {
    "expo-crypto": {
      CryptoDigestAlgorithm: { SHA256: "sha256" },
      digestStringAsync: async (_: unknown, text: string) =>
        createHash("sha256").update(text).digest("hex"),
    },
    "expo-secure-store": {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: "device-only",
      getItemAsync: async (key: string) => disk.get(key) ?? null,
      setItemAsync: async (
        key: string,
        value: string,
        options: { keychainAccessible: string },
      ) => {
        assert.equal(options.keychainAccessible, "device-only");
        write(key, value);
      },
      deleteItemAsync: async (key: string) => write(key, null),
    },
  };
  const module = { exports: {} as typeof import("./aiSleepConsentStorage") };
  const filename =
    platform === "native"
      ? "src/aiSleepConsentStorage.ts"
      : "src/aiSleepConsentStorage.web.ts";
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Promise,
      localStorage: {
        getItem: (key: string) => disk.get(key) ?? null,
        setItem: (key: string, value: string) => write(key, value),
        removeItem: (key: string) => write(key, null),
      },
      require(name: string) {
        assert.ok(name in dependencies);
        return dependencies[name];
      },
    },
  );
  return {
    ...module.exports,
    disk,
    fail: (value: boolean) => {
      fail = value;
    },
  };
}

for (const platform of ["native", "web"] as const) {
  test(`AI ${platform} consent persists only version under a hashed account/profile key`, async () => {
    const f = fixture(platform);
    assert.equal(await f.loadAiSleepConsent("account/baby"), false);
    await f.saveAiSleepConsent("account/baby", true);
    f.acceptAiSleepConsent("account/baby");
    assert.equal(await f.loadAiSleepConsent("account/baby"), true);
    assert.equal(await f.loadAiSleepConsent("other/baby"), false);
    assert.equal(f.disk.size, 1);
    assert.equal([...f.disk.values()][0], "sleep-ai-v2");
    assert.equal([...f.disk.keys()][0].includes("account"), false);
    f.disk.set([...f.disk.keys()][0], "sleep-ai-v1");
    assert.equal(
      await f.loadAiSleepConsent("account/baby"),
      false,
      "old consent cannot authorize the new disclosure",
    );
  });
  test(`AI ${platform} revoke wins queued enable and remains denied after deletion failure`, async () => {
    const f = fixture(platform);
    const enabled = f.saveAiSleepConsent("scope", true);
    const revoked = f.saveAiSleepConsent("scope", false);
    assert.equal(await f.loadAiSleepConsent("scope"), false);
    await Promise.all([enabled, revoked]);
    assert.equal(f.disk.size, 0);
    await f.saveAiSleepConsent("scope", true);
    f.acceptAiSleepConsent("scope");
    f.fail(true);
    await assert.rejects(
      f.saveAiSleepConsent("scope", false),
      /storage_failed/,
    );
    assert.equal(f.disk.size, 1, "failed write cannot claim disk removal");
    assert.equal(
      await f.loadAiSleepConsent("scope"),
      false,
      "process remains fail-closed",
    );
    f.fail(false);
    await f.saveAiSleepConsent("scope", false);
    assert.equal(f.disk.size, 0);
  });
}
