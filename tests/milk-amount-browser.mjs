import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Fictional local-only data: block network requests so this never reaches a
// family account or production API. Web checks supplement physical iOS touch.
const root = path.resolve(process.env.BROWSER_EXPORT_DIR ?? "dist-web");
const output = path.resolve(
  process.env.MILK_SELECTOR_OUTPUT_DIR ?? "work/milk-selector-20261011",
);
await fs.mkdir(output, { recursive: true });
const fixedNow = new Date("2026-10-11T10:16:00+11:00");
const running = {
  id: "milk-selector-fixture",
  type: "feed",
  feedKind: "formula",
  feedRunning: true,
  start: "2026-10-11T10:00:00+11:00",
  amount: 120,
  note: "Fictional timer",
};
const browser = await chromium.launch({ headless: true });
let blocked = 0;

function names(language) {
  return language === "en"
    ? {
        stop: "Stop",
        choose: "Slide to choose milk amount",
        confirm: "Confirm amount",
        save: "Confirm and save",
        actual: (amount) => `Actual amount: ${amount} mL`,
      }
    : {
        stop: "停止",
        choose: "滑动选择奶量",
        confirm: "确定奶量",
        save: "确认并保存",
        actual: (amount) => `实际奶量：${amount} mL`,
      };
}

async function fixture({
  width,
  language,
  dark,
  amount = 120,
  touch = false,
  capacity,
}) {
  const name = `${width}-${language}-${dark ? "dark" : "light"}${touch ? "-touch" : ""}`;
  const context = await browser.newContext({
    viewport: { width, height: width === 768 ? 1024 : 844 },
    colorScheme: dark ? "dark" : "light",
    reducedMotion: "reduce",
    timezoneId: "Australia/Melbourne",
    hasTouch: touch,
    isMobile: touch,
  });
  await context.addInitScript(
    ({ language, dark, running, amount, capacity }) => {
      if (localStorage.getItem("milk-selector-fixture-seeded")) return;
      localStorage.setItem("milk-selector-fixture-seeded", "true");
      localStorage.setItem("little-days-v1-language", language);
      localStorage.setItem("little-days-v1-dark", String(dark));
      if (capacity !== undefined)
        localStorage.setItem(
          "little-days-v1-bottle-capacity",
          String(capacity),
        );
      localStorage.setItem(
        "little-days-v1",
        JSON.stringify({
          schemaVersion: 1,
          profile: { name: "QQ", birthDate: "2026-07-01", sex: "unspecified" },
          entries: [{ ...running, amount }],
        }),
      );
    },
    { language, dark, running, amount, capacity },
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
  await page.clock.setFixedTime(fixedNow);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("http://little-days.test/");
  await page
    .getByRole("heading", {
      name: language === "en" ? "QQ's little days" : "QQ的每天",
      exact: true,
    })
    .waitFor();
  const labels = names(language);
  await page.getByRole("button", { name: labels.stop, exact: true }).click();
  await page.getByText(labels.actual(amount), { exact: true }).waitFor();
  const entries = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("little-days-v1")).entries,
    );
  const choose = () =>
    page.getByRole("button", { name: labels.choose, exact: true }).click();
  const confirm = () =>
    page.getByRole("button", { name: labels.confirm, exact: true }).click();
  await choose();
  const picker = page.getByTestId("milk-amount-picker");
  await picker.waitFor();
  const input = page.getByTestId("milk-amount-input");
  assert.equal(
    await input.inputValue(),
    String(amount),
    `${name}: initial amount`,
  );
  assert.equal(
    await page.getByRole("button", { name: labels.save }).count(),
    0,
  );
  assert.equal(
    await page.locator("[role=dialog]").count(),
    1,
    `${name}: one sheet`,
  );
  return {
    name,
    context,
    page,
    labels,
    input,
    picker,
    entries,
    choose,
    confirm,
    amount,
    errors,
  };
}

async function assertContained(test) {
  const { page, name } = test;
  const width = page.viewportSize().width;
  const ids = [
    "milk-amount-picker",
    "milk-amount-input",
    "milk-amount-display",
    "milk-amount-slider",
    "milk-amount-slider-left",
    "milk-amount-slider-right",
    "milk-amount-decrease",
    "milk-amount-increase",
    "milk-amount-confirm",
    "milk-amount-cancel",
  ];
  for (const id of ids) {
    const box = await page.getByTestId(id).boundingBox();
    assert.ok(box, `${name}: missing ${id}`);
    assert.ok(
      box.x >= -1 && box.x + box.width <= width + 1,
      `${name}: ${id} overflows horizontally`,
    );
    if (
      [
        "milk-amount-slider",
        "milk-amount-slider-left",
        "milk-amount-slider-right",
        "milk-amount-decrease",
        "milk-amount-increase",
        "milk-amount-cancel",
      ].includes(id)
    )
      assert.ok(
        box.width >= 44 && box.height >= 44,
        `${name}: ${id} target under 44pt`,
      );
  }
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  assert.ok(
    overflow <= 1,
    `${name}: document has ${overflow}px horizontal overflow`,
  );
  for (const side of ["left", "right"]) {
    const thumb = await page
      .getByTestId(`milk-amount-thumb-${side}`)
      .boundingBox();
    assert.ok(
      // SVG transforms round by a few millionths of a CSS pixel at 320px.
      thumb && thumb.width >= 49.99 && thumb.height >= 49.99,
      `${name}: enlarged ${side} circle ${JSON.stringify(thumb)}`,
    );
  }
  assert.equal(
    await page.getByTestId("milk-amount-display").textContent(),
    String(test.amount),
  );
}

async function pointerAndValueChecks(test) {
  const { page, name, input, picker, entries, amount } = test;
  const slider = page.getByTestId("milk-amount-slider");
  assert.equal(
    await page.getByRole("slider").count(),
    1,
    "one shared accessible slider",
  );
  assert.equal(await slider.getAttribute("aria-valuemin"), "0");
  assert.equal(await slider.getAttribute("aria-valuemax"), "250");
  assert.equal(await slider.getAttribute("aria-orientation"), "vertical");
  for (const side of ["left", "right"]) {
    await input.fill(String(amount));
    const box = await page
      .getByTestId(`milk-amount-slider-${side}`)
      .boundingBox();
    assert.ok(box && box.height > 100, `${name}: drag area is measurable`);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    assert.equal(
      await input.inputValue(),
      String(amount),
      `${name}: press must not jump`,
    );
    await page.mouse.move(x, y - 4, { steps: 2 });
    const raised = Number(await input.inputValue());
    assert.ok(
      raised > amount && raised % 5 === 0,
      `${name}: upward drag adds 5mL steps`,
    );
    await assertSynchronized(test, raised);
    await page.mouse.move(x, y + 4, { steps: 2 });
    const lowered = Number(await input.inputValue());
    assert.ok(
      lowered < amount && lowered % 5 === 0,
      `${name}: downward drag subtracts 5mL steps`,
    );
    await assertSynchronized(test, lowered);
    await page.mouse.up();
  }

  await input.fill("120");
  await page.getByTestId("milk-amount-increase").click();
  assert.equal(await input.inputValue(), "125", `${name}: plus five`);
  await page.getByTestId("milk-amount-decrease").click();
  assert.equal(await input.inputValue(), "120", `${name}: minus five`);
  await slider.focus();
  await page.keyboard.press("ArrowUp");
  assert.equal(await input.inputValue(), "125", `${name}: keyboard increment`);
  await page.keyboard.press("ArrowDown");
  assert.equal(await input.inputValue(), "120", `${name}: keyboard decrement`);

  await input.fill("135.5");
  assert.equal(
    await picker.getByRole("alert").count(),
    0,
    `${name}: decimal accepted`,
  );
  await input.fill("250");
  assert.equal(
    await picker.getByRole("alert").count(),
    0,
    `${name}: capacity accepted`,
  );
  assert.equal(
    await page.getByTestId("milk-amount-increase").isDisabled(),
    true,
  );
  await input.fill("251");
  assert.equal(await slider.getAttribute("aria-disabled"), "true");
  assert.equal(
    await picker.getByRole("alert").count(),
    1,
    `${name}: above configured capacity rejected`,
  );
  assert.equal(
    await page.getByRole("button", { name: test.labels.confirm }).isDisabled(),
    true,
  );
  await input.fill("abc");
  assert.equal(
    await picker.getByRole("alert").count(),
    1,
    `${name}: invalid rejected`,
  );
  assert.equal(
    await page.getByRole("button", { name: test.labels.confirm }).isDisabled(),
    true,
  );
  await input.fill("135");
  assert.deepEqual(
    (await entries()).map((e) => e.amount),
    [amount],
    `${name}: picker never persists a draft`,
  );
}

async function assertSynchronized({ page, name }, amount) {
  assert.equal(
    await page.getByTestId("milk-amount-display").textContent(),
    String(amount),
    `${name}: full readout follows slider`,
  );
  const left = page.getByTestId("milk-amount-thumb-left");
  const right = page.getByTestId("milk-amount-thumb-right");
  assert.equal(
    await left.getAttribute("y"),
    await right.getAttribute("y"),
    `${name}: both thumbs share level`,
  );
  assert.equal(
    await page.getByTestId("milk-amount-slider").getAttribute("aria-valuenow"),
    String(amount),
  );
  assert.equal(
    await page.getByTestId("milk-amount-slider").getAttribute("aria-valuetext"),
    `${amount} mL`,
  );
}

async function touchChecks(test) {
  const { page, name, input, amount } = test;
  await page.evaluate(() => {
    window.__milkTouches = [];
    for (const type of ["touchstart", "touchmove", "touchend"])
      document.addEventListener(
        type,
        (event) =>
          window.__milkTouches.push({
            type,
            target: event.target?.getAttribute?.("data-testid"),
            y: event.touches[0]?.pageY,
            activeIds: [...event.touches].map((touch) => touch.identifier),
            changedIds: [...event.changedTouches].map(
              (touch) => touch.identifier,
            ),
          }),
        true,
      );
  });
  const client = await page.context().newCDPSession(page);
  for (const side of ["left", "right"]) {
    await input.fill(String(amount));
    const box = await page
      .getByTestId(`milk-amount-slider-${side}`)
      .boundingBox();
    assert.ok(box);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y, id: 1 }],
    });
    assert.equal(
      await input.inputValue(),
      String(amount),
      `${name}: touch start must not jump`,
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - 30, id: 1 }],
    });
    await page.waitForTimeout(100);
    const raised = Number(await input.inputValue());
    assert.ok(
      raised > amount && raised % 5 === 0,
      `${name}: touch drag raises in 5mL steps (${raised}; ${JSON.stringify(await page.evaluate(() => window.__milkTouches))})`,
    );
    await assertSynchronized(test, raised);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y + 30, id: 1 }],
    });
    await page.waitForTimeout(100);
    const lowered = Number(await input.inputValue());
    assert.ok(
      lowered < amount && lowered % 5 === 0,
      `${name}: touch drag lowers in 5mL steps (${lowered}; ${JSON.stringify(await page.evaluate(() => window.__milkTouches))})`,
    );
    await assertSynchronized(test, lowered);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  // A second finger on the other rail cannot steal the shared drag or end it.
  await input.fill("120");
  const left = await page.getByTestId("milk-amount-slider-left").boundingBox();
  const right = await page
    .getByTestId("milk-amount-slider-right")
    .boundingBox();
  const a = {
    x: Math.round(left.x + left.width / 2),
    y: Math.round(left.y + left.height / 2),
    id: 1,
  };
  const b = { x: Math.round(right.x + right.width / 2), y: a.y, id: 2 };
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [a],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [a, b],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { ...a, y: a.y - 30 },
      { ...b, y: b.y + 70 },
    ],
  });
  await page.waitForTimeout(100);
  assert.equal(
    await input.inputValue(),
    "160",
    `${name}: first finger owns value`,
  );
  await assertSynchronized(test, 160);
  // This Chromium runner's nonempty touchEnd list identifies the released
  // points, not the remaining fingers. Assert the actual DOM event below.
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [{ ...b, y: b.y + 70 }],
  });
  assert.deepEqual(
    await page.evaluate(() => {
      const end = window.__milkTouches.at(-1);
      return { type: end.type, active: end.activeIds, changed: end.changedIds };
    }),
    { type: "touchend", active: [1], changed: [2] },
    "fixture releases only the second finger and retains the owner",
  );
  assert.equal(
    await page.getByRole("button", { name: test.labels.confirm }).isDisabled(),
    true,
    "second finger release keeps drag active",
  );
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ ...a, y: a.y - 60 }],
  });
  await page.waitForTimeout(100);
  assert.equal(
    await input.inputValue(),
    "195",
    `${name}: first finger continues after second finger released`,
  );
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.equal(
    await page.getByRole("button", { name: test.labels.confirm }).isDisabled(),
    false,
    "owner release restores confirmation",
  );
  await client.detach();
}

async function capacitySettingsChecks(test) {
  const { page, input, labels, entries } = test;
  await page.getByTestId("milk-amount-cancel").click();
  await page
    .getByRole("button", { name: "Cancel and continue feeding", exact: true })
    .click();
  await page.getByRole("tab").nth(4).click();
  await page
    .getByRole("button", { name: "Expand Bottle capacity", exact: true })
    .click();
  const field = page.getByTestId("bottle-capacity-field").getByRole("textbox");
  assert.equal(
    await field.inputValue(),
    "250",
    "Settings exposes the default capacity",
  );
  await field.fill("0");
  await page
    .getByRole("button", { name: "Save capacity", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "between 1 and 2000" })
    .waitFor();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("little-days-v1-bottle-capacity"),
    ),
    null,
    "invalid capacity is never written",
  );
  await field.fill("180");
  await page
    .getByRole("button", { name: "Save capacity", exact: true })
    .click();
  await page.getByText("Bottle capacity saved", { exact: true }).waitFor();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("little-days-v1-bottle-capacity"),
    ),
    "180",
  );
  await page.getByTestId("bottle-capacity-field").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(output, "capacity-settings-en.png"),
  });
  await page.reload();
  await page.getByRole("tab").nth(4).click();
  await page
    .getByRole("button", { name: "Expand Bottle capacity", exact: true })
    .click();
  assert.equal(await field.inputValue(), "180", "capacity survives app reload");
  await page.getByRole("tab").first().click();
  await page.getByRole("button", { name: labels.stop, exact: true }).click();
  await test.choose();
  assert.equal(
    await page.getByRole("slider").getAttribute("aria-valuemax"),
    "180",
    "finish timer uses saved capacity",
  );
  await input.fill("181");
  assert.equal(
    await page
      .getByRole("button", { name: labels.confirm, exact: true })
      .isDisabled(),
    true,
  );
  await input.fill("180");
  await test.confirm();
  await page.getByText(labels.actual(180), { exact: true }).waitFor();
  assert.deepEqual(
    (await entries()).map((e) => e.amount),
    [120],
    "picker confirmation never saves the timer",
  );
  await page
    .getByRole("button", { name: "Cancel and continue feeding", exact: true })
    .click();
  // Complete only this synthetic local timer so the new-feed form is available.
  await page.getByRole("button", { name: labels.stop, exact: true }).click();
  await page.getByRole("button", { name: labels.save, exact: true }).click();
  await page
    .getByRole("button", { name: "+ Add", exact: true })
    .first()
    .click();
  await test.choose();
  assert.equal(
    await page.getByRole("slider").getAttribute("aria-valuemax"),
    "180",
    "new-feed editor uses saved capacity",
  );
  await page.getByTestId("milk-amount-cancel").click();
  assert.equal(
    (await entries()).length,
    1,
    "opening the new-feed picker did not create a record",
  );
  console.log(
    "capacity Settings: default, invalid guard, save, reload, and both picker callers passed",
  );
}

try {
  for (const width of [320, 390, 768]) {
    for (const language of ["zh", "en"]) {
      for (const dark of [false, true]) {
        const test = await fixture({ width, language, dark });
        try {
          await assertContained(test);
          await test.page.screenshot({
            path: path.join(output, `${test.name}-top.png`),
          });
          await test.page
            .getByTestId("milk-amount-confirm")
            .scrollIntoViewIfNeeded();
          await test.page.screenshot({
            path: path.join(output, `${test.name}-actions.png`),
          });
          if (width === 390 && language === "zh" && !dark) {
            await pointerAndValueChecks(test);
            await test.page.getByTestId("milk-amount-cancel").click();
            await test.page
              .getByText(test.labels.actual(120), { exact: true })
              .waitFor();
            assert.deepEqual(
              (await test.entries()).map((e) => e.amount),
              [120],
              `${test.name}: canceled amount untouched`,
            );
            await test.choose();
            await test.input.fill("135");
            await test.confirm();
            await test.page
              .getByText(test.labels.actual(135), { exact: true })
              .waitFor();
            assert.deepEqual(
              (await test.entries()).map((e) => e.amount),
              [120],
              `${test.name}: confirm changes form only`,
            );
            await test.page
              .getByRole("button", { name: test.labels.save, exact: true })
              .click();
            await test.page
              .getByTestId("milk-amount-picker")
              .waitFor({ state: "detached" });
            assert.deepEqual(
              (await test.entries()).map((e) => e.amount),
              [135],
              `${test.name}: finish save persists selected amount`,
            );
            await test.page
              .getByRole("button", { name: "＋记录", exact: true })
              .first()
              .click();
            const editorAmount = test.page.getByLabel("实际喝奶量", {
              exact: true,
            });
            await editorAmount.fill("137");
            await test.choose();
            assert.equal(await test.input.inputValue(), "137");
            await test.page.getByTestId("milk-amount-cancel").click();
            assert.equal(await editorAmount.inputValue(), "137");
            assert.equal(
              (await test.entries()).length,
              1,
              `${test.name}: editor cancel did not persist`,
            );
            await test.choose();
            await test.input.fill("140");
            await test.confirm();
            assert.equal(await editorAmount.inputValue(), "140");
            assert.equal(
              (await test.entries()).length,
              1,
              `${test.name}: editor confirm did not save record`,
            );
            await test.page
              .getByRole("button", { name: "保存记录", exact: true })
              .click();
            assert.deepEqual(
              (await test.entries()).map((e) => e.amount).sort((a, b) => a - b),
              [135, 140],
              `${test.name}: editor Save is the only durable write`,
            );
          } else {
            await test.page.getByTestId("milk-amount-cancel").click();
          }
          assert.deepEqual(test.errors, [], `${test.name}: no page errors`);
          console.log(`${test.name}: layout and theme passed`);
        } finally {
          await test.context.close();
        }
      }
    }
  }
  const touch = await fixture({
    width: 390,
    language: "en",
    dark: false,
    touch: true,
  });
  try {
    await touchChecks(touch);
    assert.deepEqual(touch.errors, []);
    console.log(`${touch.name}: actual touch drag passed`);
  } finally {
    await touch.context.close();
  }
  const decimal = await fixture({
    width: 390,
    language: "en",
    dark: false,
    amount: 300.5,
  });
  try {
    assert.equal(
      await decimal.page.getByRole("slider").getAttribute("aria-valuemax"),
      "300.5",
    );
    await decimal.confirm();
    await decimal.page
      .getByText(decimal.labels.actual(300.5), { exact: true })
      .waitFor();
    assert.deepEqual(
      (await decimal.entries()).map((e) => e.amount),
      [300.5],
      "untouched decimal: no implicit snap or persistence",
    );
    console.log(
      "untouched decimal: confirm retained original amount without saving",
    );
  } finally {
    await decimal.context.close();
  }
  const settings = await fixture({ width: 390, language: "en", dark: false });
  try {
    await capacitySettingsChecks(settings);
    assert.deepEqual(settings.errors, []);
  } finally {
    await settings.context.close();
  }
  assert.equal(blocked, 0, "no external network request attempted");
} finally {
  await browser.close();
}
