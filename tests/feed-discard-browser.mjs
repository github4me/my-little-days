import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Fictional local-only records; no family service, payments or native storage.
const root = path.resolve(process.env.BROWSER_EXPORT_DIR ?? "dist-web");
const output = path.resolve("work/feed-discard-review-20261008");
await fs.mkdir(output, { recursive: true });
const running = {
  id: "discard-fixture",
  type: "feed",
  feedKind: "formula",
  feedRunning: true,
  start: "2026-10-08T10:00:00+11:00",
  amount: 120,
  note: "Fictional timer",
};
const other = {
  id: "keep-fixture",
  type: "diaper",
  diaperKind: "wet",
  start: "2026-10-08T09:00:00+11:00",
  note: "Keep unchanged",
};
const browser = await chromium.launch({ headless: true });
let blocked = 0;
try {
  for (const [width, language, dark] of [
    [320, "zh", false],
    [390, "en", true],
    [768, "zh-Hant", true],
    [390, "en", false],
  ]) {
    const name = `${width}-${language}-${dark ? "dark" : "light"}`;
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      colorScheme: dark ? "dark" : "light",
      reducedMotion: "reduce",
      timezoneId: "Australia/Melbourne",
    });
    await context.addInitScript(
      ({ language, dark, running, other }) => {
        if (localStorage.getItem("discard-fixture-seeded")) return;
        localStorage.setItem("discard-fixture-seeded", "true");
        localStorage.setItem("little-days-v1-language", language);
        localStorage.setItem("little-days-v1-dark", String(dark));
        localStorage.setItem(
          "little-days-v1",
          JSON.stringify({
            schemaVersion: 1,
            profile: {
              name: "QQ",
              birthDate: "2026-07-01",
              sex: "unspecified",
            },
            entries: [running, other],
          }),
        );
      },
      { language, dark, running, other },
    );
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://little-days.test") {
        blocked++;
        return route.abort();
      }
      const target = path.resolve(
        root,
        `.${url.pathname === "/" ? "/index.html" : url.pathname}`,
      );
      if (!target.startsWith(root + path.sep)) return route.abort();
      try {
        await route.fulfill({
          body: await fs.readFile(target),
          contentType: target.endsWith(".js")
            ? "application/javascript"
            : target.endsWith(".html")
              ? "text/html"
              : "application/octet-stream",
        });
      } catch {
        await route.fulfill({ status: 404 });
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.clock.setFixedTime(new Date("2026-10-08T10:16:00+11:00"));
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const readEntries = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
      );
    const open = () =>
      page
        .getByRole("button", {
          name: language === "en" ? "Stop" : "停止",
          exact: true,
        })
        .click();
    const discard = () => page.getByTestId("discard-feed-record");
    async function decide(accept) {
      const prompt = page.waitForEvent("dialog");
      const click = discard().click();
      const dialog = await prompt;
      assert.equal(dialog.type(), "confirm");
      assert.match(
        dialog.message(),
        language === "en"
          ? /delete.*cannot be undone/
          : language === "zh-Hant"
            ? /刪除.*無法復原/
            : /删除.*无法撤销/,
      );
      if (accept) await dialog.accept();
      else await dialog.dismiss();
      await click;
    }
    await page.goto("http://little-days.test/");
    await page
      .getByRole("heading", {
        name: language === "en" ? "QQ's little days" : "QQ的每天",
        exact: true,
      })
      .waitFor();
    await open();
    await discard().scrollIntoViewIfNeeded();
    const bounds = await discard().boundingBox();
    assert.ok(
      bounds &&
        bounds.x >= 0 &&
        bounds.x + bounds.width <= width &&
        bounds.height >= 44,
      name,
    );
    await page.screenshot({ path: path.join(output, `${name}.png`) });
    await decide(false);
    assert.deepEqual(await readEntries(), [running, other]);
    await page
      .getByRole("button", {
        name:
          language === "en"
            ? "Cancel and continue feeding"
            : language === "zh-Hant"
              ? "取消，繼續餵養"
              : "取消，继续喂养",
        exact: true,
      })
      .click();
    assert.equal(await discard().count(), 0);
    await open();
    // Failing durable storage must not close the dialog or remove the timer.
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      window.restoreFixtureStorage = () => {
        Storage.prototype.setItem = original;
      };
      Storage.prototype.setItem = function (key, value) {
        if (key === "little-days-v1") throw new Error("fixture write denied");
        return original.call(this, key, value);
      };
    });
    await decide(true);
    await page
      .getByRole("alert")
      .filter({
        hasText:
          language === "en"
            ? "Could not discard"
            : language === "zh-Hant"
              ? "無法放棄記錄"
              : "无法放弃记录",
      })
      .waitFor();
    assert.deepEqual(await readEntries(), [running, other]);
    await page.evaluate(() => window.restoreFixtureStorage());
    await decide(true);
    await discard().waitFor({ state: "detached" });
    assert.deepEqual(await readEntries(), [other]);
    await page.reload();
    await page.getByRole("tab").first().waitFor();
    assert.deepEqual(await readEntries(), [other]);
    assert.equal(
      await page
        .getByRole("button", {
          name: language === "en" ? "Stop" : "停止",
          exact: true,
        })
        .count(),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(
      `${name}: heading, confirmed discard, keep/continue, durable failure/retry and reload passed`,
    );
    await context.close();
  }
  assert.equal(blocked, 0, "no external requests attempted");
} finally {
  await browser.close();
}
