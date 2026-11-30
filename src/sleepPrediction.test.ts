import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import {
  buildSleepPrediction,
  exactSleepAge,
  sleepAgeWakeRange,
} from "./sleepPrediction";
import { buildSleepGuidance } from "./sleepGuidance";

process.env.TZ = "Australia/Melbourne";
const MINUTE = 60_000;
const moment = (day: number, hour = 0, minute = 0) =>
  new Date(2026, 9, day, hour, minute);
const sleep = (id: string, start: Date, end?: Date): Entry => ({
  id,
  type: "sleep",
  start: start.toISOString(),
  ...(end ? { end: end.toISOString() } : {}),
  note: "",
});
const feed = (id: string, start: Date): Entry => ({
  id,
  type: "feed",
  start: start.toISOString(),
  note: "",
});
const pair = (day: number, gap: number, wakeHour = 6): Entry[] => [
  sleep(
    `${day}-before-${wakeHour}`,
    moment(day, wakeHour - 1),
    moment(day, wakeHour),
  ),
  sleep(
    `${day}-after-${wakeHour}`,
    moment(day, wakeHour, gap),
    moment(day, wakeHour, gap + 30),
  ),
];
const history = (gaps = [120, 120, 120, 120, 120]) =>
  gaps.flatMap((gap, index) => pair(15 + index, gap));
const current = () => sleep("today", moment(20, 5), moment(20, 6));
const build = (
  entries: readonly Entry[] = [...history(), current()],
  now = moment(20, 7),
  birthDate = "",
) => buildSleepPrediction({ entries, now, birthDate });

test("exact calendar age includes days months and residual days across DST leap and month-end anniversaries", () => {
  for (const [birth, now, expected] of [
    [
      "2026-01-31",
      new Date(2026, 1, 27, 23),
      { days: 27, months: 0, remainingDays: 27 },
    ],
    [
      "2026-01-31",
      new Date(2026, 1, 28),
      { days: 28, months: 1, remainingDays: 0 },
    ],
    [
      "2026-01-31",
      new Date(2026, 2, 30),
      { days: 58, months: 1, remainingDays: 30 },
    ],
    [
      "2024-02-29",
      new Date(2025, 1, 28),
      { days: 365, months: 12, remainingDays: 0 },
    ],
    [
      "2026-10-03",
      new Date(2026, 9, 5),
      { days: 2, months: 0, remainingDays: 2 },
    ],
    [
      "2026-04-04",
      new Date(2026, 3, 6),
      { days: 2, months: 0, remainingDays: 2 },
    ],
    ["2026-10-20", moment(20), { days: 0, months: 0, remainingDays: 0 }],
  ] as const)
    assert.deepEqual(exactSleepAge(birth, now), expected, birth);
  for (const birth of ["", "bad", "2026-02-30", "2026-10-21", "1899-01-01"])
    assert.equal(exactSleepAge(birth, moment(20)), null, birth);
  assert.equal(exactSleepAge("2026-01-01", new Date(NaN)), null);
});

test("age wake references use broad documented month bands without invented submonth standards", () => {
  for (const [months, expected] of [
    [0, { min: 30, max: 60 }],
    [1, { min: 60, max: 120 }],
    [2, { min: 60, max: 120 }],
    [3, { min: 75, max: 150 }],
    [4, { min: 75, max: 150 }],
    [5, { min: 120, max: 240 }],
    [6, { min: 120, max: 240 }],
    [7, { min: 150, max: 270 }],
    [9, { min: 150, max: 270 }],
    [10, { min: 180, max: 360 }],
    [11, { min: 180, max: 360 }],
    [12, null],
    [72, null],
    [-1, null],
    [1.5, null],
    [NaN, null],
  ] as const)
    assert.deepEqual(sleepAgeWakeRange(months), expected, String(months));
});

test("automatic guidance anchors the next window to the last actual wake with no confirmation", () => {
  const entries = [...history(), current(), feed("latest", moment(20, 6, 45))];
  const result = buildSleepGuidance({
    entries,
    now: moment(20, 7),
    birthDate: "2026-07-20",
  }).prediction;
  assert.deepEqual(result.age, { days: 92, months: 3, remainingDays: 0 });
  assert.equal(result.state, "awake");
  assert.equal(result.lastWake, moment(20, 6).getTime());
  assert.equal(result.awakeMinutes, 60);
  assert.equal(result.lastFeed, moment(20, 6, 45).getTime());
  assert.equal(result.minutesSinceFeed, 15);
  assert.equal(result.source, "personalAndAge");
  assert.deepEqual(result.wakeRange, { min: 100, max: 135 });
  assert.deepEqual(result.next, {
    startEarliest: moment(20, 7, 40).getTime(),
    startLatest: moment(20, 8, 15).getTime(),
  });
  assert.equal(result.reason, "available");
});

test("personal windows weight the last five completed days toward recent records and exclude today", () => {
  const result = build(
    [...pair(14, 350), ...history([60, 90, 120, 150, 180]), ...pair(20, 60)],
    moment(20, 10),
  );
  assert.deepEqual(result.history, {
    days: 5,
    samples: 5,
    meanMinutes: 140,
    range: { min: 110, max: 170 },
    period: "morning",
    feedToSleep: null,
  });
  assert.deepEqual(result.wakeRange, { min: 110, max: 170 });
  assert.equal(result.lastWake, moment(20, 7, 30).getTime());
  assert.equal(result.next?.startEarliest, moment(20, 9, 20).getTime());
  assert.equal(
    build([...history([180, 150, 120, 90, 60]), current()]).history.meanMinutes,
    100,
  );
});

test("age midpoint changes personalized windows only by a capped small contribution", () => {
  const entries = [...history([180, 180, 180, 180, 180]), current()];
  const personal = build(entries);
  const newborn = build(entries, undefined, "2026-10-10");
  const older = build(entries, undefined, "2024-10-20");
  assert.deepEqual(personal.wakeRange, { min: 165, max: 195 });
  assert.deepEqual(newborn.wakeRange, { min: 150, max: 180 });
  assert.deepEqual(newborn.history, personal.history);
  assert.deepEqual(older.wakeRange, personal.wakeRange);
  assert.equal(older.source, "personal");
});

test("three distinct days are required for personalization and duplicate sleep records do not inflate evidence", () => {
  const two = [...pair(18, 120), ...pair(19, 120)];
  const repeated = [
    ...two,
    ...two.map((entry) => ({ ...entry, id: `${entry.id}-duplicate` })),
    current(),
  ];
  const sparse = build(repeated, undefined, "2026-07-20");
  assert.equal(sparse.history.days, 2);
  assert.equal(sparse.history.samples, 2);
  assert.equal(sparse.source, "ageOnly");
  assert.deepEqual(sparse.wakeRange, { min: 75, max: 150 });
  const three = build([...repeated, ...pair(17, 120)]);
  assert.equal(three.history.days, 3);
  assert.equal(three.source, "personal");
  assert.deepEqual(three.wakeRange, { min: 105, max: 135 });
  assert.equal(build(repeated).reason, "insufficientData");
  assert.equal(build(repeated).next, null);
});

test("matching time-of-day evidence is used only with three days and never automatically shortens evening windows", () => {
  const entries = [
    ...history(),
    ...[17, 18, 19].flatMap((day) => pair(day, 180, 17)),
    sleep("today-evening", moment(20, 16), moment(20, 17)),
  ];
  const evening = build(entries, moment(20, 17, 30));
  assert.equal(evening.history.period, "evening");
  assert.equal(evening.history.days, 3);
  assert.equal(evening.history.samples, 3);
  assert.equal(evening.history.meanMinutes, 180);
  assert.deepEqual(evening.wakeRange, { min: 165, max: 195 });
  assert.equal(build([...history(), current()]).history.meanMinutes, 120);
  const fallback = build(
    [
      ...history(),
      ...pair(19, 180, 17),
      sleep("today-evening", moment(20, 16), moment(20, 17)),
    ],
    moment(20, 17, 30),
  );
  assert.equal(fallback.history.period, "all");
  assert.equal(fallback.history.days, 5);
});

test("a wide historical interquartile spread suppresses precision even when an age reference exists", () => {
  const broad = build(
    [...history([30, 30, 30, 300, 300]), current()],
    undefined,
    "2026-07-20",
  );
  assert.equal(broad.history.days, 5);
  assert.equal(broad.reason, "irregularHistory");
  assert.equal(broad.wakeRange, null);
  assert.equal(broad.next, null);
  assert.deepEqual(broad.ageWakeRange, { min: 75, max: 150 });
  const boundary = build([...history([60, 60, 60, 150, 150]), current()]);
  assert.equal(boundary.reason, "available");
  assert.deepEqual(boundary.wakeRange, { min: 65, max: 160 });
  const over = build([...history([60, 60, 60, 151, 151]), current()]);
  assert.equal(over.reason, "irregularHistory");
});

test("window status includes both boundaries and never rolls missed times forward", () => {
  const entries = [...history(), current()];
  const expected = {
    startEarliest: moment(20, 7, 45).getTime(),
    startLatest: moment(20, 8, 15).getTime(),
  };
  for (const [now, reason] of [
    [moment(20, 7, 44), "available"],
    [moment(20, 7, 45), "inWindow"],
    [moment(20, 8, 15), "inWindow"],
    [moment(20, 8, 16), "windowPassed"],
    [moment(20, 14), "windowPassed"],
  ] as const) {
    const result = build(entries, now);
    assert.equal(result.reason, reason);
    assert.deepEqual(result.next, expected);
    assert.equal(result.later, null);
  }
});

test("later alternatives use an observed upper tail anchored to the same wake and do not invent another sleep cycle", () => {
  const entries = [...history([300, 120, 120, 120, 120]), current()];
  // Weight-one old tail is below the 90th percentile: unsupported alternative.
  assert.equal(build(entries).later, null);
  const variable = [...history([120, 240, 120, 120, 120]), current()];
  const result = build(variable);
  assert.deepEqual(result.next, {
    startEarliest: moment(20, 8).getTime(),
    startLatest: moment(20, 8, 35).getTime(),
  });
  assert.deepEqual(result.later, {
    startEarliest: moment(20, 8, 35).getTime(),
    startLatest: moment(20, 10).getTime(),
  });
  assert.deepEqual(build(variable, moment(20, 12)).later, result.later);
});

test("ongoing sleep retains conditional historical ranges but never predicts an unknown wake time", () => {
  const result = build([
    ...history(),
    current(),
    sleep("running", moment(20, 6, 30)),
  ]);
  assert.equal(result.state, "sleeping");
  assert.equal(result.reason, "sleeping");
  assert.equal(result.awakeMinutes, null);
  assert.deepEqual(result.wakeRange, { min: 105, max: 135 });
  assert.equal(result.next, null);
  assert.equal(result.later, null);
});

test("unknown and stale wake times cannot produce absolute windows while exact 24-hour evidence is explicit", () => {
  assert.equal(build([], undefined, "2026-07-20").reason, "unknownWake");
  assert.equal(build([], undefined, "2026-07-20").next, null);
  const entries = [sleep("old", moment(19, 5), moment(19, 6))];
  const boundary = build(entries, moment(20, 6), "2026-07-20");
  assert.equal(boundary.state, "awake");
  assert.equal(boundary.awakeMinutes, 1440);
  assert.equal(boundary.reason, "windowPassed");
  const stale = build(entries, moment(20, 6, 1), "2026-07-20");
  assert.equal(stale.state, "unknown");
  assert.equal(stale.awakeMinutes, null);
  assert.equal(stale.next, null);
});

test("feeding context is descriptive and never causally changes the personalized wake range", () => {
  const plain = [...history(), current()];
  const feeds = [15, 16, 17, 18, 19].map((day) =>
    feed(`${day}-feed`, moment(day, 7)),
  );
  const result = build([...plain, ...feeds, feed("latest", moment(20, 6, 59))]);
  assert.deepEqual(result.history.feedToSleep, { min: 60, max: 60, days: 5 });
  assert.equal(result.minutesSinceFeed, 1);
  assert.deepEqual(result.wakeRange, build(plain).wakeRange);
  assert.deepEqual(result.next, build(plain).next);
  const ambiguous = build([
    ...plain,
    ...feeds,
    ...[15, 16, 17, 18, 19].map((day) =>
      feed(`${day}-other`, moment(day, 7, 30)),
    ),
  ]);
  assert.equal(ambiguous.history.feedToSleep, null);
});

test("feeds during sleep and running or invalid feed durations do not become feed-to-sleep evidence", () => {
  const entries = [...history(), current()];
  for (const additions of [
    [15, 16, 17, 18, 19].map((day) => feed(`${day}`, moment(day, 5, 30))),
    [15, 16, 17, 18, 19].map((day) => ({
      ...feed(`${day}`, moment(day, 7)),
      feedRunning: true as const,
    })),
    [15, 16, 17, 18, 19].map((day) => ({
      ...feed(`${day}`, moment(day, 7)),
      end: "bad",
    })),
  ])
    assert.equal(build([...entries, ...additions]).history.feedToSleep, null);
  const completed = [15, 16, 17, 18, 19].map((day) => ({
    ...feed(`${day}`, moment(day, 7)),
    end: moment(day, 7, 15).toISOString(),
  }));
  assert.deepEqual(build([...entries, ...completed]).history.feedToSleep, {
    min: 45,
    max: 45,
    days: 5,
  });
});

test("bedtime needs at least three consistent substantial evening sleeps and preserves tonight's actual range", () => {
  const nights = [15, 16, 17, 18, 19].map((day) =>
    sleep(`${day}-night`, moment(day, 20), moment(day + 1, 6)),
  );
  const result = build(nights);
  assert.deepEqual(result.bedtime, {
    startEarliest: moment(20, 19, 45).getTime(),
    startLatest: moment(20, 20, 15).getTime(),
    supportingDays: 5,
  });
  assert.equal(build(nights.slice(0, 2)).bedtime, null);
  const late = build(nights, moment(20, 23));
  assert.deepEqual(late.bedtime, result.bedtime);
  const short = [15, 16, 17, 18, 19].map((day) =>
    sleep(`${day}`, moment(day, 20), moment(day, 21, 59)),
  );
  assert.equal(build(short).bedtime, null);
  const early = [15, 16, 17, 18, 19].map((day) =>
    sleep(`${day}`, moment(day, 16), moment(day, 20)),
  );
  assert.equal(build(early).bedtime, null);
});

test("irregular bedtime and a duplicate night cannot create a reliable bedtime range", () => {
  const variable = [16, 16, 16, 22, 22].map((hour, index) =>
    sleep(`${index}`, moment(15 + index, hour), moment(16 + index, 6)),
  );
  assert.equal(build(variable).bedtime, null);
  const one = sleep("one", moment(19, 20), moment(20, 6));
  assert.equal(
    build([one, { ...one, id: "two" }, { ...one, id: "three" }]).bedtime,
    null,
  );
});

test("overlap touching records and input order do not create extra awake gaps or mutate data", () => {
  const entries = [
    ...history(),
    current(),
    sleep("overlap", moment(19, 5, 30), moment(19, 6)),
    sleep("touch", moment(19, 4, 30), moment(19, 5)),
  ];
  const snapshot = structuredClone(entries);
  const result = build(entries);
  assert.equal(result.history.samples, 5);
  assert.equal(result.history.meanMinutes, 120);
  assert.deepEqual(build([...entries].reverse()), result);
  assert.deepEqual(entries, snapshot);
});

test("invalid future and overnight gaps are excluded and bounded gaps retain their exact endpoints", () => {
  const invalid: Entry[] = [
    {
      ...sleep("bad", moment(19, 6), moment(19, 7)),
      start: "2026-09-31T06:00:00+10:00",
    },
    { ...sleep("unzoned", moment(19, 6)), start: "2026-10-19T06:00:00" },
    sleep("zero", moment(19, 6), moment(19, 6)),
    sleep("reversed", moment(19, 7), moment(19, 6)),
    sleep("future", moment(21, 6)),
    sleep("future-end", moment(20, 6), moment(21, 6)),
    { ...feed("future-feed", moment(21, 6)) },
    { ...feed("bad-feed", moment(19, 6)), start: "invalid" },
  ];
  const result = build(invalid);
  assert.equal(result.state, "unknown");
  assert.equal(result.history.samples, 0);
  assert.equal(result.lastFeed, null);
  for (const [gap, expected] of [
    [9, 0],
    [10, 3],
    [360, 3],
    [361, 0],
  ] as const) {
    const value = build([17, 18, 19].flatMap((day) => pair(day, gap)));
    assert.equal(value.history.samples, expected, `gap ${gap}`);
  }
  const overnight = build([
    sleep("a", moment(18, 21), moment(18, 22)),
    sleep("b", moment(19, 1), moment(19, 2)),
  ]);
  assert.equal(overnight.history.samples, 0);
  const preDawn = build([17, 18, 19].flatMap((day) => pair(day, 60, 4)));
  assert.equal(preDawn.history.samples, 0);
});

test("missing or invalid birth dates retain personal evidence and invalid now returns no fabricated dates", () => {
  for (const birth of ["", "bad", "2026-10-21", "2026-02-30"]) {
    const result = build(undefined, undefined, birth);
    assert.equal(result.age, null);
    assert.equal(result.source, "personal");
    assert.deepEqual(result.wakeRange, { min: 105, max: 135 });
  }
  const result = build(undefined, new Date(NaN), "2026-01-01");
  assert.equal(result.reason, "invalidNow");
  assert.equal(result.next, null);
  assert.equal(result.lastWake, null);
  assert.equal(result.age, null);
  assert.equal(result.bedtime, null);
});

test("sleep prediction on a clock-change day adds real awake minutes to the recorded wake", () => {
  for (const [month, day] of [
    [9, 4],
    [3, 5],
  ] as const) {
    const wake = new Date(2026, month, day, 1, 30);
    const now = new Date(wake.getTime() + 10 * MINUTE);
    const result = build(
      [sleep("today", new Date(wake.getTime() - MINUTE), wake)],
      now,
      "2026-01-01",
    );
    assert.equal(result.awakeMinutes, 10);
    assert.equal(
      result.next?.startEarliest,
      wake.getTime() + result.wakeRange!.min * MINUTE,
    );
    assert.equal(
      result.next?.startLatest,
      wake.getTime() + result.wakeRange!.max * MINUTE,
    );
  }
});

test("personal ranges retain at least thirty minutes at both accepted gap limits", () => {
  for (const [gap, range] of [
    [10, { min: 10, max: 40 }],
    [360, { min: 330, max: 360 }],
  ] as const) {
    const result = build([...history([gap, gap, gap, gap, gap]), current()]);
    assert.deepEqual(result.history.range, range);
    assert.deepEqual(result.wakeRange, range);
  }
});

test("conflicting feed duplicates cannot create order-dependent feed-to-sleep evidence", () => {
  const entries = [
    ...history(),
    current(),
    ...[15, 16, 17, 18, 19].flatMap((day) => [
      feed(`${day}-one`, moment(day, 7)),
      {
        ...feed(`${day}-two`, moment(day, 7)),
        end: moment(day, 7, 15).toISOString(),
      },
    ]),
  ];
  assert.equal(build(entries).history.feedToSleep, null);
  assert.deepEqual(build([...entries].reverse()), build(entries));
  const duplicates = [
    ...history(),
    current(),
    ...[15, 16, 17, 18, 19].flatMap((day) => [
      feed(`${day}-one`, moment(day, 7)),
      feed(`${day}-two`, moment(day, 7)),
    ]),
  ];
  assert.deepEqual(build(duplicates).history.feedToSleep, {
    min: 60,
    max: 60,
    days: 5,
  });
});

test("wake period boundaries choose morning afternoon and evening from actual wake time", () => {
  for (const [hour, period] of [
    [11, "morning"],
    [12, "afternoon"],
    [16, "afternoon"],
    [17, "evening"],
  ] as const) {
    const records = [
      ...[17, 18, 19].flatMap((day) => pair(day, 60, hour)),
      sleep("today", moment(20, hour - 1), moment(20, hour)),
    ];
    const result = build(records, moment(20, hour, 10));
    assert.equal(result.history.period, period);
    assert.equal(result.history.samples, 3);
  }
});

test("daytime sampling includes exact 05:00 wake and 23:00 sleep but excludes adjacent outside clocks", () => {
  for (const [hour, gap, expected] of [
    [5, 60, 3],
    [22, 60, 3],
    [22, 61, 0],
  ] as const) {
    assert.equal(
      build([17, 18, 19].flatMap((day) => pair(day, gap, hour))).history
        .samples,
      expected,
    );
  }
  const justBefore = [17, 18, 19].flatMap((day) => [
    sleep(`${day}-first`, moment(day, 4), moment(day, 4, 59)),
    sleep(`${day}-second`, moment(day, 6), moment(day, 6, 30)),
  ]);
  assert.equal(build(justBefore).history.samples, 0);
});

test("valid birth dates exclude impossible prebirth prediction evidence without changing recorded totals", () => {
  const entries = [
    ...history(),
    current(),
    feed("prebirth-feed", moment(18, 7)),
  ];
  const result = buildSleepGuidance({
    entries,
    birthDate: "2026-10-19",
    now: moment(20, 7),
  });
  assert.equal(result.prediction.history.days, 1);
  assert.equal(result.prediction.history.samples, 1);
  assert.equal(result.prediction.source, "ageOnly");
  assert.equal(result.prediction.lastFeed, null);
  assert.equal(result.recent.recordedDays, 5);
  assert.equal(result.recent.meanRecordedMinutes, 90);
  const invalidBeforeBirth = build(
    [sleep("prebirth", moment(18, 20))],
    moment(20, 7),
    "2026-10-19",
  );
  assert.equal(invalidBeforeBirth.state, "unknown");
  assert.equal(invalidBeforeBirth.reason, "unknownWake");
});

test("representative October UI fixture combines morning wake evidence with exact age and tonight's observed bedtime", () => {
  const entries: Entry[] = [];
  for (let day = 7; day <= 11; day++) {
    entries.push(
      sleep(`${day}-night`, moment(day, 20), moment(day + 1, 6, 30)),
    );
    entries.push(
      sleep(`${day}-morning-wake`, moment(day - 1, 20), moment(day, 6, 30)),
    );
    for (const [start, end] of [
      [540, 600],
      [780, 840],
      [960, 990],
    ])
      entries.push(
        sleep(`${day}-${start}`, moment(day, 0, start), moment(day, 0, end)),
      );
  }
  entries.push(feed("today-feed", moment(12, 7)));
  const result = build(entries, moment(12, 8), "2026-07-02");
  assert.deepEqual(result.age, { days: 102, months: 3, remainingDays: 10 });
  assert.equal(result.history.meanMinutes, 165);
  assert.equal(result.history.days, 5);
  assert.equal(result.history.samples, 10);
  assert.equal(result.awakeMinutes, 90);
  assert.equal(result.minutesSinceFeed, 60);
  assert.deepEqual(result.wakeRange, { min: 135, max: 170 });
  assert.deepEqual(result.next, {
    startEarliest: moment(12, 8, 45).getTime(),
    startLatest: moment(12, 9, 20).getTime(),
  });
  assert.deepEqual(result.bedtime, {
    startEarliest: moment(12, 19, 45).getTime(),
    startLatest: moment(12, 20, 15).getTime(),
    supportingDays: 5,
  });
});

test("positive age blending is capped at fifteen minutes before forming the anchored next window", () => {
  const result = build([...history(), current()], moment(20, 7), "2025-12-20");
  assert.equal(result.age?.months, 10);
  assert.equal(result.source, "personalAndAge");
  assert.deepEqual(result.ageWakeRange, { min: 180, max: 360 });
  assert.deepEqual(result.history.range, { min: 105, max: 135 });
  assert.deepEqual(result.wakeRange, { min: 120, max: 150 });
  assert.deepEqual(result.next, {
    startEarliest: moment(20, 8).getTime(),
    startLatest: moment(20, 8, 30).getTime(),
  });
});
