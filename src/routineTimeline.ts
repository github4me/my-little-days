import type { Entry } from "./domain";
import {
  calendarDayKey,
  parseCalendarDay,
  shiftCalendarDay,
} from "./recordCalendar";

export type RoutineSleepSegment = {
  /** Stable for this record/day/offset slice, including while a timer advances. */
  id: string;
  entry: Entry;
  /** Actual elapsed minutes from this local day's midnight. */
  startMinute: number;
  endMinute: number;
  /** Local clock position on a shared 00:00–24:00 axis. */
  clockStartMinute: number;
  clockEndMinute: number;
  durationMinutes: number;
  /** The original sleep continues beyond this day or offset-transition slice. */
  continuesBefore: boolean;
  continuesAfter: boolean;
  running: boolean;
  lane: number;
  laneCount: number;
};

export type RoutineFeedPoint = {
  id: string;
  entry: Entry;
  minute: number;
  clockMinute: number;
};

export type RoutineDay = {
  key: string;
  date: Date;
  /** Epoch milliseconds at local midnight and the following local midnight. */
  start: number;
  end: number;
  /** Actual day length, including 23/25-hour clock-change days. */
  dayMinutes: number;
  /** Union of actual sleep intervals; overlapping records count only once. */
  sleepMinutes: number;
  sleeps: RoutineSleepSegment[];
  feeds: RoutineFeedPoint[];
};

/**
 * Selected-day details show the newest original record first. Keep the chart's
 * clock-ordered geometry untouched and show sleeps split by DST only once.
 */
export function routineDayEntries(day: RoutineDay): Entry[] {
  return [
    ...new Map(
      [...day.sleeps, ...day.feeds].map((item) => [item.entry.id, item.entry]),
    ).values(),
  ].sort(
    (a, b) =>
      Date.parse(b.start) - Date.parse(a.start) || a.id.localeCompare(b.id),
  );
}

const MINUTE = 60_000;
const clockMinute = (timestamp: number) => {
  const date = new Date(timestamp);
  return (
    date.getHours() * 60 +
    date.getMinutes() +
    date.getSeconds() / 60 +
    date.getMilliseconds() / MINUTE
  );
};

function timestamp(value: string): number {
  if (typeof value !== "string") return NaN;
  // Date.parse normalizes impossible ISO dates such as February 30. Preserve
  // best-effort legacy parsing, but do not let those dates move into another day.
  if (/^\d{4}-\d{2}-\d{2}/.test(value) && !parseCalendarDay(value.slice(0, 10)))
    return NaN;
  const time = /^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (
    time &&
    (Number(time[1]) > 23 || Number(time[2]) > 59 || Number(time[3] ?? 0) > 59)
  )
    return NaN;
  return Date.parse(value);
}

/** Find clock changes so a slice never bridges a skipped or repeated hour. */
function clockChanges(start: number, end: number): number[] {
  const changes: number[] = [];
  for (let cursor = start; cursor < end;) {
    const next = Math.min(end, cursor + 60 * MINUTE);
    const offset = new Date(cursor).getTimezoneOffset();
    if (new Date(next).getTimezoneOffset() !== offset) {
      let low = cursor;
      let high = next;
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (new Date(middle).getTimezoneOffset() === offset) low = middle;
        else high = middle;
      }
      if (high < end) changes.push(high);
    }
    cursor = next;
  }
  return changes;
}

function assignLanes<T extends { lane: number; laneCount: number }>(
  items: T[],
  start: (item: T) => number,
  end: (item: T) => number,
) {
  let cluster: T[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;
  const finishCluster = () => {
    for (const item of cluster) item.laneCount = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };
  for (const item of items) {
    if (start(item) >= clusterEnd) finishCluster();
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start(item));
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = end(item);
    item.lane = lane;
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, end(item));
  }
  finishCluster();
}

/**
 * Seven ascending local calendar days ending at endDate (never after today).
 * Caller owns paging. Positions preserve clock time; horizontal lanes resolve
 * overlapping sleeps. Feed markers cover bottle feeds and breastfeeding alike.
 */
export function buildRoutineTimeline(
  entries: readonly Entry[],
  endDate: Date,
  now: number,
): RoutineDay[] {
  if (
    !Number.isFinite(endDate.getTime()) ||
    !Number.isFinite(new Date(now).getTime())
  )
    return [];
  const lastDate = shiftCalendarDay(
    new Date(Math.min(endDate.getTime(), now)),
    0,
  );
  const records = entries.flatMap((entry) => {
    if (entry.type !== "sleep" && entry.type !== "feed") return [];
    const start = timestamp(entry.start);
    const running = entry.type === "sleep" && !entry.end;
    const finish = entry.end ? timestamp(entry.end) : running ? now : start;
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(finish) ||
      start > now ||
      finish < start
    )
      return [];
    return [{ entry, start, end: Math.min(finish, now), running }];
  });

  return Array.from({ length: 7 }, (_, index): RoutineDay => {
    const date = shiftCalendarDay(lastDate, index - 6);
    const key = calendarDayKey(date);
    const start = date.getTime();
    const end = shiftCalendarDay(date, 1).getTime();
    const changes = clockChanges(start, end);
    const intervals: { start: number; end: number }[] = [];
    const sleeps: RoutineSleepSegment[] = [];
    const feeds: RoutineFeedPoint[] = [];
    for (const record of records) {
      if (record.entry.type === "feed") {
        if (record.start >= start && record.start < end)
          feeds.push({
            id: record.entry.id,
            entry: record.entry,
            minute: (record.start - start) / MINUTE,
            clockMinute: clockMinute(record.start),
          });
        continue;
      }
      const from = Math.max(start, record.start);
      const until = Math.min(end, record.end);
      if (from >= until) continue;
      intervals.push({ start: from, end: until });
      const boundaries = [
        from,
        ...changes.filter((change) => change > from && change < until),
        until,
      ];
      for (let piece = 0; piece < boundaries.length - 1; piece++) {
        const pieceStart = boundaries[piece];
        const pieceEnd = boundaries[piece + 1];
        const durationMinutes = (pieceEnd - pieceStart) / MINUTE;
        const clockStartMinute = clockMinute(pieceStart);
        sleeps.push({
          id: `${record.entry.id}:${key}:${pieceStart}`,
          entry: record.entry,
          startMinute: (pieceStart - start) / MINUTE,
          endMinute: (pieceEnd - start) / MINUTE,
          clockStartMinute,
          // Extrapolate using this slice's offset: at a transition the clock at
          // pieceEnd already belongs to the next offset, and midnight reads 0.
          clockEndMinute: Math.min(1440, clockStartMinute + durationMinutes),
          durationMinutes,
          continuesBefore: record.start < pieceStart,
          continuesAfter: record.end > pieceEnd,
          running: record.running,
          lane: 0,
          laneCount: 1,
        });
      }
    }

    intervals.sort((a, b) => a.start - b.start || a.end - b.end);
    let sleepMilliseconds = 0;
    let previousEnd = -Infinity;
    for (const interval of intervals) {
      sleepMilliseconds += Math.max(
        0,
        interval.end - Math.max(interval.start, previousEnd),
      );
      previousEnd = Math.max(previousEnd, interval.end);
    }
    sleeps.sort(
      (a, b) =>
        a.clockStartMinute - b.clockStartMinute ||
        b.clockEndMinute - a.clockEndMinute ||
        a.id.localeCompare(b.id),
    );
    assignLanes(
      sleeps,
      (item) => item.clockStartMinute,
      (item) => item.clockEndMinute,
    );
    feeds.sort(
      (a, b) => a.clockMinute - b.clockMinute || a.id.localeCompare(b.id),
    );
    return {
      key,
      date,
      start,
      end,
      dayMinutes: (end - start) / MINUTE,
      sleepMinutes: sleepMilliseconds / MINUTE,
      sleeps,
      feeds,
    };
  });
}
