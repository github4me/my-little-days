import { Entry, validateEntry } from "./domain";

export const isBottleFeed = (entry: Entry) =>
  entry.feedKind === "formula" || entry.feedKind === "expressed";

// Retain an existing non-step amount exactly until the parent changes it.
export function milkAmounts(original: number): number[] {
  return [
    ...new Set([...Array.from({ length: 401 }, (_, i) => i * 5), original]),
  ]
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 2000)
    .sort((a, b) => a - b);
}

export function finishFeed(
  entry: Entry,
  stoppedAt: string,
  amount?: number,
): Entry {
  if (entry.type !== "feed" || !entry.feedRunning || entry.end)
    throw new Error("喂养计时状态无效");
  const finished = { ...entry, end: stoppedAt };
  delete finished.feedRunning;
  if (isBottleFeed(entry)) finished.amount = amount;
  else delete finished.amount;
  return validateEntry(finished);
}

// Delete only the still-running record that the confirmation actually showed.
// Re-reading current state protects a feed completed/edited while the sheet was open.
export function discardFeedEntry(
  entries: readonly Entry[],
  expected: Entry,
): Entry[] {
  const current = entries.find((entry) => entry.id === expected.id);
  if (
    !current ||
    current.type !== "feed" ||
    !current.feedRunning ||
    current.end ||
    [...new Set([...Object.keys(current), ...Object.keys(expected)])].some(
      (field) =>
        current[field as keyof Entry] !== expected[field as keyof Entry],
    )
  )
    throw new Error("record_changed");
  return entries.filter((entry) => entry.id !== expected.id);
}
