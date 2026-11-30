import type { Entry } from "./domain";

// Use the same start-time semantics as Today. Include yesterday's last feed,
// ignore malformed/future dates, and export no record body to the widget.
export function widgetLastFeedAt(
  entries: Entry[],
  now = Date.now(),
): string | undefined {
  let latest = -Infinity;
  for (const entry of entries) {
    const start = Date.parse(entry.start);
    if (
      entry.type === "feed" &&
      Number.isFinite(start) &&
      start <= now &&
      start > latest
    )
      latest = start;
  }
  return Number.isFinite(latest) ? new Date(latest).toISOString() : undefined;
}

// Publish only the timing anchors needed for the Lock Screen. A running timer
// remains asleep until it is actually ended; never infer a wake-up from a feed.
export function widgetSleepTiming(
  entries: Entry[],
  now = Date.now(),
): {
  widgetLastSleepEndedAt?: string;
  widgetSleepStartedAt?: string;
} {
  let lastEnd = -Infinity;
  let runningStart = -Infinity;
  for (const entry of entries) {
    if (entry.type !== "sleep") continue;
    const start = Date.parse(entry.start);
    if (!Number.isFinite(start) || start > now) continue;
    if (!entry.end) {
      runningStart = Math.max(runningStart, start);
    } else {
      const end = Date.parse(entry.end);
      if (Number.isFinite(end) && end > start && end <= now)
        lastEnd = Math.max(lastEnd, end);
    }
  }
  return {
    ...(Number.isFinite(lastEnd)
      ? { widgetLastSleepEndedAt: new Date(lastEnd).toISOString() }
      : {}),
    ...(Number.isFinite(runningStart)
      ? { widgetSleepStartedAt: new Date(runningStart).toISOString() }
      : {}),
  };
}

// A bounded union lets the Watch add local completed sleep without double
// counting overlaps with backfilled phone records. No notes or record IDs cross.
export function watchSleepRanges(
  entries: Entry[],
  from: Date,
  to: Date,
): [number, number][] | undefined {
  const ranges = entries
    .filter((entry) => entry.type === "sleep" && entry.end)
    .map((entry): [number, number] => [
      Math.max(from.getTime(), Date.parse(entry.start)) / 1000,
      Math.min(to.getTime(), Date.parse(entry.end!)) / 1000,
    ])
    .filter(
      ([start, end]) =>
        Number.isFinite(start) && Number.isFinite(end) && end > start,
    )
    .sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push(range);
  }
  // Keep the existing 32 KiB Watch envelope bound. With pathological histories
  // sleep remains the confirmed phone total; feed/nappy local updates still work.
  return merged.length <= 512 ? merged : undefined;
}
