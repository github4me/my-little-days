import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

// Synthetic offline App/Records integration. All network access is blocked;
// clocks and persisted records belong only to these disposable browser contexts.
process.env.TZ = "Australia/Melbourne";
const webRoot = path.resolve(process.env.SLEEP_WEB_ROOT || "dist-web");
const output = path.resolve(".impeccable/review/sleep-halfday");
await fs.mkdir(output, { recursive: true });
const moment = (day, hour = 0, minute = 0) =>
  new Date(2026, 9, day, hour, minute);
const sleep = (id, day, startMinute, endMinute) => ({
  id,
  type: "sleep",
  start: moment(day, 0, startMinute).toISOString(),
  ...(endMinute === undefined
    ? {}
    : { end: moment(day, 0, endMinute).toISOString() }),
  note: "",
});
const base = Array.from({ length: 6 }, (_, index) => 7 + index).flatMap(
  (day) => [
    sleep(`night-${day}`, day, -240, 390),
    {
      id: `feed-${day}`,
      type: "feed",
      start: moment(day, 7).toISOString(),
      feedKind: "formula",
      amount: 120,
      note: "",
    },
    ...(day === 12
      ? []
      : [
          [540, 600],
          [780, 840],
          [960, 990],
        ].map(([from, until], index) =>
          sleep(`nap-${day}-${index}`, day, from, until),
        )),
  ],
);
const denseTimes = [
  [780, 783],
  [785, 788],
  [790, 791],
  [840, 842],
  [900, 904],
];
function fixture(variant) {
  if (variant === "pm")
    return {
      now: moment(12, 17),
      entries: [
        ...base,
        sleep("cross-noon", 12, 705, 740),
        sleep("afternoon", 12, 840, 880),
        sleep("running", 12, 990),
      ],
    };
  if (variant === "noon")
    return {
      now: moment(12, 11, 59),
      entries: [...base, sleep("late-morning", 12, 660, 700)],
    };
  if (variant === "midnight")
    return {
      now: moment(12, 23, 59),
      entries: [...base, sleep("cross-midnight-running", 12, 1410)],
    };
  if (variant === "dense")
    return {
      now: moment(12, 17),
      birthDate: "",
      entries: denseTimes.map(([from, until], index) =>
        sleep(`short-${index}`, 12, from, until),
      ),
    };
  if (variant === "clean-labels")
    return {
      now: moment(12, 10),
      birthDate: "",
      entries: [sleep("clean", 12, 420, 480)],
    };
  return { now: moment(12, 8), entries: base };
}
const clockText = (minute) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const texts = (language) =>
  language === "en"
    ? {
        am: "Midnight to noon",
        pm: "Noon to midnight",
        start: /Start:/,
        end: /End:/,
        ongoing: /Until now:.*17:00.*ongoing/s,
        earliest: /Earliest start:/,
        latest: /Latest start:/,
        cross: /across this half-day boundary/i,
      }
    : {
        am: "凌晨至中午",
        pm: "中午至午夜",
        start: /开始：/,
        end: /结束：/,
        ongoing: /至今：.*17:00.*进行中/s,
        earliest: /最早入睡：/,
        latest: /最晚入睡：/,
        cross: /跨越本时段边界/,
      };

async function routeExport(page) {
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
}

async function assertLayout(page, content) {
  const overflow = await content.evaluate((root) => {
    const bounds = root.getBoundingClientRect();
    return [...root.querySelectorAll("div")]
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.width > 0 &&
          (rect.left < bounds.left - 2 || rect.right > bounds.right + 2)
        );
      })
      .map((node) => ({
        id: node.dataset.testid,
        text: node.textContent?.slice(0, 70),
      }));
  });
  assert.deepEqual(overflow, [], "native text stays within the guidance card");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 2,
    ),
    true,
    "no page horizontal overflow",
  );
  const geometry = await page
    .getByTestId("sleep-guidance-ring")
    .evaluate((root) => {
      const svg = root.querySelector("svg");
      const box = svg.getBoundingClientRect();
      const labels = [...svg.querySelectorAll("text")]
        .map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            id: node.dataset.testid || node.textContent,
            text: node.textContent,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          };
        })
        .filter((label) => label.width > 0 && label.height > 0);
      const overlap = [];
      for (let i = 0; i < labels.length; i++)
        for (let j = 0; j < i; j++) {
          const a = labels[i],
            b = labels[j];
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          )
            overlap.push([a.id, b.id]);
        }
      return {
        overlap,
        clipped: labels.filter(
          (label) =>
            label.left < box.left - 1 ||
            label.right > box.right + 1 ||
            label.top < box.top - 1 ||
            label.bottom > box.bottom + 1,
        ),
      };
    });
  assert.deepEqual(
    geometry.overlap,
    [],
    "SVG endpoint, index and hour labels do not overlap",
  );
  assert.deepEqual(geometry.clipped, [], "SVG labels stay inside the dial");
  assert.doesNotMatch(
    await page.getByTestId("sleep-ring-ranges").innerText(),
    /\{(?:time|index|period)\}/,
    "all range placeholders resolve",
  );
}

async function assertHalfDay(page, language, period) {
  await expect(page.getByTestId("sleep-ring-period")).toContainText(
    texts(language)[period],
  );
  await expect(page.getByTestId("sleep-ring-period")).toContainText(
    period === "am" ? "00:00–12:00" : "12:00–24:00",
  );
  const accessible = await page
    .getByTestId("sleep-guidance-ring")
    .getAttribute("aria-label");
  assert.ok(
    accessible?.includes(texts(language)[period]),
    "accessible clock description identifies its half-day",
  );
  await expect(page.getByTestId("sleep-ring-ranges")).toBeVisible();
}

const browser = await chromium.launch({ headless: true });
const failures = [];
let checks = 0;
async function runCase({
  width = 390,
  language = "en",
  dark = false,
  large = false,
  variant = "am",
} = {}) {
  const name = `${variant}-${width}-${language}-${dark ? "night" : "light"}${large ? "-large-text" : ""}`;
  const { now, entries, birthDate = "2026-07-02" } = fixture(variant);
  const boundary = variant === "noon" || variant === "midnight";
  const context = await browser.newContext({
    viewport: { width, height: width >= 768 ? 1024 : 844 },
    timezoneId: "Australia/Melbourne",
    colorScheme: dark ? "dark" : "light",
    reducedMotion: "reduce",
  });
  try {
    await context.addInitScript(
      ({ entries, birthDate, language, dark }) => {
        localStorage.setItem("little-days-v1-language", language);
        localStorage.setItem("little-days-v1-dark", String(dark));
        localStorage.setItem("little-days-v1-record-view", "bars");
        localStorage.setItem(
          "little-days-v1",
          JSON.stringify({
            schemaVersion: 1,
            profile: {
              name: "Half-day fixture",
              birthDate,
              sex: "unspecified",
            },
            entries,
          }),
        );
      },
      { entries, birthDate, language, dark },
    );
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (boundary)
      await page.clock.install({ time: new Date(now.getTime() - 60_000) });
    else await page.clock.setFixedTime(now);
    await routeExport(page);
    await page.goto("http://little-days.test");
    await page.getByRole("tab").nth(2).click();
    const toggle = page.getByTestId("sleep-guidance-toggle");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    const content = page.getByTestId("sleep-guidance-content");
    await page.getByTestId("sleep-ring-ranges").waitFor();
    if (boundary) await page.clock.pauseAt(now);
    const labels = texts(language);
    await assertHalfDay(
      page,
      language,
      ["am", "noon", "clean-labels"].includes(variant) ? "am" : "pm",
    );
    const range = (id) => page.getByTestId(`sleep-ring-range-${id}`);

    if (variant === "am") {
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-range-actual-"]').count(),
        1,
      );
      const actual = await range("actual-0").innerText();
      assert.match(actual, labels.start);
      assert.match(actual, /20:00/);
      assert.match(actual, labels.end);
      assert.match(actual, /06:30/);
      assert.match(
        actual,
        /11/,
        "cross-night start includes previous date rather than clipped midnight",
      );
      assert.match(actual, labels.cross);
      assert.doesNotMatch(actual, /(?:Start:|开始：)\s*00:00/);
      assert.equal(
        await page.getByTestId("sleep-ring-continuation-actual-0-0").count(),
        1,
      );
      assert.equal(
        await page.getByTestId("sleep-ring-endpoint-actual-0-start").count(),
        0,
        "no false start label at midnight",
      );
      const next = await range("estimate-1").innerText();
      assert.match(next, labels.earliest);
      assert.match(next, /08:45/);
      assert.match(next, labels.latest);
      assert.match(next, /09:20/);
      assert.equal(
        await page.getByTestId("sleep-ring-estimate-3").count(),
        0,
        "tonight is outside the morning dial",
      );
      assert.equal(await range("estimate-3").count(), 0);
      const endpointCount = await page
        .locator('[data-testid^="sleep-ring-endpoint-"]')
        .count();
      const indexCount = await page
        .locator('[data-testid^="sleep-ring-index-"]')
        .count();
      assert.ok(
        endpointCount > 0 || indexCount === 2,
        "small dial provides endpoint captions or corresponding numbered ranges",
      );
    } else if (variant === "pm") {
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-range-actual-"]').count(),
        3,
      );
      const cross = await range("actual-0").innerText();
      assert.match(cross, /11:45/);
      assert.match(cross, /12:20/);
      assert.match(cross, labels.cross);
      assert.equal(
        await page.getByTestId("sleep-ring-continuation-actual-0-0").count(),
        1,
      );
      assert.equal(
        await page.getByTestId("sleep-ring-endpoint-actual-0-start").count(),
        0,
      );
      const afternoon = await range("actual-1").innerText();
      assert.match(afternoon, /14:00/);
      assert.match(afternoon, /14:40/);
      const running = await range("actual-2").innerText();
      assert.match(running, /16:30/);
      assert.match(running, labels.ongoing);
      assert.doesNotMatch(
        running,
        labels.end,
        "running timer has no invented end",
      );
      assert.doesNotMatch(
        await page.getByTestId("sleep-ring-ranges").innerText(),
        /06:30/,
        "no morning-only sleep listed",
      );
      assert.equal(
        await page.getByTestId("sleep-ring-estimate-1").count(),
        0,
        "no predicted wake during ongoing sleep",
      );
    } else if (variant === "dense") {
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-range-actual-"]').count(),
        denseTimes.length,
      );
      for (let index = 0; index < denseTimes.length; index++) {
        const text = await range(`actual-${index}`).innerText();
        assert.ok(text.includes(clockText(denseTimes[index][0])));
        assert.ok(text.includes(clockText(denseTimes[index][1])));
        assert.match(text, labels.start);
        assert.match(text, labels.end);
      }
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-endpoint-"]').count(),
        0,
        "crowded two-minute gaps use complete native ranges rather than overlapping SVG times",
      );
      const indexes = await page
        .locator('[data-testid^="sleep-ring-index-"]')
        .count();
      assert.ok(
        indexes === 0 || indexes === denseTimes.length,
        "number markers are all-or-none when dense; text ranges remain complete",
      );
    } else if (variant === "clean-labels") {
      assert.equal(
        await page
          .getByTestId("sleep-ring-endpoint-actual-0-start")
          .textContent(),
        "07:00",
      );
      assert.equal(
        await page
          .getByTestId("sleep-ring-endpoint-actual-0-end")
          .textContent(),
        "08:00",
      );
      assert.equal(
        await page.locator('[data-testid^="sleep-ring-index-"]').count(),
        0,
        "uncrowded endpoints are labelled directly",
      );
      assert.match(await range("actual-0").innerText(), /07:00[\s\S]*08:00/);
    } else if (boundary) {
      const initialPeriod = await page
        .getByTestId("sleep-ring-period")
        .innerText();
      await page.evaluate(() => {
        window.__halfDayNoReload = "original mounted page";
      });
      if (variant === "noon") {
        assert.match(await range("actual-1").innerText(), /11:00[\s\S]*11:40/);
        assert.equal(
          await page.getByTestId("sleep-ring-estimate-1").count(),
          0,
          "next window lies in the other half before noon",
        );
        assert.doesNotMatch(
          await page.getByTestId("sleep-ring-center").innerText(),
          /No reference window|暂无参考时间窗/,
          "other-half prediction is not misreported as absent",
        );
      } else assert.match(await range("actual-0").innerText(), /23:30/);
      await page.clock.fastForward(60_000);
      await assertHalfDay(page, language, variant === "noon" ? "pm" : "am");
      assert.notEqual(
        await page.getByTestId("sleep-ring-period").innerText(),
        initialPeriod,
      );
      assert.equal(
        await page.evaluate(() => window.__halfDayNoReload),
        "original mounted page",
        "rollover updates live without navigation",
      );
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      if (variant === "noon") {
        assert.equal(
          await page
            .locator('[data-testid^="sleep-ring-range-actual-"]')
            .count(),
          0,
          "completed morning naps leave afternoon projection",
        );
        assert.equal(
          await page.getByTestId("sleep-ring-estimate-1").count(),
          1,
          "same known next window becomes visible after noon",
        );
      } else {
        // At exactly midnight an ongoing record has zero visible elapsed arc;
        // after the next minute it appears with its true previous-day start.
        assert.equal(
          await page
            .locator('[data-testid^="sleep-ring-range-actual-"]')
            .count(),
          0,
        );
        await page.clock.fastForward(60_000);
        const ongoing = await range("actual-0").innerText();
        assert.match(ongoing, /23:30/);
        assert.match(
          ongoing,
          /12/,
          "midnight source start still identifies the previous date",
        );
        assert.match(ongoing, /00:01/);
        assert.doesNotMatch(ongoing, labels.end);
        assert.equal(
          await page.getByTestId("sleep-ring-continuation-actual-0-0").count(),
          1,
        );
      }
    }

    if (large)
      await content.evaluate((root) => {
        for (const node of root.querySelectorAll("div")) {
          if (node.children.length) continue;
          const css = getComputedStyle(node),
            size = parseFloat(css.fontSize),
            line = parseFloat(css.lineHeight);
          if (!Number.isFinite(size)) continue;
          node.style.fontSize = `${size * 1.6}px`;
          node.style.lineHeight = `${(Number.isFinite(line) ? line : size * 1.4) * 1.6}px`;
        }
      });
    await assertLayout(page, content);
    assert.deepEqual(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
      ),
      entries,
      "records unchanged by visual projection and clock advancement",
    );
    assert.deepEqual(errors, [], "no runtime errors");
    await page
      .getByTestId("sleep-ring-period")
      .evaluate((node) =>
        node.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await page.screenshot({
      path: path.join(output, `${name}-dial.png`),
      animations: "disabled",
    });
    const rangeList = page.getByTestId("sleep-ring-ranges");
    const listHeight = (await rangeList.boundingBox()).height;
    // Evidence-only taller viewport keeps the fixed tab bar outside this full
    // range-list crop. All assertions above use the original viewport.
    await page.setViewportSize({
      width,
      height: Math.max(width >= 768 ? 1024 : 844, Math.ceil(listHeight) + 160),
    });
    await rangeList.evaluate((node) =>
      node.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await rangeList.screenshot({
      path: path.join(output, `${name}-ranges.png`),
      animations: "disabled",
    });
    console.log(`PASS ${name}`);
    checks++;
  } catch (error) {
    failures.push(`${name}: ${error.stack}`);
  } finally {
    await context.close();
  }
}

try {
  for (const width of [320, 390, 768])
    for (const language of ["en", "zh-Hans"])
      for (const dark of [false, true]) {
        await runCase({ width, language, dark, variant: "am" });
        await runCase({ width, language, dark, variant: "pm" });
      }
  for (const language of ["en", "zh-Hans"]) {
    await runCase({ width: 320, language, dark: true, variant: "dense" });
    await runCase({ width: 768, language, variant: "clean-labels" });
    await runCase({ width: 390, language, variant: "noon" });
    await runCase({ width: 390, language, dark: true, variant: "midnight" });
    await runCase({
      width: 320,
      language,
      dark: true,
      large: true,
      variant: "pm",
    });
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, [], failures.join("\n\n"));
console.log(
  `Half-day sleep dial browser: ${checks} scenarios passed; live boundaries and source records verified.`,
);
