// Web and other platforms have no alternate app icons.
export async function loadDismissedSuggestions(): Promise<string[]> {
  return [];
}
export async function saveDismissedSuggestion(_entry: string): Promise<void> {}
export async function loadIconChoice(): Promise<string | null> {
  return null;
}
export async function saveIconChoice(_name: string | null): Promise<void> {}
