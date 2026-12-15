import Storage from "expo-sqlite/kv-store";

// Which holiday icon suggestions the person answered "Not now" (icon and year
// only), in the app's SQLite key-value store.
const key = "my-little-days.seasonal-icon.dismissed";

export async function loadDismissedSuggestions(): Promise<string[]> {
  try {
    const value = JSON.parse((await Storage.getItem(key)) ?? "[]");
    return Array.isArray(value)
      ? value.filter((item) => typeof item === "string").slice(-20)
      : [];
  } catch {
    return [];
  }
}

export async function saveDismissedSuggestion(entry: string): Promise<void> {
  const current = await loadDismissedSuggestions();
  if (current.includes(entry)) return;
  await Storage.setItem(key, JSON.stringify([...current, entry].slice(-20)));
}
