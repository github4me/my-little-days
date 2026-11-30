import assert from "node:assert/strict";
import fs from "node:fs";
import test, { type TestContext } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import type { useForegroundClock } from "./useForegroundClock";

function fixture(
  t: TestContext,
  initialState: string | null = "active",
  initialTime = 45_000,
  initialSeconds = false,
) {
  let now = initialTime;
  let cursor = 0;
  let timerId = 0;
  let unmounted = false;
  let seconds = initialSeconds;
  const ticks: number[] = [];
  let onTick: (value: number) => void = (value) => {
    ticks.push(value);
  };
  const slots: {
    current?: unknown;
    deps?: unknown[];
    cleanup?: (() => void) | void;
  }[] = [];
  const effects: (() => void)[] = [];
  const timers = new Map<number, { at: number; callback: () => void }>();
  const listeners = new Set<(state: string | null) => void>();
  const appState = {
    currentState: initialState,
    addEventListener: (_: string, callback: (state: string | null) => void) => {
      listeners.add(callback);
      return { remove: () => listeners.delete(callback) };
    },
  };
  const dependencies: Record<string, unknown> = {
    react: {
      useRef(initial: unknown) {
        return (slots[cursor++] ??= { current: initial });
      },
      useEffect(effect: () => (() => void) | void, deps: unknown[]) {
        const index = cursor++;
        const previous = slots[index];
        if (
          previous?.deps?.length === deps.length &&
          deps.every((value, i) => Object.is(value, previous.deps![i]))
        )
          return;
        slots[index] = { deps };
        effects.push(() => {
          previous?.cleanup?.();
          slots[index].cleanup = effect();
        });
      },
    },
    "react-native": { AppState: appState },
  };
  const module = {
    exports: {} as { useForegroundClock: typeof useForegroundClock },
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/useForegroundClock.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Date: { now: () => now },
      setTimeout(callback: () => void, delay: number) {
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
  function render() {
    cursor = 0;
    module.exports.useForegroundClock(onTick, seconds);
    effects.splice(0).forEach((effect) => effect());
  }
  function unmount() {
    if (unmounted) return;
    unmounted = true;
    slots.forEach((slot) => slot.cleanup?.());
  }
  t.after(unmount);
  render();
  return {
    ticks,
    timers,
    listeners,
    unmount,
    change(next: { seconds?: boolean; onTick?: (value: number) => void }) {
      if (next.seconds !== undefined) seconds = next.seconds;
      if (next.onTick) onTick = next.onTick;
      render();
    },
    state(value: string | null, notify = true) {
      appState.currentState = value;
      if (notify) listeners.forEach((callback) => callback(value));
    },
    setClock(value: number) {
      now = value;
    },
    advance(milliseconds: number) {
      const end = now + milliseconds;
      for (let guard = 0; guard < 500; guard++) {
        const next = [...timers.entries()]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) {
          now = end;
          return;
        }
        now = next[1].at;
        timers.delete(next[0]);
        next[1].callback();
      }
      assert.fail("Runaway foreground clock scheduling");
    },
  };
}

test("idle foreground clock refreshes immediately and only at minute boundaries", (t) => {
  const f = fixture(t);
  assert.deepEqual(f.ticks, [45_000]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [60_000],
  );
  f.advance(14_999);
  assert.deepEqual(f.ticks, [45_000]);
  f.advance(1);
  assert.deepEqual(f.ticks, [45_000, 60_000]);
  f.advance(1);
  assert.deepEqual(f.ticks, [45_000, 60_000]);
  f.advance(59_999);
  assert.deepEqual(f.ticks, [45_000, 60_000, 120_000]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [180_000],
  );
});

test("mounting at an exact minute schedules the next minute without a zero-delay loop", (t) => {
  const f = fixture(t, "active", 60_000);
  assert.deepEqual(f.ticks, [60_000]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [120_000],
  );
  f.advance(60_000);
  assert.deepEqual(f.ticks, [60_000, 120_000]);
  assert.equal(f.timers.size, 1);
});

test("seconds mode refreshes at second boundaries and switching cadence replaces the timer", (t) => {
  const f = fixture(t, "active", 45_250, true);
  assert.deepEqual(f.ticks, [45_250]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [46_000],
  );
  f.advance(749);
  assert.deepEqual(f.ticks, [45_250]);
  f.advance(1);
  assert.deepEqual(f.ticks, [45_250, 46_000]);
  const oldSecondTimer = [...f.timers.values()][0].callback;
  f.change({ seconds: false });
  assert.deepEqual(f.ticks, [45_250, 46_000, 46_000]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [60_000],
  );
  oldSecondTimer();
  assert.deepEqual(f.ticks, [45_250, 46_000, 46_000]);
  assert.equal(f.timers.size, 1);
  f.advance(13_999);
  assert.equal(f.ticks.length, 3);
  f.advance(1);
  assert.deepEqual(f.ticks, [45_250, 46_000, 46_000, 60_000]);
  const oldMinuteTimer = [...f.timers.values()][0].callback;
  f.change({ seconds: true });
  oldMinuteTimer();
  assert.deepEqual(f.ticks, [45_250, 46_000, 46_000, 60_000, 60_000]);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [61_000],
  );
  f.advance(1_000);
  assert.equal(f.ticks.at(-1), 61_000);
  assert.equal(f.timers.size, 1);
});

test("repeated active events leave one subscription and one scheduled tick", (t) => {
  const f = fixture(t);
  const stale = [...f.timers.values()][0].callback;
  f.state("active");
  f.state("active");
  const before = [...f.ticks];
  stale();
  assert.deepEqual(f.ticks, before);
  assert.equal(f.listeners.size, 1);
  assert.deepEqual(
    [...f.timers.values()].map((timer) => timer.at),
    [60_000],
  );
  f.advance(15_000);
  assert.deepEqual(f.ticks, [...before, 60_000]);
  assert.equal(f.timers.size, 1);
});

for (const state of ["inactive", "background", "unknown", null]) {
  test(`foreground clock does not start while AppState is ${state}`, (t) => {
    const f = fixture(t, state, 45_000, true);
    assert.deepEqual(f.ticks, []);
    assert.equal(f.timers.size, 0);
    f.advance(120_000);
    assert.deepEqual(f.ticks, []);
    assert.equal(f.timers.size, 0);
    f.state("active");
    assert.deepEqual(f.ticks, [165_000]);
    assert.deepEqual(
      [...f.timers.values()].map((timer) => timer.at),
      [166_000],
    );
  });

  test(`foreground clock cancels ticks on ${state} and resumes with current wall time`, (t) => {
    const f = fixture(t);
    const stale = [...f.timers.values()][0].callback;
    f.state(state);
    assert.equal(f.timers.size, 0);
    f.advance(120_500);
    stale();
    assert.deepEqual(f.ticks, [45_000]);
    assert.equal(f.timers.size, 0);
    f.state("active");
    assert.deepEqual(f.ticks, [45_000, 165_500]);
    assert.deepEqual(
      [...f.timers.values()].map((timer) => timer.at),
      [180_000],
    );
    stale();
    assert.deepEqual(f.ticks, [45_000, 165_500]);
    assert.equal(f.timers.size, 1);
    f.advance(14_500);
    assert.deepEqual(f.ticks, [45_000, 165_500, 180_000]);
  });
}

test("clock uses the latest callback without creating a timer or stale callback on render", (t) => {
  const f = fixture(t);
  const latest: number[] = [];
  const timer = [...f.timers.keys()][0];
  f.change({ onTick: (value) => latest.push(value) });
  assert.deepEqual(f.ticks, [45_000]);
  assert.deepEqual(latest, []);
  assert.deepEqual([...f.timers.keys()], [timer]);
  f.advance(15_000);
  assert.deepEqual(f.ticks, [45_000]);
  assert.deepEqual(latest, [60_000]);
});

test("unmount removes lifecycle listeners and rejects an already queued timer", (t) => {
  const f = fixture(t);
  const stale = [...f.timers.values()][0].callback;
  f.unmount();
  assert.equal(f.listeners.size, 0);
  assert.equal(f.timers.size, 0);
  f.setClock(60_000);
  stale();
  f.state("active");
  assert.deepEqual(f.ticks, [45_000]);
  assert.equal(f.timers.size, 0);
});

test("a queued tick cannot publish after AppState changes before the lifecycle event arrives", (t) => {
  const f = fixture(t);
  const [id, timer] = [...f.timers.entries()][0];
  f.state("background", false);
  f.setClock(60_000);
  f.timers.delete(id);
  timer.callback();
  assert.deepEqual(f.ticks, [45_000]);
  assert.equal(f.timers.size, 0);
  f.setClock(75_500);
  f.state("active");
  assert.deepEqual(f.ticks, [45_000, 75_500]);
  assert.deepEqual(
    [...f.timers.values()].map((item) => item.at),
    [120_000],
  );
});

test("a delayed foreground tick reports fresh wall time and realigns the next minute", (t) => {
  const f = fixture(t);
  const [id, timer] = [...f.timers.entries()][0];
  f.timers.delete(id);
  f.setClock(75_500);
  timer.callback();
  assert.deepEqual(f.ticks, [45_000, 75_500]);
  assert.deepEqual(
    [...f.timers.values()].map((item) => item.at),
    [120_000],
  );
});

test("App requests second ticks only for a visible running feed on Today", () => {
  const source = ts.createSourceFile(
    "App.tsx",
    fs.readFileSync("App.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const calls: ts.CallExpression[] = [];
  function visit(node: ts.Node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "useForegroundClock"
    )
      calls.push(node);
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].arguments[0].getText(source), "setNow");
  const eligibility = calls[0].arguments[1].getText(source);
  const visible = {
    tab: "today",
    editor: null,
    deleting: null,
    finishingFeed: null,
    state: { entries: [{ type: "feed", feedRunning: true }] },
  };
  const evaluate = (overrides: Record<string, unknown>) =>
    vm.runInNewContext(`(${eligibility})`, { ...visible, ...overrides });
  assert.equal(evaluate({}), true);
  for (const tab of ["care", "records", "growth", "more"])
    assert.equal(evaluate({ tab }), false, `hidden Today on ${tab}`);
  for (const overlay of ["editor", "deleting", "finishingFeed"])
    assert.equal(evaluate({ [overlay]: {} }), false, overlay);
  for (const state of [
    null,
    { entries: [] },
    { entries: [{ type: "feed", feedRunning: false }] },
    { entries: [{ type: "feed" }] },
    { entries: [{ type: "sleep", feedRunning: true }] },
  ])
    assert.equal(evaluate({ state }), false, JSON.stringify(state));
  assert.equal(
    evaluate({
      state: {
        entries: [{ type: "sleep" }, { type: "feed", feedRunning: true }],
      },
    }),
    true,
  );
});
