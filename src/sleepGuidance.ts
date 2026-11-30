import type { Entry } from "./domain";
import { buildSleepPrediction, type SleepPrediction } from "./sleepPrediction";
import {
  calendarDayKey,
  parseCalendarDay,
  shiftCalendarDay,
} from "./recordCalendar";

export const DAYTIME_START_HOUR = 7;
export const DAYTIME_END_HOUR = 19;
const MINUTE = 60_000;
const MIN_EVIDENCE_DAYS = 5;

export type SleepAgeReference = {
  band: "under4" | "4to6" | "6to12" | "12to36" | "36to72" | "older";
  /** AASM total sleep per 24 hours, including naps; never learned from logs. */
  totalHours: { min: number; max: number } | null;
  /** Descriptive common patterns, not required counts or prescribed lengths. */
  naps: {
    min: number;
    max: number;
    durationMinutes: { min: number | null; max: number };
  } | null;
};

export type SleepRecordedDay = {
  key: string;
  start: number;
  end: number;
  dayMinutes: number;
  /** null means no finished sleep was recorded, NOT zero sleep. */
  recordedMinutes: number | null;
  /** Original finished records touching this day; not sleep cycles or naps. */
  recordCount: number;
  /** Merged finished intervals entirely within 07:00–19:00 local time. */
  daytimeNapCount: number;
  daytimeMinutes: number;
};

export type SleepRecordedWindow = {
  days: SleepRecordedDay[];
  recordedDays: number;
  /** Mean over days with records only; coverage is not completeness. */
  meanRecordedMinutes: number | null;
  meanDaytimeNapCount: number | null;
};

export type SleepNapWindow = {
  ordinal: number;
  startEarliest: number;
  startLatest: number;
  /** Historical duration range, not a target and not clamped to age guidance. */
  durationMinMinutes: number;
  durationMaxMinutes: number;
  supportingDays: number;
};

export type SleepGuidance = {
  ageMonths: number | null;
  reference: SleepAgeReference | null;
  recent: SleepRecordedWindow;
  previous: SleepRecordedWindow;
  /** Change between recorded-day means only, not a sleep deficit or diagnosis. */
  changeMinutes: number | null;
  today: SleepRecordedDay;
  hasOngoingSleep: boolean;
  prediction: SleepPrediction;
};

type Interval = { start: number; end: number };
type FinishedRecord = Interval & { id: string };
type DayAnalysis = { day: SleepRecordedDay; naps: Interval[] };

function ageReference(months: number): SleepAgeReference {
  // AASM consensus: https://pmc.ncbi.nlm.nih.gov/articles/PMC5078711/
  // Common nap patterns (not clinical thresholds):
  // https://raisingchildren.net.au/babies/sleep/understanding-sleep/baby-sleep-2-12-months
  // https://raisingchildren.net.au/toddlers/sleep/understanding-sleep/toddler-sleep
  if (months < 4) return { band: "under4", totalHours: null, naps: null };
  if (months < 6)
    return {
      band: "4to6",
      totalHours: { min: 12, max: 16 },
      naps: { min: 2, max: 3, durationMinutes: { min: null, max: 120 } },
    };
  if (months < 12)
    return {
      band: "6to12",
      totalHours: { min: 12, max: 16 },
      naps: { min: 2, max: 3, durationMinutes: { min: 30, max: 120 } },
    };
  if (months < 36)
    return {
      band: "12to36",
      totalHours: { min: 11, max: 14 },
      naps: { min: 1, max: 1, durationMinutes: { min: 60, max: 120 } },
    };
  if (months < 72)
    return { band: "36to72", totalHours: { min: 10, max: 13 }, naps: null };
  return { band: "older", totalHours: null, naps: null };
}

function timestamp(value: string): number {
  // Stored entries require a zoned ISO timestamp. Reject Date.parse rollovers
  // and unzoned/ambiguous legacy data rather than turning them into forecasts.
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

function mergeIntervals(records: readonly Interval[]): Interval[] {
  const sorted = [...records].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  );
  const merged: Interval[] = [];
  for (const record of sorted) {
    const last = merged.at(-1);
    if (last && record.start <= last.end)
      last.end = Math.max(last.end, record.end);
    else merged.push({ start: record.start, end: record.end });
  }
  return merged;
}

function analyzeDay(
  date: Date,
  finished: readonly FinishedRecord[],
  merged: readonly Interval[],
): DayAnalysis {
  const start = shiftCalendarDay(date, 0).getTime();
  const end = shiftCalendarDay(date, 1).getTime();
  const daytimeStart = new Date(start);
  daytimeStart.setHours(DAYTIME_START_HOUR);
  const daytimeEnd = new Date(start);
  daytimeEnd.setHours(DAYTIME_END_HOUR);
  const touching = finished.filter(
    (item) => item.end > start && item.start < end,
  );
  const naps = merged.filter(
    (item) =>
      item.start >= daytimeStart.getTime() && item.end <= daytimeEnd.getTime(),
  );
  const minutes = merged.reduce(
    (total, item) =>
      total +
      Math.max(0, Math.min(end, item.end) - Math.max(start, item.start)) /
        MINUTE,
    0,
  );
  return {
    day: {
      key: calendarDayKey(date),
      start,
      end,
      dayMinutes: (end - start) / MINUTE,
      recordedMinutes: touching.length ? minutes : null,
      recordCount: new Set(touching.map((item) => item.id)).size,
      daytimeNapCount: naps.length,
      daytimeMinutes: naps.reduce(
        (total, nap) => total + (nap.end - nap.start) / MINUTE,
        0,
      ),
    },
    naps,
  };
}

function summarize(days: DayAnalysis[]): SleepRecordedWindow {
  const recorded = days.filter((item) => item.day.recordedMinutes !== null);
  return {
    days: days.map((item) => item.day),
    recordedDays: recorded.length,
    meanRecordedMinutes: recorded.length
      ? recorded.reduce((total, item) => total + item.day.recordedMinutes!, 0) /
        recorded.length
      : null,
    meanDaytimeNapCount: recorded.length
      ? recorded.reduce((total, item) => total + item.day.daytimeNapCount, 0) /
        recorded.length
      : null,
  };
}

/**
 * Recorded totals and normative age references stay separate from the automatic
 * descriptive predictor. Neither establishes log completeness or sleep need.
 */
export function buildSleepGuidance({
  entries,
  birthDate,
  now,
}: {
  entries: readonly Entry[];
  birthDate: string;
  now: Date;
}): SleepGuidance {
  const prediction = buildSleepPrediction({ entries, birthDate, now });
  if (!Number.isFinite(now.getTime())) {
    return {
      ageMonths: null,
      reference: null,
      recent: summarize([]),
      previous: summarize([]),
      changeMinutes: null,
      today: {
        key: "",
        start: 0,
        end: 0,
        dayMinutes: 0,
        recordedMinutes: null,
        recordCount: 0,
        daytimeNapCount: 0,
        daytimeMinutes: 0,
      },
      hasOngoingSleep: false,
      prediction,
    };
  }
  const finished: FinishedRecord[] = [];
  let hasOngoingSleep = false;
  for (const entry of entries) {
    if (entry.type !== "sleep") continue;
    const start = timestamp(entry.start);
    if (!Number.isFinite(start) || start > now.getTime()) continue;
    if (entry.end === undefined) {
      hasOngoingSleep = true;
      continue;
    }
    const end = timestamp(entry.end);
    if (!Number.isFinite(end) || end <= start || end > now.getTime()) continue;
    finished.push({ id: entry.id, start, end });
  }
  const merged = mergeIntervals(finished);
  const recentDays = Array.from({ length: 7 }, (_, index) =>
    analyzeDay(shiftCalendarDay(now, index - 7), finished, merged),
  );
  const previousDays = Array.from({ length: 7 }, (_, index) =>
    analyzeDay(shiftCalendarDay(now, index - 14), finished, merged),
  );
  const today = analyzeDay(now, finished, merged);
  const recent = summarize(recentDays);
  const previous = summarize(previousDays);
  const ageMonths = prediction.age?.months ?? null;
  return {
    ageMonths,
    reference: ageMonths === null ? null : ageReference(ageMonths),
    recent,
    previous,
    changeMinutes:
      recent.recordedDays >= MIN_EVIDENCE_DAYS &&
      previous.recordedDays >= MIN_EVIDENCE_DAYS
        ? recent.meanRecordedMinutes! - previous.meanRecordedMinutes!
        : null,
    today: today.day,
    hasOngoingSleep,
    prediction,
  };
}
