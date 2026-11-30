import type { Entry } from "./domain";
import {
  calendarDayKey,
  parseCalendarDay,
  shiftCalendarDay,
} from "./recordCalendar";

type Range = { min: number; max: number };
type TimeWindow = { startEarliest: number; startLatest: number };
type Period = "morning" | "afternoon" | "evening";
type Interval = { start: number; end: number };
type Sample = { minutes: number; day: string; weight: number; period: Period };

export type SleepPrediction = {
  age: { days: number; months: number; remainingDays: number } | null;
  ageWakeRange: Range | null;
  state: "awake" | "sleeping" | "unknown";
  lastWake: number | null;
  awakeMinutes: number | null;
  lastFeed: number | null;
  minutesSinceFeed: number | null;
  history: {
    days: number;
    samples: number;
    meanMinutes: number | null;
    range: Range | null;
    period: Period | "all";
    feedToSleep: (Range & { days: number }) | null;
  };
  wakeRange: Range | null;
  source: "personalAndAge" | "personal" | "ageOnly" | "none";
  reason:
    | "available"
    | "inWindow"
    | "windowPassed"
    | "sleeping"
    | "unknownWake"
    | "insufficientData"
    | "irregularHistory"
    | "invalidNow";
  next: TimeWindow | null;
  later: TimeWindow | null;
  bedtime: (TimeWindow & { supportingDays: number }) | null;
};

const MINUTE = 60_000;
const DAY = 86_400_000;
const MIN_DAYS = 3;
const clockMinutes = (time: number) => {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
};
const periodOf = (time: number): Period => {
  const hour = new Date(time).getHours();
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
};
const dayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;

/** Calendar age, not elapsed 24-hour blocks or a 30-day month approximation. */
export function exactSleepAge(
  birthDate: string,
  now: Date,
): SleepPrediction["age"] {
  const birth = parseCalendarDay(birthDate);
  if (
    !birth ||
    !Number.isFinite(now.getTime()) ||
    dayNumber(birth) > dayNumber(now)
  )
    return null;
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    now.getMonth() -
    birth.getMonth();
  const anniversary = (offset: number) => {
    const first = new Date(birth.getFullYear(), birth.getMonth() + offset, 1);
    return new Date(
      first.getFullYear(),
      first.getMonth(),
      Math.min(
        birth.getDate(),
        new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
      ),
    );
  };
  if (dayNumber(anniversary(months)) > dayNumber(now)) months--;
  return {
    days: dayNumber(now) - dayNumber(birth),
    months,
    remainingDays: dayNumber(now) - dayNumber(anniversary(months)),
  };
}

/** Rough age reference, not a validated predictor or a required wake duration.
 * https://health.clevelandclinic.org/wake-windows-by-age
 * The article's overlapping labels are mapped to completed calendar months.
 * No unsupported separate 1–2 versus 2–3 month standard is invented.
 */
export function sleepAgeWakeRange(months: number): Range | null {
  if (!Number.isInteger(months) || months < 0) return null;
  if (months < 1) return { min: 30, max: 60 };
  if (months < 3) return { min: 60, max: 120 };
  if (months < 5) return { min: 75, max: 150 };
  if (months < 7) return { min: 120, max: 240 };
  if (months < 10) return { min: 150, max: 270 };
  if (months < 12) return { min: 180, max: 360 };
  return null;
}

function timestamp(value: string): number {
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

function mergeIntervals(intervals: Interval[]): Interval[] {
  const result: Interval[] = [];
  for (const interval of [...intervals].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  )) {
    const previous = result.at(-1);
    if (previous && interval.start <= previous.end)
      previous.end = Math.max(previous.end, interval.end);
    else result.push({ ...interval });
  }
  return result;
}
const distinctDays = (samples: readonly Sample[]) =>
  new Set(samples.map((sample) => sample.day)).size;
function quantile(samples: readonly Sample[], fraction: number): number {
  const sorted = [...samples].sort((a, b) => a.minutes - b.minutes);
  const target =
    sorted.reduce((sum, sample) => sum + sample.weight, 0) * fraction;
  let accumulated = 0;
  for (const sample of sorted) {
    accumulated += sample.weight;
    if (accumulated >= target) return sample.minutes;
  }
  return sorted.at(-1)!.minutes;
}
const mean = (samples: readonly Sample[]) =>
  samples.reduce((sum, sample) => sum + sample.minutes * sample.weight, 0) /
  samples.reduce((sum, sample) => sum + sample.weight, 0);
const atMinute = (now: Date, minute: number) =>
  new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    minute,
  ).getTime();

function personalRange(center: number, halfWidth: number): Range {
  let min = Math.max(10, Math.floor((center - halfWidth) / 5) * 5);
  let max = Math.min(360, Math.ceil((center + halfWidth) / 5) * 5);
  if (max - min < 30) {
    if (min === 10) max = min + 30;
    else min = max - 30;
  }
  return { min, max };
}

/** Local product heuristics, not clinically validated recommendations.
 * Five completed days; weights 1..5 toward recent days; >=3 distinct days.
 * Gaps 10..360 min, same local day, wake >=05:00 and next start <=23:00
 * filter likely night waking/missing records, but cannot prove completeness.
 * IQR >90 min suppresses personalized precision. Personal age blending is 20%
 * of the age midpoint difference, capped at 15 min; feeds never shift it.
 */
export function buildSleepPrediction({
  entries,
  birthDate,
  now,
}: {
  entries: readonly Entry[];
  birthDate: string;
  now: Date;
}): SleepPrediction {
  const nowTime = now.getTime();
  const age = exactSleepAge(birthDate, now);
  const birthStart = age ? parseCalendarDay(birthDate)!.getTime() : null;
  const ageWakeRange = age ? sleepAgeWakeRange(age.months) : null;
  const result: SleepPrediction = {
    age,
    ageWakeRange,
    state: "unknown",
    lastWake: null,
    awakeMinutes: null,
    lastFeed: null,
    minutesSinceFeed: null,
    history: {
      days: 0,
      samples: 0,
      meanMinutes: null,
      range: null,
      period: "all",
      feedToSleep: null,
    },
    wakeRange: null,
    source: "none",
    reason: "invalidNow",
    next: null,
    later: null,
    bedtime: null,
  };
  if (!Number.isFinite(nowTime)) return result;
  const finished: Interval[] = [];
  const feeds: number[] = [];
  const associationFeeds: Interval[] = [];
  let ongoing = false;
  for (const entry of entries) {
    const start = timestamp(entry.start);
    if (
      !Number.isFinite(start) ||
      start > nowTime ||
      (birthStart !== null && start < birthStart)
    )
      continue;
    if (entry.type === "feed") {
      feeds.push(start);
      const end = entry.end === undefined ? start : timestamp(entry.end);
      if (
        !entry.feedRunning &&
        Number.isFinite(end) &&
        end >= start &&
        end <= nowTime
      )
        associationFeeds.push({ start, end });
      continue;
    }
    if (entry.type !== "sleep") continue;
    if (entry.end === undefined) {
      ongoing = true;
      continue;
    }
    const end = timestamp(entry.end);
    if (!Number.isFinite(end) || end <= start || end > nowTime) continue;
    finished.push({ start, end });
  }
  const intervals = mergeIntervals(finished);
  const uniqueFeeds = [...new Set(feeds)].sort((a, b) => a - b);
  result.lastFeed = uniqueFeeds.at(-1) ?? null;
  result.minutesSinceFeed =
    result.lastFeed === null ? null : (nowTime - result.lastFeed) / MINUTE;
  result.lastWake = intervals.at(-1)?.end ?? null;
  const freshWake =
    result.lastWake !== null && nowTime - result.lastWake <= DAY;
  result.state = ongoing ? "sleeping" : freshWake ? "awake" : "unknown";
  result.awakeMinutes =
    result.state === "awake" ? (nowTime - result.lastWake!) / MINUTE : null;

  const days = new Map(
    Array.from({ length: 5 }, (_, index) => [
      calendarDayKey(shiftCalendarDay(now, index - 5)),
      index + 1,
    ]),
  );
  const samples: Sample[] = [];
  const feedingSamples: Sample[] = [];
  for (let index = 1; index < intervals.length; index++) {
    const wake = intervals[index - 1].end;
    const next = intervals[index].start;
    const day = calendarDayKey(new Date(wake));
    const weight = days.get(day);
    const minutes = (next - wake) / MINUTE;
    if (
      !weight ||
      calendarDayKey(new Date(next)) !== day ||
      clockMinutes(wake) < 300 ||
      clockMinutes(next) > 1380 ||
      minutes < 10 ||
      minutes > 360
    )
      continue;
    const sample = { minutes, day, weight, period: periodOf(wake) };
    samples.push(sample);
    // A single point feed in the known awake gap is an unambiguous descriptive
    // association. Multiple feeds, feeds during sleep and running durations do
    // not become a causal "feed then sleep" adjustment.
    const gapFeeds = uniqueFeeds.filter((feed) => feed >= wake && feed < next);
    const candidates =
      gapFeeds.length === 1
        ? associationFeeds.filter(
            (feed) => feed.start === gapFeeds[0] && feed.end < next,
          )
        : [];
    const completedFeed =
      candidates.length > 0 &&
      candidates.length ===
        feeds.filter((feed) => feed === gapFeeds[0]).length &&
      new Set(candidates.map((feed) => feed.end)).size === 1
        ? candidates[0]
        : undefined;
    if (completedFeed)
      feedingSamples.push({
        ...sample,
        minutes: (next - completedFeed.end) / MINUTE,
      });
  }
  const currentPeriod = periodOf(
    result.state === "awake" ? result.lastWake! : nowTime,
  );
  const matching = samples.filter((sample) => sample.period === currentPeriod);
  const selected = distinctDays(matching) >= MIN_DAYS ? matching : samples;
  result.history.days = distinctDays(selected);
  result.history.samples = selected.length;
  result.history.period = selected === matching ? currentPeriod : "all";
  if (selected.length) result.history.meanMinutes = mean(selected);
  if (distinctDays(feedingSamples) >= MIN_DAYS)
    result.history.feedToSleep = {
      min: Math.floor(quantile(feedingSamples, 0.25)),
      max: Math.ceil(quantile(feedingSamples, 0.75)),
      days: distinctDays(feedingSamples),
    };

  let irregular = false;
  if (result.history.days >= MIN_DAYS) {
    const spread = quantile(selected, 0.75) - quantile(selected, 0.25);
    irregular = spread > 90;
    if (!irregular) {
      const center = result.history.meanMinutes!;
      const halfWidth = Math.max(15, spread / 2);
      result.history.range = personalRange(center, halfWidth);
      const shift = ageWakeRange
        ? Math.max(
            -15,
            Math.min(
              15,
              ((ageWakeRange.min + ageWakeRange.max) / 2 - center) * 0.2,
            ),
          )
        : 0;
      result.wakeRange = personalRange(center + shift, halfWidth);
      result.source = ageWakeRange ? "personalAndAge" : "personal";
    }
  } else if (ageWakeRange) {
    result.wakeRange = { ...ageWakeRange };
    result.source = "ageOnly";
  }

  // Bedtime means the first substantial evening sleep seen in a recorded night,
  // not a guaranteed night onset. At least three distinct consistent nights.
  const nights = new Map<string, Sample>();
  for (const interval of intervals) {
    const day = calendarDayKey(new Date(interval.start));
    const weight = days.get(day);
    const startMinute = clockMinutes(interval.start);
    const eveningEnd = new Date(interval.start);
    eveningEnd.setHours(20, 0, 0, 0);
    if (
      !weight ||
      startMinute < 960 ||
      interval.end <= eveningEnd.getTime() ||
      interval.end - interval.start < 120 * MINUTE ||
      nights.has(day)
    )
      continue;
    nights.set(day, { minutes: startMinute, day, weight, period: "evening" });
  }
  const nightSamples = [...nights.values()];
  if (nightSamples.length >= MIN_DAYS) {
    const lower = quantile(nightSamples, 0.25);
    const upper = quantile(nightSamples, 0.75);
    if (upper - lower <= 90) {
      const middle = (lower + upper) / 2;
      const half = Math.max(15, (upper - lower) / 2);
      result.bedtime = {
        startEarliest: atMinute(
          now,
          Math.max(960, Math.floor((middle - half) / 5) * 5),
        ),
        startLatest: atMinute(
          now,
          Math.min(1440, Math.ceil((middle + half) / 5) * 5),
        ),
        supportingDays: nightSamples.length,
      };
    }
  }
  if (ongoing) result.reason = "sleeping";
  else if (!freshWake) result.reason = "unknownWake";
  else if (irregular) result.reason = "irregularHistory";
  else if (!result.wakeRange) result.reason = "insufficientData";
  else {
    result.next = {
      startEarliest: result.lastWake! + result.wakeRange.min * MINUTE,
      startLatest: result.lastWake! + result.wakeRange.max * MINUTE,
    };
    result.reason =
      nowTime < result.next.startEarliest
        ? "available"
        : nowTime <= result.next.startLatest
          ? "inWindow"
          : "windowPassed";
    if (result.history.range) {
      const lower = Math.max(
        result.wakeRange.max,
        Math.floor(quantile(selected, 0.75) / 5) * 5,
      );
      const upper = Math.ceil(quantile(selected, 0.9) / 5) * 5;
      if (upper - lower >= 15)
        result.later = {
          startEarliest: result.lastWake! + lower * MINUTE,
          startLatest: result.lastWake! + upper * MINUTE,
        };
    }
  }
  return result;
}
