import test from "node:test";
import assert from "node:assert/strict";
import {
  dragMilkAmount,
  isMilkAmount,
  milkScaleMaximum,
  milkScaleTicks,
  parseMilkAmount,
  stepMilkAmount,
} from "./milkAmount";

test("milk input accepts domain boundaries and localized decimals without rounding", () => {
  for (const [text, locale, expected] of [
    ["0", "en-AU", 0],
    ["2000", "en-AU", 2000],
    ["123.5", "en-AU", 123.5],
    ["123,5", "fr-FR", 123.5],
    ["1.234,5", "de-DE", 1234.5],
  ] as const)
    assert.equal(parseMilkAmount(text, locale), expected);
  for (const text of [
    "",
    " ",
    "-1",
    "2000.1",
    "NaN",
    "Infinity",
    "12mL",
    "123.",
    "1,2,3",
  ])
    assert.equal(parseMilkAmount(text, "en-AU"), null, text);
});

test("bottle scale defaults to 250mL and preserves larger existing readings exactly", () => {
  assert.equal(milkScaleMaximum(135), 250);
  assert.equal(milkScaleMaximum(250), 250);
  assert.equal(milkScaleMaximum(300), 300);
  assert.equal(milkScaleMaximum(301), 301);
  assert.equal(milkScaleMaximum(1234.5), 1234.5);
  assert.equal(milkScaleMaximum(2000), 2000);
  assert.equal(milkScaleMaximum(NaN), 250);
  assert.equal(milkScaleMaximum(120, 150), 150);
  assert.equal(milkScaleMaximum(120, 330), 330);
  assert.equal(milkScaleMaximum(300.5, 250), 300.5);
  assert.equal(milkScaleMaximum(120, NaN), 250);
});

test("configured bottle limit applies to typing steps and drags without changing domain validity", () => {
  for (const maximum of [1, 150, 250, 330, 2000]) {
    assert.equal(parseMilkAmount(String(maximum), "en-AU", maximum), maximum);
    assert.equal(
      parseMilkAmount(String(maximum + 0.1), "en-AU", maximum),
      null,
    );
    assert.equal(stepMilkAmount(maximum, 1, maximum), maximum);
    assert.equal(stepMilkAmount(maximum - 0.5, 1, maximum), maximum);
    assert.equal(
      stepMilkAmount(maximum, -1, maximum),
      Math.max(0, maximum - 5),
    );
    assert.equal(dragMilkAmount(0, -1000, 200, maximum), maximum);
    assert.equal(dragMilkAmount(maximum, 1000, 200, maximum), 0);
  }
  assert.equal(
    parseMilkAmount("300.5", "en-AU", milkScaleMaximum(300.5, 250)),
    300.5,
  );
  assert.equal(isMilkAmount(300.5), true);
  assert.equal(parseMilkAmount("251", "en-AU"), 251);
  assert.equal(stepMilkAmount(300.5, -1, 300.5), 295.5);
});

test("bottle marks show exact capacity with legible intervals", () => {
  assert.deepEqual(milkScaleTicks(250), [0, 50, 100, 150, 200, 250]);
  assert.deepEqual(milkScaleTicks(150), [0, 50, 100, 150]);
  assert.deepEqual(milkScaleTicks(300.5), [0, 100, 200, 300.5]);
  assert.deepEqual(milkScaleTicks(1), [0, 1]);
  assert.deepEqual(milkScaleTicks(0), [0]);
  assert.deepEqual(milkScaleTicks(NaN), [0]);
  for (const capacity of [24, 60, 240, 330, 500, 1000, 2000]) {
    const marks = milkScaleTicks(capacity);
    assert.equal(marks.at(-1), capacity);
    assert.equal(marks[0], 0);
    assert.ok(marks.length <= 7);
    assert.ok(marks.every((value, i) => i === 0 || value > marks[i - 1]));
  }
});

test("left bottle drag increases upward, decreases downward and snaps to 5mL", () => {
  assert.equal(dragMilkAmount(135, -10, 200, 300), 150);
  assert.equal(dragMilkAmount(135, 10, 200, 300), 120);
  assert.equal(dragMilkAmount(135, -7, 200, 300), 145);
  assert.equal(dragMilkAmount(135, -1000, 200, 300), 300);
  assert.equal(dragMilkAmount(135, 1000, 200, 300), 0);
  assert.equal(dragMilkAmount(1995, -10, 200, 2000), 2000);
});

test("touch without movement and invalid geometry preserve exact existing milk amount", () => {
  assert.equal(dragMilkAmount(123.5, 0, 200, 300), 123.5);
  assert.equal(dragMilkAmount(123.5, 10, 0, 300), 123.5);
  assert.equal(dragMilkAmount(123.5, NaN, 200, 300), 123.5);
  assert.equal(dragMilkAmount(123.5, 10, 200, Infinity), 123.5);
  assert.equal(dragMilkAmount(NaN, 10, 200, 300), 0);
});

test("dragging an existing non-step milk amount never reverses direction to round it", () => {
  assert.equal(dragMilkAmount(137, -0.1, 200, 300), 137);
  assert.equal(dragMilkAmount(123.5, 0.1, 200, 300), 123.5);
  assert.equal(dragMilkAmount(137, -10, 200, 300), 152);
  assert.equal(dragMilkAmount(123.5, 10, 200, 300), 108.5);
  assert.equal(dragMilkAmount(297.5, -10, 200, 300), 300);
});

test("milk step buttons change exact amount by 5mL and clamp only at domain boundaries", () => {
  assert.equal(stepMilkAmount(123.5, 1), 128.5);
  assert.equal(stepMilkAmount(123.5, -1), 118.5);
  assert.equal(stepMilkAmount(300, 1), 305);
  assert.equal(stepMilkAmount(0, -1), 0);
  assert.equal(stepMilkAmount(2, -1), 0);
  assert.equal(stepMilkAmount(1998, 1), 2000);
  assert.equal(stepMilkAmount(2000, 1), 2000);
  for (const value of [NaN, Infinity, -1, 2001])
    assert.equal(isMilkAmount(value), false);
});
