import test from "node:test";
import assert from "node:assert/strict";
import {
  layoutSleepDialLabels,
  sleepDialLabelsOverlap,
} from "./sleepDialLabels";

const endpoint = (id: string, ratio: number, text = "08:30") => ({
  id,
  ratio,
  text,
  color: "sleep" as const,
});

test("sparse dial endpoint times stay readable within the clock bounds", () => {
  const result = layoutSleepDialLabels({
    endpoints: [
      endpoint("start", 1 / 12, "01:00"),
      endpoint("end", 4 / 12, "04:00"),
    ],
    diameter: 320,
    fontScale: 1,
  });
  assert.equal(result.mode, "times");
  assert.equal(result.fontSize, 12);
  assert.deepEqual(
    result.labels.map((label) => [label.id, label.text]),
    [
      ["start", "01:00"],
      ["end", "04:00"],
    ],
  );
  for (const label of result.labels) {
    assert.ok(label.x - label.width / 2 >= 2);
    assert.ok(label.x + label.width / 2 <= 318);
    assert.ok(label.y - label.height / 2 >= 2);
    assert.ok(label.y + label.height / 2 <= 318);
  }
  assert.equal(
    sleepDialLabelsOverlap(result.labels[0], result.labels[1]),
    false,
  );
});

test("close sleep endpoints and coincident half-day boundaries use one consistent indexed fallback", () => {
  for (const endpoints of [
    [endpoint("start", 0.1), endpoint("end", 0.105)],
    [endpoint("midnight", 0), endpoint("noon", 1)],
  ]) {
    const result = layoutSleepDialLabels({
      endpoints,
      diameter: 320,
      fontScale: 1,
    });
    assert.equal(result.mode, "indexed");
    assert.deepEqual(
      result.labels,
      [],
      "never leave a partial set of annotations",
    );
  }
});

test("accepted dial labels preserve physical text size on narrower screens and moderate Dynamic Type", () => {
  const result = layoutSleepDialLabels({
    endpoints: [endpoint("start", 1 / 12, "01:00")],
    diameter: 300,
    fontScale: 1.25,
  });
  assert.equal(result.mode, "times");
  assert.equal(result.fontSize, 16);
  assert.equal((result.fontSize * 300) / 320, 15);
  assert.deepEqual(
    result.labels.map(({ id, text }) => [id, text]),
    [["start", "01:00"]],
  );
});

test("large text and narrow overflowing labels fall back instead of shrinking or clipping", () => {
  for (const [diameter, fontScale] of [
    [280, 1.3],
    [280, 3.1],
    [180, 1],
  ]) {
    const result = layoutSleepDialLabels({
      endpoints: [endpoint("left", 0.75)],
      diameter,
      fontScale,
    });
    assert.equal(result.mode, "indexed");
    assert.deepEqual(result.labels, []);
  }
  const mixedScript = layoutSleepDialLabels({
    endpoints: [endpoint("long", 0.25, "正在睡觉尚未结束")],
    diameter: 320,
    fontScale: 1,
  });
  assert.equal(mixedScript.mode, "indexed");
});

test("dial label layout rejects invalid geometry and preserves input data", () => {
  const endpoints = Object.freeze([Object.freeze(endpoint("one", 1 / 12))]);
  const result = layoutSleepDialLabels({
    endpoints,
    diameter: 320,
    fontScale: 1,
  });
  assert.equal(result.labels.length, 1);
  assert.equal(endpoints[0].ratio, 1 / 12);
  for (const [diameter, fontScale] of [
    [NaN, 1],
    [0, 1],
    [320, Infinity],
    [320, 0],
  ])
    assert.equal(
      layoutSleepDialLabels({ endpoints, diameter, fontScale }).mode,
      "indexed",
    );
  for (const ratio of [-0.01, 1.01, NaN])
    assert.equal(
      layoutSleepDialLabels({
        endpoints: [endpoint("bad", ratio)],
        diameter: 320,
        fontScale: 1,
      }).mode,
      "indexed",
    );
  assert.deepEqual(
    layoutSleepDialLabels({ endpoints: [], diameter: 320, fontScale: 1 }),
    { mode: "times", fontSize: 12, labels: [] },
  );
});
