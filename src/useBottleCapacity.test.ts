import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as bottleCapacity from "./bottleCapacity";
import type { useBottleCapacity } from "./useBottleCapacity";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

// Run the real hook with deferred storage using the hook-slot VM convention
// from useRecordExpansionDefaults.test.ts; no device or database is accessed.
function fixture() {
  const slots: any[] = [];
  let cursor = 0;
  let dirty = false;
  let unmounted = false;
  let updatesAfterUnmount = 0;
  let effects: (() => void)[] = [];
  let controller!: ReturnType<typeof useBottleCapacity>;
  const reads: ReturnType<typeof deferred<number>>[] = [];
  const writes: {
    value: number;
    result: ReturnType<typeof deferred<void>>;
  }[] = [];
  const same = (a: unknown[], b: unknown[]) =>
    a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const react = {
    useRef(initial: unknown) {
      const i = cursor++;
      return (slots[i] ??= { current: initial });
    },
    useState(initial: unknown) {
      const i = cursor++;
      if (!(i in slots)) {
        slots[i] = {
          value: typeof initial === "function" ? initial() : initial,
          set(next: unknown) {
            if (unmounted) updatesAfterUnmount++;
            slots[i].value =
              typeof next === "function" ? next(slots[i].value) : next;
            dirty = true;
          },
        };
      }
      return [slots[i].value, slots[i].set];
    },
    useCallback(callback: unknown, deps: unknown[]) {
      const i = cursor++;
      if (!slots[i] || !same(slots[i].deps, deps))
        slots[i] = { deps, value: callback };
      return slots[i].value;
    },
    useEffect(effect: () => (() => void) | void, deps: unknown[]) {
      const i = cursor++;
      if (!slots[i] || !same(slots[i].deps, deps)) {
        const previous = slots[i];
        slots[i] = { deps };
        effects.push(() => {
          previous?.cleanup?.();
          slots[i].cleanup = effect();
        });
      }
    },
  };
  const dependencies: Record<string, unknown> = {
    react,
    "./bottleCapacity": bottleCapacity,
    "./storage": {
      loadBottleCapacity() {
        const result = deferred<number>();
        reads.push(result);
        return result.promise;
      },
      saveBottleCapacity(value: number) {
        const result = deferred<void>();
        writes.push({ value, result });
        return result.promise;
      },
    },
  };
  const module = {
    exports: {} as { useBottleCapacity: typeof useBottleCapacity },
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/useBottleCapacity.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Error,
      require(name: string) {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  function render() {
    if (unmounted) return;
    cursor = 0;
    dirty = false;
    controller = module.exports.useBottleCapacity();
    const pendingEffects = effects;
    effects = [];
    pendingEffects.forEach((effect) => effect());
  }
  async function settle() {
    for (let i = 0; i < 10; i++) {
      if (dirty) render();
      await Promise.resolve();
    }
    if (dirty) render();
  }
  render();
  return {
    reads,
    writes,
    settle,
    current: () => controller,
    updatesAfterUnmount: () => updatesAfterUnmount,
    unmount() {
      slots.forEach((slot) => slot?.cleanup?.());
      unmounted = true;
    },
  };
}

test("bottle capacity stays unready and never writes before deferred hydration completes", async () => {
  const f = fixture();
  assert.equal(f.reads.length, 1);
  assert.equal(f.current().capacity, 250);
  assert.equal(f.current().ready, false);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  await assert.rejects(f.current().save(300), /bottle_capacity_not_ready/);
  assert.equal(f.writes.length, 0);
  f.reads[0].resolve(330);
  await f.settle();
  assert.equal(f.current().capacity, 330);
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  assert.equal(f.writes.length, 0);
});

test("bottle capacity read failure stays visible and retry recovers without writing defaults", async () => {
  const f = fixture();
  const failure = new Error("capacity_read_failed");
  f.reads[0].reject(failure);
  await f.settle();
  assert.equal(f.current().ready, false);
  assert.equal(f.current().error, failure);
  assert.equal(f.current().capacity, 250);
  await assert.rejects(f.current().save(300), /bottle_capacity_not_ready/);
  assert.equal(f.writes.length, 0);
  const retry = f.current().reload();
  await f.settle();
  assert.equal(f.current().error, null);
  assert.equal(f.current().ready, false);
  assert.equal(f.reads.length, 2);
  f.reads[1].resolve(180);
  await retry;
  await f.settle();
  assert.equal(f.current().capacity, 180);
  assert.equal(f.current().ready, true);
  assert.equal(f.current().error, null);
  assert.equal(f.writes.length, 0);
});

test("bottle capacity changes only after durable save and rejects concurrent writes", async () => {
  const f = fixture();
  f.reads[0].resolve(180);
  await f.settle();
  const save = f.current().save(300);
  await f.settle();
  assert.equal(f.current().capacity, 180);
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, true);
  assert.equal(f.writes.length, 1);
  assert.equal(f.writes[0].value, 300);
  await assert.rejects(f.current().save(500), /bottle_capacity_saving/);
  await f.current().reload();
  assert.equal(f.reads.length, 1);
  assert.equal(f.writes.length, 1);
  f.writes[0].result.resolve();
  await save;
  await f.settle();
  assert.equal(f.current().capacity, 300);
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
});

test("bottle capacity save failure keeps the prior value and permits retry", async () => {
  const f = fixture();
  f.reads[0].resolve(330);
  await f.settle();
  const save = f.current().save(180);
  f.writes[0].result.reject("capacity_disk_full");
  await assert.rejects(save, /capacity_disk_full/);
  await f.settle();
  assert.equal(f.current().capacity, 330);
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error?.message, "capacity_disk_full");
  const retry = f.current().save(240);
  await f.settle();
  assert.equal(f.current().capacity, 330);
  assert.equal(f.current().saving, true);
  assert.equal(f.current().error, null);
  assert.equal(f.writes.length, 2);
  assert.equal(f.writes[1].value, 240);
  f.writes[1].result.resolve();
  await retry;
  await f.settle();
  assert.equal(f.current().capacity, 240);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
});

for (const outcome of ["success", "failure"] as const) {
  test(`bottle capacity newer read and committed save survive late old read ${outcome}`, async () => {
    const f = fixture();
    const newest = f.current().reload();
    assert.equal(f.reads.length, 2);
    f.reads[1].resolve(180);
    await newest;
    await f.settle();
    assert.equal(f.current().capacity, 180);
    assert.equal(f.current().ready, true);
    const save = f.current().save(330);
    f.writes[0].result.resolve();
    await save;
    await f.settle();
    assert.equal(f.current().capacity, 330);
    if (outcome === "success") f.reads[0].resolve(500);
    else f.reads[0].reject(new Error("stale_capacity_read_failed"));
    await f.settle();
    assert.equal(f.current().capacity, 330);
    assert.equal(f.current().ready, true);
    assert.equal(f.current().saving, false);
    assert.equal(f.current().error, null);
    assert.equal(f.writes.length, 1);
  });
}

test("bottle capacity rejects invalid saves without writing or changing the saved choice", async () => {
  const f = fixture();
  f.reads[0].resolve(330);
  await f.settle();
  const invalidValues = [0, -1, 2001, 250.5, NaN, Infinity, "300", null];
  for (const value of invalidValues) {
    await assert.rejects(
      f.current().save(value as number),
      /bottle_capacity_invalid/,
    );
    await f.settle();
    assert.equal(f.current().capacity, 330);
    assert.equal(f.current().ready, true);
    assert.equal(f.current().saving, false);
    assert.equal(f.current().error, null);
    assert.equal(f.writes.length, 0);
  }
});

test("bottle capacity reload suspends saving and retains the durable choice through read failure and recovery", async () => {
  const f = fixture();
  f.reads[0].resolve(330);
  await f.settle();
  const reload = f.current().reload();
  await f.settle();
  assert.equal(f.current().ready, false);
  assert.equal(f.current().capacity, 330);
  await assert.rejects(f.current().save(180), /bottle_capacity_not_ready/);
  f.reads[1].reject(new Error("reload_failed"));
  await reload;
  await f.settle();
  assert.equal(f.current().ready, false);
  assert.equal(f.current().capacity, 330);
  assert.equal(f.current().error?.message, "reload_failed");
  await assert.rejects(f.current().save(180), /bottle_capacity_not_ready/);
  assert.equal(f.writes.length, 0);
  const retry = f.current().reload();
  f.reads[2].resolve(240);
  await retry;
  await f.settle();
  assert.equal(f.current().ready, true);
  assert.equal(f.current().capacity, 240);
  assert.equal(f.current().error, null);
  assert.equal(f.writes.length, 0);
});

test("bottle capacity unmount ignores late reads and prevents new loads and saves", async () => {
  for (const fails of [false, true]) {
    const f = fixture();
    f.unmount();
    if (fails) f.reads[0].reject(new Error("late_capacity_read_failed"));
    else f.reads[0].resolve(330);
    await f.settle();
    assert.equal(f.updatesAfterUnmount(), 0);
    await f.current().reload();
    await assert.rejects(f.current().save(180), /bottle_capacity_unmounted/);
    assert.equal(f.reads.length, 1);
    assert.equal(f.writes.length, 0);
    assert.equal(f.updatesAfterUnmount(), 0);
  }
});

test("bottle capacity unmount ignores late save results and prevents another save", async () => {
  for (const fails of [false, true]) {
    const f = fixture();
    f.reads[0].resolve(180);
    await f.settle();
    const save = f.current().save(330);
    await f.settle();
    assert.equal(f.current().capacity, 180);
    assert.equal(f.current().saving, true);
    f.unmount();
    if (fails) {
      f.writes[0].result.reject(new Error("late_capacity_save_failed"));
      await assert.rejects(save, /late_capacity_save_failed/);
    } else {
      f.writes[0].result.resolve();
      await save;
    }
    await f.settle();
    assert.equal(f.updatesAfterUnmount(), 0);
    await assert.rejects(f.current().save(500), /bottle_capacity_unmounted/);
    assert.equal(f.writes.length, 1);
    assert.equal(f.updatesAfterUnmount(), 0);
  }
});
