import { moveEarlierItem, readItem, removeItem, writeItem } from "./keychain";
import { familyConfig } from "./config";
import {
  parseDeletionReceipt,
  type DeletionReceipt,
} from "./deletionReceiptTypes";
export type { DeletionReceipt } from "./deletionReceiptTypes";

// Status-only receipt survives logout, without retaining identity or family data.
const key = "my-little-days.family-pilot.deletion-receipt";
let mutations: Promise<unknown> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const result = mutations.then(task);
  mutations = result.catch(() => {});
  return result;
}
export function loadDeletionReceipt(): Promise<DeletionReceipt | null> {
  return serialized(async () =>
    parseDeletionReceipt(await readItem(key), familyConfig?.apiUrl),
  );
}
export function saveDeletionReceipt(value: DeletionReceipt): Promise<void> {
  const receipt = parseDeletionReceipt(
    JSON.stringify(value),
    familyConfig?.apiUrl,
  );
  if (!receipt) return Promise.reject(new Error("invalid_deletion_receipt"));
  return serialized(() => writeItem(key, JSON.stringify(receipt)));
}
export function clearDeletionReceipt(): Promise<void> {
  return serialized(() => removeItem(key));
}

/** Moves this module's Keychain record to after-first-unlock (see keychain). */
export async function moveKeychainRecords(): Promise<void> {
  await moveEarlierItem(key);
}
