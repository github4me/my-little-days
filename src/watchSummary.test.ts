import assert from "node:assert/strict";
import test from "node:test";
import type { Entry } from "./domain";
import {
  watchSleepRanges,
  widgetLastFeedAt,
  widgetSleepTiming,
  widgetUsualSleep,
} from "./watchSummary";

const from = new Date("2026-09-19T00:00:00Z");
const to = new Date("2026-09-20T00:00:00Z");
const sleep = (start: string, end?: string): Entry => ({
  id: start,
  type: "sleep",
  start,
  ...(end ? { end } : {}),
  note: "",
});

test("widget last feed spans days, honors removal, and ignores invalid/future timestamps", () => {
  const feed = (start: string): Entry => ({
    id: start,
    type: "feed",
    start,
    note: "",
    feedKind: "formula",
    amount: 120,
  });
  const yesterday = feed("2026-09-18T23:00:00Z");
  const today = feed("2026-09-19T00:00:00Z");
  const ignored = [
    sleep("2026-09-19T00:00:00Z"),
    feed("bad"),
    feed("2026-09-20T00:00:00Z"),
  ];
  assert.equal(
    widgetLastFeedAt([...ignored, yesterday, today], +from),
    "2026-09-19T00:00:00.000Z",
  );
  assert.equal(
    widgetLastFeedAt([...ignored, yesterday], +from),
    "2026-09-18T23:00:00.000Z",
  );
  assert.equal(widgetLastFeedAt(ignored, +from), undefined);
  assert.equal(widgetLastFeedAt([], +from), undefined);
  assert.equal(
    widgetLastFeedAt([{ ...today, feedRunning: true, amount: 0 }], +from),
    "2026-09-19T00:00:00.000Z",
  );
});

test("Watch summary clips completed sleep to the day and unions overlaps", () => {
  assert.deepEqual(
    watchSleepRanges(
      [
        sleep("2026-09-18T23:00:00Z", "2026-09-19T00:30:00Z"),
        sleep("2026-09-19T00:20:00Z", "2026-09-19T01:00:00Z"),
        sleep("2026-09-19T00:25:00Z", "2026-09-19T00:40:00Z"),
        sleep("2026-09-19T12:00:00Z"),
        sleep("2026-09-19T23:50:00Z", "2026-09-20T01:00:00Z"),
      ],
      from,
      to,
    ),
    [
      [+from / 1000, +from / 1000 + 3600],
      [+to / 1000 - 600, +to / 1000],
    ],
  );
});

test("Lock Screen sleep timing switches from awake to asleep and back after ending a timer", () => {
  const now = Date.parse("2026-10-26T09:41:00+11:00");
  const previous = sleep(
    "2026-10-26T06:00:00+11:00",
    "2026-10-26T08:35:00+11:00",
  );
  const running = sleep("2026-10-26T08:53:00+11:00");
  assert.deepEqual(widgetSleepTiming([previous], now), {
    widgetLastSleepEndedAt: "2026-10-25T21:35:00.000Z",
  });
  assert.deepEqual(widgetSleepTiming([previous, running], now), {
    widgetLastSleepEndedAt: "2026-10-25T21:35:00.000Z",
    widgetSleepStartedAt: "2026-10-25T21:53:00.000Z",
  });
  assert.deepEqual(
    widgetSleepTiming(
      [previous, { ...running, end: "2026-10-26T09:41:00+11:00" }],
      now,
    ),
    {
      widgetLastSleepEndedAt: "2026-10-25T22:41:00.000Z",
    },
  );
});

test("Lock Screen sleep anchors respect edits and deletions across midnight without inferring sleep", () => {
  const now = Date.parse("2026-10-26T00:10:00+11:00");
  const earlier = sleep(
    "2026-10-25T19:00:00+11:00",
    "2026-10-25T20:00:00+11:00",
  );
  const latest = sleep(
    "2026-10-25T21:00:00+11:00",
    "2026-10-25T23:50:00+11:00",
  );
  assert.deepEqual(widgetSleepTiming([latest, earlier, latest], now), {
    widgetLastSleepEndedAt: "2026-10-25T12:50:00.000Z",
  });
  assert.deepEqual(widgetSleepTiming([earlier], now), {
    widgetLastSleepEndedAt: "2026-10-25T09:00:00.000Z",
  });
  assert.deepEqual(
    widgetSleepTiming([{ ...latest, end: "2026-10-25T23:55:00+11:00" }], now),
    {
      widgetLastSleepEndedAt: "2026-10-25T12:55:00.000Z",
    },
  );
  assert.deepEqual(widgetSleepTiming([], now), {});
});

test("Lock Screen ignores malformed or future sleep and picks the latest valid running timer", () => {
  const now = Date.parse("2026-10-26T00:10:00Z");
  const ignored = [
    sleep("invalid"),
    sleep("2026-10-26T00:11:00Z"),
    sleep("2026-10-25T23:00:00Z", "invalid"),
    sleep("2026-10-25T23:00:00Z", "2026-10-25T22:00:00Z"),
    sleep("2026-10-25T23:00:00Z", "2026-10-26T00:11:00Z"),
    { ...sleep("2026-10-26T00:09:00Z"), type: "feed" as const },
  ];
  assert.deepEqual(widgetSleepTiming(ignored, now), {});
  assert.deepEqual(
    widgetSleepTiming(
      [
        ...ignored,
        sleep("2026-10-25T23:00:00Z"),
        sleep("2026-10-26T00:00:00Z"),
      ],
      now,
    ),
    { widgetSleepStartedAt: "2026-10-26T00:00:00.000Z" },
  );
});

test("Watch metadata stays bounded for large histories", () => {
  const rows = Array.from({ length: 513 }, (_, i) =>
    sleep(
      new Date(+from + i * 120000).toISOString(),
      new Date(+from + i * 120000 + 60000).toISOString(),
    ),
  );
  assert.equal(watchSleepRanges(rows, from, to), undefined);
  assert.equal(watchSleepRanges(rows.slice(0, 512), from, to)?.length, 512);
  assert.deepEqual(watchSleepRanges(Array(10000).fill(rows[0]), from, to), [
    [+from / 1000, +from / 1000 + 60],
  ]);
  assert.deepEqual(watchSleepRanges([], from, to), []);
});

test("usual sleep is the median of recent finished day and night sleeps, never a guess", () => {
  const now = new Date(2026, 11, 9, 15, 0).getTime();
  const at = (day: number, hour: number, minute = 0) =>
    new Date(2026, 11, day, hour, minute).toISOString();
  const nap = (day: number, hour: number, minutes: number) =>
    sleep(
      at(day, hour),
      new Date(Date.parse(at(day, hour)) + minutes * 60_000).toISOString(),
    );
  // Two day sleeps are not enough to call anything usual.
  assert.deepEqual(widgetUsualSleep([nap(8, 9, 60), nap(8, 13, 120)], now), {});
  const days = [
    nap(8, 9, 60),
    nap(8, 13, 128),
    nap(7, 10, 133),
    nap(6, 18, 59),
    nap(5, 7, 140),
  ];
  // Median 128 minutes, in five-minute steps: 130.
  assert.deepEqual(widgetUsualSleep(days, now), {
    widgetUsualDaySleepMinutes: 130,
  });
  // 19:00 and 06:59 starts count as night; an even count uses the middle pair.
  const nights = [
    nap(8, 19, 600),
    nap(7, 22, 540),
    nap(6, 6, 59 + 600),
    nap(5, 23, 480),
  ];
  assert.deepEqual(widgetUsualSleep([...days, ...nights], now), {
    widgetUsualDaySleepMinutes: 130,
    widgetUsualNightSleepMinutes: 570,
  });
  // Ignored: running, too short, implausibly long, older than 14 days,
  // ending in the future, malformed, and other record types.
  const ignored: Entry[] = [
    sleep(at(9, 14)),
    nap(8, 11, 5),
    nap(8, 20, 17 * 60),
    nap(24 - 30, 10, 90),
    nap(9, 14, 120),
    sleep("bad", at(8, 12)),
    {
      id: "feed",
      type: "feed",
      start: at(8, 12),
      note: "",
      feedKind: "formula",
      amount: 90,
    },
  ];
  assert.deepEqual(widgetUsualSleep([...ignored, nap(8, 9, 60)], now), {});
  assert.deepEqual(widgetUsualSleep([...ignored, ...days], now), {
    widgetUsualDaySleepMinutes: 130,
  });
});
