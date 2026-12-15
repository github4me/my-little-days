import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import * as React from "react";
import ts from "typescript";
import { localizeAppBrand } from "./appBrand";
import * as locales from "./locales";
import * as localeNumbers from "./localeNumbers";
import * as generated from "./locales/generated";
import * as manualOverrides from "./locales/manualOverrides";
import * as routineTimelineOverrides from "./locales/routineTimelineOverrides";
import * as sleepGuidanceOverrides from "./locales/sleepGuidanceOverrides";
import * as sleepPredictionOverrides from "./locales/sleepPredictionOverrides";
import * as sleepDialOverrides from "./locales/sleepDialOverrides";
import * as aiSleepOverrides from "./locales/aiSleepOverrides";
import * as recordPreferencesOverrides from "./locales/recordPreferencesOverrides";
import * as feedDiscardOverrides from "./locales/feedDiscardOverrides";
import * as milkAmountOverrides from "./locales/milkAmountOverrides";
import * as bottleCapacityOverrides from "./locales/bottleCapacityOverrides";
import * as seasonalIconOverrides from "./locales/seasonalIconOverrides";
import { createSupportTranslator } from "./support/messages";

function loadI18n() {
  const dependencies: Record<string, unknown> = {
    react: React,
    "expo-localization": { getLocales: () => [] },
    "./appBrand": { localizeAppBrand },
    "./locales": locales,
    "./localeNumbers": localeNumbers,
    "./locales/generated": generated,
    "./locales/manualOverrides": manualOverrides,
    "./locales/routineTimelineOverrides": routineTimelineOverrides,
    "./locales/sleepGuidanceOverrides": sleepGuidanceOverrides,
    "./locales/sleepPredictionOverrides": sleepPredictionOverrides,
    "./locales/sleepDialOverrides": sleepDialOverrides,
    "./locales/aiSleepOverrides": aiSleepOverrides,
    "./locales/recordPreferencesOverrides": recordPreferencesOverrides,
    "./locales/feedDiscardOverrides": feedDiscardOverrides,
    "./locales/milkAmountOverrides": milkAmountOverrides,
    "./locales/bottleCapacityOverrides": bottleCapacityOverrides,
    "./locales/seasonalIconOverrides": seasonalIconOverrides,
  };
  const module = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/i18n.tsx", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.React,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      require(name: string) {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  return module.exports as Pick<
    typeof import("./i18n"),
    "translate" | "translateEnglish" | "localize" | "hydrateLocaleCatalog"
  >;
}

test("AI consent copy registers reviewed Chinese English and explicit other-locale fallback", async () => {
  const i18n = loadI18n();
  for (const locale of locales.SUPPORTED_LOCALES) {
    await i18n.hydrateLocaleCatalog(locale);
    for (const [source, english] of Object.entries(
      aiSleepOverrides.aiSleepEnglish,
    )) {
      assert.equal(
        i18n.translate(source, locale),
        locale === "zh-Hans"
          ? source
          : locale === "zh-Hant"
            ? aiSleepOverrides.aiSleepEnglishOverride(locale, english)
            : english,
        `${locale}: ${source}`,
      );
    }
  }
  assert.equal(
    i18n.translate("可开始哄睡：{time}", "en", { time: "14:35" }),
    "Can begin settling: 14:35",
  );
  assert.equal(
    i18n.translate("开始哄睡范围结束：{time}", "zh-Hant", { time: "14:50" }),
    "開始哄睡範圍結束：14:50",
  );
});

test("half-day sleep dial messages resolve every locale with actual start end and period values", async () => {
  const i18n = loadI18n();
  for (const locale of locales.SUPPORTED_LOCALES) {
    await i18n.hydrateLocaleCatalog(locale);
    for (const [source, english] of Object.entries(
      sleepDialOverrides.sleepDialEnglish,
    )) {
      const translated = i18n.translate(source, locale);
      if (locale === "zh-Hans") assert.equal(translated, source);
      else if (locale === "en") assert.equal(translated, english);
      else {
        assert.equal(
          translated,
          sleepDialOverrides.sleepDialEnglishOverride(locale, english),
          `${locale}: ${source} registration`,
        );
        assert.notEqual(translated, english, `${locale}: ${source} fallback`);
      }
    }
    const period = i18n.translate("中午至午夜 · 12:00–24:00", locale);
    const description = i18n.translate(
      "时间环仅显示{period}，睡眠和入睡窗口的起止时间列在下方。",
      locale,
      { period },
    );
    assert.ok(description.includes(period), `${locale}: visible half-day`);
    assert.match(description, /12:00–24:00/, `${locale}: correct boundary`);
    assert.doesNotMatch(description, /\{period\}/);
    for (const source of [
      "开始：{time}",
      "结束：{time}",
      "至今：{time}（进行中）",
      "最早入睡：{time}",
      "最晚入睡：{time}",
    ]) {
      const translated = i18n.translate(source, locale, { time: "13:07" });
      assert.match(translated, /13:07/, `${locale}: ${source}`);
      assert.doesNotMatch(translated, /\{time\}/);
    }
    for (const source of ["睡眠 {index}", "入睡窗口 {index}"]) {
      const translated = i18n.translate(source, locale, { index: 3 });
      assert.match(translated, /3/, `${locale}: ${source}`);
      assert.doesNotMatch(translated, /\{index\}/);
    }
  }
});

test("bottle capacity messages resolve every locale and interpolate the actual picker maximum", async () => {
  const i18n = loadI18n();
  for (const locale of locales.SUPPORTED_LOCALES) {
    await i18n.hydrateLocaleCatalog(locale);
    for (const [source, english] of Object.entries(
      bottleCapacityOverrides.bottleCapacityEnglish,
    )) {
      const translated = i18n.translate(source, locale);
      assert.ok(translated.trim(), `${locale}: ${source}`);
      if (locale === "zh-Hans") assert.equal(translated, source);
      else if (locale === "en") assert.equal(translated, english);
      else {
        assert.notEqual(translated, english, `${locale}: English fallback`);
        assert.equal(
          translated,
          bottleCapacityOverrides.bottleCapacityEnglishOverride(
            locale,
            english,
          ),
          `${locale}: registered override`,
        );
      }
      assert.deepEqual(
        [...translated.matchAll(/\{\w+\}/g)].map((match) => match[0]),
        [...source.matchAll(/\{\w+\}/g)].map((match) => match[0]),
      );
    }
    const range = i18n.translate("请输入 0–{maximum} mL 之间的奶量。", locale, {
      maximum: "375",
    });
    assert.match(range, /375/);
    assert.doesNotMatch(range, /\{maximum\}|2000/);
  }
});

test("milk amount picker messages resolve in all supported locales without fallback", async () => {
  const i18n = loadI18n();
  for (const locale of locales.SUPPORTED_LOCALES) {
    await i18n.hydrateLocaleCatalog(locale);
    for (const [source, english] of Object.entries(
      milkAmountOverrides.milkAmountEnglish,
    )) {
      const translated = i18n.translate(source, locale);
      assert.ok(translated.trim(), `${locale}: ${source}`);
      if (locale === "zh-Hans") {
        assert.equal(translated, source);
      } else if (locale === "en") {
        assert.equal(translated, english);
      } else {
        assert.notEqual(translated, english, `${locale}: English fallback`);
        assert.notEqual(translated, source, `${locale}: source fallback`);
      }
    }
    assert.match(
      i18n.translate("向上增加，向下减少，每次 5 mL", locale),
      /5 mL/,
    );
    const validation = i18n.translate("请输入 0–2000 mL 之间的奶量。", locale);
    assert.match(validation, /(?:^|\D)0(?:\D|$)/);
    assert.match(validation, /2000 mL/);
  }
  assert.equal(i18n.translate("确定奶量", "en"), "Confirm amount");
  assert.equal(
    i18n.translate("确认后返回喂养表单，不会保存记录。", "en"),
    "Returns to the feeding form without saving a record.",
  );
  assert.equal(i18n.translate("奶量滑块", "zh-Hant"), "奶量滑桿");
});

test("Chinese brand templates use the chosen script before interpolation", () => {
  for (const [locale, brand] of [
    ["zh-Hans", "成长小记"],
    ["zh-Hant", "成長小記"],
  ] as const) {
    for (const reference of [
      "My Little Days welcomes {name}. Open Little Days.",
      "LITTLE DAYS welcomes {name}.",
      "Open (little days).",
    ]) {
      assert.equal(
        localizeAppBrand("小日子欢迎{name}。打开小日子。", reference, locale),
        `${brand}欢迎{name}。打开${brand}。`,
      );
    }
  }
});

test("non-brand text is not renamed", () => {
  for (const locale of ["zh-Hans", "zh-Hant"] as const) {
    for (const reference of ["Today", "My Little Dayshift", "NotLittle Days"]) {
      assert.equal(
        localizeAppBrand("{name}的小日子", reference, locale),
        "{name}的小日子",
      );
    }
  }
});

test("English and other app locales keep their existing brand copy", () => {
  for (const locale of locales.SUPPORTED_LOCALES) {
    if (locale === "zh-Hans" || locale === "zh-Hant") continue;
    const template = "My Little Days · 小日子 · {name}";
    assert.equal(
      localizeAppBrand(template, "My Little Days", locale),
      template,
    );
  }
});

test("all i18n entry points resolve Chinese brand copy without changing source keys", async () => {
  const i18n = loadI18n();
  await i18n.hydrateLocaleCatalog("zh-Hant");
  assert.equal(
    i18n.translate("MY LITTLE DAYS · 小日子", "zh-Hans"),
    "MY LITTLE DAYS · 成长小记",
  );
  assert.equal(
    i18n.translate("MY LITTLE DAYS · 小日子", "zh-Hant"),
    "MY LITTLE DAYS · 成長小記",
  );
  assert.equal(
    i18n.translate("MY LITTLE DAYS · 小日子", "en"),
    "MY LITTLE DAYS",
  );
  const footer = "My Little Days · Offline records and family sharing";
  assert.equal(
    i18n.translateEnglish(footer, "zh-Hant"),
    "成長小記 · 本機記錄與家庭共享",
  );
  assert.equal(i18n.translateEnglish(footer, "en"), footer);
  assert.equal(
    i18n.localize("小日子 · 本机记录与家庭共享", footer, undefined, "zh-Hans"),
    "成长小记 · 本机记录与家庭共享",
  );
  assert.equal(
    i18n.localize("小日子 · 本机记录与家庭共享", footer, undefined, "zh-Hant"),
    "成長小記 · 本機記錄與家庭共享",
  );
});

test("Chinese personalized Today headings use 每天 while preserving user names", () => {
  const i18n = loadI18n();
  for (const locale of ["zh-Hans", "zh-Hant"] as const) {
    for (const name of ["QQ", "小日子"]) {
      assert.equal(
        i18n.translate("{name}的小日子", locale, { name }),
        `${name}的每天`,
      );
      assert.equal(
        i18n.localize(
          "{name}的小日子",
          "{name}'s little days",
          { name },
          locale,
        ),
        `${name}的每天`,
      );
      assert.equal(
        i18n.translateEnglish("{name}'s little days", locale, { name }),
        `${name}的每天`,
      );
    }
  }
  assert.equal(
    i18n.localize(
      "小日子欢迎{name}",
      "My Little Days welcomes {name}",
      { name: "小日子" },
      "zh-Hans",
    ),
    "成长小记欢迎小日子",
  );
});

test("unnamed Chinese Today headings use the app brand without changing generic Today labels", async () => {
  const i18n = loadI18n();
  await i18n.hydrateLocaleCatalog("zh-Hant");
  for (const [locale, heading] of [
    ["zh-Hans", "今天的成长小记"],
    ["zh-Hant", "今天的成長小記"],
  ] as const) {
    assert.equal(i18n.translate("今天的小日子", locale), heading);
    assert.equal(i18n.translate("今天", locale), "今天");
    assert.equal(localizeAppBrand("今天", "Today", locale), "今天");
  }
});

test("Today headings remain unchanged in English and other locales", async () => {
  const i18n = loadI18n();
  await i18n.hydrateLocaleCatalog("fr");
  for (const [locale, personal, unnamed] of [
    ["en", "小日子's little days", "Today"],
    ["fr", "Les petits jours de 小日子", "Aujourd’hui"],
  ] as const) {
    assert.equal(
      i18n.translate("{name}的小日子", locale, { name: "小日子" }),
      personal,
    );
    assert.equal(i18n.translate("今天的小日子", locale), unnamed);
  }
  for (const locale of locales.SUPPORTED_LOCALES) {
    if (locale === "zh-Hans" || locale === "zh-Hant") continue;
    assert.equal(
      localizeAppBrand("{name}的小日子", "{name}'s little days", locale),
      "{name}的小日子",
    );
    assert.equal(
      localizeAppBrand("今天的小日子", "Today", locale),
      "今天的小日子",
    );
  }
});

test("support catalogs and purchase notifications use the Chinese brand only", () => {
  for (const [locale, brand, thanks] of [
    ["zh-Hans", "成长小记", "谢谢你支持成长小记。"],
    ["zh-Hant", "成長小記", "謝謝你支持成長小記。"],
  ] as const) {
    const t = createSupportTranslator(locale);
    assert.ok(t("support.intro").includes(brand));
    assert.ok(t("support.about.appleBilling").includes(brand));
    assert.equal(t("support.status.success"), thanks);
    assert.equal(t("support.purchase.success"), thanks);
    assert.equal(
      t("support.product.accessibilityLabel", {
        name: "小日子",
        price: "A$4.99",
      }),
      "小日子，A$4.99",
    );
  }
  assert.equal(
    createSupportTranslator("en")("support.status.success"),
    "Thank you for supporting My Little Days.",
  );
  assert.equal(
    createSupportTranslator("fr")("support.status.success"),
    "Merci de soutenir My Little Days.",
  );
});

test("native app names use the chosen Chinese scripts and keep the English name", () => {
  const { expo } = JSON.parse(fs.readFileSync("app.json", "utf8"));
  assert.equal(expo.name, "My Little Days");
  for (const [locale, brand] of [
    ["en", "My Little Days"],
    ["zh-Hans", "成长小记"],
    ["zh-Hant", "成長小記"],
  ]) {
    assert.equal(expo.locales[locale].ios.CFBundleDisplayName, brand);
    assert.equal(expo.locales[locale].android.app_name, brand);
  }
});

test("app icon picker and holiday suggestion text resolve in every locale", async () => {
  const i18n = loadI18n();
  for (const locale of locales.SUPPORTED_LOCALES) {
    await i18n.hydrateLocaleCatalog(locale);
    for (const [source, english] of Object.entries(
      seasonalIconOverrides.seasonalIconEnglish,
    )) {
      const translated = i18n.translate(source, locale);
      if (locale === "zh-Hans") assert.equal(translated, source);
      else if (locale === "en") assert.equal(translated, english);
      else {
        assert.equal(
          translated,
          seasonalIconOverrides.seasonalIconEnglishOverride(locale, english),
        );
        if (locale !== "zh-Hant") assert.notEqual(translated, source);
      }
    }
  }
});
