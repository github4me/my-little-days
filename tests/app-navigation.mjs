import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import "./growth-history.mjs";

// Test route and control wiring, not native VoiceOver or Large Content Viewer.
function fixture(platform = "ios", tab = "today") {
  const announcements = [];
  const selections = [];
  const ref = {};
  let focusedInput = null;
  const react = {
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
    useRef: (value) => {
      if (!("current" in ref)) ref.current = value;
      return ref;
    },
    useEffect: (effect) => effect(),
  };
  const native = {
    Platform: { OS: platform },
    AccessibilityInfo: {
      announceForAccessibility: (title) => announcements.push(title),
    },
    TextInput: { State: { currentlyFocusedInput: () => focusedInput } },
    Pressable: "Pressable",
    View: "View",
  };
  const module = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/AppNavigation.tsx", "utf8"), {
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
      require(name) {
        if (name === "react") return react;
        if (name === "react-native") return native;
        if (name === "react-native-svg")
          return { default: "Svg", Path: "Path" };
        if (name === "./ui") return { T: "T" };
        if (name === "./i18n") return { t: (value) => `localized:${value}` };
        throw new Error(name);
      },
    },
  );
  const api = module.exports;
  const nodes = [];
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    nodes.push(node);
    walk(node.props.children);
  }
  walk(
    api.AppTabBar({
      tab,
      colors: { primary: "blue", muted: "gray" },
      onSelect: (value) => selections.push(value),
    }),
  );
  return {
    announce: api.useNavigationAnnouncement,
    announcements,
    selections,
    controls: nodes.filter((node) => node.type === "Pressable"),
    labels: nodes.filter((node) => node.type === "T"),
    setFocusedInput: (input) => {
      focusedInput = input;
    },
  };
}

test("native route announcement ignores initial load and same-page updates", () => {
  const f = fixture();
  f.announce("today", "Today", false);
  f.announce("today", "Today", false);
  assert.deepEqual(f.announcements, []);
  f.announce("records", "Records", false);
  f.announce("records", "Records", false);
  assert.deepEqual(f.announcements, ["Records"]);
});

test("navigation never interrupts an active sheet or field, including delayed closing", () => {
  const f = fixture();
  f.announce("today", "Today", false);
  f.announce("settings/main", "More", true);
  f.announce("settings/main", "More", false);
  assert.deepEqual(f.announcements, []);
  f.setFocusedInput({});
  f.announce("settings/family", "Family sharing", false);
  f.setFocusedInput(null);
  f.announce("settings/family", "Family sharing", false);
  assert.deepEqual(f.announcements, []);
  f.announce("settings/main", "More", false);
  assert.deepEqual(f.announcements, ["More"]);
});

test("all five tabs retain labels, selected states, comfortable targets and iOS large content titles", () => {
  const f = fixture();
  assert.equal(f.controls.length, 5);
  assert.deepEqual(
    f.controls.map((control) => control.props.nativeID),
    ["tab-today", "tab-records", "tab-play", "tab-growth", "tab-settings"],
  );
  assert.deepEqual(
    f.controls.map((node) => node.props.accessibilityState.selected),
    [true, false, false, false, false],
  );
  for (const control of f.controls) {
    assert.equal(control.props.accessibilityRole, "tab");
    assert.equal(control.props.accessibilityShowsLargeContentViewer, true);
    assert.equal(
      control.props.accessibilityLargeContentTitle,
      control.props.accessibilityLabel,
    );
    assert.ok(control.props.style({ pressed: false }).minHeight >= 44);
  }
  assert.ok(
    f.labels.every((label) => label.props.maxFontSizeMultiplier === 1.3),
  );
});

test("Records precedes Care without changing tab destinations", () => {
  const keys = ["today", "records", "play", "growth", "settings"];
  for (const platform of ["ios", "android", "web"]) {
    for (const active of ["records", "play"]) {
      const f = fixture(platform, active);
      assert.deepEqual(
        f.controls.map((control) => control.props.nativeID),
        keys.map((key) => `tab-${key}`),
      );
      assert.deepEqual(
        f.controls.map((control) => control.props.accessibilityLabel),
        ["今天", "记录", "照护", "成长", "我的"].map(
          (label) => `localized:${label}`,
        ),
      );
      assert.deepEqual(
        f.controls.map((control) => control.props.accessibilityState.selected),
        keys.map((key) => key === active),
      );
      assert.equal(
        f.controls[1].props.children[0].props.children[0].props.d,
        "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
      );
      assert.equal(
        f.controls[2].props.children[0].props.children[0].props.d,
        "M12 20S3 14.8 3 8.5C3 3.7 9 2.7 12 7c3-4.3 9-3.3 9 1.5C21 14.8 12 20 12 20Z",
      );
      f.controls.forEach((control) => control.props.onPress());
      assert.deepEqual(f.selections, keys);
    }
  }
});

test("web uses roving keyboard focus; Android and web labels are not capped", () => {
  const f = fixture("web");
  const focused = [];
  const controls = f.controls.map((_, index) => ({
    focus: () => focused.push(index),
  }));
  let prevented = 0;
  const event = (key) => ({
    key,
    preventDefault: () => prevented++,
    currentTarget: { closest: () => ({ querySelectorAll: () => controls }) },
  });
  assert.deepEqual(
    f.controls.map((node) => node.props.tabIndex),
    [0, -1, -1, -1, -1],
  );
  f.controls[0].props.onKeyDown(event("ArrowLeft"));
  f.controls[0].props.onKeyDown(event("ArrowRight"));
  f.controls[1].props.onKeyDown(event("ArrowRight"));
  f.controls[2].props.onKeyDown(event("ArrowLeft"));
  f.controls[2].props.onKeyDown(event("Home"));
  f.controls[2].props.onKeyDown(event("End"));
  f.controls[2].props.onKeyDown(event("x"));
  assert.deepEqual(f.selections, [
    "settings",
    "records",
    "play",
    "records",
    "today",
    "settings",
  ]);
  assert.deepEqual(focused, [4, 1, 2, 1, 0, 4]);
  assert.equal(prevented, 6);
  f.announce("today", "Today", false);
  f.announce("records", "Records", false);
  assert.deepEqual(f.announcements, []);
  assert.ok(
    f.labels.every((label) => label.props.maxFontSizeMultiplier === undefined),
  );
  assert.ok(
    fixture("android").labels.every(
      (label) => label.props.maxFontSizeMultiplier === undefined,
    ),
  );
});

test("More composes account and deletion as separate sibling slots using the same controller", () => {
  // Composition boundary only; rendered family-card behavior is covered by the
  // family UI/browser suites. Do not import the live App or its storage/API.
  const source = (filename) =>
    ts.createSourceFile(
      filename,
      fs.readFileSync(filename, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
  const settings = source("src/Settings.tsx");
  const declaration = settings.statements.find(
    (node) => ts.isFunctionDeclaration(node) && node.name?.text === "Settings",
  );
  const result = declaration.body.statements.findLast(
    ts.isReturnStatement,
  ).expression;
  const root = ts.isParenthesizedExpression(result)
    ? result.expression
    : result;
  assert(ts.isJsxElement(root));
  const children = root.children.filter(
    (node) => !ts.isJsxText(node) || node.text.trim(),
  );
  const slot = (name) =>
    children.findIndex(
      (node) =>
        ts.isJsxExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === name,
    );
  const accountIndex = slot("accountPanel");
  const deletionIndex = slot("accountDeletionPanel");
  const lastSection = children.findLastIndex(
    (node) =>
      ts.isJsxElement(node) &&
      node.openingElement.tagName.getText(settings) === "SettingsSection",
  );
  assert.ok(accountIndex >= 0);
  assert.ok(deletionIndex > lastSection && deletionIndex > accountIndex);
  assert.equal(
    deletionIndex,
    children.length - 2,
    "Deletion is the final Settings item, before the footer",
  );
  assert.match(
    children.at(-1).getText(settings),
    /No account for offline records/,
  );

  const app = source("App.tsx");
  const elements = [];
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node)) elements.push(node);
    ts.forEachChild(node, visit);
  };
  visit(app);
  const appSettings = elements.find(
    (node) => node.tagName.getText(app) === "Settings",
  );
  const attribute = (element, name) =>
    element.attributes.properties.find(
      (node) => ts.isJsxAttribute(node) && node.name.text === name,
    )?.initializer;
  const account = attribute(appSettings, "accountPanel").expression;
  const deletion = attribute(appSettings, "accountDeletionPanel").expression;
  for (const [panel, section] of [
    [account, "account"],
    [deletion, "deletion"],
  ]) {
    assert(ts.isJsxSelfClosingElement(panel));
    assert.equal(panel.tagName.getText(app), "FamilyScreenView");
    assert.equal(attribute(panel, "section").text, section);
  }
  assert.equal(
    attribute(account, "pilot").expression.getText(app),
    attribute(deletion, "pilot").expression.getText(app),
  );
});

test("Privacy and support is a direct More destination, not an accordion action", () => {
  const settings = fs.readFileSync("src/Settings.tsx", "utf8");
  assert.doesNotMatch(settings, /<SettingsSection title="隐私与支持"/);
  assert.doesNotMatch(settings, /<Button label="隐私与支持"/);
  assert.match(settings, /accessibilityLabel=\{t\("隐私与支持"\)\}/);
  assert.match(settings, /onPress=\{onOpenPrivacy\}/);
});

test("Privacy and support resets scrolling on entry and return", () => {
  const app = ts.createSourceFile(
    "App.tsx",
    fs.readFileSync("App.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const elements = [];
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node)) elements.push(node);
    ts.forEachChild(node, visit);
  };
  visit(app);
  for (const [component, callback, destination] of [
    ["Settings", "onOpenPrivacy", "privacy"],
    ["PrivacySupport", "onBack", "main"],
  ]) {
    const element = elements.find(
      (node) => node.tagName.getText(app) === component,
    );
    const handler = element.attributes.properties
      .find((node) => ts.isJsxAttribute(node) && node.name.text === callback)
      .initializer.expression.getText(app);
    assert.ok(handler.includes(`setSettingsPage("${destination}")`));
    assert.match(
      handler,
      /mainScroll\.current\?\.scrollTo\(\{ y: 0, animated: false \}\)/,
    );
  }
});

test("Growth initially shows all measurement series", () => {
  const app = fs.readFileSync("App.tsx", "utf8");
  assert.match(app, /useState<Metric>\("all"\)/);
});

test("unresolved family recovery omits every Back handler", () => {
  const app = ts.createSourceFile(
    "App.tsx",
    fs.readFileSync("App.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const familyScreens = [];
  const visit = (node) => {
    if (
      ts.isJsxSelfClosingElement(node) &&
      node.tagName.getText(app) === "FamilyScreen"
    )
      familyScreens.push(node);
    ts.forEachChild(node, visit);
  };
  visit(app);
  const attribute = (element, name) =>
    element.attributes.properties.find(
      (node) => ts.isJsxAttribute(node) && node.name.text === name,
    );
  const expression = (element, name) => {
    const initializer = attribute(element, name)?.initializer;
    assert(initializer && ts.isJsxExpression(initializer));
    return initializer.expression?.getText(app);
  };
  const recoveryScreens = familyScreens.filter(
    (screen) => expression(screen, "source") === "initialState",
  );

  assert.equal(recoveryScreens.length, 1);
  assert.equal(expression(recoveryScreens[0], "pilot"), "family");
  assert.equal(
    attribute(recoveryScreens[0], "onBack"),
    undefined,
    "Recovery must not expose a Back action unless it has a real destination",
  );
});

function todayRefreshSource() {
  const source = ts.createSourceFile(
    "App.tsx",
    fs.readFileSync("App.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  let handler;
  let scroll;
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === "refreshToday")
      handler = node;
    if (
      ts.isJsxOpeningElement(node) &&
      node.tagName.getText(source) === "ScrollView" &&
      node.attributes.properties.some(
        (attribute) =>
          ts.isJsxAttribute(attribute) &&
          attribute.name.text === "ref" &&
          attribute.initializer?.expression?.getText(source) === "mainScroll",
      )
    )
      scroll = node;
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert.ok(handler, "Today refresh uses the actual App handler");
  assert.ok(scroll, "Today refresh is attached to the main scroll view");
  const expression = (name) => {
    const attribute = scroll.attributes.properties.find(
      (node) => ts.isJsxAttribute(node) && node.name.text === name,
    );
    assert.ok(attribute, `Main scroll view supplies ${name}`);
    assert.ok(ts.isJsxExpression(attribute.initializer));
    return attribute.initializer.expression.getText(source);
  };
  return { source, handler, expression };
}

function todayRefreshFixture() {
  const { source, handler } = todayRefreshSource();
  const events = [];
  let refresh = async () => {};
  let clock = 1000;
  let refreshing = false;
  const inFlight = { current: false };
  const run = vm.runInNewContext(
    ts.transpileModule(`${handler.getText(source)}; refreshToday;`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      todayRefreshInFlight: inFlight,
      setRefreshingToday(value) {
        refreshing = value;
        events.push(["refreshing", value]);
      },
      setNow(value) {
        events.push(["now", value]);
      },
      Date: { now: () => clock++ },
      family: {
        refreshSleepFeed() {
          events.push(["request"]);
          return refresh();
        },
        refresh() {
          assert.fail(
            "Today must not request a complete family/status refresh",
          );
        },
      },
    },
  );
  return {
    run,
    events,
    inFlight,
    refreshing: () => refreshing,
    setRefresh: (callback) => {
      refresh = callback;
    },
  };
}

test("Today pull-to-refresh keeps its spinner active and ignores duplicate gestures until completion", async () => {
  const view = todayRefreshFixture();
  let finish;
  view.setRefresh(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const pending = view.run();
  assert.equal(view.refreshing(), true);
  assert.equal(view.inFlight.current, true);
  assert.deepEqual(view.events, [
    ["refreshing", true],
    ["now", 1000],
    ["request"],
  ]);
  await view.run();
  assert.equal(view.refreshing(), true);
  assert.equal(view.events.filter(([event]) => event === "request").length, 1);
  finish();
  await pending;
  assert.equal(view.refreshing(), false);
  assert.equal(view.inFlight.current, false);
  assert.deepEqual(view.events.slice(-2), [
    ["refreshing", false],
    ["now", 1001],
  ]);
});

test("Today pull-to-refresh ends its spinner after failure and permits a fresh retry", async () => {
  const view = todayRefreshFixture();
  let fail;
  view.setRefresh(
    () =>
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
  );
  const pending = view.run();
  assert.equal(view.refreshing(), true);
  fail(new Error("network_unavailable"));
  await assert.doesNotReject(pending);
  assert.equal(view.refreshing(), false);
  assert.equal(view.inFlight.current, false);
  view.setRefresh(async () => {});
  await view.run();
  assert.equal(view.events.filter(([event]) => event === "request").length, 2);
  assert.equal(view.refreshing(), false);
  assert.equal(view.inFlight.current, false);
});

test("Today pull-to-refresh requests only sleep and feeding without cache reload or fake success", () => {
  const { source, handler } = todayRefreshSource();
  const calls = new Set();
  const visit = (node) => {
    if (ts.isCallExpression(node)) calls.add(node.expression.getText(source));
    ts.forEachChild(node, visit);
  };
  visit(handler);
  assert.deepEqual([...calls].sort(), [
    "Date.now",
    "family.refreshSleepFeed",
    "setNow",
    "setRefreshingToday",
  ]);
});

test("native pull-to-refresh belongs only to Today and ignores automatic sync activity", () => {
  const { source, expression } = todayRefreshSource();
  const initializers = new Map();
  const collectInitializers = (node) => {
    if (ts.isVariableDeclaration(node))
      initializers.set(
        node.name.getText(source),
        node.initializer?.getText(source),
      );
    ts.forEachChild(node, collectInitializers);
  };
  collectInitializers(source);
  assert.equal(
    initializers.get("[refreshingToday, setRefreshingToday]"),
    "useState(false)",
  );
  assert.equal(initializers.get("todayRefreshInFlight"), "useRef(false)");
  assert.ok(
    source.statements.some(
      (node) =>
        ts.isImportDeclaration(node) &&
        node.moduleSpecifier.text === "react-native" &&
        node.importClause?.namedBindings?.elements?.some(
          (item) => item.name.text === "RefreshControl",
        ),
    ),
  );
  const onRefresh = () => {};
  const colors = { primary: "blue", card: "white" };
  const evaluate = (name, values) =>
    vm.runInNewContext(
      ts.transpileModule(`(${expression(name)});`, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.React,
        },
        fileName: "refresh-control.tsx",
      }).outputText,
      {
        React: { createElement: (type, props) => ({ type, props }) },
        RefreshControl: "RefreshControl",
        refreshToday: onRefresh,
        c: colors,
        ...values,
      },
    );
  for (const platform of ["ios", "android"]) {
    for (const refreshingToday of [false, true]) {
      const values = {
        tab: "today",
        Platform: { OS: platform },
        refreshingToday,
        family: { syncing: !refreshingToday },
      };
      assert.equal(evaluate("alwaysBounceVertical", values), true);
      const control = evaluate("refreshControl", values);
      assert.equal(control.type, "RefreshControl");
      assert.equal(control.props.refreshing, refreshingToday);
      assert.equal(control.props.onRefresh, onRefresh);
      assert.equal(control.props.tintColor, colors.primary);
      assert.deepEqual(Array.from(control.props.colors), [colors.primary]);
      assert.equal(control.props.progressBackgroundColor, colors.card);
    }
  }
  for (const tab of ["play", "records", "growth", "settings"]) {
    for (const platform of ["ios", "android", "web"]) {
      const values = {
        tab,
        Platform: { OS: platform },
        refreshingToday: true,
        family: { syncing: true },
      };
      assert.equal(evaluate("alwaysBounceVertical", values), undefined);
      assert.equal(evaluate("refreshControl", values), undefined);
    }
  }
  assert.equal(
    evaluate("refreshControl", {
      tab: "today",
      Platform: { OS: "web" },
      refreshingToday: true,
      family: { syncing: true },
    }),
    undefined,
    "Web keeps its original ScrollView instead of a no-op refresh wrapper",
  );
});
