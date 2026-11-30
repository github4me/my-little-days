import assert from "node:assert/strict";
import test from "node:test";
import type { AiSleepPeriod } from "./aiSleep";
import type { Entry } from "./domain";
import {
  buildAiSleepRingPresentation,
  layoutAiSleepRingLabels,
} from "./aiSleepRingPresentation";
import { sleepDialLabelsOverlap } from "./sleepDialLabels";
import { buildSleepGuidanceTimeline } from "./sleepGuidanceTimeline";

const at = (hour: number, minute = 0) =>
  new Date(2026, 9, 14, hour, minute).toISOString();
const ms = (hour: number, minute = 0) => Date.parse(at(hour, minute));
const sleep = (id: string, start: string, end?: string): Entry => ({
  id,
  type: "sleep",
  start,
  ...(end ? { end } : {}),
  note: "",
});
const period = (
  sleepStart: string,
  sleepEnd: string,
  sootheStart: string | null = null,
  sootheEnd: string | null = null,
): AiSleepPeriod => ({ sleepStart, sleepEnd, sootheStart, sootheEnd });
const timeline = (entries: Entry[], hour = 6) =>
  buildSleepGuidanceTimeline({
    entries,
    now: new Date(ms(hour)),
    windows: [],
  })!;

test("remaining-day forecasts preserve database history without AI record echoes", () => {
  const records = [
    sleep("night", at(0), at(6, 30)),
    sleep("nap", at(10), at(11, 15)),
  ];
  const before = structuredClone(records);
  const forecasts = [
    period(at(15), at(16), at(14, 35), at(14, 50)),
    period(at(20), at(24), at(19, 40), at(19, 55)),
  ];
  const day = buildSleepGuidanceTimeline({
    entries: records,
    now: new Date(ms(14)),
    windows: [],
    fullDay: true,
  })!;
  const result = buildAiSleepRingPresentation(day, forecasts);
  assert.deepEqual(
    result.arcs
      .filter((arc) => arc.kind === "recorded")
      .map((arc) => [arc.sourceStart, arc.sourceEnd]),
    [
      [ms(0), ms(6, 30)],
      [ms(10), ms(11, 15)],
    ],
  );
  assert.deepEqual(
    result.arcs
      .filter((arc) => arc.kind === "predicted")
      .map((arc) => [arc.start, arc.end]),
    [
      [ms(15), ms(16)],
      [ms(20), ms(24)],
    ],
  );
  assert.equal(result.next?.sleepStart, at(15));
  assert.equal(result.next?.sootheStart, at(14, 35));
  assert.deepEqual(records, before);
  assert.deepEqual(
    buildAiSleepRingPresentation(day, []).arcs,
    result.arcs.filter((arc) => arc.kind === "recorded"),
    "failed or absent AI must not remove saved sleep",
  );
});

test("remaining-day ongoing continuation does not replace the database timer start", () => {
  const records = [sleep("ongoing", at(13, 20))];
  const forecasts = [period(at(14), at(15))];
  const render = (hour: number, minute = 0) =>
    buildAiSleepRingPresentation(
      buildSleepGuidanceTimeline({
        entries: records,
        now: new Date(ms(hour, minute)),
        windows: [],
        fullDay: true,
      })!,
      forecasts,
    );
  const result = render(14);
  assert.deepEqual(
    result.arcs.map((arc) => [arc.kind, arc.start, arc.end]),
    [
      ["ongoing", ms(13, 20), ms(14)],
      ["predicted", ms(14), ms(15)],
    ],
  );
  const later = render(14, 10);
  assert.deepEqual(
    later.arcs.map((arc) => [arc.kind, arc.start, arc.end]),
    [
      ["ongoing", ms(13, 20), ms(14, 10)],
      ["predicted", ms(14, 10), ms(15)],
    ],
  );
  assert.equal(later.next, null);
  assert.equal(later.ranges[0].sourceStart, ms(13, 20));
  assert.equal(later.ranges[0].sourceEnd, null);
  assert.deepEqual(records, [sleep("ongoing", at(13, 20))]);
});

test("single ring subtracts recorded sleep from AI arcs while retaining original selectable endpoints", () => {
  const periods = Object.freeze([Object.freeze(period(at(0), at(3)))]);
  const result = buildAiSleepRingPresentation(
    timeline([sleep("record", at(1), at(2))]),
    periods,
  );
  assert.deepEqual(
    result.arcs
      .filter((arc) => arc.kind === "predicted")
      .map((arc) => [arc.start, arc.end]),
    [
      [ms(0), ms(1)],
      [ms(2), ms(3)],
    ],
  );
  assert.deepEqual(
    result.arcs
      .filter((arc) => arc.kind === "recorded")
      .map((arc) => [arc.start, arc.end]),
    [[ms(1), ms(2)]],
  );
  const original = result.ranges.find((range) => range.kind === "predicted")!;
  assert.deepEqual([original.sourceStart, original.sourceEnd], [ms(0), ms(3)]);
  assert.ok(
    result.arcs
      .filter((arc) => arc.kind === "predicted")
      .every((arc) => arc.sourceStart === ms(0) && arc.sourceEnd === ms(3)),
  );
  assert.deepEqual(periods, [period(at(0), at(3))]);
});

test("fully obscured AI interpretations remain selectable and do not cover real records", () => {
  const result = buildAiSleepRingPresentation(
    timeline([sleep("record", at(0), at(4))]),
    [period(at(1), at(2))],
  );
  assert.equal(result.arcs.filter((arc) => arc.kind === "predicted").length, 0);
  assert.deepEqual(
    result.ranges
      .filter((range) => range.kind === "predicted")
      .map((range) => [range.sourceStart, range.sourceEnd]),
    [[ms(1), ms(2)]],
  );
});

test("ongoing recorded sleep stops at now and only its future AI continuation is red", () => {
  const result = buildAiSleepRingPresentation(
    timeline([sleep("running", at(5))]),
    [period(at(5), at(7))],
  );
  const actual = result.arcs.find((arc) => arc.kind === "ongoing")!;
  const predicted = result.arcs.find((arc) => arc.kind === "predicted")!;
  assert.deepEqual(
    [actual.start, actual.end, actual.sourceEnd],
    [ms(5), ms(6), null],
  );
  assert.deepEqual(
    [predicted.start, predicted.end, predicted.sourceStart],
    [ms(6), ms(7), ms(5)],
  );
  assert.equal(
    result.next,
    null,
    "the current sleep is not the next future sleep",
  );
});

test("half-day clipping preserves original dates and adjacent settling gaps", () => {
  const result = buildAiSleepRingPresentation(
    timeline([sleep("cross-noon", at(11, 40), at(12, 20))], 14),
    [
      period(at(11, 50), at(12, 30)),
      period(at(15), at(16), at(14, 35), at(14, 50)),
    ],
  );
  const fragment = result.arcs.find((arc) => arc.id === "predicted-0")!;
  assert.deepEqual(
    [fragment.start, fragment.end, fragment.sourceStart],
    [ms(12, 20), ms(12, 30), ms(11, 50)],
  );
  const soothe = result.arcs.find((arc) => arc.kind === "soothe")!;
  assert.deepEqual([soothe.start, soothe.end], [ms(14, 35), ms(14, 50)]);
  assert.ok(
    soothe.end < result.arcs.find((arc) => arc.id === "predicted-1")!.start,
  );
  assert.equal(
    result.ranges.find((range) => range.id === "actual-0")!.sourceStart,
    ms(11, 40),
  );
});

test("recorded precedence also clips settling windows without extending their endpoints", () => {
  const result = buildAiSleepRingPresentation(
    timeline([sleep("record", at(1), at(2))]),
    [period(at(3), at(4), at(0, 30), at(2, 30))],
  );
  assert.deepEqual(
    result.arcs
      .filter((arc) => arc.kind === "soothe")
      .map((arc) => [arc.start, arc.end]),
    [
      [ms(0, 30), ms(1)],
      [ms(2), ms(2, 30)],
    ],
  );
  assert.deepEqual(
    result.ranges
      .filter((range) => range.kind === "soothe")
      .map((range) => [range.sourceStart, range.sourceEnd]),
    [[ms(0, 30), ms(2, 30)]],
  );
});

test("next sleep and its settling start come from the earliest strictly future AI period", () => {
  const expected = Object.freeze(
    period(at(8, 10), at(9, 25), at(7, 50), at(8, 5)),
  );
  const later = Object.freeze(
    period(at(11), at(11, 40), at(10, 40), at(10, 55)),
  );
  const result = buildAiSleepRingPresentation(timeline([]), [
    later,
    period(at(6), at(7)),
    expected,
  ]);
  assert.equal(result.next, expected);
  assert.equal(result.next!.sleepStart, at(8, 10));
  assert.equal(result.next!.sootheStart, at(7, 50));
  assert.equal(result.next!.sootheEnd, at(8, 5));
  assert.equal(buildAiSleepRingPresentation(timeline([]), []).next, null);
});

test("exact completed AI anchors remain recorded and adjacent AI time is not removed", () => {
  const result = buildAiSleepRingPresentation(
    timeline([sleep("record", at(1), at(2))]),
    [period(at(1), at(2)), period(at(2), at(3))],
  );
  assert.deepEqual(
    result.arcs.map((arc) => [arc.kind, arc.start, arc.end]),
    [
      ["recorded", ms(1), ms(2)],
      ["predicted", ms(2), ms(3)],
    ],
  );
});

test("crowded endpoint labels move apart without discarding independent readable times", () => {
  const result = layoutAiSleepRingLabels({
    diameter: 320,
    fontScale: 1,
    radius: 101,
    endpoints: [
      { id: "midnight", rangeId: "a", ratio: 0, text: "00:00" },
      { id: "noon", rangeId: "b", ratio: 1, text: "12:00" },
      { id: "near", rangeId: "c", ratio: 0.01, text: "00:07" },
      { id: "other", rangeId: "d", ratio: 0.6, text: "07:12" },
    ],
  });
  assert.deepEqual(
    new Set(result.labels.map((label) => label.id)),
    new Set(["midnight", "noon", "near", "other"]),
  );
  assert.equal(result.fontSize, 12);
  result.labels.forEach((label, index) => {
    assert.ok(
      label.x - label.width / 2 >= 2 && label.x + label.width / 2 <= 318,
    );
    assert.ok(
      label.y - label.height / 2 >= 2 && label.y + label.height / 2 <= 318,
    );
    assert.ok(
      result.labels
        .slice(index + 1)
        .every((other) => !sleepDialLabelsOverlap(label, other)),
    );
  });
});

test("narrow settling range labels split into both exact endpoints alongside predicted times", () => {
  const result = layoutAiSleepRingLabels({
    diameter: 254,
    fontScale: 1,
    radius: 101,
    endpoints: [
      { id: "actual-end", rangeId: "actual", ratio: 20 / 720, text: "12:20" },
      {
        id: "soothe-window",
        rangeId: "soothe",
        ratio: 162.5 / 720,
        text: "14:35–14:50",
        fallback: [
          {
            id: "soothe-start",
            rangeId: "soothe",
            ratio: 155 / 720,
            text: "14:35",
          },
          {
            id: "soothe-end",
            rangeId: "soothe",
            ratio: 170 / 720,
            text: "14:50",
          },
        ],
      },
      {
        id: "predicted-start",
        rangeId: "predicted",
        ratio: 180 / 720,
        text: "15:00",
      },
      {
        id: "predicted-end",
        rangeId: "predicted",
        ratio: 240 / 720,
        text: "16:00",
      },
      {
        id: "later-window",
        rangeId: "later",
        ratio: 430 / 720,
        text: "19:00–19:20",
        fallback: [
          {
            id: "later-start",
            rangeId: "later",
            ratio: 420 / 720,
            text: "19:00",
          },
          {
            id: "later-end",
            rangeId: "later",
            ratio: 440 / 720,
            text: "19:20",
          },
        ],
      },
      {
        id: "later-sleep",
        rangeId: "later-sleep",
        ratio: 450 / 720,
        text: "19:30",
      },
    ],
  });
  assert.deepEqual(
    result.labels
      .filter((label) => label.rangeId === "soothe")
      .map((label) => label.text),
    ["14:35", "14:50"],
  );
  assert.ok(
    result.labels.some(
      (label) => label.id === "predicted-start" && label.text === "15:00",
    ),
  );
  assert.ok(
    result.labels.some(
      (label) => label.id === "predicted-end" && label.text === "16:00",
    ),
  );
  assert.ok(
    result.labels.some(
      (label) => label.id === "later-sleep" && label.text === "19:30",
    ),
  );
  assert.ok(result.labels.some((label) => label.text.includes("19:00")));
  assert.ok(result.labels.some((label) => label.text.includes("19:20")));
  result.labels.forEach((label, index) =>
    assert.ok(
      result.labels
        .slice(index + 1)
        .every((other) => !sleepDialLabelsOverlap(label, other)),
    ),
  );
});
