import * as SecureStore from "expo-secure-store";

// Family sign-in, push registration and deletion records, readable after the
// first unlock since the phone started, so a silent family refresh can sign in
// while the phone is locked. Still this device only: never synced or restored
// from a backup to another phone. Owner decision, 8 December 2026.
//
// iOS keeps an item's protection class when its value is updated, so existing
// items cannot be changed in place. Each record therefore gets a new item under
// a new name. The earlier "when unlocked" item is read only while the new one
// does not exist yet, and every write or removal settles the new item first:
// a removal stores a marker, so an earlier item that could not be deleted
// (for example while locked) can never bring a removed record back.
const current = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};
const earlier = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
// Printable and never valid JSON or a stored binding.
const removed = "my-little-days:removed:v1";
export const afterFirstUnlockKey = (key: string) => `${key}.after-first-unlock`;

// Writes, removals and moves of one record run one at a time, so a move can
// never put back an earlier value over a newer write.
const queues = new Map<string, Promise<unknown>>();
function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
  const next = (queues.get(key) ?? Promise.resolve()).then(work, work);
  queues.set(
    key,
    next.catch(() => {}),
  );
  return next;
}

async function discardEarlier(key: string) {
  try {
    await SecureStore.deleteItemAsync(key, earlier);
  } catch {
    // Unreachable from now on; deleted again on a later write.
  }
}

// Throws when the Keychain cannot be read, exactly as before: an unreadable
// record must never look like a missing one.
export async function readItem(key: string): Promise<string | null> {
  const value = await SecureStore.getItemAsync(
    afterFirstUnlockKey(key),
    current,
  );
  if (value === removed) return null;
  if (value !== null) return value;
  return SecureStore.getItemAsync(key, earlier);
}

export async function writeItem(key: string, value: string): Promise<void> {
  if (value === removed) throw new Error("keychain_value_invalid");
  return serial(key, async () => {
    await SecureStore.setItemAsync(afterFirstUnlockKey(key), value, current);
    await discardEarlier(key);
  });
}

export async function removeItem(key: string): Promise<void> {
  return serial(key, async () => {
    await SecureStore.setItemAsync(afterFirstUnlockKey(key), removed, current);
    await discardEarlier(key);
  });
}

// Moves a record that has not been written since this change, so it is
// readable while locked without waiting for its next write. Run while the app
// is open (the phone is unlocked); throws, and changes nothing, otherwise.
export async function moveEarlierItem(key: string): Promise<void> {
  return serial(key, async () => {
    const moved = await SecureStore.getItemAsync(
      afterFirstUnlockKey(key),
      current,
    );
    if (moved === null) {
      const value = await SecureStore.getItemAsync(key, earlier);
      if (value === null) return;
      await SecureStore.setItemAsync(afterFirstUnlockKey(key), value, current);
    }
    await discardEarlier(key);
  });
}
