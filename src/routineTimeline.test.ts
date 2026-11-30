import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import { buildRoutineTimeline, routineDayEntries } from "./routineTimeline";

process.env.TZ = "Australia/Sydney";

const sleep = (id: string, start: string, end?: string): Entry => ({
  id,
  type: "sleep",
  start,
  ...(end === undefined ? {} : { end }),
  note: "",
});
const day = new Date(2026, 8, 30);
const now = new Date(2026, 8, 30, 12).getTime();

test("routine shows seven calendar days and splits overnight sleep without duplicating duration", () => {
  const entry = sleep(
    "overnight",
    "2026-09-29T23:00:00+10:00",
    "2026-09-30T07:30:00+10:00",
  );
  const days = buildRoutineTimeline([entry], day, now);
  assert.equal(days.length, 7);
  assert.equal(days[0].key, "2026-09-24");
  assert.equal(days[6].key, "2026-09-30");
  const yesterday = days[5];
  const today = days[6];
  assert.equal(yesterday.sleepMinutes, 60);
  assert.equal(today.sleepMinutes, 450);
  assert.deepEqual(
    [yesterday.sleeps[0].clockStartMinute, yesterday.sleeps[0].clockEndMinute],
    [1380, 1440],
  );
  assert.deepEqual(
    [today.sleeps[0].clockStartMinute, today.sleeps[0].clockEndMinute],
    [0, 450],
  );
  assert.equal(yesterday.sleeps[0].continuesAfter, true);
  assert.equal(today.sleeps[0].continuesBefore, true);
  assert.equal(today.sleeps[0].entry, entry);
  assert.notEqual(yesterday.sleeps[0].id, today.sleeps[0].id);
  assert.equal(
    days.reduce((total, item) => total + item.sleepMinutes, 0),
    510,
  );
});

test("overlapping sleeps remain selectable in separate lanes but totals use their union", () => {
  const entries = [
    sleep("long", "2026-09-30T01:00:00+10:00", "2026-09-30T05:00:00+10:00"),
    sleep("nested", "2026-09-30T02:00:00+10:00", "2026-09-30T03:00:00+10:00"),
    sleep("later", "2026-09-30T04:00:00+10:00", "2026-09-30T06:00:00+10:00"),
    sleep("next", "2026-09-30T07:00:00+10:00", "2026-09-30T08:00:00+10:00"),
  ];
  const result = buildRoutineTimeline(entries, day, now).at(-1)!;
  assert.equal(result.sleepMinutes, 360);
  assert.equal(result.sleeps.length, 4);
  const long = result.sleeps.find((item) => item.entry.id === "long")!;
  const nested = result.sleeps.find((item) => item.entry.id === "nested")!;
  const later = result.sleeps.find((item) => item.entry.id === "later")!;
  assert.notEqual(long.lane, nested.lane);
  assert.notEqual(long.lane, later.lane);
  assert.equal(nested.lane, later.lane);
  assert.equal(long.laneCount, 2);
  assert.equal(result.sleeps.at(-1)!.laneCount, 1);
  assert.deepEqual(
    buildRoutineTimeline([...entries].reverse(), day, now).at(-1),
    result,
  );
});

test("ongoing and future-ended sleep stop at now and retain stable slice IDs as time advances", () => {
  const entries = [
    sleep("running", "2026-09-30T10:00:00+10:00"),
    sleep(
      "future-end",
      "2026-09-30T11:00:00+10:00",
      "2026-10-01T09:00:00+10:00",
    ),
  ];
  const result = buildRoutineTimeline(entries, day, now).at(-1)!;
  assert.equal(result.sleepMinutes, 120);
  assert.ok(result.sleeps.every((item) => item.endMinute === 720));
  assert.equal(
    result.sleeps.find((item) => item.entry.id === "running")!.running,
    true,
  );
  assert.equal(
    result.sleeps.find((item) => item.entry.id === "future-end")!.running,
    false,
  );
  const next = buildRoutineTimeline(entries, day, now + 60_000).at(-1)!;
  assert.deepEqual(
    next.sleeps.map((item) => item.id),
    result.sleeps.map((item) => item.id),
  );
  assert.equal(next.sleepMinutes, 121);
});

test("invalid, reversed, future and zero-duration sleep never creates chart geometry", () => {
  const entries = [
    sleep("invalid-start", "not a date", "2026-09-30T01:00:00+10:00"),
    sleep("invalid-end", "2026-09-30T01:00:00+10:00", "not a date"),
    sleep("impossible", "2026-09-31T01:00:00+10:00"),
    sleep("reversed", "2026-09-30T02:00:00+10:00", "2026-09-30T01:00:00+10:00"),
    sleep("future", "2026-09-30T13:00:00+10:00"),
    sleep("zero", "2026-09-30T01:00:00+10:00", "2026-09-30T01:00:00+10:00"),
  ];
  assert.ok(
    buildRoutineTimeline(entries, day, now).every(
      (item) => !item.sleeps.length && item.sleepMinutes === 0,
    ),
  );
  assert.deepEqual(buildRoutineTimeline([], new Date(NaN), now), []);
  assert.deepEqual(buildRoutineTimeline([], day, NaN), []);
  assert.deepEqual(buildRoutineTimeline([], day, Number.MAX_VALUE), []);
});

test("impossible calendar dates and 24:00 legacy values cannot roll into valid neighbouring days", () => {
  const entries = [
    sleep(
      "impossible-day",
      "2026-09-31T01:00:00+10:00",
      "2026-10-01T02:00:00+10:00",
    ),
    sleep(
      "impossible-hour",
      "2026-09-30T24:00:00+10:00",
      "2026-10-01T02:00:00+10:00",
    ),
  ];
  const days = buildRoutineTimeline(
    entries,
    new Date(2026, 9, 1),
    new Date(2026, 9, 2).getTime(),
  );
  assert.ok(days.every((item) => item.sleeps.length === 0));
});

test("all feeding methods are points at the original start, including simultaneous and cross-midnight feeds", () => {
  const entries: Entry[] = [
    {
      id: "bottle",
      type: "feed",
      feedKind: "formula",
      amount: 120,
      start: "2026-09-30T08:00:00+10:00",
      note: "",
    },
    {
      id: "breast",
      type: "feed",
      feedKind: "breast-left",
      start: "2026-09-30T08:00:00+10:00",
      end: "2026-09-30T08:20:00+10:00",
      note: "",
    },
    {
      id: "nearby",
      type: "feed",
      feedKind: "expressed",
      amount: 30,
      start: "2026-09-30T08:15:00+10:00",
      note: "",
    },
    {
      id: "later",
      type: "feed",
      feedKind: "breast-both",
      start: "2026-09-30T10:00:00+10:00",
      feedRunning: true,
      note: "",
    },
    {
      id: "overnight-feed",
      type: "feed",
      feedKind: "breast-right",
      start: "2026-09-29T23:50:00+10:00",
      end: "2026-09-30T00:10:00+10:00",
      note: "",
    },
    {
      id: "not-feed",
      type: "diaper",
      diaperKind: "wet",
      start: "2026-09-30T08:00:00+10:00",
      note: "",
    },
  ];
  const days = buildRoutineTimeline(entries, day, now);
  const feeds = days.at(-1)!.feeds;
  assert.equal(feeds.length, 4);
  assert.deepEqual(
    feeds.map((item) => item.clockMinute),
    [480, 480, 495, 600],
  );
  assert.deepEqual(
    feeds.map((item) => item.id),
    ["bottle", "breast", "nearby", "later"],
  );
  assert.equal(days[5].feeds.length, 1);
  assert.equal(days[5].feeds[0].clockMinute, 1430);
  assert.deepEqual(
    buildRoutineTimeline([...entries].reverse(), day, now),
    days,
  );
});

test("spring DST leaves the missing clock hour empty while preserving actual duration", () => {
  const entry = sleep(
    "spring",
    "2026-10-04T01:30:00+10:00",
    "2026-10-04T03:30:00+11:00",
  );
  const result = buildRoutineTimeline(
    [entry],
    new Date(2026, 9, 4),
    new Date(2026, 9, 5).getTime(),
  ).at(-1)!;
  assert.equal(result.dayMinutes, 1380);
  assert.equal(result.sleepMinutes, 60);
  assert.deepEqual(
    result.sleeps.map((item) => [item.clockStartMinute, item.clockEndMinute]),
    [
      [90, 120],
      [180, 210],
    ],
  );
  assert.deepEqual(
    result.sleeps.map((item) => item.durationMinutes),
    [30, 30],
  );
  assert.equal(result.sleeps[0].continuesAfter, true);
  assert.equal(result.sleeps[1].continuesBefore, true);
  assert.equal(result.sleeps[1].startMinute, 120);
});

test("fall DST preserves the repeated hour in separate lanes and elapsed totals", () => {
  const entries: Entry[] = [
    sleep("fall", "2026-04-05T01:30:00+11:00", "2026-04-05T03:30:00+10:00"),
    {
      id: "first",
      type: "feed",
      start: "2026-04-05T02:10:00+11:00",
      feedKind: "formula",
      amount: 90,
      note: "",
    },
    {
      id: "second",
      type: "feed",
      start: "2026-04-05T02:10:00+10:00",
      feedKind: "formula",
      amount: 90,
      note: "",
    },
  ];
  const result = buildRoutineTimeline(
    entries,
    new Date(2026, 3, 5),
    new Date(2026, 3, 6).getTime(),
  ).at(-1)!;
  assert.equal(result.dayMinutes, 1500);
  assert.equal(result.sleepMinutes, 180);
  assert.deepEqual(
    result.sleeps.map((item) => [item.clockStartMinute, item.clockEndMinute]),
    [
      [90, 180],
      [120, 210],
    ],
  );
  assert.notEqual(result.sleeps[0].lane, result.sleeps[1].lane);
  assert.equal(result.feeds[0].clockMinute, result.feeds[1].clockMinute);
  assert.equal(result.feeds[1].minute - result.feeds[0].minute, 60);
  assert.deepEqual(
    result.feeds.map((item) => item.id),
    ["first", "second"],
  );
});

test("paging uses calendar dates across year boundaries and clamps future end dates", () => {
  const result = buildRoutineTimeline([], new Date(2026, 0, 2), now);
  assert.equal(result[0].key, "2025-12-27");
  assert.equal(result[6].key, "2026-01-02");
  assert.equal(
    buildRoutineTimeline([], new Date(2027, 0, 1), now).at(-1)!.key,
    "2026-09-30",
  );
});

test("selected routine day lists newest records first without reordering the chart", () => {
  const early = sleep(
    "early-sleep",
    "2026-09-30T01:00:00+10:00",
    "2026-09-30T02:00:00+10:00",
  );
  const middle: Entry = {
    id: "middle-feed",
    type: "feed",
    start: "2026-09-30T04:00:00+10:00",
    amount: 120,
    note: "",
  };
  const latest = sleep("latest-sleep", "2026-09-30T10:00:00+10:00");
  const days = buildRoutineTimeline([latest, early, middle], day, now);
  const today = days.at(-1)!;
  const geometry = structuredClone(days);

  assert.deepEqual(routineDayEntries(today), [latest, middle, early]);
  assert.equal(routineDayEntries(today)[0], latest);
  assert.deepEqual(days, geometry);
  assert.deepEqual(
    today.sleeps.map((item) => item.entry.id),
    ["early-sleep", "latest-sleep"],
  );
  assert.deepEqual(
    days.map((item) => item.key),
    [
      "2026-09-24",
      "2026-09-25",
      "2026-09-26",
      "2026-09-27",
      "2026-09-28",
      "2026-09-29",
      "2026-09-30",
    ],
  );
  assert.deepEqual(routineDayEntries(days[0]), []);
});

test("selected routine day resolves equal-time records by ID regardless of input order", () => {
  const entries: Entry[] = [
    sleep("b-sleep", "2026-09-30T08:00:00+10:00", "2026-09-30T09:00:00+10:00"),
    {
      id: "c-feed",
      type: "feed",
      start: "2026-09-29T22:00:00Z",
      note: "",
    },
    {
      id: "a-feed",
      type: "feed",
      start: "2026-09-30T08:00:00+10:00",
      note: "",
    },
  ];
  for (const input of [entries, [...entries].reverse()]) {
    const today = buildRoutineTimeline(input, day, now).at(-1)!;
    assert.deepEqual(
      routineDayEntries(today).map((entry) => entry.id),
      ["a-feed", "b-sleep", "c-feed"],
    );
  }
});

test("selected routine day sorts cross-midnight sleeps by original start and preserves feed day membership", () => {
  const overnight = sleep(
    "overnight",
    "2026-09-29T23:00:00+10:00",
    "2026-09-30T07:00:00+10:00",
  );
  const midnightFeed: Entry = {
    id: "midnight-feed",
    type: "feed",
    start: "2026-09-30T00:00:00+10:00",
    note: "",
  };
  const previousFeed: Entry = {
    id: "previous-feed",
    type: "feed",
    start: "2026-09-29T23:50:00+10:00",
    end: "2026-09-30T00:10:00+10:00",
    note: "",
  };
  const laterSleep = sleep(
    "later-sleep",
    "2026-09-30T08:00:00+10:00",
    "2026-09-30T09:00:00+10:00",
  );
  const days = buildRoutineTimeline(
    [overnight, midnightFeed, previousFeed, laterSleep],
    day,
    now,
  );
  const details = routineDayEntries(days[6]);

  assert.deepEqual(details, [laterSleep, midnightFeed, overnight]);
  assert.equal(details[2], overnight);
  assert.equal(details[2].start, "2026-09-29T23:00:00+10:00");
  assert.equal(details[2].end, "2026-09-30T07:00:00+10:00");
  assert.deepEqual(routineDayEntries(days[5]), [previousFeed, overnight]);
  assert.equal(days[5].sleepMinutes, 60);
  assert.equal(days[6].sleepMinutes, 480);
});

test("selected routine day deduplicates DST sleep slices and sorts repeated-hour feeds by actual instant", () => {
  const overnight = sleep(
    "fall-sleep",
    "2026-04-05T01:30:00+11:00",
    "2026-04-05T03:30:00+10:00",
  );
  const firstFeed: Entry = {
    id: "first-feed",
    type: "feed",
    start: "2026-04-05T02:50:00+11:00",
    note: "",
  };
  const secondFeed: Entry = {
    id: "second-feed",
    type: "feed",
    start: "2026-04-05T02:10:00+10:00",
    note: "",
  };
  const fall = buildRoutineTimeline(
    [firstFeed, overnight, secondFeed],
    new Date(2026, 3, 5),
    new Date(2026, 3, 6).getTime(),
  ).at(-1)!;

  assert.equal(fall.sleeps.length, 2);
  assert.deepEqual(routineDayEntries(fall), [secondFeed, firstFeed, overnight]);
  assert.equal(fall.sleepMinutes, 180);
  assert.deepEqual(
    fall.feeds.map((item) => item.id),
    ["second-feed", "first-feed"],
  );
});
