import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

// Real component state/event wiring at the native boundary. This cannot prove
// physical VoiceOver focus, keyboard behavior, or native wheel rendering.
function fixture(component, platform = "ios", fontScale = 1, overrides = {}) {
  const states = [],
    refs = [],
    callbacks = [],
    effects = [],
    cache = new Map();
  let slot = 0,
    nodes = [],
    keyboardDismissals = 0,
    closed = 0,
    saved;
  const changed = [];
  const alerts = [];
  const entry = {
    id: "feed-1",
    type: "feed",
    start: new Date(2026, 8, 18, 10, 4).toISOString(),
    amount: 120,
    feedKind: "formula",
    note: "",
  };
  const props = {
    entry,
    birthDate: "2026-07-01",
    stoppedAt: new Date(2026, 8, 18, 10, 20).toISOString(),
    dark: true,
    onClose() {
      closed++;
    },
    onCancel() {},
    onSave: async (value) => {
      saved = value;
    },
    ...(component === "NativeDateTimeField"
      ? {
          label: "出生日期 · 可暂不填写",
          mode: "date",
          value: "2026-07-01",
          optional: true,
          minimumDate: new Date(1900, 0, 1),
          maximumDate: new Date(2026, 8, 18, 12),
          onChange: (value) => changed.push(value),
        }
      : {}),
    ...overrides,
  };
  const palette = {
    isDark: true,
    primary: "#8bc",
    text: "#fff",
    card: "#222",
    elevated: "#333",
    input: "#222",
    soft: "#334",
    danger: "#ffaaaa",
  };
  const translate = (text, values = {}) =>
    Object.entries(values).reduce(
      (copy, [key, value]) => copy.replace(`{${key}}`, value),
      text,
    );
  const react = {
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
    useContext: () => palette,
    useState(initial) {
      const key = slot++;
      if (!(key in states))
        states[key] = typeof initial === "function" ? initial() : initial;
      return [
        states[key],
        (value) => {
          states[key] =
            typeof value === "function" ? value(states[key]) : value;
        },
      ];
    },
    useRef(initial) {
      const key = slot++;
      return (refs[key] ??= { current: initial });
    },
    useCallback(callback, dependencies) {
      const key = slot++,
        previous = callbacks[key];
      if (
        !previous ||
        dependencies.some(
          (value, index) => !Object.is(value, previous.dependencies[index]),
        )
      )
        callbacks[key] = { callback, dependencies };
      return callbacks[key].callback;
    },
    useMemo: (callback) => callback(),
    useEffect(callback, dependencies) {
      const key = slot++,
        previous = effects[key];
      if (
        !previous ||
        !dependencies ||
        dependencies.some(
          (value, index) => !Object.is(value, previous.dependencies?.[index]),
        )
      ) {
        previous?.cleanup?.();
        effects[key] = { callback, dependencies, pending: true };
      }
    },
  };
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.React,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    vm.runInNewContext(code, {
      module,
      exports: module.exports,
      Date,
      Number,
      String,
      setTimeout,
      clearTimeout,
      require(name) {
        if (name === "react") return react;
        if (name === "react-native")
          return {
            ...Object.fromEntries(
              [
                "ActivityIndicator",
                "KeyboardAvoidingView",
                "Pressable",
                "ScrollView",
                "Switch",
                "Text",
                "TextInput",
                "View",
              ].map((name) => [name, name]),
            ),
            Platform: { OS: platform },
            Alert: {
              alert: (title, detail, buttons, options) =>
                alerts.push({ title, detail, buttons, options }),
            },
            Linking: {},
            Keyboard: { dismiss: () => keyboardDismissals++ },
            StyleSheet: { create: (styles) => styles },
            useWindowDimensions: () => ({ width: 390, height: 844, fontScale }),
          };
        if (name === "react-native-safe-area-context")
          return {
            SafeAreaProvider: "SafeAreaProvider",
            SafeAreaView: "SafeAreaView",
          };
        if (name === "@react-native-community/datetimepicker")
          return "DateTimePicker";
        if (name === "react-native-svg")
          return {
            __esModule: true,
            default: "Svg",
            ...Object.fromEntries(
              [
                "Path",
                "Rect",
                "Line",
                "G",
                "Ellipse",
                "Defs",
                "ClipPath",
                "Text",
              ].map((name) => [name, `Svg${name}`]),
            ),
          };
        if (name === "./AccessibleModal") return "Modal";
        if (name === "./MilkAmountPicker")
          return { MilkAmountPicker: "MilkAmountPicker" };
        if (name === "./accessibilityPreferences")
          return {
            useAccessibilityPreferences: () => ({ highContrast: false }),
          };
        if (name === "./palette") return { selectPalette: () => palette };
        if (name === "./ui")
          return { Theme: {}, T: "T", Button: "Button", Field: "Field" };
        if (name === "./i18n")
          return {
            formatEditableNumber: (value) => String(value),
            formatNumber: (value) => String(value),
            parseLocalizedNumber: (value) => Number(value),
            t: translate,
            useI18n: () => ({
              locale: "zh-Hans",
              formattingLocale: "zh-CN",
              localize: (zh) => zh,
              t: translate,
            }),
            elapsed: () => "16 min",
            formatTime: () => "10:20",
          };
        if (name === "./domain")
          return { makeId: () => "entry-new", validateEntry: (value) => value };
        const base = path.resolve(path.dirname(filename), name);
        return load([base + ".ts", base + ".tsx"].find(fs.existsSync));
      },
    });
    cache.set(filename, module.exports);
    return module.exports;
  }
  const loaded = load(path.resolve(`src/${component}.tsx`));
  const Screen = loaded.default ?? loaded.MilkAmountPicker;
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    nodes.push(node);
    walk(node.props.children);
  }
  function render() {
    slot = 0;
    nodes = [];
    walk(Screen(props));
    for (const effect of effects) {
      if (effect?.pending) {
        effect.pending = false;
        effect.cleanup = effect.callback();
      }
    }
  }
  function content(node) {
    return Array.isArray(node)
      ? node.map(content).join("")
      : typeof node === "string"
        ? node
        : node?.props
          ? content(node.props.children)
          : "";
  }
  render();
  return {
    render,
    newEntry: loaded.newEntry,
    unmount: () => effects.forEach((effect) => effect?.cleanup?.()),
    replayEffects: () =>
      effects.forEach((effect) => {
        effect?.cleanup?.();
        if (effect) effect.cleanup = effect.callback();
      }),
    props,
    nodes: () => nodes,
    saved: () => saved,
    closed: () => closed,
    changed,
    alerts,
    text: () =>
      nodes
        .filter((node) => node.type === "T")
        .map(content)
        .join("\n"),
    picker: () => nodes.find((node) => node.type === "DateTimePicker"),
    milkPicker: () => nodes.find((node) => node.type === "MilkAmountPicker"),
    byLabel: (label) =>
      nodes.find((node) => node.props.accessibilityLabel === label),
    byId: (id) => nodes.find((node) => node.props.testID === id),
    action: (label) =>
      nodes.find(
        (node) =>
          (node.type === "Pressable" && content(node) === label) ||
          (node.type === "Button" && node.props.label === label),
      ),
    keyboardDismissals: () => keyboardDismissals,
  };
}

test("native editor picker drafts cancel without changing the record and Done applies", () => {
  const screen = fixture("EntryEditor");
  screen.byLabel("记录时间时刻").props.onPress();
  screen.render();
  assert.equal(screen.picker().props.display, "spinner");
  assert.equal(screen.picker().props.themeVariant, "dark");
  screen.picker().props.onChange({ type: "set" }, new Date(2026, 8, 18, 9, 15));
  screen.render();
  assert.equal(
    screen.byLabel("记录时间时刻").props.accessibilityValue.text,
    "10:04",
  );
  screen.action("取消").props.onPress();
  screen.render();
  assert.equal(screen.picker(), undefined);
  assert.equal(
    screen.byLabel("记录时间时刻").props.accessibilityValue.text,
    "10:04",
  );
  screen.byLabel("记录时间时刻").props.onPress();
  screen.render();
  screen.picker().props.onChange({ type: "set" }, new Date(2026, 8, 18, 9, 20));
  screen.render();
  screen.action("完成").props.onPress();
  screen.render();
  assert.equal(
    screen.byLabel("记录时间时刻").props.accessibilityValue.text,
    "09:20",
  );
  assert.equal(screen.keyboardDismissals(), 2);
  assert.equal(screen.saved(), undefined);
});

test("Android editor ignores dismissal values and retains a stable change handler", () => {
  const screen = fixture("EntryEditor", "android");
  screen.byLabel("记录时间时刻").props.onPress();
  screen.render();
  const change = screen.picker().props.onChange;
  screen.render();
  assert.equal(screen.picker().props.onChange, change);
  change({ type: "dismissed" }, new Date(2026, 8, 18, 9, 15));
  screen.render();
  assert.equal(screen.picker(), undefined);
  assert.equal(
    screen.byLabel("记录时间时刻").props.accessibilityValue.text,
    "10:04",
  );
});

test("editor back and accessibility escape cancel the active picker before closing the form", () => {
  for (const dismiss of [
    (screen) =>
      screen.nodes().find((node) => node.type === "Modal").props.onRequestClose,
    (screen) =>
      screen.nodes().find((node) => node.type === "SafeAreaView").props
        .onAccessibilityEscape,
    (screen) => screen.byLabel("关闭记录编辑").props.onPress,
  ]) {
    const screen = fixture("EntryEditor");
    screen.byLabel("记录时间时刻").props.onPress();
    screen.render();
    screen
      .picker()
      .props.onChange({ type: "set" }, new Date(2026, 8, 18, 9, 15));
    screen.render();
    const close = dismiss(screen);
    close();
    // A repeated native escape before React rerenders must not close the form.
    close();
    assert.equal(screen.closed(), 0);
    screen.render();
    assert.equal(screen.picker(), undefined);
    assert.equal(
      screen.byLabel("记录时间时刻").props.accessibilityValue.text,
      "10:04",
    );
    assert.equal(screen.saved(), undefined);
    dismiss(screen)();
    assert.equal(screen.closed(), 1);
  }
});

test("edited amount and notes require a single discard decision on close, back or accessibility escape", () => {
  for (const dismiss of [
    (screen) => screen.byLabel("关闭记录编辑").props.onPress,
    (screen) =>
      screen.nodes().find((node) => node.type === "Modal").props.onRequestClose,
    (screen) =>
      screen.nodes().find((node) => node.type === "SafeAreaView").props
        .onAccessibilityEscape,
  ]) {
    const screen = fixture("EntryEditor");
    screen.byLabel("实际喝奶量").props.onChangeText("137");
    screen.byLabel("备注 · 可选").props.onPress();
    screen.render();
    screen.byLabel("备注").props.onChangeText("Keep this draft");
    screen.render();
    dismiss(screen)();
    dismiss(screen)();
    assert.equal(screen.closed(), 0);
    assert.equal(screen.alerts.length, 1);
    assert.equal(screen.alerts[0].title, "放弃未保存的修改？");
    const [keep, discard] = screen.alerts[0].buttons;
    assert.equal(keep.style, "cancel");
    assert.equal(discard.style, "destructive");
    keep.onPress();
    screen.render();
    assert.equal(screen.byLabel("实际喝奶量").props.value, "137");
    assert.equal(screen.byLabel("备注").props.value, "Keep this draft");
    dismiss(screen)();
    assert.equal(screen.alerts.length, 2);
    // A late native dismissal callback from the first alert cannot cancel a newer decision.
    screen.alerts[0].options.onDismiss();
    screen.alerts[1].buttons[1].onPress();
    assert.equal(screen.closed(), 1);
    assert.equal(screen.saved(), undefined);
  }
});

test("optional notes start collapsed, stay editable, and keep their draft when reclosed", async () => {
  const screen = fixture("EntryEditor");
  const disclosure = screen.byLabel("备注 · 可选");
  assert.equal(disclosure.props.accessibilityRole, "button");
  assert.equal(disclosure.props.accessibilityState.expanded, false);
  assert.equal(screen.byLabel("备注"), undefined);
  assert.ok(screen.action("保存记录"));
  assert.ok(screen.action("开始计时"));
  disclosure.props.onPress();
  screen.render();
  assert.equal(
    screen.byLabel("备注 · 可选").props.accessibilityState.expanded,
    true,
  );
  screen.byLabel("备注").props.onChangeText("A little detail");
  screen.render();
  screen.byLabel("备注 · 可选").props.onPress();
  screen.render();
  assert.equal(screen.byLabel("备注"), undefined);
  screen.action("保存记录").props.onPress();
  await Promise.resolve();
  assert.equal(screen.saved().note, "A little detail");
});

test("existing notes open for review in every record editor", () => {
  for (const type of ["feed", "diaper", "sleep", "growth", "milestone"]) {
    const screen = fixture("EntryEditor", "ios", 1, {
      entry: {
        id: `${type}-1`,
        type,
        start: new Date(2026, 8, 18, 10, 4).toISOString(),
        note: "Existing note",
        ...(type === "feed" ? { feedKind: "formula", amount: 120 } : {}),
        ...(type === "diaper" ? { diaperKind: "wet" } : {}),
      },
    });
    assert.equal(
      screen.byLabel("备注 · 可选").props.accessibilityState.expanded,
      true,
    );
    assert.equal(screen.byLabel("备注").props.value, "Existing note");
  }
});

test("reverting edits closes directly; dismissed native confirmation retains the draft", () => {
  const screen = fixture("EntryEditor");
  screen.byLabel("实际喝奶量").props.onChangeText("137");
  screen.render();
  screen.byLabel("关闭记录编辑").props.onPress();
  screen.alerts[0].options.onDismiss();
  screen.render();
  assert.equal(screen.closed(), 0);
  assert.equal(screen.byLabel("实际喝奶量").props.value, "137");
  screen.byLabel("实际喝奶量").props.onChangeText("120");
  screen.render();
  screen.byLabel("关闭记录编辑").props.onPress();
  assert.equal(screen.closed(), 1);
  assert.equal(screen.alerts.length, 1);
});

test("save failure preserves changed fields and still guards dismissal", async () => {
  const screen = fixture("EntryEditor", "ios", 1, {
    onSave: async () => {
      throw new Error("Fixture save failed");
    },
  });
  screen.byLabel("实际喝奶量").props.onChangeText("137");
  screen.render();
  screen.action("保存记录").props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  screen.render();
  assert.equal(screen.closed(), 0);
  assert.equal(screen.byLabel("实际喝奶量").props.value, "137");
  screen.byLabel("关闭记录编辑").props.onPress();
  assert.equal(screen.alerts.length, 1);
});

test("expressed milk is distinct from formula and bottle feeding generally", () => {
  const screen = fixture("EntryEditor");
  assert.ok(screen.byLabel("喂养方式：瓶喂母乳"));
  assert.equal(screen.byLabel("喂养方式：瓶喂"), undefined);
});

test("native optional end time is a switch; web retains the existing form action", () => {
  const native = fixture("EntryEditor");
  const toggle = native.byLabel("记录结束时间");
  assert.equal(toggle.type, "Switch");
  assert.equal(toggle.props.value, false);
  toggle.props.onValueChange(true);
  native.render();
  assert.equal(native.byLabel("记录结束时间").props.value, true);
  assert.ok(native.byLabel("结束时间日期"));
  const web = fixture("EntryEditor", "web");
  assert.equal(web.byLabel("记录结束时间"), undefined);
  assert.ok(web.action("+ 记录结束时间（可选）"));
});

test("feed Save records a start-only feed; Start timer explicitly starts timing", async () => {
  const initial = fixture("EntryEditor");
  assert.equal(
    initial.action("开始计时").props.style.at(-1).backgroundColor,
    "#8bc",
  );
  assert.equal(
    initial.action("保存记录").props.style.at(-1).backgroundColor,
    "#334",
  );
  for (const [label, running] of [
    ["保存记录", undefined],
    ["开始计时", true],
  ]) {
    const screen = fixture("EntryEditor");
    screen.action(label).props.onPress();
    await Promise.resolve();
    assert.equal(screen.saved().end, undefined);
    assert.equal(screen.saved().feedRunning, running);
    assert.equal(screen.saved().amount, 120);
  }
  const screen = fixture("EntryEditor");
  screen.byLabel("记录结束时间").props.onValueChange(true);
  screen.render();
  assert.equal(screen.action("开始计时"), undefined);
  screen.action("保存记录").props.onPress();
  await Promise.resolve();
  assert.ok(screen.saved().end);
  assert.equal(screen.saved().feedRunning, undefined);
});

test("editing an ongoing feed keeps its timer unless an end is supplied", async () => {
  const screen = fixture("EntryEditor");
  screen.props.entry = { ...screen.props.entry, feedRunning: true };
  screen.render();
  assert.equal(screen.action("开始计时"), undefined);
  screen.action("保存 · 继续计时").props.onPress();
  await Promise.resolve();
  assert.equal(screen.saved().feedRunning, true);
  assert.equal(screen.saved().end, undefined);
});

test("large type editor permits wrapping instead of clipping choice labels", () => {
  const screen = fixture("EntryEditor", "ios", 2);
  assert.equal(
    screen.nodes().filter((node) => node.props.numberOfLines === 1).length,
    0,
  );
  const feed = screen.byLabel("喂养方式：配方奶");
  assert.ok(
    feed.props
      .style({ pressed: false })
      .some((style) => style?.flexBasis === "44%"),
  );
});

test("editor bottle picker cancel preserves draft and confirm changes amount without saving", async () => {
  const screen = fixture("EntryEditor");
  screen.byLabel("实际喝奶量").props.onChangeText("137");
  screen.render();
  const hiddenSave = screen.action("保存记录").props.onPress;
  screen.byLabel("滑动选择奶量").props.onPress();
  screen.render();
  assert.equal(screen.milkPicker().props.initialAmount, 137);
  assert.equal(screen.byLabel("实际喝奶量"), undefined);
  assert.equal(
    screen.nodes().filter((node) => node.type === "Modal").length,
    1,
  );
  hiddenSave();
  await Promise.resolve();
  assert.equal(screen.saved(), undefined);
  screen.milkPicker().props.onCancel();
  screen.render();
  assert.equal(screen.byLabel("实际喝奶量").props.value, "137");
  assert.equal(screen.saved(), undefined);
  screen.byLabel("滑动选择奶量").props.onPress();
  screen.render();
  screen.milkPicker().props.onConfirm(135);
  screen.render();
  assert.equal(screen.byLabel("实际喝奶量").props.value, "135");
  assert.equal(screen.saved(), undefined);
  screen.action("保存记录").props.onPress();
  await Promise.resolve();
  assert.equal(screen.saved().amount, 135);
});

test("editor back dismisses bottle picker before the unsaved-draft alert", () => {
  const screen = fixture("EntryEditor");
  screen.byLabel("实际喝奶量").props.onChangeText("137");
  screen.render();
  screen.byLabel("滑动选择奶量").props.onPress();
  screen.render();
  const escape = screen.nodes().find((node) => node.type === "Modal")
    .props.onRequestClose;
  escape();
  escape();
  assert.equal(screen.closed(), 0);
  assert.equal(screen.alerts.length, 0);
  screen.render();
  assert.equal(screen.milkPicker(), undefined);
  assert.equal(screen.byLabel("实际喝奶量").props.value, "137");
  escape();
  assert.equal(screen.alerts.length, 1);
});

test("editor waits for bottle capacity hydration and retries failures without blocking manual amounts", () => {
  let retries = 0;
  const screen = fixture("EntryEditor", "ios", 1, {
    bottleCapacity: 250,
    bottleCapacityReady: false,
    bottleCapacityLoadFailed: false,
    onRetryBottleCapacity: () => retries++,
  });
  for (const failed of [false, true]) {
    screen.props.bottleCapacityLoadFailed = failed;
    screen.render();
    const choose = screen.byLabel("滑动选择奶量");
    assert.equal(choose.props.disabled, true);
    assert.equal(choose.props.accessibilityState.disabled, true);
    choose.props.onPress();
    screen.render();
    assert.equal(screen.milkPicker(), undefined);
    assert.equal(screen.byLabel("实际喝奶量").props.editable, true);
    screen.byLabel("实际喝奶量").props.onChangeText("135.5");
    screen.render();
    assert.equal(screen.byLabel("实际喝奶量").props.value, "135.5");
    assert.equal(screen.saved(), undefined);
    if (failed) {
      assert.match(screen.text(), /无法读取奶瓶容量，请重试。/);
      screen.action("重新读取").props.onPress();
      assert.equal(retries, 1);
    } else {
      assert.match(screen.text(), /正在读取奶瓶容量…/);
      assert.equal(screen.action("重新读取"), undefined);
      assert.equal(retries, 0);
    }
  }
  screen.props.bottleCapacity = 180;
  screen.props.bottleCapacityReady = true;
  screen.props.bottleCapacityLoadFailed = false;
  screen.render();
  assert.equal(screen.byLabel("滑动选择奶量").props.disabled, false);
  assert.equal(screen.action("重新读取"), undefined);
  screen.byLabel("滑动选择奶量").props.onPress();
  screen.render();
  assert.equal(screen.milkPicker().props.bottleCapacity, 180);
  assert.equal(screen.milkPicker().props.initialAmount, 135.5);
  assert.equal(screen.saved(), undefined);
});

test("new feed default respects smaller bottle capacity without changing existing drafts or other entry kinds", () => {
  const screen = fixture("EntryEditor");
  for (const [capacity, expected] of [
    [60, 60],
    [90, 90],
    [250, 120],
    [330, 120],
    [undefined, 120],
    [NaN, 120],
    [0, 120],
    [2001, 120],
  ]) {
    const entry = screen.newEntry("feed", capacity);
    assert.equal(entry.type, "feed");
    assert.equal(entry.feedKind, "formula");
    assert.equal(entry.amount, expected);
    assert.equal(entry.feedRunning, undefined);
    assert.equal(entry.note, "");
  }
  for (const kind of ["sleep", "diaper", "growth", "milestone"]) {
    const entry = screen.newEntry(kind, 60);
    assert.equal(entry.type, kind);
    assert.equal(entry.amount, undefined);
    assert.equal(entry.feedKind, undefined);
    assert.equal(entry.diaperKind, kind === "diaper" ? "wet" : undefined);
    assert.equal(entry.title, kind === "milestone" ? "" : undefined);
  }
  screen.props.bottleCapacity = 60;
  screen.render();
  assert.equal(screen.byLabel("实际喝奶量").props.value, "120");
  screen.byLabel("实际喝奶量").props.onChangeText("137.5");
  screen.props.bottleCapacity = 90;
  screen.render();
  screen.byLabel("滑动选择奶量").props.onPress();
  screen.render();
  assert.equal(screen.milkPicker().props.initialAmount, 137.5);
  assert.equal(screen.milkPicker().props.bottleCapacity, 90);
  assert.equal(screen.saved(), undefined);
});

test("finish-feed bottle picker cancel keeps timing and confirm changes only the amount", async () => {
  let cancellations = 0;
  const screen = fixture("FinishFeedDialog", "ios", 1, {
    onCancel: () => cancellations++,
  });
  screen.action("滑动选择奶量").props.onPress();
  screen.render();
  assert.equal(screen.milkPicker().props.initialAmount, 120);
  assert.equal(screen.action("确认并保存"), undefined);
  assert.equal(
    screen.nodes().filter((node) => node.type === "Modal").length,
    1,
  );
  screen
    .nodes()
    .find((node) => node.type === "Modal")
    .props.onRequestClose();
  screen.render();
  assert.equal(screen.milkPicker(), undefined);
  assert.equal(cancellations, 0);
  assert.equal(screen.saved(), undefined);
  screen.action("滑动选择奶量").props.onPress();
  screen.render();
  screen.milkPicker().props.onConfirm(135);
  screen.render();
  assert.match(screen.text(), /实际奶量：135 mL/);
  assert.equal(screen.saved(), undefined);
  screen.action("确认并保存").props.onPress();
  await Promise.resolve();
  assert.equal(screen.saved(), 135);
  assert.equal(cancellations, 0);
});

test("finish-feed waits for bottle capacity hydration and retry before opening the picker", () => {
  let retries = 0;
  const screen = fixture("FinishFeedDialog", "ios", 1, {
    bottleCapacity: 250,
    bottleCapacityReady: false,
    bottleCapacityLoadFailed: false,
    onRetryBottleCapacity: () => retries++,
  });
  for (const failed of [false, true]) {
    screen.props.bottleCapacityLoadFailed = failed;
    screen.render();
    const choose = screen.action("滑动选择奶量");
    assert.equal(choose.props.disabled, true);
    choose.props.onPress();
    screen.render();
    assert.equal(screen.milkPicker(), undefined);
    assert.equal(screen.action("确认并保存").props.disabled, false);
    assert.equal(screen.action("取消，继续喂养").props.disabled, false);
    assert.match(screen.text(), /实际奶量：120 mL/);
    assert.equal(screen.saved(), undefined);
    if (failed) {
      assert.match(screen.text(), /无法读取奶瓶容量，请重试。/);
      screen.action("重新读取").props.onPress();
      assert.equal(retries, 1);
    } else {
      assert.match(screen.text(), /正在读取奶瓶容量…/);
      assert.equal(screen.action("重新读取"), undefined);
      assert.equal(retries, 0);
    }
  }
  screen.props.bottleCapacity = 180;
  screen.props.bottleCapacityReady = true;
  screen.props.bottleCapacityLoadFailed = false;
  screen.render();
  assert.equal(screen.action("滑动选择奶量").props.disabled, false);
  assert.equal(screen.action("重新读取"), undefined);
  screen.action("滑动选择奶量").props.onPress();
  screen.render();
  assert.equal(screen.milkPicker().props.bottleCapacity, 180);
  assert.equal(screen.milkPicker().props.initialAmount, 120);
  assert.equal(screen.saved(), undefined);
});

test("finish feed separates continue, save and destructive discard with confirmation", async () => {
  let discarded = 0,
    cancelled = 0;
  const screen = fixture("FinishFeedDialog", "ios", 1, {
    onDiscard: async () => {
      discarded++;
    },
    onCancel: () => {
      cancelled++;
    },
    sharedMode: true,
  });
  const discard = screen.action("放弃记录");
  assert.equal(discard.props.accessibilityRole, "button");
  assert.ok(discard.props.style({ pressed: false }).minHeight >= 44);
  discard.props.onPress();
  discard.props.onPress();
  assert.equal(screen.alerts.length, 1, "repeated taps show one confirmation");
  assert.equal(discarded, 0);
  const alert = screen.alerts[0];
  assert.equal(alert.title, "放弃本次喂养？");
  assert.match(alert.detail, /删除.*无法撤销/);
  assert.match(alert.detail, /联网后同步/);
  assert.deepEqual(
    Array.from(alert.buttons, ({ text, style }) => ({ text, style })),
    [
      { text: "保留记录", style: "cancel" },
      { text: "放弃记录", style: "destructive" },
    ],
  );
  screen.action("确认并保存").props.onPress();
  screen.action("取消，继续喂养").props.onPress();
  assert.equal(screen.saved(), undefined);
  assert.equal(cancelled, 0);
  alert.buttons[0].onPress();
  alert.buttons[1].onPress();
  assert.equal(discarded, 0, "stale confirm after Keep cannot discard");
  screen.action("取消，继续喂养").props.onPress();
  assert.equal(cancelled, 1);
  assert.equal(screen.saved(), undefined);
  assert.equal(discarded, 0);
});

test("discard persistence locks competing actions and double confirmation submits once", async () => {
  let discarded = 0,
    cancelled = 0,
    resolve;
  const pending = new Promise((done) => {
    resolve = done;
  });
  const screen = fixture("FinishFeedDialog", "ios", 1, {
    onDiscard: () => {
      discarded++;
      return pending;
    },
    onCancel: () => {
      cancelled++;
    },
  });
  const oldDiscard = screen.action("放弃记录");
  const oldSave = screen.action("确认并保存");
  screen.action("放弃记录").props.onPress();
  const confirm = screen.alerts[0].buttons[1].onPress;
  confirm();
  confirm();
  screen.render();
  assert.equal(discarded, 1);
  assert.equal(
    screen.action("正在放弃记录").props.accessibilityState.busy,
    true,
  );
  assert.equal(screen.action("确认并保存").props.disabled, true);
  assert.equal(screen.action("取消，继续喂养").props.disabled, true);
  oldDiscard.props.onPress();
  oldSave.props.onPress();
  screen
    .nodes()
    .find((node) => node.type === "Modal")
    .props.onRequestClose();
  assert.equal(screen.alerts.length, 1);
  assert.equal(cancelled, 0);
  assert.equal(screen.saved(), undefined);
  resolve();
  await pending;
  await Promise.resolve();
  oldDiscard.props.onPress();
  assert.equal(discarded, 1);
  assert.equal(screen.alerts.length, 1);
});

test("failed discard remains open and retryable without saving a completed feed", async () => {
  let discarded = 0,
    cancelled = 0;
  const screen = fixture("FinishFeedDialog", "ios", 1, {
    onDiscard: async () => {
      discarded++;
      throw new Error("disk full");
    },
    onCancel: () => {
      cancelled++;
    },
  });
  screen.action("放弃记录").props.onPress();
  screen.alerts[0].buttons[1].onPress();
  await new Promise(setImmediate);
  screen.render();
  assert.match(screen.text(), /无法放弃记录/);
  assert.equal(cancelled, 0);
  assert.equal(screen.saved(), undefined);
  assert.equal(screen.action("放弃记录").props.disabled, false);
  screen.action("放弃记录").props.onPress();
  screen.alerts[1].buttons[1].onPress();
  await new Promise(setImmediate);
  screen.render();
  assert.equal(discarded, 2);
  screen.action("取消，继续喂养").props.onPress();
  assert.equal(cancelled, 1);
});

test("discard is permission-gated, works for breastfeeding and rejects unmounted confirmation", async () => {
  assert.equal(fixture("FinishFeedDialog").action("放弃记录"), undefined);
  let discarded = 0;
  const screen = fixture("FinishFeedDialog", "ios", 2, {
    entry: {
      id: "breast",
      type: "feed",
      feedKind: "breast-left",
      feedRunning: true,
      start: "2026-09-18T00:00:00Z",
      note: "",
    },
    onDiscard: async () => {
      discarded++;
    },
  });
  assert.equal(screen.action("滑动选择奶量"), undefined);
  screen.replayEffects();
  screen.action("放弃记录").props.onPress();
  assert.equal(
    screen.alerts.length,
    1,
    "Strict Mode effect replay keeps actions usable",
  );
  assert.doesNotMatch(screen.alerts[0].detail, /家庭/);
  screen.unmount();
  screen.alerts[0].buttons[1].onPress();
  await Promise.resolve();
  assert.equal(discarded, 0);
  assert.equal(screen.saved(), undefined);
});

test("Settings native birth date applies only on Done and respects existing date bounds", () => {
  const screen = fixture("NativeDateTimeField");
  screen.byLabel("出生日期 · 可暂不填写").props.onPress();
  screen.render();
  assert.equal(screen.picker().props.mode, "date");
  assert.equal(screen.picker().props.minimumDate.getFullYear(), 1900);
  screen.picker().props.onChange({ type: "set" }, new Date(2026, 9, 1));
  screen.render();
  assert.deepEqual(screen.changed, []);
  assert.equal(screen.picker().props.value.getMonth(), 8);
  screen.action("取消").props.onPress();
  screen.render();
  assert.deepEqual(screen.changed, []);
  screen.byLabel("出生日期 · 可暂不填写").props.onPress();
  screen.render();
  screen.picker().props.onChange({ type: "set" }, new Date(2026, 7, 10));
  screen.render();
  screen.action("完成").props.onPress();
  screen.render();
  assert.deepEqual(screen.changed, ["2026-08-10"]);
  assert.equal(screen.saved(), undefined);
});

test("optional birth date can remain blank and read-only controls cannot alter it", () => {
  const screen = fixture("NativeDateTimeField");
  screen.byLabel("出生日期 · 可暂不填写 · 暂不填写").props.onPress();
  assert.deepEqual(screen.changed, [""]);
  screen.props.editable = false;
  screen.render();
  screen.byLabel("出生日期 · 可暂不填写").props.onPress();
  screen.byLabel("出生日期 · 可暂不填写 · 暂不填写").props.onPress();
  screen.render();
  assert.equal(screen.picker(), undefined);
  assert.deepEqual(screen.changed, [""]);
});

test("daily reminder uses a clock-only reference with no current-time upper bound", () => {
  const screen = fixture("NativeDateTimeField", "ios", 1, {
    label: "每天当地时间 · HH:mm",
    mode: "time",
    value: "02:30",
    optional: false,
    minimumDate: undefined,
    maximumDate: undefined,
  });
  screen.byLabel("每天当地时间 · HH:mm").props.onPress();
  screen.render();
  assert.equal(screen.picker().props.value.getFullYear(), 2000);
  assert.equal(screen.picker().props.value.getHours(), 2);
  assert.equal(screen.picker().props.maximumDate, undefined);
  screen
    .picker()
    .props.onChange({ type: "set" }, new Date(2000, 0, 15, 23, 45));
  screen.render();
  screen.action("完成").props.onPress();
  assert.deepEqual(screen.changed, ["23:45"]);
});

test("Settings Android dismiss does not apply, stale selection cannot bypass read-only changes", () => {
  const screen = fixture("NativeDateTimeField", "android");
  screen.byLabel("出生日期 · 可暂不填写").props.onPress();
  screen.render();
  const dismissed = screen.picker().props.onChange;
  dismissed({ type: "dismissed" }, new Date(2026, 7, 1));
  screen.render();
  assert.deepEqual(screen.changed, []);
  screen.byLabel("出生日期 · 可暂不填写").props.onPress();
  screen.render();
  dismissed({ type: "set" }, new Date(2026, 6, 3));
  assert.deepEqual(screen.changed, []);
  const current = screen.picker().props.onChange;
  screen.props.editable = false;
  screen.render();
  current({ type: "set" }, new Date(2026, 6, 3));
  assert.deepEqual(screen.changed, []);
});

test("Settings web retains the existing labelled validated text input", () => {
  const screen = fixture("NativeDateTimeField", "web");
  const field = screen.nodes().find((node) => node.type === "Field");
  assert.equal(field.props.label, "出生日期 · 可暂不填写");
  assert.equal(field.props.maxLength, 10);
  field.props.onChange("2026-07-10");
  assert.deepEqual(screen.changed, ["2026-07-10"]);
  assert.equal(screen.picker(), undefined);
});

function milkFixture(
  initialAmount = 120,
  platform = "ios",
  bottleCapacity = 250,
) {
  const confirmed = [];
  let canceled = 0;
  const screen = fixture("MilkAmountPicker", platform, 1, {
    initialAmount,
    bottleCapacity,
    onConfirm: (value) => confirmed.push(value),
    onCancel: () => canceled++,
  });
  return {
    ...screen,
    confirmed,
    canceled: () => canceled,
    rail: (side) => screen.byId(`milk-amount-slider-${side}`).props,
    input: () => screen.byId("milk-amount-input").props,
    slider: () => screen.byId("milk-amount-slider").props,
    scroll: () =>
      screen.nodes().find((node) => node.type === "ScrollView").props,
    assertShared(value) {
      screen.render();
      assert.equal(screen.byId("milk-amount-input").props.value, String(value));
      assert.equal(
        screen.byId("milk-amount-slider").props.accessibilityValue.now,
        value,
      );
      const left = screen.byId("milk-amount-thumb-left").props;
      const right = screen.byId("milk-amount-thumb-right").props;
      assert.equal(left.y, right.y, "both thumbs share the same level");
      const milk = screen
        .nodes()
        .find((node) => node.type === "SvgRect" && node.props.x === 90);
      assert.equal(
        left.y + 30,
        milk.props.y,
        "both thumbs align with the liquid",
      );
      assert.deepEqual(confirmed, [], "dragging does not confirm or persist");
    },
  };
}

const finger = (identifier, pageY) => ({ identifier, pageY });
function touch(point, touches = [point], changedTouches = [point]) {
  return { nativeEvent: { ...point, touches, changedTouches } };
}

test("either milk rail updates one amount and both thumbs with upward and downward drag", () => {
  const screen = milkFixture();
  for (const [side, start, finish, expected] of [
    ["left", 250, 200, 185],
    ["right", 200, 250, 120],
  ]) {
    assert.equal(
      screen.rail(side).onStartShouldSetResponder(touch(finger("a", start))),
      true,
    );
    screen.rail(side).onResponderGrant(touch(finger("a", start)));
    screen.render();
    assert.equal(screen.scroll().scrollEnabled, false);
    screen.rail(side).onResponderMove(touch(finger("a", finish)));
    screen.assertShared(expected);
    screen.rail(side).onResponderEnd(touch(finger("a", finish), []));
    screen.render();
    assert.equal(screen.scroll().scrollEnabled, true);
  }
  screen.action("确定奶量").props.onPress();
  screen.action("确定奶量").props.onPress();
  assert.deepEqual(screen.confirmed, [120], "confirmation is one-shot");
});

test("milk rails retain the first finger until it ends and ignore a second finger release", () => {
  const screen = milkFixture();
  const a = finger("a", 250),
    b = finger("b", 80);
  screen.rail("left").onResponderGrant(touch(a));
  screen.render();
  assert.equal(
    screen.rail("right").onStartShouldSetResponder(touch(b, [a, b])),
    false,
  );
  screen.rail("right").onResponderGrant(touch(b, [a, b]));
  screen
    .rail("right")
    .onResponderMove(touch(finger("b", 10), [a, finger("b", 10)]));
  screen.rail("left").onResponderEnd(touch(b, [a]));
  screen.assertShared(120);
  assert.equal(
    screen.scroll().scrollEnabled,
    false,
    "unrelated release does not end active drag",
  );
  screen.rail("left").onResponderMove(touch(b, [finger("a", 200), b]));
  screen.assertShared(185);
  screen.rail("left").onResponderEnd(touch(finger("a", 200), [b]));
  screen.render();
  assert.equal(screen.scroll().scrollEnabled, true);
  screen.rail("right").onResponderMove(touch(finger("b", 10)));
  screen.assertShared(185);
});

test("milk rail termination restores scrolling and cancel rejects stale drag and step callbacks", () => {
  const screen = milkFixture();
  screen.rail("right").onResponderGrant(touch(finger("a", 250)));
  screen.rail("right").onResponderMove(touch(finger("a", 200)));
  screen.rail("right").onResponderTerminate();
  screen.assertShared(185);
  assert.equal(screen.scroll().scrollEnabled, true);
  assert.equal(
    screen.rail("left").onMoveShouldSetResponder(touch(finger("b", 150))),
    false,
    "a page scroll must not become a milk drag halfway through",
  );
  const staleMove = screen.rail("right").onResponderMove;
  const staleStep = screen.byId("milk-amount-increase").props.onPress;
  screen.byId("milk-amount-cancel").props.onPress();
  staleMove(touch(finger("a", 0)));
  staleStep();
  screen.byId("milk-amount-cancel").props.onPress();
  screen.assertShared(185);
  assert.equal(screen.canceled(), 1);
});

test("milk rails expose one accessible value with exact steps and invalid input blocks both sides", () => {
  const screen = milkFixture(137.5);
  assert.equal(
    screen
      .nodes()
      .filter((node) => node.props.accessibilityRole === "adjustable").length,
    1,
  );
  for (const side of ["left", "right"]) {
    assert.equal(screen.rail(side).accessible, false);
    assert.equal(screen.rail(side).focusable, false);
  }
  screen
    .slider()
    .onAccessibilityAction({ nativeEvent: { actionName: "increment" } });
  screen.assertShared(142.5);
  screen
    .slider()
    .onAccessibilityAction({ nativeEvent: { actionName: "decrement" } });
  screen.assertShared(137.5);
  screen.input().onChangeText("250");
  screen.render();
  screen
    .slider()
    .onAccessibilityAction({ nativeEvent: { actionName: "increment" } });
  screen.assertShared(250);
  screen.input().onChangeText("0");
  screen.render();
  screen
    .slider()
    .onAccessibilityAction({ nativeEvent: { actionName: "decrement" } });
  screen.assertShared(0);
  screen.input().onChangeText("251");
  screen.render();
  for (const side of ["left", "right"]) {
    assert.equal(
      screen.rail(side).onStartShouldSetResponder(touch(finger("a", 200))),
      false,
    );
    screen.rail(side).onResponderGrant(touch(finger("a", 200)));
  }
  assert.equal(screen.action("确定奶量").props.disabled, true);
  screen.action("确定奶量").props.onPress();
  assert.deepEqual(screen.confirmed, []);
});

test("milk rail responsive geometry keeps both touch zones outside ticks and uses measured height", () => {
  const screen = milkFixture();
  screen.slider().onLayout({ nativeEvent: { layout: { width: 280 } } });
  screen.render();
  assert.equal(screen.slider().style.height, 300);
  for (const side of ["left", "right"]) {
    const style = screen.rail(side).style;
    assert.ok((parseFloat(style.width) * 280) / 100 >= 44);
    assert.equal(style[side], 0);
    assert.ok(
      parseFloat(style.width) < (90 / 336) * 100,
      "zones do not overlap the bottle/ticks",
    );
  }
  screen.rail("right").onResponderGrant(touch(finger("a", 250)));
  screen.rail("right").onResponderMove(touch(finger("a", 225)));
  screen.assertShared(160);
  screen.rail("right").onResponderRelease(touch(finger("a", 225), []));
  screen.render();
  assert.equal(screen.scroll().scrollEnabled, true);
});

test("milk amount readout preserves every digit after repeated slider updates and editing", () => {
  const screen = milkFixture();
  assert.equal(screen.input().style.width, "100%");
  assert.equal(screen.input().style.maxWidth, undefined);
  const readout = screen.byId("milk-amount-display");
  const overlay = screen
    .nodes()
    .find((node) => node.props.children?.includes(readout));
  assert.equal(overlay.props.pointerEvents, "none");
  assert.equal(overlay.props.accessible, false);
  assert.equal(overlay.props.accessibilityElementsHidden, true);
  assert.equal(overlay.props.importantForAccessibility, "no-hide-descendants");
  for (const value of [120, 125, 250, 5, 135.5, 120]) {
    screen.input().onFocus();
    screen.render();
    assert.equal(screen.byId("milk-amount-display"), undefined);
    screen.input().onChangeText(String(value));
    screen.input().onBlur();
    screen.render();
    const display = screen.byId("milk-amount-display").props;
    assert.equal(display.children.join(""), String(value));
    assert.equal(display.adjustsFontSizeToFit, true);
    assert.equal(display.numberOfLines, 1);
    assert.ok(display.style.lineHeight >= display.style.fontSize);
    screen.rail("left").onResponderGrant(touch(finger("a", 200)));
    screen.rail("left").onResponderMove(touch(finger("a", 190)));
    screen.render();
    assert.equal(
      screen.byId("milk-amount-display").props.children.join(""),
      screen.input().value,
    );
    screen.rail("left").onResponderRelease(touch(finger("a", 190), []));
    screen.render();
  }
  assert.deepEqual(screen.confirmed, []);
});

test("bottle picker ceiling stays fixed and preserves an oversized initial decimal", () => {
  for (const [initial, capacity, maximum] of [
    [120, 250, 250],
    [120, 150, 150],
    [300.5, 250, 300.5],
  ]) {
    const screen = milkFixture(initial, "web", capacity);
    assert.equal(screen.slider().accessibilityValue.max, maximum);
    assert.equal(screen.slider()["aria-valuemax"], maximum);
    screen.input().onChangeText(String(maximum + 1));
    screen.render();
    assert.equal(screen.action("确定奶量").props.disabled, true);
    assert.equal(screen.slider().accessibilityValue.max, maximum);
    screen.action("确定奶量").props.onPress();
    assert.deepEqual(screen.confirmed, []);
    screen.input().onChangeText(String(initial));
    screen.render();
    screen.action("确定奶量").props.onPress();
    assert.deepEqual(screen.confirmed, [initial]);
  }
});

test("milk input keeps Dynamic Type within the measured space for every editing digit", () => {
  const screen = milkFixture(123.5);
  for (const [width, expectedScale] of [
    [358, 2.1733333333333333],
    [240, 1.3866666666666667],
  ]) {
    screen.input().onLayout({ nativeEvent: { layout: { width } } });
    screen.render();
    assert.equal(screen.input().allowFontScaling, true);
    assert.equal(screen.input().maxFontSizeMultiplier, expectedScale);
    assert.equal(screen.input().value, "123.5");
    assert.equal(
      screen.byId("milk-amount-display").props.children.join(""),
      "123.5",
    );
    screen.input().onFocus();
    screen.render();
    assert.equal(screen.byId("milk-amount-display"), undefined);
    assert.equal(screen.input().maxFontSizeMultiplier, expectedScale);
    screen.input().onBlur();
    screen.render();
  }
  for (const width of [0, -1, NaN]) {
    screen.input().onLayout({ nativeEvent: { layout: { width } } });
    screen.render();
    assert.equal(screen.input().maxFontSizeMultiplier, 1.3866666666666667);
  }
  assert.deepEqual(screen.confirmed, []);
});

test("milk slider circles and touch regions are enlarged on both sides", () => {
  const screen = milkFixture();
  for (const width of [280, 336]) {
    screen.slider().onLayout({ nativeEvent: { layout: { width } } });
    screen.render();
    for (const side of ["left", "right"]) {
      const thumb = screen.byId(`milk-amount-thumb-${side}`).props;
      assert.equal(thumb.width, 60);
      assert.equal(thumb.height, 60);
      assert.ok((thumb.width * width) / 336 >= 50);
      const area = screen.rail(side).style;
      assert.ok((parseFloat(area.width) * width) / 100 >= 73);
      assert.ok(
        (parseFloat(area.height) * screen.slider().style.height) / 100 >= 216,
      );
    }
  }
});
