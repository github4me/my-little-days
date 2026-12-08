import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WHEN_UNLOCKED = "when-unlocked-this-device-only";
const AFTER_FIRST_UNLOCK = "after-first-unlock-this-device-only";

// Behaves like iOS for these cases: an update keeps the item's protection
// class, and a "when unlocked" item can be neither read nor deleted while the
// phone is locked (expo-secure-store ignores the failed delete).
function keychain() {
  const items = new Map();
  const store = {
    locked: false,
    items,
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: WHEN_UNLOCKED,
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: AFTER_FIRST_UNLOCK,
    getItemAsync: async (key) => {
      const item = items.get(key);
      if (!item) return null;
      if (store.locked && item.accessible === WHEN_UNLOCKED)
        throw new Error("errSecInteractionNotAllowed");
      return item.value;
    },
    setItemAsync: async (key, value, options) => {
      const item = items.get(key);
      if (item) {
        if (store.locked && item.accessible === WHEN_UNLOCKED)
          throw new Error("errSecInteractionNotAllowed");
        item.value = value;
      } else items.set(key, { value, accessible: options.keychainAccessible });
    },
    deleteItemAsync: async (key) => {
      const item = items.get(key);
      if (item && !(store.locked && item.accessible === WHEN_UNLOCKED))
        items.delete(key);
    },
  };
  return store;
}

function load(store) {
  const filename = path.join(root, "src/family/keychain.ts");
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    Promise,
    Error,
    require: (name) => {
      assert.equal(name, "expo-secure-store");
      return store;
    },
  });
  return module.exports;
}

const key = "my-little-days.family-pilot.device-session";

test("an earlier record stays readable, and the next write moves it to after-first-unlock", async () => {
  const store = keychain();
  const k = load(store);
  store.items.set(key, { value: "earlier", accessible: WHEN_UNLOCKED });
  assert.equal(await k.readItem(key), "earlier");
  store.locked = true;
  // Not moved yet: unreadable while locked, and never reported as missing.
  await assert.rejects(k.readItem(key), /errSecInteractionNotAllowed/);
  store.locked = false;
  await k.writeItem(key, "rotated");
  assert.equal(store.items.has(key), false, "earlier item deleted");
  assert.equal(
    store.items.get(k.afterFirstUnlockKey(key)).accessible,
    AFTER_FIRST_UNLOCK,
  );
  store.locked = true;
  assert.equal(await k.readItem(key), "rotated");
  await k.writeItem(key, "rotated again");
  assert.equal(await k.readItem(key), "rotated again");
});

test("a record removed while locked cannot come back from its earlier copy", async () => {
  const store = keychain();
  const k = load(store);
  store.items.set(key, { value: "earlier", accessible: WHEN_UNLOCKED });
  store.locked = true;
  await k.removeItem(key);
  assert.equal(
    store.items.has(key),
    true,
    "the earlier copy could not be deleted",
  );
  assert.equal(await k.readItem(key), null);
  store.locked = false;
  assert.equal(await k.readItem(key), null);
  await k.writeItem(key, "signed in again");
  assert.equal(store.items.has(key), false);
  assert.equal(await k.readItem(key), "signed in again");
  await k.removeItem(key);
  assert.equal(await k.readItem(key), null);
});

test("a missing record reads as missing and the removal marker cannot be stored as a value", async () => {
  const store = keychain();
  const k = load(store);
  assert.equal(await k.readItem(key), null);
  await assert.rejects(
    k.writeItem(key, "my-little-days:removed:v1"),
    /keychain_value_invalid/,
  );
});

test("a one-time move needs an unlocked phone and never replaces a newer write", async () => {
  const store = keychain();
  const k = load(store);
  store.items.set(key, { value: "earlier", accessible: WHEN_UNLOCKED });
  store.locked = true;
  await assert.rejects(k.moveEarlierItem(key), /errSecInteractionNotAllowed/);
  assert.equal(store.items.has(k.afterFirstUnlockKey(key)), false);
  store.locked = false;
  await k.moveEarlierItem(key);
  assert.equal(store.items.has(key), false);
  store.locked = true;
  assert.equal(await k.readItem(key), "earlier");
  store.locked = false;

  // Started together: the write lands after the move, never under it.
  const second = "my-little-days.family-pilot.identity";
  store.items.set(second, { value: "earlier", accessible: WHEN_UNLOCKED });
  await Promise.all([k.moveEarlierItem(second), k.writeItem(second, "newer")]);
  assert.equal(await k.readItem(second), "newer");
  await Promise.all([k.writeItem(second, "newest"), k.moveEarlierItem(second)]);
  assert.equal(await k.readItem(second), "newest");

  // A removed record stays removed.
  await k.removeItem(second);
  await k.moveEarlierItem(second);
  assert.equal(await k.readItem(second), null);
  // Nothing to move.
  await k.moveEarlierItem("my-little-days.family-pilot.signed-out");
  assert.equal(store.items.size, 2);
});

test("every family Keychain record goes through the after-first-unlock module", () => {
  for (const file of [
    "auth.native.ts",
    "familyPush.native.ts",
    "deletionReceipt.native.ts",
  ]) {
    const source = fs.readFileSync(path.join(root, "src/family", file), "utf8");
    assert.doesNotMatch(source, /expo-secure-store|SecureStore\./, file);
    assert.match(source, /from "\.\/keychain"/, file);
  }
});
