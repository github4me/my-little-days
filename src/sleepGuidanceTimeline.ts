import type { Entry } from "./domain";
import { parseCalendarDay, shiftCalendarDay } from "./recordCalendar";

type Interval = { start: number; end: number };
type PositionedInterval = Interval & { startRatio: number; endRatio: number };
export type SleepDialBounds = { start: number; end: number };
export type SleepTimelineWindow = {
  ordinal: number;
  startEarliest: number;
  startLatest: number;
};

export type SleepTimelineActual = PositionedInterval & {
  kind: "recorded" | "ongoing";
};

export type SleepGuidanceDial = {
  start: number;
  end: number;
  minutes: number;
  period: "am" | "pm";
  nowRatio: number;
  clockLabels: { hour: number; timestamp: number; ratio: number }[];
  /** Merged recorded intervals, not inferred physiological sleep episodes. */
  actual: (SleepTimelineActual & {
    sourceStart: number;
    sourceEnd: number | null;
  })[];
  /** Start windows only; source endpoints must never be shown as nap lengths. */
  estimatedStartWindows: (PositionedInterval & {
    ordinal: number;
    sourceStart: number;
    sourceEnd: number;
  })[];
};

export type SleepGuidanceTimeline = {
  dayStart: number;
  dayEnd: number;
  dayMinutes: number;
  nowRatio: number;
  /** Union of finished records and the elapsed portion of running sleep. */
  elapsedSleepMinutes: number;
  hasOngoingSleep: boolean;
  actual: SleepTimelineActual[];
  /** These intervals describe possible starts, never estimated nap lengths. */
  estimatedStartWindows: (PositionedInterval & { ordinal: number })[];
  clockLabels: { hour: 0 | 6 | 12 | 18; timestamp: number; ratio: number }[];
  /** Current half-day/sliding window, or the entire local calendar day. */
  dial: SleepGuidanceDial;
};

function timestamp(value: string): number {
  // Match the sleep-guidance contract: zoned ISO values with valid dates only.
  const match =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (
    !match ||
    !parseCalendarDay(match[1]) ||
    Number(match[2]) > 23 ||
    Number(match[3]) > 59 ||
    Number(match[4]) > 59
  )
    return NaN;
  return Date.parse(value);
}

function union(intervals: readonly Interval[]): Interval[] {
  const sorted = [...intervals].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  );
  const merged: Interval[] = [];
  for (const interval of sorted) {
    const previous = merged.at(-1);
    if (previous && interval.start <= previous.end)
      previous.end = Math.max(previous.end, interval.end);
    else merged.push({ ...interval });
  }
  return merged;
}

function buildDial(
  originals: readonly (Interval & { kind: "recorded" | "ongoing" })[],
  windows: readonly SleepTimelineWindow[],
  now: Date,
  bounds?: SleepDialBounds,
  fullDay = false,
): SleepGuidanceDial {
  const period = now.getHours() < 12 ? "am" : "pm";
  const firstHour = period === "am" ? 0 : 12;
  const defaultFrom = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    firstHour,
  ).getTime();
  const defaultUntil = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    firstHour + 12,
  ).getTime();
  const suppliedEnd = new Date(bounds?.start ?? NaN);
  suppliedEnd.setHours(suppliedEnd.getHours() + 12);
  const useBounds =
    bounds !== undefined &&
    Number.isFinite(bounds.start) &&
    Number.isFinite(bounds.end) &&
    bounds.start <= now.getTime() &&
    now.getTime() < bounds.end &&
    suppliedEnd.getTime() === bounds.end;
  const from = fullDay
    ? shiftCalendarDay(now, 0).getTime()
    : useBounds
      ? bounds.start
      : defaultFrom;
  const until = fullDay
    ? shiftCalendarDay(now, 1).getTime()
    : useBounds
      ? bounds.end
      : defaultUntil;
  const duration = until - from;
  const ratio = (time: number) => (time - from) / duration;
  const position = (interval: Interval): PositionedInterval => {
    const start = Math.max(from, interval.start);
    const end = Math.min(until, interval.end);
    return { start, end, startRatio: ratio(start), endRatio: ratio(end) };
  };
  // Union original ranges before clipping, retaining true source endpoints.
  // A connected range that includes a running timer has no known end; this
  // merges recorded data only and does not infer a physiological sleep episode.
  const merged: (Interval & { kind: "recorded" | "ongoing" })[] = [];
  for (const original of [...originals].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  )) {
    const last = merged.at(-1);
    if (last && original.start <= last.end) {
      last.end = Math.max(last.end, original.end);
      if (original.kind === "ongoing") last.kind = "ongoing";
    } else merged.push({ ...original });
  }
  return {
    start: from,
    end: until,
    minutes: duration / 60_000,
    period,
    nowRatio: ratio(now.getTime()),
    clockLabels: (fullDay
      ? [0, 3, 6, 9, 12, 15, 18, 21, 24]
      : [0, 3, 6, 9]
    ).map((hours) => {
      const label = fullDay
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours)
        : useBounds
          ? new Date(from)
          : new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate(),
              firstHour + hours,
            );
      if (useBounds && !fullDay) label.setHours(label.getHours() + hours);
      const timestamp = label.getTime();
      return {
        hour: fullDay
          ? hours
          : useBounds
            ? label.getHours()
            : firstHour + hours,
        timestamp,
        ratio: ratio(timestamp),
      };
    }),
    actual: merged
      .filter(
        (interval) =>
          interval.end > interval.start &&
          interval.end > from &&
          interval.start < until,
      )
      .map((interval) => ({
        ...position(interval),
        kind: interval.kind,
        sourceStart: interval.start,
        sourceEnd: interval.kind === "ongoing" ? null : interval.end,
      })),
    estimatedStartWindows: windows
      .filter(
        (window) =>
          Number.isFinite(window.startEarliest) &&
          Number.isFinite(window.startLatest) &&
          window.startLatest > window.startEarliest &&
          window.startLatest > now.getTime() &&
          window.startLatest > from &&
          window.startEarliest < until,
      )
      .map((window) => ({
        ...position({ start: window.startEarliest, end: window.startLatest }),
        ordinal: window.ordinal,
        sourceStart: window.startEarliest,
        sourceEnd: window.startLatest,
      }))
      .sort((a, b) => a.start - b.start || a.end - b.end),
  };
}

export function buildSleepGuidanceTimeline({
  entries,
  now,
  windows,
  dialBounds,
  fullDay = false,
}: {
  entries: readonly Entry[];
  now: Date;
  windows: readonly SleepTimelineWindow[];
  dialBounds?: SleepDialBounds;
  fullDay?: boolean;
}): SleepGuidanceTimeline | null {
  const nowTime = now.getTime();
  if (!Number.isFinite(nowTime)) return null;
  const dayStart = shiftCalendarDay(now, 0).getTime();
  const dayEnd = shiftCalendarDay(now, 1).getTime();
  const dayDuration = dayEnd - dayStart;
  if (!Number.isFinite(dayDuration) || dayDuration <= 0) return null;
  const ratio = (time: number) => (time - dayStart) / dayDuration;
  const position = (interval: Interval): PositionedInterval => ({
    ...interval,
    startRatio: ratio(interval.start),
    endRatio: ratio(interval.end),
  });

  const finished: Interval[] = [];
  const originals: (Interval & { kind: "recorded" | "ongoing" })[] = [];
  let ongoingStart: number | null = null;
  for (const entry of entries) {
    if (entry.type !== "sleep") continue;
    const start = timestamp(entry.start);
    if (!Number.isFinite(start) || start > nowTime) continue;
    if (entry.end === undefined) {
      originals.push({ start, end: nowTime, kind: "ongoing" });
      // Every running record ends at now. Their union is the earliest start.
      ongoingStart = Math.min(
        ongoingStart ?? nowTime,
        Math.max(start, dayStart),
      );
      continue;
    }
    const end = timestamp(entry.end);
    if (!Number.isFinite(end) || end <= start || end > nowTime) continue;
    originals.push({ start, end, kind: "recorded" });
    if (end <= dayStart) continue;
    finished.push({ start: Math.max(start, dayStart), end });
  }

  const actual: SleepTimelineActual[] = [];
  for (const interval of union(finished)) {
    // Give elapsed running sleep its own visual state without counting overlap.
    const end = Math.min(interval.end, ongoingStart ?? nowTime);
    if (end > interval.start)
      actual.push({
        ...position({ start: interval.start, end }),
        kind: "recorded",
      });
  }
  if (ongoingStart !== null && ongoingStart < nowTime)
    actual.push({
      ...position({ start: ongoingStart, end: nowTime }),
      kind: "ongoing",
    });

  const estimatedStartWindows = windows
    .filter(
      (window) =>
        Number.isFinite(window.startEarliest) &&
        Number.isFinite(window.startLatest) &&
        window.startLatest > nowTime &&
        window.startLatest > window.startEarliest &&
        window.startEarliest < dayEnd &&
        window.startLatest > dayStart,
    )
    .map((window) => ({
      ...position({
        start: Math.max(dayStart, window.startEarliest),
        end: Math.min(dayEnd, window.startLatest),
      }),
      ordinal: window.ordinal,
    }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const clockLabels = ([0, 6, 12, 18] as const).map((hour) => {
    const labelTime = new Date(dayStart);
    labelTime.setHours(hour, 0, 0, 0);
    const time = labelTime.getTime();
    return { hour, timestamp: time, ratio: ratio(time) };
  });
  return {
    dayStart,
    dayEnd,
    dayMinutes: dayDuration / 60_000,
    nowRatio: ratio(nowTime),
    elapsedSleepMinutes: actual.reduce(
      (total, interval) => total + (interval.end - interval.start) / 60_000,
      0,
    ),
    hasOngoingSleep: ongoingStart !== null,
    actual,
    estimatedStartWindows,
    clockLabels,
    dial: buildDial(originals, windows, now, dialBounds, fullDay),
  };
}

/** Clockwise SVG arc, with local midnight at the top of the ring. */
export function sleepTimelineArcPath({
  centerX,
  centerY,
  radius,
  startRatio,
  endRatio,
}: {
  centerX: number;
  centerY: number;
  radius: number;
  startRatio: number;
  endRatio: number;
}): string {
  if (
    ![centerX, centerY, radius, startRatio, endRatio].every(Number.isFinite) ||
    radius <= 0
  )
    return "";
  const start = Math.max(0, Math.min(1, startRatio));
  const end = Math.max(0, Math.min(1, endRatio));
  if (end <= start) return "";
  const point = (position: number): [number, number] => {
    const angle = position * Math.PI * 2 - Math.PI / 2;
    return [
      centerX + radius * Math.cos(angle),
      centerY + radius * Math.sin(angle),
    ];
  };
  const from = point(start);
  const to = point(end);
  const middle = point((start + end) / 2);
  if (![...from, ...to, ...middle].every(Number.isFinite)) return "";
  const format = (coordinates: [number, number]) =>
    coordinates.map((value) => Number(value.toFixed(6))).join(" ");
  if (end - start === 1)
    return `M ${format(from)} A ${radius} ${radius} 0 0 1 ${format(middle)} A ${radius} ${radius} 0 0 1 ${format(to)}`;
  return `M ${format(from)} A ${radius} ${radius} 0 ${end - start > 0.5 ? 1 : 0} 1 ${format(to)}`;
}
