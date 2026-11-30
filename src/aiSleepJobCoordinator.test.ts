import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import {
  AiSleepJobCoordinator,
  type AiSleepJobContext,
} from "./aiSleepJobCoordinator";
import { aiSleepDayBounds, type AiSleepResponse } from "./aiSleep";
import { aiSleepTransportError } from "./aiSleepAccess";
import type {
  AiSleepJob,
  AiSleepJobRef,
  AiSleepJobSubmission,
} from "./aiSleepJobs";

const at = Date.parse("2026-10-12T04:00:00Z");
const gen = "00000000-0000-0000-0000-000000000099";
const context = (): AiSleepJobContext => ({
  enabled: true,
  consentVersion: "sleep-ai-v2",
  consentGeneration: gen,
  authorityKey: "account:epoch1",
  storageScope: "account/profile",
  profileKey: "profile",
  birthDate: "2026-07-01",
  timeZone: "Australia/Melbourne",
  scope: { familyId: null, membershipId: null, historyId: null },
  entries: [
    {
      id: "private",
      type: "sleep",
      start: "2026-10-12T01:00:00Z",
      end: "2026-10-12T02:00:00Z",
      note: "private-note",
    },
  ],
});
const digest = async (value: string) =>
  createHash("sha256").update(value).digest("hex");
const flush = async () => {
  for (let n = 0; n < 4; n++)
    await new Promise((resolve) => setImmediate(resolve));
};
function deferred<T>() {
  let resolve!: (x: T) => void, reject!: (x: unknown) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
function fixture(disk = new Map<string, AiSleepJobRef>()) {
  let now = at,
    next = 1,
    failSave = false,
    failCancel = false,
    instance!: AiSleepJobCoordinator;
  const submits: {
    input: AiSleepJobSubmission;
    signal: AbortSignal;
    result: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const gets: {
    id: string;
    signal: AbortSignal;
    result: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const cancelled: string[] = [],
    scheduled = new Map<number, () => void>(),
    scheduledDelays: number[] = [];
  let timerId = 0;
  const create = () =>
    (instance = new AiSleepJobCoordinator({
      digest,
      uuid: () => `00000000-0000-0000-0000-${String(next++).padStart(12, "0")}`,
      now: () => now,
      load: async (scope) => disk.get(scope) ?? null,
      save: async (scope, _gen, ref) => {
        if (failSave) throw new Error("storage");
        if (ref) disk.set(scope, structuredClone(ref));
        else disk.delete(scope);
      },
      onState: () => {},
      schedule: (fn, delay) => {
        scheduledDelays.push(delay);
        scheduled.set(++timerId, fn);
        return timerId as any;
      },
      unschedule: (id) => {
        scheduled.delete(id as any);
      },
      jobs: {
        capabilities: async () => ({
          enabled: true,
          consentVersion: "sleep-ai-jobs-v1",
        }),
        submit: (input, signal) => {
          assert.equal(
            disk.get("account/profile")?.operationId,
            input.operationId,
            "persist-before-send",
          );
          const result = deferred<unknown>();
          submits.push({ input, signal, result });
          return result.promise;
        },
        get: (id, signal) => {
          const result = deferred<unknown>();
          gets.push({ id, signal, result });
          return result.promise;
        },
        cancel: async (id) => {
          cancelled.push(id);
          if (failCancel) throw aiSleepTransportError("network_unavailable", 0);
        },
        revoke: async () => {},
      },
    }));
  create();
  const plan = (input = submits.at(-1)!.input): AiSleepResponse => ({
    schemaVersion: 3,
    inputRevision: input.request.inputRevision,
    status: "ready",
    generatedAt: input.request.now,
    expiresAt: new Date(
      aiSleepDayBounds(input.request.timeZone, Date.parse(input.request.now))
        .todayEnd,
    ).toISOString(),
    periods: [
      ...input.request.records
        .filter((r) => r.kind === "sleep" && r.ongoing && r.end === null)
        .map((r) => ({
          sleepStart: input.request.now,
          sleepEnd:
            r.end ??
            new Date(Date.parse(input.request.now) + 5 * 60000).toISOString(),
          sootheStart: null,
          sootheEnd: null,
        })),
      {
        sootheStart: "2026-10-12T04:40:00Z",
        sootheEnd: "2026-10-12T04:50:00Z",
        sleepStart: "2026-10-12T05:00:00Z",
        sleepEnd: "2026-10-12T06:00:00Z",
      },
    ],
  });
  const job = (
    status: AiSleepJob["status"],
    input = submits.at(-1)!.input,
    errorCode: string | null = null,
  ): AiSleepJob => ({
    jobId: input.operationId,
    inputRevision: input.request.inputRevision,
    requestNow: input.request.now,
    status,
    createdAt: input.request.now,
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(
      aiSleepDayBounds(input.request.timeZone, Date.parse(input.request.now))
        .todayEnd,
    ).toISOString(),
    prediction: status === "completed" ? plan(input) : null,
    errorCode,
  });
  return {
    disk,
    submits,
    gets,
    cancelled,
    scheduled,
    scheduledDelays,
    plan,
    job,
    get coordinator() {
      return instance;
    },
    setNow: (value: number) => {
      now = value;
    },
    failSave: () => {
      failSave = true;
    },
    failCancel: (value: boolean) => {
      failCancel = value;
    },
    async tick() {
      const callbacks = [...scheduled.values()];
      scheduled.clear();
      callbacks.forEach((fn) => fn());
      await flush();
    },
    restart() {
      instance.dispose();
      create();
    },
  };
}

test("AI jobs persist metadata before submission and render the validated completed plan", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  assert.equal(f.submits.length, 1);
  assert.equal(f.coordinator.getState().status, "loading");
  assert(!JSON.stringify([...f.disk.values()]).includes("private"));
  assert(!JSON.stringify([...f.disk.values()]).includes("records"));
  f.submits[0].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
  assert.deepEqual(f.coordinator.getState().response, f.plan());
  assert.equal(f.scheduled.size, 0);
});

for (const expired of [false, true])
  test(`AI jobs cancel ${expired ? "expired" : "pending"} legacy schema 2 work before a fresh schema 3 request without reusing its output`, async () => {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    const original = f.submits[0].input;
    const legacy = {
      ...f.disk.get("account/profile")!,
      schemaVersion: 2 as const,
    };
    if (expired) {
      legacy.requestNow = "2026-10-11T04:00:00Z";
      legacy.expiresAt = "2026-10-11T13:00:00Z";
    }
    f.disk.set("account/profile", legacy);
    f.restart();
    await f.coordinator.update(context());
    await flush();
    assert.deepEqual(f.cancelled, [original.operationId]);
    assert.equal(
      f.gets.length,
      0,
      "legacy output is never polled or recovered as v3",
    );
    assert.equal(f.submits.length, 2);
    assert.notEqual(f.submits[1].input.operationId, original.operationId);
    assert.equal(f.submits[1].input.request.schemaVersion, 3);
    assert.equal(f.submits[1].input.request.previousEstimate, null);
    assert.equal(f.disk.get("account/profile")!.schemaVersion, 3);
    f.submits[0].result.resolve(f.job("completed", original));
    await flush();
    assert.equal(
      f.coordinator.getState().status,
      "loading",
      "late retired response remains isolated",
    );
  });

test("AI jobs retain legacy metadata while cancellation is offline and never create a new request until acknowledged", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const legacy = {
    ...f.disk.get("account/profile")!,
    schemaVersion: 2 as const,
  };
  f.disk.set("account/profile", legacy);
  f.restart();
  f.failCancel(true);
  await f.coordinator.update(context());
  await flush();
  assert.deepEqual(f.disk.get("account/profile"), legacy);
  assert.equal(f.submits.length, 1);
  assert.equal(f.gets.length, 0);
  assert.equal(f.coordinator.getState().status, "loading");
  f.failCancel(false);
  await f.tick();
  assert.equal(f.submits.length, 2);
  assert.equal(f.submits[1].input.request.previousEstimate, null);
  assert.equal(f.disk.get("account/profile")!.schemaVersion, 3);
});
test("AI jobs preserve loading after lost POST acknowledgement and query the same operation", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const id = f.submits[0].input.operationId;
  f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  await f.tick();
  assert.equal(f.gets[0].id, id);
  assert.equal(f.submits.length, 1);
  f.gets[0].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
});
test("AI jobs stop background polling and immediately resume the same acknowledged job without cancelling it", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.resolve(f.job("queued"));
  await flush();
  f.coordinator.setForeground(false);
  await f.tick();
  assert.equal(f.gets.length, 0);
  assert.equal(f.coordinator.getState().status, "loading");
  assert.equal(f.scheduled.size, 0);
  f.coordinator.setForeground(true);
  await flush();
  assert.equal(f.gets.length, 1);
  assert.equal(f.gets[0].id, f.submits[0].input.operationId);
  assert.equal(f.cancelled.length, 0);
  assert.equal(f.submits.length, 1);
  f.gets[0].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
});
test("AI jobs ignore a poll completed in background and resume without an obsolete callback", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.resolve(f.job("running"));
  await flush();
  await f.tick();
  f.coordinator.setForeground(false);
  assert(f.gets[0].signal.aborted);
  f.gets[0].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  f.coordinator.setForeground(true);
  await flush();
  assert.equal(f.gets.length, 2);
  f.gets[1].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
});
test("AI jobs restore after restart using original request time instead of purchasing another generation", async () => {
  const f = fixture();
  const ctx = context();
  ctx.entries = [
    { id: "ongoing", type: "sleep", start: "2026-10-12T03:30:00Z", note: "" },
  ];
  await f.coordinator.update(ctx);
  await flush();
  const original = f.submits[0].input;
  f.submits[0].result.resolve(f.job("queued"));
  await flush();
  f.restart();
  f.setNow(at + 20 * 60000);
  await f.coordinator.update(ctx);
  await flush();
  assert.equal(f.submits.length, 1);
  assert.equal(f.gets[0].id, original.operationId);
  f.gets[0].result.resolve(f.job("completed", original));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
  assert.equal(
    f.coordinator.getState().response!.generatedAt,
    original.request.now,
  );
});
test("AI jobs replay exactly the same body and operation when an unacknowledged fresh job is absent", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const original = structuredClone(f.submits[0].input);
  f.submits[0].result.reject(aiSleepTransportError("ai_request_timeout", 0));
  await flush();
  await f.tick();
  f.gets[0].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  await f.tick();
  assert.equal(f.submits.length, 2);
  assert.deepEqual(f.submits[1].input, original);
  f.submits[1].result.resolve(f.job("completed"));
  await flush();
  assert.equal(f.coordinator.getState().status, "ready");
});
test("AI jobs reconstruct an absent first submission from metadata after restart", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const original = structuredClone(f.submits[0].input);
  f.restart();
  await f.coordinator.update(context());
  await flush();
  f.gets[0].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  await f.tick();
  assert.deepEqual(f.submits[1].input, original);
  f.coordinator.dispose();
});
test("AI jobs supersede changed records and discard old late completion", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0];
  await f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:10:00Z" })),
  });
  await flush();
  assert(first.signal.aborted);
  assert.equal(f.submits.length, 2);
  assert.notEqual(first.input.operationId, f.submits[1].input.operationId);
  assert.deepEqual(f.cancelled, [first.input.operationId]);
  first.result.resolve(f.job("completed", first.input));
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  f.submits[1].result.resolve(f.job("completed"));
  await flush();
  assert.equal(
    f.coordinator.getState().response!.inputRevision,
    f.submits[1].input.request.inputRevision,
  );
});
test("AI jobs include the last accepted plan only for a new meaningful same-day revision", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  f.submits[0].result.resolve(f.job("completed"));
  await flush();
  const plan = f.plan();
  await f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, note: "new private note" })),
  });
  await flush();
  assert.equal(f.submits.length, 1);
  await f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:10:00Z" })),
  });
  await flush();
  assert.deepEqual(f.submits[1].input.request.previousEstimate, {
    generatedAt: plan.generatedAt,
    periods: plan.periods,
  });
  assert.equal(
    f.disk.get(ctx.storageScope)?.previousJobId,
    f.submits[0].input.operationId,
  );
  f.coordinator.dispose();
});
for (const code of [
  "network_unavailable",
  "ai_request_timeout",
  "service_unavailable",
] as const)
  test(`AI jobs keep pending during ${code} status-read failure`, async () => {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    f.submits[0].result.resolve(f.job("running"));
    await flush();
    await f.tick();
    f.gets[0].result.reject(
      aiSleepTransportError(code, code === "service_unavailable" ? 503 : 0),
    );
    await flush();
    assert.equal(f.coordinator.getState().status, "loading");
    assert.equal(f.coordinator.getState().apiFailure, undefined);
    await f.tick();
    assert.equal(f.gets.length, 2);
    assert.equal(f.submits.length, 1);
    f.coordinator.dispose();
  });
for (const [code, status] of [
  ["network_unavailable", 0],
  ["ai_request_timeout", 0],
  ["service_unavailable", 503],
  ["ai_provider_unavailable", 503],
  ["ai_busy", 429],
  ["rate_limited", 429],
] as const)
  test(`AI jobs back off consecutive ${code} failures to sixty seconds without replacing the durable job`, async () => {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    const saved = structuredClone(f.disk.get("account/profile"));
    f.submits[0].result.resolve(f.job("running"));
    await flush();
    assert.equal(f.scheduledDelays.at(-1), 4000);
    for (const delay of [4000, 8000, 16000, 32000, 60000, 60000]) {
      await f.tick();
      const poll = f.gets.at(-1)!;
      assert.equal(poll.id, saved!.operationId);
      poll.result.reject(aiSleepTransportError(code, status));
      await flush();
      assert.equal(f.scheduledDelays.at(-1), delay);
      assert.equal(f.scheduled.size, 1);
      assert.equal(f.coordinator.getState().status, "loading");
      assert.deepEqual(f.disk.get("account/profile"), saved);
      assert.equal(f.submits.length, 1);
      assert.equal(f.cancelled.length, 0);
    }
    f.coordinator.dispose();
    assert.equal(f.scheduled.size, 0);
  });
for (const status of ["queued", "running"] as const)
  test(`AI jobs reset failure backoff after a valid ${status} status`, async () => {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
    await flush();
    for (const delay of [8000, 16000]) {
      await f.tick();
      f.gets.at(-1)!.result.reject(aiSleepTransportError("rate_limited", 429));
      await flush();
      assert.equal(f.scheduledDelays.at(-1), delay);
    }
    await f.tick();
    f.gets.at(-1)!.result.resolve(f.job(status));
    await flush();
    assert.equal(f.scheduledDelays.at(-1), 4000);
    await f.tick();
    f.gets
      .at(-1)!
      .result.reject(aiSleepTransportError("network_unavailable", 0));
    await flush();
    assert.equal(f.scheduledDelays.at(-1), 4000);
    await f.tick();
    f.gets.at(-1)!.result.resolve(f.job("completed"));
    await flush();
    assert.equal(f.coordinator.getState().status, "ready");
    assert.deepEqual(f.coordinator.getState().response, f.plan());
    assert.equal(f.scheduled.size, 0);
    assert.equal(f.submits.length, 1);
  });
test("AI jobs back off unknown transport errors without replacing the durable job", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const saved = structuredClone(f.disk.get("account/profile"));
  f.submits[0].result.resolve(f.job("running"));
  await flush();
  for (const delay of [4000, 8000]) {
    await f.tick();
    assert.equal(f.gets.at(-1)!.id, saved!.operationId);
    f.gets.at(-1)!.result.reject(new Error("transport"));
    await flush();
    assert.equal(f.scheduledDelays.at(-1), delay);
    assert.equal(f.coordinator.getState().status, "loading");
    assert.equal(f.coordinator.getState().apiFailure, undefined);
    assert.deepEqual(f.disk.get("account/profile"), saved);
    assert.equal(f.submits.length, 1);
  }
  f.coordinator.dispose();
  assert.equal(f.scheduled.size, 0);
  assert.equal(f.cancelled.length, 0);
});
test("AI jobs suspend failure backoff in background and resume one immediate check of the same job", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  await f.tick();
  f.gets[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 8000);
  f.coordinator.setForeground(false);
  assert.equal(f.scheduled.size, 0);
  await f.tick();
  assert.equal(f.gets.length, 1);
  f.coordinator.setForeground(true);
  await flush();
  assert.equal(f.gets.length, 2);
  assert.equal(f.gets[1].id, f.submits[0].input.operationId);
  assert.equal(f.scheduled.size, 0);
  f.coordinator.setForeground(false);
  assert.equal(f.gets[1].signal.aborted, true);
  f.gets[1].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduled.size, 0);
  f.coordinator.setForeground(true);
  await flush();
  assert.equal(f.gets.length, 3);
  f.gets[2].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 16000);
  assert.equal(f.submits.length, 1);
  assert.equal(f.cancelled.length, 0);
  assert.equal(f.coordinator.getState().status, "loading");
  f.coordinator.dispose();
});
for (const [code, status] of [
  ["sign_in_required", 401],
  ["forbidden", 403],
] as const)
  test(`AI jobs stop backoff on ${code} instead of retrying authentication failures`, async () => {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
    await flush();
    await f.tick();
    f.gets[0].result.reject(aiSleepTransportError(code, status));
    await flush();
    assert.equal(f.coordinator.getState().status, "unavailable");
    assert.deepEqual(f.coordinator.getState().apiFailure, { code, status });
    assert.equal(f.scheduled.size, 0);
    assert.equal(f.submits.length, 1);
    f.coordinator.dispose();
  });
test("AI jobs reset failure backoff for a revised input without changing supersession semantics", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input.operationId;
  f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  await f.tick();
  f.gets[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 8000);
  await f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((entry) => ({
      ...entry,
      end: "2026-10-12T02:15:00Z",
    })),
  });
  await flush();
  assert.equal(f.submits.length, 2);
  assert.notEqual(f.submits[1].input.operationId, first);
  assert.deepEqual(f.cancelled, [first]);
  f.submits[1].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 4000);
  assert.equal(
    f.disk.get(ctx.storageScope)?.operationId,
    f.submits[1].input.operationId,
  );
  f.coordinator.dispose();
});
test("AI jobs stop polling on persisted terminal failure and never expose arbitrary provider messages", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.resolve(f.job("failed", undefined, "ai_hourly_limit"));
  await flush();
  assert.equal(f.coordinator.getState().status, "unavailable");
  assert.deepEqual(f.coordinator.getState().apiFailure, {
    code: "ai_hourly_limit",
    status: 429,
  });
  assert.equal(f.scheduled.size, 0);
  await f.coordinator.update(context());
  assert.equal(f.submits.length, 1);
});
test("AI jobs cannot send when durable metadata persistence fails", async () => {
  const f = fixture();
  f.failSave();
  await f.coordinator.update(context());
  await flush();
  assert.equal(f.submits.length, 0);
  assert.equal(f.coordinator.getState().status, "unavailable");
});
test("AI jobs expire pending work at midnight without polling the previous day", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.resolve(f.job("queued"));
  await flush();
  f.setNow(aiSleepDayBounds("Australia/Melbourne", at).todayEnd);
  await f.tick();
  assert.equal(f.coordinator.getState().status, "expired");
  assert.equal(f.gets.length, 0);
  assert.equal(f.submits.length, 1);
});
test("AI jobs dispose isolates late replies and does not cancel server work on ordinary unmount", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.coordinator.dispose();
  assert(f.submits[0].signal.aborted);
  f.submits[0].result.resolve(f.job("completed"));
  await flush();
  assert.notEqual(f.coordinator.getState().status, "ready");
  assert.equal(f.cancelled.length, 0);
  assert.equal(f.scheduled.size, 0);
});
test("AI jobs require matching explicit inner consent and generation before touching storage or transport", async () => {
  for (const ctx of [
    { ...context(), consentVersion: null },
    { ...context(), consentGeneration: null },
  ]) {
    const f = fixture();
    await f.coordinator.update(ctx);
    await flush();
    assert.equal(f.coordinator.getState().status, "consent_required");
    assert.equal(f.disk.size, 0);
    assert.equal(f.submits.length, 0);
  }
});
test("AI jobs recover the prior completed estimate after cold restart with changed records", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input;
  const previous = f.plan(first);
  f.submits[0].result.resolve(f.job("completed", first));
  await flush();
  f.restart();
  const updating = f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:10:00Z" })),
  });
  await flush();
  assert.equal(f.gets[0].id, first.operationId);
  assert.equal(f.submits.length, 1);
  f.gets[0].result.resolve(f.job("completed", first));
  await updating;
  await flush();
  assert.equal(f.submits.length, 2);
  assert.deepEqual(f.submits[1].input.request.previousEstimate, {
    generatedAt: previous.generatedAt,
    periods: previous.periods,
  });
  f.coordinator.dispose();
});
test("AI jobs recover a previous accepted job behind an unfinished superseded job after restart", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input;
  f.submits[0].result.resolve(f.job("completed", first));
  await flush();
  const secondContext = {
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:10:00Z" })),
  };
  await f.coordinator.update(secondContext);
  await flush();
  const second = f.submits[1].input;
  f.submits[1].result.resolve(f.job("running", second));
  await flush();
  f.restart();
  const updating = f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:20:00Z" })),
  });
  await flush();
  f.gets[0].result.resolve(f.job("running", second));
  await flush();
  assert.equal(f.gets[1].id, first.operationId);
  f.gets[1].result.resolve(f.job("completed", first));
  await updating;
  await flush();
  assert.deepEqual(f.submits[2].input.request.previousEstimate, {
    generatedAt: f.plan(first).generatedAt,
    periods: f.plan(first).periods,
  });
  f.coordinator.dispose();
});
test("AI jobs retain loading and retry prior-plan recovery rather than silently drop it when offline", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input;
  f.submits[0].result.resolve(f.job("completed"));
  await flush();
  f.restart();
  const updating = f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((e) => ({ ...e, end: "2026-10-12T02:10:00Z" })),
  });
  await flush();
  f.gets[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await updating;
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  assert.equal(f.submits.length, 1);
  assert.equal(f.scheduledDelays.at(-1), 4000);
  await f.tick();
  assert.equal(f.gets[1].id, first.operationId);
  f.gets[1].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 8000);
  assert.equal(f.disk.get(ctx.storageScope)?.operationId, first.operationId);
  await f.tick();
  assert.equal(f.gets[2].id, first.operationId);
  f.gets[2].result.resolve(f.job("completed", first));
  await flush();
  assert.equal(f.submits.length, 2);
  assert(f.submits[1].input.request.previousEstimate);
  f.submits[1].result.resolve(f.job("running"));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 4000);
  f.coordinator.dispose();
});
test("AI jobs stop on operation reuse and map persisted day-change failure without HTTP status guessing", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  f.submits[0].result.reject(aiSleepTransportError("operation_reused", 409));
  await flush();
  assert.deepEqual(f.coordinator.getState().apiFailure, {
    code: "operation_reused",
    status: 409,
  });
  assert.equal(f.scheduled.size, 0);
  const g = fixture();
  await g.coordinator.update(context());
  await flush();
  g.submits[0].result.resolve(
    g.job("failed", undefined, "prediction_day_changed"),
  );
  await flush();
  assert.deepEqual(g.coordinator.getState().apiFailure, {
    code: "prediction_day_changed",
    status: 409,
  });
  assert.equal(g.scheduled.size, 0);
});

test("AI jobs tombstone an absent stale operation before a new submission and wait while cancellation is offline", async () => {
  const f = fixture();
  await f.coordinator.update(context());
  await flush();
  const first = f.submits[0].input;
  f.submits[0].result.reject(aiSleepTransportError("network_unavailable", 0));
  await flush();
  f.setNow(at + 5 * 60000 + 1);
  f.failCancel(true);
  await f.tick();
  f.gets[0].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  assert.equal(f.submits.length, 1);
  assert.equal(f.disk.get("account/profile")?.operationId, first.operationId);
  assert.equal(f.scheduledDelays.at(-1), 8000);
  await f.tick();
  f.gets[1].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  assert.equal(f.scheduledDelays.at(-1), 16000);
  assert.equal(f.submits.length, 1);
  assert.equal(f.disk.get("account/profile")?.operationId, first.operationId);
  f.failCancel(false);
  await f.tick();
  assert.equal(f.gets[2].id, first.operationId);
  f.gets[2].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  assert.deepEqual(f.cancelled, [
    first.operationId,
    first.operationId,
    first.operationId,
  ]);
  assert.equal(f.submits.length, 2);
  assert.notEqual(f.submits[1].input.operationId, first.operationId);
  assert.equal(
    f.submits[1].input.request.now,
    new Date(at + 5 * 60000 + 1).toISOString(),
  );
  f.coordinator.dispose();
});

test("AI jobs restore the previous estimate before replaying an absent revised submission after restart", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input;
  f.submits[0].result.resolve(f.job("completed", first));
  await flush();
  const changed = {
    ...ctx,
    entries: ctx.entries.map((entry) => ({
      ...entry,
      end: "2026-10-12T02:10:00Z",
    })),
  };
  await f.coordinator.update(changed);
  await flush();
  const second = structuredClone(f.submits[1].input);
  f.restart();
  await f.coordinator.update(changed);
  await flush();
  f.gets[0].result.reject(aiSleepTransportError("job_not_found", 404));
  await flush();
  assert.equal(f.gets[1].id, first.operationId);
  f.gets[1].result.resolve(f.job("completed", first));
  await flush();
  await f.tick();
  assert.equal(f.submits.length, 3);
  assert.deepEqual(f.submits[2].input, second);
  f.coordinator.dispose();
});

test("AI jobs stop on authoritative persisted cancellation and never poll denied membership", async () => {
  for (const [code, status] of [
    ["account_deleted", 410],
    ["membership_revoked", 403],
    ["membership_changed", 409],
    ["history_changed", 409],
    ["ai_consent_revoked", 403],
  ] as const) {
    const f = fixture();
    await f.coordinator.update(context());
    await flush();
    f.submits[0].result.resolve(f.job("cancelled", undefined, code));
    await flush();
    assert.deepEqual(f.coordinator.getState().apiFailure, { code, status });
    assert.equal(f.coordinator.getState().status, "unavailable");
    assert.equal(f.scheduled.size, 0);
    assert.equal(f.gets.length, 0);
  }
});

test("AI jobs recover an accepted plan when records change during a restored status read without cancelling that plan", async () => {
  const f = fixture();
  const ctx = context();
  await f.coordinator.update(ctx);
  await flush();
  const first = f.submits[0].input;
  f.submits[0].result.resolve(f.job("completed", first));
  await flush();
  f.restart();
  await f.coordinator.update(ctx);
  await flush();
  assert.equal(f.gets.length, 1);
  const update = f.coordinator.update({
    ...ctx,
    entries: ctx.entries.map((entry) => ({
      ...entry,
      end: "2026-10-12T02:10:00Z",
    })),
  });
  await flush();
  assert.equal(f.gets[0].signal.aborted, true);
  assert.equal(f.gets[1].id, first.operationId);
  assert.equal(f.submits.length, 1);
  f.gets[1].result.resolve(f.job("completed", first));
  await update;
  await flush();
  assert.deepEqual(f.submits[1].input.request.previousEstimate, {
    generatedAt: f.plan(first).generatedAt,
    periods: f.plan(first).periods,
  });
  assert.deepEqual(f.cancelled, []);
  f.gets[0].result.resolve(f.job("completed", first));
  await flush();
  assert.equal(f.coordinator.getState().status, "loading");
  assert.equal(f.submits.length, 2);
  f.coordinator.dispose();
});
