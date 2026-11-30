import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

// Component/native-prop contract only. Browser and physical iOS layout are
// separate checks; every component gets its own stable React-hook slots here.
function fixture({
  view = "bars",
  expanded = false,
  calendarOnly = false,
  fontScale = 1,
} = {}) {
  const instances = new Map();
  const cache = new Map();
  const effects = [];
  let current;
  let cursor = 0;
  let dirty = false;
  let nodes = [];
  const now = new Date(2026, 9, 8, 12).getTime();
  const entries = [
    {
      id: "today-feed",
      type: "feed",
      start: new Date(2026, 9, 8, 9).toISOString(),
      amount: 60,
      note: "",
    },
    {
      id: "today-sleep",
      type: "sleep",
      start: new Date(2026, 9, 8, 10).toISOString(),
      end: new Date(2026, 9, 8, 11).toISOString(),
      note: "",
    },
  ];
  const edited = [];
  const deleted = [];
  const props = {
    entries,
    now,
    view,
    onViewChange(value) {
      props.view = value;
    },
    onEdit(entry) {
      edited.push(entry.id);
    },
    onDelete(entry) {
      deleted.push(entry.id);
    },
    expansionDefaults: { overview: expanded, rhythm: false, pastDays: false },
    active: true,
    embedded: true,
  };
  const palette = {
    text: "#111",
    muted: "#555",
    card: "#fff",
    bg: "#eee",
    primary: "#067",
    line: "#aaa",
    soft: "#def",
    chartFeed: "#acd",
    chartSleep: "#cab",
    chartCare: "#adc",
    feed: "#acd",
    sleep: "#cab",
    diaper: "#adc",
  };
  const react = {
    Fragment: "Fragment",
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
    useContext: () => palette,
    useState(initial) {
      const slot = cursor++;
      const slots = current;
      if (!(slot in slots))
        slots[slot] = {
          value: typeof initial === "function" ? initial() : initial,
        };
      return [
        slots[slot].value,
        (next) => {
          const value =
            typeof next === "function" ? next(slots[slot].value) : next;
          if (!Object.is(value, slots[slot].value)) dirty = true;
          slots[slot].value = value;
        },
      ];
    },
    useRef(initial) {
      const slot = cursor++;
      return (current[slot] ??= { current: initial });
    },
    useEffect(effect, deps) {
      const slot = cursor++;
      const previous = current[slot];
      if (
        !previous ||
        deps.some((value, index) => !Object.is(value, previous.deps[index]))
      ) {
        const slots = current;
        slots[slot] = { deps };
        effects.push(() => {
          previous?.cleanup?.();
          slots[slot].cleanup = effect();
        });
      }
    },
  };
  const translate = (text, args) =>
    text.replace(/\{(\w+)\}/g, (_, key) => args?.[key] ?? "");
  function load(file) {
    if (cache.has(file)) return cache.get(file);
    const module = { exports: {} };
    vm.runInNewContext(
      ts.transpileModule(fs.readFileSync(file, "utf8"), {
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
        Map,
        Set,
        Number,
        String,
        require(name) {
          if (name === "react") return react;
          if (name === "react-native")
            return {
              View: "View",
              Pressable: "Pressable",
              ScrollView: "ScrollView",
              TextInput: "TextInput",
              Platform: { OS: "ios" },
              useWindowDimensions: () => ({ width: 390, fontScale }),
            };
          if (name === "react-native-svg")
            return {
              __esModule: true,
              default: "Svg",
              Rect: "Rect",
              Line: "Line",
              Path: "Path",
              Text: "SvgText",
            };
          if (name === "react-native-safe-area-context")
            return { SafeAreaView: "SafeAreaView" };
          if (name === "@react-native-community/datetimepicker")
            return "DateTimePicker";
          if (name === "./AccessibleModal") return "Modal";
          if (name === "./CareIcon") return "CareIcon";
          if (name === "./RoutineTimelineSection") return "RoutineTimeline";
          if (name === "./SleepGuidanceSection") return "SleepGuidance";
          // These layout tests isolate guidance; its real hook has separate tests.
          if (name === "./useAiSleep")
            return {
              useAiSleep: () => ({ status: "signed_out", periods: [] }),
            };
          if (name === "./ui")
            return {
              View: "View",
              Theme: {},
              T: "T",
              Card: "Card",
              Button: "Button",
              Chips: "Chips",
              row: {},
            };
          if (name === "./domain")
            return {
              summarize: () => ({
                feedMl: 60,
                sleepMinutes: 60,
                diaperCount: 0,
                wetCount: 0,
                dirtyCount: 0,
              }),
            };
          if (name === "./i18n")
            return {
              t: translate,
              formatNumber: String,
              elapsed: () => "1h",
              formatDate: (value) => new Date(value).toISOString().slice(0, 10),
              formatTime: (value) =>
                new Date(value).toISOString().slice(11, 16),
              useI18n: () => ({ localize: (_zh, en) => en }),
            };
          const paths = {
            "./RecordsCalendar": "src/RecordsCalendar.tsx",
            "./RecordActionButton": "src/RecordActionButton.tsx",
            "./recordCalendar": "src/recordCalendar.ts",
            "./recordPreferences": "src/recordPreferences.ts",
            "./recordRange": "src/recordRange.ts",
            "./sleepChartLayout": "src/sleepChartLayout.ts",
            "./chartLayout": "src/chartLayout.ts",
          };
          if (name in paths) return load(paths[name]);
          throw new Error(`Unexpected dependency ${name}`);
        },
      },
    );
    cache.set(file, module.exports);
    return module.exports;
  }
  const Screen = load(
    calendarOnly ? "src/RecordsCalendar.tsx" : "src/Records.tsx",
  ).default;
  const hasHiddenStyle = (style) =>
    Array.isArray(style)
      ? style.some(hasHiddenStyle)
      : style?.display === "none";
  function walk(node, path = "root", ancestors = [], hidden = false) {
    if (Array.isArray(node))
      return node.forEach((item, index) =>
        walk(item, `${path}/${index}`, ancestors, hidden),
      );
    if (!node || typeof node !== "object") return;
    if (typeof node.type === "function") {
      const key = `${path}/${node.type.name}`;
      current = instances.get(key) ?? [];
      instances.set(key, current);
      cursor = 0;
      return walk(node.type(node.props), `${key}/render`, ancestors, hidden);
    }
    const inaccessible =
      hidden ||
      hasHiddenStyle(node.props.style) ||
      node.props.accessibilityElementsHidden === true ||
      (node.type === "Modal" && !node.props.visible);
    const result = { ...node, hidden: inaccessible, ancestors };
    nodes.push(result);
    walk(
      node.props.children,
      `${path}/children`,
      [...ancestors, result],
      inaccessible,
    );
  }
  function render() {
    for (let pass = 0; pass < 5; pass++) {
      dirty = false;
      nodes = [];
      walk({ type: Screen, props });
      effects.splice(0).forEach((effect) => effect());
      if (!dirty) return;
    }
    throw new Error("Render did not settle");
  }
  const visible = () => nodes.filter((node) => !node.hidden);
  const find = (id) => visible().find((node) => node.props.testID === id);
  const named = (label) =>
    visible().find(
      (node) =>
        node.props.accessibilityLabel === label ||
        (node.type === "Button" && node.props.label === label),
    );
  render();
  return {
    props,
    render,
    nodes: () => nodes,
    visible,
    find,
    named,
    edited,
    deleted,
    press(label) {
      const node = named(label);
      assert.ok(node, label);
      node.props.onPress();
      render();
    },
  };
}

test("calendar and bars share one stable Records page and a collapsed Overview hides only its own content", () => {
  for (const view of ["calendar", "bars"]) {
    const f = fixture({ view });
    assert.ok(f.find("record-kind-options"));
    assert.ok(f.find("record-today"));
    assert.ok(f.visible().some((node) => node.type === "RoutineTimeline"));
    assert.equal(
      f.find("record-overview-toggle").props.accessibilityState.expanded,
      false,
    );
    assert.equal(f.find("calendar-toolbar"), undefined);
    assert.equal(f.find("record-range-options"), undefined);
    assert.equal(f.named("日历视图"), undefined);
    f.press("展开概览");
    const toggle = f.named("日历视图");
    assert.ok(
      toggle.ancestors.some(
        (node) => node.props.testID === "record-overview-header",
      ),
    );
    assert.ok(!toggle.ancestors.some((node) => node.type === "Pressable"));
    assert.ok(
      f.find(view === "calendar" ? "calendar-toolbar" : "record-range-options"),
    );
    assert.ok(f.find("record-today"));
  }
});

test("Overview header keeps separate controls inline and reserves a left-aligned new row for large text", () => {
  for (const fontScale of [1, 1.6]) {
    const f = fixture({ expanded: true, fontScale });
    const header = f.find("record-overview-header");
    assert.equal(header.props.style.flexDirection, "row");
    assert.equal(header.props.style.flexWrap, "wrap");
    assert.equal(header.props.style.gap, 8);
    const disclosure = f.find("record-overview-toggle");
    const style = disclosure.props.style({ pressed: false });
    assert.equal(style.minHeight, 44);
    assert.equal(style.minWidth, 128);
    assert.equal(style.maxWidth, "100%");
    assert.equal(style.flexGrow, 1);
    assert.equal(style.flexShrink, 1);
    assert.equal(style.flexBasis, fontScale >= 1.3 ? "100%" : undefined);
    const selector = f.named("日历视图");
    assert.ok(!selector.ancestors.some((node) => node.type === "Pressable"));
    assert.ok(
      !selector.ancestors.some(
        (node) => node.props.style?.alignSelf === "flex-end",
      ),
    );
    f.press("收起概览");
    assert.equal(f.named("日历视图"), undefined);
    assert.equal(f.named("柱状图"), undefined);
  }
});

test("Overview mode switching preserves calendar week date filter and bar range without hiding Today", () => {
  const f = fixture({ view: "calendar", expanded: true });
  f.press("周");
  f.press("上一周");
  f.press("筛选记录：全部");
  f.press("筛选：睡眠");
  const selectedDate = JSON.stringify(f.named("选择日历日期").props.children);
  f.press("柱状图");
  f.press("2 周");
  f.visible()
    .find((node) => node.type === "Chips" && node.props.value === "mL")
    .props.onChange("hours");
  f.render();
  assert.ok(f.find("record-today"));
  f.press("日历视图");
  assert.equal(f.named("周").props.accessibilityState.selected, true);
  assert.ok(f.named("筛选记录：睡眠"));
  assert.equal(
    JSON.stringify(f.named("选择日历日期").props.children),
    selectedDate,
  );
  f.press("收起概览");
  assert.ok(f.find("record-today"));
  f.press("展开概览");
  assert.equal(
    JSON.stringify(f.named("选择日历日期").props.children),
    selectedDate,
  );
  f.press("柱状图");
  assert.equal(f.named("2 周").props.accessibilityState.selected, true);
  assert.ok(
    f
      .visible()
      .some((node) => node.type === "Chips" && node.props.value === "hours"),
  );
});

test("embedded calendar has no nested details Card and hides stale overlays when Overview changes mode", () => {
  const f = fixture({ view: "calendar", expanded: true });
  const detailsHeading = f
    .visible()
    .find(
      (node) =>
        node.type === "T" && String(node.props.children).includes("日历明细"),
    );
  assert.equal(
    detailsHeading.ancestors.filter((node) => node.type === "Card").length,
    1,
  );
  f.press("筛选记录：全部");
  assert.equal(f.visible().filter((node) => node.type === "Modal").length, 1);
  f.props.view = "bars";
  f.render();
  assert.equal(f.visible().filter((node) => node.type === "Modal").length, 0);
  f.press("日历视图");
  assert.equal(f.visible().filter((node) => node.type === "Modal").length, 0);
  f.press("选择日历日期");
  assert.ok(f.visible().some((node) => node.type === "DateTimePicker"));
  f.press("收起概览");
  assert.ok(!f.visible().some((node) => node.type === "DateTimePicker"));
  f.press("展开概览");
  assert.equal(
    f.named("选择日历日期").props.accessibilityState.expanded,
    false,
  );
});

test("active calendar retains iOS edit and delete dismissal handoff while hidden detail actions are discarded", () => {
  for (const action of ["编辑记录", "删除记录"]) {
    const f = fixture({ calendarOnly: true });
    f.visible()
      .find((node) =>
        node.props.accessibilityLabel?.startsWith("打开日历记录："),
      )
      .props.onPress();
    f.render();
    const selected = f.visible().find((node) => node.type === "Modal");
    f.press(action);
    assert.equal(f.edited.length + f.deleted.length, 0);
    selected.props.onDismiss();
    selected.props.onDismiss();
    assert.deepEqual(action === "编辑记录" ? f.edited : f.deleted, [
      "today-sleep",
    ]);
    assert.deepEqual(action === "编辑记录" ? f.deleted : f.edited, []);

    f.visible()
      .find((node) =>
        node.props.accessibilityLabel?.startsWith("打开日历记录："),
      )
      .props.onPress();
    f.render();
    f.press(action);
    f.props.active = false;
    f.render();
    const hiddenDetail = f
      .nodes()
      .filter((node) => node.type === "Modal")
      .at(-1);
    hiddenDetail.props.onDismiss();
    assert.deepEqual(action === "编辑记录" ? f.edited : f.deleted, [
      "today-sleep",
    ]);
    assert.deepEqual(action === "编辑记录" ? f.deleted : f.edited, []);
    assert.ok(!f.visible().some((node) => node.type === "Modal"));
    f.props.active = true;
    f.render();
    assert.ok(!f.visible().some((node) => node.type === "Modal"));
  }
});
