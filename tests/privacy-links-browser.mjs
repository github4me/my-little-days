import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Synthetic, isolated web acceptance. Never contacts family services or the
// public website; native Safari, VoiceOver and Dynamic Type need device checks.
const root = path.resolve(process.env.BROWSER_EXPORT_DIR ?? "dist-web");
const output = path.resolve(
  process.env.PRIVACY_REVIEW_DIR ?? "work/privacy-ai-review-20261013",
);
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const [width, language, dark] of [
    [320, "zh", false],
    [390, "en", true],
    [390, "zh-Hant", false],
    [768, "zh", true],
    [1024, "en", false],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      colorScheme: dark ? "dark" : "light",
    });
    await context.addInitScript(
      ({ language, dark }) => {
        localStorage.setItem("little-days-v1-language", language);
        localStorage.setItem("little-days-v1-dark", String(dark));
      },
      { language, dark },
    );
    const destinations = [
      "https://github4me.github.io/my-little-days-privacy/privacy/",
      "https://github4me.github.io/my-little-days-privacy/",
    ];
    const requests = [];
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (destinations.includes(url.href)) {
        requests.push(url.href);
        return route.fulfill({
          status: 200,
          contentType: "text/html",
          body: "<title>Test destination</title>Browser handoff fixture",
        });
      }
      if (url.origin !== "http://little-days.test") return route.abort();
      const target = path.resolve(
        root,
        `.${url.pathname === "/" ? "/index.html" : url.pathname}`,
      );
      if (!target.startsWith(root + path.sep)) return route.abort();
      try {
        return route.fulfill({
          body: await fs.readFile(target),
          contentType: target.endsWith(".js")
            ? "application/javascript"
            : target.endsWith(".html")
              ? "text/html"
              : "application/octet-stream",
        });
      } catch {
        return route.fulfill({ status: 404, body: "Not found" });
      }
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://little-days.test/");
    await page
      .getByRole("tab", {
        name: language === "en" ? "More" : "我的",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name:
          language === "en"
            ? "Privacy & support"
            : language === "zh-Hant"
              ? "隱私與支援"
              : "隐私与支持",
        exact: true,
      })
      .click();
    for (const id of ["privacy-policy-link", "support-website-link"]) {
      const control = page.getByTestId(id);
      await control.waitFor();
      const box = await control.boundingBox();
      assert.ok(
        box &&
          box.x >= 0 &&
          box.x + box.width <= width &&
          box.y >= 0 &&
          box.y + box.height < 800,
        id,
      );
      assert.ok(box.width >= 44 && box.height >= 44);
      assert.equal(await control.getAttribute("role"), "link");
    }
    assert.deepEqual(
      requests,
      [],
      "opening the app page must not contact a public site",
    );
    const disclosure = page.getByTestId("privacy-ai-sharing");
    const disclosureText = await disclosure.innerText();
    const expectedCopy =
      language === "en"
        ? [
            "separate consent",
            "exact age in days, time zone, current time",
            "previous 7 complete local days excluding today, plus today up to now",
            "from now until local midnight",
            "Recorded sleep always comes from your saved records",
            "sleep and feeding times, types and milk amounts",
            "our server and OpenAI",
            "Names, dates of birth, photos and notes are not sent",
            "does not recall data already sent",
            "Your saved records are unaffected",
            "our server temporarily stores the request and result",
            "results expire at local midnight",
            "may be inaccurate",
          ]
        : language === "zh-Hant"
          ? [
              "單獨同意",
              "準確日齡、時區、目前時間",
              "不含今天的前7個完整本地日期和今天截至現在",
              "從現在到當地午夜",
              "已記錄的睡眠始終以儲存的紀錄為準",
              "睡眠、餵奶時間、類型及奶量",
              "我們的伺服器和OpenAI",
              "不會傳送姓名、出生日期、照片或備註",
              "不會撤回已經傳送的資料",
              "已儲存的紀錄不受影響",
              "我們的伺服器會暫時儲存請求和結果",
              "結果在當地午夜失效",
              "可能不準確",
            ]
          : [
              "单独同意",
              "准确日龄、时区、当前时间",
              "不含今天的前7个完整本地日期和今天截至现在",
              "从现在到当地午夜",
              "已记录的睡眠始终以保存的记录为准",
              "睡眠、喂奶时间、类型及奶量",
              "我们的服务器和OpenAI",
              "不会发送姓名、出生日期、照片或备注",
              "不会撤回已经发送的数据",
              "已保存的记录不受影响",
              "我们的服务器会临时保存请求和结果",
              "结果在当地午夜失效",
              "可能不准确",
            ];
    for (const expected of expectedCopy)
      assert.ok(disclosureText.includes(expected), `${language}: ${expected}`);
    assert.equal(
      await disclosure.getByRole("button").count(),
      0,
      "the privacy page does not opt a user in",
    );
    assert.ok(
      (await page.getByTestId("privacy-sharing-summary").innerText()).includes(
        language === "en"
          ? "also available in personal mode"
          : language === "zh-Hant"
            ? "個人模式也可使用"
            : "个人模式也可使用",
      ),
    );
    await page.screenshot({
      path: path.join(
        output,
        `privacy-${width}-${language}-${dark ? "dark" : "light"}.png`,
      ),
    });
    for (const [index, id] of [
      "privacy-policy-link",
      "support-website-link",
    ].entries()) {
      const opened = context.waitForEvent("page");
      await page.getByTestId(id).click();
      const popup = await opened;
      await popup.waitForURL(destinations[index]);
      assert.equal(popup.url(), destinations[index]);
      await popup.close();
    }
    assert.deepEqual(requests, destinations);
    assert.deepEqual(errors, []);
    await page
      .getByRole("button", {
        name:
          language === "en"
            ? "Back to More"
            : language === "zh-Hant"
              ? "返回「我的」"
              : "返回我的",
        exact: true,
      })
      .click();
    assert.equal(await page.getByTestId("privacy-policy-link").count(), 0);
    await context.close();
  }
  console.log(
    "PASS: separate AI-sharing disclosure, minimized input/exclusions, revocation limits, no automatic opt-in, public link handoffs, English/Simplified/Traditional Chinese, light/dark, 320/390/768/1024px, and Back navigation.",
  );
} finally {
  await browser.close();
}
