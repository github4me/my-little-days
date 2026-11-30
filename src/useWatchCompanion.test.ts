import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test, { type TestContext } from "node:test";
import ts from "typescript";
import * as protocol from "./watchProtocol";
import type { WatchCommand, WatchContext, WatchReceipt } from "./watchProtocol";
import type { useWatchCompanion } from "./useWatchCompanion";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const started = Date.parse("2026-10-30T00:00:00.000Z");
const bridgeId = "00000000-0000-4000-8000-000000000001";
const commandId = "00000000-0000-4000-8000-000000000002";
function context(): WatchContext {
  return {
    schemaVersion: 1,
    workspaceKey: "fictional-workspace",
    generation: 1,
    bridgeId,
    mode: "personal",
    status: "ready",
    expiresAt: new Date(started + 86_400_000).toISOString(),
    language: "en",
    profile: { name: "Fictional", birthDate: "2026-07-01" },
    entries: [],
    totals: { feedMl: 150, feedCount: 1, diaperCount: 2, sleepMinutes: 120 },
    totalsDate: "2026-10-30",
    widgetTotals: { feedMl: 150, diaperCount: 2, sleepMinutes: 120 },
  };
}
function command(overrides: Partial<WatchCommand> = {}): WatchCommand {
  return {
    schemaVersion: 1,
    commandId,
    recordId: "fictional-sleep",
    workspaceKey: "fictional-workspace",
    generation: 1,
    bridgeId,
    createdAt: new Date(started).toISOString(),
    kind: "finish-sleep",
    stoppedAt: new Date(started).toISOString(),
    ...overrides,
  };
}

function fixture(t: TestContext, initialState = "active", available = true) {
  let cursor = 0;
  let now = started;
  let epoch = 0;
  let timeZone = "Australia/Sydney";
  let timerId = 0;
  let removed = false;
  const slots: any[] = [];
  const effects: (() => void)[] = [];
  const timers = new Map<number, { at: number; callback: () => void }>();
  const appListeners = new Set<(value: string) => void>();
  const commandListeners = new Set<() => void>();
  const calls: string[] = [];
  const published: { draft: WatchContext; epoch: number }[] = [];
  const acknowledged: WatchReceipt[] = [];
  const applied: WatchCommand[] = [];
  let commands: string[] = [];
  let draft: WatchContext | null = context();
  let receipts: WatchReceipt[] = [];
  const port = {
    context: async () => draft,
    publish: async (value: WatchContext, _epoch: number) => value,
    pending: async () => [...commands],
    apply: async (value: WatchCommand) => protocol.watchReceipt(value, "saved"),
    suspend: async () => {},
  };
  const appState = {
    currentState: initialState,
    addEventListener: (_: string, callback: (value: string) => void) => {
      appListeners.add(callback);
      return { remove: () => appListeners.delete(callback) };
    },
  };
  const react = {
    useRef(initial: unknown) {
      const index = cursor++;
      return (slots[index] ??= { current: initial });
    },
    useEffect(effect: () => (() => void) | void, deps: unknown[]) {
      const index = cursor++;
      const previous = slots[index];
      if (
        previous &&
        deps.length === previous.deps.length &&
        deps.every((value, i) => Object.is(value, previous.deps[i]))
      )
        return;
      slots[index] = { deps };
      effects.push(() => {
        previous?.cleanup?.();
        slots[index].cleanup = effect();
      });
    },
  };
  const dependencies: Record<string, unknown> = {
    react,
    "react-native": { AppState: appState },
    "./watchProtocol": protocol,
    "./watchBridge": {
      watchBridgeAvailable: available,
      watchAccessEpoch: () => epoch,
      suspendWatchContext: async () => {
        calls.push("suspend");
        epoch++;
        await port.suspend();
      },
      publishWatchContext: async (
        value: WatchContext,
        expectedEpoch: number,
      ) => {
        calls.push("publish");
        published.push({ draft: structuredClone(value), epoch: expectedEpoch });
        return port.publish(value, expectedEpoch);
      },
      pendingWatchCommands: async () => {
        calls.push("pending");
        return port.pending();
      },
      acknowledgeWatchCommand: async (value: WatchReceipt) => {
        calls.push("ack");
        acknowledged.push(structuredClone(value));
      },
      listenForWatchCommands: (callback: () => void) => {
        commandListeners.add(callback);
        return { remove: () => commandListeners.delete(callback) };
      },
    },
  };
  class ClockDate extends Date {
    constructor(value: number | string = now) {
      super(value);
    }
    static now() {
      return now;
    }
  }
  const module = {
    exports: {} as { useWatchCompanion: typeof useWatchCompanion },
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/useWatchCompanion.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Date: ClockDate,
      Intl: {
        DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }),
      },
      Promise,
      Error,
      setTimeout: (callback: () => void, delay: number) => {
        timers.set(++timerId, { at: now + delay, callback });
        return timerId;
      },
      clearTimeout: (id: number) => timers.delete(id),
      require(name: string) {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  let props: Parameters<typeof useWatchCompanion>[0] = {
    changeToken: "initial",
    recordsRevision: 1,
    context: async () => {
      calls.push("context");
      return port.context();
    },
    apply: async (value) => {
      calls.push("apply");
      applied.push(value);
      return port.apply(value);
    },
    receipts: () => receipts,
  };
  function render() {
    cursor = 0;
    module.exports.useWatchCompanion(props);
  }
  async function settle() {
    effects.splice(0).forEach((effect) => effect());
    // Flush async bridge/context work without real time, network, or polling.
    for (let turn = 0; turn < 8; turn++)
      await new Promise<void>((resolve) => setImmediate(resolve));
  }
  function unmount() {
    if (removed) return;
    removed = true;
    slots.forEach((slot) => slot?.cleanup?.());
  }
  t.after(unmount);
  render();
  return {
    calls,
    published,
    acknowledged,
    applied,
    timers,
    appListeners,
    commandListeners,
    port,
    settle,
    unmount,
    get now() {
      return now;
    },
    get epoch() {
      return epoch;
    },
    get draft() {
      return draft;
    },
    set draft(value: WatchContext | null) {
      draft = value;
    },
    set commands(value: WatchCommand[]) {
      commands = value.map((item) => JSON.stringify(item));
    },
    set rawCommands(value: string[]) {
      commands = value;
    },
    set receipts(value: WatchReceipt[]) {
      receipts = value;
    },
    rotateEpoch() {
      epoch++;
    },
    set timeZone(value: string) {
      timeZone = value;
    },
    change(next: Partial<typeof props>) {
      props = { ...props, ...next };
      render();
    },
    event() {
      commandListeners.forEach((callback) => callback());
    },
    appState(value: string) {
      appState.currentState = value;
      appListeners.forEach((callback) => callback(value));
    },
    async advance(milliseconds: number) {
      const end = now + milliseconds;
      for (let guard = 0; guard < 100; guard++) {
        const next = [...timers.entries()]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) {
          now = end;
          await settle();
          return;
        }
        now = next[1].at;
        timers.delete(next[0]);
        next[1].callback();
        await settle();
      }
      assert.fail("Runaway timer scheduling");
    },
  };
}

test("unchanged records do not publish every 30 seconds and renew only at the foreground lease heartbeat", async (t) => {
  const f = fixture(t);
  await f.settle();
  assert.equal(f.published.length, 1);
  assert.equal(f.calls.filter((call) => call === "suspend").length, 1);
  assert.equal(f.timers.size, 1);
  const initialCalls = [...f.calls];
  await f.advance(30_000);
  await f.advance(30_000);
  assert.deepEqual(f.calls, initialCalls);
  await f.advance(14 * 60_000 - 1);
  assert.equal(f.published.length, 1);
  await f.advance(1);
  assert.equal(f.published.length, 2);
  assert.equal(f.timers.size, 1);
});

test("background mount and unchanged events do not publish, drain commands, or renew leases", async (t) => {
  const f = fixture(t, "background");
  f.commands = [command()];
  await f.settle();
  f.event();
  f.change({ changeToken: "lease-renewed" });
  await f.settle();
  await f.advance(30 * 60_000);
  assert.deepEqual(f.calls, []);
  assert.equal(f.timers.size, 0);
  f.appState("active");
  await f.settle();
  assert.equal(f.published.length, 1);
  assert.equal(f.applied.length, 1);
  assert.equal(f.acknowledged.length, 1);
});

test("background transition cancels polling and committed records still publish once", async (t) => {
  const f = fixture(t);
  await f.settle();
  f.appState("inactive");
  f.appState("background");
  assert.equal(f.timers.size, 0);
  f.draft = { ...f.draft!, totals: { ...f.draft!.totals, feedMl: 300 } };
  f.change({ recordsRevision: 2 });
  f.event();
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.equal(f.published[1].draft.totals.feedMl, 300);
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.timers.size, 0);
  await f.advance(60 * 60_000);
  assert.equal(f.published.length, 2);
  f.appState("active");
  await f.settle();
  assert.equal(f.published.length, 3);
  assert.equal(f.published[2].draft.totals.feedMl, 300);
  assert.equal(f.timers.size, 1);
});

test("a pending projection finishes once after locking but cannot publish after unmount", async (t) => {
  for (const transition of ["background", "unmount"] as const) {
    const f = fixture(t);
    await f.settle();
    const pending = deferred<WatchContext | null>();
    f.port.context = () => pending.promise;
    f.event();
    await f.settle();
    if (transition === "unmount") f.unmount();
    else f.appState("background");
    pending.resolve({
      ...context(),
      totals: { ...context().totals, feedMl: 700 },
    });
    await f.settle();
    assert.equal(
      f.published.length,
      transition === "background" ? 2 : 1,
      transition,
    );
    if (transition === "background")
      assert.equal(f.published[1].draft.totals.feedMl, 700);
    assert.equal(f.applied.length, 0, transition);
    assert.equal(f.acknowledged.length, 0, transition);
    assert.equal(f.timers.size, 0, transition);
  }
});

test("a committed background record change publishes once without draining or retrying durable commands", async (t) => {
  const f = fixture(t, "background");
  f.commands = [command()];
  await f.settle();
  assert.deepEqual(f.calls, []);
  f.draft = { ...context(), totals: { ...context().totals, feedMl: 400 } };
  f.change({ recordsRevision: 2 });
  await f.settle();
  assert.deepEqual(f.calls, ["suspend", "context", "publish"]);
  assert.equal(f.published[0].draft.totals.feedMl, 400);
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.timers.size, 0);
  f.event();
  f.change({ changeToken: "unchanged-records" });
  await f.settle();
  await f.advance(30 * 60_000);
  assert.equal(f.published.length, 1);
  assert.equal(f.timers.size, 0);
});

test("record changes coalesce one latest background publication behind an in-flight read", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<WatchContext | null>();
  let reads = 0;
  const committed = {
    ...context(),
    totals: { ...context().totals, feedMl: 600 },
  };
  f.port.context = () =>
    ++reads === 1 ? pending.promise : Promise.resolve(committed);
  f.event();
  await f.settle();
  f.change({ recordsRevision: 2 });
  await f.settle();
  f.appState("background");
  pending.resolve({
    ...context(),
    totals: { ...context().totals, feedMl: 300 },
  });
  await f.settle();
  assert.equal(reads, 2);
  assert.equal(f.published.length, 2);
  assert.equal(f.published[1].draft.totals.feedMl, 600);
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.timers.size, 0);
});

test("failed background record publication does not schedule background retries", async (t) => {
  const f = fixture(t);
  await f.settle();
  f.appState("background");
  f.draft = { ...context(), totals: { ...context().totals, feedMl: 500 } };
  f.port.publish = async () => {
    throw new Error("native_unavailable");
  };
  f.change({ recordsRevision: 2 });
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.equal(f.timers.size, 0);
  await f.advance(30 * 60_000);
  assert.equal(f.published.length, 2);
  f.port.publish = async (value) => value;
  f.appState("active");
  await f.settle();
  assert.equal(f.published.length, 3);
  assert.equal(f.published[2].draft.totals.feedMl, 500);
});

test("a changed access epoch discards a pending context and the next event publishes the current epoch", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<WatchContext | null>();
  f.port.context = () => pending.promise;
  f.event();
  await f.settle();
  f.rotateEpoch();
  pending.resolve(context());
  await f.settle();
  assert.equal(f.published.length, 1);
  f.port.context = async () => f.draft;
  f.event();
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.equal(f.published[1].epoch, f.epoch);
});

test("returning to foreground while an old read is pending cannot resurrect its stale projection", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<WatchContext | null>();
  let reads = 0;
  const newest = {
    ...context(),
    totals: { ...context().totals, feedMl: 450 },
  };
  f.port.context = () =>
    ++reads === 1 ? pending.promise : Promise.resolve(newest);
  f.event();
  await f.settle();
  f.appState("background");
  f.appState("active");
  pending.resolve({
    ...context(),
    totals: { ...context().totals, feedMl: 300 },
  });
  await f.settle();
  assert.equal(reads, 2);
  assert.equal(f.published.length, 2);
  assert.equal(f.published[1].draft.totals.feedMl, 450);
  assert.equal(f.timers.size, 1);
});

test("a pending inbox read cannot apply commands after backgrounding", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<string[]>();
  f.port.pending = () => pending.promise;
  f.event();
  await f.settle();
  f.appState("background");
  pending.resolve([JSON.stringify(command())]);
  await f.settle();
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.timers.size, 0);
});

test("record changes discard the stale context and coalesce concurrent events into one latest follow-up", async (t) => {
  const f = fixture(t);
  await f.settle();
  const before = f.calls.filter((call) => call === "context").length;
  const pending = deferred<WatchContext | null>();
  let reads = 0;
  const updated = {
    ...context(),
    widgetTotals: { ...context().widgetTotals!, feedMl: 450 },
  };
  f.port.context = () =>
    ++reads === 1 ? pending.promise : Promise.resolve(updated);
  f.event();
  await f.settle();
  f.change({ recordsRevision: 2 });
  f.event();
  f.event();
  await f.settle();
  assert.equal(reads, 1, "The first context read must remain single-flight");
  pending.resolve(context());
  await f.settle();
  assert.equal(reads, 2);
  assert.equal(f.calls.filter((call) => call === "context").length - before, 2);
  assert.equal(f.published.length, 2);
  assert.equal(f.published[1].draft.widgetTotals?.feedMl, 450);
  assert.equal(f.timers.size, 1);
});

test("elapsed sleep and lease extensions reuse native publication but shortened access and real changes publish", async (t) => {
  const f = fixture(t);
  f.draft = {
    ...context(),
    widgetSleepStartedAt: new Date(started - 600_000).toISOString(),
    widgetSleepTotalAnchor: new Date(started - 7_200_000).toISOString(),
  };
  await f.settle();
  await f.advance(60_000);
  f.draft = {
    ...f.draft,
    expiresAt: new Date(started + 90_000_000).toISOString(),
    widgetTotals: { ...f.draft.widgetTotals!, sleepMinutes: 121 },
  };
  const previousInboxReads = f.calls.filter(
    (call) => call === "pending",
  ).length;
  f.event();
  await f.settle();
  assert.equal(f.published.length, 1);
  assert.equal(
    f.calls.filter((call) => call === "pending").length,
    previousInboxReads + 1,
    "Deduplication must not skip durable command delivery",
  );
  f.draft = {
    ...f.draft,
    expiresAt: new Date(started + 3_600_000).toISOString(),
  };
  f.event();
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.equal(
    f.published[1].draft.expiresAt,
    new Date(started + 3_600_000).toISOString(),
  );
  f.draft = {
    ...f.draft,
    widgetTotals: { ...f.draft.widgetTotals!, diaperCount: 3 },
  };
  f.event();
  await f.settle();
  assert.equal(f.published.length, 3);
  assert.equal(f.published[2].draft.widgetTotals?.diaperCount, 3);
});

test("legacy sleep totals, invalidation, and expired cached access cannot be swallowed by deduplication", async (t) => {
  const f = fixture(t);
  f.draft = {
    ...context(),
    expiresAt: new Date(started + 60_000).toISOString(),
  };
  await f.settle();
  f.draft = {
    ...f.draft,
    widgetTotals: { ...f.draft.widgetTotals!, sleepMinutes: 121 },
  };
  f.event();
  await f.settle();
  assert.equal(
    f.published.length,
    2,
    "No stable live anchor means the supplied total is real content",
  );
  f.draft = { ...f.draft, invalidate: true };
  f.event();
  await f.settle();
  f.event();
  await f.settle();
  assert.equal(
    f.published.length,
    4,
    "Explicit invalidation always reaches the native fence",
  );
  f.draft = { ...f.draft, invalidate: undefined };
  f.event();
  await f.settle();
  const beforeExpiry = f.published.length;
  await f.advance(60_000);
  f.draft = {
    ...f.draft,
    expiresAt: new Date(started + 3_600_000).toISOString(),
  };
  f.event();
  await f.settle();
  assert.equal(f.published.length, beforeExpiry + 1);
});

test("a timezone change on foreground republishes unchanged data before the idle heartbeat", async (t) => {
  const f = fixture(t);
  await f.settle();
  await f.advance(1_000);
  f.appState("background");
  f.timeZone = "UTC";
  f.appState("active");
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.deepEqual(f.published[1].draft, f.published[0].draft);
  f.event();
  await f.settle();
  assert.equal(
    f.published.length,
    2,
    "Unchanged timezone must still deduplicate",
  );
  f.timeZone = "Australia/Sydney";
  f.event();
  await f.settle();
  assert.equal(f.published.length, 3);
  assert.equal(f.timers.size, 1);
});

test("transient publication failure retries only in foreground without acknowledging the inbox", async (t) => {
  const f = fixture(t);
  await f.settle();
  f.commands = [command()];
  f.draft = { ...f.draft!, recordingEnabled: false };
  f.port.publish = async () => {
    throw new Error("native_unavailable");
  };
  f.event();
  await f.settle();
  assert.equal(f.published.length, 2);
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 0);
  await f.advance(29_999);
  assert.equal(f.published.length, 2);
  await f.advance(1);
  assert.equal(f.published.length, 3);
  f.appState("background");
  await f.advance(60_000);
  assert.equal(f.published.length, 3);
  assert.equal(f.timers.size, 0);
  f.port.publish = async (value) => value;
  f.appState("active");
  await f.settle();
  assert.equal(f.published.length, 4);
  assert.equal(f.applied.length, 1);
  assert.equal(f.acknowledged.length, 1);
});

test("successful commands publish committed state before receipts and do not duplicate acknowledgements", async (t) => {
  const f = fixture(t);
  await f.settle();
  const receipt = protocol.watchReceipt(command(), "saved");
  f.commands = [command()];
  f.port.apply = async () => {
    f.draft = {
      ...f.draft!,
      totals: { ...f.draft!.totals, sleepMinutes: 133 },
    };
    return receipt;
  };
  const offset = f.calls.length;
  f.event();
  await f.settle();
  assert.deepEqual(f.calls.slice(offset), [
    "context",
    "pending",
    "apply",
    "context",
    "publish",
    "ack",
  ]);
  assert.deepEqual(f.acknowledged, [receipt]);
  f.commands = [];
  f.receipts = [receipt];
  f.event();
  await f.settle();
  assert.deepEqual(f.acknowledged, [receipt]);
  assert.equal(f.published.at(-1)!.draft.totals.sleepMinutes, 133);
});

test("persisted receipts only acknowledge the current binding and changed outcomes are delivered once", async (t) => {
  const f = fixture(t);
  await f.settle();
  const saved = protocol.watchReceipt(command(), "saved");
  f.receipts = [
    saved,
    { ...saved, commandId: "other-workspace", workspaceKey: "different" },
    { ...saved, commandId: "other-generation", generation: 2 },
    { ...saved, commandId: "other-bridge", bridgeId: "different" },
  ];
  f.event();
  await f.settle();
  assert.deepEqual(f.acknowledged, [saved]);
  const shared = { ...saved, status: "shared" as const };
  f.receipts = [shared];
  f.event();
  await f.settle();
  f.event();
  await f.settle();
  assert.deepEqual(f.acknowledged, [saved, shared]);
  assert.equal(f.applied.length, 0);
  assert.equal(f.published.length, 1);
});

test("a sleep control intent can drain from a sibling while Watch keeps its own binding", async (t) => {
  const f = fixture(t);
  await f.settle();
  const originalControl = command({
    workspaceKey: "child-A",
    source: "sleep-control",
  });
  f.commands = [originalControl];
  f.event();
  await f.settle();
  assert.deepEqual(f.applied, [originalControl]);
  assert.deepEqual(f.acknowledged, [
    protocol.watchReceipt(originalControl, "saved"),
  ]);
  const shared = protocol.watchReceipt(originalControl, "shared");
  f.receipts = [shared];
  f.commands = [];
  f.event();
  await f.settle();
  assert.deepEqual(f.acknowledged.at(-1), shared);
});

test("startup suspension completes before any projection read or publication", async (t) => {
  const f = fixture(t);
  const suspended = deferred<void>();
  f.port.suspend = () => suspended.promise;
  await f.settle();
  assert.deepEqual(f.calls, ["suspend"]);
  assert.equal(f.timers.size, 0);
  suspended.resolve();
  await f.settle();
  assert.deepEqual(f.calls.slice(0, 4), [
    "suspend",
    "context",
    "publish",
    "pending",
  ]);
  assert.equal(f.published.length, 1);
  assert.equal(f.timers.size, 1);
});

test("mismatched command routes reject without applying while retryable commands remain pending", async (t) => {
  const f = fixture(t);
  await f.settle();
  f.commands = [command({ workspaceKey: "other-workspace" })];
  f.event();
  await f.settle();
  assert.equal(f.applied.length, 0);
  assert.equal(f.acknowledged.length, 1);
  assert.equal(f.acknowledged[0].error, "membership_changed");
  assert.equal(f.acknowledged[0].status, "rejected");
  f.commands = [command({ commandId: "00000000-0000-4000-8000-000000000003" })];
  f.port.apply = async () => {
    throw new Error("transition_pending");
  };
  f.event();
  await f.settle();
  assert.equal(f.applied.length, 1);
  assert.equal(f.acknowledged.length, 1);
  await f.advance(30_000);
  assert.equal(f.applied.length, 2);
  assert.equal(f.acknowledged.length, 1);
});

test("unavailable and expired contexts never apply commands or acknowledge success", async (t) => {
  for (const unavailable of [
    { status: "unavailable" as const },
    { expiresAt: new Date(started).toISOString() },
  ]) {
    const f = fixture(t);
    await f.settle();
    f.draft = { ...context(), ...unavailable };
    f.commands = [command()];
    f.event();
    await f.settle();
    assert.equal(f.published.length, 2);
    assert.equal(f.applied.length, 0);
    assert.equal(f.acknowledged.length, 0);
    f.unmount();
  }
});

test("invalid commands and mismatched generation or bridge reject without applying", async (t) => {
  const f = fixture(t);
  await f.settle();
  f.rawCommands = [
    JSON.stringify(command({ generation: 2 })),
    JSON.stringify(
      command({
        commandId: "00000000-0000-4000-8000-000000000004",
        bridgeId: "00000000-0000-4000-8000-000000000005",
      }),
    ),
    JSON.stringify({
      ...command({ commandId: "00000000-0000-4000-8000-000000000006" }),
      kind: "unsupported",
    }),
    "not json",
  ];
  f.event();
  await f.settle();
  assert.equal(f.applied.length, 0);
  assert.deepEqual(
    f.acknowledged.map((value) => [value.status, value.error]),
    [
      ["rejected", "membership_changed"],
      ["rejected", "membership_changed"],
      ["rejected", "invalid_watch_command"],
    ],
  );
});

test("a command failure completing after backgrounding does not send a rejection receipt", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<WatchReceipt>();
  f.commands = [command()];
  f.port.apply = () => pending.promise;
  f.event();
  await f.settle();
  assert.equal(f.applied.length, 1);
  f.appState("background");
  pending.reject(new Error("record_deleted"));
  await f.settle();
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.timers.size, 0);
  assert.equal(f.published.length, 1);
});

test("an account epoch change during command execution cannot publish or acknowledge the old command", async (t) => {
  const f = fixture(t);
  await f.settle();
  const pending = deferred<WatchReceipt>();
  f.commands = [command()];
  f.port.apply = () => pending.promise;
  f.event();
  await f.settle();
  assert.equal(f.applied.length, 1);
  f.rotateEpoch();
  f.draft = { ...context(), workspaceKey: "new-account", generation: 2 };
  pending.resolve(protocol.watchReceipt(command(), "saved"));
  await f.settle();
  assert.equal(f.acknowledged.length, 0);
  assert.equal(f.published.length, 1);
});

test("unavailable native bridge and cleanup leave no timers or subscriptions", async (t) => {
  const unavailable = fixture(t, "active", false);
  await unavailable.settle();
  assert.deepEqual(unavailable.calls, []);
  assert.equal(unavailable.timers.size, 0);
  assert.equal(unavailable.appListeners.size, 0);
  assert.equal(unavailable.commandListeners.size, 0);
  const f = fixture(t);
  await f.settle();
  assert.equal(f.timers.size, 1);
  assert.equal(f.appListeners.size, 1);
  assert.equal(f.commandListeners.size, 1);
  f.unmount();
  assert.equal(f.timers.size, 0);
  assert.equal(f.appListeners.size, 0);
  assert.equal(f.commandListeners.size, 0);
  const previous = [...f.calls];
  await f.advance(30 * 60_000);
  assert.deepEqual(f.calls, previous);
});
