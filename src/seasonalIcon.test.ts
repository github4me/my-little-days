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

test("Today suggests an icon only when it is not in use and not dismissed this year", async () => {
  const { shouldSuggest, suggestionKey } = await import("./seasonalIcon");
  const december = new Date(2026, 11, 15);
  assert.equal(shouldSuggest("AppIconChristmas", null, [], december), true);
  assert.equal(shouldSuggest(null, null, [], december), false);
  assert.equal(
    shouldSuggest("AppIconChristmas", "AppIconChristmas", [], december),
    false,
  );
  assert.equal(
    shouldSuggest("AppIconChristmas", "AppIconLunar", [], december),
    true,
  );
  const dismissed = [suggestionKey("AppIconChristmas", december)];
  assert.equal(dismissed[0], "AppIconChristmas:2026");
  assert.equal(
    shouldSuggest("AppIconChristmas", null, dismissed, december),
    false,
  );
  assert.equal(
    shouldSuggest("AppIconChristmas", null, dismissed, new Date(2027, 11, 15)),
    true,
  );
  assert.equal(
    shouldSuggest("AppIconNewYear", null, dismissed, new Date(2026, 11, 30)),
    true,
  );
});

test("the picker offers the default icon first and every bundled icon once", async () => {
  const { APP_ICON_CHOICES, SEASONAL_ICONS, SUGGESTION_TITLES } =
    await import("./seasonalIcon");
  assert.equal(APP_ICON_CHOICES[0].name, null);
  assert.deepEqual(
    APP_ICON_CHOICES.slice(1)
      .map((choice) => choice.name)
      .sort(),
    Object.values(SEASONAL_ICONS).sort(),
  );
  assert.deepEqual(
    Object.keys(SUGGESTION_TITLES).sort(),
    Object.values(SEASONAL_ICONS).sort(),
  );
});

test("every icon text is translated into every language", async () => {
  const { seasonalIconEnglish, seasonalIconEnglishOverride } =
    await import("./locales/seasonalIconOverrides");
  const { SUPPORTED_LOCALES } = await import("./locales");
  const i18nSource = (await import("node:fs")).readFileSync(
    new URL("./i18n.tsx", import.meta.url),
    "utf8",
  );
  const overridesSource = (await import("node:fs")).readFileSync(
    new URL("./locales/manualOverrides.ts", import.meta.url),
    "utf8",
  );
  assert.match(i18nSource, /\.\.\.seasonalIconEnglish,/);
  assert.match(
    overridesSource,
    /seasonalIconEnglishOverride\(locale, template\) \?\?/,
  );
  for (const english of Object.values(seasonalIconEnglish)) {
    assert.doesNotMatch(english, /—/);
    for (const locale of SUPPORTED_LOCALES) {
      const translated = seasonalIconEnglishOverride(locale, english);
      if (locale === "en" || locale === "zh-Hans")
        assert.equal(translated, undefined);
      else {
        assert.ok(translated, `${locale}: ${english}`);
        assert.doesNotMatch(translated, /—/);
      }
    }
  }
});
