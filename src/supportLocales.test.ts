import test from "node:test";
import assert from "node:assert/strict";
import { LOCALE_REGISTRY, SUPPORTED_LOCALES } from "./locales";
import { manualEnglishOverride } from "./locales/manualOverrides";
import {
  SUPPORT_GLOBAL_ENGLISH,
  SUPPORT_PRIVACY_ENGLISH,
  supportEnglishOverride,
} from "./locales/supportOverrides";
import {
  createSupportTranslator,
  resolveSupportMessageCatalog,
  supportMessages,
} from "./support/messages";

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

test("support catalogs cover every app locale and preserve all payment placeholders", () => {
  const english = supportMessages["en-US"];
  const keys = Object.keys(english).sort();
  assert.equal(Object.keys(supportMessages).length, SUPPORTED_LOCALES.length);
  for (const { locale, formattingLocale } of LOCALE_REGISTRY) {
    const catalog = resolveSupportMessageCatalog(locale);
    assert.deepEqual(Object.keys(catalog).sort(), keys, locale);
    assert.equal(
      resolveSupportMessageCatalog(formattingLocale),
      catalog,
      locale,
    );
    if (locale !== "en") assert.notEqual(catalog, english, locale);
    for (const key of keys) {
      assert.ok(catalog[key].trim(), `${locale}: ${key}`);
      assert.deepEqual(
        placeholders(catalog[key]),
        placeholders(english[key]),
        `${locale}: ${key}`,
      );
      assert.doesNotMatch(
        catalog[key],
        /(?:A?\$|€|£)\s*\d/,
        `${locale}: ${key} must use StoreKit prices`,
      );
    }
  }
});

test("support translators retain localized names and StoreKit price formatting without unresolved placeholders", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const t = createSupportTranslator(locale);
    const name = t("support.product.coffee");
    const price = "4,99\u00a0€";
    const accessibility = t("support.product.accessibilityLabel", {
      name,
      price,
    });
    assert.ok(accessibility.includes(name), locale);
    assert.ok(accessibility.includes(price), locale);
    assert.ok(t("support.action.support", { price }).includes(price), locale);
    assert.doesNotMatch(accessibility, /\{\w+\}/, locale);
  }
});

test("support catalog resolution respects Traditional Chinese scripts and regional variants", () => {
  for (const locale of ["zh-Hant", "zh-TW", "zh_HK", "zh-MO", "ZH_hant_CN"]) {
    assert.equal(
      createSupportTranslator(locale)("support.title"),
      "請我喝杯咖啡",
      locale,
    );
  }
  for (const locale of ["zh-Hans", "zh-CN", "zh_SG", "zh-Hans-TW"]) {
    assert.equal(
      createSupportTranslator(locale)("support.title"),
      "请我喝杯咖啡",
      locale,
    );
  }
  assert.equal(
    createSupportTranslator("fr-CA")("support.action.select"),
    "Choisir un montant",
  );
  assert.equal(
    createSupportTranslator("de-AT")("support.action.select"),
    "Betrag auswählen",
  );
  assert.equal(
    createSupportTranslator("unsupported")("support.action.select"),
    "Choose an amount",
  );
  assert.equal(
    createSupportTranslator("en")("support.unknown"),
    "support.unknown",
  );
});

test("support purchase notifications match their corresponding screen states in every locale", () => {
  const pairs = [
    ["support.purchase.pending", "support.status.pending"],
    ["support.purchase.finalizing", "support.status.processing"],
    ["support.purchase.success", "support.status.success"],
    ["support.purchase.error.ambiguous", "support.status.uncertain"],
  ];
  for (const locale of SUPPORTED_LOCALES) {
    const t = createSupportTranslator(locale);
    for (const [notification, status] of pairs) {
      assert.equal(t(notification), t(status), `${locale}: ${notification}`);
    }
  }
});

test("More entry and privacy support copy use complete manual locale overrides", () => {
  for (const locale of SUPPORTED_LOCALES) {
    for (const english of SUPPORT_GLOBAL_ENGLISH) {
      const translated = supportEnglishOverride(locale, english);
      if (locale === "en" || locale === "zh-Hans") {
        assert.equal(translated, undefined);
      } else {
        assert.ok(translated?.trim(), `${locale}: ${english}`);
        assert.notEqual(translated, english, `${locale}: ${english}`);
        assert.equal(
          manualEnglishOverride(locale, english),
          translated,
          locale,
        );
        assert.deepEqual(
          placeholders(translated!),
          placeholders(english),
          locale,
        );
      }
    }
    if (locale !== "en" && locale !== "zh-Hans") {
      const privacy = supportEnglishOverride(locale, SUPPORT_PRIVACY_ENGLISH)!;
      assert.match(privacy, /Apple/, locale);
      assert.match(privacy, /StoreKit/, locale);
      assert.equal(
        supportEnglishOverride(locale, "An unrelated screen"),
        undefined,
      );
    }
  }
});
