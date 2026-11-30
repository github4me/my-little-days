import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Fictional local-only records; every non-fixture request is blocked. These
// checks supplement physical iOS Dynamic Type, VoiceOver and touch acceptance.
const output = path.resolve("work/routine-timeline-review");
const webRoot = path.resolve("dist-web");
await fs.mkdir(output, { recursive: true });
const fixedNow = new Date("2026-10-02T14:00:00+10:00");
const entries = [
  ...[26, 27, 28, 29, 30].flatMap((day) => [
    {
      id: `routine-sleep-${day}`,
      type: "sleep",
      start: `2026-09-${day}T00:00:00+10:00`,
      end: `2026-09-${day}T06:${day % 2 ? "15" : "30"}:00+10:00`,
      note: "",
    },
    {
      id: `routine-feed-${day}`,
      type: "feed",
      start: `2026-09-${day}T07:00:00+10:00`,
      feedKind: "formula",
      amount: 100,
      note: "",
    },
  ]),
  ...Array.from({ length: 6 }, (_, index) => ({
    id: `routine-dense-feed-${index}`,
    type: "feed",
    start: "2026-09-28T17:30:00+10:00",
    feedKind: "formula",
    amount: 40 + index * 5,
    note: "",
  })),
  {
    id: "routine-overnight",
    type: "sleep",
    start: "2026-10-01T22:15:00+10:00",
    end: "2026-10-02T06:45:00+10:00",
    note: "",
  },
  {
    id: "routine-nap",
    type: "sleep",
    start: "2026-10-02T10:20:00+10:00",
    end: "2026-10-02T10:50:00+10:00",
    note: "",
  },
  {
    id: "routine-live",
    type: "sleep",
    start: "2026-10-02T13:00:00+10:00",
    note: "",
  },
  {
    id: "routine-milk",
    type: "feed",
    start: "2026-10-02T07:10:00+10:00",
    feedKind: "formula",
    amount: 125,
    note: "",
  },
  {
    id: "routine-previous-milk",
    type: "feed",
    start: "2026-10-01T19:00:00+10:00",
    feedKind: "expressed",
    amount: 80,
    note: "",
  },
  {
    id: "routine-diaper",
    type: "diaper",
    start: "2026-10-02T08:00:00+10:00",
    diaperKind: "wet",
    note: "",
  },
];
const currentDays = [
  "2026-09-26",
  "2026-09-27",
  "2026-09-28",
  "2026-09-29",
  "2026-09-30",
  "2026-10-01",
  "2026-10-02",
];
const previousDays = [
  "2026-09-19",
  "2026-09-20",
  "2026-09-21",
  "2026-09-22",
  "2026-09-23",
  "2026-09-24",
  "2026-09-25",
];
let blockedExternalRequests = 0;

async function dayIds(page) {
  return page.getByTestId("record-routine-chart").evaluate((chart) =>
    [...chart.querySelectorAll("[data-testid]")]
      .map((node) => node.getAttribute("data-testid"))
      .filter((id) => /^routine-day-\d{4}-\d{2}-\d{2}$/.test(id))
      .map((id) => id.slice("routine-day-".length)),
  );
}

async function assertCollapsedPlacement(page, name) {
  const toggle = page.getByTestId("record-routine-toggle");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false", name);
  assert.equal(await page.getByTestId("record-routine-chart").count(), 0, name);
  assert.equal(await page.getByTestId("routine-day-details").count(), 0, name);
  const [overview, routine, today] = await Promise.all(
    ["record-history-summary", "record-routine-section", "record-today"].map(
      (id) => page.getByTestId(id).boundingBox(),
    ),
  );
  assert.ok(overview && routine && today, `${name}: sections must exist`);
  assert.ok(
    overview.y + overview.height <= routine.y + 1 &&
      routine.y + routine.height <= today.y + 1,
    `${name}: Overview, Daily rhythm, today's records must remain in order`,
  );
}

async function assertSelectedDayRetainsFullRecords(
  page,
  language,
  name,
  keyboard = false,
) {
  const day = page.getByTestId("routine-day-2026-10-02");
  if (keyboard) {
    await day.focus();
    await page.keyboard.press("Enter");
  } else await day.click();
  assert.equal(
    await day.getAttribute("aria-selected"),
    "true",
    `${name}: day selection is exposed to assistive technology`,
  );
  const details = page.getByTestId("routine-day-details");
  await details.waitFor();
  const text = await details.innerText();
  assert.match(text, /125\s*mL/, `${name}: selected day retains feed amount`);
  assert.match(text, /07:10/, `${name}: selected day retains feed time`);
  assert.match(text, /22:15/, `${name}: midnight clipping must not hide start`);
  assert.match(text, /06:45/, `${name}: selected day retains sleep end`);
  assert.match(
    text,
    language === "en" ? /8h\s*30m/ : /8小时\s*30分/,
    `${name}: overnight details show full duration, not the clipped day piece`,
  );
  assert.match(
    text,
    language === "en" ? /ongoing|in progress/i : /进行中|仍在进行/,
    `${name}: unfinished sleep must be identified`,
  );
  const descendingStarts = ["13:00", "10:20", "07:10", "22:15"].map((time) =>
    text.indexOf(time),
  );
  assert.ok(
    descendingStarts.every(
      (position, index) =>
        position >= 0 &&
        (index === 0 || position > descendingStarts[index - 1]),
    ),
    `${name}: selected-day rows render newest first, with the prior-day overnight start last: ${text}`,
  );
}

async function assertWeekPagingAndReset(page, name) {
  assert.deepEqual(await dayIds(page), currentDays, name);
  assert.equal(await page.getByTestId("routine-next").isDisabled(), true, name);
  await page.getByTestId("routine-previous").click();
  assert.deepEqual(
    await dayIds(page),
    previousDays,
    `${name}: previous seven days`,
  );
  assert.equal(await page.getByTestId("routine-day-details").count(), 0, name);
  assert.equal(
    await page.getByTestId("routine-next").isDisabled(),
    false,
    name,
  );
  await page.getByTestId("routine-next").click();
  assert.deepEqual(
    await dayIds(page),
    currentDays,
    `${name}: return seven days`,
  );
  assert.equal(await page.getByTestId("routine-next").isDisabled(), true, name);
  await page.getByTestId("routine-previous").click();
  await page.getByTestId("routine-previous").click();
  await page.getByTestId("routine-today").click();
  assert.deepEqual(
    await dayIds(page),
    currentDays,
    `${name}: Today resets range`,
  );
  assert.equal(await page.getByTestId("routine-next").isDisabled(), true, name);
}

async function assertSleepBlocksAndFeedDots(page, name) {
  const chart = page.getByTestId("record-routine-chart");
  assert.equal(
    await chart.getByTestId("routine-sleep-routine-overnight").count(),
    2,
    `${name}: overnight sleep has one piece on each date`,
  );
  const previousPiece = page
    .getByTestId("routine-day-2026-10-01")
    .getByTestId("routine-sleep-routine-overnight");
  const currentPiece = page
    .getByTestId("routine-day-2026-10-02")
    .getByTestId("routine-sleep-routine-overnight");
  const previousHeight = Number(await previousPiece.getAttribute("height"));
  const currentHeight = Number(await currentPiece.getAttribute("height"));
  assert.ok(
    previousHeight > 0 &&
      currentHeight > 0 &&
      Math.abs(previousHeight / currentHeight - 105 / 405) < 0.001,
    `${name}: sleep geometry keeps actual 1h45m/6h45m midnight split proportions`,
  );
  assert.equal(
    await chart.getByTestId("routine-feed-routine-milk").count(),
    1,
    `${name}: the day's milk record renders a feed dot`,
  );
  assert.equal(
    await chart.getByTestId("routine-feed-routine-diaper").count(),
    0,
    `${name}: diaper records do not become feed markers`,
  );
  const denseDots = await Promise.all(
    Array.from({ length: 6 }, (_, index) =>
      chart
        .getByTestId(`routine-feed-routine-dense-feed-${index}`)
        .evaluate((dot) => ({
          x: Number(dot.getAttribute("cx")),
          y: Number(dot.getAttribute("cy")),
          radius: Number(dot.getAttribute("r")),
        })),
    ),
  );
  const feedColumn = await page
    .getByTestId("routine-day-2026-09-28")
    .boundingBox();
  const midnightY = Number(await currentPiece.getAttribute("y"));
  for (const dot of denseDots) {
    assert.equal(dot.radius, 4.5, `${name}: feed dots keep their visible size`);
    assert.ok(
      Math.abs(dot.x - feedColumn.width / 2) < 0.01,
      `${name}: feed dots stay centered, without sideways lanes`,
    );
    assert.ok(
      Math.abs(dot.y - midnightY - (currentHeight * (17 * 60 + 30)) / 405) <
        0.01,
      `${name}: coincident feeds retain their real clock time`,
    );
  }
  await page.getByTestId("routine-day-2026-09-28").click();
  const details = await page.getByTestId("routine-day-details").innerText();
  assert.equal(
    details.match(/17:30/g)?.length,
    6,
    `${name}: overlapping markers never discard records from day details`,
  );
  for (const amount of [40, 45, 50, 55, 60, 65])
    assert.match(details, new RegExp(`${amount}\\s*mL`), name);
}

async function assertFixedAxisAndNoPageOverflow(page, width, name) {
  const scroller = page.getByTestId("routine-horizontal-scroll");
  const axis = page.getByTestId("routine-time-axis");
  const chart = page.getByTestId("record-routine-chart");
  const dayWidths = await Promise.all(
    currentDays.map(
      async (key) =>
        (await page.getByTestId(`routine-day-${key}`).boundingBox()).width,
    ),
  );
  assert.ok(
    dayWidths.every((value) => value >= 44 - 0.01),
    `${name}: day targets stay usable`,
  );
  assert.ok(
    Math.max(...dayWidths) - Math.min(...dayWidths) < 0.01,
    `${name}: all dates stay equal-width regardless of feed count`,
  );
  if (width <= 390) {
    assert.ok(
      dayWidths.every((value) => value <= 45),
      `${name}: every date stays compact, including unexpected coincident feeds`,
    );
    assert.ok(
      dayWidths.reduce((sum, value) => sum + value, 0) <= 315,
      `${name}: feeds never stretch the week`,
    );
  }
  assert.equal(
    await scroller.getByTestId("routine-time-axis").count(),
    0,
    `${name}: time axis is outside horizontal scrolling content`,
  );
  await chart.scrollIntoViewIfNeeded();
  await scroller.evaluate((node) => {
    node.scrollLeft = 0;
  });
  const initialAxis = await axis.boundingBox();
  const initialDay = await page
    .getByTestId("routine-day-2026-09-26")
    .boundingBox();
  const availableScroll = await scroller.evaluate(
    (node) => node.scrollWidth - node.clientWidth,
  );
  if (width === 320)
    assert.ok(
      availableScroll > 0,
      `${name}: narrow chart scrolls inside its card`,
    );
  if (availableScroll > 0) {
    await scroller.evaluate((node) => {
      node.scrollLeft = node.scrollWidth;
    });
    const finalAxis = await axis.boundingBox();
    const finalDay = await page
      .getByTestId("routine-day-2026-09-26")
      .boundingBox();
    assert.ok(initialAxis && finalAxis && initialDay && finalDay, name);
    assert.ok(
      Math.abs(finalAxis.x - initialAxis.x) < 1,
      `${name}: time axis stays fixed during horizontal scroll`,
    );
    assert.ok(
      finalDay.x < initialDay.x - 1,
      `${name}: actual day content moves independently of the axis`,
    );
  }
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert.ok(
    dimensions.document <= dimensions.viewport + 1 &&
      dimensions.body <= dimensions.viewport + 1,
    `${name}: no whole-page horizontal overflow: ${JSON.stringify(dimensions)}`,
  );
  const bounds = await chart.boundingBox();
  assert.ok(
    bounds && bounds.x >= -1 && bounds.x + bounds.width <= width + 1,
    `${name}: chart remains within viewport: ${JSON.stringify(bounds)}`,
  );
}

const browser = await chromium.launch({ headless: true });
try {
  for (const width of [320, 390, 768]) {
    for (const language of ["zh", "en"]) {
      for (const dark of [false, true]) {
        const name = `${width}-${language}-${dark ? "dark" : "light"}`;
        const context = await browser.newContext({
          viewport: { width, height: width === 768 ? 1024 : 844 },
          colorScheme: dark ? "dark" : "light",
          reducedMotion: "reduce",
          timezoneId: "Australia/Melbourne",
        });
        try {
          await context.addInitScript(
            ({ language, dark, entries }) => {
              localStorage.setItem("little-days-v1-language", language);
              localStorage.setItem("little-days-v1-dark", String(dark));
              localStorage.setItem("little-days-v1-record-view", "bars");
              localStorage.setItem(
                "little-days-v1",
                JSON.stringify({
                  schemaVersion: 1,
                  profile: {
                    name: "Fixture",
                    birthDate: "2026-07-18",
                    sex: "unspecified",
                  },
                  entries,
                }),
              );
            },
            { language, dark, entries },
          );
          const page = await context.newPage();
          page.setDefaultTimeout(8000);
          await page.clock.setFixedTime(fixedNow);
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          await page.route("**/*", async (route) => {
            const url = new URL(route.request().url());
            if (url.origin !== "http://little-days.test") {
              blockedExternalRequests++;
              return route.abort();
            }
            const target = path.resolve(
              webRoot,
              `.${url.pathname === "/" ? "/index.html" : url.pathname}`,
            );
            if (!target.startsWith(webRoot + path.sep)) return route.abort();
            try {
              return route.fulfill({
                body: await fs.readFile(target),
                contentType: target.endsWith(".js")
                  ? "application/javascript"
                  : target.endsWith(".html")
                    ? "text/html"
                    : "application/octet-stream",
                headers: { "Content-Security-Policy": "connect-src 'none'" },
              });
            } catch {
              return route.fulfill({ status: 404 });
            }
          });
          await page.goto("http://little-days.test");
          await page.getByRole("tab").nth(2).click();
          await page.getByTestId("record-routine-toggle").waitFor();
          await assertCollapsedPlacement(page, name);
          await page.getByTestId("record-routine-toggle").click();
          await page.getByTestId("record-routine-chart").waitFor();
          assert.equal(
            await page
              .getByTestId("record-routine-toggle")
              .getAttribute("aria-expanded"),
            "true",
            name,
          );
          assert.deepEqual(await dayIds(page), currentDays, name);
          assert.equal(
            await page.getByTestId("routine-day-details").count(),
            0,
            name,
          );
          await assertSleepBlocksAndFeedDots(page, name);
          await assertSelectedDayRetainsFullRecords(page, language, name, true);
          await assertWeekPagingAndReset(page, name);
          await assertFixedAxisAndNoPageOverflow(page, width, name);
          const section = page.getByTestId("record-routine-section");
          if (language === "en")
            assert.doesNotMatch(
              await section.innerText(),
              /[\u3400-\u9fff]/,
              name,
            );
          assert.doesNotMatch(await section.innerText(), /\{\w+\}/, name);
          await section.screenshot({
            path: path.join(output, `routine-${name}.png`),
          });

          await page.getByTestId("routine-day-2026-10-02").click();
          await page.getByTestId("routine-day-details").waitFor();
          await page.getByTestId("record-routine-toggle").click();
          await assertCollapsedPlacement(page, name);
          await page.getByTestId("record-routine-toggle").click();
          assert.equal(
            await page.getByTestId("routine-day-details").count(),
            0,
            `${name}: collapse clears selected day`,
          );
          await page.getByTestId("record-routine-toggle").click();
          const kinds = page
            .getByTestId("record-kind-options")
            .getByRole("button");
          for (let index = 0; index < 3; index++) {
            await kinds.nth(index).click();
            await assertCollapsedPlacement(page, `${name}/kind-${index}`);
            await page.getByTestId("record-routine-toggle").click();
            assert.deepEqual(
              await dayIds(page),
              currentDays,
              `${name}/kind-${index}: shared sleep/feed rhythm remains available`,
            );
            await assertSelectedDayRetainsFullRecords(
              page,
              language,
              `${name}/kind-${index}`,
            );
            await page.getByTestId("record-routine-toggle").click();
          }
          assert.deepEqual(
            await page.evaluate(
              () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
            ),
            entries,
            `${name}: navigation must not mutate stored records`,
          );
          assert.deepEqual(errors, [], `${name}: no browser exceptions`);
        } finally {
          await context.close();
        }
      }
    }
  }
  console.log(
    `PASS: Daily rhythm at 320/390/768px, English/Chinese, Light/Dark; collapsed placement below Overview, seven-day paging, full overnight/feed details rendered newest first, reset on collapse and paging, shared across Feed/Sleep/Diaper, fixed time axis and no page overflow. External requests blocked: ${blockedExternalRequests}. Native Dynamic Type/VoiceOver/touch acceptance remains separate.`,
  );
} finally {
  await browser.close();
}
