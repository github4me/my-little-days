import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as preferences from "./recordPreferences";
import type { RecordExpansionDefaults } from "./recordPreferences";
import type { useRecordExpansionDefaults } from "./useRecordExpansionDefaults";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

// The real hook runs against deferred native storage and the same hook-slot VM
// convention as supportProvider.test.ts; no database or device is accessed.
function fixture() {
  const slots: any[] = [];
  let cursor = 0;
  let dirty = false;
  let unmounted = false;
  let updatesAfterUnmount = 0;
  let effects: (() => void)[] = [];
  let controller!: ReturnType<typeof useRecordExpansionDefaults>;
  const reads: ReturnType<typeof deferred<RecordExpansionDefaults>>[] = [];
  const writes: {
    value: RecordExpansionDefaults;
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
    "./recordPreferences": preferences,
    "./storage": {
      loadRecordExpansionDefaults() {
        const result = deferred<RecordExpansionDefaults>();
        reads.push(result);
        return result.promise;
      },
      saveRecordExpansionDefaults(value: RecordExpansionDefaults) {
        const result = deferred<void>();
        writes.push({ value, result });
        return result.promise;
      },
    },
  };
  const module = {
    exports: {} as {
      useRecordExpansionDefaults: typeof useRecordExpansionDefaults;
    },
  };
  vm.runInNewContext(
    ts.transpileModule(
      fs.readFileSync("src/useRecordExpansionDefaults.ts", "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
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
    controller = module.exports.useRecordExpansionDefaults();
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

const expanded = { overview: true, rhythm: true, pastDays: true };
const mixed = { overview: true, rhythm: false, pastDays: true };
const collapsed = { overview: false, rhythm: false, pastDays: false };

test("record preference hook remains unready until deferred device hydration completes", async () => {
  const f = fixture();
  assert.equal(f.reads.length, 1);
  assert.equal(f.current().ready, false);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  assert.deepEqual(f.current().defaults, collapsed);
  await assert.rejects(f.current().save(expanded), /not_ready/);
  assert.equal(f.writes.length, 0);
  f.reads[0].resolve(expanded);
  await f.settle();
  assert.equal(f.current().ready, true);
  assert.deepEqual(f.current().defaults, expanded);
  assert.equal(f.writes.length, 0);
});

test("record preference read failure remains visible and reload recovers without writing defaults", async () => {
  const f = fixture();
  f.reads[0].reject(new Error("read_failed"));
  await f.settle();
  assert.equal(f.current().ready, false);
  assert.equal(f.current().error?.message, "read_failed");
  assert.deepEqual(f.current().defaults, collapsed);
  await assert.rejects(f.current().save(expanded), /not_ready/);
  assert.equal(f.writes.length, 0);
  const retry = f.current().reload();
  f.reads[1].resolve(mixed);
  await retry;
  await f.settle();
  assert.equal(f.current().ready, true);
  assert.equal(f.current().error, null);
  assert.deepEqual(f.current().defaults, mixed);
  const failedReload = f.current().reload();
  f.reads[2].reject("later_read_failed");
  await failedReload;
  await f.settle();
  assert.equal(f.current().ready, false);
  assert.equal(f.current().error?.message, "later_read_failed");
  assert.deepEqual(f.current().defaults, mixed);
  assert.equal(f.writes.length, 0);
});

test("record preference reload ignores older successful and failed reads", async () => {
  for (const lateFailure of [false, true]) {
    const f = fixture();
    const newest = f.current().reload();
    f.reads[1].resolve(mixed);
    await newest;
    await f.settle();
    if (lateFailure) f.reads[0].reject(new Error("stale_failure"));
    else f.reads[0].resolve(expanded);
    await f.settle();
    assert.equal(f.current().ready, true);
    assert.equal(f.current().error, null);
    assert.deepEqual(f.current().defaults, mixed);
  }
});

test("record preference save exposes only durable choices and rejects concurrent writes", async () => {
  const f = fixture();
  f.reads[0].resolve(collapsed);
  await f.settle();
  const next = { ...mixed };
  const save = f.current().save(next);
  next.overview = false;
  await f.settle();
  assert.equal(f.current().saving, true);
  assert.equal(f.current().ready, true);
  assert.deepEqual(f.current().defaults, collapsed);
  assert.deepEqual(f.writes[0].value, mixed);
  await assert.rejects(f.current().save(expanded), /saving/);
  await f.current().reload();
  assert.equal(f.reads.length, 1);
  assert.equal(f.writes.length, 1);
  f.writes[0].result.resolve();
  await save;
  await f.settle();
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  assert.deepEqual(f.current().defaults, mixed);
});

test("record preference save failure preserves the previous choice, rethrows, and permits retry", async () => {
  const f = fixture();
  f.reads[0].resolve(mixed);
  await f.settle();
  const save = f.current().save(expanded);
  f.writes[0].result.reject(new Error("disk_full"));
  await assert.rejects(save, /disk_full/);
  await f.settle();
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error?.message, "disk_full");
  assert.deepEqual(f.current().defaults, mixed);
  const retry = f.current().save(collapsed);
  f.writes[1].result.resolve();
  await retry;
  await f.settle();
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  assert.deepEqual(f.current().defaults, collapsed);
});

test("record preference late hydration cannot overwrite a newer committed save", async () => {
  const f = fixture();
  const newest = f.current().reload();
  f.reads[1].resolve(collapsed);
  await newest;
  await f.settle();
  const save = f.current().save(mixed);
  f.writes[0].result.resolve();
  await save;
  f.reads[0].resolve(expanded);
  await f.settle();
  assert.equal(f.current().ready, true);
  assert.equal(f.current().saving, false);
  assert.equal(f.current().error, null);
  assert.deepEqual(f.current().defaults, mixed);
});

test("record preference hook ignores reads and writes after unmount", async () => {
  const loading = fixture();
  loading.unmount();
  loading.reads[0].resolve(expanded);
  await loading.settle();
  assert.equal(loading.updatesAfterUnmount(), 0);
  await loading.current().reload();
  await assert.rejects(loading.current().save(mixed), /unmounted/);
  assert.equal(loading.reads.length, 1);
  assert.equal(loading.writes.length, 0);

  for (const fails of [false, true]) {
    const saving = fixture();
    saving.reads[0].resolve(mixed);
    await saving.settle();
    const save = saving.current().save(expanded);
    saving.unmount();
    if (fails) {
      saving.writes[0].result.reject(new Error("late_save_failure"));
      await assert.rejects(save, /late_save_failure/);
    } else {
      saving.writes[0].result.resolve();
      await save;
    }
    await saving.settle();
    assert.equal(saving.updatesAfterUnmount(), 0);
  }
});
