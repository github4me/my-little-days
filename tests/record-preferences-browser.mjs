import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Fictional local-only records. Seed once so reload cannot overwrite the values
// under test; route every request to local assets or block it before networking.
const webRoot = path.resolve("dist-web");
const output = path.resolve("work/record-preferences-review");
const captureScreenshots = process.env.RECORD_PREFERENCES_SCREENSHOTS !== "0";
const preferencesKey = "little-days-v1-record-expansion-defaults";
const collapsed = { overview: false, rhythm: false, pastDays: false };
const pastDays = ["2026-10-01", "2026-09-30"];
const days = ["2026-10-02", ...pastDays];
const entries = days.flatMap((date) => [
  {
    id: `preferences-feed-${date}`,
    type: "feed",
    start: `${date}T07:10:00+10:00`,
    feedKind: "formula",
    amount: 125,
    note: "",
  },
  {
    id: `preferences-sleep-${date}`,
    type: "sleep",
    start: `${date}T10:20:00+10:00`,
    end: `${date}T10:50:00+10:00`,
    note: "",
  },
  {
    id: `preferences-diaper-${date}`,
    type: "diaper",
    start: `${date}T08:00:00+10:00`,
    diaperKind: "wet",
    note: "",
  },
]);
const scenarios = [
  { width: 320, language: "en", dark: false, contrast: "no-preference" },
  { width: 768, language: "zh", dark: true, contrast: "more" },
];
await fs.mkdir(output, { recursive: true });
let blockedExternalRequests = 0;

async function readPreferences(page) {
  return page.evaluate(
    ({ key, fallback }) => JSON.parse(localStorage.getItem(key)) ?? fallback,
    { key: preferencesKey, fallback: collapsed },
  );
}

async function assertSavedPreferences(page, expected, name) {
  await page.waitForFunction(
    ({ key, expected }) => {
      const actual = JSON.parse(localStorage.getItem(key));
      return (
        actual &&
        Object.keys(expected).every(
          (field) => actual[field] === expected[field],
        )
      );
    },
    { key: preferencesKey, expected },
  );
  assert.deepEqual(await readPreferences(page), expected, name);
}

async function openRecords(page) {
  await page.getByRole("tab").nth(2).click();
  await page.getByTestId("record-today").waitFor();
}

async function reenterRecords(page) {
  await page.getByRole("tab").first().click();
  await openRecords(page);
}

async function reloadRecords(page) {
  await page.reload();
  await page.getByRole("tab").first().waitFor();
  await openRecords(page);
}

async function openSettingsDefaults(page, language) {
  await page.getByRole("tab").nth(4).click();
  await page
    .getByRole("button", {
      name:
        language === "en" ? "Expand Default Records view" : "展开记录默认视图",
      exact: true,
    })
    .click();
  await page.getByTestId("record-default-overview").waitFor();
}

function defaultSwitch(page, key) {
  // React Native Web puts the native checkbox inside the Switch testID wrapper.
  return page
    .getByTestId(`record-default-${key}`)
    .locator('input[type="checkbox"]');
}

async function assertSettingsHierarchy(page, language, name) {
  const groups = [
    ["overview", language === "en" ? "Overview" : "概览"],
    ["rhythm", language === "en" ? "Daily rhythm" : "作息规律"],
    ["pastDays", language === "en" ? "Daily charts" : "每日图表"],
  ];
  assert.equal(
    await page.locator('[data-testid^="record-default-group-"]').count(),
    groups.length,
    `${name}: exactly three settings groups`,
  );
  for (const [key, title] of groups) {
    const group = page.getByTestId(`record-default-group-${key}`);
    await group.getByRole("heading", { name: title, exact: true }).waitFor();
    assert.equal(
      await group.locator('input[type="checkbox"]').count(),
      1,
      `${name}: ${key} contains exactly its own expansion switch`,
    );
    for (const field of Object.keys(collapsed))
      assert.equal(
        await group.getByTestId(`record-default-${field}`).count(),
        Number(key === field),
        `${name}: ${field} switch belongs only to its matching group`,
      );
    assert.equal(
      await group.getByRole("radiogroup").count(),
      Number(key === "overview"),
      `${name}: view selection belongs only to Overview`,
    );
    assert.equal(
      await group.getByRole("radio").count(),
      key === "overview" ? 2 : 0,
      `${name}: Calendar/Bar choices never apply to rhythm or daily charts`,
    );
    await group.scrollIntoViewIfNeeded();
    const groupBox = await group.boundingBox();
    assert.ok(
      groupBox &&
        groupBox.x >= -1 &&
        groupBox.x + groupBox.width <= page.viewportSize().width + 1,
      `${name}: ${key} group fits within viewport`,
    );
    const control = group.getByTestId(`record-default-target-${key}`);
    await control.scrollIntoViewIfNeeded();
    const target = await control.boundingBox();
    assert.ok(
      target && target.width >= 44 && target.height >= 44,
      `${name}: ${key} switch has a real 44-point pointer target`,
    );
    assert.equal(await control.evaluate((node) => node.tabIndex), -1);
    assert.equal(await control.getByRole("switch").count(), 1);
  }
  const overview = page.getByTestId("record-default-group-overview");
  await overview
    .getByRole("radiogroup", {
      name: language === "en" ? "Overview · Default view" : "概览 · 默认视图",
      exact: true,
    })
    .waitFor();
  for (const title of language === "en"
    ? ["Calendar", "Bar chart"]
    : ["日历视图", "柱状图"]) {
    const control = overview.getByRole("radio", { name: title, exact: true });
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    assert.ok(
      box && box.width >= 44 && box.height >= 44,
      `${name}: ${title} keeps a 44-point target`,
    );
  }
  await page
    .getByTestId("record-default-group-pastDays")
    .getByText(
      language === "en"
        ? "Today's bar charts always stay expanded."
        : "今天的柱状图始终展开。",
      { exact: true },
    )
    .waitFor();
  const orderedGroups = await page
    .locator('[data-testid^="record-default-group-"]')
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const { top, bottom } = node.getBoundingClientRect();
        return { id: node.dataset.testid, top, bottom };
      }),
    );
  assert.deepEqual(
    orderedGroups.map(({ id }) => id),
    groups.map(([key]) => `record-default-group-${key}`),
    `${name}: Overview, rhythm and daily charts have the intended reading order`,
  );
  for (let index = 1; index < orderedGroups.length; index++)
    assert.ok(
      orderedGroups[index].top >= orderedGroups[index - 1].bottom,
      `${name}: settings groups do not overlap`,
    );
  await assertNoOverflow(page, `${name}/settings-hierarchy`);
}

async function setDefault(page, key, value, expected, name) {
  const control = defaultSwitch(page, key);
  await control.setChecked(value);
  await assertSavedPreferences(page, expected, name);
  for (const field of Object.keys(collapsed))
    assert.equal(
      await defaultSwitch(page, field).isChecked(),
      expected[field],
      `${name}: ${field} switch is independently saved`,
    );
}

async function assertSwitchPointerAndKeyboardTargets(page, language, name) {
  await openSettingsDefaults(page, language);
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    window.recordPreferencesTargetWrites = { original, writes: [] };
    Storage.prototype.setItem = function (name, value) {
      if (name === key) window.recordPreferencesTargetWrites.writes.push(value);
      return original.call(this, name, value);
    };
  }, preferencesKey);
  let writes = 0;
  try {
    for (const key of Object.keys(collapsed)) {
      const row = page.getByTestId(`record-default-target-${key}`);
      const control = defaultSwitch(page, key);
      const interactions = [
        ["label-row", true, () => row.click({ position: { x: 8, y: 26 } })],
        [
          "keyboard",
          false,
          async () => {
            await control.focus();
            assert.equal(
              await control.evaluate((node) => node === document.activeElement),
              true,
            );
            await page.keyboard.press("Space");
          },
        ],
        ["checkbox", true, () => control.click()],
        [
          "label-row-reset",
          false,
          () => row.click({ position: { x: 8, y: 26 } }),
        ],
      ];
      for (const [method, value, interact] of interactions) {
        await interact();
        const expected = { ...collapsed, [key]: value };
        await assertSavedPreferences(
          page,
          expected,
          `${name}/${key}/${method}`,
        );
        assert.equal(await control.isChecked(), value);
        const actualWrites = await page.evaluate(
          () => window.recordPreferencesTargetWrites.writes,
        );
        assert.equal(
          actualWrites.length,
          ++writes,
          `${name}: ${key} ${method} writes exactly once`,
        );
        assert.deepEqual(JSON.parse(actualWrites.at(-1)), expected);
      }
    }
  } finally {
    await page.evaluate(() => {
      Storage.prototype.setItem = window.recordPreferencesTargetWrites.original;
      delete window.recordPreferencesTargetWrites;
    });
  }
  await reloadRecords(page);
  await assertDefaultsAcrossKinds(page, collapsed, `${name}/targets-reload`);
}

async function assertFailedSaveCanRetry(page, language, name) {
  await openSettingsDefaults(page, language);
  const before = await readPreferences(page);
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    window.recordPreferencesOriginalSetItem = original;
    Storage.prototype.setItem = function (name, value) {
      if (name === key)
        throw new DOMException(
          "Fictional preference write failure",
          "QuotaExceededError",
        );
      return original.call(this, name, value);
    };
  }, preferencesKey);
  try {
    await defaultSwitch(page, "overview").click();
    const error = page.getByRole("alert").filter({
      hasText:
        language === "en"
          ? "Could not save the view preference. Please try again."
          : "无法保存视图设置，请重试。",
    });
    await error.waitFor();
    assert.equal(
      await defaultSwitch(page, "overview").isChecked(),
      false,
      `${name}: failed save does not falsely enable switch`,
    );
    assert.deepEqual(
      await readPreferences(page),
      before,
      `${name}: failed save preserves previous defaults`,
    );
  } finally {
    await page.evaluate(() => {
      Storage.prototype.setItem = window.recordPreferencesOriginalSetItem;
      delete window.recordPreferencesOriginalSetItem;
    });
  }
  await setDefault(
    page,
    "overview",
    true,
    { ...collapsed, overview: true },
    `${name}/retry`,
  );
  assert.equal(
    await page.getByRole("alert").count(),
    0,
    `${name}: successful retry clears save error`,
  );
  await setDefault(page, "overview", false, collapsed, `${name}/reset`);
  await openRecords(page);
}

async function assertFailedInitialReadCanRetry(page, language, expected, name) {
  await assertSavedPreferences(page, expected, `${name}/before-load`);
  // The existing fixture has already been seeded. Inject only on the next
  // document, before React mounts, to exercise the real initial hydration path.
  await page.addInitScript((key) => {
    const getItem = Storage.prototype.getItem;
    const setItem = Storage.prototype.setItem;
    window.recordPreferencesReadFault = { getItem, setItem, writes: [] };
    Storage.prototype.getItem = function (name) {
      if (name === key)
        throw new DOMException(
          "Fictional preference read failure",
          "SecurityError",
        );
      return getItem.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === key) window.recordPreferencesReadFault.writes.push(value);
      return setItem.call(this, name, value);
    };
  }, preferencesKey);
  await page.reload();
  await page.getByRole("tab").nth(2).click();
  const errorText =
    language === "en"
      ? "Could not load Records view settings. Please try again."
      : "无法读取记录视图设置，请重试。";
  const loadError = page.getByRole("alert").filter({ hasText: errorText });
  await loadError.waitFor();
  for (const id of [
    "record-kind-options",
    "record-overview-toggle",
    "record-routine-toggle",
    "record-today",
    "record-day-chart",
    "calendar-toolbar",
  ])
    assert.equal(
      await page.getByTestId(id).count(),
      0,
      `${name}: ${id} does not mount with unread preferences`,
    );

  await openSettingsDefaults(page, language);
  await loadError.waitFor();
  for (const key of Object.keys(collapsed))
    assert.equal(
      await defaultSwitch(page, key).isDisabled(),
      true,
      `${name}: ${key} cannot overwrite unread preferences`,
    );
  const guardedStorage = await page.evaluate(
    (key) => ({
      saved: JSON.parse(
        window.recordPreferencesReadFault.getItem.call(localStorage, key),
      ),
      writes: window.recordPreferencesReadFault.writes,
    }),
    preferencesKey,
  );
  assert.deepEqual(
    guardedStorage.saved,
    expected,
    `${name}: initial read failure preserves saved values`,
  );
  assert.deepEqual(
    guardedStorage.writes,
    [],
    `${name}: neither Records nor Settings overwrites unread defaults`,
  );
  await page.evaluate(() => {
    Storage.prototype.getItem = window.recordPreferencesReadFault.getItem;
  });
  await page
    .getByRole("button", {
      name: language === "en" ? "Reload" : "重新读取",
      exact: true,
    })
    .click();
  await loadError.waitFor({ state: "detached" });
  for (const key of Object.keys(collapsed)) {
    assert.equal(
      await defaultSwitch(page, key).isDisabled(),
      false,
      `${name}: retry enables ${key} after hydration`,
    );
    assert.equal(
      await defaultSwitch(page, key).isChecked(),
      expected[key],
      `${name}: retry restores saved ${key}`,
    );
  }
  await assertSavedPreferences(page, expected, `${name}/retry`);
  assert.deepEqual(
    await page.evaluate(() => window.recordPreferencesReadFault.writes),
    [],
    `${name}: successful read recovery does not write defaults`,
  );
  await page.evaluate(() => {
    Storage.prototype.setItem = window.recordPreferencesReadFault.setItem;
    delete window.recordPreferencesReadFault;
  });
  await openRecords(page);
  await assertDefaultsAcrossKinds(page, expected, `${name}/recovered-records`);
}

async function assertDayChart(day, open, kind, name, today = false) {
  const toggle = day.getByTestId("record-day-chart-toggle");
  if (today) {
    assert.equal(
      await toggle.count(),
      0,
      `${name}: today has no chart disclosure`,
    );
  } else {
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      String(open),
      `${name}: past-day chart announces expansion`,
    );
  }
  const chart = day.getByTestId("record-day-chart");
  assert.equal(await chart.count(), Number(open), `${name}: chart visibility`);
  assert.equal(
    await day.getByTestId("record-day-times-toggle").count(),
    Number(open),
    `${name}: detailed-time control is nested inside the open chart`,
  );
  if (!open) return;
  assert.equal(await chart.isVisible(), true, `${name}: chart is visible`);
  await chart
    .getByTestId(kind === "sleep" ? "daily-sleep-chart" : "record-bars-plot")
    .waitFor();
  assert.equal(
    await chart
      .getByTestId("record-day-times-toggle")
      .getAttribute("aria-expanded"),
    "false",
    `${name}: chart default does not automatically expand detailed times`,
  );
}

async function assertDefaultsAcrossKinds(page, expected, name) {
  for (const [index, kind] of ["feed", "sleep", "diaper"].entries()) {
    await page
      .getByTestId("record-kind-options")
      .getByRole("button")
      .nth(index)
      .click();
    assert.equal(
      await page
        .getByTestId("record-overview-toggle")
        .getAttribute("aria-expanded"),
      String(expected.overview),
      `${name}/${kind}: Overview uses its own default`,
    );
    assert.equal(
      await page
        .getByTestId("record-routine-toggle")
        .getAttribute("aria-expanded"),
      String(expected.rhythm),
      `${name}/${kind}: Daily rhythm uses its own default`,
    );
    assert.equal(
      await page.getByTestId("record-range-options").count(),
      Number(expected.overview),
      `${name}/${kind}: Overview content follows disclosure`,
    );
    assert.equal(
      await page.getByTestId("record-routine-chart").count(),
      Number(expected.rhythm),
      `${name}/${kind}: Daily rhythm content follows disclosure`,
    );
    await assertDayChart(
      page.getByTestId("record-today"),
      true,
      kind,
      `${name}/${kind}/today`,
      true,
    );
    for (const date of pastDays)
      await assertDayChart(
        page.getByTestId(`record-past-day-${date}`),
        expected.pastDays,
        kind,
        `${name}/${kind}/${date}`,
      );
  }
}

async function assertOverviewModeKeepsDailySections(page, language, name) {
  const savedBefore = await readPreferences(page);
  const overview = page.getByTestId("record-overview-toggle");
  const rhythm = page.getByTestId("record-routine-toggle");
  const past = page.getByTestId(`record-past-day-${pastDays[0]}`);
  const otherPast = page.getByTestId(`record-past-day-${pastDays[1]}`);
  await overview.click();
  await rhythm.click();
  await past.getByTestId("record-day-chart-toggle").click();
  await past.getByTestId("record-day-times-toggle").click();
  await page
    .getByTestId("record-today")
    .getByTestId("record-day-times-toggle")
    .click();
  assert.equal(
    await otherPast
      .getByTestId("record-day-chart-toggle")
      .getAttribute("aria-expanded"),
    "false",
    `${name}: expanding one past day does not expand its neighbour`,
  );
  assert.deepEqual(
    await readPreferences(page),
    savedBefore,
    `${name}: local toggles do not save defaults`,
  );
  const dailySections = [
    page.getByTestId("record-kind-options"),
    rhythm,
    page.getByTestId("record-routine-chart"),
    page.getByTestId("record-today"),
    past,
    otherPast,
  ];
  const dailyElements = await Promise.all(
    dailySections.map((section) => section.elementHandle()),
  );
  const summary = page.getByTestId("record-overview-content");
  const header = page.getByTestId("record-overview-header");
  const selectMode = (mode) =>
    header
      .getByRole("button", {
        name:
          mode === "calendar"
            ? language === "en"
              ? "Calendar"
              : "日历视图"
            : language === "en"
              ? "Bar chart"
              : "柱状图",
        exact: true,
      })
      .click();
  async function assertHeaderGeometry(wrapped) {
    // Viewport resizing and React Native Web layout settle asynchronously.
    // Wait for the target layout, then read all rectangles in one browser task
    // so scroll/resize cannot mix old and new coordinates between locator calls.
    await page.waitForFunction((wrapped) => {
      const node = document.querySelector(
        '[data-testid="record-overview-header"]',
      );
      const buttons = node?.querySelectorAll('[role="button"]');
      if (!node || buttons?.length !== 3) return false;
      const disclosure = buttons[0].getBoundingClientRect();
      const selector = buttons[1].getBoundingClientRect();
      return wrapped
        ? selector.y >= disclosure.bottom
        : Math.abs(
            disclosure.y +
              disclosure.height / 2 -
              (selector.y + selector.height / 2),
          ) <= 2;
    }, wrapped);
    const [headerBox, disclosureBox, calendarBox, barBox] =
      await header.evaluate((node) => {
        const elements = [node, ...node.querySelectorAll('[role="button"]')];
        return elements.map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return { x, y, width, height };
        });
      });
    assert.ok(disclosureBox && headerBox && calendarBox && barBox);
    for (const box of [disclosureBox, calendarBox, barBox])
      assert.ok(box.width >= 44 && box.height >= 44);
    if (wrapped) {
      assert.ok(calendarBox.y >= disclosureBox.y + disclosureBox.height);
      assert.ok(
        Math.abs(calendarBox.x - headerBox.x) <= 2,
        `${name}: wrapped selector starts at the header's left edge`,
      );
    } else {
      assert.ok(
        Math.abs(
          disclosureBox.y +
            disclosureBox.height / 2 -
            (calendarBox.y + calendarBox.height / 2),
        ) <= 2,
        `${name}: Overview selector is inline at normal size`,
      );
      assert.ok(calendarBox.x >= disclosureBox.x + disclosureBox.width);
    }
    assert.ok(barBox.x + barBox.width <= headerBox.x + headerBox.width + 1);
  }
  await assertHeaderGeometry(false);
  if (captureScreenshots)
    await header.screenshot({
      path: path.join(output, `overview-inline-${name}.png`),
    });
  // A constrained browser header exercises flex wrapping. Native fontScale
  // forcing a full-width disclosure is covered by the component contract test.
  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, width: 280 });
  await assertHeaderGeometry(true);
  if (captureScreenshots)
    await header.screenshot({
      path: path.join(output, `overview-wrapped-${name}.png`),
    });
  await page.setViewportSize(viewport);
  await assertHeaderGeometry(false);
  async function assertStableSections(phase) {
    for (let index = 0; index < dailySections.length; index++) {
      assert.equal(
        await dailySections[index].isVisible(),
        true,
        `${name}/${phase}: daily section ${index} remains visible`,
      );
      assert.equal(
        await dailyElements[index].evaluate((node) => node.isConnected),
        true,
        `${name}/${phase}: daily section ${index} is not remounted`,
      );
    }
    for (const control of [
      rhythm,
      past.getByTestId("record-day-chart-toggle"),
      past.getByTestId("record-day-times-toggle"),
      page.getByTestId("record-today").getByTestId("record-day-times-toggle"),
    ])
      assert.equal(
        await control.getAttribute("aria-expanded"),
        "true",
        `${name}/${phase}: daily expansion state is unchanged`,
      );
  }

  await selectMode("calendar");
  await page.getByTestId("calendar-toolbar").waitFor();
  await assertStableSections("calendar");
  assert.equal(
    await overview.isVisible(),
    true,
    `${name}: calendar remains within the visible Overview disclosure`,
  );
  assert.equal(
    await page.getByTestId("record-overview-bars").isVisible(),
    false,
  );
  const chooseDate = page.getByRole("button", {
    name: language === "en" ? "Choose calendar date" : "选择日历日期",
    exact: true,
  });
  await chooseDate.click();
  await page
    .getByLabel(language === "en" ? "Calendar date" : "日历日期", {
      exact: true,
    })
    .fill(pastDays[0]);
  await page
    .getByRole("button", {
      name: language === "en" ? "Go to date" : "前往日期",
      exact: true,
    })
    .click();
  const week = page.getByRole("button", {
    name: language === "en" ? "Week" : "周",
    exact: true,
  });
  await week.click();
  const filterMenu = page.getByRole("button", {
    name: language === "en" ? "Filter records: All" : "筛选记录：全部",
    exact: true,
  });
  if (await filterMenu.count()) await filterMenu.click();
  await page
    .getByRole("button", {
      name: language === "en" ? "Filter: Sleep" : "筛选：睡眠",
      exact: true,
    })
    .click();
  const selectedDate = await chooseDate.innerText();
  await selectMode("bars");
  await assertStableSections("bars");
  assert.equal(await page.getByTestId("calendar-toolbar").isVisible(), false);
  await selectMode("calendar");
  assert.equal(await chooseDate.innerText(), selectedDate);
  assert.equal(await week.getAttribute("aria-selected"), "true");
  const selectedFilter = page.getByRole("button", {
    name:
      language === "en"
        ? /^(Filter records: Sleep|Filter: Sleep)$/
        : /^(筛选记录：睡眠|筛选：睡眠)$/,
  });
  await selectedFilter.waitFor();
  if ((await selectedFilter.getAttribute("aria-selected")) !== null)
    assert.equal(await selectedFilter.getAttribute("aria-selected"), "true");
  await overview.click();
  await assertStableSections("collapsed-overview");
  assert.equal(await page.getByTestId("calendar-toolbar").isVisible(), false);
  assert.equal(await summary.getByRole("button").count(), 0);
  assert.equal(await header.getByRole("button").count(), 1);
  await overview.click();
  assert.equal(await chooseDate.innerText(), selectedDate);
  await selectMode("bars");
  for (const control of [
    overview,
    rhythm,
    past.getByTestId("record-day-chart-toggle"),
    past.getByTestId("record-day-times-toggle"),
    page.getByTestId("record-today").getByTestId("record-day-times-toggle"),
  ])
    assert.equal(
      await control.getAttribute("aria-expanded"),
      "true",
      `${name}: Calendar/Bar keeps temporary expansion`,
    );
  assert.deepEqual(
    await readPreferences(page),
    savedBefore,
    `${name}: Calendar/Bar does not save expansion defaults`,
  );
  await Promise.all(dailyElements.map((element) => element.dispose()));
  await reenterRecords(page);
  await assertDefaultsAcrossKinds(page, collapsed, `${name}/reentry`);
  await reloadRecords(page);
  await assertDefaultsAcrossKinds(page, collapsed, `${name}/reload`);
}

async function assertNoOverflow(page, name) {
  const dimensions = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert.ok(
    dimensions.document <= dimensions.viewport + 1 &&
      dimensions.body <= dimensions.viewport + 1,
    `${name}: no whole-page horizontal overflow: ${JSON.stringify(dimensions)}`,
  );
}

const browser = await chromium.launch({ headless: true });
try {
  for (const scenario of scenarios) {
    const { width, language, dark, contrast } = scenario;
    const name = `${width}-${language}-${dark ? "dark" : "light"}`;
    const context = await browser.newContext({
      viewport: { width, height: 1024 },
      colorScheme: dark ? "dark" : "light",
      contrast,
      reducedMotion: "reduce",
      timezoneId: "Australia/Melbourne",
      serviceWorkers: "block",
    });
    try {
      await context.addInitScript(
        ({ language, dark, entries }) => {
          if (localStorage.getItem("record-preferences-fixture-seeded")) return;
          localStorage.setItem("record-preferences-fixture-seeded", "true");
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
      await context.route("**/*", async (route) => {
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
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      await page.clock.setFixedTime(new Date("2026-10-02T14:00:00+10:00"));
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("http://little-days.test");
      await openRecords(page);
      await assertDefaultsAcrossKinds(page, collapsed, `${name}/first-open`);
      await assertNoOverflow(page, name);
      if (captureScreenshots)
        await page.screenshot({
          path: path.join(output, `collapsed-${name}.png`),
        });
      await assertOverviewModeKeepsDailySections(page, language, name);
      await assertSwitchPointerAndKeyboardTargets(page, language, name);
      await assertFailedSaveCanRetry(page, language, `${name}/save-failure`);

      for (const key of Object.keys(collapsed)) {
        const expected = { ...collapsed, [key]: true };
        await openSettingsDefaults(page, language);
        await setDefault(page, key, true, expected, `${name}/${key}/save`);
        await openRecords(page);
        await assertDefaultsAcrossKinds(page, expected, `${name}/${key}/open`);
        const control = page.getByTestId(
          key === "overview"
            ? "record-overview-toggle"
            : key === "rhythm"
              ? "record-routine-toggle"
              : `record-past-day-${pastDays[0]}`,
        );
        const temporaryToggle =
          key === "pastDays"
            ? control.getByTestId("record-day-chart-toggle")
            : control;
        await temporaryToggle.click();
        assert.equal(
          await temporaryToggle.getAttribute("aria-expanded"),
          "false",
          `${name}/${key}: temporary collapse applies`,
        );
        await assertSavedPreferences(
          page,
          expected,
          `${name}/${key}: temporary collapse does not save`,
        );
        await reenterRecords(page);
        await assertDefaultsAcrossKinds(
          page,
          expected,
          `${name}/${key}/reentry`,
        );
        await reloadRecords(page);
        await assertDefaultsAcrossKinds(
          page,
          expected,
          `${name}/${key}/reload`,
        );
        await assertSavedPreferences(
          page,
          expected,
          `${name}/${key}: reload retains saved default`,
        );
        await openSettingsDefaults(page, language);
        await setDefault(page, key, false, collapsed, `${name}/${key}/disable`);
        await openRecords(page);
        await assertDefaultsAcrossKinds(
          page,
          collapsed,
          `${name}/${key}/disabled`,
        );
      }

      await openSettingsDefaults(page, language);
      let expected = { ...collapsed };
      for (const key of Object.keys(collapsed)) {
        expected = { ...expected, [key]: true };
        await setDefault(page, key, true, expected, `${name}/combined/${key}`);
      }
      await assertSettingsHierarchy(page, language, name);
      await page
        .getByRole("button", {
          name:
            language === "en"
              ? "Collapse Default Records view"
              : "收起记录默认视图",
          exact: true,
        })
        .scrollIntoViewIfNeeded();
      if (captureScreenshots)
        await page.screenshot({
          path: path.join(output, `settings-${name}.png`),
        });
      await reloadRecords(page);
      await assertDefaultsAcrossKinds(
        page,
        expected,
        `${name}/combined/reload`,
      );
      await assertNoOverflow(page, `${name}/expanded`);
      await page.getByTestId("record-routine-toggle").scrollIntoViewIfNeeded();
      if (captureScreenshots)
        await page.screenshot({
          path: path.join(output, `expanded-${name}.png`),
        });
      await assertFailedInitialReadCanRetry(
        page,
        language,
        expected,
        `${name}/initial-read-failure`,
      );
      assert.deepEqual(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
        ),
        entries,
        `${name}: preferences and navigation do not mutate recorded data`,
      );
      assert.deepEqual(errors, [], `${name}: no browser exceptions`);
      console.log(
        `PASS ${name}: three-group settings hierarchy, defaults, independent persisted switches, failed-save and initial-read recovery, reentry/reload, stable daily sections while switching Overview, calendar date/week/filter retention, all three record kinds, combined preferences, and unchanged records.`,
      );
    } finally {
      await context.close();
    }
  }
  console.log(
    `PASS: record expansion preferences; external requests blocked: ${blockedExternalRequests}. Browser small/large screens and Increased Contrast tested; native Dynamic Type, VoiceOver, and physical touch remain separate.`,
  );
} finally {
  await browser.close();
}
