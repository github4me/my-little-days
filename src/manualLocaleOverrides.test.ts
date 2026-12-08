import test from "node:test";
import assert from "node:assert/strict";
import { familyBackupEnglish } from "./locales/familyBackupOverrides";
import { sharedReminderEnglish } from "./locales/sharedReminderOverrides";
import { routineTimelineEnglish } from "./locales/routineTimelineOverrides";
import { sleepGuidanceEnglish } from "./locales/sleepGuidanceOverrides";
import { feedDiscardEnglish } from "./locales/feedDiscardOverrides";
import { silentRefreshEnglish } from "./locales/silentRefreshOverrides";
import { recordPreferencesEnglish } from "./locales/recordPreferencesOverrides";
import {
  MANUAL_OVERRIDE_KEYS,
  manualEnglishOverride,
  manualEnglishOverrides,
} from "./locales/manualOverrides";

const locales = [
  "zh-Hant",
  "fr",
  "de",
  "hi",
  "it",
  "ja",
  "ko",
  "es",
  "th",
  "vi",
] as const;

const placeholders = (value: string) =>
  [...value.matchAll(/\{[A-Za-z0-9_]+\}/g)].map((match) => match[0]).sort();

test("sleep guidance locales preserve references, limits and placeholders", () => {
  for (const [source, template] of Object.entries(sleepGuidanceEnglish)) {
    assert.deepEqual(placeholders(template), placeholders(source), source);
    for (const locale of locales) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
      assert.deepEqual(placeholders(translated!), placeholders(template));
      if (template.includes("07:00")) {
        assert.ok(translated!.includes("07:00"), `${locale}: daytime start`);
        assert.ok(translated!.includes("19:00"), `${locale}: daytime end`);
      }
    }
  }
});

test("feed discard consequences and distinct keep/discard actions are localized", () => {
  assert.equal(feedDiscardEnglish.保留记录, "Keep record");
  assert.equal(feedDiscardEnglish.放弃记录, "Discard record");
  assert.match(
    feedDiscardEnglish["结束计时并删除这条喂养记录。此操作无法撤销。"],
    /delete.*cannot be undone/,
  );
  for (const locale of locales) {
    for (const template of Object.values(feedDiscardEnglish)) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
    }
    assert.notEqual(
      manualEnglishOverride(locale, feedDiscardEnglish.保留记录),
      manualEnglishOverride(locale, feedDiscardEnglish.放弃记录),
    );
  }
  assert.equal(
    manualEnglishOverride("zh-Hant", feedDiscardEnglish.放弃记录),
    "放棄記錄",
  );
});

test("Records settings groups and defaults are translated in every additional locale", () => {
  for (const locale of locales) {
    for (const template of Object.values(recordPreferencesEnglish)) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
      assert.deepEqual(placeholders(translated!), placeholders(template));
    }
  }
});

test("daily rhythm translations preserve all date, duration and count placeholders", () => {
  for (const [source, template] of Object.entries(routineTimelineEnglish)) {
    assert.deepEqual(placeholders(template), placeholders(source), source);
    for (const locale of locales) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
      assert.deepEqual(placeholders(translated!), placeholders(template));
    }
  }
});

test("family download help and privacy policy have translations in every additional locale", () => {
  for (const locale of locales) {
    for (const template of Object.values(familyBackupEnglish)) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
      assert.deepEqual(placeholders(translated!), placeholders(template));
    }
  }
});

test("shared reminder status and add controls have translations in every additional locale", () => {
  for (const locale of locales) {
    for (const template of Object.values(sharedReminderEnglish)) {
      const translated = manualEnglishOverride(locale, template);
      assert.ok(translated?.trim(), `${locale}: ${template}`);
      assert.notEqual(translated, template, `${locale}: English fallback`);
    }
  }
});

test("manual safety glossary is complete and preserves placeholders", () => {
  for (const locale of locales) {
    assert.deepEqual(
      Object.keys(manualEnglishOverrides[locale]),
      [...MANUAL_OVERRIDE_KEYS],
      locale,
    );
    for (const key of MANUAL_OVERRIDE_KEYS) {
      const value = manualEnglishOverride(locale, key);
      assert.ok(value?.trim(), `${locale}: ${key}`);
      assert.deepEqual(
        placeholders(value!),
        placeholders(key),
        `${locale}: ${key}`,
      );
    }
  }
});

test("ambiguous baby-care and destructive terms use context-safe wording", () => {
  assert.equal(manualEnglishOverride("ja", "Play"), "あそび");
  assert.equal(manualEnglishOverride("ko", "Theme"), "테마");
  assert.equal(manualEnglishOverride("th", "Poo"), "อุจจาระ");
  assert.equal(manualEnglishOverride("hi", "Formula"), "फ़ॉर्मूला दूध");
  assert.equal(
    manualEnglishOverride("zh-Hant", "Close family"),
    "關閉並刪除家庭",
  );
  assert.equal(manualEnglishOverride("en", "Feed"), undefined);
});

test("reviewed locale-specific corrections override generated drafts", () => {
  assert.equal(
    manualEnglishOverride("zh-Hant", "{name}'s little days"),
    "{name}的小日子",
  );
  assert.equal(
    manualEnglishOverride(
      "th",
      "An older reminder has no reliable time or rule to migrate. In More → Care reminders, delete and recreate it, then review again. Your existing records have not been cleared.",
    ),
    "รายการเตือนเก่าไม่มีเวลาหรือกฎที่เชื่อถือได้สำหรับการย้ายข้อมูล ใน เพิ่มเติม → เตือนความจำเกี่ยวกับการดูแล ให้ลบรายการนี้แล้วสร้างใหม่ จากนั้นตรวจสอบอีกครั้ง บันทึกที่มีอยู่ของคุณไม่ได้ถูกลบ",
  );
  assert.equal(
    manualEnglishOverride("th", "No recovery copy available"),
    "ไม่มีสำเนาสำหรับกู้คืน",
  );
});

test("compact sleep summary is localized without dropping its duration", () => {
  for (const locale of locales) {
    for (const key of ["Awake · {duration}", "Last sleep · {duration}"]) {
      const value = manualEnglishOverride(locale, key);
      assert.ok(value?.trim(), `${locale}: ${key}`);
      assert.deepEqual(
        placeholders(value!),
        ["{duration}"],
        `${locale}: ${key}`,
      );
    }
  }
});

test("compact feed and diaper recency displays elapsed time only", () => {
  for (const locale of locales) {
    const value = manualEnglishOverride(locale, "{duration} ago");
    assert.ok(value?.trim(), locale);
    assert.deepEqual(placeholders(value!), ["{duration}"], locale);
  }
});

test("care acknowledgement action is localized in every additional locale", () => {
  for (const locale of locales) {
    assert.ok(manualEnglishOverride(locale, "OK")?.trim(), locale);
  }
});

test("short care date label is localized in every additional locale", () => {
  for (const locale of locales) {
    assert.ok(manualEnglishOverride(locale, "Date")?.trim(), locale);
  }
});

test("the background update line is translated and keeps its time", () => {
  for (const locale of locales) {
    const translated = manualEnglishOverride(
      locale,
      silentRefreshEnglish["后台更新 {time}"],
    );
    assert.ok(translated?.includes("{time}"), `${locale}: time placeholder`);
    assert.notEqual(
      translated,
      "Background update {time}",
      `${locale}: English fallback`,
    );
  }
});
