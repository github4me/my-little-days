import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// Exercise the real components against deterministic native/controller boundaries.
// Device layout and screen-reader announcements still require device validation.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tick = () => new Promise((resolve) => setImmediate(resolve));
const origin = {
  userId: "a",
  familyId: "f",
  membershipId: "m",
  historyId: "h",
};
const conflict = (id = "operation-a") => ({
  origin,
  status: "failed",
  error: "record_changed",
  operation: {
    operationId: id,
    recordId: `record-${id}`,
    kind: "update",
    collection: "entry",
    entry: {
      id: `record-${id}`,
      type: "feed",
      start: "2026-09-16T01:00:00.000Z",
      note: "Preserved note",
      amount: 90,
    },
  },
});
const activeTimerConflict = (type = "sleep", id = `operation-${type}`) => ({
  ...conflict(id),
  error: "active_timer_conflict",
  operation: {
    operationId: id,
    recordId: `attempted-${type}`,
    kind: "create",
    collection: "entry",
    entry: {
      id: `attempted-${type}`,
      type,
      start: "2026-09-19T21:57:00.000Z",
      note: "",
      ...(type === "feed"
        ? { amount: 150, feedKind: "formula", feedRunning: true }
        : {}),
    },
  },
});
const finishedTimerConflict = (
  type = "sleep",
  id = `finished-operation-${type}`,
) => ({
  ...conflict(id),
  error: "timer_already_finished",
  timerCompletion: type,
  operation: {
    operationId: id,
    recordId: `active-${type}`,
    kind: "update",
    collection: "entry",
    baseVersion: "4",
    entry: {
      id: `active-${type}`,
      type,
      start: "2026-09-19T21:56:00.000Z",
      end: "2026-09-19T22:05:00.000Z",
      note: "",
      ...(type === "feed" ? { amount: 145, feedKind: "formula" } : {}),
    },
  },
});

function replaceableConflict(type = "feed", id = `replace-${type}`) {
  const recordId = `conflicted-${type}`;
  return {
    ...conflict(id),
    serverConflict: true,
    operation: {
      operationId: id,
      recordId,
      kind: "update",
      collection: "entry",
      baseVersion: "old-version",
      entry: {
        id: recordId,
        type,
        start: "2026-09-19T21:56:00.000Z",
        end: "2026-09-19T22:05:00.000Z",
        note: "My reviewed note",
        ...(type === "feed" ? { amount: 145, feedKind: "formula" } : {}),
      },
    },
  };
}

function fullSnapshotWithRecordConflict(type = "feed") {
  const item = replaceableConflict(type);
  return {
    family: {
      id: origin.familyId,
      membershipId: origin.membershipId,
      role: "owner",
    },
    historyId: origin.historyId,
    conflictReplacementEnabled: true,
    members: [
      {
        id: "winning-parent",
        displayName: "Lin Chen",
        email: null,
        role: "caregiver",
        membershipId: "winning-grant",
        status: "active",
        endedAt: null,
      },
    ],
    entries: [
      {
        entry: {
          ...item.operation.entry,
          end: "2026-09-19T22:04:00.000Z",
          note: "Current family note",
          ...(type === "feed" ? { amount: 95 } : {}),
        },
        version: "current-version",
        recordedBy: "winning-parent",
        lastEditedBy: "winning-parent",
      },
    ],
  };
}

function fullSnapshotWithActiveTimer(type = "sleep") {
  const entry = {
    id: `active-${type}`,
    type,
    start: "2026-09-19T21:56:00.000Z",
    note: "",
    ...(type === "feed"
      ? { amount: 150, feedKind: "formula", feedRunning: true }
      : {}),
  };
  return {
    family: { id: origin.familyId, membershipId: origin.membershipId },
    historyId: origin.historyId,
    members: [
      {
        id: "starter-user",
        displayName: "Yao Huang",
        email: null,
        role: "caregiver",
        membershipId: "starter-membership",
        status: "active",
        endedAt: null,
      },
    ],
    entries: [
      {
        entry,
        version: "4",
        recordedBy: "starter-user",
        lastEditedBy: "starter-user",
      },
    ],
  };
}

function fullSnapshotWithFinishedTimer(type = "sleep") {
  const value = fullSnapshotWithActiveTimer(type);
  const entry = value.entries[0].entry;
  entry.end = "2026-09-19T22:04:00.000Z";
  delete entry.feedRunning;
  value.entries[0].lastEditedBy = "finisher-user";
  value.entries[0].endedBy = "finisher-user";
  value.members.push({
    id: "finisher-user",
    displayName: "Lin Chen",
    email: null,
    role: "caregiver",
    membershipId: "finisher-membership",
    status: "active",
    endedAt: null,
  });
  return value;
}

function fixture(overrides = {}, locale = "en") {
  let active = "",
    slot = 0,
    nodes = [],
    effects = [];
  const values = new Map(),
    dependencies = new Map(),
    calls = [];
  const palette = {
    card: "#FFFFFF",
    elevated: "#FFFFFF",
    text: "#29475E",
    muted: "#60798D",
    line: "#DCE8F1",
    primary: "#34759D",
    danger: "#AC241B",
    onPrimary: "#FFFFFF",
    soft: "#E3F1FB",
  };
  const react = {
    createElement(type, props, ...children) {
      return {
        type,
        props: {
          ...props,
          ...(children.length
            ? { children: children.length === 1 ? children[0] : children }
            : {}),
        },
      };
    },
    useContext: () => palette,
    useEffect(callback, deps) {
      const key = `${active}:effect:${slot++}`;
      const previous = dependencies.get(key);
      if (
        !previous ||
        deps.some((value, index) => !Object.is(value, previous[index]))
      ) {
        dependencies.set(key, deps);
        effects.push(callback);
      }
    },
    useRef(initial) {
      const key = `${active}:ref:${slot++}`;
      if (!values.has(key)) values.set(key, { current: initial });
      return values.get(key);
    },
    useState(initial) {
      const key = `${active}:state:${slot++}`;
      if (!values.has(key))
        values.set(key, typeof initial === "function" ? initial() : initial);
      return [
        values.get(key),
        (next) =>
          values.set(
            key,
            typeof next === "function" ? next(values.get(key)) : next,
          ),
      ];
    },
  };
  const ui = {
    Theme: palette,
    ...Object.fromEntries(
      ["T", "Card", "Button"].map((name) => [
        name,
        (props) => react.createElement(name, props),
      ]),
    ),
  };
  const native = {
    ...Object.fromEntries(
      ["View", "Pressable", "Modal", "ScrollView", "ActivityIndicator"].map(
        (name) => [name, name],
      ),
    ),
    StyleSheet: { create: (styles) => styles },
    useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
  };
  const pilot = {
    user: { id: origin.userId },
    snapshot: {
      family: { id: origin.familyId, membershipId: origin.membershipId },
      historyId: origin.historyId,
    },
    fullSnapshot: {
      family: { id: origin.familyId, membershipId: origin.membershipId },
      historyId: origin.historyId,
    },
    ready: true,
    sharedMode: true,
    authStatus: "authenticated",
    error: null,
    notice: null,
    recordConflicts: [],
    conflicts: [],
    recordPending: [],
    pending: [],
    busy: false,
    syncing: false,
    transitionPending: false,
    discardRecordConflict: async (id) =>
      calls.push({ name: "discardRecordConflict", id }),
    replaceRecordConflict: async (id, version) =>
      calls.push({ name: "replaceRecordConflict", id, version }),
    canReplaceRecordConflict: () => false,
    discardConflict: async (id) => calls.push({ name: "discardConflict", id }),
    ...overrides,
  };
  const cache = new Map();
  function load(relative) {
    if (cache.has(relative)) return cache.get(relative);
    const code = ts.transpileModule(
      fs.readFileSync(path.join(root, relative), "utf8"),
      {
        compilerOptions: {
          jsx: ts.JsxEmit.React,
          module: ts.ModuleKind.CommonJS,
          esModuleInterop: true,
        },
      },
    ).outputText;
    const module = { exports: {} };
    vm.runInNewContext(code, {
      module,
      exports: module.exports,
      Error,
      Date,
      Intl,
      Number,
      String,
      Map,
      Set,
      require(name) {
        if (name === "react") return react;
        if (name === "../AccessibleModal") return "Modal";
        if (name === "react-native") return native;
        if (name === "react-native-safe-area-context")
          return { SafeAreaView: "SafeAreaView" };
        if (name === "../i18n")
          return (() => {
            const localize = (zh, en, values, target = locale) =>
              (target === "zh-CN" || target === "zh-Hans" ? zh : en).replace(
                /\{(\w+)\}/g,
                (_, key) => String(values?.[key] ?? `{${key}}`),
              );
            return {
              localeDefinition: () => ({
                formattingLocale: locale === "zh-CN" ? "zh-CN" : "en-AU",
              }),
              localize,
              // Fixed UTC form so the assertion does not depend on the host zone.
              formatTime: (value) =>
                new Date(value).toISOString().slice(11, 16),
              useI18n: () => ({
                locale: locale === "zh-CN" ? "zh-Hans" : locale,
                formattingLocale: locale === "zh-CN" ? "zh-CN" : "en-AU",
                localize,
              }),
            };
          })();
        if (name === "../ui") return ui;
        if (name === "./messages") return load("src/family/messages.ts");
        if (name === "./conflictMessages")
          return load("src/family/conflictMessages.ts");
        if (name === "./syncIssues") return load("src/family/syncIssues.ts");
        throw new Error(`Unexpected sync component dependency: ${name}`);
      },
    });
    cache.set(relative, module.exports);
    return module.exports;
  }
  const components = load("src/family/FamilySyncStatus.tsx");
  function visit(element, position = "0") {
    if (element == null || typeof element === "boolean") return;
    if (Array.isArray(element))
      return element.forEach((child, index) =>
        visit(child, `${position}.${index}`),
      );
    if (typeof element !== "object")
      return nodes.push({ text: String(element) });
    if (typeof element.type === "function") {
      const previous = [active, slot];
      active = position + element.type.name;
      slot = 0;
      visit(element.type(element.props), `${position}.component`);
      [active, slot] = previous;
      return;
    }
    if (element.type === "Modal" && !element.props.visible) return;
    nodes.push(element);
    visit(element.props.children, `${position}.children`);
  }
  const world = {
    pilot,
    calls,
    render(kind = "FamilySyncBanner") {
      nodes = [];
      effects = [];
      visit(
        react.createElement(components[kind], {
          pilot,
          onOpenFamily: () => calls.push({ name: "openFamily" }),
        }),
      );
      effects.forEach((effect) => effect());
      return nodes;
    },
    buttons: (label) =>
      nodes.filter(
        (node) => node.type === "Button" && node.props.label === label,
      ),
    pressable: (label) =>
      nodes.find(
        (node) =>
          node.type === "Pressable" && node.props.accessibilityLabel === label,
      ),
    close: () =>
      nodes.find(
        (node) =>
          node.type === "Pressable" &&
          ["Dismiss family sharing notice", "关闭家庭共享提示"].includes(
            node.props.accessibilityLabel,
          ),
      ),
    text: () =>
      nodes
        .filter((node) => node.text)
        .map((node) => node.text)
        .join("\n"),
    nodes: () => nodes,
  };
  return world;
}

test("normal idle, pending and syncing states render no banner", () => {
  for (const overrides of [
    {},
    { recordPending: [conflict()] },
    { syncing: true, notice: "saved_locally" },
  ]) {
    const world = fixture(overrides);
    assert.deepEqual(world.render(), []);
  }
});

test("closing the banner preserves errors and conflicts across polling; review opens family sharing", () => {
  const world = fixture({
    error: "network_unavailable",
    recordConflicts: [conflict()],
  });
  world.render();
  world.buttons("Review family sharing")[0].props.onPress();
  assert.deepEqual(world.calls, [{ name: "openFamily" }]);
  const close = world.close();
  const style = Object.assign({}, ...close.props.style({ pressed: false }));
  assert.ok(style.minHeight >= 44 && style.minWidth >= 44);
  close.props.onPress();
  for (let poll = 0; poll < 3; poll++) {
    world.pilot.recordConflicts = [conflict()];
    assert.deepEqual(world.render(), []);
  }
  assert.equal(world.pilot.error, "network_unavailable");
  assert.equal(world.pilot.recordConflicts.length, 1);
  assert.deepEqual(world.calls, [{ name: "openFamily" }]);
  world.pilot.recordConflicts.push(conflict("operation-b"));
  world.render();
  assert.ok(world.close());
});

test("resolved then recurring network failure appears again without claiming instant offline detection", () => {
  const world = fixture({ error: "network_unavailable" });
  world.render();
  assert.match(world.text(), /cannot be reached/);
  world.close().props.onPress();
  world.render();
  world.pilot.error = null;
  world.render();
  world.pilot.error = "network_unavailable";
  world.render();
  assert.ok(world.close());
});

test("preserved changes are under the bilingual section title named by the notice", () => {
  for (const locale of ["en", "zh-CN"]) {
    const world = fixture({ recordConflicts: [conflict()] }, locale);
    world.render("FamilySyncDetails");
    const title =
      locale === "en"
        ? "Sharing issues and preserved changes"
        : "共享问题与保留的修改";
    const heading = world
      .nodes()
      .find((node) => node.props?.accessibilityRole === "header");
    assert.equal(heading?.props.children, title);
    assert.match(world.text(), /Preserved note/);
  }
});

test("an active sleep conflict identifies the winning timer and its starter in the banner and details", () => {
  const timerConflict = activeTimerConflict("sleep");
  const world = fixture({
    recordConflicts: [timerConflict],
    fullSnapshot: fullSnapshotWithActiveTimer("sleep"),
  });
  world.render();
  assert.match(world.text(), /Yao Huang started the sleep timer at/);
  assert.match(world.text(), /still ongoing/);
  assert.match(world.text(), /Return to Today to finish/);
  assert.doesNotMatch(world.text(), /Some changes could not be shared/);
  world.render("FamilySyncDetails");
  assert.match(world.text(), /Yao Huang started the sleep timer at/);
  assert.equal(world.buttons("Discard this change").length, 1);
});

test("active feeding conflicts are localized and fall back without exposing an unverified snapshot", () => {
  const timerConflict = activeTimerConflict("feed");
  const verified = fixture(
    {
      recordConflicts: [timerConflict],
      fullSnapshot: fullSnapshotWithActiveTimer("feed"),
    },
    "zh-CN",
  );
  verified.render();
  assert.match(verified.text(), /Yao Huang 已于 .* 开始喂养计时/);
  assert.match(verified.text(), /返回“今天”可结束现有计时/);

  const unverified = fixture(
    {
      ready: false,
      recordConflicts: [timerConflict],
      fullSnapshot: fullSnapshotWithActiveTimer("feed"),
    },
    "zh-CN",
  );
  unverified.render();
  assert.doesNotMatch(unverified.text(), /Yao Huang/);
  assert.match(unverified.text(), /发送时，家庭中已有同类的喂养或睡眠计时/);
  assert.match(unverified.text(), /如果计时仍在进行/);
  assert.doesNotMatch(unverified.text(), /另一位家庭成员/);
  assert.doesNotMatch(unverified.text(), /且仍在进行/);
});

test("an already-finished timer conflict names the timer kind, starter, finisher and authoritative end", () => {
  const sleep = fixture({
    recordConflicts: [finishedTimerConflict("sleep")],
    fullSnapshot: fullSnapshotWithFinishedTimer("sleep"),
  });
  sleep.render();
  assert.match(
    sleep.text(),
    /Lin Chen finished the sleep timer started by Yao Huang at/,
  );
  assert.match(sleep.text(), /latest family record is kept/i);
  assert.doesNotMatch(sleep.text(), /Some changes could not be shared/);
  sleep.render("FamilySyncDetails");
  assert.equal(
    sleep
      .text()
      .match(/Lin Chen finished the sleep timer started by Yao Huang at/g)
      ?.length,
    1,
  );

  const feed = fixture(
    {
      recordConflicts: [finishedTimerConflict("feed")],
      fullSnapshot: fullSnapshotWithFinishedTimer("feed"),
    },
    "zh-CN",
  );
  feed.render();
  assert.match(feed.text(), /Lin Chen 已于 .* 结束由 Yao Huang 开始的喂养计时/);
  assert.match(feed.text(), /最新家庭记录已保留/);
  assert.doesNotMatch(feed.text(), /部分修改未能共享/);
});

test("dismissed conflict remains reachable in details; only confirmed discard calls the controller", async () => {
  const world = fixture({ recordConflicts: [conflict()] });
  world.render();
  world.close().props.onPress();
  assert.deepEqual(world.render(), []);
  world.render("FamilySyncDetails");
  assert.match(world.text(), /Preserved note/);
  world.buttons("Discard this change")[0].props.onPress();
  world.render("FamilySyncDetails");
  assert.match(world.text(), /Discard this preserved change\?/);
  assert.equal(world.calls.length, 0);
  world.buttons("Cancel")[0].props.onPress();
  world.render("FamilySyncDetails");
  assert.equal(world.calls.length, 0);
  assert.equal(world.pilot.recordConflicts.length, 1);
  world.buttons("Discard this change")[0].props.onPress();
  world.render("FamilySyncDetails");
  world.buttons("Discard this change").at(-1).props.onPress();
  await tick();
  assert.deepEqual(world.calls, [
    { name: "discardRecordConflict", id: "operation-a" },
  ]);
});

test("changing family context closes a stale discard confirmation", () => {
  const world = fixture({ recordConflicts: [conflict()] });
  world.render("FamilySyncDetails");
  world.buttons("Discard this change")[0].props.onPress();
  const changed = conflict();
  changed.origin = { ...origin, familyId: "new-family" };
  world.pilot.recordConflicts = [changed];
  world.render("FamilySyncDetails");
  assert.ok(!world.nodes().some((node) => node.type === "Modal"));
  assert.equal(world.calls.length, 0);
});

test("unverified access and mismatched origins hide conflict payloads and discard controls", () => {
  for (const overrides of [
    { authStatus: "reauth_required" },
    { authStatus: "unverified" },
    { ready: false },
    { fullSnapshot: null },
    { user: { id: "another-account" } },
    {
      fullSnapshot: {
        family: { id: "another-family", membershipId: origin.membershipId },
        historyId: origin.historyId,
      },
    },
  ]) {
    const world = fixture({ recordConflicts: [conflict()], ...overrides });
    world.render("FamilySyncDetails");
    assert.doesNotMatch(world.text(), /Preserved note|Feed|2026/);
    assert.equal(world.buttons("Discard this change").length, 0);
  }
});

test("authentication expiry closes an open discard modal without invoking the controller", () => {
  const world = fixture({ recordConflicts: [conflict()] });
  world.render("FamilySyncDetails");
  world.buttons("Discard this change")[0].props.onPress();
  world.render("FamilySyncDetails");
  assert.ok(world.nodes().some((node) => node.type === "Modal"));
  world.pilot.authStatus = "reauth_required";
  world.pilot.ready = false;
  world.pilot.fullSnapshot = null;
  world.render("FamilySyncDetails");
  assert.ok(!world.nodes().some((node) => node.type === "Modal"));
  assert.equal(world.buttons("Discard this change").length, 0);
  assert.doesNotMatch(world.text(), /Preserved note|Feed|2026/);
  assert.equal(world.calls.length, 0);
});

test("Chinese failures, dismissal and conflict actions are localized", () => {
  const world = fixture(
    { error: "service_unavailable", recordConflicts: [conflict()] },
    "zh-CN",
  );
  world.render();
  assert.equal(world.close().props.accessibilityLabel, "关闭家庭共享提示");
  assert.equal(world.buttons("查看家庭共享").length, 1);
  assert.match(world.text(), /暂时无法连接家庭共享服务/);
  world.render("FamilySyncDetails");
  assert.equal(world.buttons("丢弃此修改").length, 1);
});

test("feed and sleep conflicts compare the current editor and exact values before replacement", async () => {
  for (const type of ["feed", "sleep"]) {
    const item = replaceableConflict(type);
    const world = fixture({
      recordConflicts: [item],
      fullSnapshot: fullSnapshotWithRecordConflict(type),
      canReplaceRecordConflict: () => true,
    });
    world.render("FamilySyncDetails");
    world.buttons("Review conflict")[0].props.onPress();
    world.render("FamilySyncDetails");
    assert.match(world.text(), /Review conflicting change/);
    assert.match(world.text(), /Current family version/);
    assert.match(world.text(), /Changed by Lin Chen/);
    assert.match(world.text(), /Your change/);
    const shown = (value) =>
      new Date(value).toLocaleString("en-AU", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    assert.ok(world.text().includes(shown("2026-09-19T21:56:00.000Z")));
    assert.ok(world.text().includes(shown("2026-09-19T22:04:00.000Z")));
    assert.ok(world.text().includes(shown("2026-09-19T22:05:00.000Z")));
    if (type === "feed") {
      assert.match(world.text(), /95 mL/);
      assert.match(world.text(), /145 mL/);
    }
    const replace = world.pressable("Replace with my change");
    assert.ok(replace);
    const style = Object.assign({}, ...replace.props.style({ pressed: false }));
    assert.ok(style.minHeight >= 44 && style.minWidth >= 44);
    replace.props.onPress();
    await tick();
    assert.deepEqual(world.calls, [
      {
        name: "replaceRecordConflict",
        id: `replace-${type}`,
        version: "current-version",
      },
    ]);
  }
});

test("a newly returned server conflict opens a prompt but a restored old conflict does not", () => {
  const world = fixture({
    recordConflicts: [],
    fullSnapshot: fullSnapshotWithRecordConflict("feed"),
    canReplaceRecordConflict: () => true,
  });
  world.render("FamilyConflictPrompt");
  assert.doesNotMatch(world.text(), /Review conflicting change/);
  world.pilot.recordConflicts = [replaceableConflict("feed")];
  world.render("FamilyConflictPrompt");
  world.render("FamilyConflictPrompt");
  assert.match(world.text(), /Review conflicting change/);

  const restored = fixture({
    recordConflicts: [replaceableConflict("feed")],
    fullSnapshot: fullSnapshotWithRecordConflict("feed"),
    canReplaceRecordConflict: () => true,
  });
  restored.render("FamilyConflictPrompt");
  restored.render("FamilyConflictPrompt");
  assert.doesNotMatch(restored.text(), /Review conflicting change/);
});

test("Today freshness shows the last confirmation time and a spinner only when the screen may be behind", () => {
  const at = Date.parse("2026-11-30T03:41:00.000Z");
  const realNow = Date.now;
  const spinner = (world) =>
    world.nodes().filter((node) => node.type === "ActivityIndicator").length;
  const label = (world) =>
    world.nodes().find((node) => node.props?.testID === "family-freshness")
      ?.props.accessibilityLabel;
  try {
    Date.now = () => at + 5_000;
    // Personal mode, signed-out states and "nothing confirmed, nothing running" stay silent.
    for (const overrides of [
      { sharedMode: false, lastSyncedAt: at },
      { authStatus: "reauth_required", lastSyncedAt: at },
      { lastSyncedAt: null, syncing: false },
    ])
      assert.deepEqual(fixture(overrides).render("FamilyFreshness"), []);

    const idle = fixture({ lastSyncedAt: at, syncing: false });
    idle.render("FamilyFreshness");
    assert.equal(idle.text(), "Updated 03:41");
    assert.equal(spinner(idle), 0);
    assert.equal(label(idle), "Updated 03:41");

    // A silent push refreshed the family in the background within a day:
    // shown beside the ordinary time, for both sight and VoiceOver.
    const background = fixture({
      lastSyncedAt: at,
      syncing: false,
      lastBackgroundRefreshAt: at - 30 * 60_000,
    });
    background.render("FamilyFreshness");
    assert.equal(background.text(), "Updated 03:41 · Background update 03:11");
    assert.equal(label(background), "Updated 03:41 · Background update 03:11");
    // Older than a day: not shown.
    const dayOld = fixture({
      lastSyncedAt: at,
      syncing: false,
      lastBackgroundRefreshAt: at - 25 * 3600_000,
    });
    dayOld.render("FamilyFreshness");
    assert.equal(dayOld.text(), "Updated 03:41");

    // The routine check a few seconds after a confirmation must not flicker.
    const routine = fixture({ lastSyncedAt: at, syncing: true });
    routine.render("FamilyFreshness");
    assert.equal(routine.text(), "Updated 03:41");
    assert.equal(spinner(routine), 0);

    // Returning after a while: the old time stays visible beside the spinner.
    Date.now = () => at + 20_001;
    const behind = fixture({ lastSyncedAt: at, syncing: true });
    behind.render("FamilyFreshness");
    assert.equal(behind.text(), "Updated 03:41");
    assert.equal(spinner(behind), 1);
    assert.equal(label(behind), "Refreshing… Updated 03:41");
    // Not syncing (offline or failed): the truthful old time, no spinner.
    const stale = fixture({ lastSyncedAt: at, syncing: false });
    stale.render("FamilyFreshness");
    assert.equal(stale.text(), "Updated 03:41");
    assert.equal(spinner(stale), 0);

    // First refresh after opening the app: an unlabelled spinner with a spoken name.
    const first = fixture({ lastSyncedAt: null, syncing: true });
    first.render("FamilyFreshness");
    assert.equal(first.text(), "");
    assert.equal(spinner(first), 1);
    assert.equal(label(first), "Refreshing…");

    const chinese = fixture({ lastSyncedAt: at, syncing: true }, "zh-CN");
    chinese.render("FamilyFreshness");
    assert.equal(chinese.text(), "上次更新 03:41");
    assert.equal(label(chinese), "正在刷新… 上次更新 03:41");
  } finally {
    Date.now = realNow;
  }
});
