import assert from "node:assert/strict";
import test from "node:test";
import {
  parseAppearance,
  SEASONAL_ICON_CHECK_MS,
  shouldCheckSeasonalIcon,
} from "./seasonalIcon";

test("maps each server setting to the bundled icon", () => {
  assert.equal(
    parseAppearance({ seasonalIcon: "christmas" }),
    "AppIconChristmas",
  );
  assert.equal(parseAppearance({ seasonalIcon: "newyear" }), "AppIconNewYear");
  assert.equal(parseAppearance({ seasonalIcon: " Lunar " }), "AppIconLunar");
});

test("no setting, an empty one or an icon this build lacks means the normal icon", () => {
  assert.equal(parseAppearance({ seasonalIcon: null }), null);
  assert.equal(parseAppearance({}), null);
  assert.equal(parseAppearance({ seasonalIcon: "" }), null);
  assert.equal(parseAppearance({ seasonalIcon: "easter" }), null);
  assert.equal(parseAppearance({ seasonalIcon: "constructor" }), null);
});

test("an answer it cannot read leaves the icon alone", () => {
  for (const body of [null, undefined, "christmas", [], { seasonalIcon: 1 }])
    assert.equal(parseAppearance(body), undefined);
});

test("asks at most every 30 minutes", () => {
  assert.equal(shouldCheckSeasonalIcon(null, 1000), true);
  assert.equal(
    shouldCheckSeasonalIcon(1000, 1000 + SEASONAL_ICON_CHECK_MS - 1),
    false,
  );
  assert.equal(
    shouldCheckSeasonalIcon(1000, 1000 + SEASONAL_ICON_CHECK_MS),
    true,
  );
  assert.equal(shouldCheckSeasonalIcon(5000, 1000), true);
});
