// Web and other platforms: silent family refresh is not available.
export async function loadLastBackgroundRefresh(): Promise<number | null> {
  return null;
}
export async function saveLastBackgroundRefresh(_at: number): Promise<void> {}
