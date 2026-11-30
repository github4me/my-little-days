import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import { buildSleepGuidance } from "./sleepGuidance";

process.env.TZ = "Australia/Melbourne";

const moment = (day: number, hour = 0, minute = 0) =>
  new Date(2026, 9, day, hour, minute);
const sleep = (id: string, start: Date, end?: Date): Entry => ({
  id,
  type: "sleep",
  start: start.toISOString(),
  ...(end ? { end: end.toISOString() } : {}),
  note: "",
});
const naps = (
  day: number,
  starts = [9 * 60, 13 * 60],
  durations = [60, 90],
): Entry[] =>
  starts.map((start, index) =>
    sleep(
      `${day}-${index}`,
      moment(day, 0, start),
      moment(day, 0, start + (durations[index] ?? 60)),
    ),
  );
const history = () =>
  Array.from({ length: 7 }, (_, index) => naps(13 + index)).flat();
const build = (
  entries: Entry[] = history(),
  now = moment(20, 7, 30),
  birthDate = "2026-02-20",
) => buildSleepGuidance({ entries, now, birthDate });

test("age references use completed calendar months at 4, 6, 12, 36 and 72 month boundaries", () => {
  const cases = [
    ["2026-06-21", 3, "under4", null, null],
    [
      "2026-06-20",
      4,
      "4to6",
      { min: 12, max: 16 },
      { min: 2, max: 3, durationMinutes: { min: null, max: 120 } },
    ],
    [
      "2026-04-21",
      5,
      "4to6",
      { min: 12, max: 16 },
      { min: 2, max: 3, durationMinutes: { min: null, max: 120 } },
    ],
    [
      "2026-04-20",
      6,
      "6to12",
      { min: 12, max: 16 },
      { min: 2, max: 3, durationMinutes: { min: 30, max: 120 } },
    ],
    [
      "2025-10-21",
      11,
      "6to12",
      { min: 12, max: 16 },
      { min: 2, max: 3, durationMinutes: { min: 30, max: 120 } },
    ],
    [
      "2025-10-20",
      12,
      "12to36",
      { min: 11, max: 14 },
      { min: 1, max: 1, durationMinutes: { min: 60, max: 120 } },
    ],
    [
      "2023-10-21",
      35,
      "12to36",
      { min: 11, max: 14 },
      { min: 1, max: 1, durationMinutes: { min: 60, max: 120 } },
    ],
    ["2023-10-20", 36, "36to72", { min: 10, max: 13 }, null],
    ["2020-10-21", 71, "36to72", { min: 10, max: 13 }, null],
    ["2020-10-20", 72, "older", null, null],
  ] as const;
  for (const [birthDate, months, band, totalHours, expectedNaps] of cases) {
    const result = build([], undefined, birthDate);
    assert.equal(result.ageMonths, months, birthDate);
    assert.deepEqual(
      result.reference,
      { band, totalHours, naps: expectedNaps },
      birthDate,
    );
    assert.equal(result.prediction.next, null);
  }
});

test("age calculation handles month-end and leap-day anniversaries without 30-day approximations", () => {
  for (const [birth, now, months] of [
    ["2026-01-31", new Date(2026, 1, 27, 12), 0],
    ["2026-01-31", new Date(2026, 1, 28, 12), 1],
    ["2024-02-29", new Date(2025, 1, 28, 12), 12],
  ] as const)
    assert.equal(build([], now, birth).ageMonths, months);
});

test("age reference ranges never adapt to unusually short or long recorded naps", () => {
  const short = build(
    Array.from({ length: 7 }, (_, i) => naps(i + 13, [540], [10])).flat(),
  );
  const long = build(
    Array.from({ length: 7 }, (_, i) => naps(i + 13, [540], [180])).flat(),
  );
  assert.deepEqual(short.reference, long.reference);
  assert.deepEqual(short.reference?.totalHours, { min: 12, max: 16 });
  assert.deepEqual(short.reference?.naps?.durationMinutes, {
    min: 30,
    max: 120,
  });
  assert.equal(short.recent.meanRecordedMinutes, 10);
  assert.equal(long.recent.meanRecordedMinutes, 180);
});

test("recent and previous windows contain completed local calendar days and exclude today", () => {
  const entries = [
    ...history(),
    ...naps(20, [360], [30]),
    ...naps(6, [540], [90]),
  ];
  const result = build(entries);
  assert.deepEqual(
    result.recent.days.map((day) => day.key),
    [
      "2026-10-13",
      "2026-10-14",
      "2026-10-15",
      "2026-10-16",
      "2026-10-17",
      "2026-10-18",
      "2026-10-19",
    ],
  );
  assert.equal(result.previous.days[0].key, "2026-10-06");
  assert.equal(result.previous.days.at(-1)?.key, "2026-10-12");
  assert.equal(result.recent.meanRecordedMinutes, 150);
  assert.equal(result.today.recordedMinutes, 30);
  assert.equal(result.today.daytimeNapCount, 0);
});

test("missing days remain null and do not dilute recorded-day means or create trend claims", () => {
  const result = build([sleep("only", moment(19, 9), moment(19, 10))]);
  assert.equal(result.recent.recordedDays, 1);
  assert.equal(result.recent.meanRecordedMinutes, 60);
  assert.equal(result.recent.meanDaytimeNapCount, 1);
  assert.deepEqual(
    result.recent.days.map((day) => day.recordedMinutes),
    [null, null, null, null, null, null, 60],
  );
  assert.equal(result.previous.meanRecordedMinutes, null);
  assert.equal(result.changeMinutes, null);
  assert.equal(build([]).recent.meanRecordedMinutes, null);
});

test("recorded-duration changes require at least five recorded days in both windows", () => {
  const recent = Array.from({ length: 5 }, (_, i) =>
    naps(15 + i, [540], [90]),
  ).flat();
  const previous = Array.from({ length: 5 }, (_, i) =>
    naps(8 + i, [540], [60]),
  ).flat();
  const enough = build([...recent, ...previous]);
  assert.equal(enough.changeMinutes, 30);
  assert.equal(enough.recent.recordedDays, 5);
  assert.equal(enough.previous.recordedDays, 5);
  assert.equal(build([...recent.slice(1), ...previous]).changeMinutes, null);
  assert.equal(build([...recent, ...previous.slice(1)]).changeMinutes, null);
});

test("overlapping and touching finished intervals merge duration and naps without relabelling record counts", () => {
  const entries = [
    sleep("a", moment(19, 9), moment(19, 9, 30)),
    sleep("b", moment(19, 9, 30), moment(19, 10)),
    sleep("nested", moment(19, 9, 10), moment(19, 9, 20)),
  ];
  const day = build(entries).recent.days.at(-1)!;
  assert.equal(day.recordedMinutes, 60);
  assert.equal(day.recordCount, 3);
  assert.equal(day.daytimeNapCount, 1);
  assert.equal(day.daytimeMinutes, 60);
  assert.deepEqual(build(entries), build([...entries].reverse()));
});

test("cross-midnight intervals split elapsed totals while night tails are not counted as daytime naps", () => {
  const result = build([
    sleep("overnight", moment(18, 22), moment(19, 8)),
    sleep("tail-overlap", moment(19, 7), moment(19, 8, 30)),
    sleep("daytime", moment(19, 9), moment(19, 10)),
    sleep("late", moment(19, 18, 30), moment(19, 19, 30)),
  ]);
  assert.equal(result.recent.days[5].recordedMinutes, 120);
  const last = result.recent.days[6];
  assert.equal(last.recordedMinutes, 630);
  assert.equal(last.recordCount, 4);
  assert.equal(last.daytimeNapCount, 1);
  assert.equal(last.daytimeMinutes, 60);
});

test("daytime definition includes exactly 07:00 and 19:00 but never clips an outside interval", () => {
  const entries = [
    sleep("first", moment(19, 7), moment(19, 8)),
    sleep("last", moment(19, 18), moment(19, 19)),
    sleep("outside", moment(18, 6, 59), moment(18, 8)),
    sleep("past-end", moment(17, 18), moment(17, 19, 1)),
  ];
  const days = build(entries).recent.days;
  assert.equal(days[6].daytimeNapCount, 2);
  assert.equal(days[6].daytimeMinutes, 120);
  assert.equal(days[5].daytimeNapCount, 0);
  assert.equal(days[4].daytimeNapCount, 0);
});

test("23-hour and 25-hour local days retain real elapsed durations rather than fixed 24-hour arithmetic", () => {
  for (const [start, end, now, minutes] of [
    [new Date(2026, 9, 4), new Date(2026, 9, 5), new Date(2026, 9, 6), 1380],
    [new Date(2026, 3, 5), new Date(2026, 3, 6), new Date(2026, 3, 7), 1500],
  ] as const) {
    const result = build([sleep("full-day", start, end)], now, "2025-01-01");
    const recorded = result.recent.days.find(
      (day) => day.recordedMinutes !== null,
    )!;
    assert.equal(recorded.dayMinutes, minutes);
    assert.equal(recorded.recordedMinutes, minutes);
    assert.equal(recorded.daytimeNapCount, 0);
    assert.equal(result.recent.days.length, 7);
  }
});

test("invalid zero reversed future-ended and non-sleep records never enter finished evidence", () => {
  const entries: Entry[] = [
    {
      ...sleep("invalid-start", moment(19, 9), moment(19, 10)),
      start: "2026-09-31T09:00:00+10:00",
    },
    {
      ...sleep("invalid-hour", moment(19, 9), moment(19, 10)),
      start: "2026-10-18T24:00:00+11:00",
    },
    { ...sleep("invalid-end", moment(19, 9), moment(19, 10)), end: "not-date" },
    {
      ...sleep("unzoned", moment(19, 9), moment(19, 10)),
      start: "2026-10-19T09:00:00",
    },
    sleep("zero", moment(19, 9), moment(19, 9)),
    sleep("reversed", moment(19, 10), moment(19, 9)),
    sleep("future-end", moment(19, 9), moment(20, 8)),
    sleep("future-start", moment(21, 9)),
    { ...sleep("feed", moment(19, 9), moment(19, 10)), type: "feed" },
  ];
  const result = build(entries);
  assert.equal(result.recent.recordedDays, 0);
  assert.equal(result.today.recordCount, 0);
  assert.equal(result.hasOngoingSleep, false);
  assert.equal(result.prediction.reason, "unknownWake");
});

test("ongoing sleep stays separate from finished totals and suppresses absolute next windows", () => {
  const result = build([...history(), sleep("running", moment(19, 22))]);
  assert.equal(result.hasOngoingSleep, true);
  assert.equal(result.recent.meanRecordedMinutes, 150);
  assert.equal(result.today.recordedMinutes, null);
  assert.equal(result.prediction.reason, "sleeping");
  assert.equal(result.prediction.next, null);
});

test("invalid now returns no dates or forecasts and does not mutate inputs", () => {
  const entries = history();
  const snapshot = structuredClone(entries);
  const result = build(entries, new Date(NaN));
  assert.equal(result.prediction.reason, "invalidNow");
  assert.deepEqual(result.recent.days, []);
  assert.equal(result.ageMonths, null);
  assert.equal(result.today.recordedMinutes, null);
  assert.deepEqual(entries, snapshot);
  build(entries);
  assert.deepEqual(entries, snapshot);
});
