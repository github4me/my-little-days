import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tokenKey = "my-little-days.family-pilot.tokens";
const identityKey = "my-little-days.family-pilot.identity";
const guardKey = "my-little-days.family-pilot.cache-guard";
const logoutKey = "my-little-days.family-pilot.signed-out";
const deviceKey = "my-little-days.family-pilot.device-session";
const credential = (generation) =>
  `ldc1.${"a".repeat(32)}.${generation}.${"s".repeat(43)}.${"t".repeat(43)}`;
const access = (name) => `lda1.${"a".repeat(32)}.${name.padEnd(43, "x")}`;
const grant = (generation, name, verifiedFor = 600) => ({
  status: 200,
  body: {
    schemaVersion: 1,
    credential: credential(generation),
    accessToken: access(name),
    accessExpiresIn: 900,
    verifiedFor,
  },
});
const origin = {
  userId: "user-a",
  familyId: "family-a",
  membershipId: "grant-a",
  historyId: "history-a",
};
const identity = (userId = "user-a") => ({
  user: { id: userId, displayName: "Synthetic account" },
  families: [],
  pendingInvitations: [],
  accountDeletion: null,
});
const plain = (value) => JSON.parse(JSON.stringify(value));
class TokenError extends Error {
  constructor({ error, error_description }) {
    super(error_description ?? error);
    this.code = error;
  }
}
// The Keychain protection move has its own tests (tests/keychain.mjs). Here the
// records are read and written by name, as before.
function passThroughKeychain(store) {
  return {
    readItem: (key) => store.getItemAsync(key),
    writeItem: (key, value) => store.setItemAsync(key, value),
    removeItem: (key) => store.deleteItemAsync(key),
  };
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
async function until(predicate) {
  for (let index = 0; index < 150; index++) {
    if (predicate()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.fail("Expected native boundary was not reached");
}
function nativeWorld() {
  const world = {
    secure: new Map(),
    exchanges: [],
    refreshes: [],
    discoveries: 0,
    now: Date.now(),
    timers: [],
    beforeDiscovery: async () => {},
    beforeSet: async () => {},
    beforeGet: async () => {},
    afterGet: async () => {},
    beforeDelete: async () => {},
    prompt: { type: "success", params: { code: "synthetic-code" } },
    // The family service. An API without device sessions answers 404, which is
    // also what every older API version does.
    requests: [],
    service: async () => ({ status: 404, body: null }),
    config: {
      apiUrl: "https://pilot.example.invalid",
      tenantId: "tenant-a",
      clientId: "client-a",
      authority: "https://identity.example.invalid",
      scope: "Family.ReadWrite",
    },
    token: (name) => ({
      accessToken: name,
      refreshToken: `refresh-${name}`,
      issuedAt: Math.floor(Date.now() / 1000),
      expiresIn: 3600,
    }),
  };
  const dependencies = {
    "expo-secure-store": {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: "device-only",
      getItemAsync: async (key) => {
        await world.beforeGet(key);
        const value = world.secure.get(key) ?? null;
        await world.afterGet(key, value);
        return value;
      },
      setItemAsync: async (key, value) => {
        await world.beforeSet(key, value);
        world.secure.set(key, value);
      },
      deleteItemAsync: async (key) => {
        await world.beforeDelete(key);
        world.secure.delete(key);
      },
    },
    "expo-auth-session": {
      ResponseType: { Code: "code" },
      Prompt: { Login: "login" },
      TokenError,
      fetchDiscoveryAsync: async () => {
        world.discoveries++;
        await world.beforeDiscovery();
        return {};
      },
      makeRedirectUri: () => "mylittledays://auth",
      AuthRequest: class {
        codeVerifier = "synthetic-verifier";
        async promptAsync() {
          return world.prompt;
        }
      },
      exchangeCodeAsync: async () => {
        const response = deferred();
        world.exchanges.push(response);
        return response.promise;
      },
      refreshAsync: async () => {
        const response = deferred();
        world.refreshes.push(response);
        return response.promise;
      },
    },
    "./config": { familyConfig: world.config },
  };
  const filename = path.join(root, "src/family/auth.native.ts");
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  world.runtime = {
    AbortController,
    fetch: async (url, init) => {
      const request = {
        path: url.replace(world.config.apiUrl, ""),
        method: init.method,
        bearer: init.headers.Authorization.replace("Bearer ", ""),
        body: init.body === undefined ? undefined : JSON.parse(init.body),
      };
      world.requests.push(request);
      const response = await world.service(request, init.signal);
      return {
        status: response.status,
        json: async () => {
          if (response.body === null) throw new Error("no body");
          return response.body;
        },
      };
    },
    Date: class extends Date {
      static now() {
        return world.now;
      }
    },
    setTimeout: (callback, delay) => {
      world.timers.push({
        callback,
        delay,
        deadline: world.now + delay,
        active: true,
      });
      return world.timers.length;
    },
    clearTimeout: (id) => {
      if (world.timers[id - 1]) world.timers[id - 1].active = false;
    },
  };
  dependencies["./keychain"] = passThroughKeychain(
    dependencies["expo-secure-store"],
  );
  world.reload = () => {
    const module = { exports: {} };
    vm.runInNewContext(
      code,
      {
        module,
        exports: module.exports,
        ...world.runtime,
        Promise,
        Error,
        require: (name) => {
          assert.ok(dependencies[name], `Unstubbed dependency ${name}`);
          return dependencies[name];
        },
      },
      { filename },
    );
    world.auth = module.exports;
  };
  world.login = async (name = "account-a") => {
    const count = world.exchanges.length;
    const signingIn = world.auth.signIn();
    await until(() => world.exchanges.length > count);
    world.exchanges[count].resolve(world.token(name));
    await signingIn;
  };
  world.expire = () => {
    const stored = JSON.parse(world.secure.get(tokenKey));
    world.secure.set(tokenKey, JSON.stringify({ ...stored, expiresAt: 0 }));
  };
  world.reload();
  return world;
}

test("cache guard is local, legacy-compatible, and independently durable", async () => {
  const world = nativeWorld();
  assert.equal(await world.auth.loadCacheGuard("user-a"), null);
  assert.equal(world.discoveries, 0);
  await world.login();
  await world.auth.saveIdentity(identity());
  await world.auth.saveCacheOrigin(origin);
  world.reload();
  assert.deepEqual(plain(await world.auth.loadCacheGuard("user-a")), {
    userId: "user-a",
    reauthRequired: false,
    origin,
  });
  assert.equal(world.discoveries, 1);
  await assert.rejects(
    world.auth.loadCacheGuard("user-b"),
    /local_data_invalid/,
  );
  const replacement = { ...origin, historyId: "history-b" };
  await world.auth.saveCacheOrigin(replacement);
  world.reload();
  assert.deepEqual(
    plain((await world.auth.loadCacheGuard("user-a")).origin),
    replacement,
  );
});

test("known reauthentication survives restart without erasing recovery identity", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  await world.auth.saveCacheOrigin(origin);
  await world.auth.markReauthenticationRequired("user-a");
  world.reload();
  assert.equal(await world.auth.hasSession(), true);
  assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  assert.equal(world.refreshes.length, 0);
  assert.equal(world.discoveries, 1);
  assert.deepEqual(plain(await world.auth.loadCacheGuard("user-a")), {
    userId: "user-a",
    reauthRequired: true,
    origin,
  });
  await assert.rejects(
    world.auth.saveCacheOrigin({ ...origin, historyId: "history-b" }),
    /sign_in_required/,
  );
  await world.auth.saveIdentity(identity());
  assert.equal(
    (await world.auth.loadCacheGuard("user-a")).reauthRequired,
    true,
  );
});

test("malformed or differently bound cache guards fail closed", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveCacheOrigin(origin);
  const valid = JSON.parse(world.secure.get(guardKey));
  for (const invalid of [
    "{",
    "null",
    "[]",
    JSON.stringify({ ...valid, schema: 42 }),
    JSON.stringify({ ...valid, binding: "different-config" }),
    JSON.stringify({ ...valid, reauthRequired: "false" }),
    JSON.stringify({
      ...valid,
      origin: { ...origin, userId: "other-account" },
    }),
    JSON.stringify({ ...valid, origin: { ...origin, historyId: "" } }),
  ]) {
    world.secure.set(guardKey, invalid);
    world.reload();
    await assert.rejects(
      world.auth.loadCacheGuard("user-a"),
      /local_data_invalid/,
    );
    await assert.rejects(world.auth.getAccessToken(), /local_data_invalid/);
  }
  assert.equal(world.discoveries, 1);
});

test("reauthentication invalidates an outstanding refresh response", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  world.expire();
  const refreshing = world.auth.getAccessToken();
  const result = assert.rejects(refreshing, /sign_in_required|session_changed/);
  await until(() => world.refreshes.length === 1);
  await world.auth.markReauthenticationRequired("user-a");
  world.refreshes[0].resolve(world.token("obsolete-refresh"));
  await result;
  assert.equal(await world.auth.hasSession(), true);
  assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  assert.equal(JSON.parse(world.secure.get(tokenKey)).accessToken, "account-a");
});

for (const code of ["temporarily_unavailable", "server_error"])
  for (const restart of [false, true])
    test(`${code} during shared refresh retains credentials and recovers${restart ? " after restart" : " on retry"}`, async () => {
      const world = nativeWorld();
      await world.login();
      await world.auth.saveIdentity(identity());
      await world.auth.saveCacheOrigin(origin);
      world.expire();
      const savedTokens = world.secure.get(tokenKey);
      const first = assert.rejects(
        world.auth.getAccessToken(),
        /network_unavailable/,
      );
      const second = assert.rejects(
        world.auth.getAccessToken(),
        /network_unavailable/,
      );
      await until(() => world.refreshes.length === 1);
      world.refreshes[0].reject(
        new TokenError({ error: code, error_description: "Temporary failure" }),
      );
      await Promise.all([first, second]);
      assert.equal(world.refreshes.length, 1);
      assert.equal(world.secure.get(tokenKey), savedTokens);
      assert.equal(world.secure.has(logoutKey), false);
      if (restart) world.reload();
      assert.equal(await world.auth.hasSession(), true);
      assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
      assert.deepEqual(plain(await world.auth.loadCacheGuard("user-a")), {
        userId: "user-a",
        reauthRequired: false,
        origin,
      });

      const recovered = world.auth.getAccessToken();
      await until(() => world.refreshes.length === 2);
      world.refreshes[1].resolve(world.token("recovered"));
      assert.equal(await recovered, "recovered");
      assert.equal(await world.auth.getAccessToken(), "recovered");
      assert.equal(
        JSON.parse(world.secure.get(tokenKey)).refreshToken,
        "refresh-recovered",
      );
      assert.equal(world.refreshes.length, 2);
      assert.equal(world.exchanges.length, 1);
    });

for (const code of ["invalid_grant", "interaction_required"])
  test(`${code} during refresh requires sign-in and preserves recovery identity`, async () => {
    const world = nativeWorld();
    await world.login();
    await world.auth.saveIdentity(identity());
    await world.auth.saveCacheOrigin(origin);
    world.expire();
    const rejected = assert.rejects(
      world.auth.getAccessToken(),
      /sign_in_required/,
    );
    await until(() => world.refreshes.length === 1);
    world.refreshes[0].reject(new TokenError({ error: code }));
    await rejected;
    // The controller persists this barrier after a sign_in_required result.
    await world.auth.markReauthenticationRequired("user-a");
    world.reload();
    await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
    assert.equal(world.refreshes.length, 1);
    assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
    assert.equal(
      (await world.auth.loadCacheGuard("user-a")).reauthRequired,
      true,
    );
  });

for (const code of ["temporarily_unavailable", "invalid_grant"])
  test(`a late ${code} refresh response belongs to the old session after logout or account replacement`, async () => {
    for (const replace of [false, true]) {
      const world = nativeWorld();
      await world.login();
      world.expire();
      const rejected = assert.rejects(
        world.auth.getAccessToken(),
        /session_changed/,
      );
      await until(() => world.refreshes.length === 1);
      await world.auth.signOut();
      if (replace) await world.login("replacement-account");
      world.refreshes[0].reject(new TokenError({ error: code }));
      await rejected;
      assert.equal(world.secure.has(guardKey), false);
      if (replace) {
        assert.equal(await world.auth.getAccessToken(), "replacement-account");
      } else {
        assert.equal(await world.auth.hasSession(), false);
        await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
      }
    }
  });

test("stalled silent discovery releases its shared lock and late discovery cannot start a refresh", async () => {
  const world = nativeWorld();
  await world.login();
  world.expire();
  const discovery = deferred();
  world.beforeDiscovery = () => discovery.promise;
  const first = world.auth.getAccessToken();
  const second = world.auth.getAccessToken();
  const rejected = Promise.all([
    assert.rejects(first, /network_unavailable/),
    assert.rejects(second, /network_unavailable/),
  ]);
  await until(() => world.discoveries === 2);
  assert.equal(world.timers[0].delay, 15000);
  world.timers[0].callback();
  await rejected;
  assert.equal(await world.auth.hasSession(), true);
  assert.equal(world.timers[0].active, false);
  world.beforeDiscovery = async () => {};
  const retry = world.auth.getAccessToken();
  await until(() => world.refreshes.length === 1);
  world.refreshes[0].resolve(world.token("recovered"));
  assert.equal(await retry, "recovered");
  discovery.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(world.refreshes.length, 1);
  assert.equal(JSON.parse(world.secure.get(tokenKey)).accessToken, "recovered");
});

test("silent discovery and refresh share one network budget and late refresh cannot overwrite a retry", async () => {
  const world = nativeWorld();
  await world.login();
  world.expire();
  world.beforeDiscovery = async () => {
    world.now += 7000;
  };
  const first = world.auth.getAccessToken();
  const rejected = assert.rejects(first, /network_unavailable/);
  await until(() => world.refreshes.length === 1);
  assert.equal(world.timers[0].delay, 15000);
  assert.equal(world.timers[0].active, false);
  assert.equal(world.timers[1].delay, 8000);
  world.timers[1].callback();
  await rejected;
  assert.equal(await world.auth.hasSession(), true);
  assert.equal(JSON.parse(world.secure.get(tokenKey)).accessToken, "account-a");
  world.beforeDiscovery = async () => {};
  const retry = world.auth.getAccessToken();
  await until(() => world.refreshes.length === 2);
  world.refreshes[1].resolve(world.token("recovered"));
  assert.equal(await retry, "recovered");
  world.refreshes[0].resolve(world.token("obsolete"));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(JSON.parse(world.secure.get(tokenKey)).accessToken, "recovered");
});

test("API token deadline lets the native refresh lock settle before an immediate connection retry", async () => {
  const world = nativeWorld();
  await world.login();
  world.expire();
  let apiRequests = 0;
  const module = { exports: {} };
  const filename = path.join(root, "src/family/api.ts");
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(
    code,
    {
      ...world.runtime,
      module,
      exports: module.exports,
      AbortController,
      Error,
      Promise,
      console: { info: () => {} },
      require: (name) => {
        if (name === "./auth") return world.auth;
        if (name === "./config") return { familyConfig: world.config };
        assert.fail(`Unexpected API dependency ${name}`);
      },
      fetch: async () => {
        apiRequests++;
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      },
    },
    { filename },
  );
  const request = module.exports.familyRequest;
  const pending = request("/v1/me").catch((error) => {
    assert.equal(error.code, "network_unavailable");
    return request("/v1/me");
  });
  await until(() => world.refreshes.length === 1);
  const firstDeadline = world.timers
    .filter((timer) => timer.active)
    .sort((a, b) => a.deadline - b.deadline)[0];
  assert.equal(
    firstDeadline.delay,
    15000,
    "native refresh must settle before the outer safety deadline",
  );
  world.now = firstDeadline.deadline;
  firstDeadline.callback();
  await until(() => world.refreshes.length === 2);
  assert.equal(apiRequests, 0);
  assert.equal(
    world.discoveries,
    3,
    "retry starts new discovery instead of reusing the expiring lock",
  );
  world.refreshes[1].resolve(world.token("recovered"));
  assert.deepEqual(plain(await pending), { ok: true });
  world.refreshes[0].resolve(world.token("obsolete"));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(apiRequests, 1);
  assert.equal(JSON.parse(world.secure.get(tokenKey)).accessToken, "recovered");
});

test("a timed-out silent refresh cannot restore credentials after logout or a replacement login", async () => {
  for (const replace of [false, true]) {
    const world = nativeWorld();
    await world.login();
    world.expire();
    const first = world.auth.getAccessToken();
    const rejected = assert.rejects(first, /network_unavailable/);
    await until(() => world.refreshes.length === 1);
    world.timers[1].callback();
    await rejected;
    await world.auth.signOut();
    if (replace) await world.login("replacement-account");
    world.refreshes[0].resolve(world.token("obsolete"));
    await new Promise((resolve) => setImmediate(resolve));
    if (replace) {
      assert.equal(await world.auth.getAccessToken(), "replacement-account");
    } else {
      assert.equal(await world.auth.hasSession(), false);
      await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
    }
  }
});

test("reauthentication during a token write retains identity but never returns its token", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  world.expire();
  const gate = deferred();
  let writing = false;
  world.beforeSet = async (key, value) => {
    if (key === tokenKey && value.includes("late-refresh")) {
      writing = true;
      await gate.promise;
    }
  };
  const result = assert.rejects(
    world.auth.getAccessToken(),
    /sign_in_required|session_changed/,
  );
  await until(() => world.refreshes.length === 1);
  world.refreshes[0].resolve(world.token("late-refresh"));
  await until(() => writing);
  const marking = world.auth.markReauthenticationRequired("user-a");
  gate.resolve();
  await Promise.all([marking, result]);
  world.reload();
  assert.equal(await world.auth.hasSession(), true);
  assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("reauthentication preserves a same-account identity write already in flight", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  const gate = deferred();
  let writing = false;
  world.beforeSet = async (key) => {
    if (key === identityKey) {
      writing = true;
      await gate.promise;
    }
  };
  const result = assert.rejects(
    world.auth.saveIdentity(identity()),
    /session_changed/,
  );
  await until(() => writing);
  const marking = world.auth.markReauthenticationRequired("user-a");
  gate.resolve();
  await Promise.all([result, marking]);
  world.reload();
  assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
  assert.equal(
    (await world.auth.loadCacheGuard("user-a")).reauthRequired,
    true,
  );
});

test("only a successful explicit sign-in resets the guard and cached identity", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  await world.auth.markReauthenticationRequired("user-a");
  world.prompt = { type: "cancel" };
  await assert.rejects(world.auth.signIn(), /sign_in_cancelled/);
  assert.equal(
    (await world.auth.loadCacheGuard("user-a")).reauthRequired,
    true,
  );
  assert.equal((await world.auth.loadIdentity()).user.id, "user-a");
  world.prompt = { type: "success", params: { code: "synthetic-code" } };
  await world.login("account-b");
  assert.equal(await world.auth.loadIdentity(), null);
  assert.equal(await world.auth.loadCacheGuard("user-b"), null);
  await world.auth.saveIdentity(identity("user-b"));
  await world.auth.saveCacheOrigin({ ...origin, userId: "user-b" });
  assert.equal(await world.auth.getAccessToken(), "account-b");
});

test("logout remains primary even with a malformed guard and failed credential erase", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  world.secure.set(guardKey, "malformed");
  world.beforeDelete = async () => {
    throw new Error("native_delete_failed");
  };
  await assert.rejects(world.auth.signOut(), /sign_out_failed/);
  assert.ok(world.secure.has(logoutKey));
  world.reload();
  assert.equal(await world.auth.hasSession(), false);
  assert.equal(await world.auth.loadIdentity(), null);
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("failed origin persistence never claims success or replaces the trusted origin", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveCacheOrigin(origin);
  world.beforeSet = async (key) => {
    if (key === guardKey) throw new Error("secure_write_failed");
  };
  await assert.rejects(
    world.auth.saveCacheOrigin({ ...origin, historyId: "new-history" }),
    /secure_write_failed/,
  );
  world.reload();
  assert.deepEqual(
    plain((await world.auth.loadCacheGuard("user-a")).origin),
    origin,
  );
  assert.equal(
    await world.auth.hasSession(),
    false,
    "A failed new-origin write must not revive the previous history after restart",
  );
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("a stale origin write cannot attach the old history to a replacement login", async () => {
  const world = nativeWorld();
  await world.login();
  const gate = deferred();
  let writing = false;
  world.beforeSet = async (key) => {
    if (key === guardKey) {
      writing = true;
      await gate.promise;
    }
  };
  const stale = assert.rejects(
    world.auth.saveCacheOrigin(origin),
    /session_changed/,
  );
  await until(() => writing);
  const signingIn = world.login("account-b");
  await until(() => world.exchanges.length === 2);
  gate.resolve();
  await Promise.all([stale, signingIn]);
  assert.equal(await world.auth.loadCacheGuard("user-b"), null);
  assert.equal(await world.auth.getAccessToken(), "account-b");
});

test("a delayed old guard read cannot re-block a successful replacement login", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.markReauthenticationRequired("user-a");
  world.reload();
  const gate = deferred();
  let reading = false;
  world.afterGet = async (key, value) => {
    if (key === guardKey && value && !reading) {
      reading = true;
      await gate.promise;
    }
  };
  const oldAccess = assert.rejects(
    world.auth.getAccessToken(),
    /sign_in_required|session_changed/,
  );
  await until(() => reading);
  const signingIn = world.login("account-b");
  await until(() => world.exchanges.length === 2);
  for (let index = 0; index < 30; index++)
    await new Promise((resolve) => setImmediate(resolve));
  gate.resolve();
  await Promise.all([oldAccess, signingIn]);
  assert.equal(await world.auth.getAccessToken(), "account-b");
  assert.equal(await world.auth.loadCacheGuard("user-b"), null);
});

test("failed reauth guard write falls back to a durable logout barrier", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  world.beforeSet = async (key) => {
    if (key === guardKey) throw new Error("guard_write_failed");
  };
  await assert.rejects(
    world.auth.markReauthenticationRequired("user-a"),
    /guard_write_failed/,
  );
  assert.ok(
    world.secure.has(identityKey),
    "Recovery identity is not erased by the marker fallback",
  );
  world.reload();
  assert.equal(await world.auth.hasSession(), false);
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("failed reauth and logout marker writes fall back to invalidating credentials", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  world.beforeSet = async () => {
    throw new Error("secure_write_failed");
  };
  await assert.rejects(
    world.auth.markReauthenticationRequired("user-a"),
    /secure_write_failed/,
  );
  assert.equal(world.secure.has(tokenKey), false);
  assert.ok(world.secure.has(identityKey));
  world.reload();
  assert.equal(await world.auth.hasSession(), false);
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("a failed restrictive identity write cannot revive old membership on restart", async () => {
  const world = nativeWorld();
  await world.login();
  const owner = {
    ...identity(),
    families: [{ id: "family-a", membershipId: "grant-a", role: "owner" }],
  };
  await world.auth.saveIdentity(owner);
  await world.auth.saveCacheOrigin(origin);
  world.beforeSet = async (key) => {
    if (key === identityKey) throw new Error("identity_write_failed");
  };
  await assert.rejects(
    world.auth.saveIdentity(identity()),
    /identity_write_failed/,
  );
  assert.deepEqual(
    JSON.parse(world.secure.get(identityKey)).identity,
    owner,
    "Recovery identity is retained even when the new membership cannot be stored",
  );
  world.reload();
  assert.equal(await world.auth.hasSession(), false);
  assert.equal(await world.auth.loadIdentity(), null);
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
});

test("an obsolete failed identity write cannot invalidate a queued replacement login", async () => {
  const world = nativeWorld();
  await world.login();
  await world.auth.saveIdentity(identity());
  const gate = deferred();
  let writing = false;
  world.beforeSet = async (key) => {
    if (key === identityKey) {
      writing = true;
      await gate.promise;
      throw new Error("identity_write_failed");
    }
  };
  const stale = assert.rejects(
    world.auth.saveIdentity(identity()),
    /identity_write_failed/,
  );
  await until(() => writing);
  const signingIn = world.login("account-b");
  await until(() => world.exchanges.length === 2);
  gate.resolve();
  await Promise.all([stale, signingIn]);
  assert.equal(await world.auth.hasSession(), true);
  assert.equal(await world.auth.loadIdentity(), null);
  assert.equal(await world.auth.getAccessToken(), "account-b");
  assert.equal(await world.auth.loadCacheGuard("user-b"), null);
});

// Device sessions: after one Microsoft sign-in the family service keeps this
// phone signed in. Microsoft limits an email-code sign-in to 24 hours.
function deviceWorld(routes = {}) {
  const world = nativeWorld();
  world.routes = {
    "/v1/device-sessions": async () => grant(1, "first"),
    ...routes,
  };
  world.service = async (request, signal) => {
    const route = world.routes[request.path];
    return route ? route(request, signal) : { status: 404, body: null };
  };
  world.stored = () =>
    world.secure.has(deviceKey)
      ? JSON.parse(world.secure.get(deviceKey))
      : null;
  world.paths = () => world.requests.map((request) => request.path);
  return world;
}

test("one Microsoft sign-in starts a device session that later launches use instead of the Microsoft token", async () => {
  const world = deviceWorld();
  await world.login();
  assert.equal(await world.auth.getAccessToken(), access("first"));
  assert.deepEqual(plain(world.requests), [
    { path: "/v1/device-sessions", method: "POST", bearer: "account-a" },
  ]);
  assert.equal(world.stored().credential, credential(1));

  // A later launch, long after Microsoft's 24-hour limit: no Microsoft refresh,
  // no sign-in, and no request while the access token is still valid.
  world.reload();
  world.expire();
  assert.equal(await world.auth.hasSession(), true);
  assert.equal(await world.auth.getAccessToken(), access("first"));
  assert.equal(world.requests.length, 1);

  // Near expiry the long-lived credential is exchanged and replaced.
  world.routes["/v1/device-sessions/token"] = async () => grant(2, "second", 0);
  world.now += 14 * 60_000 + 1;
  assert.equal(await world.auth.getAccessToken(), access("second"));
  assert.deepEqual(plain(world.requests[1]), {
    path: "/v1/device-sessions/token",
    method: "POST",
    bearer: credential(1),
  });
  assert.equal(world.stored().credential, credential(2));
  assert.equal(await world.auth.getAccessToken(), access("second"));
  assert.equal(world.requests.length, 2);
  assert.equal(world.refreshes.length, 0);
  assert.equal(
    world.discoveries,
    1,
    "only the original sign-in used Microsoft",
  );
});

test("only the service's refusal ends a device session, and then nothing signs in silently", async () => {
  const world = deviceWorld();
  await world.login();
  await world.auth.getAccessToken();
  world.now += 15 * 60_000;
  for (const failure of [
    async () => {
      throw new Error("offline");
    },
    async () => ({ status: 503, body: { code: "service_unavailable" } }),
    async () => ({ status: 429, body: { code: "rate_limited" } }),
    async () => ({ status: 404, body: null }),
    async () => ({ status: 200, body: { schemaVersion: 1 } }),
    async () => ({
      ...grant(2, "bad"),
      body: { ...grant(2, "bad").body, accessToken: "eyJ.not.device" },
    }),
  ]) {
    world.routes["/v1/device-sessions/token"] = failure;
    await assert.rejects(world.auth.getAccessToken(), /network_unavailable/);
    assert.equal(world.stored().credential, credential(1));
  }
  // The Keychain being unreadable for a moment is not a refusal either.
  world.beforeGet = async (key) => {
    if (key === deviceKey) throw new Error("keychain_locked");
  };
  await assert.rejects(world.auth.getAccessToken(), /keychain_locked/);
  world.beforeGet = async () => {};
  assert.equal(world.stored().credential, credential(1));

  world.routes["/v1/device-sessions/token"] = async () => ({
    status: 401,
    body: { code: "device_session_invalid" },
  });
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  assert.equal(world.stored(), null);
  // The Microsoft token was still valid, yet it must not start a new session.
  const before = world.requests.length;
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  world.reload();
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  assert.equal(world.requests.length, before);
  assert.equal(
    await world.auth.hasSession(),
    true,
    "the account stays recognisable",
  );
  // An explicit sign-in starts again.
  world.routes["/v1/device-sessions"] = async () => grant(1, "again");
  await world.login("account-a-again");
  assert.equal(await world.auth.getAccessToken(), access("again"));
});

test("a refused access token is exchanged before it is used again", async () => {
  const world = deviceWorld({
    "/v1/device-sessions/token": async () => grant(2, "second"),
  });
  await world.login();
  assert.equal(await world.auth.getAccessToken(), access("first"));
  assert.equal(world.auth.rejectAccessToken("eyJ.microsoft.token"), false);
  assert.equal(await world.auth.getAccessToken(), access("first"));
  assert.equal(world.auth.rejectAccessToken(access("first")), true);
  assert.equal(await world.auth.getAccessToken(), access("second"));
  assert.deepEqual(world.paths(), [
    "/v1/device-sessions",
    "/v1/device-sessions/token",
  ]);
});

test("an API without device sessions leaves the Microsoft path unchanged", async () => {
  const world = deviceWorld({ "/v1/device-sessions": undefined });
  await world.login();
  assert.equal(await world.auth.getAccessToken(), "account-a");
  assert.equal(await world.auth.getAccessToken(), "account-a");
  assert.equal(world.requests.length, 1, "asked once per launch");
  assert.equal(world.stored(), null);
  assert.equal(await world.auth.verificationRequired(), false);
  await world.auth.verifyIdentity("a@example.invalid");
  assert.equal(
    world.exchanges.length,
    1,
    "no verification sheet without a device session",
  );
  world.reload();
  assert.equal(await world.auth.getAccessToken(), "account-a");
  assert.equal(world.requests.length, 2);

  // A temporary failure or a refusal is retried later, never treated as "unsupported",
  // and the request the caller is about to make reports the real reason.
  const flaky = deviceWorld({
    "/v1/device-sessions": async () => ({ status: 503, body: null }),
  });
  await flaky.login();
  assert.equal(await flaky.auth.getAccessToken(), "account-a");
  assert.equal(await flaky.auth.getAccessToken(), "account-a");
  assert.equal(flaky.requests.length, 1);
  flaky.routes["/v1/device-sessions"] = async () => grant(1, "first");
  flaky.now += 60_001;
  assert.equal(await flaky.auth.getAccessToken(), access("first"));
});

test("signing out and signing in again discard the device session and tell the service", async () => {
  const world = deviceWorld({
    "/v1/device-sessions/revoke": async () => ({
      status: 200,
      body: { ok: true },
    }),
  });
  await world.login();
  await world.auth.getAccessToken();
  await world.auth.signOut();
  assert.equal(world.stored(), null);
  await until(() => world.paths().includes("/v1/device-sessions/revoke"));
  assert.equal(world.requests.at(-1).bearer, credential(1));
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);

  // Offline: sign-out still completes; the service is simply not told.
  const offline = deviceWorld({
    "/v1/device-sessions/revoke": async () => {
      throw new Error("offline");
    },
  });
  await offline.login();
  await offline.auth.getAccessToken();
  await offline.auth.signOut();
  assert.equal(offline.stored(), null);

  // A replacement login ends the previous session and starts its own.
  const replaced = deviceWorld({
    "/v1/device-sessions/revoke": async () => ({
      status: 200,
      body: { ok: true },
    }),
  });
  await replaced.login();
  await replaced.auth.getAccessToken();
  replaced.routes["/v1/device-sessions"] = async () => grant(1, "replacement");
  await replaced.login("account-b");
  assert.equal(replaced.stored(), null);
  await until(() => replaced.paths().includes("/v1/device-sessions/revoke"));
  assert.equal(await replaced.auth.getAccessToken(), access("replacement"));
  assert.equal(replaced.requests.at(-1).bearer, "account-b");
});

test("a device session issued for a login that has since ended is never kept", async () => {
  const world = deviceWorld();
  const gate = deferred();
  world.routes["/v1/device-sessions"] = async () => {
    await gate.promise;
    return grant(1, "late");
  };
  await world.login();
  const pending = world.auth.getAccessToken();
  await until(() => world.requests.length === 1);
  await world.auth.signOut();
  gate.resolve();
  await assert.rejects(pending, /session_changed/);
  assert.equal(world.stored(), null);
});

test("an irreversible action verifies the same account's email again without changing the session", async () => {
  // The service, not this phone's clock, says how long the verification lasts.
  let remaining = 600;
  let generation = 1;
  const world = deviceWorld({
    "/v1/device-sessions/token": async () =>
      grant(++generation, "current", remaining),
  });
  await world.login();
  await world.auth.getAccessToken();
  assert.equal(await world.auth.verificationRequired(), false);
  assert.equal(world.requests.at(-1).path, "/v1/device-sessions/token");
  // Less than two minutes left counts as stale: the operation must not outlast it.
  remaining = 119;
  assert.equal(await world.auth.verificationRequired(), true);
  remaining = 0;
  assert.equal(await world.auth.verificationRequired(), true);
  // Unreachable service: no guess, and nothing irreversible is started.
  world.routes["/v1/device-sessions/token"] = async () => {
    throw new Error("offline");
  };
  await assert.rejects(
    world.auth.verificationRequired(),
    /network_unavailable/,
  );
  world.routes["/v1/device-sessions/token"] = async () =>
    grant(++generation, "current", remaining);
  const tokensBefore = world.secure.get(tokenKey);

  const verify = async (name, outcome) => {
    const count = world.exchanges.length;
    const verifying = world.auth.verifyIdentity("a@example.invalid");
    if (outcome !== "cancel") {
      await until(() => world.exchanges.length > count);
      world.exchanges[count].resolve(world.token(name));
    }
    return verifying;
  };
  // Cancelled: nothing changes, and it is not reported as a sign-in problem.
  world.prompt = { type: "cancel" };
  await assert.rejects(verify("unused", "cancel"), /verification_cancelled/);
  world.prompt = { type: "success", params: { code: "synthetic-code" } };
  assert.equal(await world.auth.verificationRequired(), true);

  // A code entered for another account is refused by the service.
  world.routes["/v1/device-sessions/verification"] = async () => ({
    status: 403,
    body: { code: "account_mismatch" },
  });
  await assert.rejects(
    verify("other-account"),
    /verification_account_mismatch/,
  );
  world.routes["/v1/device-sessions/verification"] = async () => {
    throw new Error("offline");
  };
  await assert.rejects(verify("proof"), /network_unavailable/);
  assert.equal(await world.auth.verificationRequired(), true);

  world.routes["/v1/device-sessions/verification"] = async () => {
    remaining = 600;
    return { status: 200, body: { verifiedFor: 600 } };
  };
  await verify("fresh-proof");
  assert.deepEqual(plain(world.requests.at(-1)), {
    path: "/v1/device-sessions/verification",
    method: "POST",
    bearer: "fresh-proof",
    body: { accessToken: access("current") },
  });
  assert.equal(await world.auth.verificationRequired(), false);
  // The proof was used once and not kept; the session is the same one.
  assert.equal(world.secure.get(tokenKey), tokensBefore);
  assert.equal(await world.auth.getAccessToken(), access("current"));
  assert.equal(
    world.exchanges.length,
    4,
    "one sign-in and three completed verification codes",
  );
});
