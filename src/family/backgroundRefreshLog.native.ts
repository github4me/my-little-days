import Storage from "expo-sqlite/kv-store";

// When a silent push last let this phone refresh the family in the background,
// shown on Today so the owner can see that background refresh works. A time
// only: no family, account or record. Stored in the app's SQLite key-value
// store, which stays readable while locked after the first unlock.
const key = "my-little-days.family-refresh.last-background";

export async function loadLastBackgroundRefresh(): Promise<number | null> {
  try {
    const value = Number(await Storage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export async function saveLastBackgroundRefresh(at: number): Promise<void> {
  try {
    await Storage.setItem(key, String(at));
  } catch {
    // A diagnostic only; never fail a refresh over it.
  }
}
