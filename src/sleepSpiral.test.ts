import assert from "node:assert/strict";
import test from "node:test";
import {
  sleepSpiralPath,
  sleepSpiralPoint,
  sleepSpiralProgress,
} from "./sleepSpiral";
import { buildSleepGuidanceTimeline } from "./sleepGuidanceTimeline";
import { buildAiSleepRingPresentation } from "./aiSleepRingPresentation";

test("24-hour clock follows two connected turns from outer 00 through 12 to inner 24", () => {
  assert.deepEqual(sleepSpiralPoint(0), { x: 160, y: 42 });
  assert.ok(Math.abs(sleepSpiralPoint(0.5).x - 160) < 1e-9);
  assert.equal(sleepSpiralPoint(0.5).y, 66);
  assert.equal(sleepSpiralPoint(1).y, 90);
  for (const [progress, expectedX, expectedY] of [
    [0.125, 272, 160],
    [0.25, 160, 266],
    [0.375, 60, 160],
    [0.625, 248, 160],
    [0.75, 160, 242],
    [0.875, 84, 160],
  ]) {
    const point = sleepSpiralPoint(progress);
    assert.ok(Math.abs(point.x - expectedX) < 1e-9);
    assert.ok(Math.abs(point.y - expectedY) < 1e-9);
  }
  const whole = sleepSpiralPath(0, 1);
  assert.match(whole, /^M160\.000 42\.000 L/);
  assert.ok(whole.endsWith("L160.000 90.000"));
  assert.equal((whole.match(/M/g) ?? []).length, 1, "no separate noon path");
  const crossing = sleepSpiralPath(0.49, 0.51);
  assert.equal((crossing.match(/M/g) ?? []).length, 1);
  assert.match(crossing, /^M148\./);
  assert.match(crossing, /L171\.[\d]+ 67\.[\d]+$/);
  assert.equal(sleepSpiralPath(1, 1), "");
  assert.equal(sleepSpiralPath(NaN, 0.5), "");
});

test("full-day spiral retains morning and evening records and true overnight forecast endpoints", () => {
  const at = (hour: number, minute = 0) => new Date(2026, 9, 14, hour, minute);
  const timeline = buildSleepGuidanceTimeline({
    now: at(20, 51),
    windows: [],
    fullDay: true,
    entries: [
      {
        id: "am",
        type: "sleep",
        start: at(8, 17).toISOString(),
        end: at(10, 11).toISOString(),
        note: "",
      },
      { id: "pm", type: "sleep", start: at(20, 31).toISOString(), note: "" },
    ],
  })!;
  assert.equal(timeline.dial.start, at(0).getTime());
  assert.equal(timeline.dial.end, at(24).getTime());
  assert.deepEqual(
    timeline.dial.clockLabels.map((label) => label.hour),
    [0, 3, 6, 9, 12, 15, 18, 21, 24],
  );
  assert.equal(timeline.dial.actual.length, 2);
  const display = buildAiSleepRingPresentation(timeline, [
    {
      sleepStart: at(20, 31).toISOString(),
      sleepEnd: at(30, 30).toISOString(),
      sootheStart: null,
      sootheEnd: null,
    },
  ]);
  const prediction = display.arcs.find((range) => range.kind === "predicted")!;
  assert.equal(
    prediction.start,
    at(20, 51).getTime(),
    "recorded sleep takes priority",
  );
  assert.equal(prediction.end, at(24).getTime());
  assert.equal(
    prediction.sourceEnd,
    at(30, 30).getTime(),
    "details retain next-day end",
  );
  assert.equal(prediction.endRatio, 1);
});

test("full-day spiral uses local midnight and noon on daylight-saving days", () => {
  const original = process.env.TZ;
  process.env.TZ = "Australia/Melbourne";
  try {
    for (const [month, day, minutes] of [
      [3, 5, 1500],
      [9, 4, 1380],
    ]) {
      const now = new Date(2026, month, day, 16);
      const timeline = buildSleepGuidanceTimeline({
        entries: [],
        now,
        windows: [],
        fullDay: true,
      })!;
      assert.equal(timeline.dial.minutes, minutes);
      const noon = timeline.dial.clockLabels.find(
        (label) => label.hour === 12,
      )!;
      assert.equal(new Date(noon.timestamp).getHours(), 12);
      assert.equal(sleepSpiralProgress(noon.ratio, noon.ratio), 0.5);
      assert.equal(sleepSpiralProgress(0, noon.ratio), 0);
      assert.equal(sleepSpiralProgress(1, noon.ratio), 1);
      assert.ok(sleepSpiralProgress(noon.ratio - 0.001, noon.ratio) < 0.5);
      assert.ok(sleepSpiralProgress(noon.ratio + 0.001, noon.ratio) > 0.5);
      assert.equal(new Date(timeline.dial.end).getHours(), 0);
      assert.equal(new Date(timeline.dial.end).getDate(), day + 1);
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
