import assert from "node:assert/strict";
import test from "node:test";
import {
  contrast,
  heroColours,
  newYearNumber,
  seasonFor,
  todaySeason,
  type Season,
} from "./seasonalTheme";

const seasons: Season[] = ["christmas", "newyear", "lunar"];

test("each holiday follows the icon the API names", () => {
  assert.equal(seasonFor("AppIconChristmas"), "christmas");
  assert.equal(seasonFor("AppIconNewYear"), "newyear");
  assert.equal(seasonFor("AppIconLunar"), "lunar");
  assert.equal(seasonFor(null), null);
});

test("Today card text stays readable on every holiday colour", () => {
  for (const season of seasons)
    for (const isDark of [false, true])
      for (const highContrast of [false, true]) {
        const colours = heroColours(season, isDark, highContrast);
        for (const key of ["heroText", "heroMuted"] as const)
          assert.ok(
            contrast(colours[key], colours.hero) >= 4.5,
            `${season} ${isDark ? "dark" : "light"}${highContrast ? " high contrast" : ""} ${key}: ${contrast(colours[key], colours.hero).toFixed(2)}`,
          );
      }
});

test("the New Year card shows the coming year in December", () => {
  assert.equal(newYearNumber(new Date(2026, 11, 16)), 2027);
  assert.equal(newYearNumber(new Date(2027, 0, 3)), 2027);
});

test("contrast matches the WCAG formula", () => {
  assert.equal(contrast("#FFFFFF", "#000000").toFixed(0), "21");
  assert.equal(contrast("#777777", "#777777"), 1);
});

test("once an icon is chosen, the Today card follows the icon in use", () => {
  // Never chose: the API's holiday.
  assert.equal(todaySeason(null, null, "AppIconChristmas"), "christmas");
  assert.equal(todaySeason(null, null, null), null);
  // Chose a holiday icon: that holiday, whatever the API says.
  assert.equal(
    todaySeason("AppIconNewYear", "AppIconNewYear", "AppIconChristmas"),
    "newyear",
  );
  assert.equal(todaySeason("AppIconLunar", "AppIconLunar", null), "lunar");
  // Chose Default: the normal card, even during a holiday.
  assert.equal(todaySeason("default", null, "AppIconChristmas"), null);
  // An unknown name never themes the card.
  assert.equal(
    todaySeason("AppIconChristmas", "Something", "AppIconChristmas"),
    null,
  );
});
