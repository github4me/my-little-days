import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as catalog from "./support/catalog";
import * as purchaseState from "./support/purchaseState";
import * as coordinator from "./support/purchaseCoordinator";
import * as priceQuote from "./support/priceQuote";
import type {
  SupportPurchaseStore,
  SupportStoreCallbacks,
  SupportStoreTransaction,
  SupportStoreProduct,
} from "./support/storeTypes";

const productId = catalog.SUPPORT_PRODUCT_IDS[1];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function provider() {
  const slots: any[] = [];
  let cursor = 0;
  let dirty = false;
  let effects: (() => void)[] = [];
  let controller: any;
  let callbacks!: SupportStoreCallbacks;
  let foreground!: (state: string) => void;
  let uuid = 0;
  let finishFails = false;
  let productReads = 0;
  let productReadOverride: (() => Promise<SupportStoreProduct[]>) | null = null;
  let products: SupportStoreProduct[] = catalog.SUPPORT_PRODUCT_IDS.map(
    (id) => ({
      productId: id,
      displayPrice: "$3.99",
      price: 3.99,
      currency: "AUD",
      storefront: "AUS",
    }),
  );
  const unfinished = new Map<string, SupportStoreTransaction>();
  const finished: string[] = [];
  const requests: {
    productId: string;
    attemptId: string;
    result: ReturnType<typeof deferred<SupportStoreTransaction | null>>;
  }[] = [];
  const store: SupportPurchaseStore = {
    supported: true,
    async start(value) {
      callbacks = value;
    },
    async stop() {},
    async getProducts() {
      productReads++;
      return productReadOverride ? productReadOverride() : products;
    },
    requestPurchase(id, attemptId) {
      const result = deferred<SupportStoreTransaction | null>();
      requests.push({ productId: id, attemptId, result });
      return result.promise.then((value) => {
        if (value) unfinished.set(value.transactionId, value);
        return value;
      });
    },
    async getUnfinishedTransactions() {
      return [...unfinished.values()];
    },
    async finishTransaction(id) {
      finished.push(id);
      if (finishFails) throw new Error("synthetic finish interruption");
      unfinished.delete(id);
    },
  };
  const same = (a: unknown[], b: unknown[]) =>
    a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const memo = (factory: () => unknown, deps: unknown[]) => {
    const i = cursor++;
    if (!slots[i] || !same(slots[i].deps, deps))
      slots[i] = { deps, value: factory() };
    return slots[i].value;
  };
  const react = {
    createElement: (type: unknown, props: object, ...children: unknown[]) => ({
      type,
      props: { ...props, children },
    }),
    createContext: () => ({ Provider: "context" }),
    useMemo: memo,
    useCallback: (callback: unknown, deps: unknown[]) =>
      memo(() => callback, deps),
    useRef: (initial: unknown) => {
      const i = cursor++;
      return (slots[i] ??= { current: initial });
    },
    useState: (initial: any) => {
      const i = cursor++;
      if (!(i in slots)) {
        slots[i] = {
          value: typeof initial === "function" ? initial() : initial,
          set: (next: any) => {
            slots[i].value =
              typeof next === "function" ? next(slots[i].value) : next;
            dirty = true;
          },
        };
      }
      return [slots[i].value, slots[i].set];
    },
    useReducer: (reducer: any, initial: any, init: any) => {
      const i = cursor++;
      if (!(i in slots)) {
        slots[i] = {
          value: init(initial),
          dispatch: (action: any) => {
            slots[i].value = reducer(slots[i].value, action);
            dirty = true;
          },
        };
      }
      return [slots[i].value, slots[i].dispatch];
    },
    useEffect: (effect: () => (() => void) | void, deps: unknown[]) => {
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
    "react-native": {
      Platform: { OS: "ios" },
      AppState: {
        currentState: "active",
        addEventListener: (_event: string, listener: typeof foreground) => {
          foreground = listener;
          return { remove() {} };
        },
      },
    },
    "expo-crypto": {
      randomUUID: () =>
        `00000000-0000-4000-8000-${String(++uuid).padStart(12, "0")}`,
    },
    "./catalog": catalog,
    "./purchaseState": purchaseState,
    "./purchaseCoordinator": coordinator,
    "./priceQuote": priceQuote,
    "./release": { SUPPORT_PURCHASES_ENABLED: true },
    "./store": { createSupportPurchaseStore: () => store },
  };
  const module = { exports: {} as any };
  vm.runInNewContext(
    ts.transpileModule(
      fs.readFileSync("src/support/SupportPurchaseProvider.tsx", "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.React,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      },
    ).outputText,
    {
      module,
      exports: module.exports,
      require(name: string) {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  const Enabled = module.exports.SupportPurchaseProvider({
    children: "app",
  }).type;
  function render() {
    cursor = 0;
    dirty = false;
    controller = Enabled({ children: "app" }).props.value;
    const pendingEffects = effects;
    effects = [];
    pendingEffects.forEach((effect) => effect());
  }
  async function settle() {
    // Drain only microtasks from the mocked store; no clock/network dependence.
    for (let i = 0; i < 30; i++) {
      if (dirty) render();
      await Promise.resolve();
    }
    if (dirty) render();
  }
  render();
  return {
    requests,
    productReads: () => productReads,
    setProducts(next: SupportStoreProduct[]) {
      products = next;
    },
    products: () => products,
    setProductRead(read: (() => Promise<SupportStoreProduct[]>) | null) {
      productReadOverride = read;
    },
    finished,
    settle,
    controller: () => controller,
    async ready() {
      await settle();
      controller.setScreenActive(true);
      await controller.reloadProducts();
      await settle();
      controller.selectProduct(productId);
      await settle();
      assert.equal(controller.canPurchase, true);
    },
    async select() {
      controller.selectProduct(productId);
      await settle();
    },
    emit(transaction: SupportStoreTransaction) {
      unfinished.set(transaction.transactionId, transaction);
      callbacks.onTransaction(transaction);
    },
    error(code: string) {
      callbacks.onError({ code, productId });
    },
    foreground() {
      foreground("active");
    },
    background() {
      foreground("background");
    },
    unmount() {
      slots.forEach((slot) => slot?.cleanup?.());
    },
    setFinishFailure(value: boolean) {
      finishFails = value;
    },
  };
}

function transaction(
  id: string,
  attemptId?: string,
  overrides: Partial<SupportStoreTransaction> = {},
): SupportStoreTransaction {
  return {
    sourceId: id,
    transactionId: id,
    productId,
    quantity: 1,
    purchaseState: "purchased",
    store: "apple",
    transactionDate: 1_800_000_000_000,
    hasSignedTransaction: true,
    environment: "Sandbox",
    appBundleId: catalog.SUPPORT_APP_BUNDLE_ID,
    attemptId,
    ...overrides,
  };
}

test("enabled provider correlates deferred approval without adopting an older same-SKU transaction", async () => {
  const view = provider();
  await view.ready();
  const purchase = view.controller().purchase();
  await view.settle();
  const request = view.requests[0];
  request.result.reject({ code: "deferred-payment", productId });
  await purchase;
  await view.settle();
  assert.equal(view.controller().status.kind, "pending");
  assert.equal(view.controller().canPurchase, false);

  view.emit(transaction("legacy-without-token"));
  view.emit(transaction("older", "ffffffff-ffff-4fff-8fff-ffffffffffff"));
  view.emit(
    transaction("different-tier", request.attemptId, {
      productId: catalog.SUPPORT_PRODUCT_IDS[0],
    }),
  );
  await view.settle();
  assert.deepEqual(view.finished, [
    "legacy-without-token",
    "older",
    "different-tier",
  ]);
  assert.equal(view.controller().status.kind, "pending");
  view.foreground();
  await view.settle();
  assert.equal(
    view.controller().status.kind,
    "pending",
    "empty unfinished list cannot cancel Ask to Buy",
  );

  view.emit(transaction("approved", request.attemptId.toUpperCase()));
  await view.settle();
  assert.deepEqual(view.finished, [
    "legacy-without-token",
    "older",
    "different-tier",
    "approved",
  ]);
  assert.equal(view.controller().status.kind, "success");
  await view.select();
  assert.equal(view.controller().canPurchase, true);
  assert.equal(
    view.requests.length,
    1,
    "approval recovery never requests another payment",
  );
});

test("enabled provider ignores stale global errors and a late request rejection after exact approval", async () => {
  const view = provider();
  await view.ready();
  const first = view.controller().purchase();
  await view.settle();
  const original = view.requests[0];
  view.emit(transaction("first", original.attemptId));
  await view.settle();
  assert.equal(view.controller().status.kind, "success");
  await view.select();
  const second = view.controller().purchase();
  await view.settle();
  assert.notEqual(view.requests[1].attemptId, original.attemptId);
  original.result.reject({ code: "user-cancelled", productId });
  view.error("user-cancelled");
  await first;
  await view.settle();
  assert.equal(view.controller().status.kind, "purchasing");
  assert.equal(view.controller().canPurchase, false);
  view.requests[1].result.resolve(
    transaction("second", view.requests[1].attemptId),
  );
  await second;
  await view.settle();
  assert.equal(view.controller().status.kind, "success");
  assert.deepEqual(view.finished, ["first", "second"]);
});

test("enabled provider retries finishing only the exact approved transaction and deduplicates replays", async () => {
  const view = provider();
  await view.ready();
  view.setFinishFailure(true);
  const purchase = view.controller().purchase();
  await view.settle();
  const approved = transaction("retry-finish", view.requests[0].attemptId);
  view.requests[0].result.resolve(approved);
  await purchase;
  await view.settle();
  assert.equal(
    view.controller().status.messageKey,
    "support.status.processing",
  );
  assert.equal(view.controller().canPurchase, false);
  view.setFinishFailure(false);
  view.foreground();
  await view.settle();
  assert.equal(view.controller().status.kind, "success");
  view.emit(approved);
  await view.settle();
  assert.deepEqual(view.finished, ["retry-finish", "retry-finish"]);
  assert.equal(view.requests.length, 1);
});

test("enabled provider blocks rapid repeat taps and quietly unlocks the originating cancellation", async () => {
  const view = provider();
  await view.ready();
  const first = view.controller().purchase();
  const second = view.controller().purchase();
  await view.settle();
  assert.equal(view.requests.length, 1);
  view.requests[0].result.reject({ code: "user-cancelled", productId });
  await Promise.all([first, second]);
  await view.settle();
  assert.equal(view.controller().status.kind, "cancelled");
  assert.equal(view.controller().canPurchase, true);
  assert.deepEqual(view.finished, []);
});

test("enabled provider rejects unverified approval and unrelated products without finishing them", async () => {
  const view = provider();
  await view.ready();
  const purchase = view.controller().purchase();
  await view.settle();
  const request = view.requests[0];
  request.result.reject({ code: "deferred-payment", productId });
  await purchase;
  await view.settle();
  view.emit(
    transaction("other-feature", request.attemptId, {
      productId: "com.example.other",
    }),
  );
  await view.settle();
  assert.equal(view.controller().status.kind, "pending");
  view.emit(
    transaction("unverified", request.attemptId, {
      hasSignedTransaction: false,
    }),
  );
  await view.settle();
  assert.equal(view.controller().status.kind, "error");
  assert.equal(view.controller().status.reason, "verification");
  assert.equal(view.controller().canPurchase, false);
  assert.deepEqual(view.finished, []);
});

test("price safeguard refreshes before checkout and requires another tap for price currency or storefront changes", async (t) => {
  for (const [name, change] of Object.entries({
    amount: { price: 5.99, displayPrice: "$5.99" },
    currency: { currency: "USD" },
    storefront: { storefront: "USA" },
    formatting: { displayPrice: "A$3.99" },
  })) {
    await t.test(name, async () => {
      const view = provider();
      await view.ready();
      view.setProducts(
        view.products().map((product) => ({ ...product, ...change })),
      );
      await view.controller().purchase();
      await view.settle();
      assert.equal(view.productReads(), 2);
      assert.equal(
        view.requests.length,
        0,
        "changed quote must never open checkout",
      );
      assert.equal(view.controller().status.kind, "price-changed");
      assert.equal(view.controller().canPurchase, true);
      const row = view
        .controller()
        .products.find((product: any) => product.id === productId);
      assert.ok(row.displayPrice.includes(change.currency ?? "AUD"));
      const retry = view.controller().purchase();
      await view.settle();
      assert.equal(view.productReads(), 3, "second tap must also refresh");
      assert.equal(view.requests.length, 1);
      view.requests[0].result.reject({ code: "user-cancelled", productId });
      await retry;
      await view.settle();
      assert.equal(view.controller().status.kind, "cancelled");
    });
  }
});

test("price safeguard blocks failed missing and malformed quotes until reload succeeds", async (t) => {
  for (const scenario of [
    "offline",
    "missing",
    "currency",
    "price",
    "storefront",
    "duplicate",
  ]) {
    await t.test(scenario, async () => {
      const view = provider();
      await view.ready();
      const valid = view.products();
      if (scenario === "offline")
        view.setProductRead(async () => {
          throw new Error("offline");
        });
      else if (scenario === "missing") view.setProducts([]);
      else if (scenario === "duplicate") view.setProducts([...valid, valid[1]]);
      else
        view.setProducts(
          valid.map((product) => ({
            ...product,
            [scenario]: scenario === "price" ? NaN : "",
          })),
        );
      await view.controller().purchase();
      await view.settle();
      assert.equal(view.requests.length, 0);
      assert.equal(view.controller().status.reason, "price");
      assert.equal(view.controller().canPurchase, false);
      assert.ok(
        view
          .controller()
          .products.every((product: any) => product.displayPrice === null),
      );
      await view.controller().purchase();
      assert.equal(view.requests.length, 0);
      view.setProductRead(null);
      view.setProducts(valid);
      await view.controller().reloadProducts();
      await view.settle();
      assert.equal(
        view.controller().canPurchase,
        false,
        "reload does not choose an amount or purchase",
      );
      await view.select();
      assert.equal(view.controller().canPurchase, true);
    });
  }
});

test("price safeguard times out without payment and ignores the late catalog result", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const view = provider();
  await view.ready();
  const read = deferred<SupportStoreProduct[]>();
  view.setProductRead(() => read.promise);
  const purchase = view.controller().purchase();
  await view.settle();
  assert.equal(view.controller().status.kind, "checking-price");
  assert.equal(view.controller().canPurchase, false);
  t.mock.timers.tick(15_000);
  await purchase;
  await view.settle();
  assert.equal(view.controller().status.reason, "price");
  read.resolve(view.products());
  await view.settle();
  assert.equal(view.requests.length, 0);
  assert.equal(view.controller().canPurchase, false);
});

test("price safeguard cancels a check when leaving the page backgrounding or unmounting", async (t) => {
  for (const scenario of ["page", "background", "unmount"]) {
    await t.test(scenario, async () => {
      const view = provider();
      await view.ready();
      const read = deferred<SupportStoreProduct[]>();
      view.setProductRead(() => read.promise);
      const purchase = view.controller().purchase();
      await view.settle();
      if (scenario === "page") view.controller().setScreenActive(false);
      if (scenario === "background") view.background();
      if (scenario === "unmount") view.unmount();
      read.resolve(view.products());
      await purchase;
      await view.settle();
      assert.equal(view.requests.length, 0);
    });
  }
});

test("price safeguard refreshes on foreground only for the visible coffee page", async () => {
  const view = provider();
  await view.ready();
  view.background();
  view.setProducts(
    view
      .products()
      .map((product) => ({ ...product, price: 1.99, displayPrice: "$1.99" })),
  );
  view.foreground();
  await view.settle();
  assert.equal(view.productReads(), 2);
  assert.equal(view.controller().products[1].displayPrice, "$1.99 AUD");
  assert.equal(view.requests.length, 0);
  view.controller().setScreenActive(false);
  view.background();
  view.foreground();
  await view.settle();
  assert.equal(view.productReads(), 2);
});

test("price safeguard ignores an older catalog refresh and blocks synchronous stale taps", async () => {
  const view = provider();
  await view.ready();
  const older = deferred<SupportStoreProduct[]>();
  view.setProductRead(() => older.promise);
  const first = view.controller().reloadProducts();
  await view.controller().purchase();
  assert.equal(
    view.requests.length,
    0,
    "read lock precedes the React busy render",
  );
  await view.settle();
  view.setProductRead(null);
  view.setProducts(
    view
      .products()
      .map((product) => ({ ...product, price: 5.99, displayPrice: "$5.99" })),
  );
  await view.controller().reloadProducts();
  await view.settle();
  older.resolve(
    view
      .products()
      .map((product) => ({ ...product, displayPrice: "$1.99", price: 1.99 })),
  );
  await first;
  await view.settle();
  assert.equal(view.controller().products[1].displayPrice, "$5.99 AUD");
  assert.equal(view.requests.length, 0);
});

test("iOS price reads retain currency reject storefront changes and serialize fresh native fetches", async () => {
  const reads: ReturnType<typeof deferred<any[]>>[] = [];
  let storefront = "AUS";
  const module = { exports: {} as any };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/support/store.ios.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      require(name: string) {
        assert.equal(name, "expo-iap");
        return {
          getStorefront: async () => storefront,
          fetchProducts: () => {
            const read = deferred<any[]>();
            reads.push(read);
            return read.promise;
          },
        };
      },
    },
  );
  const store =
    module.exports.createSupportPurchaseStore() as SupportPurchaseStore;
  const product = {
    id: productId,
    displayPrice: "$3.99",
    price: 3.99,
    currency: "AUD",
  };
  const first = store.getProducts([productId]);
  const second = store.getProducts([productId]);
  for (let i = 0; i < 10; i++) await Promise.resolve();
  assert.equal(reads.length, 1);
  storefront = "USA";
  reads[0].resolve([product]);
  await assert.rejects(first, /support_storefront_changed/);
  for (let i = 0; i < 10; i++) await Promise.resolve();
  assert.equal(
    reads.length,
    2,
    "queued read fetches anew rather than sharing stale metadata",
  );
  reads[1].resolve([{ ...product, currency: "USD" }]);
  const result = await second;
  assert.equal(result[0].currency, "USD");
  assert.equal(result[0].storefront, "USA");
  assert.equal(result[0].price, 3.99);
  assert.equal(result[0].displayPrice, "$3.99");
});

test("price safeguard refreshes after an interrupted check returns without opening checkout", async (t) => {
  for (const scenario of ["foreground", "reopen"]) {
    await t.test(scenario, async () => {
      const view = provider();
      await view.ready();
      const read = deferred<SupportStoreProduct[]>();
      view.setProductRead(() => read.promise);
      const purchase = view.controller().purchase();
      await view.settle();
      if (scenario === "foreground") {
        view.background();
        view.foreground();
      } else {
        view.controller().setScreenActive(false);
        view.controller().setScreenActive(true);
        await view.controller().reloadProducts();
      }
      view.setProductRead(null);
      read.resolve(view.products());
      await purchase;
      await view.settle();
      assert.equal(view.productReads(), 3);
      assert.equal(view.requests.length, 0);
      assert.equal(view.controller().status.kind, "ready");
      assert.equal(view.controller().selectedProductId, null);
      assert.equal(view.controller().canPurchase, false);
    });
  }
});

test("price safeguard notice never masks recovered transaction finalizing or success", async () => {
  const view = provider();
  await view.ready();
  view.setProducts(
    view
      .products()
      .map((product) => ({ ...product, price: 5.99, displayPrice: "$5.99" })),
  );
  await view.controller().purchase();
  await view.settle();
  assert.equal(view.controller().status.kind, "price-changed");
  view.setFinishFailure(true);
  view.emit(
    transaction(
      "recovered-after-price-change",
      "ffffffff-ffff-4fff-8fff-ffffffffffff",
    ),
  );
  await view.settle();
  assert.equal(view.controller().status.kind, "pending");
  assert.equal(
    view.controller().status.messageKey,
    "support.status.processing",
  );
  assert.equal(view.controller().canPurchase, false);
  view.setFinishFailure(false);
  view.foreground();
  await view.settle();
  assert.equal(view.controller().status.kind, "success");
  assert.equal(view.requests.length, 0);
});
