import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as contract from "./aiSleep";
import * as accessContract from "./aiSleepAccess";
import * as coordinatorModule from "./aiSleepCoordinator";
import * as jobContract from "./aiSleepJobs";
import { AiSleepJobCoordinator } from "./aiSleepJobCoordinator";
import type { AiSleepJobSession } from "./aiSleepJobStorageCore";
import type { AiSleepAccess } from "./aiSleepAccess";
import type { useAiSleep } from "./useAiSleep";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const capability = {
  enabled: true,
  consentVersion: "sleep-ai-v1",
  provider: "OpenAI",
  requiresSignIn: true,
  wholeDaySchemaVersion: 2,
  wholeDayConsentVersion: "sleep-ai-v2",
  remainingDaySchemaVersion: 3,
  remainingDayConsentVersion: "sleep-ai-v2",
};
const jobCapability = {
  enabled: true,
  consentVersion: jobContract.AI_SLEEP_JOB_CONSENT_VERSION,
  remainingDaySchemaVersion: 3,
  remainingDayConsentVersion: "sleep-ai-v2",
};
function fixture() {
  let cursor = 0,
    dirty = false,
    unmounted = false;
  const slots: any[] = [],
    effects: (() => void)[] = [];
  const same = (a: unknown[], b: unknown[]) =>
    a.length === b.length &&
    a.every((value, index) => Object.is(value, b[index]));
  const capabilities: ReturnType<typeof deferred<unknown>>[] = [];
  const reads: {
    scope: string;
    result: ReturnType<typeof deferred<boolean | AiSleepJobSession>>;
  }[] = [];
  const writes: {
    scope: string;
    enabled: boolean;
    result: ReturnType<typeof deferred<void>>;
  }[] = [];
  const predictions: {
    input: contract.AiSleepRequest;
    signal: AbortSignal;
    result: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const accepted: string[] = [];
  const sessions = new Map<string, AiSleepJobSession>();
  const appListeners = new Set<(value: string) => void>();
  const jobRequests: jobContract.AiSleepJobSubmission[] = [];
  const polls: {
    id: string;
    signal: AbortSignal;
    result: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const revocations: string[] = [];
  const revocationRequests: {
    id: string;
    signal: AbortSignal;
    result: ReturnType<typeof deferred<void>>;
  }[] = [];
  const acknowledgements: {
    scope: string;
    generation: string;
    result: ReturnType<typeof deferred<void>>;
  }[] = [];
  let pausedRevocations = false;
  let pausedAcknowledgements = false;
  let nextReadError: Error | null = null;
  let nextAcknowledgementError: Error | null = null;
  let revokeFails = false;
  const retryTimers = new Map<number, () => void>();
  let retryTimerId = 0;
  let nextId = 1;
  const uuid = () =>
    `00000000-0000-0000-0000-${String(nextId++).padStart(12, "0")}`;
  const generation = "00000000-0000-0000-0000-000000000099";
  const blank = (): AiSleepJobSession => ({
    consentVersion: jobContract.AI_SLEEP_JOB_CONSENT_VERSION,
    generation: null,
    pendingRevocation: null,
    job: null,
  });
  let digestPause: ReturnType<typeof deferred<void>> | null = null;
  let updatesAfterUnmount = 0;
  const port = (account: string): AiSleepAccess => ({
    authorityKey: `${account}:epoch1`,
    consentScope: account,
    scope: { familyId: null, membershipId: null, historyId: null },
    capabilities: () => {
      const result = deferred<unknown>();
      capabilities.push(result);
      return result.promise;
    },
    predict: (input, signal) => {
      const result = deferred<unknown>();
      predictions.push({ input, signal, result });
      return result.promise;
    },
    jobs: {
      capabilities: () => {
        const result = deferred<unknown>();
        capabilities.push(result);
        return result.promise;
      },
      submit: (input, signal) => {
        jobRequests.push(input);
        const result = deferred<unknown>();
        predictions.push({ input: input.request, signal, result });
        return result.promise.then((value: any) =>
          value?.schemaVersion === 3
            ? {
                jobId: input.operationId,
                inputRevision: input.request.inputRevision,
                requestNow: input.request.now,
                createdAt: input.request.now,
                updatedAt: input.request.now,
                expiresAt: new Date(
                  contract.aiSleepDayBounds(
                    input.request.timeZone,
                    Date.parse(input.request.now),
                  ).todayEnd,
                ).toISOString(),
                status: "completed",
                prediction: value,
                errorCode: null,
              }
            : value,
        );
      },
      get: (id, signal) => {
        const result = deferred<unknown>();
        polls.push({ id, signal, result });
        return result.promise;
      },
      cancel: async () => {},
      revoke: async (id, signal) => {
        revocations.push(id);
        const result = deferred<void>();
        revocationRequests.push({ id, signal, result });
        if (revokeFails)
          throw accessContract.aiSleepTransportError("network_unavailable", 0);
        if (pausedRevocations) await result.promise;
      },
    },
  });
  let props: Parameters<typeof useAiSleep>[0] = {
    entries: [
      {
        id: "private-id",
        type: "sleep",
        start: "2026-10-12T06:00:00Z",
        end: "2026-10-12T07:00:00Z",
        note: "private note",
      },
    ],
    birthDate: "2026-07-01",
    now: Date.parse("2026-10-12T08:00:00Z"),
    profileKey: "fictional-child",
    access: port("account-a"),
    requestNow: () => props.now,
  };
  const react = {
    useRef(initial: unknown) {
      const index = cursor++;
      return (slots[index] ??= { current: initial });
    },
    useState(initial: unknown) {
      const index = cursor++;
      if (!(index in slots))
        slots[index] = {
          value: typeof initial === "function" ? initial() : initial,
        };
      return [
        slots[index].value,
        (next: any) => {
          if (unmounted) updatesAfterUnmount++;
          slots[index].value =
            typeof next === "function" ? next(slots[index].value) : next;
          dirty = true;
        },
      ];
    },
    useEffect(effect: () => (() => void) | void, deps: unknown[]) {
      const index = cursor++;
      if (!slots[index] || !same(slots[index].deps, deps)) {
        const previous = slots[index];
        slots[index] = { deps };
        effects.push(() => {
          previous?.cleanup?.();
          slots[index].cleanup = effect();
        });
      }
    },
  };
  const dependencies: Record<string, unknown> = {
    react,
    "react-native": {
      AppState: {
        currentState: "active",
        addEventListener: (_: string, fn: (value: string) => void) => {
          appListeners.add(fn);
          return { remove: () => appListeners.delete(fn) };
        },
      },
    },
    "expo-crypto": {
      CryptoDigestAlgorithm: { SHA256: "sha256" },
      randomUUID: uuid,
      digestStringAsync: async (_: unknown, text: string) => {
        if (digestPause) await digestPause.promise;
        return createHash("sha256").update(text).digest("hex");
      },
    },
    "./aiSleep": contract,
    "./aiSleepAccess": accessContract,
    "./aiSleepCoordinator": coordinatorModule,
    "./aiSleepJobs": jobContract,
    "./aiSleepJobCoordinator": {
      AiSleepJobCoordinator: class extends AiSleepJobCoordinator {
        constructor(
          options: ConstructorParameters<typeof AiSleepJobCoordinator>[0],
        ) {
          super({ ...options, schedule: () => 1 as any, unschedule: () => {} });
        }
      },
    },
    "./aiSleepJobStorage": {
      aiSleepJobStorage: {
        read(scope: string) {
          if (nextReadError) {
            const error = nextReadError;
            nextReadError = null;
            return Promise.reject(error);
          }
          if (sessions.has(scope)) return Promise.resolve(sessions.get(scope)!);
          const result = deferred<boolean | AiSleepJobSession>();
          reads.push({ scope, result });
          return result.promise.then((consented) => {
            const value =
              typeof consented === "boolean"
                ? { ...blank(), generation: consented ? generation : null }
                : consented;
            sessions.set(scope, value);
            return value;
          });
        },
        enable(scope: string, id: string) {
          const result = deferred<void>();
          writes.push({ scope, enabled: true, result });
          return result.promise.then(() => {
            if (sessions.get(scope)?.pendingRevocation)
              throw new Error("ai_revocation_pending");
            const value = { ...blank(), generation: id };
            sessions.set(scope, value);
            return value;
          });
        },
        revoke(scope: string) {
          const result = deferred<void>();
          writes.push({ scope, enabled: false, result });
          return result.promise.then(() => {
            const old = sessions.get(scope)!;
            const value = {
              ...blank(),
              pendingRevocation: old.pendingRevocation ?? old.generation,
            };
            sessions.set(scope, value);
            return value;
          });
        },
        acknowledgeRevocation: async (scope: string, generation: string) => {
          const result = deferred<void>();
          acknowledgements.push({ scope, generation, result });
          if (nextAcknowledgementError) {
            const error = nextAcknowledgementError;
            nextAcknowledgementError = null;
            throw error;
          }
          if (pausedAcknowledgements) await result.promise;
          const old = sessions.get(scope)!;
          const value =
            old.pendingRevocation === generation
              ? { ...old, pendingRevocation: null }
              : old;
          sessions.set(scope, value);
          return value;
        },
        saveJob: async (
          scope: string,
          _generation: string,
          job: jobContract.AiSleepJobRef | null,
        ) => {
          sessions.set(scope, { ...sessions.get(scope)!, job });
        },
      },
    },
  };
  const module = { exports: {} as { useAiSleep: typeof useAiSleep } };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/useAiSleep.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Date,
      Intl,
      Promise,
      Error,
      AbortController,
      setTimeout: (callback: () => void) => {
        retryTimers.set(++retryTimerId, callback);
        return retryTimerId;
      },
      clearTimeout: (id: number) => {
        retryTimers.delete(id);
      },
      require(name: string) {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
  );
  let result!: ReturnType<typeof useAiSleep>;
  function render() {
    cursor = 0;
    dirty = false;
    result = module.exports.useAiSleep(props);
    return result;
  }
  async function settle() {
    for (let round = 0; round < 20; round++) {
      effects.splice(0).forEach((effect) => effect());
      await new Promise((resolve) => setImmediate(resolve));
      if (dirty) render();
      else if (!effects.length) break;
    }
    return result;
  }
  render();
  return {
    capabilities,
    reads,
    writes,
    predictions,
    accepted,
    polls,
    jobRequests,
    revocations,
    revocationRequests,
    acknowledgements,
    sessions,
    pauseRevocations() {
      pausedRevocations = true;
    },
    pauseAcknowledgements() {
      pausedAcknowledgements = true;
    },
    failNextRead(error: Error) {
      nextReadError = error;
    },
    failNextAcknowledgement(error: Error) {
      nextAcknowledgementError = error;
    },
    revokeFails: (value: boolean) => {
      revokeFails = value;
    },
    retryTimers,
    appState: (value: string) => appListeners.forEach((fn) => fn(value)),
    port,
    settle,
    pauseDigest() {
      digestPause = deferred<void>();
      return digestPause;
    },
    get result() {
      return result;
    },
    get props() {
      return props;
    },
    get updatesAfterUnmount() {
      return updatesAfterUnmount;
    },
    change(next: Partial<typeof props>) {
      props = { ...props, ...next };
      return render();
    },
    unmount() {
      unmounted = true;
      slots.forEach((slot) => slot?.cleanup?.());
    },
    async hydrate(enabled = true, consented = false) {
      await settle();
      capabilities.at(-1)!.resolve({
        ...jobCapability,
        consentVersion: jobContract.AI_SLEEP_JOB_CONSENT_VERSION,
        enabled,
      });
      reads.at(-1)!.result.resolve(consented);
      await settle();
    },
    async hydratePendingRevocation() {
      await settle();
      capabilities.at(-1)!.resolve(jobCapability);
      reads.at(-1)!.result.resolve({
        ...blank(),
        pendingRevocation: generation,
      });
      await settle();
      return { scope: reads.at(-1)!.scope, generation };
    },
    response(index = predictions.length - 1) {
      const request = predictions[index].input;
      const clock = Date.parse(request.now);
      const at = (minutes: number) =>
        new Date(clock + minutes * 60000).toISOString();
      return {
        schemaVersion: 3,
        inputRevision: request.inputRevision,
        status: "ready",
        generatedAt: request.now,
        expiresAt: new Date(
          contract.aiSleepDayBounds(request.timeZone, clock).todayEnd,
        ).toISOString(),
        periods: [
          ...request.records
            .filter((r) => r.kind === "sleep" && r.ongoing && r.end === null)
            .map((r) => ({
              sleepStart: request.now,
              sleepEnd: r.end ?? at(15),
              sootheStart: null,
              sootheEnd: null,
            })),
          {
            sootheStart: at(30),
            sootheEnd: at(45),
            sleepStart: at(60),
            sleepEnd: at(90),
          },
        ],
      };
    },
    failed(code: string, index = predictions.length - 1) {
      const input = jobRequests[index];
      return {
        jobId: input.operationId,
        inputRevision: input.request.inputRevision,
        requestNow: input.request.now,
        createdAt: input.request.now,
        updatedAt: input.request.now,
        expiresAt: new Date(
          contract.aiSleepDayBounds(
            input.request.timeZone,
            Date.parse(input.request.now),
          ).todayEnd,
        ).toISOString(),
        status: "failed",
        prediction: null,
        errorCode: code,
      };
    },
  };
}

test("AI hook never reads capability or sends records while signed out", async () => {
  const f = fixture();
  f.change({ access: null });
  await f.settle();
  assert.equal(f.result.status, "signed_out");
  assert.equal(f.predictions.length, 0);
  assert.equal(f.capabilities.length, 0);
  assert.equal(f.reads.length, 0);
  f.unmount();
});

test("AI hook disabled capability overrides saved consent without local fallback", async () => {
  const f = fixture();
  await f.hydrate(false, true);
  assert.equal(f.result.status, "disabled");
  assert.equal(f.result.periods.length, 0);
  await f.result.enable();
  assert.equal(f.writes.length, 0);
  assert.equal(f.predictions.length, 0);
  f.unmount();
});

test("AI hook waits for durable explicit consent then renders exact AI times", async () => {
  const f = fixture();
  await f.hydrate();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.predictions.length, 0);
  const enable = f.result.enable();
  await f.settle();
  assert.equal(f.predictions.length, 0);
  assert.equal(f.writes[0].enabled, true);
  f.writes[0].result.resolve();
  await enable;
  await f.settle();
  assert.equal(f.predictions.length, 1);
  assert.equal(f.result.status, "loading");
  const response = f.response();
  f.predictions[0].result.resolve(response);
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.deepEqual(f.result.periods, response.periods);
  assert.equal(
    JSON.stringify(f.predictions[0].input).includes("private"),
    false,
  );
  f.change({ now: f.props.now + 60_000 });
  await f.settle();
  assert.equal(
    f.predictions.length,
    1,
    "clock updates cannot buy a new prediction",
  );
  f.unmount();
});

test("AI consent enable shares setup revocation and acknowledgement before one durable enable", async () => {
  const f = fixture();
  f.pauseRevocations();
  f.pauseAcknowledgements();
  const pending = await f.hydratePendingRevocation();
  assert.deepEqual(f.revocations, [pending.generation]);
  const enable = f.result.enable();
  await f.settle();
  assert.equal(f.revocationRequests.length, 1);
  assert.equal(f.writes.length, 0);
  assert.equal(f.result.consentBusy, true);
  assert.equal(f.result.consented, false);
  f.revocationRequests[0].result.resolve();
  await f.settle();
  assert.equal(f.acknowledgements.length, 1);
  assert.equal(f.acknowledgements[0].generation, pending.generation);
  assert.equal(f.writes.length, 0, "enable waits for durable acknowledgement");
  const concurrentEnable = f.result.enable();
  await f.settle();
  assert.equal(f.revocations.length, 1);
  assert.equal(f.acknowledgements.length, 1);
  f.acknowledgements[0].result.resolve();
  await f.settle();
  assert.equal(f.writes.length, 1);
  assert.equal(f.writes[0].enabled, true);
  assert.equal(f.predictions.length, 0);
  f.writes[0].result.resolve();
  await Promise.all([enable, concurrentEnable]);
  await f.settle();
  assert.equal(f.result.consented, true);
  assert.equal(f.result.consentError, false);
  assert.equal(f.result.consentErrorReason, undefined);
  assert.equal(f.sessions.get(pending.scope)!.pendingRevocation, null);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI consent enable coalesces same-turn taps into one local write and one prediction", async () => {
  const f = fixture();
  await f.hydrate();
  const enable = f.result.enable;
  const first = enable();
  const second = enable();
  await f.settle();
  assert.equal(f.writes.length, 1);
  assert.equal(f.writes[0].enabled, true);
  assert.equal(f.predictions.length, 0);
  assert.equal(f.result.consentBusy, true);
  f.writes[0].result.resolve();
  await Promise.all([first, second]);
  await f.settle();
  assert.equal(f.result.consented, true);
  assert.equal(f.result.consentBusy, false);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.revocations.length, 0);
  f.unmount();
});

for (const [code, status] of [
  ["network_unavailable", 0],
  ["service_unavailable", 503],
] as const) {
  test(`AI consent ${code} preserves pending revocation and recovers on explicit retry`, async () => {
    const f = fixture();
    f.pauseRevocations();
    const pending = await f.hydratePendingRevocation();
    const first = f.result.enable();
    await f.settle();
    f.revocationRequests[0].result.reject(
      accessContract.aiSleepTransportError(code, status),
    );
    await first;
    await f.settle();
    assert.equal(f.result.consented, false);
    assert.equal(f.result.status, "consent_required");
    assert.equal(f.result.consentError, true);
    assert.equal(f.result.consentErrorAction, "enable");
    assert.equal(f.result.consentErrorReason, "connection");
    assert.equal(f.result.consentBusy, false);
    assert.equal(
      f.sessions.get(pending.scope)!.pendingRevocation,
      pending.generation,
    );
    assert.equal(f.sessions.get(pending.scope)!.generation, null);
    assert.equal(f.acknowledgements.length, 0);
    assert.equal(f.writes.length, 0);
    assert.equal(f.predictions.length, 0);

    const retry = f.result.enable();
    await f.settle();
    assert.equal(f.revocationRequests.length, 2);
    assert.equal(f.revocationRequests[1].id, pending.generation);
    f.revocationRequests[1].result.resolve();
    await f.settle();
    assert.equal(f.acknowledgements.length, 1);
    assert.equal(f.writes.length, 1);
    f.writes[0].result.resolve();
    await retry;
    await f.settle();
    assert.equal(f.result.consented, true);
    assert.equal(f.result.consentError, false);
    assert.equal(f.result.consentErrorReason, undefined);
    assert.equal(f.sessions.get(pending.scope)!.pendingRevocation, null);
    assert.equal(f.predictions.length, 1);
    f.unmount();
  });
}

for (const [code, status, reason] of [
  ["sign_in_required", 401, "sign_in_required"],
  ["forbidden", 403, "access_changed"],
] as const) {
  test(`AI consent ${code} is classified without enabling or exposing server details`, async () => {
    const f = fixture();
    f.pauseRevocations();
    const pending = await f.hydratePendingRevocation();
    const enable = f.result.enable();
    await f.settle();
    f.revocationRequests[0].result.reject(
      accessContract.aiSleepTransportError(code, status),
    );
    await enable;
    await f.settle();
    assert.equal(f.result.consentError, true);
    assert.equal(f.result.consentErrorReason, reason);
    assert.equal(f.result.consentErrorAction, "enable");
    assert.equal(f.result.consented, false);
    assert.equal(f.result.consentBusy, false);
    assert.equal(
      f.sessions.get(pending.scope)!.pendingRevocation,
      pending.generation,
    );
    assert.equal(f.acknowledgements.length, 0);
    assert.equal(f.writes.length, 0);
    assert.equal(f.predictions.length, 0);
    assert.equal("apiFailure" in f.result, false);
    f.unmount();
  });
}

for (const stage of ["read", "write", "acknowledgement"] as const) {
  test(`AI consent local ${stage} failure is storage-related and never enables predictions`, async () => {
    const f = fixture();
    const error = new Error("private device storage detail");
    if (stage === "acknowledgement") {
      f.pauseRevocations();
      await f.hydratePendingRevocation();
      f.failNextAcknowledgement(error);
    } else {
      await f.hydrate();
      if (stage === "read") f.failNextRead(error);
    }
    const enable = f.result.enable();
    await f.settle();
    if (stage === "write") f.writes[0].result.reject(error);
    if (stage === "acknowledgement") f.revocationRequests[0].result.resolve();
    await enable;
    await f.settle();
    assert.equal(f.result.consented, false);
    assert.equal(f.result.status, "consent_required");
    assert.equal(f.result.consentError, true);
    assert.equal(f.result.consentErrorAction, "enable");
    assert.equal(f.result.consentErrorReason, "storage");
    assert.equal(f.result.consentBusy, false);
    assert.equal(f.predictions.length, 0);
    assert.equal(f.writes.length, stage === "write" ? 1 : 0);
    assert.equal([...f.sessions.values()][0].generation, null);
    assert.equal(JSON.stringify(f.result).includes(error.message), false);
    if (stage === "acknowledgement") {
      assert.equal(f.acknowledgements.length, 1);
      assert.equal(
        [...f.sessions.values()][0].pendingRevocation,
        f.revocations[0],
      );
    }
    f.unmount();
  });
}

for (const boundary of ["account change", "unmount"] as const) {
  for (const outcome of ["success", "failure"] as const) {
    test(`AI consent late remote ${outcome} after ${boundary} cannot acknowledge, enable or publish errors`, async () => {
      const f = fixture();
      f.pauseRevocations();
      const pending = await f.hydratePendingRevocation();
      const enable = f.result.enable();
      await f.settle();
      const oldRequest = f.revocationRequests[0];
      if (boundary === "account change") {
        f.change({ access: f.port("account-b") });
        await f.hydrate(true, false);
      } else f.unmount();
      assert.equal(oldRequest.signal.aborted, true);
      if (outcome === "success") oldRequest.result.resolve();
      else
        oldRequest.result.reject(
          accessContract.aiSleepTransportError("service_unavailable", 503),
        );
      await enable;
      await f.settle();
      assert.equal(f.acknowledgements.length, 0);
      assert.equal(f.writes.length, 0);
      assert.equal(f.predictions.length, 0);
      assert.equal(
        f.sessions.get(pending.scope)!.pendingRevocation,
        pending.generation,
      );
      assert.equal(f.result.consented, false);
      assert.equal(f.result.consentError, false);
      assert.equal(f.result.consentErrorReason, undefined);
      assert.equal(f.updatesAfterUnmount, 0);
      if (boundary === "account change") {
        assert.equal(f.result.status, "consent_required");
        assert.equal(f.result.consentBusy, false);
        f.unmount();
      }
    });
  }
}

for (const boundary of [
  "account change",
  "family change",
  "unmount",
] as const) {
  test(`AI consent late acknowledgement after ${boundary} cannot enable the old scope or publish errors`, async () => {
    const f = fixture();
    f.pauseAcknowledgements();
    const pending = await f.hydratePendingRevocation();
    const enable = f.result.enable();
    await f.settle();
    assert.equal(f.revocations.length, 1, "remote deletion already completed");
    assert.equal(f.acknowledgements.length, 1);
    assert.equal(f.acknowledgements[0].scope, pending.scope);
    assert.equal(f.result.consentBusy, true);
    assert.equal(f.writes.length, 0);
    if (boundary === "unmount") f.unmount();
    else {
      const access = f.port(
        boundary === "account change" ? "account-b" : "account-a",
      );
      if (boundary === "family change")
        access.scope = {
          familyId: "00000000-0000-0000-0000-000000000201",
          membershipId: "00000000-0000-0000-0000-000000000202",
          historyId: "00000000-0000-0000-0000-000000000203",
        };
      f.change({ access });
      await f.hydrate(true, false);
      assert.notEqual(f.reads.at(-1)!.scope, pending.scope);
    }
    assert.equal(f.revocationRequests[0].signal.aborted, true);
    f.acknowledgements[0].result.resolve();
    await enable;
    await f.settle();
    assert.equal(
      f.writes.length,
      0,
      "late acknowledgement cannot start a consent write",
    );
    assert.equal(f.predictions.length, 0);
    assert.equal(f.result.consented, false);
    assert.equal(f.result.consentError, false);
    assert.equal(f.result.consentErrorReason, undefined);
    assert.equal(f.sessions.get(pending.scope)!.generation, null);
    assert.equal(f.sessions.get(pending.scope)!.pendingRevocation, null);
    assert.equal(f.updatesAfterUnmount, 0);
    if (boundary !== "unmount") {
      assert.equal(f.result.status, "consent_required");
      assert.equal(f.result.consentBusy, false);
      assert.equal(f.sessions.get(f.reads.at(-1)!.scope)!.generation, null);
      f.unmount();
    }
  });
}

test("AI consent late acknowledgement preserves a newer pending generation in the same account", async () => {
  const f = fixture();
  f.pauseAcknowledgements();
  const pending = await f.hydratePendingRevocation();
  assert.equal(f.acknowledgements.length, 1);
  const oldAcknowledgement = f.acknowledgements[0];
  const nextGeneration = "00000000-0000-0000-0000-000000000777";
  // A second owner of the durable same-account session has revoked a newer
  // generation while this owner's old acknowledgement is still in flight.
  f.sessions.set(pending.scope, {
    ...f.sessions.get(pending.scope)!,
    pendingRevocation: nextGeneration,
  });
  oldAcknowledgement.result.resolve();
  await f.settle();
  assert.equal(oldAcknowledgement.generation, pending.generation);
  assert.equal(
    f.sessions.get(pending.scope)!.pendingRevocation,
    nextGeneration,
  );
  assert.equal(f.result.consented, false);
  assert.equal(f.predictions.length, 0);
  assert.equal(f.writes.length, 0);
  f.appState("background");
  f.appState("active");
  await f.settle();
  assert.deepEqual(f.revocations, [pending.generation, nextGeneration]);
  assert.equal(f.acknowledgements.length, 2);
  assert.equal(f.acknowledgements[1].generation, nextGeneration);
  f.acknowledgements[1].result.resolve();
  await f.settle();
  assert.equal(f.sessions.get(pending.scope)!.pendingRevocation, null);
  assert.equal(f.result.consented, false);
  f.unmount();
});

test("AI hook masks old periods while automatically reestimating with the prior plan and keeps the remaining-day result", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  assert.equal(f.result.status, "ready");
  f.change({
    entries: [
      ...f.props.entries,
      {
        id: "feed",
        type: "feed",
        start: new Date(f.props.now).toISOString(),
        feedKind: "formula",
        amount: 90,
        note: "secret",
      },
    ],
  });
  assert.equal(f.result.periods.length, 0, "mask before effects run");
  await f.settle();
  assert.equal(f.predictions.length, 2);
  f.predictions[1].result.resolve(f.response());
  await f.settle();
  f.change({ now: f.props.now + 16 * 60_000 });
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.ok(f.result.periods.length > 0);
  assert.equal(f.predictions.length, 2);
  assert.deepEqual(f.predictions[1].input.previousEstimate, {
    generatedAt: f.response(0).generatedAt,
    periods: f.response(0).periods,
  });
  assert.equal("refresh" in f.result, false);
  f.unmount();
});

test("AI hook revocation cancels and discards a late response even when saving revoke fails", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  const revoke = f.result.revoke();
  await f.settle();
  assert.equal(f.predictions[0].signal.aborted, true);
  assert.equal(f.result.consented, false);
  assert.equal(f.result.periods.length, 0);
  f.writes[0].result.reject(new Error("device_storage_failed"));
  await revoke;
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.result.consentError, true);
  assert.equal(f.result.periods.length, 0);
  f.unmount();
});

test("AI hook isolates account change from late AI replies", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.change({ access: f.port("account-b") });
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  assert.equal(f.predictions[0].signal.aborted, true);
  f.predictions[0].result.resolve(f.response());
  f.capabilities[1].resolve(jobCapability);
  f.reads[1].result.resolve(false);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.predictions.length, 1);
  assert.notEqual(f.reads[0].scope, f.reads[1].scope);
  f.unmount();
  await f.settle();
  assert.equal(f.updatesAfterUnmount, 0);
});

test("AI hook ignores an old account's consent hydration after the next account is ready", async () => {
  const f = fixture();
  await f.settle();
  assert.equal(f.reads.length, 1);
  f.change({ access: f.port("account-b") });
  await f.settle();
  f.capabilities[1].resolve(jobCapability);
  f.reads[1].result.resolve(false);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  f.capabilities[0].resolve(jobCapability);
  f.reads[0].result.resolve(true);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.result.consented, false);
  assert.equal(f.predictions.length, 0);
  assert.notEqual(f.reads[0].scope, f.reads[1].scope);
  f.unmount();
});

test("AI hook ignores excluded history, notes and order changes but exposes invalid birth date recovery", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  f.change({
    entries: [
      {
        id: "old",
        type: "sleep" as const,
        start: "2026-08-01T06:00:00Z",
        end: "2026-08-01T07:00:00Z",
        note: "",
      },
      ...f.props.entries.map((entry) => ({
        ...entry,
        note: "edited privately",
      })),
    ].reverse(),
  });
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.equal(f.predictions.length, 1);
  f.change({ birthDate: "" });
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  assert.equal(f.result.status, "invalid_birth_date");
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI hook a late enable write cannot restore consent after explicit revoke", async () => {
  const f = fixture();
  await f.hydrate();
  const enable = f.result.enable();
  await f.settle();
  const revoke = f.result.revoke();
  f.writes[0].result.resolve();
  await enable;
  await f.settle();
  assert.equal(f.accepted.length, 0);
  assert.equal(f.predictions.length, 0);
  f.writes[1].result.resolve();
  await revoke;
  await f.settle();
  assert.equal(f.result.consented, false);
  assert.equal(f.result.status, "consent_required");
  f.unmount();
});

test("AI capability parser fails closed on another provider or consent contract", () => {
  assert.deepEqual(
    accessContract.parseAiSleepCapabilities(capability),
    capability,
  );
  for (const value of [
    null,
    { ...capability, provider: "Other" },
    { ...capability, consentVersion: "future" },
    { ...capability, enabled: "yes" },
    { ...capability, requiresSignIn: false },
    { ...capability, wholeDaySchemaVersion: 1 },
    { ...capability, wholeDayConsentVersion: "sleep-ai-v1" },
    { ...capability, wholeDaySchemaVersion: undefined },
    { ...capability, remainingDaySchemaVersion: 2 },
    { ...capability, remainingDaySchemaVersion: undefined },
    { ...capability, remainingDayConsentVersion: "sleep-ai-v1" },
  ])
    assert.equal(accessContract.parseAiSleepCapabilities(value), null);
});

test("AI hook uses the fresh request clock rather than rejecting a new record beyond stale display time", async () => {
  const f = fixture();
  const fresh = f.props.now + 500;
  f.change({
    requestNow: () => fresh,
    entries: [
      ...f.props.entries,
      {
        id: "new",
        type: "feed",
        start: new Date(fresh).toISOString(),
        feedKind: "formula",
        amount: 90,
        note: "",
      },
    ],
  });
  await f.hydrate(true, true);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.predictions[0].input.now, new Date(fresh).toISOString());
  assert.equal(f.predictions[0].input.records.length, 2);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.deepEqual(f.result.periods, f.response().periods);
  assert.equal("debug" in f.result, false);
  f.unmount();
});

test("AI hook keeps invalid input local without exposing debug and clears predictions on revocation", async () => {
  const f = fixture();
  f.change({
    entries: [
      ...f.props.entries,
      {
        id: "invalid-private-id",
        type: "sleep",
        start: "not-a-timestamp",
        end: "2026-10-12T07:30:00Z",
        note: "private",
      },
    ],
  });
  await f.hydrate(true, true);
  assert.equal(f.result.status, "invalid_input");
  assert.equal("debug" in f.result, false);
  assert.equal(f.predictions.length, 0);
  assert.equal(f.result.periods.length, 0);
  const revoke = f.result.revoke();
  await f.settle();
  assert.equal("debug" in f.result, false);
  assert.equal(f.result.periods.length, 0);
  f.writes[0].result.resolve();
  await revoke;
  f.unmount();
});

test("AI hook sends overlaps unchanged and automatically reestimates a changed overlap with its previous accepted plan", async () => {
  const f = fixture();
  const first = f.props.entries[0];
  const overlapping = {
    ...first,
    id: "overlap",
    start: "2026-10-12T06:30:00Z",
    end: "2026-10-12T07:30:00Z",
  };
  const entries = Object.freeze([
    Object.freeze(first),
    Object.freeze(overlapping),
  ]);
  const original = JSON.stringify(entries);
  f.change({ entries });
  await f.hydrate(true, true);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.result.status, "loading");
  assert.deepEqual(f.predictions[0].input.records, [
    {
      kind: "sleep",
      start: "2026-10-12T06:00:00.000Z",
      end: "2026-10-12T07:00:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
    {
      kind: "sleep",
      start: "2026-10-12T06:30:00.000Z",
      end: "2026-10-12T07:30:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
  ]);
  const firstAnswer = f.response();
  f.predictions[0].result.resolve(firstAnswer);
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.deepEqual(f.result.periods, firstAnswer.periods);
  assert.equal("debug" in f.result, false);
  f.change({
    entries: [first, { ...overlapping, start: "2026-10-12T06:15:00Z" }],
  });
  assert.equal(
    f.result.periods.length,
    0,
    "mask the old interpretation before effects",
  );
  assert.equal("debug" in f.result, false);
  await f.settle();
  assert.equal(f.result.status, "loading");
  assert.equal(f.predictions.length, 2);
  assert.deepEqual(Object.keys(f.predictions[1].input).sort(), [
    "ageDays",
    "consentVersion",
    "familyId",
    "historyId",
    "inputRevision",
    "membershipId",
    "now",
    "previousEstimate",
    "records",
    "schemaVersion",
    "timeZone",
  ]);
  assert.deepEqual(f.predictions[1].input.records, [
    {
      kind: "sleep",
      start: "2026-10-12T06:00:00.000Z",
      end: "2026-10-12T07:00:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
    {
      kind: "sleep",
      start: "2026-10-12T06:15:00.000Z",
      end: "2026-10-12T07:30:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
  ]);
  assert.deepEqual(f.predictions[1].input.previousEstimate, {
    generatedAt: firstAnswer.generatedAt,
    periods: firstAnswer.periods,
  });
  assert.notEqual(
    f.predictions[1].input.inputRevision,
    f.predictions[0].input.inputRevision,
  );
  assert.equal(
    JSON.stringify(f.predictions[1].input).includes("private"),
    false,
  );
  const secondAnswer = f.response();
  secondAnswer.periods[0].sleepEnd = new Date(
    Date.parse(secondAnswer.periods[0].sleepEnd) + 5 * 60000,
  ).toISOString();
  f.predictions[1].result.resolve(secondAnswer);
  const reestimated = await f.settle();
  assert.equal(reestimated.status, "ready");
  assert.deepEqual(reestimated.periods, secondAnswer.periods);
  assert.equal("debug" in reestimated, false);
  assert.equal("refresh" in f.result, false);
  assert.equal(
    JSON.stringify(entries),
    original,
    "AI cannot rewrite raw history",
  );
  f.unmount();
});

for (const changed of ["account", "profile", "family"] as const) {
  test(`AI hook masks overlap-derived AI periods immediately when ${changed} context changes`, async () => {
    const f = fixture();
    const first = f.props.entries[0];
    f.change({ entries: [first, { ...first, id: "duplicate-private-id" }] });
    await f.hydrate(true, true);
    assert.equal(f.predictions.length, 1);
    const answer = f.response();
    answer.periods.splice(1, 1);
    f.predictions[0].result.resolve(answer);
    await f.settle();
    assert.equal(f.result.status, "ready");
    assert.deepEqual(f.result.periods, answer.periods);
    const port = f.port(changed === "account" ? "account-b" : "account-a");
    if (changed === "family")
      port.scope = {
        familyId: "00000000-0000-0000-0000-000000000001",
        membershipId: "00000000-0000-0000-0000-000000000002",
        historyId: "00000000-0000-0000-0000-000000000003",
      };
    f.change(
      changed === "profile" ? { profileKey: "other-child" } : { access: port },
    );
    assert.equal(f.result.periods.length, 0);
    assert.equal("debug" in f.result, false);
    await f.settle();
    f.capabilities[1].resolve(jobCapability);
    f.reads[1].result.resolve(false);
    await f.settle();
    assert.equal(f.result.status, "consent_required");
    assert.equal(f.result.periods.length, 0);
    assert.equal(f.predictions.length, 1);
    f.unmount();
  });
}

test("AI hook changes local day once and clears previous estimate without manual controls", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  f.change({ now: Date.parse("2026-10-13T00:00:00Z") });
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  assert.equal(f.predictions.length, 2);
  assert.equal(f.predictions[1].input.previousEstimate, null);
  f.change({ now: f.props.now + 60_000 });
  await f.settle();
  assert.equal(f.predictions.length, 2);
  assert.equal("refresh" in f.result, false);
  f.unmount();
});

test("AI hook never forwards old records through a new account port before effect cleanup", async () => {
  const f = fixture();
  const digest = f.pauseDigest();
  await f.hydrate(true, true);
  assert.equal(f.predictions.length, 0);
  f.change({ access: f.port("account-b") });
  digest.resolve();
  // Run the deferred digest without React effects, exercising the render/commit
  // gap where the current port changed but old coordinator cleanup has not run.
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.predictions.length, 0);
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  f.capabilities[1].resolve(jobCapability);
  f.reads[1].result.resolve(false);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.predictions.length, 0);
  f.unmount();
});

test("AI hook rebinds the transport for a new family scope even when account authority is unchanged", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const port = f.port("account-a");
  port.scope = {
    familyId: "00000000-0000-0000-0000-000000000001",
    membershipId: "00000000-0000-0000-0000-000000000002",
    historyId: "00000000-0000-0000-0000-000000000003",
  };
  f.change({ access: port });
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  f.capabilities[1].resolve(jobCapability);
  f.reads[1].result.resolve(true);
  await f.settle();
  assert.equal(f.predictions.length, 2);
  assert.equal(f.predictions[1].input.previousEstimate, null);
  assert.equal(f.predictions[1].input.familyId, port.scope.familyId);
  f.predictions[1].result.resolve(f.response());
  await f.settle();
  assert.equal(f.result.status, "ready");
  f.unmount();
});

test("App-owned AI hook keeps prior continuity and reestimates new sleep while Records is hidden", async () => {
  const source = ts.createSourceFile(
    "App.tsx",
    fs.readFileSync("App.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const app = source.statements.find(
    (s): s is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(s) && s.name?.text === "BabyApp",
  )!;
  const declaration = app
    .body!.statements.filter(ts.isVariableStatement)
    .flatMap((s) => [...s.declarationList.declarations])
    .find((d) => d.name.getText(source) === "aiSleep")!;
  assert.ok(
    declaration,
    "hook lifetime is the App body, not a conditional Records child",
  );
  const expression = declaration.initializer!.getText(source);
  assert.match(expression, /^useAiSleep\(/);
  assert.doesNotMatch(expression, /\btab\s*===/);
  assert.doesNotMatch(
    fs.readFileSync("src/Records.tsx", "utf8"),
    /\buseAiSleep\s*\(/,
  );
  const compose = new Function(
    "state",
    "family",
    "now",
    "aiProfileContext",
    "privateDataGeneration",
    "useAiSleep",
    "setSettingsPage",
    "setTab",
    `return ${expression};`,
  );
  const f = fixture();
  await f.settle();
  let state = {
    entries: f.props.entries,
    profile: { name: "Synthetic", birthDate: f.props.birthDate },
  };
  const family = { booting: false, aiSleepAccess: f.props.access };
  const renderParent = (tab: string) => {
    const model = compose(
      state,
      family,
      f.props.now,
      "private",
      { current: 0 },
      (props: Parameters<typeof useAiSleep>[0]) =>
        f.change({ ...props, requestNow: () => f.props.now }),
      () => {},
      () => {},
    );
    return { model, records: tab === "records" ? model : null };
  };
  renderParent("records");
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const accepted = f.response();
  assert.equal(renderParent("today").records, null);
  await f.settle();
  assert.equal(f.predictions.length, 1);
  state = {
    ...state,
    entries: [
      ...state.entries,
      {
        id: "new-sleep",
        type: "sleep",
        start: "2026-10-12T07:15:00Z",
        end: "2026-10-12T07:45:00Z",
        note: "",
      },
    ],
  };
  renderParent("today");
  await f.settle();
  assert.equal(f.predictions.length, 2);
  assert.equal(f.predictions[1].input.records.length, 2);
  assert.deepEqual(f.predictions[1].input.previousEstimate, {
    generatedAt: accepted.generatedAt,
    periods: accepted.periods,
  });
  const capture = (props: Parameters<typeof useAiSleep>[0]) => props;
  assert.equal(
    compose(
      state,
      { ...family, booting: true },
      f.props.now,
      "private",
      { current: 0 },
      capture,
      () => {},
      () => {},
    ).access,
    null,
  );
  assert.equal(
    compose(
      null,
      family,
      f.props.now,
      "private",
      { current: 0 },
      capture,
      () => {},
      () => {},
    ).access,
    null,
  );
  f.unmount();
});

test("AI hook presents persisted job failure without exposing debug payloads", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.failed("rate_limited"));
  await f.settle();
  assert.equal(f.result.status, "error");
  assert.equal(f.result.failureReason, "rate_limited");
  assert.equal("debug" in f.result, false);
  assert.equal(f.result.periods.length, 0);
  f.unmount();
});

test("AI hook presents fixed failure reasons and rejects arbitrary server details", async () => {
  for (const [code, reason] of [
    ["ai_timeout", "timeout"],
    ["ai_invalid_response", "invalid_response"],
    ["ai_provider_busy", "busy"],
    ["ai_provider_unavailable", "unavailable"],
    ["ai_hourly_limit", "hourly_limit"],
    ["ai_daily_limit", "daily_limit"],
    ["ai_busy", "busy"],
    ["private_provider_payload", undefined],
  ] as const) {
    const f = fixture();
    await f.hydrate(true, true);
    f.predictions[0].result.resolve(f.failed(code));
    await f.settle();
    assert.equal(f.result.status, "error");
    assert.equal(f.result.failureReason, reason);
    assert.equal(f.result.consented, true);
    assert.equal(f.result.periods.length, 0);
    assert.equal(
      JSON.stringify(f.result).includes("private-provider-payload"),
      false,
    );
    assert.equal("apiFailure" in f.result, false);
    f.unmount();
  }
});

test("AI hook clears failure reasons for replacement requests, success, revocation and account changes", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.failed("ai_timeout"));
  await f.settle();
  assert.equal(f.result.failureReason, "timeout");
  f.change({
    entries: f.props.entries.map((entry) => ({
      ...entry,
      end: "2026-10-12T07:10:00Z",
    })),
  });
  assert.equal(f.result.status, "loading");
  assert.equal(
    f.result.failureReason,
    undefined,
    "new input masks stale failure before effects",
  );
  await f.settle();
  assert.equal(f.predictions.length, 2);
  assert.equal(f.result.failureReason, undefined);
  f.predictions[1].result.resolve(f.response());
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.equal(f.result.failureReason, undefined);
  assert.ok(f.result.periods.length > 0);

  f.change({
    entries: f.props.entries.map((entry) => ({
      ...entry,
      end: "2026-10-12T07:20:00Z",
    })),
  });
  await f.settle();
  f.predictions[2].result.resolve({ providerRaw: "private-provider-payload" });
  await f.settle();
  assert.equal(f.result.failureReason, "invalid_response");
  const revoked = f.result.revoke();
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.result.failureReason, undefined);
  f.writes.at(-1)!.result.resolve();
  await revoked;
  const enabled = f.result.enable();
  await f.settle();
  f.writes.at(-1)!.result.resolve();
  await enabled;
  await f.settle();
  assert.equal(f.result.status, "loading");
  f.predictions.at(-1)!.result.resolve(f.failed("ai_hourly_limit"));
  await f.settle();
  assert.equal(f.result.failureReason, "hourly_limit");
  f.change({ access: f.port("account-b") });
  assert.equal(
    f.result.failureReason,
    undefined,
    "scope change masks previous-account failure immediately",
  );
  await f.hydrate(true, false);
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.result.failureReason, undefined);
  f.unmount();
});

test("AI hook resumes pending job immediately after foreground without a second submission", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve({
    ...f.failed("ai_timeout"),
    status: "queued",
    errorCode: null,
  });
  await f.settle();
  f.appState("background");
  await f.settle();
  assert.equal(f.result.status, "loading");
  assert.equal(f.polls.length, 0);
  f.appState("active");
  await f.settle();
  assert.equal(f.polls.length, 1);
  assert.equal(f.polls[0].id, f.jobRequests[0].operationId);
  assert.equal(f.predictions.length, 1);
  f.polls[0].result.resolve({
    ...f.failed("ai_timeout"),
    status: "completed",
    prediction: f.response(),
    errorCode: null,
  });
  await f.settle();
  assert.equal(f.result.status, "ready");
  f.unmount();
});
test("AI hook retries offline capability hydration on foreground without losing durable consent", async () => {
  const f = fixture();
  await f.settle();
  f.capabilities[0].reject(
    accessContract.aiSleepTransportError("network_unavailable", 0),
  );
  f.reads[0].result.resolve(true);
  await f.settle();
  assert.equal(f.result.status, "loading");
  assert.equal(f.predictions.length, 0);
  assert.equal(f.retryTimers.size, 1);
  f.appState("background");
  await f.settle();
  assert.equal(f.retryTimers.size, 0);
  f.appState("active");
  await f.settle();
  assert.equal(f.capabilities.length, 2);
  f.capabilities[1].resolve(jobCapability);
  await f.settle();
  assert.equal(f.result.status, "loading");
  assert.equal(f.result.consented, true);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});
test("AI hook retries durable offline revocation on foreground while remaining disabled", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.revokeFails(true);
  const revoke = f.result.revoke();
  await f.settle();
  f.writes[0].result.resolve();
  await revoke;
  await f.settle();
  assert.equal(f.result.consented, false);
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.revocations.length, 1);
  assert.equal(f.retryTimers.size, 1);
  f.appState("background");
  await f.settle();
  assert.equal(f.retryTimers.size, 0);
  f.revokeFails(false);
  f.appState("active");
  await f.settle();
  assert.equal(f.revocations.length, 2);
  assert.equal(f.revocations[0], f.revocations[1]);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.result.consented, false);
  assert.equal([...f.sessions.values()][0].pendingRevocation, null);
  f.unmount();
});

test("AI hook keeps only a pending brain during same-scope authority revalidation and restores the same job", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  const port = f.props.access!;
  const reconnecting = { consentScope: port.consentScope, scope: port.scope };
  f.predictions[0].result.resolve({
    ...f.failed("ai_timeout"),
    status: "running",
    errorCode: null,
  });
  await f.settle();
  f.change({ access: null, reconnecting });
  assert.equal(f.result.status, "loading");
  assert.equal(f.result.consented, true);
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  assert.equal(f.predictions.length, 1);
  assert.equal(f.polls.length, 0);
  assert.equal(f.capabilities.length, 1);
  f.change({ access: { ...port, authorityKey: "account-a:epoch2" } });
  await f.settle();
  f.capabilities.at(-1)!.resolve(jobCapability);
  await f.settle();
  assert.equal(f.polls.length, 1);
  assert.equal(f.polls[0].id, f.jobRequests[0].operationId);
  assert.equal(f.predictions.length, 1);
  f.polls[0].result.resolve({
    ...f.failed("ai_timeout"),
    status: "completed",
    errorCode: null,
    prediction: f.response(),
  });
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.equal(f.result.periods.length, 1);
  f.unmount();
});

test("AI hook clears a pending reconnect indicator on sign-out, different scope, baby or midnight", async () => {
  for (const change of ["signout", "account", "profile", "expiry"] as const) {
    const f = fixture();
    await f.hydrate(true, true);
    const access = f.props.access!;
    f.change({
      access: null,
      reconnecting: { consentScope: access.consentScope, scope: access.scope },
    });
    await f.settle();
    assert.equal(f.result.status, "loading");
    f.change(
      change === "signout"
        ? { reconnecting: null }
        : change === "account"
          ? { reconnecting: { consentScope: "account-b", scope: access.scope } }
          : change === "profile"
            ? { profileKey: "other-baby" }
            : { now: f.props.now + 86400000 },
    );
    assert.equal(
      f.result.status,
      change === "signout" ? "signed_out" : "reconnecting",
    );
    assert.equal(f.result.consented, false);
    assert.equal(f.result.periods.length, 0);
    await f.settle();
    assert.equal(f.predictions.length, 1);
    f.unmount();
  }
});

test("AI hook revokes locally while authority is reconnecting and sends revocation only after fresh authority", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  const port = f.props.access!;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  const revoke = f.result.revoke();
  await f.settle();
  assert.equal(f.result.consented, false);
  assert.equal(f.revocations.length, 0);
  assert.equal(f.writes.length, 1);
  f.writes[0].result.resolve();
  await revoke;
  await f.settle();
  assert.equal([...f.sessions.values()][0].generation, null);
  f.change({ access: { ...port, authorityKey: "account-a:epoch2" } });
  await f.settle();
  f.capabilities.at(-1)!.resolve(jobCapability);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.revocations.length, 1);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.polls.length, 0);
  f.unmount();
});

test("AI hook keeps offline controls after ready without rendering old forecasts or publishing late capability failure", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const port = f.props.access!;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  assert.equal(f.result.status, "reconnecting");
  assert.equal(f.result.consented, true);
  assert.equal(f.result.periods.length, 0);
  await f.settle();
  assert.equal(f.result.consented, true);
  f.change({ access: port });
  await f.settle();
  f.unmount();
  f.capabilities
    .at(-1)!
    .reject(accessContract.aiSleepTransportError("forbidden", 403));
  await f.settle();
  assert.equal(f.updatesAfterUnmount, 0);
});

test("AI hook reconnects after a ready result without new consent or another generation request", async () => {
  const f = fixture();
  const port = f.props.access!;
  let recoveries = 0;
  f.change({
    onReconnect: async () => {
      recoveries++;
      f.change({ access: { ...port, authorityKey: "account-a:refreshed" } });
    },
  });
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  assert.equal(f.result.status, "reconnecting");
  assert.equal(f.result.consented, true);
  assert.ok(f.result.onReconnect);
  const previousId = f.jobRequests[0].operationId;
  await f.result.onReconnect();
  await f.settle();
  f.capabilities.at(-1)!.resolve(jobCapability);
  await f.settle();
  assert.equal(recoveries, 1);
  assert.equal(f.jobRequests.length, 1);
  assert.equal(f.writes.length, 0);
  assert.equal(f.polls.at(-1)!.id, previousId);
  f.polls.at(-1)!.result.resolve({
    ...f.failed("ai_timeout"),
    status: "completed",
    errorCode: null,
    prediction: f.response(),
  });
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.equal(f.result.consented, true);
  assert.equal(f.result.onReconnect, undefined);
  f.unmount();
});

test("AI hook can turn off locally after a ready result loses network authority", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const port = f.props.access!;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  const revoke = f.result.revoke();
  await f.settle();
  assert.equal(f.writes.at(-1)!.enabled, false);
  f.writes.at(-1)!.result.resolve();
  await revoke;
  await f.settle();
  assert.equal(f.result.consented, false);
  assert.equal(f.revocations.length, 0);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI availability retry rechecks capabilities directly without refreshing valid family access", async () => {
  const f = fixture();
  let recoveries = 0;
  f.change({
    onReconnect: async () => {
      recoveries++;
    },
  });
  await f.settle();
  f.reads[0].result.resolve(true);
  f.capabilities[0].reject(
    accessContract.aiSleepTransportError("forbidden", 403),
  );
  await f.settle();
  assert.equal(f.result.status, "error");
  assert.equal(f.predictions.length, 0);
  assert.ok(f.result.onReconnect);
  const retry = f.result.onReconnect!;
  await Promise.all([retry(), retry()]);
  await f.settle();
  assert.equal(recoveries, 0);
  assert.equal(f.capabilities.length, 2);
  assert.equal(f.predictions.length, 0);
  // A retained callback must not abort/restart the capability request after
  // React has begun the retry effect; same-turn batching alone is insufficient.
  await retry();
  await f.settle();
  assert.equal(f.capabilities.length, 2);
  assert.equal(recoveries, 0);
  f.capabilities[1].reject(
    accessContract.aiSleepTransportError("forbidden", 403),
  );
  await f.settle();
  assert.equal(f.result.status, "error");
  assert.equal(f.predictions.length, 0);
  assert.equal(f.writes.length, 0);
  await f.result.onReconnect!();
  await f.settle();
  assert.equal(f.capabilities.length, 3);
  assert.equal(recoveries, 0);
  f.capabilities[2].resolve(jobCapability);
  await f.settle();
  assert.equal(f.result.consented, true);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.writes.length, 0);
  await retry();
  await f.settle();
  assert.equal(f.capabilities.length, 3);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI capability-only retry ignores a late result after account or membership scope changes", async () => {
  for (const change of ["account", "membership"] as const) {
    const f = fixture();
    let recoveries = 0;
    f.change({ onReconnect: async () => void recoveries++ });
    await f.settle();
    f.reads[0].result.resolve(true);
    f.capabilities[0].reject(
      accessContract.aiSleepTransportError("forbidden", 403),
    );
    await f.settle();
    const retry = f.result.onReconnect!;
    await retry();
    await f.settle();
    const stale = f.capabilities[1];
    const nextPort = f.port(change === "account" ? "account-b" : "account-a");
    if (change === "membership") {
      nextPort.authorityKey = "account-a:new-membership";
      nextPort.scope = {
        familyId: "00000000-0000-0000-0000-000000000201",
        membershipId: "00000000-0000-0000-0000-000000000202",
        historyId: "00000000-0000-0000-0000-000000000203",
      };
    }
    f.change({ access: nextPort });
    await f.settle();
    await retry();
    await f.settle();
    assert.equal(f.capabilities.length, 3);
    stale.resolve(jobCapability);
    await f.settle();
    assert.equal(f.result.status, "loading");
    assert.equal(f.result.consented, false);
    assert.equal(f.predictions.length, 0);
    assert.equal(recoveries, 0);
    await f.hydrate(true, false);
    assert.equal(f.result.status, "consent_required");
    assert.equal(f.result.consented, false);
    assert.equal(f.predictions.length, 0);
    assert.equal(f.writes.length, 0);
    f.unmount();
  }
});

test("AI capability-only retry restores the same completed job without a second generation", async () => {
  const f = fixture();
  let recoveries = 0;
  f.change({ onReconnect: async () => void recoveries++ });
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const port = f.props.access!;
  const operationId = f.jobRequests[0].operationId;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  f.change({ access: port });
  await f.settle();
  f.capabilities[1].reject(
    accessContract.aiSleepTransportError("forbidden", 403),
  );
  await f.settle();
  assert.equal(f.result.status, "error");
  await f.result.onReconnect!();
  await f.settle();
  assert.equal(recoveries, 0);
  assert.equal(f.capabilities.length, 3);
  f.capabilities[2].resolve(jobCapability);
  await f.settle();
  assert.equal(f.jobRequests.length, 1);
  assert.equal(f.polls.length, 1);
  assert.equal(f.polls[0].id, operationId);
  assert.equal(f.writes.length, 0);
  f.polls[0].result.resolve({
    ...f.failed("ai_timeout"),
    status: "completed",
    errorCode: null,
    prediction: f.response(),
  });
  await f.settle();
  assert.equal(f.result.status, "ready");
  assert.equal(f.jobRequests.length, 1);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI reconnect coalesces same-turn taps while missing authority still requires family refresh", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  f.predictions[0].result.resolve(f.response());
  await f.settle();
  const port = f.props.access!;
  const refresh = deferred<void>();
  let recoveries = 0;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
    onReconnect: async () => {
      recoveries++;
      await refresh.promise;
      f.change({ access: { ...port, authorityKey: "account-a:restored" } });
    },
  });
  await f.settle();
  const retry = f.result.onReconnect!;
  const first = retry();
  const second = retry();
  assert.equal(recoveries, 1);
  await f.settle();
  assert.equal(f.result.recovering, true);
  assert.equal(f.capabilities.length, 1);
  refresh.resolve();
  await Promise.all([first, second]);
  await f.settle();
  assert.equal(recoveries, 1);
  assert.equal(f.capabilities.length, 2);
  f.capabilities[1].resolve(jobCapability);
  await f.settle();
  assert.equal(f.jobRequests.length, 1);
  assert.equal(f.polls.length, 1);
  assert.equal(f.polls[0].id, f.jobRequests[0].operationId);
  f.unmount();
});

test("AI hook can retry a failed local revoke while authority remains unavailable", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  const port = f.props.access!;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  const first = f.result.revoke();
  await f.settle();
  f.writes[0].result.reject(new Error("storage unavailable"));
  await first;
  await f.settle();
  assert.equal(f.result.consented, false);
  assert.equal(f.result.consentError, true);
  assert.equal(f.result.consentErrorAction, "revoke");
  const second = f.result.revoke();
  await f.settle();
  assert.equal(f.writes.length, 2);
  assert.equal(f.writes[1].scope, f.writes[0].scope);
  f.writes[1].result.resolve();
  await second;
  await f.settle();
  assert.equal(f.result.consentError, false);
  assert.equal(f.result.consented, false);
  assert.equal([...f.sessions.values()][0].generation, null);
  assert.equal(f.revocations.length, 0);
  assert.equal(f.predictions.length, 1);
  f.unmount();
});

test("AI hook finishes a failed reconnect revoke locally before reading restored consent", async () => {
  const f = fixture();
  await f.hydrate(true, true);
  const port = f.props.access!;
  f.change({
    access: null,
    reconnecting: { consentScope: port.consentScope, scope: port.scope },
  });
  await f.settle();
  const revoke = f.result.revoke();
  await f.settle();
  f.writes[0].result.reject(new Error("storage unavailable"));
  await revoke;
  await f.settle();
  f.change({ access: { ...port, authorityKey: "account-a:epoch2" } });
  await f.settle();
  assert.equal(f.writes.length, 2);
  assert.equal(f.capabilities.length, 1);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.polls.length, 0);
  f.writes[1].result.resolve();
  await f.settle();
  f.capabilities.at(-1)!.resolve(jobCapability);
  await f.settle();
  assert.equal(f.result.status, "consent_required");
  assert.equal(f.revocations.length, 1);
  assert.equal(f.predictions.length, 1);
  assert.equal(f.polls.length, 0);
  f.unmount();
});
