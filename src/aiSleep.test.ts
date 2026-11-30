import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import {
  AI_SLEEP_CONSENT_VERSION,
  buildAiSleepInput,
  validateAiSleepResponse,
  validateAiSleepPreviousEstimate,
  aiSleepDayBounds,
  type AiSleepRequest,
  type AiSleepResponse,
} from "./aiSleep";

const scope = { familyId: null, membershipId: null, historyId: null };
const at = "2026-10-12T04:00:00.000Z";
const build = (
  entries: Entry[] = [],
  overrides: Partial<Parameters<typeof buildAiSleepInput>[0]> = {},
) =>
  buildAiSleepInput({
    entries,
    birthDate: "2026-07-01",
    now: new Date(at),
    timeZone: "Australia/Melbourne",
    scope,
    ...overrides,
  });
const sleep = (start: string, end?: string): Entry => ({
  id: "private-record-id",
  type: "sleep",
  start,
  ...(end ? { end } : {}),
  note: "Private medical note",
});
const feed = (start = "2026-10-12T03:00:00Z"): Entry => ({
  id: "private-feed-id",
  type: "feed",
  start,
  feedKind: "formula",
  amount: 120,
  note: "Private text",
});
function request(): AiSleepRequest {
  const result = build();
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("fixture");
  return {
    ...result.input,
    inputRevision: "a".repeat(64),
    previousEstimate: null,
  };
}
const response = (): AiSleepResponse => ({
  schemaVersion: 3,
  inputRevision: "a".repeat(64),
  status: "ready",
  generatedAt: at,
  expiresAt: "2026-10-12T13:00:00Z",
  periods: [
    {
      sootheStart: "2026-10-12T04:40:00Z",
      sootheEnd: "2026-10-12T04:50:00Z",
      sleepStart: "2026-10-12T05:00:00Z",
      sleepEnd: "2026-10-12T06:00:00Z",
    },
  ],
});

for (const [week, instant, cutoff, todayStart, baselineHours, ageDays] of [
  [
    "ordinary",
    "2026-10-12T04:00:00Z",
    "2026-10-04T13:00:00Z",
    "2026-10-11T13:00:00Z",
    168,
    284,
  ],
  [
    "DST-forward",
    "2026-10-05T01:00:00Z",
    "2026-09-27T14:00:00Z",
    "2026-10-04T13:00:00Z",
    167,
    277,
  ],
  [
    "DST-backward",
    "2026-04-06T02:00:00Z",
    "2026-03-29T13:00:00Z",
    "2026-04-05T14:00:00Z",
    169,
    95,
  ],
] as const) {
  test(`AI input includes seven complete local days plus today across the ${week} week and preserves cutoff sleep endpoints`, () => {
    const boundary = Date.parse(cutoff);
    const iso = (milliseconds: number) => new Date(milliseconds).toISOString();
    const result = build(
      [
        feed(instant),
        feed(todayStart),
        feed(iso(Date.parse(todayStart) - 1)),
        feed(cutoff),
        feed(iso(boundary - 1)),
        sleep(iso(boundary - 3_600_000), iso(boundary + 3_600_000)),
        sleep(iso(boundary - 7_200_000), cutoff),
      ],
      { birthDate: "2026-01-01", now: new Date(instant) },
    );
    assert.ok(result.ok);
    assert.equal(result.input.ageDays, ageDays);
    assert.equal(result.input.schemaVersion, 3);
    assert.equal(
      (aiSleepDayBounds("Australia/Melbourne", Date.parse(instant)).todayStart -
        Date.parse(result.input.records[1].start)) /
        3_600_000,
      baselineHours,
    );
    assert.deepEqual(
      result.input.records.map(({ kind, start, end }) => ({
        kind,
        start,
        end,
      })),
      [
        {
          kind: "sleep",
          start: iso(boundary - 3_600_000),
          end: iso(boundary + 3_600_000),
        },
        { kind: "feed", start: iso(boundary), end: null },
        { kind: "feed", start: iso(Date.parse(todayStart) - 1), end: null },
        { kind: "feed", start: iso(Date.parse(todayStart)), end: null },
        { kind: "feed", start: iso(Date.parse(instant)), end: null },
      ],
    );
  });
}

test("AI seven-day baseline does not expire oldest-day records as today's clock advances", () => {
  const entries = [feed("2026-09-28T12:30:00+10:00")];
  const earlier = build(entries, { now: new Date("2026-10-05T01:00:00Z") });
  const later = build(entries, { now: new Date("2026-10-05T03:00:00Z") });
  assert.ok(earlier.ok && later.ok);
  assert.equal(earlier.input.records.length, 1);
  assert.deepEqual(later.input.records, earlier.input.records);
  assert.equal(later.revisionSource, earlier.revisionSource);
  assert.notEqual(later.input.now, earlier.input.now);
});

test("AI seven-day baseline advances only at local midnight and keeps the current overnight sleep intact", () => {
  const entries = [
    feed("2026-10-05T00:00:00+11:00"),
    feed("2026-10-06T00:00:00+11:00"),
    sleep("2026-10-12T23:45:00+11:00"),
  ];
  const before = build(entries, { now: new Date("2026-10-12T12:59:59.999Z") });
  const midnight = build(entries, { now: new Date("2026-10-12T13:00:00Z") });
  assert.ok(before.ok && midnight.ok);
  assert.equal(before.input.records.length, 3);
  assert.deepEqual(midnight.input.records, before.input.records.slice(1));
  assert.deepEqual(midnight.input.records.at(-1), {
    kind: "sleep",
    start: "2026-10-12T12:45:00.000Z",
    end: null,
    ongoing: true,
    feedKind: null,
    amountMl: null,
  });
  assert.equal(midnight.input.ageDays, before.input.ageDays + 1);
  assert.notEqual(midnight.revisionSource, before.revisionSource);
});

test("AI input age respects explicit timezone, leap day and birth-day zero", () => {
  for (const [birthDate, now, timeZone, days] of [
    ["2024-02-29", "2025-02-28T13:00:00Z", "UTC", 365],
    ["2026-10-12", at, "Australia/Melbourne", 0],
    ["2026-10-11", at, "America/Los_Angeles", 0],
  ] as const) {
    const result = build([], { birthDate, now: new Date(now), timeZone });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.input.ageDays, days);
  }
  for (const birthDate of ["", "2026-02-30", "2026-10-13", "2010-01-01"])
    assert.deepEqual(build([], { birthDate }), {
      ok: false,
      reason: "birth_date",
    });
  assert.deepEqual(build([], { timeZone: "+11:00" }), {
    ok: false,
    reason: "time_zone",
  });
  assert.deepEqual(build([], { timeZone: "Not/AZone" }), {
    ok: false,
    reason: "time_zone",
  });
  assert.deepEqual(build([], { now: new Date(NaN) }), {
    ok: false,
    reason: "time_zone",
  });
});

test("AI input minimizes records, collapses breast side, preserves ongoing state and never sends notes or IDs", () => {
  const result = build([
    sleep("2026-10-12T03:30:00Z"),
    {
      ...feed(),
      feedKind: "breast-left",
      amount: undefined,
      feedRunning: true,
    },
    feed("2026-10-12T02:00:00Z"),
    { id: "growth", type: "growth", start: at, weight: 6, note: "private" },
  ]);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.input.records, [
    {
      kind: "feed",
      start: "2026-10-12T02:00:00.000Z",
      end: null,
      ongoing: false,
      feedKind: "formula",
      amountMl: 120,
    },
    {
      kind: "feed",
      start: "2026-10-12T03:00:00.000Z",
      end: null,
      ongoing: true,
      feedKind: "breast",
      amountMl: null,
    },
    {
      kind: "sleep",
      start: "2026-10-12T03:30:00.000Z",
      end: null,
      ongoing: true,
      feedKind: null,
      amountMl: null,
    },
  ]);
  for (const forbidden of [
    "private",
    "Private",
    "note",
    "birthDate",
    "breast-left",
    "weight",
  ])
    assert.equal(
      JSON.stringify(result.input).includes(forbidden),
      false,
      forbidden,
    );
  assert.equal(result.input.consentVersion, AI_SLEEP_CONSENT_VERSION);
});

test("AI revision is stable for advancing clock and input order, but changes for local midnight or real records", () => {
  const a = build([
    feed(),
    sleep("2026-10-12T01:00:00Z", "2026-10-12T02:00:00Z"),
  ]);
  const b = build(
    [
      sleep("2026-10-12T01:00:00Z", "2026-10-12T02:00:00Z"),
      { ...feed(), id: "other", note: "changed private note" },
    ],
    { now: new Date("2026-10-12T04:01:00Z") },
  );
  const c = build([{ ...feed(), amount: 125 }]);
  const d = build([feed()], { now: new Date("2026-10-12T13:00:00Z") });
  assert.ok(a.ok && b.ok && c.ok && d.ok);
  assert.equal(a.revisionSource, b.revisionSource);
  assert.notEqual(a.input.now, b.input.now);
  assert.notEqual(a.revisionSource, c.revisionSource);
  assert.notEqual(c.revisionSource, d.revisionSource);
});

test("AI input rejects invalid records and partial family scope instead of silently inventing or truncating data", () => {
  for (const entries of [
    [sleep("bad")],
    [sleep("2026-10-12T03:00:00Z", "2026-10-12T02:00:00Z")],
    [sleep("2026-10-12T05:00:00Z")],
    [sleep("2026-10-12T03:00:00Z", "2026-10-12T05:00:00Z")],
    [sleep("2026-10-04T00:00:00Z", "2026-10-05T05:00:00Z")],
    [{ ...feed(), amount: NaN }],
    [{ ...feed(), feedKind: undefined }],
    [{ ...feed(), feedRunning: true as const, end: at }],
  ])
    assert.equal(build(entries).ok, false);
  assert.deepEqual(build([], { scope: { ...scope, familyId: "id" } }), {
    ok: false,
    reason: "scope",
  });
  assert.deepEqual(build(Array.from({ length: 513 }, () => feed())), {
    ok: false,
    reason: "too_many_records",
  });
  const zero = build([sleep(at, at)]);
  assert.ok(zero.ok);
  assert.deepEqual(zero.input.records, []);
});

test("AI input accepts precise size, age, bottle amount and cross-boundary limits but rejects adjacent overflow", () => {
  const full = build(
    Array.from({ length: 512 }, () => feed()),
    {
      birthDate: "2020-10-12",
    },
  );
  assert.ok(full.ok);
  assert.equal(full.input.ageDays, 2191);
  assert.equal(full.input.records.length, 512);
  assert.deepEqual(build([], { birthDate: "2020-10-11" }), {
    ok: false,
    reason: "birth_date",
  });
  for (const amount of [0, 2000]) {
    const result = build([{ ...feed(), amount }]);
    assert.ok(result.ok);
    assert.equal(result.input.records[0].amountMl, amount);
  }
  for (const amount of [-1, 2001])
    assert.deepEqual(build([{ ...feed(), amount }]), {
      ok: false,
      reason: "record_feed",
    });
  const boundary = build([
    sleep("2026-10-04T04:00:01Z", "2026-10-05T04:00:01Z"),
  ]);
  assert.ok(boundary.ok);
  assert.equal(boundary.input.records[0].start, "2026-10-04T04:00:01.000Z");
  assert.deepEqual(
    build([sleep("2026-10-04T04:00:00.999Z", "2026-10-05T04:00:01Z")]),
    { ok: false, reason: "record_duration" },
  );
});

test("AI response accepts exact cloud periods without modifying or generating times", () => {
  const value = response();
  assert.strictEqual(
    validateAiSleepResponse(value, request(), Date.parse(at)),
    value,
  );
  assert.deepEqual(value.periods[0], {
    sootheStart: "2026-10-12T04:40:00Z",
    sootheEnd: "2026-10-12T04:50:00Z",
    sleepStart: "2026-10-12T05:00:00Z",
    sleepEnd: "2026-10-12T06:00:00Z",
  });
  const overnight = response();
  overnight.periods[0] = {
    sootheStart: "2026-10-12T11:00:00Z",
    sootheEnd: "2026-10-12T11:30:00Z",
    sleepStart: "2026-10-12T12:00:00Z",
    sleepEnd: "2026-10-12T13:00:00.0000000Z",
  };
  assert.strictEqual(
    validateAiSleepResponse(overnight, request(), Date.parse(at)),
    overnight,
  );
});

test("AI input still refuses overlong timers without repairing historical records", () => {
  for (const entries of [
    [sleep("2026-10-11T03:59:59.999Z")],
    [{ ...feed("2026-10-11T03:59:59.999Z"), feedRunning: true as const }],
    [{ ...feed("2026-10-11T03:59:59.999Z"), end: at }],
  ])
    assert.equal(build(entries).ok, false);
  const adjacent = build([
    sleep("2026-10-12T01:00:00Z", "2026-10-12T02:00:00Z"),
    sleep("2026-10-12T02:00:00Z", "2026-10-12T03:00:00Z"),
  ]);
  assert.ok(adjacent.ok);
  assert.equal(
    adjacent.input.records.length,
    2,
    "recorded boundaries remain separate, not merged",
  );
  for (const entry of [
    sleep("2026-10-11T04:00:00Z"),
    { ...feed("2026-10-11T04:00:00Z"), feedRunning: true as const },
  ]) {
    const allowed = build([entry]);
    assert.ok(allowed.ok);
    assert.equal(allowed.input.records[0].ongoing, true);
    assert.equal(allowed.input.records[0].end, null);
  }
});

for (const [name, first, second] of [
  [
    "closed",
    sleep("2026-10-12T12:00:00+11:00", "2026-10-12T13:00:00+11:00"),
    sleep("2026-10-12T01:59:59.999Z", "2026-10-12T03:00:00Z"),
  ],
  [
    "ongoing",
    sleep("2026-10-12T12:00:00+11:00"),
    sleep("2026-10-12T02:00:00Z", "2026-10-12T03:00:00Z"),
  ],
  [
    "duplicate",
    sleep("2026-10-12T12:00:00+11:00", "2026-10-12T14:00:00+11:00"),
    {
      ...sleep("2026-10-12T01:00:00Z", "2026-10-12T03:00:00Z"),
      id: "another-private-id",
    },
  ],
] as const) {
  test(`AI input forwards ${name} sleep overlaps unchanged for model judgment`, () => {
    const entries = [second, feed("2026-10-12T01:30:00Z"), first];
    const original = structuredClone(entries);
    entries.forEach(Object.freeze);
    Object.freeze(entries);
    const result = build(entries);
    assert.ok(result.ok);
    assert.equal(result.input.records.length, 3);
    assert.deepEqual(
      result.input.records.filter((record) => record.kind === "sleep"),
      [
        {
          kind: "sleep",
          start: "2026-10-12T01:00:00.000Z",
          end:
            name === "ongoing"
              ? null
              : name === "closed"
                ? "2026-10-12T02:00:00.000Z"
                : "2026-10-12T03:00:00.000Z",
          ongoing: name === "ongoing",
          feedKind: null,
          amountMl: null,
        },
        {
          kind: "sleep",
          start:
            name === "closed"
              ? "2026-10-12T01:59:59.999Z"
              : name === "ongoing"
                ? "2026-10-12T02:00:00.000Z"
                : "2026-10-12T01:00:00.000Z",
          end: "2026-10-12T03:00:00.000Z",
          ongoing: false,
          feedKind: null,
          amountMl: null,
        },
      ],
    );
    assert.deepEqual(
      result.input.records.filter((record) => record.kind === "feed"),
      [
        {
          kind: "feed",
          start: "2026-10-12T01:30:00.000Z",
          end: null,
          ongoing: false,
          feedKind: "formula",
          amountMl: 120,
        },
      ],
    );
    assert.equal(result.revisionSource.includes("private"), false);
    assert.deepEqual(entries, original);
  });
}

test("AI input accepts coincident feeds and exactly adjacent sleeps without local conflict details", () => {
  const result = build([
    sleep("2026-10-12T01:00:00Z", "2026-10-12T02:00:00Z"),
    feed("2026-10-12T01:00:00Z"),
    { ...feed("2026-10-12T01:30:00Z"), end: "2026-10-12T02:30:00Z" },
    sleep("2026-10-12T02:00:00Z", "2026-10-12T03:00:00Z"),
    sleep("2026-10-12T04:00:00Z"),
  ]);
  assert.ok(result.ok);
  assert.equal(result.input.records.length, 5);
  assert.equal("overlap" in result, false);
  assert.equal("overlap" in result.input, false);
  assert.equal(result.input.records.at(-1)?.end, null);
});

test("AI response rejects malformed, wrong-revision, explanation-bearing, expired and excessive output", () => {
  for (const value of [
    null,
    "refusal",
    { ...response(), inputRevision: "b".repeat(64) },
    { ...response(), explanation: "Do not expose this" },
    { ...response(), generatedAt: "2026-02-30T04:00:00Z" },
    { ...response(), generatedAt: "2026-10-12T03:54:59Z" },
    { ...response(), generatedAt: "2026-10-12T04:05:01Z" },
    { ...response(), expiresAt: at },
    { ...response(), expiresAt: "2026-10-12T04:30:01Z" },
    {
      ...response(),
      periods: Array.from({ length: 25 }, () => response().periods[0]),
    },
  ])
    assert.equal(
      validateAiSleepResponse(value, request(), Date.parse(at)),
      null,
    );
  assert.equal(
    validateAiSleepResponse(
      response(),
      request(),
      Date.parse("2026-10-12T13:00:00Z"),
    ),
    null,
  );
});

test("AI response rejects reversed, overlapping or beyond-horizon times without sorting or shifting", () => {
  for (const patch of [
    { sootheStart: "2026-10-12T00:59:59Z" },
    { sootheEnd: "2026-10-12T04:39:59Z" },
    { sootheEnd: "2026-10-12T04:40:00Z" },
    { sootheEnd: "2026-10-12T05:00:01Z" },
    { sleepEnd: "2026-10-12T05:00:00Z" },
    { sleepStart: "2026-10-12T13:00:00Z", sleepEnd: "2026-10-12T14:00:00Z" },
    { sleepEnd: "2026-10-13T01:00:00.001Z" },
    { sleepStart: "not a date" },
    { extra: "model prose" },
  ]) {
    const value = response();
    Object.assign(value.periods[0], patch);
    const before = JSON.stringify(value);
    assert.equal(
      validateAiSleepResponse(value, request(), Date.parse(at)),
      null,
      JSON.stringify(patch),
    );
    assert.equal(JSON.stringify(value), before);
  }
  const overlapped = response();
  overlapped.periods.push({
    ...overlapped.periods[0],
    sleepStart: "2026-10-12T06:00:00Z",
    sleepEnd: "2026-10-12T07:00:00Z",
  });
  assert.equal(
    validateAiSleepResponse(overlapped, request(), Date.parse(at)),
    null,
  );
});

test("AI input excludes independently dated old malformed history but reports bounded current-record reasons", () => {
  const old = build([
    { ...feed("2026-08-01T00:00:00Z"), end: "bad" },
    sleep("bad", "2026-08-01T00:00:00Z"),
  ]);
  assert.ok(old.ok);
  assert.deepEqual(old.input.records, []);
  assert.equal(old.input.schemaVersion, 3);
  const cases: [Entry[], string][] = [
    [[sleep("bad")], "record_timestamp"],
    [[feed("2026-10-12T04:00:00.001Z")], "record_future"],
    [[sleep("2026-10-11T03:59:59Z")], "record_duration"],
    [[{ ...feed(), amount: NaN }], "record_feed"],
    [[{ ...feed(), feedRunning: true, end: at }], "record_state"],
  ];
  for (const [entries, reason] of cases)
    assert.deepEqual(build(entries), {
      ok: false,
      reason,
    });
});

test("AI remaining-day calendar bounds use DST-safe midnight expiry and reject a late next-day response", () => {
  for (const [instant, hours, expectedEnd] of [
    ["2026-10-04T00:00:00Z", 23, "2026-10-04T13:00:00.000Z"],
    ["2026-04-05T00:00:00Z", 25, "2026-04-05T14:00:00.000Z"],
  ] as const) {
    const bounds = aiSleepDayBounds("Australia/Melbourne", Date.parse(instant));
    assert.equal((bounds.todayEnd - bounds.todayStart) / 3_600_000, hours);
    assert.equal(new Date(bounds.todayEnd).toISOString(), expectedEnd);
    const req = { ...request(), now: instant };
    const value = response();
    value.generatedAt = instant;
    value.expiresAt = expectedEnd;
    const iso = (minutes: number) =>
      new Date(Date.parse(instant) + minutes * 60000).toISOString();
    value.periods = [
      {
        sootheStart: iso(0),
        sootheEnd: iso(5),
        sleepStart: iso(10),
        sleepEnd: expectedEnd,
      },
    ];
    assert.strictEqual(
      validateAiSleepResponse(value, req, Date.parse(instant)),
      value,
    );
    const overflow = structuredClone(value);
    overflow.periods[0].sleepEnd = new Date(bounds.todayEnd + 1).toISOString();
    assert.equal(
      validateAiSleepResponse(overflow, req, Date.parse(instant)),
      null,
    );
  }
  const valid = response();
  for (const patch of [
    { expiresAt: "2026-10-12T12:59:59.999Z" },
    { expiresAt: "2026-10-12T13:00:00.001Z" },
    { generatedAt: "2026-10-12T13:00:00Z" },
    { schemaVersion: 1 },
  ])
    assert.equal(
      validateAiSleepResponse(
        { ...valid, ...patch },
        request(),
        Date.parse(at),
      ),
      null,
    );
  assert.equal(
    validateAiSleepResponse(
      valid,
      request(),
      Date.parse("2026-10-12T13:00:00Z"),
    ),
    null,
  );
});

test("AI previous estimate accepts only bounded same-day plan context without arbitrary fields", () => {
  const prior = { generatedAt: at, periods: response().periods };
  assert.strictEqual(
    validateAiSleepPreviousEstimate(
      prior,
      "Australia/Melbourne",
      Date.parse(at),
    ),
    prior,
  );
  for (const value of [
    { ...prior, generatedAt: "2026-10-11T12:59:59Z" },
    { ...prior, generatedAt: "2026-10-12T04:00:00.001Z" },
    { ...prior, notes: "private" },
    { ...prior, periods: [{ ...prior.periods[0], extra: "model prose" }] },
  ])
    assert.equal(
      validateAiSleepPreviousEstimate(
        value,
        "Australia/Melbourne",
        Date.parse(at),
      ),
      null,
    );
});

test("AI v3 returns future estimates only and never requires or rewrites database sleep history", () => {
  const result = build([
    sleep("2026-10-12T01:00:23Z", "2026-10-12T02:00:58Z"),
    sleep("2026-10-12T01:30:00Z", "2026-10-12T02:30:00Z"),
  ]);
  assert.ok(result.ok);
  const req = { ...request(), ...result.input };
  const before = structuredClone(req.records);
  const forecast = response();
  assert.strictEqual(
    validateAiSleepResponse(forecast, req, Date.parse(at)),
    forecast,
  );
  assert.deepEqual(req.records, before);
  assert.equal(req.schemaVersion, 3);
  assert.equal(req.consentVersion, "sleep-ai-v2");
  forecast.periods.unshift({
    sleepStart: before[0].start,
    sleepEnd: before[0].end!,
    sootheStart: null,
    sootheEnd: null,
  });
  assert.equal(validateAiSleepResponse(forecast, req, Date.parse(at)), null);
  assert.equal(
    validateAiSleepResponse(
      { ...response(), schemaVersion: 2 },
      req,
      Date.parse(at),
    ),
    null,
  );
});

test("AI remaining-day forecast is bounded by now to local midnight at minute precision", () => {
  const req = { ...request(), now: "2026-10-12T04:00:59.999Z" };
  const value = response();
  value.generatedAt = req.now;
  value.periods[0] = {
    sootheStart: "2026-10-12T04:00:00Z",
    sootheEnd: "2026-10-12T04:01:00Z",
    sleepStart: "2026-10-12T04:02:00Z",
    sleepEnd: "2026-10-12T13:00:00Z",
  };
  assert.strictEqual(
    validateAiSleepResponse(value, req, Date.parse(req.now)),
    value,
  );
  for (const patch of [
    { sootheStart: "2026-10-12T03:59:59.999Z" },
    { sleepEnd: "2026-10-12T13:00:00.001Z" },
    { sleepStart: "2026-10-12T03:59:59.999Z" },
    { sleepStart: "2026-10-12T13:00:00Z" },
  ]) {
    const invalid = structuredClone(value);
    Object.assign(invalid.periods[0], patch);
    assert.equal(
      validateAiSleepResponse(invalid, req, Date.parse(req.now)),
      null,
      JSON.stringify(patch),
    );
  }
});

test("AI ongoing continuation begins now without invented settling and does not echo its recorded start", () => {
  const active = request();
  active.now = "2026-10-12T04:00:40Z";
  active.records.push({
    kind: "sleep",
    start: "2026-10-12T03:30:00Z",
    end: null,
    ongoing: true,
    feedKind: null,
    amountMl: null,
  });
  const value = response();
  value.generatedAt = active.now;
  value.periods.unshift({
    sleepStart: "2026-10-12T04:00:00Z",
    sleepEnd: "2026-10-12T04:30:00Z",
    sootheStart: null,
    sootheEnd: null,
  });
  assert.strictEqual(
    validateAiSleepResponse(value, active, Date.parse(active.now)),
    value,
  );
  for (const patch of [
    { sleepStart: active.records[0].start },
    { sleepStart: "2026-10-12T04:01:00Z" },
    { sleepEnd: active.now },
    { sootheStart: "2026-10-12T04:00:00Z" },
  ]) {
    const invalid = structuredClone(value);
    Object.assign(invalid.periods[0], patch);
    assert.equal(
      validateAiSleepResponse(invalid, active, Date.parse(active.now)),
      null,
      JSON.stringify(patch),
    );
  }
  assert.equal(
    validateAiSleepResponse(
      value,
      { ...active, records: [] },
      Date.parse(active.now),
    ),
    null,
  );
  const secondNull = structuredClone(value);
  secondNull.periods[1].sootheStart = secondNull.periods[1].sootheEnd = null;
  assert.equal(
    validateAiSleepResponse(secondNull, active, Date.parse(active.now)),
    null,
  );
  const split = structuredClone(value);
  split.periods = [
    { ...value.periods[0], sleepEnd: "2026-10-12T04:00:45Z" },
    { ...value.periods[0], sleepStart: "2026-10-12T04:00:50Z" },
  ];
  assert.equal(
    validateAiSleepResponse(split, active, Date.parse(active.now)),
    null,
    "only the first period may continue a timer, even for disjoint sub-minute periods",
  );
});

test("AI equivalent UTC and local-offset forecasts share minute-start and exact-now end boundaries", () => {
  for (const [hour, offset, previousMinute] of [
    ["04", "Z", "2026-10-12T03:59:59.999Z"],
    ["15", "+11:00", "2026-10-12T14:59:59.999+11:00"],
  ] as const) {
    const instant = (seconds: string) =>
      `2026-10-12T${hour}:00:${seconds}${offset}`;
    const req = { ...request(), now: instant("40") };
    const value = {
      ...response(),
      generatedAt: req.now,
      periods: [
        {
          sootheStart: instant("00"),
          sootheEnd: instant("05"),
          sleepStart: instant("10"),
          sleepEnd: instant("40.001"),
        },
      ],
    };
    const original = structuredClone(value);
    assert.strictEqual(
      validateAiSleepResponse(value, req, Date.parse(req.now)),
      value,
      offset,
    );
    assert.deepEqual(value, original, "validation does not rewrite timestamps");
    assert.deepEqual(
      Object.values(value.periods[0]).map((time) => Date.parse(time)),
      [
        "2026-10-12T04:00:00Z",
        "2026-10-12T04:00:05Z",
        "2026-10-12T04:00:10Z",
        "2026-10-12T04:00:40.001Z",
      ].map((time) => Date.parse(time)),
      "UTC and local offsets describe the same accepted instants",
    );
    for (const patch of [
      { sootheStart: previousMinute },
      { sleepEnd: instant("40") },
      { sleepEnd: instant("39.999") },
    ]) {
      const invalid = structuredClone(value);
      Object.assign(invalid.periods[0], patch);
      assert.equal(
        validateAiSleepResponse(invalid, req, Date.parse(req.now)),
        null,
        JSON.stringify(patch),
      );
    }
    const ongoingRequest = {
      ...req,
      records: [
        {
          kind: "sleep" as const,
          start: "2026-10-12T03:30:00Z",
          end: null,
          ongoing: true,
          feedKind: null,
          amountMl: null,
        },
      ],
    };
    const current = {
      ...value,
      periods: [
        {
          ...value.periods[0],
          sleepStart: instant("00"),
          sootheStart: null,
          sootheEnd: null,
        },
      ],
    };
    assert.strictEqual(
      validateAiSleepResponse(current, ongoingRequest, Date.parse(req.now)),
      current,
    );
    current.periods[0].sleepStart = previousMinute;
    assert.equal(
      validateAiSleepResponse(current, ongoingRequest, Date.parse(req.now)),
      null,
      "a current-sleep remainder cannot begin in the preceding minute",
    );
  }
});

test("AI remaining-day output preserves strict chronology, settling requirements and period count", () => {
  const emptyReady = { ...response(), periods: [] };
  assert.strictEqual(
    validateAiSleepResponse(emptyReady, request(), Date.parse(at)),
    emptyReady,
  );
  const value = response();
  value.periods = Array.from({ length: 24 }, (_, i) => {
    const iso = (minutes: number) =>
      new Date(Date.parse(at) + (i * 20 + minutes) * 60000).toISOString();
    return {
      sootheStart: iso(0),
      sootheEnd: iso(2),
      sleepStart: iso(5),
      sleepEnd: iso(20),
    };
  });
  assert.strictEqual(
    validateAiSleepResponse(value, request(), Date.parse(at)),
    value,
  );
  for (const invalid of [
    {
      ...value,
      periods: [
        ...value.periods,
        {
          sootheStart: "2026-10-12T12:00:00Z",
          sootheEnd: "2026-10-12T12:02:00Z",
          sleepStart: "2026-10-12T12:05:00Z",
          sleepEnd: "2026-10-12T12:20:00Z",
        },
      ],
    },
    {
      ...value,
      periods: [
        { ...value.periods[0], sootheStart: null },
        ...value.periods.slice(1),
      ],
    },
    {
      ...value,
      periods: [
        { ...value.periods[0], sootheStart: null, sootheEnd: null },
        ...value.periods.slice(1),
      ],
    },
    { ...value, periods: [...value.periods].reverse() },
  ])
    assert.equal(
      validateAiSleepResponse(invalid, request(), Date.parse(at)),
      null,
    );
  for (const status of ["insufficient_data", "unavailable"] as const) {
    const empty = { ...response(), status, periods: [] };
    assert.strictEqual(
      validateAiSleepResponse(empty, request(), Date.parse(at)),
      empty,
    );
    assert.equal(
      validateAiSleepResponse(
        { ...response(), status },
        request(),
        Date.parse(at),
      ),
      null,
    );
  }
});

test("AI prior v3 forecast remains same-day context after its time passes but never includes next-day periods", () => {
  const prior = {
    generatedAt: "2026-10-12T04:00:30Z",
    periods: [
      {
        sleepStart: at,
        sleepEnd: "2026-10-12T04:30:00Z",
        sootheStart: null,
        sootheEnd: null,
      },
      ...response().periods,
    ],
  };
  const later = Date.parse("2026-10-12T07:00:00Z");
  assert.strictEqual(
    validateAiSleepPreviousEstimate(prior, "Australia/Melbourne", later),
    prior,
  );
  const empty = { ...prior, periods: [] };
  assert.strictEqual(
    validateAiSleepPreviousEstimate(empty, "Australia/Melbourne", later),
    empty,
  );
  const beforeDay = structuredClone(prior);
  beforeDay.periods[0].sleepStart = "2026-10-11T12:59:59.999Z";
  assert.equal(
    validateAiSleepPreviousEstimate(beforeDay, "Australia/Melbourne", later),
    null,
  );
  const invalid = structuredClone(prior);
  invalid.periods[1].sleepEnd = "2026-10-12T13:00:00.001Z";
  assert.equal(
    validateAiSleepPreviousEstimate(invalid, "Australia/Melbourne", later),
    null,
  );
  assert.equal(
    validateAiSleepPreviousEstimate(
      prior,
      "Australia/Melbourne",
      Date.parse("2026-10-12T13:00:00Z"),
    ),
    null,
  );
});
