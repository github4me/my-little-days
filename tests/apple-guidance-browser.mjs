import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

// Browser acceptance uses synthetic local-only data and blocks every external
// origin. It tests web input focus/layout, not an iOS keyboard, native Dynamic
// Type, VoiceOver, Large Content Viewer or physical iPad rendering.
const output = path.resolve("work/apple-guidance-review");
await fs.mkdir(output, { recursive: true });
const scenarios = [
  { width: 320, language: "zh", dark: false, contrast: "more" },
  { width: 390, language: "en", dark: false, contrast: "no-preference" },
  { width: 390, language: "zh", dark: true, contrast: "no-preference" },
  { width: 375, language: "en", dark: false, contrast: "no-preference" },
  { width: 375, language: "zh", dark: true, contrast: "no-preference" },
  { width: 768, language: "en", dark: true, contrast: "more" },
];
const copy = {
  en: {
    tabs: ["Today", "Records", "Care", "Growth", "More"],
    titles: ["Baby's little days", "Records", "Care", "Growth", "More"],
    add: "+ Add",
    close: "Close editor",
    amount: "Amount fed",
    notes: "Notes",
    notesToggle: "Notes · optional",
    save: /^(Start|Save record)$/,
    local: "Saved on this device · no internet needed",
    daily: "Daily care",
    temperature: "Temp",
    temperatureField: "Temperature · °C",
    careHelp: "Recording help & references",
    careIntro:
      "Record care you actually provided, not daily tasks. Temperature and care history are kept; drafts are only stored when you tap Save.",
    urgentCare: /Under 3 months with a temperature/,
    rawReading:
      "Record the reading without adding or subtracting for the measurement site.",
    nailSafety:
      "An adult should use baby-suitable tools and pause if baby wriggles.",
    nails: "Nails",
    careDate: "Date",
    careTime: "Time",
    careNotes: "Notes",
    careSave: "Save record",
    supplements: "Supplements",
    supplementHelp: "Supplement guidance & references",
    supplementOther: "Other",
    supplementName: "Other supplement name",
    expandProfile: "Expand Manage children",
    done: "Done",
    expandTheme: "Expand Theme",
    collapseTheme: "Collapse Theme",
    selectedTheme: { light: "Light", dark: "Dark" },
  },
  zh: {
    tabs: ["今天", "记录", "照护", "成长", "我的"],
    titles: ["宝宝的每天", "记录", "照护", "成长", "我的"],
    add: "＋记录",
    close: "关闭记录编辑",
    amount: "实际喝奶量",
    notes: "备注",
    notesToggle: "备注 · 可选",
    save: /^(开始|保存记录)$/,
    local: "仅保存在这台设备 · 无需联网",
    daily: "日常",
    temperature: "体温",
    temperatureField: "体温 · °C",
    careHelp: "记录说明与参考",
    careIntro:
      "记录实际做过的照护，不是每日任务。测温、洗澡等记录会保留历史，填写后点保存才生效。",
    urgentCare: /未满 3 个月且体温/,
    rawReading: "记录原始读数，不按测量部位自行加减。",
    nailSafety: "由成人使用婴儿适用工具，宝宝挣动时暂停。",
    nails: "指甲",
    careDate: "日期",
    careTime: "时间",
    careNotes: "备注",
    careSave: "保存记录",
    supplements: "补充剂",
    supplementHelp: "补充剂建议、注意事项与参考",
    supplementOther: "其他",
    supplementName: "其他补充剂名称",
    expandProfile: "展开孩子管理",
    done: "完成",
    expandTheme: "展开主题",
    collapseTheme: "收起主题",
    selectedTheme: { light: "浅色", dark: "深色" },
  },
};

const browser = await chromium.launch({ headless: true });
let blockedExternalRequests = 0;
try {
  for (const scenario of scenarios) {
    const { width, language, dark, contrast } = scenario;
    const words = copy[language];
    const name = `${width}-${language}-${dark ? "dark" : "light"}-${contrast}`;
    const context = await browser.newContext({
      viewport: { width, height: width === 768 ? 1024 : 844 },
      colorScheme: dark ? "dark" : "light",
      contrast,
      reducedMotion: "reduce",
      timezoneId: "Australia/Sydney",
    });
    await context.addInitScript(
      ({ language, dark }) => {
        localStorage.setItem("little-days-v1-language", language);
        localStorage.setItem("little-days-v1-dark", String(dark));
        const birth = new Date();
        birth.setDate(birth.getDate() - 70);
        const birthDate = `${birth.getFullYear()}-${String(birth.getMonth() + 1).padStart(2, "0")}-${String(birth.getDate()).padStart(2, "0")}`;
        localStorage.setItem(
          "little-days-v1",
          JSON.stringify({
            schemaVersion: 1,
            profile: {
              name: language === "en" ? "Baby" : "宝宝",
              birthDate,
              sex: "unspecified",
            },
            entries: [],
          }),
        );
      },
      { language, dark },
    );
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://little-days.test") {
        blockedExternalRequests++;
        return route.abort();
      }
      try {
        const root = path.resolve(process.env.BROWSER_EXPORT_DIR ?? "dist-web");
        const target = path.resolve(
          root,
          `.${url.pathname === "/" ? "/index.html" : url.pathname}`,
        );
        if (!target.startsWith(root + path.sep)) return route.abort();
        return route.fulfill({
          body: await fs.readFile(target),
          contentType: target.endsWith(".js")
            ? "application/javascript"
            : target.endsWith(".html")
              ? "text/html"
              : "application/octet-stream",
        });
      } catch {
        return route.fulfill({ status: 404 });
      }
    });
    const tab = (index) =>
      page.getByRole("tab", { name: words.tabs[index], exact: true });
    async function select(index) {
      await tab(index).click();
      await page
        .getByRole("heading", { name: words.titles[index], exact: true })
        .waitFor();
      assert.equal(
        await tab(index).getAttribute("aria-selected"),
        "true",
        name,
      );
      assert.equal(
        await page.getByRole("tab", { selected: true }).count(),
        1,
        name,
      );
    }
    async function bounded(locator, contextLabel, minimumHeight = 0) {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      assert.ok(
        box && box.width > 0 && box.x >= -1 && box.x + box.width <= width + 1,
        `${name} ${contextLabel}: ${JSON.stringify(box)}`,
      );
      assert.ok(
        box.height >= minimumHeight,
        `${name} ${contextLabel} height ${box.height}`,
      );
    }
    async function noPageOverflow() {
      const size = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }));
      assert.ok(
        size.document <= size.viewport + 1 && size.body <= size.viewport + 1,
        `${name}: ${JSON.stringify(size)}`,
      );
    }
    await page.goto("http://little-days.test");
    await page
      .getByRole("heading", { name: words.titles[0], exact: true })
      .waitFor();
    assert.equal(await page.getByRole("tab").count(), 5);
    assert.deepEqual(
      await page
        .getByRole("tab")
        .evaluateAll((tabs) =>
          tabs.map((tab) => tab.getAttribute("aria-label")),
        ),
      words.tabs,
      `${name}: visual and accessibility order`,
    );
    for (let index = 0; index < 5; index++) {
      await bounded(tab(index), `tab ${words.tabs[index]}`, 44);
      await select(index);
      await noPageOverflow();
    }

    // A subtle adaptive frame separates the calendar's controls from its data.
    // The inner row measures its usable width after border/padding are removed.
    await select(1);
    await page.getByTestId("record-overview-toggle").click();
    await page
      .getByRole("button", {
        name: language === "en" ? "Calendar" : "日历视图",
        exact: true,
      })
      .click();
    const toolbar = page.getByTestId("calendar-toolbar");
    await bounded(toolbar, "calendar toolbar", 44);
    const toolbarStyle = await toolbar.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        background: style.backgroundColor,
        border: style.borderTopColor,
        width: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      };
    });
    assert.deepEqual(toolbarStyle, {
      background: dark
        ? contrast === "more"
          ? "rgb(16, 17, 19)"
          : "rgb(28, 28, 30)"
        : "rgb(255, 255, 255)",
      border: dark
        ? contrast === "more"
          ? "rgb(152, 152, 159)"
          : "rgb(72, 72, 74)"
        : contrast === "more"
          ? "rgb(98, 98, 107)"
          : "rgb(209, 209, 214)",
      width: "1px",
      radius: "14px",
    });
    const frame = await toolbar.boundingBox();
    assert.ok(
      frame.height <= 56,
      `${name}: regular-size toolbar should stay compact`,
    );
    for (const button of await toolbar.getByRole("button").all()) {
      await bounded(button, "calendar control", 44);
      const box = await button.boundingBox();
      assert.ok(
        box.width >= 44 &&
          box.x >= frame.x &&
          box.x + box.width <= frame.x + frame.width + 1,
      );
    }
    await noPageOverflow();
    await page.screenshot({
      path: path.join(output, `calendar-toolbar-${name}.png`),
    });
    await select(4);

    // Settings sections are discoverable controls and report expansion state.
    await bounded(
      page.getByRole("button", { name: words.expandProfile, exact: true }),
      "profile disclosure",
      44,
    );
    const languageRow = page.getByTestId("language-picker-row");
    await languageRow.click();
    assert.equal(await languageRow.getAttribute("aria-expanded"), "true");
    await page.getByRole("button", { name: words.done, exact: true }).click();
    await page
      .getByRole("button", { name: words.expandTheme, exact: true })
      .click();
    const theme = page.getByRole("radio", {
      name: words.selectedTheme[dark ? "dark" : "light"],
      exact: true,
    });
    assert.equal(await theme.getAttribute("aria-checked"), "true");
    await bounded(theme, "selected appearance", 44);
    await page
      .getByRole("button", { name: words.collapseTheme, exact: true })
      .click();

    // Arrow keys, Home and End preserve roving focus on the selected tab.
    await select(0);
    await tab(0).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await tab(1).getAttribute("aria-selected"), "true");
    assert.equal(
      await tab(1).evaluate((node) => document.activeElement === node),
      true,
    );
    await page.keyboard.press("End");
    assert.equal(await tab(4).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await tab(0).getAttribute("aria-selected"), "true");
    await page.screenshot({ path: path.join(output, `today-${name}.png`) });

    // Focus and edit real web fields without writing a record. Native virtual
    // keyboard presentation remains a physical-device acceptance step.
    await page
      .getByRole("button", { name: words.add, exact: true })
      .first()
      .click();
    const close = page.getByRole("button", { name: words.close, exact: true });
    await close.waitFor();
    const amount = page.getByLabel(words.amount, { exact: true });
    await amount.fill("120");
    await bounded(amount, "feeding amount", 44);
    const expected = dark
      ? contrast === "more"
        ? { background: "rgb(16, 17, 19)", text: "rgb(255, 255, 255)" }
        : { background: "rgb(36, 36, 38)", text: "rgb(242, 242, 247)" }
      : contrast === "more"
        ? { background: "rgb(255, 255, 255)", text: "rgb(0, 0, 0)" }
        : { background: "rgb(255, 255, 255)", text: "rgb(28, 28, 30)" };
    await page.waitForFunction(
      ({ label, expected }) => {
        const input = document.querySelector(`[aria-label="${label}"]`);
        const style = input && getComputedStyle(input);
        return (
          style?.backgroundColor === expected.background &&
          style.color === expected.text
        );
      },
      { label: words.amount, expected },
    );
    const notesToggle = page.getByRole("button", {
      name: words.notesToggle,
      exact: true,
    });
    assert.equal(await notesToggle.getAttribute("aria-expanded"), "false");
    await bounded(notesToggle, "feeding notes disclosure", 44);
    await notesToggle.click();
    assert.equal(await notesToggle.getAttribute("aria-expanded"), "true");
    const notes = page.getByLabel(words.notes, { exact: true });
    await notes.fill(
      language === "en" ? "Local preview layout check" : "本机预览布局检查",
    );
    assert.equal(
      await notes.evaluate((node) => document.activeElement === node),
      true,
    );
    await bounded(notes, "feeding notes", 44);
    const save = page.getByRole("button", { name: words.save, exact: true });
    await bounded(save, "feeding action", 44);
    await page.getByText(words.local, { exact: true }).waitFor();
    await noPageOverflow();
    await page.screenshot({ path: path.join(output, `editor-${name}.png`) });
    const cancelled = page.waitForEvent("dialog").then(async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      assert.match(
        dialog.message(),
        language === "en" ? /Discard unsaved changes/ : /放弃未保存的修改/,
      );
      await dialog.dismiss();
    });
    await close.click();
    await cancelled;
    assert.equal(
      await notes.inputValue(),
      language === "en" ? "Local preview layout check" : "本机预览布局检查",
    );
    assert.equal(await close.isVisible(), true);
    const discarded = page
      .waitForEvent("dialog")
      .then((dialog) => dialog.accept());
    await close.click();
    await discarded;
    await close.waitFor({ state: "hidden" });

    await select(2);
    await page.getByRole("button", { name: words.daily, exact: true }).click();
    const temperature = page.getByLabel(words.temperatureField, {
      exact: true,
    });
    const help = page.getByRole("button", {
      name: words.careHelp,
      exact: true,
    });
    assert.equal(await help.getAttribute("aria-expanded"), "false");
    assert.equal(
      await page.getByText(words.careIntro, { exact: true }).count(),
      0,
    );
    const temperatureBox = await temperature.boundingBox();
    const safetyBox = await page.getByText(words.urgentCare).boundingBox();
    assert.equal(
      await page.getByText(words.rawReading, { exact: true }).count(),
      0,
    );
    assert.ok(
      temperatureBox &&
        temperatureBox.y >= 0 &&
        temperatureBox.y + temperatureBox.height < 550,
      `${name}: the recording input must precede explanatory help and remain above the fold`,
    );
    assert.ok(
      safetyBox && safetyBox.y >= temperatureBox.y + temperatureBox.height,
      "urgent safety guidance must remain outside collapsed help, next to the measured input",
    );
    await page.screenshot({
      path: path.join(output, `temperature-${name}.png`),
    });
    await temperature.fill("37.2");
    await page
      .getByLabel(words.careNotes, { exact: true })
      .fill("Unsaved care draft");
    await bounded(help, "care help disclosure", 44);
    await help.click();
    await page.getByText(words.careIntro, { exact: true }).waitFor();
    assert.equal(await help.getAttribute("aria-expanded"), "true");
    assert.equal(await temperature.inputValue(), "37.2");
    assert.equal(
      await page.getByLabel(words.careNotes, { exact: true }).inputValue(),
      "Unsaved care draft",
    );
    await help.click();
    assert.equal(await help.getAttribute("aria-expanded"), "false");
    assert.equal(
      await page.getByText(words.careIntro, { exact: true }).count(),
      0,
    );
    await page.getByRole("button", { name: words.nails, exact: true }).click();
    assert.equal(await help.getAttribute("aria-expanded"), "false");
    assert.equal(
      await page.getByText(words.nailSafety, { exact: true }).isVisible(),
      true,
    );
    const careDate = page.getByLabel(words.careDate, { exact: true });
    const careTime = page.getByLabel(words.careTime, { exact: true });
    const careNotes = page.getByLabel(words.careNotes, { exact: true });
    await careTime.fill("09:00");
    await careNotes.fill(
      language === "en" ? "Care form preview" : "照护表单预览",
    );
    assert.equal(
      await careNotes.evaluate((node) => document.activeElement === node),
      true,
    );
    for (const [field, label] of [
      [careDate, "care date"],
      [careTime, "care time"],
      [careNotes, "care notes"],
    ]) {
      await bounded(field, label, 44);
    }
    await bounded(
      page.getByRole("button", { name: words.careSave, exact: true }),
      "care save",
      44,
    );
    await noPageOverflow();
    await page.screenshot({ path: path.join(output, `care-${name}.png`) });
    await page
      .getByRole("button", { name: words.supplements, exact: true })
      .click();
    const supplementHelp = page.getByRole("button", {
      name: words.supplementHelp,
      exact: true,
    });
    assert.equal(await supplementHelp.getAttribute("aria-expanded"), "false");
    const checkboxes = page.getByRole("checkbox");
    assert.equal(await checkboxes.count(), 5);
    for (let index = 0; index < 5; index++)
      await bounded(checkboxes.nth(index), `supplement checkbox ${index}`, 44);
    await checkboxes.nth(0).click();
    await checkboxes.nth(1).click();
    await page
      .getByRole("checkbox", { name: words.supplementOther, exact: true })
      .click();
    const custom = page.getByLabel(words.supplementName, { exact: true });
    await custom.fill(language === "en" ? "Synthetic product" : "示例产品");
    await bounded(custom, "custom supplement name", 44);
    await bounded(
      page.getByRole("button", { name: words.careSave, exact: true }),
      "supplement save",
      44,
    );
    await noPageOverflow();
    await checkboxes.nth(0).scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(output, `supplements-${name}.png`),
    });
    await bounded(supplementHelp, "supplement help", 44);
    await supplementHelp.click();
    await noPageOverflow();
    await page.screenshot({
      path: path.join(output, `supplement-help-${name}.png`),
    });
    assert.deepEqual(pageErrors, [], name);
    console.log(
      `PASS ${name}: five-tab labels/selection, keyboard navigation, settings disclosures, focused editor/care forms, ${contrast} colors, bounded controls.`,
    );
    await context.close();
  }
  console.log(
    `PASS: ${scenarios.length} isolated browser scenarios; no external requests were allowed (${blockedExternalRequests} blocked). Native accessibility and keyboard acceptance remains separate.`,
  );
} finally {
  await browser.close();
}
