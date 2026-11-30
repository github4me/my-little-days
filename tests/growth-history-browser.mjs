import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

export async function verifyGrowthHistory(page, screenshotDir) {
  const growth = (id, hour, values) => ({
    id,
    type: "growth",
    start: `2026-11-09T${String(hour).padStart(2, "0")}:00:00+11:00`,
    note: "",
    ...values,
  });
  // Deliberately unsorted, with separate records, a combined measurement,
  // and enough weights to exercise the filtered history expansion boundary.
  const entries = [
    growth("head", 17, { head: 42 }),
    growth("combined", 19, { weight: 7.29, length: 67.5, head: 42.1 }),
    growth("length", 18, { length: 67 }),
    ...Array.from({ length: 6 }, (_, i) =>
      growth(`weight-${i}`, 10 + i, { weight: 6 + i / 10 }),
    ),
    {
      id: "feed",
      type: "feed",
      feedKind: "formula",
      start: "2026-11-09T20:00:00+11:00",
      amount: 100,
      note: "",
    },
  ];
  const labels = {
    zh: {
      tab: "成长",
      all: "全部",
      weight: "体重",
      length: "身长",
      head: "头围",
      more: "显示 2 条历史记录",
      hide: "收起历史记录",
      edit: /^编辑测量 · /,
      close: "关闭记录编辑",
      fields: ["体重 · kg", "身长 · cm", "头围 · cm"],
    },
    en: {
      tab: "Growth",
      all: "All",
      weight: "Weight",
      length: "Length",
      head: "Head",
      more: "Show 2 earlier records",
      hide: "Hide earlier records",
      edit: /^Edit Measure · /,
      close: "Close editor",
      fields: ["Weight · kg", "Length · cm", "Head · cm"],
    },
  };
  const details = () =>
    page.getByTestId("growth-history-detail").allTextContents();
  async function selectEnglishIfNeeded() {
    await page.getByRole("tab").first().waitFor();
    if (await page.getByRole("tab", { name: "Growth", exact: true }).count())
      return;
    // The shared browser harness intentionally resets language to Chinese on
    // reload. Switch through the real picker instead of modifying its setup.
    await page.getByRole("tab").last().click();
    await page.getByTestId("language-picker-row").click();
    await page.getByRole("radio", { name: "English", exact: true }).click();
  }
  for (const language of ["zh", "en"]) {
    for (const dark of [false, true]) {
      for (const width of [320, 430]) {
        await page.setViewportSize({ width, height: 932 });
        await page.evaluate(
          ({ entries, language, dark }) => {
            localStorage.setItem("little-days-v1-language", language);
            localStorage.setItem("little-days-v1-dark", String(dark));
            localStorage.setItem(
              "little-days-v1",
              JSON.stringify({
                schemaVersion: 1,
                profile: {
                  name: "Growth test",
                  birthDate: "2026-07-01",
                  sex: "male",
                },
                entries,
              }),
            );
          },
          { entries, language, dark },
        );
        await page.reload();
        const l = labels[language];
        if (language === "en") await selectEnglishIfNeeded();
        await page.getByRole("tab", { name: l.tab, exact: true }).click();
        const combined =
          language === "zh"
            ? "7.29 kg · 身长 67.5 cm · 头围 42.1 cm"
            : "7.29 kg · Length 67.5 cm · Head 42.1 cm";
        const length = language === "zh" ? "身长" : "Length";
        const head = language === "zh" ? "头围" : "Head";
        assert.deepEqual(await details(), [
          combined,
          `${length} 67 cm`,
          `${head} 42 cm`,
          "6.5 kg",
          "6.4 kg",
        ]);
        await page.getByRole("button", { name: l.weight, exact: true }).click();
        assert.deepEqual(await details(), [
          "7.29 kg",
          "6.5 kg",
          "6.4 kg",
          "6.3 kg",
          "6.2 kg",
        ]);
        await page.getByRole("button", { name: l.more, exact: true }).click();
        assert.deepEqual(await details(), [
          "7.29 kg",
          "6.5 kg",
          "6.4 kg",
          "6.3 kg",
          "6.2 kg",
          "6.1 kg",
          "6 kg",
        ]);
        const first = page.getByTestId("growth-history-row").first();
        await first.getByRole("button", { name: l.edit }).click();
        for (const [index, value] of ["7.29", "67.5", "42.1"].entries())
          assert.equal(
            await page
              .getByLabel(l.fields[index], { exact: true })
              .inputValue(),
            value,
          );
        await page.getByLabel(l.close, { exact: true }).click();
        await page.getByRole("button", { name: l.length, exact: true }).click();
        assert.deepEqual(await details(), [
          `${length} 67.5 cm`,
          `${length} 67 cm`,
        ]);
        assert.equal(
          await page.getByRole("button", { name: l.hide, exact: true }).count(),
          0,
        );
        await page.getByRole("button", { name: l.head, exact: true }).click();
        assert.deepEqual(await details(), [`${head} 42.1 cm`, `${head} 42 cm`]);
        await page.getByRole("button", { name: l.all, exact: true }).click();
        assert.deepEqual(await details(), [
          combined,
          `${length} 67 cm`,
          `${head} 42 cm`,
          "6.5 kg",
          "6.4 kg",
          "6.3 kg",
          "6.2 kg",
          "6.1 kg",
          "6 kg",
        ]);
        // Filtering and cancelling an editor must never strip the other fields.
        assert.deepEqual(
          await page.evaluate(
            () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
          ),
          entries,
        );
        await page.getByRole("button", { name: l.weight, exact: true }).click();
        await page.getByRole("button", { name: l.hide, exact: true }).click();
        await page
          .getByRole("button", { name: l.weight, exact: true })
          .scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(
            screenshotDir,
            `growth-history-${language}-${dark ? "dark" : "light"}-${width}.png`,
          ),
        });
      }
    }
  }
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("little-days-v1"));
    state.entries = state.entries.filter(
      (e) => e.id.startsWith("weight-") || e.type === "feed",
    );
    localStorage.setItem("little-days-v1", JSON.stringify(state));
  });
  await page.reload();
  await selectEnglishIfNeeded();
  await page.getByRole("tab", { name: "Growth", exact: true }).click();
  await page.getByRole("button", { name: "Head", exact: true }).click();
  assert.deepEqual(await details(), []);
  assert.equal(
    await page
      .getByRole("button", { name: /^Show \d+ earlier records$/ })
      .count(),
    0,
  );
  await page.getByRole("button", { name: "Weight", exact: true }).click();
  assert.deepEqual(await details(), [
    "6.5 kg",
    "6.4 kg",
    "6.3 kg",
    "6.2 kg",
    "6.1 kg",
  ]);
  console.log(
    "PASS: growth history filtering, combined values, chronological order, expansion and original editor records across 8 language/theme/size combinations; empty metric recovery.",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      timezoneId: "Australia/Melbourne",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // Entirely disposable browser storage; block every non-fixture origin.
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://little-days.test") return route.abort();
      const file = path.resolve(
        process.env.BROWSER_EXPORT_DIR ?? "dist-web",
        "." + (url.pathname === "/" ? "/index.html" : url.pathname),
      );
      try {
        await route.fulfill({
          body: await fs.readFile(file),
          contentType: file.endsWith(".js")
            ? "application/javascript"
            : file.endsWith(".html")
              ? "text/html"
              : "application/octet-stream",
        });
      } catch {
        await route.fulfill({ status: 404, body: "not found" });
      }
    });
    const output =
      process.env.SCREENSHOT_OUTPUT_DIR ??
      "artifacts/growth-history-screenshots";
    await fs.mkdir(output, { recursive: true });
    await page.goto("http://little-days.test/");
    await verifyGrowthHistory(page, output);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
