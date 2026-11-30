import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { createAiSleepJobStorage } from "./aiSleepJobStorageCore";
import type { AiSleepJobRef } from "./aiSleepJobs";

const generation = "00000000-0000-0000-0000-000000000099";
const other = "00000000-0000-0000-0000-000000000098";
const ref = (): AiSleepJobRef => ({
  schemaVersion: 3,
  operationId: "00000000-0000-0000-0000-000000000001",
  consentGeneration: generation,
  inputRevision: "a".repeat(64),
  sourceDigest: "b".repeat(64),
  requestNow: "2026-10-12T04:00:00Z",
  expiresAt: "2026-10-12T13:00:00Z",
  timeZone: "Australia/Melbourne",
  previousJobId: null,
});
function fixture() {
  const disk = new Map<string, string>();
  let fail = false;
  const io = {
    read: async (key: string) => disk.get(key) ?? null,
    write: async (key: string, value: string) => {
      if (fail) throw new Error("storage");
      disk.set(key, value);
    },
  };
  return {
    disk,
    io,
    store: createAiSleepJobStorage(io),
    fail: (value: boolean) => {
      fail = value;
    },
  };
}

test("AI job storage persists only scoped consent and bounded metadata across restart", async () => {
  const f = fixture();
  assert.equal((await f.store.read("account/profile")).generation, null);
  await f.store.enable("account/profile", generation);
  await f.store.saveJob("account/profile", generation, ref());
  const restarted = createAiSleepJobStorage(f.io);
  assert.deepEqual((await restarted.read("account/profile")).job, ref());
  assert.equal((await restarted.read("other/profile")).job, null);
  assert.equal((await restarted.read("account/other")).generation, null);
  assert(Buffer.byteLength(f.disk.get("account/profile")!) < 1500);
  assert(
    !/records|birthDate|periods|token/.test(f.disk.get("account/profile")!),
  );
});

test("AI job storage preserves legacy operation metadata and pending revocation without upgrading its schema", async () => {
  const f = fixture();
  const { schemaVersion: _schema, ...legacy } = ref();
  f.disk.set(
    "scope",
    JSON.stringify({
      consentVersion: "sleep-ai-jobs-v1",
      generation,
      pendingRevocation: null,
      job: legacy,
    }),
  );
  assert.deepEqual((await f.store.read("scope")).job, {
    ...legacy,
    schemaVersion: 2,
  });
  await f.store.revoke("scope");
  assert.deepEqual(await createAiSleepJobStorage(f.io).read("scope"), {
    consentVersion: "sleep-ai-jobs-v1",
    generation: null,
    pendingRevocation: generation,
    job: null,
  });
});
test("AI job storage durably revokes consent and retains the generation until server acknowledgement", async () => {
  const f = fixture();
  await f.store.enable("scope", generation);
  await f.store.saveJob("scope", generation, ref());
  await f.store.revoke("scope");
  const restarted = createAiSleepJobStorage(f.io);
  assert.deepEqual(await restarted.read("scope"), {
    consentVersion: "sleep-ai-jobs-v1",
    generation: null,
    pendingRevocation: generation,
    job: null,
  });
  await assert.rejects(restarted.enable("scope", other), /pending/);
  await restarted.acknowledgeRevocation("scope", other);
  assert.equal((await restarted.read("scope")).pendingRevocation, generation);
  await restarted.acknowledgeRevocation("scope", generation);
  await restarted.enable("scope", other);
  assert.equal((await restarted.read("scope")).generation, other);
  assert.equal((await restarted.read("scope")).job, null);
});
test("AI job storage rejects late old-generation metadata after revoke and a fresh enable", async () => {
  const f = fixture();
  await f.store.enable("scope", generation);
  await f.store.revoke("scope");
  await f.store.acknowledgeRevocation("scope", generation);
  await f.store.enable("scope", other);
  await assert.rejects(
    f.store.saveJob("scope", generation, ref()),
    /consent_changed/,
  );
  assert.equal((await f.store.read("scope")).generation, other);
  assert.equal((await f.store.read("scope")).job, null);
});
test("AI job storage a queued enable cannot reverse a failed revoke in the current session", async () => {
  const f = fixture();
  const enabled = f.store.enable("scope", generation);
  const revoked = f.store.revoke("scope");
  await enabled;
  f.fail(true);
  await assert.rejects(revoked, /storage/);
  assert.equal((await f.store.read("scope")).generation, null);
  assert.equal((await f.store.read("scope")).job, null);
  f.fail(false);
  await f.store.revoke("scope");
  assert.equal(
    (await createAiSleepJobStorage(f.io).read("scope")).pendingRevocation,
    generation,
  );
});
test("AI job storage fails closed on corrupt references and refuses a different consent generation", async () => {
  const f = fixture();
  await f.store.enable("scope", generation);
  await assert.rejects(
    f.store.saveJob("scope", generation, {
      ...ref(),
      consentGeneration: other,
    }),
    /invalid_ai_job_reference/,
  );
  await assert.rejects(
    f.store.saveJob("scope", generation, { ...ref(), records: [] } as any),
    /invalid_ai_job_reference/,
  );
  f.disk.set("scope", '{"consentVersion":"sleep-ai-v2"}');
  await assert.rejects(f.store.read("scope"));
  assert.equal((await f.store.read("other")).generation, null);
});
for (const platform of ["native", "web"] as const)
  test(`AI ${platform} job storage hashes account/profile keys and keeps forecast payloads out`, async () => {
    const disk = new Map<string, string>();
    const dependencies: Record<string, unknown> = {
      "./aiSleepJobStorageCore": { createAiSleepJobStorage },
      "expo-crypto": {
        CryptoDigestAlgorithm: { SHA256: "sha256" },
        digestStringAsync: async (_: unknown, value: string) =>
          createHash("sha256").update(value).digest("hex"),
      },
      "expo-secure-store": {
        WHEN_UNLOCKED_THIS_DEVICE_ONLY: "device-only",
        getItemAsync: async (key: string) => disk.get(key) ?? null,
        setItemAsync: async (key: string, value: string, options: any) => {
          assert.equal(options.keychainAccessible, "device-only");
          disk.set(key, value);
        },
      },
    };
    const module = { exports: {} as typeof import("./aiSleepJobStorage") };
    vm.runInNewContext(
      ts.transpileModule(
        readFileSync(
          `src/aiSleepJobStorage${platform === "web" ? ".web" : ""}.ts`,
          "utf8",
        ),
        {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
          },
        },
      ).outputText,
      {
        module,
        exports: module.exports,
        require: (name: string) => {
          assert(name in dependencies);
          return dependencies[name];
        },
        localStorage: {
          getItem: (key: string) => disk.get(key) ?? null,
          setItem: (key: string, value: string) => disk.set(key, value),
        },
      },
    );
    await module.exports.aiSleepJobStorage.enable(
      "private-account/private-baby",
      generation,
    );
    await module.exports.aiSleepJobStorage.saveJob(
      "private-account/private-baby",
      generation,
      ref(),
    );
    assert.equal(disk.size, 1);
    assert(![...disk.keys()][0].includes("private"));
    assert.equal(
      (
        await module.exports.aiSleepJobStorage.read(
          "private-account/private-baby",
        )
      ).job?.operationId,
      ref().operationId,
    );
  });
