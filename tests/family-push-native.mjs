import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = {
  userId: id(1),
  familyId: id(2),
  membershipId: id(3),
  historyId: id(4),
};
const projectId = id(99);
const supportedLocales = [
  "en",
  "zh-Hans",
  "zh-Hant",
  "fr",
  "de",
  "hi",
  "it",
  "ja",
  "ko",
  "es",
  "th",
  "vi",
];
const plain = (x) => JSON.parse(JSON.stringify(x));
function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
async function until(check) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await new Promise(setImmediate);
  }
  assert.fail("Expected asynchronous boundary was not reached");
}
function world() {
  return {
    storage: null,
    calls: [],
    replies: new Map(),
    counter: 100,
    drop: false,
    dropBeforeApply: false,
    diskFail: false,
    allowed: true,
    capabilities: true,
    supportedLocales,
    rejectCanonicalLocale: false,
    platform: "ios",
    channels: [],
    user: id(1),
    tokenWait: null,
    tokenAsked: false,
    featureEnabled: true,
    backgroundRefresh: false,
    permissionAsked: 0,
  };
}
function fixture(w = world()) {
  const modules = new Map();
  class ApiError extends Error {
    constructor(code, status) {
      super(code);
      this.code = code;
      this.status = status;
    }
  }
  const deps = {
    "expo-secure-store": {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: "device-only",
      getItemAsync: async () => w.storage,
      setItemAsync: async (_, value, options) => {
        assert.equal(options.keychainAccessible, "device-only");
        if (w.diskFail) throw new Error("disk_full");
        w.storage = value;
      },
    },
    "expo-notifications": {
      IosAuthorizationStatus: { PROVISIONAL: 3 },
      AndroidImportance: { DEFAULT: 3 },
      setNotificationChannelAsync: async (channelId, settings) => {
        w.channels.push({ channelId, ...plain(settings) });
      },
      getPermissionsAsync: async () => {
        w.permissionAsked++;
        return { granted: w.allowed };
      },
      requestPermissionsAsync: async () => {
        w.permissionAsked++;
        return { granted: w.allowed };
      },
      getExpoPushTokenAsync: async () => {
        w.tokenAsked = true;
        if (w.tokenWait) await w.tokenWait.promise;
        return { data: "ExponentPushToken[synthetic]" };
      },
    },
    "expo-crypto": {
      randomUUID: () => id(++w.counter),
      getRandomBytesAsync: async (n) => new Uint8Array(n).fill(42),
    },
    "react-native": { Platform: { OS: w.platform } },
    "./keychain": {
      readItem: (key) => deps["expo-secure-store"].getItemAsync(key),
      writeItem: (key, value) =>
        deps["expo-secure-store"].setItemAsync(key, value, {
          keychainAccessible: "device-only",
        }),
      removeItem: async () => {},
    },
    "../locales": { SUPPORTED_LOCALES: supportedLocales },
    "../../app.json": { expo: { extra: { eas: { projectId } } } },
    "./config": {
      familyConfig: { apiUrl: "https://test.invalid", tenantId: id(88) },
    },
    "./familyPushFeature": {
      FAMILY_ENTRY_PUSH_ENABLED: w.featureEnabled,
    },
    "./auth": { loadIdentity: async () => ({ user: { id: w.user } }) },
    "./api": {
      PilotApiError: ApiError,
      familyRequest: async (route, body, signal, method) => {
        if (signal?.aborted) throw new Error("cancelled");
        w.calls.push({ route, body: body ? plain(body) : undefined, method });
        if (route.endsWith("capabilities"))
          return {
            registrationEnabled: w.capabilities,
            eventCreationEnabled: w.capabilities,
            projectId: w.capabilities ? projectId : null,
            categories: ["feed", "diaper", "sleep"],
            backgroundRefreshEnabled: w.backgroundRefresh,
            ...(w.supportedLocales === undefined
              ? {}
              : { supportedLocales: w.supportedLocales }),
          };
        const install = route.split("/")[4];
        if (
          w.rejectCanonicalLocale &&
          method === "PUT" &&
          !["en", "zh"].includes(body.locale)
        )
          throw new ApiError("invalid_input", 422);
        if (
          w.failure &&
          body.expectedGeneration > 0 &&
          (!w.failure.registerOnly || method === "PUT")
        )
          throw new ApiError(w.failure.code, w.failure.status);
        if (!w.replies.has(body.operationId)) {
          assert.ok(
            w.storage &&
              JSON.parse(w.storage).pending?.body.operationId ===
                body.operationId,
            "request persisted before send",
          );
          if (w.dropBeforeApply) {
            w.dropBeforeApply = false;
            throw new Error("network_unavailable");
          }
          w.replies.set(body.operationId, {
            operationId: body.operationId,
            installationId: install,
            generation: body.expectedGeneration + 1,
            enabled: method === "PUT" && body.enabled,
            categories: method === "PUT" ? body.categories : [],
            expiresAt: new Date(
              Date.now() +
                (method === "PUT" && body.backgroundRefresh ? 7 : 1) * 86400000,
            ).toISOString(),
            ...(method === "PUT" && body.backgroundRefresh && !w.ignoreRefresh
              ? { backgroundRefresh: true }
              : {}),
          });
        }
        if (w.drop) {
          w.drop = false;
          throw new Error("network_unavailable");
        }
        return w.replies.get(body.operationId);
      },
    },
  };
  function load(name) {
    if (modules.has(name)) return modules.get(name);
    const exports = {};
    modules.set(name, exports);
    const source = fs.readFileSync(
      path.join(root, "src/family", `${name}.ts`),
      "utf8",
    );
    const code = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    vm.runInNewContext(code, {
      exports,
      require: (key) => {
        if (key in deps) return deps[key];
        if (key === "./familyPushCore" || key === "./familyPushPresentation")
          return load(key.slice(2));
        throw new Error(`Unexpected dependency: ${key}`);
      },
      console,
      Date,
      Promise,
      AbortController,
      setTimeout,
      clearTimeout,
      Uint8Array,
    });
    return exports;
  }
  const api = load("familyPush.native");
  api.setFamilyPushContext(scope);
  return {
    api,
    w,
    presentation: load("familyPushPresentation"),
    core: load("familyPushCore"),
  };
}
test("native push is opt-in; storage load makes no remote request", async () => {
  const { api, w } = fixture();
  assert.equal((await api.loadFamilyPush()).enabled, false);
  assert.equal(w.calls.length, 0);
  assert.equal((await api.reconcileFamilyPush("en")).enabled, false);
  assert.equal(w.calls.length, 0);
});
test("lost acknowledgement and process restart replay one durable registration ID", async () => {
  const w = world();
  w.drop = true;
  let { api } = fixture(w);
  await assert.rejects(
    api.configureFamilyPush(true, ["feed", "diaper", "sleep"], "en"),
    /network_unavailable/,
  );
  const pendingId = JSON.parse(w.storage).pending.body.operationId;
  ({ api } = fixture(w));
  assert.equal(
    (await api.configureFamilyPush(true, ["feed", "diaper", "sleep"], "en"))
      .enabled,
    true,
  );
  const puts = w.calls.filter((c) => c.method === "PUT");
  assert.equal(puts.length, 2);
  assert.ok(puts.every((c) => c.body.operationId === pendingId));
  assert.equal(w.replies.size, 1);
});
test("opt-out resolves ambiguous enable then durably unregisters, never re-enables on replay", async () => {
  const { api, w } = fixture();
  w.drop = true;
  await assert.rejects(api.configureFamilyPush(true, ["sleep"], "en"));
  const result = await api.configureFamilyPush(false, ["sleep"], "en");
  assert.equal(result.enabled, false);
  const stored = JSON.parse(w.storage);
  assert.equal(stored.desiredEnabled, false);
  assert.equal(stored.enabled, false);
  assert.equal(stored.generation, 2);
  assert.equal(stored.pending, null);
});
test("denied permission, disabled service and failed storage never register a token", async () => {
  for (const failure of ["allowed", "capabilities", "diskFail"]) {
    const { api, w } = fixture();
    w[failure] = failure === "diskFail";
    await assert.rejects(api.configureFamilyPush(true, ["feed"], "en"));
    assert.equal(w.calls.filter((c) => c.method === "PUT").length, 0);
  }
});
test("context change cancels a stalled native token request and ignores its late result", async () => {
  const { api, w } = fixture();
  w.tokenWait = deferred();
  const running = api.configureFamilyPush(true, ["feed"], "en");
  await until(() => w.tokenAsked);
  api.setFamilyPushContext(null);
  await assert.rejects(running);
  await api.prepareFamilyPushLogout();
  w.tokenWait.resolve();
  await new Promise(setImmediate);
  assert.equal(w.calls.filter((c) => c.method === "PUT").length, 0);
  assert.equal(JSON.parse(w.storage).desiredEnabled, false);
});
test("an old pending registration is never replayed with a different account", async () => {
  const { api, w } = fixture();
  w.drop = true;
  await assert.rejects(api.configureFamilyPush(true, ["feed"], "en"));
  w.user = id(8);
  api.setFamilyPushContext({ ...scope, userId: id(8), familyId: id(9) });
  await assert.rejects(
    api.configureFamilyPush(true, ["feed"], "en"),
    /push_previous_account/,
  );
  assert.equal(w.calls.filter((c) => c.method === "PUT").length, 1);
  assert.equal(JSON.parse(w.storage).desiredEnabled, false);
});
test("expired and explicitly missing installation is renewed under a fresh binding", async () => {
  const w = world();
  let { api } = fixture(w);
  await api.configureFamilyPush(true, ["feed"], "en");
  const old = JSON.parse(w.storage);
  w.storage = JSON.stringify({
    ...old,
    expiresAt: new Date(Date.now() - 86400000).toISOString(),
  });
  w.failure = { code: "push_installation_unknown", status: 404 };
  ({ api } = fixture(w));
  assert.equal((await api.loadFamilyPush()).pending, true);
  // The first renewal discovers the missing binding. Its fresh durable binding
  // is used on retry; no automatic request can reuse an old generation.
  let result = await api.configureFamilyPush(true, ["feed"], "en");
  if (!result.enabled)
    result = await api.configureFamilyPush(true, ["feed"], "en");
  assert.equal(result.enabled, true);
  const next = JSON.parse(w.storage);
  assert.notEqual(next.installationId, old.installationId);
  assert.equal(next.generation, 1);
});
test("conflicts and generic missing routes do not reset the registration identity", async () => {
  for (const failure of [
    { code: "push_binding_changed", status: 409 },
    { code: "not_found", status: 404 },
  ]) {
    const w = world();
    let { api } = fixture(w);
    await api.configureFamilyPush(true, ["feed"], "en");
    const old = JSON.parse(w.storage);
    w.storage = JSON.stringify({
      ...old,
      expiresAt: new Date(0).toISOString(),
    });
    w.failure = failure;
    ({ api } = fixture(w));
    await assert.rejects(api.configureFamilyPush(true, ["feed"], "en"));
    assert.equal(JSON.parse(w.storage).installationId, old.installationId);
  }
});
test("canonical category order avoids unnecessary generation changes", async () => {
  const { api, w } = fixture();
  await api.configureFamilyPush(true, ["sleep", "feed"], "en");
  await api.configureFamilyPush(true, ["feed", "sleep"], "en");
  assert.equal(w.calls.filter((c) => c.method === "PUT").length, 1);
});
test("canonical locale changes renew registration and legacy APIs never map non-Chinese locales to Chinese", async () => {
  const current = fixture();
  await current.api.configureFamilyPush(true, ["feed"], "fr");
  await current.api.configureFamilyPush(true, ["feed"], "ja");
  const canonical = current.w.calls.filter((call) => call.method === "PUT");
  assert.deepEqual(
    canonical.map((call) => call.body.locale),
    ["fr", "ja"],
  );
  assert.equal(JSON.parse(current.w.storage).locale, "ja");

  for (const [locale, expected] of [
    ["de", "en"],
    ["zh-Hant", "zh"],
  ]) {
    const legacy = world();
    legacy.supportedLocales = undefined;
    const { api, w } = fixture(legacy);
    await api.configureFamilyPush(true, ["feed"], locale);
    assert.equal(
      w.calls.find((call) => call.method === "PUT").body.locale,
      expected,
    );
  }
});
test("future capability locales do not disable registration for an older client", async () => {
  const w = world();
  w.supportedLocales = [...supportedLocales, "pt-BR"];
  const { api } = fixture(w);
  const result = await api.configureFamilyPush(true, ["feed"], "fr");
  assert.equal(result.enabled, true);
  assert.equal(w.calls.find((call) => call.method === "PUT").body.locale, "fr");
});
test("Android creates the family notification channel in the selected locale", async () => {
  const w = world();
  w.platform = "android";
  const { api } = fixture(w);
  await api.configureFamilyPush(true, ["feed"], "ja");
  assert.deepEqual(w.channels, [
    { channelId: "family-entries", name: "家族の記録", importance: 3 },
  ]);
  assert.equal(
    w.calls.find((call) => call.method === "PUT").body.platform,
    "android",
  );
});
test("API rollback discards an unapplied canonical pending request and retries the legacy locale", async () => {
  const w = world();
  w.dropBeforeApply = true;
  const { api } = fixture(w);
  await assert.rejects(
    api.configureFamilyPush(true, ["feed"], "fr"),
    /network_unavailable/,
  );
  assert.equal(JSON.parse(w.storage).pending.body.locale, "fr");

  w.supportedLocales = undefined;
  w.rejectCanonicalLocale = true;
  const result = await api.configureFamilyPush(true, ["feed"], "fr");
  assert.equal(result.enabled, true);
  const puts = w.calls.filter((call) => call.method === "PUT");
  assert.deepEqual(
    puts.map((call) => call.body.locale),
    ["fr", "fr", "en"],
  );
  assert.equal(JSON.parse(w.storage).pending, null);
  assert.equal(JSON.parse(w.storage).locale, "en");
});
test("opt-out clears a rollback-rejected pending request and revokes the established binding", async () => {
  const w = world();
  const { api } = fixture(w);
  await api.configureFamilyPush(true, ["feed"], "en");
  w.dropBeforeApply = true;
  await assert.rejects(
    api.configureFamilyPush(true, ["feed"], "fr"),
    /network_unavailable/,
  );
  assert.equal(JSON.parse(w.storage).pending.body.locale, "fr");

  w.supportedLocales = undefined;
  w.rejectCanonicalLocale = true;
  const result = await api.configureFamilyPush(false, ["feed"], "fr");
  assert.equal(result.enabled, false);
  assert.equal(result.pending, false);
  const stored = JSON.parse(w.storage);
  assert.equal(stored.desiredEnabled, false);
  assert.equal(stored.pending, null);
  assert.equal(stored.generation, 2);
  assert.equal(
    w.calls.filter((call) => call.route.endsWith("/unregister")).length,
    1,
  );
});
test("definitive rejected registration does not prevent revoking the established binding", async () => {
  for (const code of [
    "membership_changed",
    "membership_revoked",
    "history_changed",
  ]) {
    const { api, w } = fixture();
    await api.configureFamilyPush(true, ["feed"], "en");
    w.failure = {
      code,
      status: code === "membership_revoked" ? 403 : 409,
      registerOnly: true,
    };
    await assert.rejects(api.configureFamilyPush(true, ["sleep"], "en"));
    assert.equal(JSON.parse(w.storage).pending.kind, "register");
    const result = await api.configureFamilyPush(false, ["sleep"], "en");
    assert.equal(result.enabled, false);
    assert.equal(result.pending, false);
    assert.equal(JSON.parse(w.storage).generation, 2);
  }
});
test("foreground reconciliation revokes an old known binding after an offline account switch", async () => {
  const { api, w } = fixture();
  await api.configureFamilyPush(true, ["feed"], "en");
  w.user = id(8);
  api.setFamilyPushContext({ ...scope, userId: id(8), membershipId: id(9) });
  const result = await api.reconcileFamilyPush("en");
  assert.equal(result.desiredEnabled, false);
  assert.equal(JSON.parse(w.storage).enabled, false);
  assert.equal(w.calls.filter((c) => c.method === "PUT").length, 1);
  assert.equal(w.calls.filter((c) => c.route.endsWith("unregister")).length, 1);
});
test("retired family entry notifications hide, reject opt-in, and durably revoke on retry", async () => {
  const w = world();
  let { api, presentation } = fixture(w);
  await api.configureFamilyPush(true, ["feed"], "en");
  const original = JSON.parse(w.storage);
  const data = {
    kind: "family-entry",
    eventId: id(5),
    familyId: scope.familyId,
    membershipId: scope.membershipId,
    historyId: scope.historyId,
    installationId: original.installationId,
    generation: original.generation,
  };
  assert.equal(presentation.shouldShowFamilyEntryPush(data), true);
  assert.equal(presentation.canOpenFamilyEntryPush(data), true);
  w.featureEnabled = false;
  ({ api, presentation } = fixture(w));
  api.setFamilyPushContext(null);
  await api.loadFamilyPush();
  assert.equal(presentation.shouldShowFamilyEntryPush(data), false);
  assert.equal(presentation.canOpenFamilyEntryPush(data), false);
  await assert.rejects(
    api.configureFamilyPush(true, ["feed"], "en"),
    /push_disabled/,
  );
  w.dropBeforeApply = true;
  await assert.rejects(api.reconcileFamilyPush("en"), /network_unavailable/);
  const pending = JSON.parse(w.storage);
  assert.equal(pending.desiredEnabled, false);
  assert.equal(pending.pending.kind, "unregister");
  assert.equal(pending.installationId, original.installationId);
  const operationId = pending.pending.body.operationId;
  ({ api } = fixture(w));
  api.setFamilyPushContext(null);
  assert.equal((await api.reconcileFamilyPush("en")).enabled, false);
  assert.equal(JSON.parse(w.storage).enabled, false);
  assert.equal(JSON.parse(w.storage).pending, null);
  assert.equal(w.calls.filter((c) => c.method === "PUT").length, 1);
  const revocations = w.calls.filter((c) => c.route.endsWith("unregister"));
  assert.equal(revocations.length, 2);
  assert.ok(revocations.every((c) => c.body.operationId === operationId));
});
test("with alerts retired, a family member's iPhone keeps a silent refresh registration without asking permission", async () => {
  const w = world();
  w.featureEnabled = false;
  w.backgroundRefresh = true;
  w.allowed = false; // Notification permission declined: not needed.
  let { api, presentation } = fixture(w);
  api.setFamilyPushContext(scope);
  const view = await api.reconcileFamilyPush("en");
  assert.equal(view.enabled, true);
  assert.equal(w.permissionAsked, 0);
  const put = w.calls.filter((c) => c.method === "PUT");
  assert.equal(put.length, 1);
  assert.deepEqual(put[0].body.categories, []);
  assert.equal(put[0].body.enabled, true);
  assert.equal(put[0].body.backgroundRefresh, true);
  const saved = JSON.parse(w.storage);
  assert.equal(saved.backgroundRefresh, true);
  assert.deepEqual(saved.categories, []);
  const core = fixture(w).core;
  const push = {
    kind: "family-refresh",
    familyId: scope.familyId,
    membershipId: scope.membershipId,
    historyId: scope.historyId,
    installationId: saved.installationId,
    generation: saved.generation,
  };
  const registration = await api.familyRefreshRegistration();
  assert.equal(core.allowsFamilyRefreshPush(push, registration), true);
  assert.equal(
    core.allowsFamilyRefreshPush({ ...push, generation: 99 }, registration),
    false,
  );
  assert.equal(
    core.allowsFamilyRefreshPush({ ...push, familyId: id(7) }, registration),
    false,
  );
  // Nothing is ever presented for it.
  assert.equal(presentation.shouldShowFamilyEntryPush(push), false);

  // Each later foreground uses the saved registration without a request.
  const before = w.calls.length;
  ({ api } = fixture(w));
  api.setFamilyPushContext(scope);
  assert.equal((await api.reconcileFamilyPush("en")).enabled, true);
  assert.equal(w.calls.length, before);

  // Turned off for this account: the registration is revoked, and the service
  // is not asked again on every foreground.
  w.backgroundRefresh = false;
  w.storage = JSON.stringify({
    ...JSON.parse(w.storage),
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  });
  ({ api } = fixture(w));
  api.setFamilyPushContext(scope);
  assert.equal((await api.reconcileFamilyPush("en")).enabled, false);
  assert.equal(JSON.parse(w.storage).enabled, false);
  assert.equal(w.calls.filter((c) => c.route.endsWith("unregister")).length, 1);
  const afterRevoke = w.calls.length;
  await api.reconcileFamilyPush("en");
  assert.equal(w.calls.length, afterRevoke);
});
test("silent refresh is not registered on Android, outside a family, or by a service that ignored it", async () => {
  for (const setup of ["android", "no-family", "ignored"]) {
    const w = world();
    w.featureEnabled = false;
    w.backgroundRefresh = true;
    if (setup === "android") w.platform = "android";
    if (setup === "ignored") w.ignoreRefresh = true;
    const { api } = fixture(w);
    api.setFamilyPushContext(setup === "no-family" ? null : scope);
    if (setup === "ignored") {
      await assert.rejects(
        api.reconcileFamilyPush("en"),
        /push_response_invalid/,
      );
      continue;
    }
    await api.reconcileFamilyPush("en");
    assert.equal(w.calls.length, 0, setup);
    assert.equal(w.storage, null, setup);
  }
});
test("retired family entry notification controls are absent from iPhone and Watch settings", () => {
  const app = fs.readFileSync(path.join(root, "App.tsx"), "utf8");
  const settings = fs.readFileSync(path.join(root, "src/Settings.tsx"), "utf8");
  const watch = fs.readFileSync(
    path.join(root, "watch/WatchApp/LittleDaysWatchApp.swift"),
    "utf8",
  );
  assert.doesNotMatch(app, /FamilyPushSettings|familyPushPanel/);
  assert.doesNotMatch(settings, /Family entry notifications|familyPushPanel/);
  assert.doesNotMatch(
    watch,
    /Section\(store\.text\("notifications\.family\.title"\)\)/,
  );
});
