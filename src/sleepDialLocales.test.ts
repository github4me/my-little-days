import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORTED_LOCALES, type SupportedLocale } from "./locales";
import { manualEnglishOverride } from "./locales/manualOverrides";
import {
  sleepDialEnglish,
  sleepDialEnglishOverride,
  sleepDialOverrides,
} from "./locales/sleepDialOverrides";

const requiredSources = [
  "凌晨至中午 · 00:00–12:00",
  "中午至午夜 · 12:00–24:00",
  "睡眠 {index}",
  "入睡窗口 {index}",
  "开始：{time}",
  "结束：{time}",
  "至今：{time}（进行中）",
  "最早入睡：{time}",
  "最晚入睡：{time}",
  "跨越本时段边界，以下为完整起止时间。",
  "本时段暂无睡眠记录或入睡窗口。",
  "编号对应下方起止时间。",
  "时间环仅显示{period}，睡眠和入睡窗口的起止时间列在下方。",
  "本时段起止时间",
  "入睡窗口表示可能开始睡觉的范围，不是预计睡眠时长。",
  "环上仅显示当前十二小时时段。",
  "现在",
  "参考窗口在另一时段",
] as const;

const translatedLocales = SUPPORTED_LOCALES.filter(
  (locale): locale is Exclude<SupportedLocale, "en" | "zh-Hans"> =>
    locale !== "en" && locale !== "zh-Hans",
);

const placeholders = (value: string) =>
  [...value.matchAll(/\{[A-Za-z0-9_]+\}/g)].map((match) => match[0]).sort();

test("half-day sleep dial messages cover all required states and merged locale placeholders", () => {
  assert.deepEqual(
    Object.keys(sleepDialEnglish).sort(),
    [...requiredSources].sort(),
  );
  assert.equal(
    new Set(Object.values(sleepDialEnglish)).size,
    requiredSources.length,
  );
  assert.deepEqual(
    Object.keys(sleepDialOverrides).sort(),
    [...translatedLocales].sort(),
  );
  for (const source of requiredSources) {
    const english = sleepDialEnglish[source];
    assert.ok(english.trim(), source);
    assert.notEqual(english, source, `${source}: English translation`);
    assert.deepEqual(placeholders(english), placeholders(source), source);
    for (const locale of translatedLocales) {
      const direct = sleepDialEnglishOverride(locale, english);
      assert.ok(direct?.trim(), `${locale}: ${source}`);
      assert.equal(
        manualEnglishOverride(locale, english),
        direct,
        `${locale}: registered ${source}`,
      );
      assert.notEqual(direct, english, `${locale}: English fallback`);
      assert.deepEqual(
        placeholders(direct!),
        placeholders(source),
        `${locale}: ${source}`,
      );
    }
  }
});

test("half-day dial translations preserve midnight noon and end-of-day range endpoints", () => {
  for (const [source, expected] of [
    ["凌晨至中午 · 00:00–12:00", "00:00–12:00"],
    ["中午至午夜 · 12:00–24:00", "12:00–24:00"],
  ]) {
    const english = sleepDialEnglish[source];
    assert.ok(english.endsWith(expected));
    for (const locale of translatedLocales) {
      const translated = manualEnglishOverride(locale, english)!;
      assert.ok(translated.endsWith(expected), `${locale}: ${source}`);
      assert.deepEqual(translated.match(/\d{2}:\d{2}/g), expected.split("–"));
    }
  }
  assert.equal(
    sleepDialEnglish["入睡窗口表示可能开始睡觉的范围，不是预计睡眠时长。"],
    "A sleep-start window is a range of possible start times, not a predicted sleep duration.",
  );
  assert.equal(
    sleepDialEnglish["跨越本时段边界，以下为完整起止时间。"],
    "Continues across this half-day boundary; full times are shown below.",
  );
});

test("half-day dial locale lookup preserves ongoing actual and estimated start distinctions", () => {
  const stateGroups = [
    [
      "开始：{time}",
      "结束：{time}",
      "至今：{time}（进行中）",
      "最早入睡：{time}",
      "最晚入睡：{time}",
    ],
    ["睡眠 {index}", "入睡窗口 {index}"],
    ["参考窗口在另一时段", "本时段暂无睡眠记录或入睡窗口。"],
  ];
  for (const locale of translatedLocales) {
    for (const group of stateGroups) {
      const translations = group.map((source) =>
        manualEnglishOverride(locale, sleepDialEnglish[source]),
      );
      assert.equal(
        new Set(translations).size,
        group.length,
        `${locale}: distinct meanings`,
      );
    }
  }
  for (const english of Object.values(sleepDialEnglish)) {
    assert.equal(sleepDialEnglishOverride("en", english), undefined);
    assert.equal(sleepDialEnglishOverride("zh-Hans", english), undefined);
  }
  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(sleepDialEnglishOverride(locale, ""), undefined);
    assert.equal(
      sleepDialEnglishOverride(locale, "Unrelated message"),
      undefined,
    );
  }
});
