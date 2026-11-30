import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
const root = process.cwd();
const tick = () => new Promise((resolve) => setImmediate(resolve));
function view(overrides = {}) {
  const values = [],
    refs = [],
    calls = [];
  let cursor = 0,
    nodes = [];
  const props = {
    records: [],
    enabled: false,
    notificationError: null,
    canEdit: () => true,
    onEnable: async (enabled) => calls.push(["enable", enabled]),
    onSave: async (record, version) => calls.push(["save", record, version]),
    onDelete: async (id, version) => calls.push(["delete", id, version]),
    ...overrides,
  };
  const react = {
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
    useContext: () => ({ muted: "#567", line: "#abc" }),
    useEffect: () => {},
    useRef: (initial) => {
      const i = cursor++;
      return (refs[i] ??= { current: initial });
    },
    useState: (initial) => {
      const i = cursor++;
      if (!(i in values))
        values[i] = typeof initial === "function" ? initial() : initial;
      return [
        values[i],
        (value) => {
          values[i] = typeof value === "function" ? value(values[i]) : value;
        },
      ];
    },
  };
  const cache = new Map();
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
      Set,
      Map,
      require(name) {
        if (name === "../NativeDateTimeField") return "Field";
        if (name === "react") return react;
        if (name === "react-native")
          return {
            View: "View",
            Switch: "Switch",
            Pressable: "Pressable",
            Platform: { OS: "ios" },
          };
        if (name === "react-native-svg")
          return { __esModule: true, default: "Svg", Path: "Path" };
        if (name === "expo-crypto") return { randomUUID: () => "new-reminder" };
        if (name === "../ui" || name === "./ui")
          return {
            Theme: {},
            ...Object.fromEntries(
              ["T", "Button", "Field", "Chips", "Card"].map((v) => [v, v]),
            ),
            row: {},
          };
        if (name === "../i18n")
          return {
            localize: (_zh, en) => en,
            useI18n: () => ({
              locale: "en",
              formattingLocale: "en-US",
              localize: (_zh, en) => en,
            }),
          };
        const base = path.resolve(path.dirname(filename), name);
        return load([base + ".ts", base + ".tsx"].find(fs.existsSync));
      },
    });
    cache.set(filename, module.exports);
    return module.exports;
  }
  const Screen = load(
    path.join(root, "src/family/SharedReminders.tsx"),
  ).default;
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (typeof node.type === "function") return walk(node.type(node.props));
    nodes.push(node);
    walk(node.props.children);
  }
  const render = () => {
    cursor = 0;
    nodes = [];
    walk(Screen(props));
  };
  render();
  return {
    calls,
    render,
    nodes: () => nodes,
    button: (label) =>
      nodes.find(
        (n) =>
          (n.type === "Button" && n.props.label === label) ||
          (n.type === "Pressable" && n.props.accessibilityLabel === label),
      ),
    field: (label) =>
      nodes.find((n) => n.type === "Field" && n.props.label === label),
  };
}
test("shared reminder draft does not save or enable device delivery until explicit action", async () => {
  const screen = view();
  assert.equal(screen.field("Title"), undefined);
  assert.equal(
    screen.button("Add new reminder").props.accessibilityState.expanded,
    false,
  );
  screen.button("Add new reminder").props.onPress();
  screen.render();
  screen.field("Title").props.onChange("Bottle reminder");
  screen.field("Minutes").props.onChange("20");
  screen.render();
  assert.equal(screen.calls.length, 0);
  await screen.button("Save reminder").props.onPress();
  await tick();
  screen.render();
  assert.equal(screen.calls.length, 1);
  assert.equal(screen.calls[0][0], "save");
  assert.equal(screen.calls[0][1].settings.minutes, 20);
  assert.equal(screen.calls[0][1].settings.title, "Bottle reminder");
  assert.ok(Date.parse(screen.calls[0][1].onceAt) > Date.now());
  assert.equal(screen.field("Title"), undefined);
  assert.ok(screen.button("Add new reminder"));
  await screen.button("Enable on this phone").props.onPress();
  await tick();
  assert.equal(screen.calls[1][0], "enable");
});
test("shared reminder delete is permission gated and needs confirmation", async () => {
  const record = {
    id: "r1",
    kind: "reminder",
    settings: {
      kind: "feed",
      mode: "daily",
      title: "Feed",
      minutes: 120,
      dailyTime: "09:00",
      silent: true,
    },
  };
  const props = {
    records: [
      { record, version: "v1", recordedBy: "other", lastEditedBy: "other" },
    ],
  };
  const denied = view({ ...props, canEdit: () => false });
  assert.equal(
    denied.button("Delete family reminder: Feed")?.props.disabled,
    true,
  );
  assert.equal(
    denied.button("Delete family reminder: Feed")?.props.onPress,
    undefined,
  );
  const screen = view(props);
  assert.equal(
    screen.button("Delete family reminder: Feed").props.children[0].type,
    "Svg",
  );
  screen.button("Delete family reminder: Feed").props.onPress();
  screen.render();
  assert.equal(screen.calls.length, 0);
  await screen.button("Confirm delete").props.onPress();
  await tick();
  assert.deepEqual(screen.calls, [["delete", "r1", "v1"]]);
});

test("shared reminder delete is independently gated from editing", async () => {
  const record = {
    id: "r1",
    kind: "reminder",
    settings: {
      kind: "feed",
      mode: "daily",
      title: "Feed",
      minutes: 120,
      dailyTime: "09:00",
      silent: true,
    },
  };
  const screen = view({
    records: [
      { record, version: "v1", recordedBy: "other", lastEditedBy: "other" },
    ],
    canEdit: () => false,
    canDelete: () => true,
  });
  assert.equal(
    screen.button("Edit family reminder: Feed").props.disabled,
    true,
  );
  assert.equal(
    screen.button("Delete family reminder: Feed").props.disabled,
    false,
  );
  screen.button("Delete family reminder: Feed").props.onPress();
  screen.render();
  assert.deepEqual(screen.calls, []);
  await screen.button("Confirm delete").props.onPress();
  await tick();
  assert.deepEqual(screen.calls, [["delete", "r1", "v1"]]);
});

test("current status and existing reminders lead; the new form stays collapsed and preserves its draft", () => {
  const record = {
    id: "r1",
    kind: "reminder",
    settings: {
      kind: "feed",
      mode: "daily",
      title: "Morning milk",
      minutes: 120,
      dailyTime: "09:00",
      silent: true,
    },
  };
  const screen = view({
    records: [{ record, version: "v1" }],
    enabled: true,
  });
  const nodes = screen.nodes();
  const textIndex = (value) =>
    nodes.findIndex(
      (node) => node.type === "T" && node.props.children.includes(value),
    );
  assert.ok(textIndex("Current status") >= 0);
  assert.ok(
    textIndex("Reminder setting on this phone: On") >
      textIndex("Current status"),
  );
  assert.ok(textIndex("Morning milk") > textIndex("Family reminders"));
  assert.ok(
    nodes.findIndex(
      (node) =>
        node.type === "Pressable" &&
        node.props.accessibilityLabel === "Add new reminder",
    ) > textIndex("Morning milk"),
  );
  assert.equal(screen.field("Title"), undefined);

  screen.button("Add new reminder").props.onPress();
  screen.render();
  screen.field("Title").props.onChange("Evening milk");
  screen.render();
  screen.button("Hide new reminder").props.onPress();
  screen.render();
  assert.equal(screen.field("Title"), undefined);
  screen.button("Add new reminder").props.onPress();
  screen.render();
  assert.equal(screen.field("Title").props.value, "Evening milk");

  screen.button("Edit family reminder: Morning milk").props.onPress();
  screen.render();
  assert.equal(screen.field("Title").props.value, "Morning milk");
  assert.equal(screen.button("Add new reminder"), undefined);
  screen.button("Cancel edit").props.onPress();
  screen.render();
  assert.equal(screen.field("Title").props.value, "Evening milk");
});

test("failed save keeps the new reminder form open and shows an error", async () => {
  const screen = view({
    onSave: async () => {
      throw new Error("request_failed");
    },
  });
  screen.button("Add new reminder").props.onPress();
  screen.render();
  screen.field("Title").props.onChange("Bottle reminder");
  screen.render();
  await screen.button("Save reminder").props.onPress();
  await tick();
  screen.render();
  assert.equal(screen.field("Title").props.value, "Bottle reminder");
  assert.ok(screen.button("Hide new reminder"));
  assert.ok(
    screen
      .nodes()
      .some(
        (node) => node.type === "T" && node.props.accessibilityRole === "alert",
      ),
  );
});

test("failed phone delivery change stays visible with the form collapsed", async () => {
  const screen = view({
    onEnable: async () => {
      throw new Error("request_failed");
    },
  });
  await screen.button("Enable on this phone").props.onPress();
  await tick();
  screen.render();
  assert.equal(screen.field("Title"), undefined);
  assert.ok(
    screen
      .nodes()
      .some(
        (node) => node.type === "T" && node.props.accessibilityRole === "alert",
      ),
  );
});

test("daily reminders save when the now-hidden once interval is empty or invalid", async () => {
  for (const minutes of ["", "0", "10081", "not-a-number"]) {
    const screen = view();
    screen.button("Add new reminder").props.onPress();
    screen.render();
    screen.field("Minutes").props.onChange(minutes);
    screen.render();
    screen
      .nodes()
      .find(
        (node) =>
          node.type === "Chips" &&
          node.props.options.some((option) => option.value === "daily"),
      )
      .props.onChange("daily");
    screen.render();
    assert.equal(screen.field("Minutes"), undefined);
    screen.field("Daily time · HH:mm").props.onChange("21:30");
    screen.render();
    await screen.button("Save reminder").props.onPress();
    await tick();
    assert.equal(
      screen.calls.length,
      1,
      `daily save blocked by hidden interval ${JSON.stringify(minutes)}`,
    );
    assert.equal(screen.calls[0][0], "save");
    assert.equal(screen.calls[0][1].settings.mode, "daily");
    assert.equal(screen.calls[0][1].settings.dailyTime, "21:30");
    assert.equal(screen.calls[0][1].settings.minutes, 120);
    assert.equal(screen.calls[0][1].onceAt, undefined);
  }
});
