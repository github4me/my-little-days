import type { Entry } from "./domain";
import { DAYTIME_END_HOUR, DAYTIME_START_HOUR } from "./sleepGuidance";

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

// The Lock Screen sleep card marks how long this child's sleeps usually last,
// from their own finished records only: the median of the last 14 days,
// separately for sleeps that start in the day (07:00 to 19:00 local) and at
// night. It describes what was recorded, never a recommended length, so it is
// left out until there are at least three comparable sleeps.
export const USUAL_SLEEP_DAYS = 14;
export const USUAL_SLEEP_MIN_COUNT = 3;
const USUAL_SLEEP_SHORTEST = 10;
const USUAL_SLEEP_LONGEST = 16 * 60;
export function widgetUsualSleep(
  entries: Entry[],
  now = Date.now(),
): {
  widgetUsualDaySleepMinutes?: number;
  widgetUsualNightSleepMinutes?: number;
} {
  const since = now - USUAL_SLEEP_DAYS * 24 * 60 * 60_000;
  const day: number[] = [];
  const night: number[] = [];
  for (const entry of entries) {
    if (entry.type !== "sleep" || !entry.end) continue;
    const start = Date.parse(entry.start);
    const end = Date.parse(entry.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (start < since || end > now) continue;
    const minutes = (end - start) / 60_000;
    if (minutes < USUAL_SLEEP_SHORTEST || minutes > USUAL_SLEEP_LONGEST)
      continue;
    const hour = new Date(start).getHours();
    (hour >= DAYTIME_START_HOUR && hour < DAYTIME_END_HOUR ? day : night).push(
      minutes,
    );
  }
  const usual = (values: number[]) => {
    if (values.length < USUAL_SLEEP_MIN_COUNT) return undefined;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;
    // Five-minute steps: a reference mark, not a measurement.
    return Math.max(5, Math.round(median / 5) * 5);
  };
  const dayMinutes = usual(day);
  const nightMinutes = usual(night);
  return {
    ...(dayMinutes === undefined
      ? {}
      : { widgetUsualDaySleepMinutes: dayMinutes }),
    ...(nightMinutes === undefined
      ? {}
      : { widgetUsualNightSleepMinutes: nightMinutes }),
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
