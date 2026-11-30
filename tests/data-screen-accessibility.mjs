import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

// Native props and event contracts; physical reading/focus still need iOS checks.
function fixture(
  file,
  props,
  {
    fontScale = 1,
    failMail = false,
    highContrast = false,
    locale = "en",
    openURL,
  } = {},
) {
  const openedURLs = [];
  const state = [],
    cache = new Map();
  let slot = 0,
    nodes = [];
  const palette = {
    isDark: false,
    text: "#29475E",
    muted: "#60798D",
    primary: "#34759D",
    card: "#FFFFFF",
    bg: "#F4F9FD",
    controlLine: "#555555",
    chartFeed: "#99CBEA",
    chartCare: "#AAD7CD",
    chartSleep: "#C7B9E5",
    isHighContrast: highContrast,
  };
  const react = {
    Fragment: "Fragment",
    createElement: (type, props, ...children) => ({
      type,
      props: {
        ...props,
        children: children.length ? children : props?.children,
      },
    }),
    useContext: () => palette,
    useMemo: (create) => create(),
    useState(initial) {
      const key = slot++;
      if (!(key in state))
        state[key] = typeof initial === "function" ? initial() : initial;
      return [
        state[key],
        (value) => {
          state[key] = typeof value === "function" ? value(state[key]) : value;
        },
      ];
    },
  };
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const module = { exports: {} };
    vm.runInNewContext(
      ts.transpileModule(fs.readFileSync(filename, "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.React,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      }).outputText,
      {
        module,
        exports: module.exports,
        Date,
        Number,
        String,
        Map,
        Set,
        require(name) {
          if (name === "react") return react;
          if (name === "react-native")
            return {
              View: "View",
              Pressable: "Pressable",
              ScrollView: "ScrollView",
              Platform: { OS: "ios" },
              useWindowDimensions: () => ({ width: 390, fontScale }),
              Linking: {
                openURL: async (url) => {
                  openedURLs.push(url);
                  if (openURL) return openURL(url);
                  if (failMail) throw new Error("No mail app");
                },
              },
            };
          if (name === "react-native-svg")
            return {
              __esModule: true,
              default: "Svg",
              Path: "Path",
              Line: "Line",
              Rect: "Rect",
              Circle: "Circle",
              Text: "SvgText",
            };
          if (name === "./ui")
            return {
              Theme: {},
              T: "T",
              Card: "Card",
              Chips: "Chips",
              row: { flexDirection: "row" },
              heading: {},
            };
          if (name === "./i18n")
            return {
              formatNumber: (value) => String(value),
              t: (text, args) =>
                text.replace(/\{(\w+)\}/g, (_, key) => args?.[key] ?? ""),
              useI18n: () => ({
                locale,
                formattingLocale: "en-US",
                localize: (_zh, en, args) =>
                  en.replace(/\{(\w+)\}/g, (_, key) => args?.[key] ?? ""),
              }),
              formatDate: (value) => new Date(value).toISOString().slice(0, 10),
              formatTime: (value) =>
                new Date(value).toISOString().slice(11, 16),
              elapsed: () => "10m",
            };
          if (name === "./growth")
            return {
              referenceSeries: () => [
                { months: 0, p3: 3, p15: 4, p50: 5, p85: 6, p97: 7 },
              ],
            };
          if (name === "./domain")
            return {
              summarize: () => ({
                feedMl: 60,
                sleepMinutes: 0,
                diaperCount: 0,
                wetCount: 0,
                dirtyCount: 0,
              }),
            };
          if (name === "./RecordsCalendar") return "RecordsCalendar";
          // The rhythm component has its own real-render browser coverage.
          if (name === "./RoutineTimelineSection") return "RoutineTimeline";
          // AI guidance has independent real-hook and rendered component tests.
          if (name === "./SleepGuidanceSection") return "SleepGuidance";
          if (name === "./useAiSleep")
            return {
              useAiSleep: () => ({ status: "signed_out", periods: [] }),
            };
          if (name === "./CareIcon") return "CareIcon";
          if (name === "./routineTimeline")
            return load("src/routineTimeline.ts");
          if (name === "./recordCalendar") return load("src/recordCalendar.ts");
          if (name === "./recordPreferences")
            return load("src/recordPreferences.ts");
          if (name === "./RecordActionButton")
            return load("src/RecordActionButton.tsx");
          if (name === "./recordRange") return load("src/recordRange.ts");
          if (name === "./sleepChartLayout")
            return load("src/sleepChartLayout.ts");
          if (name === "./chartLayout") return load("src/chartLayout.ts");
          if (name === "./support/release")
            return load("src/support/release.ts");
          if (name === "./privacyLinks") return load("src/privacyLinks.ts");
          throw new Error(`Unexpected dependency ${name}`);
        },
      },
    );
    cache.set(filename, module.exports);
    return module.exports;
  }
  const Screen = load(file).default;
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (typeof node.type === "function") return walk(node.type(node.props));
    nodes.push(node);
    walk(node.props.children);
  }
  function render() {
    slot = 0;
    nodes = [];
    walk(Screen(props));
  }
  render();
  return { render, nodes: () => nodes, openedURLs };
}

test("routine date targets stay at least 44 points at small and large system text sizes", () => {
  for (const fontScale of [0.823, 1, 2]) {
    const screen = fixture(
      "src/RoutineTimelineSection.tsx",
      { entries: [], now: new Date(2026, 9, 2, 14).getTime() },
      { fontScale },
    );
    const find = (id) =>
      screen.nodes().find((node) => node.props.testID === id);
    assert.equal(
      find("record-routine-toggle").props.accessibilityState.expanded,
      false,
    );
    assert.equal(find("record-routine-chart"), undefined);
    find("record-routine-toggle").props.onPress();
    screen.render();
    find("record-routine-chart").props.onLayout({
      nativeEvent: { layout: { width: 272 } },
    });
    screen.render();
    const days = screen
      .nodes()
      .filter((node) => /^routine-day-\d/.test(node.props.testID ?? ""));
    assert.equal(days.length, 7);
    for (const day of days) {
      const width = day.props.style({ pressed: false }).width;
      assert.ok(width >= 44, `font scale ${fontScale}: ${width}pt date target`);
      if (fontScale === 2)
        assert.ok(
          width >= 88,
          "large text expands columns instead of clipping",
        );
    }
    for (const id of ["routine-previous", "routine-next", "routine-today"]) {
      const style = find(id).props.style({ pressed: false });
      assert.ok(style.minWidth >= 44 && style.minHeight >= 44, id);
    }
  }
});

test("record history shows Today plus three days, then seven more at a time, and resets on filter changes", () => {
  const screen = fixture("src/Records.tsx", {
    view: "bars",
    // This test counts expanded day detail controls to verify history paging.
    expansionDefaults: { overview: false, rhythm: false, pastDays: true },
    entries: Array.from({ length: 22 }, (_, index) => ({
      id: `feed-${index}`,
      type: "feed",
      start: new Date(2026, 8, 19 - index, 9).toISOString(),
      amount: 60,
    })),
    now: new Date(2026, 8, 19, 12).getTime(),
    onEdit() {},
    onDelete() {},
  });
  const textContent = (value) => {
    if (Array.isArray(value)) return value.map(textContent).join("");
    if (typeof value === "string" || typeof value === "number")
      return String(value);
    return value?.props ? textContent(value.props.children) : "";
  };
  assert.ok(
    screen
      .nodes()
      .some(
        (node) =>
          node.type === "T" &&
          node.props.accessibilityRole === "header" &&
          textContent(node.props.children).includes("今天 ·"),
      ),
    "the current day group should be explicitly labelled Today",
  );
  const button = (label) =>
    screen.nodes().find((node) => node.props.accessibilityLabel === label);
  const days = () =>
    screen
      .nodes()
      .filter((node) =>
        ["展开当日明细", "收起当日明细"].includes(
          node.props.accessibilityLabel,
        ),
      ).length;
  const changeRange = (value) => {
    button({ all: "全部", "1m": "1 个月" }[value]).props.onPress();
    screen.render();
  };
  const overview = button("展开概览");
  assert.equal(overview.props.accessibilityState.expanded, false);
  assert.ok(overview.props.style({ pressed: false }).minHeight >= 44);
  assert.ok(!button("全部"));
  overview.props.onPress();
  screen.render();
  changeRange("all");
  const nodes = screen.nodes();
  const kindChoices = nodes.find(
    (node) =>
      node.type === "Chips" &&
      node.props.options.some((option) => option.value === "feed"),
  );
  assert.equal(
    kindChoices.props.options.map((option) => option.value).join(","),
    "feed,sleep,diaper",
  );
  assert.ok(
    nodes.findIndex((node) => node.props.testID === "record-history-summary") <
      nodes.findIndex((node) => node.props.testID === "record-today"),
    "the overview should precede today's records",
  );
  assert.equal(days(), 4);
  for (const expected of [11, 18, 22]) {
    const more = button(`更多：显示前 ${expected === 22 ? 4 : 7} 天`);
    assert.ok(more);
    assert.ok(more.props.style({ pressed: false }).minHeight >= 44);
    more.props.onPress();
    screen.render();
    assert.equal(days(), expected);
  }
  assert.ok(!button("更多：显示前 7 天"));
  assert.ok(!button("更多：显示前 4 天"));
  button("收起历史日期").props.onPress();
  screen.render();
  assert.equal(days(), 4);
  assert.ok(!button("收起历史日期"));
  button("更多：显示前 7 天").props.onPress();
  screen.render();
  changeRange("1m");
  assert.equal(days(), 4);
  button("更多：显示前 7 天").props.onPress();
  screen.render();
  const changeKind = (value) => {
    screen
      .nodes()
      .find(
        (node) =>
          node.type === "Chips" &&
          node.props.options.some((option) => option.value === "feed"),
      )
      .props.onChange(value);
    screen.render();
  };
  changeKind("diaper");
  assert.equal(days(), 0);
  assert.ok(!button("更多：显示前 7 天"));
  changeKind("feed");
  assert.equal(days(), 4);
});

test("record actions have 44-point targets and announced readonly state; notes stay complete", () => {
  const note =
    "A long note remains fully readable rather than being cut off after one line.";
  const screen = fixture(
    "src/Records.tsx",
    {
      view: "bars",
      entries: [
        {
          id: "feed",
          type: "feed",
          start: new Date(2026, 8, 18, 9).toISOString(),
          amount: 60,
          note,
        },
      ],
      now: new Date(2026, 8, 18, 12).getTime(),
      onEdit() {},
      onDelete() {},
      canEdit: () => false,
    },
    { fontScale: 2 },
  );
  assert.ok(
    !screen
      .nodes()
      .some((node) => node.props.testID === "record-range-options"),
  );
  assert.ok(
    !screen
      .nodes()
      .some((node) => node.props.accessibilityLabel?.startsWith("编辑喂奶 · ")),
  );
  screen
    .nodes()
    .find((node) => node.props.testID === "record-day-times-toggle")
    .props.onPress();
  screen.render();
  for (const label of ["编辑喂奶", "删除喂奶"]) {
    const button = screen
      .nodes()
      .find((node) => node.props.accessibilityLabel?.startsWith(`${label} · `));
    assert.ok(button);
    assert.equal(button.props.disabled, true);
    assert.equal(button.props.accessibilityState.disabled, true);
    const style = button.props.style({ pressed: false });
    assert.ok(style.width >= 44 && style.height >= 44);
    assert.ok(button.props.accessibilityHint);
  }
  assert.equal(
    screen
      .nodes()
      .filter(
        (node) =>
          node.type === "T" &&
          ["编辑", "删除"].includes(node.props.children?.join?.("")),
      ).length,
    0,
  );
  const noteNode = screen
    .nodes()
    .find((node) => node.type === "T" && node.props.children.includes(note));
  assert.equal(noteNode.props.numberOfLines, undefined);
  assert.equal(noteNode.props.raw, true);
  screen
    .nodes()
    .find((node) => node.props.testID === "record-overview-toggle")
    .props.onPress();
  screen.render();
  assert.ok(
    screen
      .nodes()
      .some(
        (node) =>
          node.props.testID === "record-range-options" && node.type === "View",
      ),
  );
});

test("record edit and delete controls use their own shared permissions", () => {
  for (const canDelete of [true, false]) {
    const screen = fixture("src/Records.tsx", {
      view: "bars",
      entries: [
        {
          id: "feed",
          type: "feed",
          start: new Date(2026, 8, 18, 9).toISOString(),
          amount: 60,
          note: "",
        },
      ],
      now: new Date(2026, 8, 18, 12).getTime(),
      onEdit() {},
      onDelete() {},
      canEdit: () => true,
      canDelete: () => canDelete,
    });
    screen
      .nodes()
      .find((node) => node.props.testID === "record-day-times-toggle")
      .props.onPress();
    screen.render();
    const edit = screen
      .nodes()
      .find((node) => node.props.accessibilityLabel?.startsWith("编辑喂奶 · "));
    const remove = screen
      .nodes()
      .find((node) => node.props.accessibilityLabel?.startsWith("删除喂奶 · "));
    assert.equal(edit.props.disabled, false);
    assert.equal(remove.props.disabled, !canDelete);
    assert.equal(remove.props.accessibilityState.disabled, !canDelete);
  }
});

test("summary chart type and geometry grow together; four ranges remain in one horizontal row", () => {
  const props = {
    view: "bars",
    entries: [
      {
        id: "fixture",
        type: "feed",
        start: new Date(2026, 8, 18, 9).toISOString(),
        amount: 60,
        note: "",
      },
    ],
    now: new Date(2026, 8, 18, 12).getTime(),
    onEdit() {},
    onDelete() {},
  };
  const normal = fixture("src/Records.tsx", props);
  const large = fixture("src/Records.tsx", props, {
    fontScale: 2,
    highContrast: true,
  });
  for (const screen of [normal, large]) {
    screen
      .nodes()
      .find((node) => node.props.testID === "record-overview-toggle")
      .props.onPress();
    screen.render();
    const ranges = screen
      .nodes()
      .find((node) => node.props.testID === "record-range-options");
    const scroll = ranges.props.children
      .flat()
      .find((node) => node.type === "ScrollView");
    assert.equal(scroll.props.horizontal, true);
    const options = scroll.props.children.flat();
    assert.deepEqual(
      options.map((node) => node.props.accessibilityLabel),
      ["7 天", "2 周", "1 个月", "全部"],
    );
    assert.ok(
      options.every(
        (node) => node.props.style({ pressed: false }).minHeight >= 44,
      ),
    );
    assert.ok(
      screen
        .nodes()
        .filter((node) => node.type === "SvgText")
        .every((node) => node.props.fontFamily === "System"),
    );
  }
  const plot = (screen) =>
    screen
      .nodes()
      .filter((node) => node.props.testID === "record-bars-plot")
      .at(0);
  assert.ok(plot(large).props.height > plot(normal).props.height);
  assert.ok(plot(large).props.width > plot(normal).props.width);
  assert.ok(
    large
      .nodes()
      .filter((node) => node.type === "SvgText")
      .every((node) => node.props.fontSize === 24),
  );
  assert.ok(
    large
      .nodes()
      .filter((node) => node.props.testID === "record-bar")
      .every((node) => node.props.stroke && node.props.strokeWidth === 2),
  );
});

test("record action names distinguish records by date and time", () => {
  const screen = fixture("src/Records.tsx", {
    view: "bars",
    entries: [9, 10].map((hour) => ({
      id: `fixture-${hour}`,
      type: "feed",
      start: new Date(2026, 8, 18, hour).toISOString(),
      amount: 60,
      note: "",
    })),
    now: new Date(2026, 8, 18, 12).getTime(),
    onEdit() {},
    onDelete() {},
  });
  screen
    .nodes()
    .find((node) => node.props.testID === "record-day-times-toggle")
    .props.onPress();
  screen.render();
  const names = screen
    .nodes()
    .filter((node) => node.props.accessibilityLabel?.startsWith("编辑喂奶 · "))
    .map((node) => node.props.accessibilityLabel);
  assert.equal(names.length, 2);
  assert.equal(new Set(names).size, 2);
});

test("privacy is readable and a failed mail handoff gives recoverable feedback", async () => {
  const screen = fixture(
    "src/PrivacySupport.tsx",
    { onBack() {} },
    { failMail: true },
  );
  const back = screen
    .nodes()
    .find((node) => node.props.accessibilityLabel === "返回我的");
  assert.ok(back.props.style({ pressed: false })[0].minHeight >= 44);
  assert.ok(
    screen
      .nodes()
      .some(
        (node) =>
          node.props.accessibilityRole === "header" &&
          node.props.children.includes("隐私与支持"),
      ),
  );
  const contact = screen
    .nodes()
    .find((node) => node.props.accessibilityLabel === "联系支持");
  contact.props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  screen.render();
  assert.ok(
    screen
      .nodes()
      .some(
        (node) =>
          node.props.accessibilityRole === "alert" &&
          JSON.stringify(node.props.children).includes(
            "Could not open your email app",
          ),
      ),
  );
  assert.ok(
    screen
      .nodes()
      .some(
        (node) =>
          node.props.selectable === true &&
          node.props.children.includes("contact@reticle.com.au"),
      ),
  );
});

test("privacy explains separate optional AI sharing, its exact data and revocation limits", () => {
  const screen = fixture("src/PrivacySupport.tsx", { onBack() {} });
  const summary = screen
    .nodes()
    .find((node) => node.props.testID === "privacy-sharing-summary");
  const summaryText = JSON.stringify(summary.props.children);
  assert.ok(
    summaryText.includes(
      "Family sharing and AI sharing are optional and require separate confirmation",
    ),
  );
  assert.ok(summaryText.includes("also available in personal mode"));
  const disclosure = screen
    .nodes()
    .find((node) => node.props.testID === "privacy-ai-sharing");
  assert.ok(disclosure);
  const disclosureText = JSON.stringify(disclosure.props.children);
  for (const expected of [
    "sign-in and separate consent on the current baby's Records page",
    "Signing in, family sharing or installing an update does not automatically enable AI",
    "the exact age in days, time zone, current time",
    "sleep and feeding times, types and milk amounts for the previous 7 complete local days excluding today, plus today up to now",
    "from now until local midnight",
    "Recorded sleep always comes from your saved records",
    "sent to our server and OpenAI",
    "Names, dates of birth, photos and notes are not sent",
    "New or edited records are used to update suggestions while enabled",
    "clears predictions on this device and stops future sharing",
    "does not recall data already sent",
    "Your saved records are unaffected",
    "AI times are estimates and may be inaccurate",
  ]) {
    assert.ok(disclosureText.includes(expected), expected);
  }
  assert.ok(
    screen
      .nodes()
      .some((node) =>
        JSON.stringify(node.props.children).includes(
          "Without family sharing or AI sharing, baby information stays on this device",
        ),
      ),
  );
  assert.deepEqual(
    screen.openedURLs,
    [],
    "reading the disclosure sends no data or opens a website",
  );
});

test("privacy links open the approved public URLs only after a tap", async () => {
  const screen = fixture("src/PrivacySupport.tsx", { onBack() {} });
  assert.deepEqual(
    screen.openedURLs,
    [],
    "rendering never opens a public page",
  );
  for (const [id, url] of [
    [
      "privacy-policy-link",
      "https://github4me.github.io/my-little-days-privacy/privacy/",
    ],
    [
      "support-website-link",
      "https://github4me.github.io/my-little-days-privacy/",
    ],
  ]) {
    const link = screen.nodes().find((node) => node.props.testID === id);
    assert.ok(link, id);
    await link.props.onPress();
    assert.equal(
      screen.openedURLs.at(-1),
      url,
      "no private data or query parameters are appended",
    );
  }
  assert.equal(screen.openedURLs.length, 2);
  const policyIndex = screen
    .nodes()
    .findIndex((node) => node.props.testID === "privacy-policy-link");
  const explanationIndex = screen
    .nodes()
    .findIndex((node) => node.props.children?.includes("你的数据，由你掌控"));
  assert.ok(
    policyIndex < explanationIndex,
    "public policy is above the lengthy explanations",
  );
});

test("privacy link failures show the matching copyable URL and retry independently", async () => {
  for (const id of ["privacy-policy-link", "support-website-link"]) {
    let shouldFail = true;
    const screen = fixture(
      "src/PrivacySupport.tsx",
      { onBack() {} },
      {
        openURL: () => {
          if (shouldFail) throw new Error("Browser unavailable");
        },
      },
    );
    const link = () => screen.nodes().find((node) => node.props.testID === id);
    await link().props.onPress();
    screen.render();
    const alerts = () =>
      screen.nodes().filter((node) => node.props.accessibilityRole === "alert");
    assert.equal(alerts().length, 1);
    assert.match(
      JSON.stringify(alerts()[0].props.children),
      /Could not open the page.*Try again/,
    );
    assert.ok(
      screen
        .nodes()
        .some(
          (node) =>
            node.props.selectable &&
            node.props.children.includes(screen.openedURLs[0]),
        ),
    );
    shouldFail = false;
    await link().props.onPress();
    screen.render();
    assert.equal(alerts().length, 0, "successful retry clears the failure");
    assert.equal(screen.openedURLs.length, 2);
    assert.equal(screen.openedURLs[1], screen.openedURLs[0]);
  }
});

test("privacy links have localized accessible names and flexible large-text targets", () => {
  for (const [locale, privacy, support] of [
    ["en", "Privacy policy", "Support website"],
    ["zh-Hans", "隐私政策", "支持网站"],
    ["zh-Hant", "隱私政策", "支援網站"],
    ["fr", "Politique de confidentialité", "Site d’assistance"],
    ["de", "Datenschutzerklärung", "Support-Website"],
    ["hi", "गोपनीयता नीति", "सहायता वेबसाइट"],
    ["it", "Informativa sulla privacy", "Sito di assistenza"],
    ["ja", "プライバシーポリシー", "サポートサイト"],
    ["ko", "개인정보 처리방침", "지원 웹사이트"],
    ["es", "Política de privacidad", "Sitio web de ayuda"],
    ["th", "นโยบายความเป็นส่วนตัว", "เว็บไซต์ช่วยเหลือ"],
    ["vi", "Chính sách quyền riêng tư", "Trang web hỗ trợ"],
  ]) {
    const screen = fixture(
      "src/PrivacySupport.tsx",
      { onBack() {} },
      { locale, fontScale: 2 },
    );
    const links = screen
      .nodes()
      .filter((node) => node.props.accessibilityRole === "link");
    assert.deepEqual(
      links.map((node) => node.props.accessibilityLabel),
      [privacy, support],
    );
    for (const link of links) {
      assert.ok(link.props.accessibilityHint.length > 0);
      const style = link.props.style({ pressed: false });
      assert.ok(style.minWidth >= 44 && style.minHeight >= 44);
      assert.equal(style.height, undefined, "height may grow with text");
      assert.equal(style.width, undefined, "width adapts to the screen");
    }
    for (const node of screen
      .nodes()
      .filter(
        (node) =>
          node.type === "T" &&
          [privacy, support].some((label) =>
            node.props.children.includes(label),
          ),
      )) {
      assert.equal(
        node.props.numberOfLines,
        undefined,
        "labels must wrap, not truncate",
      );
    }
  }
});

test("growth chart exposes a bounded count/latest summary instead of reading every point", () => {
  const entries = Array.from({ length: 120 }, (_, index) => ({
    id: `g-${index}`,
    type: "growth",
    start: new Date(2026, 4, 1 + index).toISOString(),
    weight: index === 119 ? 9.2 : 6,
    note: "",
  }));
  const screen = fixture("src/GrowthChart.tsx", {
    entries,
    profile: { birthDate: "2026-04-01", sex: "male" },
    metric: "weight",
  });
  const graph = screen.nodes().find((node) => node.type === "Svg");
  assert.equal(graph.props.accessible, true);
  assert.equal(graph.props.accessibilityRole, "image");
  assert.match(graph.props.accessibilityLabel, /120 recorded measurements/);
  assert.match(graph.props.accessibilityLabel, /Latest: 9\.2 kg/);
  assert.ok(graph.props.accessibilityLabel.length < 300);
  assert.ok(
    screen
      .nodes()
      .filter((node) => node.type === "SvgText")
      .every((node) => node.props.fontSize >= 11),
  );
});

test("growth labels use system type and expand their canvas for accessibility text", () => {
  const props = {
    entries: [
      {
        id: "g",
        type: "growth",
        start: "2026-09-18T10:00:00Z",
        weight: 9.2,
        note: "",
      },
    ],
    profile: { birthDate: "2026-04-01", sex: "male" },
    metric: "weight",
  };
  const normal = fixture("src/GrowthChart.tsx", props);
  const large = fixture("src/GrowthChart.tsx", props, { fontScale: 3 });
  const plot = (screen) =>
    screen.nodes().find((node) => node.props.testID === "growth-chart-plot");
  assert.ok(plot(large).props.height > plot(normal).props.height);
  assert.ok(plot(large).props.width > plot(normal).props.width);
  assert.ok(
    large
      .nodes()
      .filter((node) => node.type === "SvgText")
      .every(
        (node) =>
          node.props.fontSize === 36 && node.props.fontFamily === "System",
      ),
  );
});

test("reference-only growth plots do not announce reference values as baby measurements", () => {
  const screen = fixture("src/GrowthChart.tsx", {
    entries: [],
    profile: { birthDate: "2026-04-01", sex: "female" },
    metric: "length",
  });
  const graph = screen.nodes().find((node) => node.type === "Svg");
  assert.match(
    graph.props.accessibilityLabel,
    /No recorded measurements; only reference curves/,
  );
  assert.doesNotMatch(graph.props.accessibilityLabel, /Latest/);
});

test("latest growth summary chooses the actual time when several readings share a day", () => {
  const screen = fixture("src/GrowthChart.tsx", {
    entries: [
      {
        id: "latest",
        type: "growth",
        start: "2026-09-18T10:00:00Z",
        weight: 9.2,
      },
      {
        id: "earlier",
        type: "growth",
        start: "2026-09-18T09:00:00Z",
        weight: 9.1,
      },
    ],
    profile: { birthDate: "2026-04-01", sex: "male" },
    metric: "weight",
  });
  assert.match(
    screen.nodes().find((node) => node.type === "Svg").props.accessibilityLabel,
    /Latest: 9\.2 kg/,
  );
});
