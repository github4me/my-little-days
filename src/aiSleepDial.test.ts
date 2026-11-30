import test from "node:test";
import assert from "node:assert/strict";
import type { AiSleepPeriod } from "./aiSleep";
import { selectAiSleepDialWindow } from "./aiSleepDial";

process.env.TZ = "Australia/Melbourne";

const moment = (day: number, hour = 0, minute = 0) =>
  new Date(2026, 9, day, hour, minute).getTime();
const period = (
  start: number,
  end: number,
  sootheStart: number | null = null,
  sootheEnd: number | null = null,
): AiSleepPeriod => ({
  sleepStart: new Date(start).toISOString(),
  sleepEnd: new Date(end).toISOString(),
  sootheStart:
    sootheStart === null ? null : new Date(sootheStart).toISOString(),
  sootheEnd: sootheEnd === null ? null : new Date(sootheEnd).toISOString(),
});
const select = (
  now: number,
  periods: readonly AiSleepPeriod[] = [],
  previousStart?: number,
) => selectAiSleepDialWindow({ now, periods, previousStart });

test("first display uses the current half-day when no AI periods are available", () => {
  assert.deepEqual(select(moment(14, 11, 35)), {
    start: moment(14),
    end: moment(14, 12),
  });
  assert.deepEqual(select(moment(14, 12)), {
    start: moment(14, 12),
    end: moment(15),
  });
});

test("current sleep and the first upcoming sleep shift the dial together past noon", () => {
  const periods = Object.freeze([
    Object.freeze(period(moment(14, 11, 33), moment(14, 11, 50))),
    Object.freeze(
      period(
        moment(14, 14),
        moment(14, 15),
        moment(14, 13, 45),
        moment(14, 14),
      ),
    ),
  ]);
  const original = JSON.stringify(periods);
  assert.deepEqual(select(moment(14, 11, 35), periods), {
    start: moment(14, 4),
    end: moment(14, 16),
  });
  assert.equal(JSON.stringify(periods), original);
});

test("unsorted whole-day periods select the first future sleep not the last sleep", () => {
  const periods = Object.freeze([
    Object.freeze(period(moment(14, 22), moment(15, 7))),
    Object.freeze(period(moment(14, 14), moment(14, 15))),
    Object.freeze(period(moment(14, 8), moment(14, 10))),
    Object.freeze(period(moment(14, 18), moment(14, 19))),
  ]);
  assert.deepEqual(select(moment(14, 11, 35), periods), {
    start: moment(14, 4),
    end: moment(14, 16),
  });
  assert.equal(periods[0].sleepStart, new Date(moment(14, 22)).toISOString());
});

test("a sleep starting exactly now is current and the following sleep is included", () => {
  assert.deepEqual(
    select(moment(14, 11), [
      period(moment(14, 11), moment(14, 12)),
      period(moment(14, 14), moment(14, 15)),
    ]),
    { start: moment(14, 4), end: moment(14, 16) },
  );
});

test("a predicted end exactly on the dial boundary does not add a step", () => {
  assert.deepEqual(
    select(moment(14, 10), [period(moment(14, 11), moment(14, 12))]),
    { start: moment(14), end: moment(14, 12) },
  );
});

test("current sleep alone advances the dial when its remaining duration crosses noon", () => {
  assert.deepEqual(
    select(moment(14, 11, 35), [
      period(moment(14, 11, 33), moment(14, 13, 15)),
    ]),
    { start: moment(14, 4), end: moment(14, 16) },
  );
});

test("the dial takes multiple four-hour steps to fit the next overnight sleep", () => {
  const periods = [
    period(
      moment(14, 23, 45),
      moment(15, 6),
      moment(14, 23, 30),
      moment(14, 23, 45),
    ),
  ];
  assert.deepEqual(select(moment(14, 23, 30), periods), {
    start: moment(14, 20),
    end: moment(15, 8),
  });
});

test("retained bounds do not reset at noon or midnight when predictions disappear", () => {
  for (const now of [moment(14, 11, 59), moment(14, 12), moment(14, 12, 1)]) {
    assert.deepEqual(select(now, [], moment(14, 4)), {
      start: moment(14, 4),
      end: moment(14, 16),
    });
  }
  for (const now of [moment(14, 23, 59), moment(15), moment(15, 0, 1)]) {
    assert.deepEqual(select(now, [], moment(14, 20)), {
      start: moment(14, 20),
      end: moment(15, 8),
    });
  }
});

test("an earlier replacement prediction never shifts a retained dial backward", () => {
  assert.deepEqual(
    select(
      moment(14, 11, 35),
      [period(moment(14, 11, 45), moment(14, 12))],
      moment(14, 4),
    ),
    { start: moment(14, 4), end: moment(14, 16) },
  );
});

test("now reaching the exclusive end advances exactly one four-hour step", () => {
  assert.deepEqual(select(moment(14, 16), [], moment(14, 4)), {
    start: moment(14, 8),
    end: moment(14, 20),
  });
});

test("a stale retained window catches up without iterating through missed days", () => {
  assert.deepEqual(select(moment(28, 17, 35), [], moment(1, 4)), {
    start: moment(28, 8),
    end: moment(28, 20),
  });
});

test("an unfittable long sleep keeps now visible and never rewrites AI endpoints", () => {
  const item = Object.freeze(period(moment(14, 23), moment(15, 10)));
  const original = { ...item };
  const result = select(moment(14, 22, 30), [item]);
  assert.deepEqual(result, { start: moment(14, 20), end: moment(15, 8) });
  assert.ok(result!.start <= moment(14, 22, 30));
  assert.ok(result!.end > moment(14, 22, 30));
  assert.deepEqual(item, original);
});

test("an unfittable current sleep does not force the window start beyond now", () => {
  assert.deepEqual(
    select(moment(14, 3, 30), [period(moment(14, 1), moment(14, 16))]),
    { start: moment(14), end: moment(14, 12) },
  );
});

test("malformed and expired AI intervals cannot move the display window", () => {
  const malformed = {
    ...period(moment(14, 14), moment(14, 15)),
    sleepStart: "invalid",
  };
  assert.deepEqual(
    select(moment(14, 11), [
      malformed,
      {
        ...malformed,
        sleepStart: new Date(moment(14, 14)).toISOString(),
        sleepEnd: "invalid",
      },
      period(moment(14, 15), moment(14, 14)),
      period(moment(14, 9), moment(14, 11)),
    ]),
    { start: moment(14), end: moment(14, 12) },
  );
});

test("invalid future or misaligned previous starts fall back to the current half-day", () => {
  for (const previousStart of [
    NaN,
    Infinity,
    moment(14, 12),
    moment(14, 3),
    moment(14, 4, 1),
    moment(14, 4) + 1,
  ]) {
    assert.deepEqual(select(moment(14, 11), [], previousStart), {
      start: moment(14),
      end: moment(14, 12),
    });
  }
  for (const now of [NaN, Infinity, -Infinity, 1e20])
    assert.equal(select(now), null);
});

test("spring and autumn windows remain twelve local hours across midnight", () => {
  const cases = [
    { month: 9, day: 4, hours: 11 },
    { month: 3, day: 5, hours: 13 },
  ];
  for (const { month, day, hours } of cases) {
    const now = new Date(2026, month, day, 0, 30).getTime();
    const start = new Date(2026, month, day - 1, 20).getTime();
    const end = new Date(2026, month, day, 8).getTime();
    assert.deepEqual(select(now, [], start), { start, end });
    assert.equal((end - start) / 3_600_000, hours);
  }
});

test("four-hour forward steps use local clocks across a daylight-saving transition", () => {
  const now = new Date(2026, 9, 4, 3, 30).getTime();
  const previousStart = new Date(2026, 9, 3, 16).getTime();
  const result = select(
    now,
    [
      period(
        new Date(2026, 9, 4, 3, 45).getTime(),
        new Date(2026, 9, 4, 5).getTime(),
      ),
    ],
    previousStart,
  );
  assert.deepEqual(result, {
    start: new Date(2026, 9, 3, 20).getTime(),
    end: new Date(2026, 9, 4, 8).getTime(),
  });
});
