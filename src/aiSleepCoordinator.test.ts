import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  AI_SLEEP_CONSENT_VERSION,
  aiSleepDayBounds,
  type AiSleepRequest,
  type AiSleepResponse,
} from "./aiSleep";
import { AiSleepCoordinator, type AiSleepContext } from "./aiSleepCoordinator";
import { aiSleepTransportError } from "./aiSleepAccess";

const at = Date.parse("2026-10-12T04:00:00Z");
const digest = async (text: string) =>
  createHash("sha256").update(text).digest("hex");
const context = (): AiSleepContext => ({
  enabled: true,
  consentVersion: AI_SLEEP_CONSENT_VERSION,
  authorityKey: "account-a:epoch-1",
  profileKey: "personal-baby",
  birthDate: "2026-07-01",
  timeZone: "Australia/Melbourne",
  scope: { familyId: null, membershipId: null, historyId: null },
  entries: [
    {
      id: "sleep",
      type: "sleep",
      start: "2026-10-12T01:00:00Z",
      end: "2026-10-12T02:00:00Z",
      note: "private",
    },
  ],
});
const response = (request: AiSleepRequest, now = at): AiSleepResponse => ({
  schemaVersion: 3,
  inputRevision: request.inputRevision,
  status: "ready",
  generatedAt: new Date(now).toISOString(),
  expiresAt: new Date(
    aiSleepDayBounds(request.timeZone, Date.parse(request.now)).todayEnd,
  ).toISOString(),
  periods: [
    ...request.records
      .filter((r) => r.kind === "sleep" && r.ongoing && r.end === null)
      .map((r) => ({
        sleepStart: request.now,
        sleepEnd: r.end ?? new Date(now + 30 * 60_000).toISOString(),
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
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

test("AI coordinator forwards raw overlaps and automatically reestimates their revision with the prior accepted AI interpretation", async () => {
  let digestCalls = 0;
  const requests: AiSleepRequest[] = [];
  const interpreted = [
    {
      sleepStart: "2026-10-12T05:00:00.000Z",
      sleepEnd: "2026-10-12T06:00:00.000Z",
      sootheStart: "2026-10-12T04:40:00.000Z",
      sootheEnd: "2026-10-12T04:50:00.000Z",
    },
    {
      sleepStart: "2026-10-12T05:15:00.000Z",
      sleepEnd: "2026-10-12T06:15:00.000Z",
      sootheStart: "2026-10-12T04:55:00.000Z",
      sootheEnd: "2026-10-12T05:05:00.000Z",
    },
  ];
  const answers: AiSleepResponse[] = [];
  const coordinator = new AiSleepCoordinator({
    digest: async (value) => {
      digestCalls++;
      return digest(value);
    },
    now: () => at,
    transport: async (request) => {
      requests.push(request);
      const answer = {
        ...response(request),
        periods: [interpreted[requests.length - 1]],
      };
      answers.push(answer);
      return answer;
    },
  });
  const overlapping = context();
  overlapping.entries = Object.freeze([
    Object.freeze(overlapping.entries[0]),
    Object.freeze({
      id: "overlap-private-id",
      type: "sleep" as const,
      start: "2026-10-12T01:30:00Z",
      end: "2026-10-12T03:00:00Z",
      note: "private note",
    }),
  ]);
  const before = JSON.stringify(overlapping.entries);
  await coordinator.update(overlapping);
  assert.equal(requests.length, 1);
  assert.equal(digestCalls, 1);
  assert.deepEqual(coordinator.getState(), {
    status: "ready",
    response: answers[0],
  });
  assert.deepEqual(requests[0].records, [
    {
      kind: "sleep",
      start: "2026-10-12T01:00:00.000Z",
      end: "2026-10-12T02:00:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
    {
      kind: "sleep",
      start: "2026-10-12T01:30:00.000Z",
      end: "2026-10-12T03:00:00.000Z",
      ongoing: false,
      feedKind: null,
      amountMl: null,
    },
  ]);
  assert.equal(requests[0].previousEstimate, null);
  assert.equal(JSON.stringify(requests[0]).includes("private"), false);
  await coordinator.update(overlapping);
  assert.equal(
    requests.length,
    1,
    "unchanged overlap must not purchase another estimate",
  );
  const revision = {
    ...overlapping,
    entries: [
      overlapping.entries[0],
      {
        ...overlapping.entries[1],
        start: "2026-10-12T01:40:00Z",
        end: "2026-10-12T03:10:00Z",
      },
    ],
  };
  await coordinator.update(revision);
  assert.equal(requests.length, 2);
  assert.equal(digestCalls, 2);
  assert.deepEqual(requests[1].records[1], {
    kind: "sleep",
    start: "2026-10-12T01:40:00.000Z",
    end: "2026-10-12T03:10:00.000Z",
    ongoing: false,
    feedKind: null,
    amountMl: null,
  });
  assert.deepEqual(requests[1].previousEstimate, {
    generatedAt: answers[0].generatedAt,
    periods: answers[0].periods,
  });
  assert.notEqual(requests[1].inputRevision, requests[0].inputRevision);
  assert.deepEqual(coordinator.getState(), {
    status: "ready",
    response: answers[1],
  });
  assert.equal(
    JSON.stringify(overlapping.entries),
    before,
    "inference never rewrites raw history",
  );
});

test("AI coordinator clears overlap-derived AI predictions on revocation, sign-out, capability disable, invalid input and disposal", async () => {
  let calls = 0;
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request) => {
      calls++;
      return response({ ...request, records: request.records.slice(0, 1) });
    },
  });
  const invalid = context();
  invalid.entries = [
    invalid.entries[0],
    { ...invalid.entries[0], id: "duplicate" },
  ];
  for (const [patch, expected] of [
    [{ consentVersion: null }, { status: "consent_required" }],
    [{ authorityKey: null }, { status: "sign_in_required" }],
    [{ enabled: false }, { status: "disabled" }],
    [
      { birthDate: "" },
      { status: "invalid_input", invalidReason: "birth_date" },
    ],
  ] as const) {
    await coordinator.update(invalid);
    assert.equal(coordinator.getState().status, "ready");
    const callsBeforeGate = calls;
    await coordinator.update({ ...invalid, ...patch });
    assert.deepEqual(coordinator.getState(), expected);
    assert.equal(calls, callsBeforeGate);
  }
  await coordinator.update(invalid);
  coordinator.dispose();
  assert.deepEqual(coordinator.getState(), { status: "disabled" });
  assert.equal(calls, 5);
});

test("AI coordinator gates provider access on capability, separate consent and authenticated authority", async () => {
  let calls = 0;
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request) => {
      calls += 1;
      return response(request);
    },
  });
  for (const [patch, status] of [
    [{ enabled: false }, "disabled"],
    [{ consentVersion: null }, "consent_required"],
    [{ consentVersion: "older-consent" }, "consent_required"],
    [{ authorityKey: null }, "sign_in_required"],
    [{ birthDate: "" }, "invalid_input"],
  ] as const) {
    await coordinator.update({ ...context(), ...patch });
    assert.deepEqual(
      coordinator.getState(),
      status === "invalid_input"
        ? { status, invalidReason: "birth_date" }
        : { status },
    );
    assert.equal(calls, 0);
  }
  await coordinator.update(context());
  assert.equal(calls, 1);
  assert.equal(coordinator.getState().status, "ready");
  assert.deepEqual(
    coordinator.getState().response?.periods,
    response({
      inputRevision: "",
      records: [
        {
          kind: "sleep",
          start: "2026-10-12T01:00:00.000Z",
          end: "2026-10-12T02:00:00.000Z",
        },
      ],
      timeZone: "Australia/Melbourne",
      now: new Date(at).toISOString(),
    } as AiSleepRequest).periods,
  );
});

test("AI coordinator reuses unchanged input all day without clock-tick requests or a manual refresh method", async () => {
  let now = at;
  let calls = 0;
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => now,
    transport: async (request) => {
      calls += 1;
      return response(request, now);
    },
  });
  await coordinator.update(context());
  const original = coordinator.getState().response;
  now += 60_000;
  await coordinator.update(context());
  assert.strictEqual(coordinator.getState().response, original);
  assert.equal(calls, 1);
  now = at + 60 * 60_000;
  await coordinator.update(context());
  assert.equal(coordinator.getState().status, "ready");
  assert.equal(calls, 1);
  assert.equal("refresh" in coordinator, false);
});

test("AI coordinator immediately clears predictions and isolates late responses after consent revocation", async () => {
  const pending = deferred<unknown>();
  let captured!: AiSleepRequest;
  let signal!: AbortSignal;
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request, abort) => {
      captured = request;
      signal = abort;
      return pending.promise;
    },
  });
  const work = coordinator.update(context());
  await flush();
  assert.equal(coordinator.getState().status, "loading");
  await coordinator.update({ ...context(), consentVersion: null });
  assert.equal(signal.aborted, true);
  pending.resolve(response(captured));
  await work;
  assert.deepEqual(coordinator.getState(), { status: "consent_required" });
});

test("AI coordinator prevents stale digest from sending records after sign-out", async () => {
  const pending = deferred<string>();
  let calls = 0;
  const coordinator = new AiSleepCoordinator({
    digest: () => pending.promise,
    now: () => at,
    transport: async () => {
      calls += 1;
      return null;
    },
  });
  const work = coordinator.update(context());
  await coordinator.update({ ...context(), authorityKey: null });
  pending.resolve("a".repeat(64));
  await work;
  assert.equal(calls, 0);
  assert.deepEqual(coordinator.getState(), { status: "sign_in_required" });
});

test("AI coordinator record changes clear results and reject out-of-order old revisions", async () => {
  const jobs: {
    request: AiSleepRequest;
    signal: AbortSignal;
    deferred: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: (request, signal) => {
      const job = { request, signal, deferred: deferred<unknown>() };
      jobs.push(job);
      return job.deferred.promise;
    },
  });
  const first = coordinator.update(context());
  await flush();
  const changed = context();
  changed.entries = [
    ...changed.entries,
    {
      id: "feed",
      type: "feed",
      start: "2026-10-12T03:00:00Z",
      feedKind: "formula",
      amount: 120,
      note: "",
    },
  ];
  const second = coordinator.update(changed);
  await flush();
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].signal.aborted, true);
  assert.notEqual(jobs[0].request.inputRevision, jobs[1].request.inputRevision);
  jobs[1].deferred.resolve(response(jobs[1].request));
  await second;
  const accepted = coordinator.getState().response;
  jobs[0].deferred.resolve(response(jobs[0].request));
  await first;
  assert.strictEqual(coordinator.getState().response, accepted);
  assert.equal(accepted?.inputRevision, jobs[1].request.inputRevision);
});

test("AI coordinator account, profile, family history and timezone changes cannot reuse previous authority results", async () => {
  let calls = 0;
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request) => {
      calls += 1;
      return response(request);
    },
  });
  await coordinator.update(context());
  for (const patch of [
    { authorityKey: "account-b:epoch-2" },
    { profileKey: "another-baby" },
    {
      scope: {
        familyId: "00000000-0000-0000-0000-000000000001",
        membershipId: "00000000-0000-0000-0000-000000000002",
        historyId: "00000000-0000-0000-0000-000000000003",
      },
    },
    { timeZone: "UTC" },
  ]) {
    const work = coordinator.update({ ...context(), ...patch });
    assert.deepEqual(coordinator.getState(), { status: "loading" });
    await work;
  }
  assert.equal(calls, 5);
});

test("AI coordinator has no local prediction fallback for provider errors, refusal, malformed output or wrong revision", async () => {
  for (const kind of [
    "throw",
    "refuse",
    "wrong-revision",
    "bad-digest",
    "unavailable",
  ] as const) {
    let calls = 0;
    const coordinator = new AiSleepCoordinator({
      digest: kind === "bad-digest" ? async () => "not-a-digest" : digest,
      now: () => at,
      transport: async (request) => {
        calls += 1;
        if (kind === "throw") throw new Error("private provider detail");
        if (kind === "refuse") return { refusal: "No" };
        if (kind === "unavailable")
          return { ...response(request), status: "unavailable", periods: [] };
        return { ...response(request), inputRevision: "b".repeat(64) };
      },
    });
    await coordinator.update(context());
    assert.deepEqual(
      coordinator.getState(),
      {
        status: "unavailable",
        ...(["refuse", "wrong-revision"].includes(kind)
          ? { failureReason: "invalid_response" }
          : {}),
      },
      kind,
    );
    await coordinator.update(context());
    assert.equal(
      calls,
      kind === "bad-digest" ? 0 : 1,
      "no automatic retry loop",
    );
  }
});

test("AI coordinator preserves honest insufficient-data and discards responses that expire during delivery", async () => {
  const insufficient = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request) => ({
      ...response(request),
      status: "insufficient_data",
      periods: [],
    }),
  });
  await insufficient.update(context());
  assert.equal(insufficient.getState().status, "insufficient_data");
  assert.deepEqual(insufficient.getState().response?.periods, []);
  let now = at;
  const expired = new AiSleepCoordinator({
    digest,
    now: () => now,
    transport: async (request) => {
      now = Date.parse("2026-10-12T13:00:00Z");
      return response(request);
    },
  });
  await expired.update(context());
  assert.deepEqual(expired.getState(), {
    status: "unavailable",
    failureReason: "invalid_response",
  });
});

test("AI coordinator disposal aborts transport and never emits late results or permits further requests", async () => {
  const job = deferred<unknown>();
  let request!: AiSleepRequest;
  let signal!: AbortSignal;
  let calls = 0;
  const emitted: string[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    onState: (state) => emitted.push(state.status),
    transport: (body, abort) => {
      request = body;
      signal = abort;
      calls += 1;
      return job.promise;
    },
  });
  const work = coordinator.update(context());
  await flush();
  coordinator.dispose();
  assert.equal(signal.aborted, true);
  job.resolve(response(request));
  await work;
  await coordinator.update(context());
  assert.deepEqual(coordinator.getState(), { status: "disabled" });
  assert.deepEqual(emitted, ["loading"]);
  assert.equal(calls, 1);
});

test("AI coordinator deduplicates pending requests and ignores revoked provider failures after new scope succeeds", async () => {
  const jobs: {
    request: AiSleepRequest;
    deferred: ReturnType<typeof deferred<unknown>>;
  }[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: (request) => {
      const job = { request, deferred: deferred<unknown>() };
      jobs.push(job);
      return job.deferred.promise;
    },
  });
  const first = coordinator.update(context());
  await flush();
  await coordinator.update(context());
  assert.equal(jobs.length, 1);
  const second = coordinator.update({
    ...context(),
    authorityKey: "new-account:epoch-4",
  });
  await flush();
  jobs[1].deferred.resolve(response(jobs[1].request));
  await second;
  const accepted = coordinator.getState().response;
  jobs[0].deferred.reject(new Error("stale failure"));
  await first;
  assert.strictEqual(coordinator.getState().response, accepted);
  assert.equal(coordinator.getState().status, "ready");
});

test("AI coordinator carries only the latest accepted plan on sleep start stop and feed revisions without response loops", async () => {
  const requests: AiSleepRequest[] = [];
  const outputs: AiSleepResponse[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (request) => {
      requests.push(request);
      const out = response(request);
      outputs.push(out);
      return out;
    },
  });
  const c = context();
  await coordinator.update(c);
  assert.equal(requests[0].schemaVersion, 3);
  assert.equal(requests[0].consentVersion, "sleep-ai-v2");
  assert.equal(requests[0].previousEstimate, null);
  c.entries = [
    ...c.entries,
    {
      id: "ongoing",
      type: "sleep",
      start: "2026-10-12T03:00:00Z",
      note: "not sent",
    },
  ];
  await coordinator.update(c);
  assert.equal(coordinator.getState().status, "ready");
  assert.deepEqual(requests[1].previousEstimate, {
    generatedAt: outputs[0].generatedAt,
    periods: outputs[0].periods,
  });
  c.entries[1].end = "2026-10-12T03:50:00Z";
  await coordinator.update(c);
  assert.deepEqual(requests[2].previousEstimate, {
    generatedAt: outputs[1].generatedAt,
    periods: outputs[1].periods,
  });
  c.entries = [
    ...c.entries,
    {
      id: "feed",
      type: "feed",
      start: "2026-10-12T03:55:00Z",
      feedKind: "formula",
      amount: 90,
      note: "private",
    },
  ];
  await coordinator.update(c);
  assert.deepEqual(requests[3].previousEstimate, {
    generatedAt: outputs[2].generatedAt,
    periods: outputs[2].periods,
  });
  assert.equal(requests[3].records.length, 3);
  assert.deepEqual(Object.keys(requests[3].previousEstimate!).sort(), [
    "generatedAt",
    "periods",
  ]);
  c.entries = [...c.entries].reverse();
  c.entries[0].note = "new private note";
  await coordinator.update(c);
  await coordinator.update(c);
  assert.equal(
    requests.length,
    4,
    "responses, order and notes do not purchase predictions",
  );
  assert.equal(JSON.stringify(requests).includes("private"), false);
});

test("AI coordinator clears prior plans on profile authority scope zone consent and local-day changes", async () => {
  for (const patch of [
    { profileKey: "different-baby" },
    { authorityKey: "other-account" },
    { timeZone: "UTC" },
    {
      scope: {
        familyId: "00000000-0000-0000-0000-000000000001",
        membershipId: "00000000-0000-0000-0000-000000000002",
        historyId: "00000000-0000-0000-0000-000000000003",
      },
    },
    { birthDate: "2026-07-02" },
  ]) {
    const requests: AiSleepRequest[] = [];
    const coordinator = new AiSleepCoordinator({
      digest,
      now: () => at,
      transport: async (r) => {
        requests.push(r);
        return response(r);
      },
    });
    await coordinator.update(context());
    await coordinator.update({ ...context(), ...patch });
    assert.equal(requests.length, 2);
    assert.equal(requests[1].previousEstimate, null, JSON.stringify(patch));
  }
  let now = at;
  const requests: AiSleepRequest[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => now,
    transport: async (r) => {
      requests.push(r);
      return response(r, now);
    },
  });
  await coordinator.update(context());
  await coordinator.update({ ...context(), consentVersion: null });
  await coordinator.update(context());
  assert.equal(requests[1].previousEstimate, null);
  now = Date.parse("2026-10-12T13:00:00Z");
  await coordinator.update(context());
  assert.equal(requests.length, 3);
  assert.equal(requests[2].previousEstimate, null);
  assert.notEqual(requests[1].inputRevision, requests[2].inputRevision);
  await coordinator.update(context());
  assert.equal(requests.length, 3, "day starts one request, not a retry loop");
});

test("AI coordinator retains last accepted prior after a failed revision and never promotes rejected output", async () => {
  const requests: AiSleepRequest[] = [];
  const coordinator = new AiSleepCoordinator({
    digest,
    now: () => at,
    transport: async (r) => {
      requests.push(r);
      return requests.length === 2
        ? { providerSecret: "never expose" }
        : response(r);
    },
  });
  const c = context();
  await coordinator.update(c);
  const accepted = coordinator.getState().response!;
  c.entries = [
    ...c.entries,
    {
      id: "f",
      type: "feed",
      start: "2026-10-12T03:00:00Z",
      feedKind: "formula",
      amount: 90,
      note: "",
    },
  ];
  await coordinator.update(c);
  assert.deepEqual(coordinator.getState(), {
    status: "unavailable",
    failureReason: "invalid_response",
  });
  c.entries[1].amount = 100;
  await coordinator.update(c);
  assert.deepEqual(requests[2].previousEstimate, {
    generatedAt: accepted.generatedAt,
    periods: accepted.periods,
  });
  assert.equal(JSON.stringify(requests[2]).includes("providerSecret"), false);
});

test("AI coordinator exposes only sanitized first-party API error codes and never arbitrary messages", async () => {
  for (const [error, expected] of [
    [
      aiSleepTransportError("rate_limited", 429),
      { code: "rate_limited", status: 429 },
    ],
    [
      aiSleepTransportError("prediction_day_changed", 409),
      { code: "prediction_day_changed", status: 409 },
    ],
    [
      aiSleepTransportError("invalid_input", 422),
      { code: "invalid_input", status: 422 },
    ],
    [
      Object.assign(new Error("private provider detail"), {
        code: "rate_limited",
        status: 429,
      }),
      undefined,
    ],
    [new Error("private provider detail"), undefined],
  ] as const) {
    const coordinator = new AiSleepCoordinator({
      digest,
      now: () => at,
      transport: async () => {
        throw error;
      },
    });
    await coordinator.update(context());
    assert.deepEqual(coordinator.getState(), {
      status: "unavailable",
      ...(expected ? { apiFailure: expected } : {}),
    });
    assert.equal(
      JSON.stringify(coordinator.getState()).includes("private"),
      false,
    );
  }
  assert.equal(aiSleepTransportError("private_secret", 429), null);
  assert.equal(aiSleepTransportError("rate_limited", 500), null);
});
