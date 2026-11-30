import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORTED_LOCALES, type SupportedLocale } from "./locales";
import { manualEnglishOverride } from "./locales/manualOverrides";
import {
  sleepPredictionEnglish,
  sleepPredictionEnglishOverride,
  sleepPredictionOverrides,
} from "./locales/sleepPredictionOverrides";

const requiredSources = [
  "下一次睡眠参考",
  "{months}个月{days}天 · 日龄{ageDays}天",
  "上次醒来：{time}",
  "已清醒{duration}",
  "最近喂奶：{time}（{duration}前）",
  "暂无近期喂奶记录",
  "醒后参考：{min}–{max}",
  "清醒窗口参考：{min}–{max}",
  "根据近期记录与月龄估算",
  "根据近期记录估算",
  "记录不足，仅显示月龄一般参考",
  "正在参考窗口内；以宝宝的困倦信号为先。",
  "参考窗口已过；不要为了等下一个时间点而让宝宝保持清醒。",
  "正在睡觉，醒来并结束计时后更新具体时间。",
  "需要近期已结束的睡眠，才能确定上次醒来的时间。",
  "可用记录不足，暂时无法估算清醒窗口。",
  "近期清醒间隔差异较大，暂不排具体时间。",
  "较晚的历史范围",
  "这不是等待目标；没有困意时继续观察，出现困意可提前安排。",
  "没有可靠的备选窗口；下一次实际睡醒后会重新计算。",
  "今晚入睡参考",
  "依据近期{days}晚的记录，不代表一定整夜连续睡眠。",
  "夜间入睡规律不足，暂不估算今晚时间。",
  "今晚参考时间已过，请按当前状态安排。",
  "近5天中{days}天、{count}个清醒间隔，加权平均{duration}。",
  "月龄一般参考：{min}–{max}",
  "出生日期无效或缺失，当前仅使用历史记录。",
  "近期喂奶至入睡约{min}–{max}（{days}天记录）；仅描述相关性，不自动缩短窗口。",
  "预计入睡＝上次醒来＋个体化清醒窗口。",
  "采用近5个完整日历日的记录，至少3天有可用间隔；越近权重越高。相同时段记录足够时优先使用。",
  "个体记录占80%，月龄一般参考占20%，月龄带来的调整最多15分钟。这是产品估算规则，未经临床验证。",
  "不会仅因刚喂奶、傍晚或今天记录偏少而缩短窗口，也无法从记录判断困意。",
  "以困倦和饥饿信号为先，不叫醒、不延后喂养、不强行保持清醒。漏记会影响估算；早产或有个别医嘱时请与照护团队一起解读。",
  "Cleveland Clinic · 清醒窗口参考",
  "Raising Children · 困倦信号",
  "历史时段：上午",
  "历史时段：下午",
  "历史时段：傍晚",
  "历史时段：全天",
  "已过的参考窗口",
  "这是参考时间范围，不是必须完成的作息。",
] as const;

const translatedLocales = SUPPORTED_LOCALES.filter(
  (locale): locale is Exclude<SupportedLocale, "en" | "zh-Hans"> =>
    locale !== "en" && locale !== "zh-Hans",
);

const placeholders = (value: string) =>
  [...value.matchAll(/\{[A-Za-z0-9_]+\}/g)].map((match) => match[0]).sort();

test("personalized sleep messages cover every required state through merged locale overrides", () => {
  assert.deepEqual(
    Object.keys(sleepPredictionEnglish).sort(),
    [...requiredSources].sort(),
  );
  assert.equal(
    new Set(Object.values(sleepPredictionEnglish)).size,
    requiredSources.length,
  );
  assert.deepEqual(
    Object.keys(sleepPredictionOverrides).sort(),
    [...translatedLocales].sort(),
  );
  for (const source of requiredSources) {
    const english = sleepPredictionEnglish[source];
    assert.ok(english.trim(), source);
    assert.notEqual(english, source, `${source}: untranslated English`);
    assert.deepEqual(placeholders(english), placeholders(source), source);
    for (const locale of translatedLocales) {
      const direct = sleepPredictionEnglishOverride(locale, english);
      const merged = manualEnglishOverride(locale, english);
      assert.ok(direct?.trim(), `${locale}: ${source}`);
      assert.equal(
        merged,
        direct,
        `${locale}: merged registration for ${source}`,
      );
      assert.notEqual(
        merged,
        english,
        `${locale}: English fallback for ${source}`,
      );
      assert.deepEqual(
        placeholders(merged!),
        placeholders(source),
        `${locale}: ${source}`,
      );
    }
  }
});

test("sleep prediction translations retain exact age feed and evidence placeholders without adding claims", () => {
  const cases = [
    [
      "{months}个月{days}天 · 日龄{ageDays}天",
      ["{ageDays}", "{days}", "{months}"],
    ],
    ["最近喂奶：{time}（{duration}前）", ["{duration}", "{time}"]],
    [
      "近5天中{days}天、{count}个清醒间隔，加权平均{duration}。",
      ["{count}", "{days}", "{duration}"],
    ],
    [
      "近期喂奶至入睡约{min}–{max}（{days}天记录）；仅描述相关性，不自动缩短窗口。",
      ["{days}", "{max}", "{min}"],
    ],
  ] as const;
  for (const [source, expected] of cases) {
    const english = sleepPredictionEnglish[source];
    assert.deepEqual(placeholders(english), expected);
    for (const locale of translatedLocales)
      assert.deepEqual(
        placeholders(manualEnglishOverride(locale, english)!),
        expected,
        locale,
      );
  }
  assert.equal(
    sleepPredictionEnglish["较晚的历史范围"],
    "Later observed range",
  );
  assert.equal(
    sleepPredictionEnglish["已过的参考窗口"],
    "Previous reference window",
  );
  assert.equal(
    sleepPredictionEnglish["这是参考时间范围，不是必须完成的作息。"],
    "This is a reference range, not a schedule to meet.",
  );
  assert.match(
    sleepPredictionEnglish["依据近期{days}晚的记录，不代表一定整夜连续睡眠。"],
    /does not mean uninterrupted sleep all night/,
  );
  assert.match(
    sleepPredictionEnglish[
      "近期喂奶至入睡约{min}–{max}（{days}天记录）；仅描述相关性，不自动缩短窗口。"
    ],
    /association only.*does not automatically shorten/,
  );
});

test("all sleep prediction locales preserve sample thresholds blend weights adjustment cap and source identity", () => {
  const method =
    sleepPredictionEnglish[
      "采用近5个完整日历日的记录，至少3天有可用间隔；越近权重越高。相同时段记录足够时优先使用。"
    ];
  const blend =
    sleepPredictionEnglish[
      "个体记录占80%，月龄一般参考占20%，月龄带来的调整最多15分钟。这是产品估算规则，未经临床验证。"
    ];
  for (const locale of SUPPORTED_LOCALES) {
    const text = (english: string) =>
      locale === "zh-Hans"
        ? Object.entries(sleepPredictionEnglish).find(
            ([, value]) => value === english,
          )![0]
        : locale === "en"
          ? english
          : manualEnglishOverride(locale, english)!;
    assert.deepEqual(
      text(method).match(/\d+/g),
      ["5", "3"],
      `${locale}: evidence thresholds`,
    );
    assert.deepEqual(
      text(blend).match(/\d+/g),
      ["80", "20", "15"],
      `${locale}: disclosed weights and cap`,
    );
    assert.match(
      text(sleepPredictionEnglish["Cleveland Clinic · 清醒窗口参考"]),
      /Cleveland Clinic/,
    );
    assert.match(
      text(sleepPredictionEnglish["Raising Children · 困倦信号"]),
      /Raising Children/,
    );
  }
  assert.match(blend, /product estimation rule, not clinically validated/);
  assert.equal(
    manualEnglishOverride("zh-Hant", blend),
    "個體紀錄占80%，月齡一般參考占20%，月齡帶來的調整最多15分鐘。這是產品估算規則，未經臨床驗證。",
  );
});

test("sleep prediction locale dispatch keeps fallback ownership and distinct state meanings", () => {
  for (const english of Object.values(sleepPredictionEnglish)) {
    assert.equal(sleepPredictionEnglishOverride("en", english), undefined);
    assert.equal(sleepPredictionEnglishOverride("zh-Hans", english), undefined);
  }
  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(
      sleepPredictionEnglishOverride(locale, "Unrelated translation"),
      undefined,
    );
    assert.equal(sleepPredictionEnglishOverride(locale, ""), undefined);
  }
  const states = [
    "记录不足，仅显示月龄一般参考",
    "根据近期记录与月龄估算",
    "根据近期记录估算",
    "可用记录不足，暂时无法估算清醒窗口。",
    "正在睡觉，醒来并结束计时后更新具体时间。",
  ];
  for (const locale of translatedLocales) {
    const translated = states.map((source) =>
      manualEnglishOverride(locale, sleepPredictionEnglish[source]),
    );
    assert.equal(
      new Set(translated).size,
      states.length,
      `${locale}: distinct evidence and current states`,
    );
  }
});
