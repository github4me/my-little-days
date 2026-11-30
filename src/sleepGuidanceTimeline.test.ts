import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import type { SleepNapWindow } from "./sleepGuidance";
import {
  buildSleepGuidanceTimeline,
  sleepTimelineArcPath,
} from "./sleepGuidanceTimeline";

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
const window = (start: Date, end: Date, ordinal = 1): SleepNapWindow => ({
  ordinal,
  startEarliest: start.getTime(),
  startLatest: end.getTime(),
  durationMinMinutes: 60,
  durationMaxMinutes: 90,
  supportingDays: 7,
});
const build = (
  entries: readonly Entry[] = [],
  now = moment(20, 12),
  windows: readonly SleepNapWindow[] = [],
) => buildSleepGuidanceTimeline({ entries, now, windows })!;

test("empty today preserves the actual day boundaries and current clock position", () => {
  const result = build();
  assert.equal(result.dayStart, moment(20).getTime());
  assert.equal(result.dayEnd, moment(21).getTime());
  assert.equal(result.dayMinutes, 1440);
  assert.equal(result.nowRatio, 0.5);
  assert.equal(result.elapsedSleepMinutes, 0);
  assert.equal(result.hasOngoingSleep, false);
  assert.deepEqual(result.actual, []);
  assert.deepEqual(result.estimatedStartWindows, []);
  assert.deepEqual(
    result.clockLabels.map((label) => label.ratio),
    [0, 0.25, 0.5, 0.75],
  );
});

test("today clips overnight sleep at midnight and excludes records ending exactly at midnight", () => {
  const result = build([
    sleep("old", moment(19, 21), moment(20)),
    sleep("overnight", moment(19, 22), moment(20, 6)),
    sleep("nap", moment(20, 9), moment(20, 10)),
  ]);
  assert.deepEqual(result.actual, [
    {
      start: moment(20).getTime(),
      end: moment(20, 6).getTime(),
      startRatio: 0,
      endRatio: 0.25,
      kind: "recorded",
    },
    {
      start: moment(20, 9).getTime(),
      end: moment(20, 10).getTime(),
      startRatio: 9 / 24,
      endRatio: 10 / 24,
      kind: "recorded",
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 420);
  assert.deepEqual(
    build([sleep("overnight", moment(19, 22), moment(20))], moment(20)).actual,
    [],
  );
});

test("overlapping touching and duplicated finished records form one elapsed union", () => {
  const result = build([
    sleep("later", moment(20, 10), moment(20, 11)),
    sleep("first", moment(20, 8), moment(20, 9, 30)),
    sleep("overlap", moment(20, 9), moment(20, 10)),
    sleep("duplicate", moment(20, 8), moment(20, 9, 30)),
  ]);
  assert.deepEqual(result.actual, [
    {
      start: moment(20, 8).getTime(),
      end: moment(20, 11).getTime(),
      startRatio: 8 / 24,
      endRatio: 11 / 24,
      kind: "recorded",
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 180);
});

test("ongoing sleep is distinct through now without double counting overlapping finished records", () => {
  const now = moment(20, 12);
  const result = build(
    [
      sleep("finished", moment(20, 8), moment(20, 10)),
      sleep("running", moment(20, 9)),
      sleep("duplicate-running", moment(20, 11)),
      sleep("contained", moment(20, 10), moment(20, 11)),
    ],
    now,
  );
  assert.equal(result.hasOngoingSleep, true);
  assert.equal(result.elapsedSleepMinutes, 240);
  assert.deepEqual(result.actual, [
    {
      start: moment(20, 8).getTime(),
      end: moment(20, 9).getTime(),
      startRatio: 8 / 24,
      endRatio: 9 / 24,
      kind: "recorded",
    },
    {
      start: moment(20, 9).getTime(),
      end: now.getTime(),
      startRatio: 9 / 24,
      endRatio: 0.5,
      kind: "ongoing",
    },
  ]);
});

test("overnight running sleep clips to today and a just-started timer adds no invented duration", () => {
  const overnight = build([sleep("running", moment(19, 22))], moment(20, 1));
  assert.equal(overnight.elapsedSleepMinutes, 60);
  assert.equal(overnight.actual[0].start, moment(20).getTime());
  assert.equal(overnight.actual[0].kind, "ongoing");
  const justStarted = build([sleep("new", moment(20, 12))]);
  assert.equal(justStarted.hasOngoingSleep, true);
  assert.equal(justStarted.elapsedSleepMinutes, 0);
  assert.deepEqual(justStarted.actual, []);
});

test("invalid future and non-sleep records never become actual sleep", () => {
  const invalid: Entry[] = [
    sleep("future-running", moment(20, 12, 1)),
    sleep("future-finish", moment(20, 11), moment(20, 12, 1)),
    sleep("future-record", moment(21, 8), moment(21, 9)),
    sleep("reversed", moment(20, 10), moment(20, 9)),
    sleep("empty", moment(20, 9), moment(20, 9)),
    { ...sleep("invalid", moment(20, 9)), start: "invalid" },
    { ...sleep("unzoned", moment(20, 9)), start: "2026-10-20T09:00:00" },
    { ...sleep("rollover", moment(20, 9)), start: "2026-09-31T09:00:00+10:00" },
    { ...sleep("end-invalid", moment(20, 9)), end: "invalid" },
    { ...sleep("end-empty", moment(20, 9)), end: "" },
    { ...sleep("feed", moment(20, 9), moment(20, 10)), type: "feed" },
  ];
  const result = build(invalid);
  assert.deepEqual(result.actual, []);
  assert.equal(result.elapsedSleepMinutes, 0);
  assert.equal(result.hasOngoingSleep, false);
  const exactNow = build([sleep("valid", moment(20, 11), moment(20, 12))]);
  assert.equal(exactNow.elapsedSleepMinutes, 60);
  assert.equal(exactNow.actual[0].endRatio, exactNow.nowRatio);
});

test("estimated arcs show only future start windows regardless of historical nap duration", () => {
  const result = build([], moment(20, 8), [
    window(moment(20, 13), moment(20, 13, 30), 2),
    window(moment(20, 9), moment(20, 9, 30)),
  ]);
  assert.deepEqual(result.estimatedStartWindows, [
    {
      ordinal: 1,
      start: moment(20, 9).getTime(),
      end: moment(20, 9, 30).getTime(),
      startRatio: 9 / 24,
      endRatio: 9.5 / 24,
    },
    {
      ordinal: 2,
      start: moment(20, 13).getTime(),
      end: moment(20, 13, 30).getTime(),
      startRatio: 13 / 24,
      endRatio: 13.5 / 24,
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 0);
  assert.deepEqual(result.actual, []);
});

test("expired invalid and next-day windows are omitted while current and cross-midnight windows retain their true starts", () => {
  const result = build([], moment(20, 12), [
    window(moment(20, 11), moment(20, 11, 30)),
    window(moment(20, 11, 45), moment(20, 12, 15)),
    window(moment(20, 12), moment(20, 12, 30)),
    window(moment(20, 14), moment(20, 13)),
    window(moment(20, 14), moment(20, 14)),
    window(moment(20, 23, 45), moment(21)),
    window(moment(21, 9), moment(21, 9, 30)),
    { ...window(moment(20, 13), moment(20, 14)), startEarliest: NaN },
    { ...window(moment(20, 13), moment(20, 14)), startLatest: Infinity },
  ]);
  assert.deepEqual(
    result.estimatedStartWindows.map(({ start, end }) => [start, end]),
    [
      [moment(20, 11, 45).getTime(), moment(20, 12, 15).getTime()],
      [moment(20, 12).getTime(), moment(20, 12, 30).getTime()],
      [moment(20, 23, 45).getTime(), moment(21).getTime()],
    ],
  );
});

test("ring clips crossing estimated windows to today without extending expired estimates", () => {
  const result = build([], moment(20, 0, 10), [
    window(moment(19, 23, 50), moment(20, 0, 30), 1),
    window(moment(20, 23, 30), moment(21, 0, 30), 2),
    window(moment(19, 23, 50), moment(20, 0, 10), 3),
  ]);
  assert.deepEqual(
    result.estimatedStartWindows.map(({ ordinal, startRatio, endRatio }) => [
      ordinal,
      startRatio,
      endRatio,
    ]),
    [
      [1, 0, 0.5 / 24],
      [2, 23.5 / 24, 1],
    ],
  );
});

test("23-hour and 25-hour days use elapsed positions while clock labels retain local times", () => {
  for (const [month, day, dayHours, elapsedAtSix] of [
    [9, 4, 23, 5],
    [3, 5, 25, 7],
  ] as const) {
    const start = new Date(2026, month, day);
    const six = new Date(2026, month, day, 6);
    const now = new Date(2026, month, day, 12);
    const result = build([sleep("night", start, six)], now, [
      window(
        new Date(2026, month, day, 13),
        new Date(2026, month, day, 13, 30),
      ),
    ]);
    assert.equal(result.dayMinutes, dayHours * 60);
    assert.equal(result.elapsedSleepMinutes, elapsedAtSix * 60);
    assert.equal(result.actual[0].endRatio, elapsedAtSix / dayHours);
    assert.equal(result.nowRatio, (elapsedAtSix + 6) / dayHours);
    assert.deepEqual(
      result.clockLabels.map((label) => new Date(label.timestamp).getHours()),
      [0, 6, 12, 18],
    );
    assert.deepEqual(
      result.clockLabels.map((label) => label.ratio),
      [
        0,
        elapsedAtSix / dayHours,
        (elapsedAtSix + 6) / dayHours,
        (elapsedAtSix + 12) / dayHours,
      ],
    );
    assert.equal(
      result.estimatedStartWindows[0].startRatio,
      (elapsedAtSix + 7) / dayHours,
    );
  }
});

test("invalid now returns no geometry and timeline calculations do not mutate inputs", () => {
  const now = moment(20, 12);
  const entries = Object.freeze([
    Object.freeze(sleep("later", moment(20, 10), moment(20, 11))),
    Object.freeze(sleep("earlier", moment(20, 8), moment(20, 9))),
  ]);
  const windows = Object.freeze([
    Object.freeze(window(moment(20, 15), moment(20, 15, 30), 2)),
    Object.freeze(window(moment(20, 13), moment(20, 13, 30))),
  ]);
  const snapshot = structuredClone({ entries, windows, now });
  const result = build(entries, now, windows);
  assert.equal(result.actual[0].start, moment(20, 8).getTime());
  assert.equal(result.estimatedStartWindows[0].ordinal, 1);
  assert.deepEqual({ entries, windows, now }, snapshot);
  assert.equal(
    buildSleepGuidanceTimeline({ entries, windows, now: new Date(NaN) }),
    null,
  );
});

test("dial switches local half-days immediately before at and after noon and midnight", () => {
  for (const [now, period, from, until, ratio] of [
    [
      new Date(moment(20).getTime() - 1),
      "pm",
      moment(19, 12),
      moment(20),
      1 - 1 / 43_200_000,
    ],
    [moment(20), "am", moment(20), moment(20, 12), 0],
    [
      new Date(moment(20).getTime() + 1),
      "am",
      moment(20),
      moment(20, 12),
      1 / 43_200_000,
    ],
    [
      new Date(moment(20, 12).getTime() - 1),
      "am",
      moment(20),
      moment(20, 12),
      1 - 1 / 43_200_000,
    ],
    [moment(20, 12), "pm", moment(20, 12), moment(21), 0],
    [
      new Date(moment(20, 12).getTime() + 1),
      "pm",
      moment(20, 12),
      moment(21),
      1 / 43_200_000,
    ],
  ] as const) {
    const dial = build([], now).dial;
    assert.equal(dial.period, period);
    assert.equal(dial.start, from.getTime());
    assert.equal(dial.end, until.getTime());
    assert.equal(dial.minutes, 720);
    assert.equal(dial.nowRatio, ratio);
    assert.deepEqual(
      dial.clockLabels.map((label) => label.hour),
      period === "am" ? [0, 3, 6, 9] : [12, 15, 18, 21],
    );
    assert.deepEqual(
      dial.clockLabels.map((label) => label.ratio),
      [0, 0.25, 0.5, 0.75],
    );
    assert.deepEqual(dial.actual, []);
    assert.deepEqual(dial.estimatedStartWindows, []);
  }
});

test("morning dial preserves true merged cross-day endpoints before clipping at midnight", () => {
  const result = build(
    [
      sleep("earlier-overlap", moment(19, 21), moment(19, 23)),
      sleep("overnight", moment(19, 22), moment(20, 6)),
      sleep("ended-at-midnight", moment(19, 18), moment(20)),
    ],
    moment(20, 8),
  );
  assert.deepEqual(result.dial.actual, [
    {
      start: moment(20).getTime(),
      end: moment(20, 6).getTime(),
      startRatio: 0,
      endRatio: 0.5,
      kind: "recorded",
      sourceStart: moment(19, 18).getTime(),
      sourceEnd: moment(20, 6).getTime(),
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 360);
  // The pre-midnight-only connected records affect truthful source labels,
  // never today's elapsed amount or the original full-day shape.
  assert.deepEqual(result.actual, [
    {
      start: moment(20).getTime(),
      end: moment(20, 6).getTime(),
      startRatio: 0,
      endRatio: 0.25,
      kind: "recorded",
    },
  ]);
});

test("afternoon dial clips a crossing sleep at noon without relabelling its actual start", () => {
  const result = build(
    [
      sleep("morning-only", moment(20, 7), moment(20, 8)),
      sleep("cross-noon", moment(20, 11), moment(20, 13, 30)),
      sleep("afternoon", moment(20, 15), moment(20, 16)),
    ],
    moment(20, 17),
  );
  assert.deepEqual(result.dial.actual, [
    {
      start: moment(20, 12).getTime(),
      end: moment(20, 13, 30).getTime(),
      startRatio: 0,
      endRatio: 1.5 / 12,
      kind: "recorded",
      sourceStart: moment(20, 11).getTime(),
      sourceEnd: moment(20, 13, 30).getTime(),
    },
    {
      start: moment(20, 15).getTime(),
      end: moment(20, 16).getTime(),
      startRatio: 0.25,
      endRatio: 1 / 3,
      kind: "recorded",
      sourceStart: moment(20, 15).getTime(),
      sourceEnd: moment(20, 16).getTime(),
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 270);
  assert.equal(result.actual.length, 3);
  assert.equal(result.actual[1].start, moment(20, 11).getTime());
});

test("half-day intersection excludes a sleep ending exactly at noon or midnight", () => {
  const atNoon = build(
    [sleep("ends-noon", moment(20, 11), moment(20, 12))],
    moment(20, 12),
  );
  assert.deepEqual(atNoon.dial.actual, []);
  assert.equal(atNoon.elapsedSleepMinutes, 60);
  const atMidnight = build(
    [sleep("ends-midnight", moment(19, 23), moment(20))],
    moment(20),
  );
  assert.deepEqual(atMidnight.dial.actual, []);
  assert.equal(atMidnight.elapsedSleepMinutes, 0);
  const afterNoon = build(
    [sleep("starts-noon", moment(20, 12), moment(20, 12, 1))],
    moment(20, 12, 1),
  );
  assert.equal(afterNoon.dial.actual[0].startRatio, 0);
  assert.equal(afterNoon.dial.actual[0].sourceStart, moment(20, 12).getTime());
  assert.equal(afterNoon.dial.actual[0].endRatio, 1 / 720);
});

test("dial unions connected recorded and ongoing intervals with a true start and unknown end", () => {
  const result = build(
    [
      sleep("finished", moment(20, 8), moment(20, 10)),
      sleep("running", moment(20, 9)),
      sleep("duplicate-running", moment(20, 11)),
      sleep("contained", moment(20, 10), moment(20, 11)),
    ],
    moment(20, 14),
  );
  assert.deepEqual(result.dial.actual, [
    {
      start: moment(20, 12).getTime(),
      end: moment(20, 14).getTime(),
      startRatio: 0,
      endRatio: 1 / 6,
      kind: "ongoing",
      sourceStart: moment(20, 8).getTime(),
      sourceEnd: null,
    },
  ]);
  assert.equal(result.elapsedSleepMinutes, 360);
  assert.deepEqual(
    result.actual.map(({ start, end, kind }) => ({ start, end, kind })),
    [
      {
        start: moment(20, 8).getTime(),
        end: moment(20, 9).getTime(),
        kind: "recorded",
      },
      {
        start: moment(20, 9).getTime(),
        end: moment(20, 14).getTime(),
        kind: "ongoing",
      },
    ],
  );
  const overnight = build([sleep("running", moment(19, 22))], moment(20, 6));
  assert.deepEqual(overnight.dial.actual, [
    {
      start: moment(20).getTime(),
      end: moment(20, 6).getTime(),
      startRatio: 0,
      endRatio: 0.5,
      kind: "ongoing",
      sourceStart: moment(19, 22).getTime(),
      sourceEnd: null,
    },
  ]);
});

test("just-started timers keep sleeping state but create no half-day arc or invented endpoint", () => {
  for (const now of [
    moment(20),
    moment(20, 11),
    moment(20, 12),
    moment(20, 13),
  ]) {
    const result = build([sleep("just-started", now)], now);
    assert.equal(result.hasOngoingSleep, true);
    assert.equal(result.elapsedSleepMinutes, 0);
    assert.deepEqual(result.actual, []);
    assert.deepEqual(result.dial.actual, []);
  }
});

test("forecast dial keeps true start-window bounds while clipping at noon and hiding other-half windows", () => {
  const windows = [
    window(moment(20, 11, 45), moment(20, 12, 15), 1),
    window(moment(20, 13), moment(20, 13, 30), 2),
  ];
  const before = build([], moment(20, 11, 50), windows);
  assert.deepEqual(before.dial.estimatedStartWindows, [
    {
      ordinal: 1,
      start: moment(20, 11, 45).getTime(),
      end: moment(20, 12).getTime(),
      startRatio: 11.75 / 12,
      endRatio: 1,
      sourceStart: moment(20, 11, 45).getTime(),
      sourceEnd: moment(20, 12, 15).getTime(),
    },
  ]);
  assert.equal(before.estimatedStartWindows.length, 2);
  assert.equal(before.elapsedSleepMinutes, 0);
  const after = build([], moment(20, 12), windows);
  assert.deepEqual(after.dial.estimatedStartWindows, [
    {
      ordinal: 1,
      start: moment(20, 12).getTime(),
      end: moment(20, 12, 15).getTime(),
      startRatio: 0,
      endRatio: 0.25 / 12,
      sourceStart: moment(20, 11, 45).getTime(),
      sourceEnd: moment(20, 12, 15).getTime(),
    },
    {
      ordinal: 2,
      start: moment(20, 13).getTime(),
      end: moment(20, 13, 30).getTime(),
      startRatio: 1 / 12,
      endRatio: 1.5 / 12,
      sourceStart: moment(20, 13).getTime(),
      sourceEnd: moment(20, 13, 30).getTime(),
    },
  ]);
  assert.equal(
    build([], moment(20, 12, 15), windows).dial.estimatedStartWindows[0]
      .ordinal,
    2,
  );
});

test("forecast dial crossing midnight retains previous or next-day source endpoints", () => {
  const early = build([], moment(20, 0, 10), [
    window(moment(19, 23, 45), moment(20, 0, 30)),
  ]).dial;
  assert.deepEqual(early.estimatedStartWindows, [
    {
      ordinal: 1,
      start: moment(20).getTime(),
      end: moment(20, 0, 30).getTime(),
      startRatio: 0,
      endRatio: 0.5 / 12,
      sourceStart: moment(19, 23, 45).getTime(),
      sourceEnd: moment(20, 0, 30).getTime(),
    },
  ]);
  const late = build([], moment(20, 23, 50), [
    window(moment(20, 23, 45), moment(21, 0, 30)),
  ]).dial;
  assert.deepEqual(late.estimatedStartWindows, [
    {
      ordinal: 1,
      start: moment(20, 23, 45).getTime(),
      end: moment(21).getTime(),
      startRatio: 11.75 / 12,
      endRatio: 1,
      sourceStart: moment(20, 23, 45).getTime(),
      sourceEnd: moment(21, 0, 30).getTime(),
    },
  ]);
});

test("local morning dial has eleven or thirteen elapsed hours across daylight-saving changes", () => {
  for (const [month, day, hours, elapsedAtThree] of [
    [9, 4, 11, 2],
    [3, 5, 13, 4],
  ] as const) {
    const midnight = new Date(2026, month, day);
    const three = new Date(2026, month, day, 3);
    const six = new Date(2026, month, day, 6);
    const noon = new Date(2026, month, day, 12);
    const result = build([sleep("night", midnight, three)], six, [
      window(new Date(2026, month, day, 9), new Date(2026, month, day, 10)),
    ]);
    assert.equal(result.dial.period, "am");
    assert.equal(result.dial.start, midnight.getTime());
    assert.equal(result.dial.end, noon.getTime());
    assert.equal(result.dial.minutes, hours * 60);
    assert.equal(result.dial.nowRatio, (elapsedAtThree + 3) / hours);
    assert.deepEqual(
      result.dial.clockLabels.map((label) => label.ratio),
      [
        0,
        elapsedAtThree / hours,
        (elapsedAtThree + 3) / hours,
        (elapsedAtThree + 6) / hours,
      ],
    );
    assert.deepEqual(
      result.dial.clockLabels.map((label) =>
        new Date(label.timestamp).getHours(),
      ),
      [0, 3, 6, 9],
    );
    assert.equal(result.dial.actual[0].endRatio, elapsedAtThree / hours);
    assert.equal(result.elapsedSleepMinutes, elapsedAtThree * 60);
    assert.equal(
      result.dial.estimatedStartWindows[0].startRatio,
      (elapsedAtThree + 6) / hours,
    );
    assert.equal(build([], noon).dial.minutes, 720);
    assert.deepEqual(
      build([], noon).dial.clockLabels.map((label) => label.ratio),
      [0, 0.25, 0.5, 0.75],
    );
  }
});

test("half-day projection rejects invalid future sleep and expired empty or invalid forecast windows", () => {
  const entries = [
    sleep("future-running", moment(20, 14)),
    sleep("future-ended", moment(20, 12), moment(20, 14)),
    sleep("empty", moment(20, 12), moment(20, 12)),
    sleep("reverse", moment(20, 12, 30), moment(20, 12)),
    { ...sleep("invalid", moment(20, 12)), start: "invalid" },
    { ...sleep("invalid-end", moment(20, 12)), end: "invalid" },
    {
      ...sleep("other", moment(20, 12), moment(20, 12, 30)),
      type: "feed" as const,
    },
  ];
  const windows = [
    window(moment(20, 12), moment(20, 13)),
    window(moment(20, 12), moment(20, 12, 30)),
    window(moment(20, 14), moment(20, 14)),
    window(moment(20, 15), moment(20, 14)),
    { ...window(moment(20, 14), moment(20, 15)), startEarliest: NaN },
    { ...window(moment(20, 14), moment(20, 15)), startLatest: Infinity },
    window(moment(21), moment(21, 1)),
  ];
  const result = build(entries, moment(20, 13), windows);
  assert.deepEqual(result.dial.actual, []);
  assert.deepEqual(result.dial.estimatedStartWindows, []);
  assert.equal(result.hasOngoingSleep, false);
  assert.equal(result.elapsedSleepMinutes, 0);
});

test("dial merges touching and duplicated original records independent of input order without mutation", () => {
  const entries = Object.freeze([
    Object.freeze(sleep("later", moment(20, 12), moment(20, 13))),
    Object.freeze(sleep("earlier", moment(20, 11), moment(20, 12))),
    Object.freeze(sleep("duplicate", moment(20, 11), moment(20, 12))),
  ]);
  const windows = Object.freeze([
    Object.freeze(window(moment(20, 16), moment(20, 16, 30), 2)),
    Object.freeze(window(moment(20, 15), moment(20, 15, 30), 1)),
  ]);
  const now = moment(20, 14);
  const snapshot = structuredClone({ entries, windows, now });
  const result = build(entries, now, windows);
  assert.deepEqual(result.dial.actual, [
    {
      start: moment(20, 12).getTime(),
      end: moment(20, 13).getTime(),
      startRatio: 0,
      endRatio: 1 / 12,
      kind: "recorded",
      sourceStart: moment(20, 11).getTime(),
      sourceEnd: moment(20, 13).getTime(),
    },
  ]);
  assert.deepEqual(
    result,
    build([...entries].reverse(), now, [...windows].reverse()),
  );
  assert.deepEqual({ entries, windows, now }, snapshot);
  assert.equal(result.elapsedSleepMinutes, 120);
  assert.deepEqual(result.actual, [
    {
      start: moment(20, 11).getTime(),
      end: moment(20, 13).getTime(),
      startRatio: 11 / 24,
      endRatio: 13 / 24,
      kind: "recorded",
    },
  ]);
  assert.deepEqual(
    result.dial.estimatedStartWindows.map((window) => window.ordinal),
    [1, 2],
  );
});

test("explicit sliding bounds reproject original records without changing daily statistics", () => {
  const now = moment(20, 11, 35);
  const entries = [
    sleep("overnight", moment(19, 21), moment(20, 7, 25)),
    sleep("morning", moment(20, 8, 17), moment(20, 10, 11)),
    sleep("running", moment(20, 11, 33)),
  ];
  const original = build(entries, now);
  const result = buildSleepGuidanceTimeline({
    entries,
    now,
    windows: [],
    dialBounds: {
      start: moment(20, 4).getTime(),
      end: moment(20, 16).getTime(),
    },
  })!;
  const { dial: originalDial, ...originalDay } = original;
  const { dial, ...slidingDay } = result;
  assert.deepEqual(slidingDay, originalDay);
  assert.notDeepEqual(dial, originalDial);
  assert.equal(dial.nowRatio, (7 * 60 + 35) / 720);
  assert.deepEqual(
    dial.clockLabels.map((label) => label.hour),
    [4, 7, 10, 13],
  );
  assert.deepEqual(dial.actual[0], {
    start: moment(20, 4).getTime(),
    end: moment(20, 7, 25).getTime(),
    startRatio: 0,
    endRatio: 205 / 720,
    kind: "recorded",
    sourceStart: moment(19, 21).getTime(),
    sourceEnd: moment(20, 7, 25).getTime(),
  });
  assert.equal(dial.actual[2].sourceStart, moment(20, 11, 33).getTime());
  assert.equal(dial.actual[2].sourceEnd, null);
  assert.equal(dial.actual[2].end, now.getTime());
});

test("a cross-midnight dial includes previous-day raw records absent from today's totals", () => {
  const now = moment(20, 0, 30);
  const entries = [
    sleep("previous-nap", moment(19, 21), moment(19, 22)),
    sleep("running", moment(19, 23, 30)),
  ];
  const result = buildSleepGuidanceTimeline({
    entries,
    now,
    windows: [],
    dialBounds: {
      start: moment(19, 20).getTime(),
      end: moment(20, 8).getTime(),
    },
  })!;
  assert.equal(result.elapsedSleepMinutes, 30);
  assert.equal(result.actual.length, 1);
  assert.equal(result.dial.actual.length, 2);
  assert.deepEqual(result.dial.actual[0], {
    start: moment(19, 21).getTime(),
    end: moment(19, 22).getTime(),
    startRatio: 1 / 12,
    endRatio: 2 / 12,
    kind: "recorded",
    sourceStart: moment(19, 21).getTime(),
    sourceEnd: moment(19, 22).getTime(),
  });
  assert.deepEqual(
    result.dial.clockLabels.map((label) => label.hour),
    [20, 23, 2, 5],
  );
  assert.equal(result.dial.clockLabels[2].timestamp, moment(20, 2).getTime());
});

test("explicit bounds accept animation fractions while retaining full source window endpoints", () => {
  const now = moment(20, 11, 35);
  const start = moment(20, 2, 30).getTime() + 125;
  const end = moment(20, 14, 30).getTime() + 125;
  const result = buildSleepGuidanceTimeline({
    entries: [],
    now,
    windows: [window(moment(20, 14), moment(20, 15))],
    dialBounds: { start, end },
  })!;
  assert.equal(result.dial.start, start);
  assert.equal(result.dial.end, end);
  assert.equal(
    result.dial.clockLabels[1].timestamp,
    moment(20, 5, 30).getTime() + 125,
  );
  assert.deepEqual(result.dial.estimatedStartWindows[0], {
    start: moment(20, 14).getTime(),
    end,
    startRatio: (moment(20, 14).getTime() - start) / (end - start),
    endRatio: 1,
    ordinal: 1,
    sourceStart: moment(20, 14).getTime(),
    sourceEnd: moment(20, 15).getTime(),
  });
});

test("invalid explicit bounds preserve the exact legacy half-day projection", () => {
  const now = moment(20, 11, 35);
  const expected = build([], now);
  for (const dialBounds of [
    { start: NaN, end: moment(20, 16).getTime() },
    { start: moment(20, 4).getTime(), end: Infinity },
    { start: moment(20, 4).getTime(), end: moment(20, 15).getTime() },
    { start: moment(20, 12).getTime(), end: moment(21).getTime() },
    { start: moment(19, 20).getTime(), end: moment(20, 8).getTime() },
    { start: moment(20, 4).getTime(), end: moment(20, 4).getTime() },
  ]) {
    assert.deepEqual(
      buildSleepGuidanceTimeline({ entries: [], now, windows: [], dialBounds }),
      expected,
    );
  }
});

test("sliding dial clock labels retain real daylight-saving elapsed ratios", () => {
  for (const { month, day, elapsedHours, twoRatio, fiveRatio } of [
    { month: 9, day: 4, elapsedHours: 11, twoRatio: 6 / 11, fiveRatio: 8 / 11 },
    {
      month: 3,
      day: 5,
      elapsedHours: 13,
      twoRatio: 6 / 13,
      fiveRatio: 10 / 13,
    },
  ]) {
    const start = new Date(2026, month, day - 1, 20).getTime();
    const end = new Date(2026, month, day, 8).getTime();
    const result = buildSleepGuidanceTimeline({
      entries: [],
      now: new Date(2026, month, day, 0, 30),
      windows: [],
      dialBounds: { start, end },
    })!;
    assert.equal(result.dial.start, start);
    assert.equal(result.dial.end, end);
    assert.equal(result.dial.minutes, elapsedHours * 60);
    assert.equal(result.dial.clockLabels[2].ratio, twoRatio);
    assert.equal(result.dial.clockLabels[3].ratio, fiveRatio);
    assert.equal(
      result.dial.clockLabels[3].timestamp,
      new Date(2026, month, day, 5).getTime(),
    );
  }
});

const arc = (startRatio: number, endRatio: number) =>
  sleepTimelineArcPath({
    centerX: 50,
    centerY: 50,
    radius: 40,
    startRatio,
    endRatio,
  });

test("arc geometry starts at midnight and selects clockwise short and long arcs", () => {
  assert.equal(arc(0, 0.25), "M 50 10 A 40 40 0 0 1 90 50");
  assert.equal(arc(0.25, 0.75), "M 90 50 A 40 40 0 0 1 10 50");
  assert.equal(arc(0, 0.75), "M 50 10 A 40 40 0 1 1 10 50");
});

test("a full circle uses two nondegenerate arcs and out-of-range ratios stay bounded", () => {
  const full = "M 50 10 A 40 40 0 0 1 50 90 A 40 40 0 0 1 50 10";
  assert.equal(arc(0, 1), full);
  assert.equal(arc(-3, 4), full);
  assert.equal(arc(-1, 0.25), arc(0, 0.25));
  assert.equal(arc(0.75, 2), "M 10 50 A 40 40 0 0 1 50 10");
});

test("empty reversed and non-finite arc geometry returns no SVG path", () => {
  for (const [start, end] of [
    [0.5, 0.5],
    [0.75, 0.25],
    [-2, -1],
    [2, 3],
    [NaN, 1],
    [0, Infinity],
  ])
    assert.equal(arc(start, end), "");
  for (const overrides of [
    { radius: 0 },
    { radius: -1 },
    { radius: Infinity },
    { centerX: NaN },
    { centerY: Infinity },
    { centerX: Number.MAX_VALUE, radius: Number.MAX_VALUE },
  ])
    assert.equal(
      sleepTimelineArcPath({
        centerX: 50,
        centerY: 50,
        radius: 40,
        startRatio: 0,
        endRatio: 0.25,
        ...overrides,
      }),
      "",
    );
});
