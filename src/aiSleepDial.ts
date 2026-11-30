import type { AiSleepPeriod } from "./aiSleep";
import type { SleepDialBounds } from "./sleepGuidanceTimeline";

function localHoursAfter(time: number, hours: number): number {
  const date = new Date(time);
  date.setHours(date.getHours() + hours);
  return date.getTime();
}

function validPreviousStart(start: number | undefined, now: number): boolean {
  if (start === undefined || !Number.isFinite(start) || start > now)
    return false;
  const date = new Date(start);
  return (
    date.getHours() % 4 === 0 &&
    date.getMinutes() === 0 &&
    date.getSeconds() === 0 &&
    date.getMilliseconds() === 0
  );
}

/** Select display bounds only. AI timestamps and the plan's validity are unchanged. */
export function selectAiSleepDialWindow({
  now,
  periods,
  previousStart,
}: {
  now: number;
  periods: readonly AiSleepPeriod[];
  previousStart?: number;
}): SleepDialBounds | null {
  const current = new Date(now);
  if (!Number.isFinite(current.getTime())) return null;
  let start = validPreviousStart(previousStart, now)
    ? previousStart!
    : new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate(),
        current.getHours() < 12 ? 0 : 12,
      ).getTime();
  let end = localHoursAfter(start, 12);

  if (end <= now) {
    // Jump straight to the earliest four-hour anchor containing Now, even if
    // the retained window is days old. Do not iterate through the missed days.
    const resumed = new Date(now);
    resumed.setHours(Math.floor(current.getHours() / 4) * 4 - 8, 0, 0, 0);
    start = Math.max(start, resumed.getTime());
    end = localHoursAfter(start, 12);
  }

  const intervals = periods
    .map((period) => ({
      start: Date.parse(period.sleepStart),
      end: Date.parse(period.sleepEnd),
    }))
    .filter(
      (period) =>
        Number.isFinite(period.start) &&
        Number.isFinite(period.end) &&
        period.end > period.start &&
        period.end > now,
    )
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const next = intervals.find((period) => period.start > now);
  const targetEnd = Math.max(
    now,
    next?.end ?? now,
    ...intervals
      .filter((period) => period.start <= now)
      .map((period) => period.end),
  );

  while (end < targetEnd || end <= now) {
    const advanced = localHoursAfter(start, 4);
    if (!Number.isFinite(advanced) || advanced <= start || advanced > now)
      break;
    start = advanced;
    end = localHoursAfter(start, 12);
  }
  if (!Number.isFinite(end) || start > now || end <= now) return null;
  // The earliest forward window covering the selected sleeps also retains as
  // much of their preceding settling windows as possible. A long sleep may
  // still be clipped; its original endpoints remain available to the renderer.
  return { start, end };
}
