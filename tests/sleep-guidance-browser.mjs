import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Synthetic offline-only App/Records integration, never family records.
process.env.TZ = "Australia/Melbourne";
const now = new Date(2026, 9, 12, 8);
const webRoot = path.resolve(process.env.SLEEP_WEB_ROOT || "dist-web");
const output = path.resolve(".impeccable/review/sleep-personalized");
await fs.mkdir(output, { recursive: true });
const timestamp = (day, hour, minute = 0) =>
  new Date(2026, 9, day, hour, minute).toISOString();
const entries = Array.from({ length: 15 }, (_, offset) => 12 - offset).flatMap(
  (day) => [
    {
      id: `night-${day}`,
      type: "sleep",
      start: timestamp(day - 1, 20),
      end: timestamp(day, 6, 30),
      note: "",
    },
    {
      id: `feed-${day}`,
      type: "feed",
      start: timestamp(day, 7),
      feedKind: "formula",
      amount: 120,
      note: "",
    },
    ...(day === 12
      ? []
      : [
          [9, 10],
          [13, 14],
          [16, 16.5],
        ].map(([start, end], ordinal) => ({
          id: `nap-${day}-${ordinal}`,
          type: "sleep",
          start: timestamp(day, start),
          end: timestamp(day, Math.floor(end), end % 1 ? 30 : 0),
          note: "",
        }))),
  ],
);
const browser = await chromium.launch({ headless: true });
let checks = 0;
const failures = [];
async function runCase({
  width = 390,
  language = "en",
  dark = false,
  large = false,
  variant = "ready",
}) {
  const name = `${width}-${language}-${dark ? "dark" : "light"}${large ? "-large" : ""}-${variant}`;
  const data =
    variant === "empty"
      ? []
      : variant === "sparse"
        ? entries.filter((e) => e.id === "night-12" || e.id === "feed-12")
        : ["running", "just-started"].includes(variant)
          ? [
              ...entries,
              {
                id: "running",
                type: "sleep",
                start:
                  variant === "just-started"
                    ? new Date(now.getTime() + 15000).toISOString()
                    : timestamp(12, 7, 30),
                note: "",
              },
            ]
          : entries;
  const birthDate =
    variant === "missing-age"
      ? ""
      : variant === "future-age"
        ? "2026-10-13"
        : variant === "older"
          ? "2022-04-12"
          : variant === "young"
            ? "2026-07-02"
            : "2026-04-12";
  const caseNow =
    variant === "passed"
      ? new Date(2026, 9, 12, 12)
      : variant === "just-started"
        ? new Date(now.getTime() + 30000)
        : now;
  const sleeping = ["running", "just-started"].includes(variant);
  const context = await browser.newContext({
    viewport: { width, height: width >= 768 ? 1024 : 844 },
    timezoneId: "Australia/Melbourne",
    colorScheme: dark ? "dark" : "light",
    reducedMotion: "reduce",
  });
  try {
    await context.addInitScript(
      ({ data, birthDate, language, dark }) => {
        localStorage.setItem("little-days-v1-language", language);
        localStorage.setItem("little-days-v1-dark", String(dark));
        localStorage.setItem("little-days-v1-record-view", "bars");
        localStorage.setItem(
          "little-days-v1",
          JSON.stringify({
            schemaVersion: 1,
            profile: { name: "Fixture", birthDate, sex: "unspecified" },
            entries: data,
          }),
        );
      },
      { data, birthDate, language, dark },
    );
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.clock.setFixedTime(caseNow);
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://little-days.test") return route.abort();
      const target = path.resolve(
        webRoot,
        `.${url.pathname === "/" ? "/index.html" : url.pathname}`,
      );
      if (!target.startsWith(webRoot + path.sep)) return route.abort();
      try {
        await route.fulfill({
          body: await fs.readFile(target),
          contentType: target.endsWith(".js")
            ? "application/javascript"
            : target.endsWith(".html")
              ? "text/html"
              : "application/octet-stream",
          headers: { "Content-Security-Policy": "connect-src 'none'" },
        });
      } catch {
        await route.fulfill({ status: 404 });
      }
    });
    await page.goto("http://little-days.test");
    await page.getByRole("tab").nth(2).click();
    const toggle = page.getByTestId("sleep-guidance-toggle");
    await toggle.waitFor();
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      "false",
      "existing section collapse preserved",
    );
    const order = await Promise.all(
      ["record-routine-section", "sleep-guidance-section"].map((id) =>
        page.getByTestId(id).boundingBox(),
      ),
    );
    assert.ok(
      order[0].y + order[0].height <= order[1].y + 1,
      "follows Daily rhythm",
    );
    await toggle.focus();
    await page.keyboard.press("Enter");
    const content = page.getByTestId("sleep-guidance-content");
    await content.waitFor();
    await page.getByTestId("sleep-guidance-ring").waitFor();
    assert.equal(
      await content.getByRole("switch").count(),
      0,
      "no confirmation switch",
    );
    assert.equal(await page.getByTestId("sleep-estimate-confirm").count(), 0);
    for (const id of [
      "sleep-reference-content",
      "sleep-time-details-content",
      "sleep-method-content",
    ])
      assert.equal(
        await page.getByTestId(id).count(),
        0,
        `${id} initially collapsed`,
      );
    await page.getByTestId("sleep-cues-warning").waitFor();
    const center = await page.getByTestId("sleep-ring-center").innerText();
    const state = await page.getByTestId("sleep-current-state").innerText();
    const reason = await page.getByTestId("sleep-forecast-reason").innerText();
    if (variant === "empty") {
      assert.match(reason, /completed sleep|not enough/i);
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-estimate-"]').count(),
        0,
      );
    } else if (sleeping) {
      assert.match(reason, /sleeping now/i);
      assert.match(
        await page.getByTestId("sleep-wake-range").innerText(),
        /After waking/i,
      );
      assert.doesNotMatch(center, /\d{1,2}:\d\d[–-]\d{1,2}:\d\d/);
      assert.equal(
        await page.getByTestId("sleep-ring-estimate-1").count(),
        0,
        "no invented wake-up clock time",
      );
    } else {
      if (variant !== "passed")
        assert.match(
          center,
          /\d{1,2}:\d\d[–-]\d{1,2}:\d\d/,
          "automatic clock range in the current half-day",
        );
      assert.match(state, /06:30|6:30/, "actual last wake visible");
      assert.match(state, /07:00|7:00/, "actual feed visible");
      if (variant === "passed") {
        assert.match(reason, /has passed/i);
        assert.match(center, /reference window is in the other half-day/i);
        await page.getByTestId("sleep-time-details-toggle").click();
        assert.match(
          await page.getByTestId("sleep-time-details-content").innerText(),
          /Previous reference.*\d{1,2}:\d\d[–-]\d{1,2}:\d\d/s,
          "the actual previous window remains available without drawing it in the afternoon",
        );
        await page.getByTestId("sleep-time-details-toggle").click();
        assert.equal(
          await page.getByTestId("sleep-ring-estimate-1").count(),
          0,
          "passed range not future arc",
        );
      } else
        assert.equal(
          await page.getByTestId("sleep-ring-estimate-1").count(),
          1,
        );
      if (variant === "sparse") {
        assert.doesNotMatch(
          await content.innerText(),
          /statistical estimate from records/i,
          "age-only reference must not claim personal evidence",
        );
        assert.match(
          await page.getByTestId("sleep-estimate-source").innerText(),
          /general age reference only/i,
        );
        assert.match(
          await page.getByTestId("sleep-bedtime-window").innerText(),
          /Not enough of a night-time sleep-start pattern to estimate tonight's time\./,
        );
      } else {
        assert.match(
          await page.getByTestId("sleep-personal-basis").innerText(),
          /5/,
        );
        assert.match(
          await page.getByTestId("sleep-bedtime-window").innerText(),
          /19:45|7:45/,
        );
      }
    }
    await page.getByTestId("sleep-reference-toggle").click();
    const ageText = await page.getByTestId("sleep-age-reference").innerText();
    if (variant === "young") {
      assert.match(
        state,
        /3.*10.*102/,
        "exact months residual days and chronological days",
      );
      assert.match(ageText, /4 months|不足4个?月|不足4個月/i);
      assert.doesNotMatch(ageText, /12–16/, "no under-four total target");
    }
    if (variant === "older") assert.match(ageText, /10–13/);
    if (["missing-age", "future-age"].includes(variant)) {
      assert.match(state, /missing or invalid/);
      assert.match(
        await page.getByTestId("sleep-estimate-source").innerText(),
        /^Estimated from recent records$/,
      );
    }
    await page.getByTestId("sleep-reference-toggle").click();
    await page.getByTestId("sleep-method-toggle").click();
    assert.equal(
      await page.getByTestId("sleep-method-content").getByRole("link").count(),
      5,
    );
    const methodText = await page
      .getByTestId("sleep-method-content")
      .innerText();
    if (
      ["sparse", "empty", "missing-age", "future-age", "older"].includes(
        variant,
      )
    ) {
      assert.doesNotMatch(
        methodText,
        /80%|20%/,
        "fallback method must not claim an age/history blend",
      );
      if (["sparse", "empty"].includes(variant)) {
        assert.match(methodText, /general age reference only/i);
        assert.doesNotMatch(methodText, /personalized awake interval/i);
      }
    } else assert.match(methodText, /80%/);
    assert.doesNotMatch(
      await content.innerText(),
      /\{(?:months|days|ageDays|duration|count|min|max|time)\}/,
    );
    await page.getByTestId("sleep-method-toggle").click();
    if (large)
      await content.evaluate((root) => {
        for (const node of root.querySelectorAll("div")) {
          if (node.children.length) continue;
          const css = getComputedStyle(node);
          node.style.fontSize = `${parseFloat(css.fontSize) * 1.6}px`;
          node.style.lineHeight = `${parseFloat(css.lineHeight) * 1.6}px`;
        }
      });
    const overflow = await content.evaluate((root) => {
      const bounds = root.getBoundingClientRect();
      return [...root.querySelectorAll("div")].filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          box.width > 0 &&
          (box.left < bounds.left - 2 || box.right > bounds.right + 2)
        );
      }).length;
    });
    assert.equal(overflow, 0, "no horizontal overflow");
    for (const target of await content.getByRole("button").all()) {
      const box = await target.boundingBox();
      assert.ok(box.height >= 44 && box.width >= 44, "accessible target");
    }
    await page
      .getByTestId("sleep-guidance-section")
      .evaluate((node) => node.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: path.join(output, `${name}-top.png`) });
    await page
      .getByTestId("sleep-today-estimate")
      .evaluate((node) => node.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: path.join(output, `${name}-windows.png`) });
    await toggle.click();
    await toggle.click();
    assert.equal(
      await page.getByTestId("sleep-ring-center").innerText(),
      center,
      "reopening restores result automatically",
    );
    if (["missing-age", "future-age"].includes(variant)) {
      await page.getByTestId("sleep-reference-toggle").click();
      await page
        .getByRole("button", { name: "Open baby profile", exact: true })
        .click();
      assert.equal(await content.count(), 0, "DOB recovery reachable");
    }
    assert.deepEqual(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
      ),
      data,
      "records unchanged",
    );
    assert.deepEqual(errors, [], "no runtime errors");
    checks++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.stack}`);
  } finally {
    await context.close();
  }
}
try {
  for (const width of [320, 390, 768])
    for (const language of ["en", "zh-Hans", "zh-Hant"])
      for (const dark of [false, true])
        await runCase({ width, language, dark });
  await runCase({ width: 320, language: "en", dark: true, large: true });
  await runCase({ width: 320, language: "zh-Hans", large: true });
  for (const variant of [
    "empty",
    "sparse",
    "running",
    "just-started",
    "young",
    "older",
    "missing-age",
    "future-age",
    "passed",
  ])
    await runCase({ variant });
  await runCase({ variant: "young", language: "zh-Hans", width: 320 });
  await runCase({ variant: "young", language: "zh-Hant", dark: true });
} finally {
  await browser.close();
}
assert.deepEqual(failures, [], failures.join("\n\n"));
console.log(
  `Automatic sleep guidance browser: ${checks} scenarios passed; synthetic records unchanged.`,
);
