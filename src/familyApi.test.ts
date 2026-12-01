import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import type { IdentityLookupReason } from "./family/api";

function clientBoundary() {
  const delays: number[] = [];
  const cancelled: number[] = [];
  const callbacks: Array<() => void> = [];
  const diagnostics: unknown[] = [];
  let now = 0;
  let request:
    | {
        url: string;
        signal: AbortSignal;
        headers: Record<string, string>;
        method?: string;
      }
    | undefined;
  let delayed = false;
  let delayedBody = false;
  let requestCount = 0;
  let responseStatus = 200;
  let responseBody: unknown = { ok: true };
  let responseEtag: string | null = null;
  let serverTiming: string | null = null;
  let jsonFails = false;
  let jsonCalls = 0;
  let tokenRequest = async () => "synthetic-test-only";
  let rejectToken = (_token: string) => false;
  const statusQueue: number[] = [];
  const authorizations: string[] = [];
  const module = {
    exports: {} as {
      familyRequest<T>(
        path: string,
        body?: unknown,
        signal?: AbortSignal,
        method?: "PUT" | "DELETE",
        identityReason?: IdentityLookupReason,
      ): Promise<T>;
      familyConditionalRead<T>(
        path: string,
        etag: string | null,
        signal?: AbortSignal,
      ): Promise<
        | { status: "modified"; value: T; etag: string | null }
        | { status: "not_modified"; etag: string }
      >;
    },
  };
  const source = readFileSync(
    new URL("./family/api.ts", import.meta.url),
    "utf8",
  );
  const javascript = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(javascript, {
    exports: module.exports,
    require(id: string) {
      if (id === "./config")
        return { familyConfig: { apiUrl: "https://family.example.invalid" } };
      if (id === "./auth")
        return {
          getAccessToken: () => tokenRequest(),
          rejectAccessToken: (token: string) => rejectToken(token),
        };
      throw new Error(`Unexpected dependency: ${id}`);
    },
    AbortController,
    Date: { now: () => now },
    console: {
      info: (...values: unknown[]) =>
        diagnostics.push(JSON.parse(JSON.stringify(values))),
    },
    setTimeout(callback: () => void, delay: number) {
      delays.push(delay);
      callbacks.push(callback);
      return delays.length;
    },
    clearTimeout(id: number) {
      cancelled.push(id);
    },
    fetch: async (
      url: string,
      options: {
        signal: AbortSignal;
        headers: Record<string, string>;
        method?: string;
      },
    ) => {
      requestCount++;
      authorizations.push(options.headers.Authorization);
      const status = statusQueue.length ? statusQueue.shift()! : responseStatus;
      request = {
        url,
        signal: options.signal,
        headers: options.headers,
        method: options.method,
      };
      if (delayed)
        await new Promise((_, reject) =>
          options.signal.addEventListener("abort", () =>
            reject(new Error("Aborted")),
          ),
        );
      return {
        ok: status >= 200 && status < 300,
        status,
        headers: {
          get: (name: string) =>
            name.toLowerCase() === "etag"
              ? responseEtag
              : name.toLowerCase() === "server-timing"
                ? serverTiming
                : null,
        },
        json: async () => {
          jsonCalls++;
          if (jsonFails) throw new Error("invalid private response");
          return delayedBody ? new Promise(() => {}) : responseBody;
        },
      };
    },
  });
  return {
    api: module.exports,
    delays,
    cancelled,
    callbacks,
    diagnostics,
    elapse: (elapsed: number) => {
      now += elapsed;
    },
    requestCount: () => requestCount,
    jsonCalls: () => jsonCalls,
    response: (status: number, body?: unknown, etag: string | null = null) => {
      responseStatus = status;
      responseBody = body;
      responseEtag = etag;
    },
    failJson: () => {
      jsonFails = true;
    },
    serverTiming: (value: string | null) => {
      serverTiming = value;
    },
    request: () => request,
    authorizations,
    statuses: (...values: number[]) => {
      statusQueue.push(...values);
    },
    rejected: (handler: (token: string) => boolean) => {
      rejectToken = handler;
    },
    token: (request: () => Promise<string>) => {
      tokenRequest = request;
    },
    delay: () => {
      delayed = true;
    },
    delayBody: () => {
      delayedBody = true;
    },
  };
}

test("only account lookups send the lookup reason to the family API", async () => {
  const client = clientBoundary();
  await client.api.familyRequest(
    "/v1/me",
    undefined,
    undefined,
    undefined,
    "family_open",
  );
  assert.equal(
    client.request()?.headers["X-LittleDays-Identity-Reason"],
    "family_open",
  );
  await client.api.familyRequest(
    "/v1/session",
    undefined,
    undefined,
    undefined,
    "manual",
  );
  assert.equal(
    client.request()?.headers["X-LittleDays-Identity-Reason"],
    undefined,
  );
});

test("v2 requests opt into supplement-compatible snapshots without changing v1", async () => {
  const client = clientBoundary();
  for (const path of [
    "/v2/capabilities",
    "/v2/families",
    "/v2/families/family-a/snapshot",
  ]) {
    await client.api.familyRequest(path);
    assert.equal(client.request()?.headers["X-LittleDays-Care-Schema"], "2");
  }
  await client.api.familyRequest("/v1/me");
  assert.equal(
    client.request()?.headers["X-LittleDays-Care-Schema"],
    undefined,
  );
});

test("family snapshots and avatar uploads retain a bounded two-minute transfer window", async () => {
  const v3 = "/v3/families/11111111-1111-1111-1111-111111111111/children";
  const child = `${v3}/22222222-2222-2222-2222-222222222222`;
  const cases: Array<[string, unknown, number]> = [
    ["/v2/families", { seed: {} }, 120000],
    ["/v2/families/family-a/snapshot", undefined, 120000],
    [
      "/v2/families/family-a/record-operations",
      {
        collection: "extra",
        extraRecord: { kind: "avatar", dataUrl: "synthetic" },
      },
      120000,
    ],
    [
      "/v2/families/family-a/record-operations",
      { collection: "care", careRecord: { kind: "temperature" } },
      15000,
    ],
    [
      "/v2/families/family-a/record-operations",
      { collection: "extra", extraRecord: { kind: "play-checkin" } },
      15000,
    ],
    ["/v1/me", undefined, 30000],
    ["/v1/session", undefined, 15000],
    ["/v2/capabilities", undefined, 15000],
    ["/v2/sleep-predictions/capabilities", undefined, 15000],
    ["/v2/sleep-predictions", { schemaVersion: 2 }, 60000],
    ["/v2/families/family-a/profile", { profile: {} }, 15000],
    [v3, undefined, 15000],
    [`${child}/snapshot`, undefined, 120000],
    [`${child}/sleep-feed-snapshot`, undefined, 15000],
    [
      `${child}/record-operations`,
      { operation: { collection: "extra", extraRecord: { kind: "avatar" } } },
      120000,
    ],
    [
      `${child}/record-operations`,
      { operation: { collection: "entry" } },
      15000,
    ],
  ];
  for (const [path, body, timeout] of cases) {
    const client = clientBoundary();
    const result = await client.api.familyRequest<{ ok: boolean }>(path, body);
    assert.equal(result.ok, true);
    assert.deepEqual(client.delays, [20000, timeout], path);
    assert.deepEqual(
      client.cancelled,
      [1, 2],
      "settled requests release their timer",
    );
    assert.equal(client.request()?.signal.aborted, false);
  }
});

test("child reads use the first-party V3 transport and reject unrecognized paths before requesting tokens", async () => {
  const client = clientBoundary();
  const roster = "/v3/families/11111111-1111-1111-1111-111111111111/children";
  const child = `${roster}/22222222-2222-2222-2222-222222222222`;
  client.response(304, undefined, '"child-scope"');
  const result = await client.api.familyConditionalRead(
    `${child}/snapshot`,
    '"child-scope"',
  );
  assert.equal(result.status, "not_modified");
  assert.equal(
    client.request()?.url,
    `https://family.example.invalid${child}/snapshot`,
  );
  assert.equal(client.request()?.headers["If-None-Match"], '"child-scope"');
  assert.equal(
    client.request()?.headers["X-LittleDays-Care-Schema"],
    undefined,
  );
  let tokenCalls = 0;
  client.token(async () => {
    tokenCalls++;
    return "unused";
  });
  for (const path of [
    `${roster}/../snapshot`,
    `${child}/snapshot?child=other`,
    `${child}/members`,
    "/v3/families",
    "/v3/unsupported",
  ])
    await assert.rejects(client.api.familyRequest(path), {
      code: "invalid_request",
      status: 0,
    });
  assert.equal(tokenCalls, 0);
  assert.equal(client.requestCount(), 1);
});

test("the permanent child deletion route is a recognized first-party V3 write", async () => {
  const client = clientBoundary();
  const child =
    "/v3/families/11111111-1111-1111-1111-111111111111/children/22222222-2222-2222-2222-222222222222";
  client.response(200, {
    childId: "22222222-2222-2222-2222-222222222222",
    deletedAt: "2026-11-26T00:00:00Z",
  });
  await client.api.familyRequest(`${child}/delete`, { operationId: "op" });
  assert.equal(
    client.request()?.url,
    `https://family.example.invalid${child}/delete`,
  );
  assert.equal(client.request()?.method, "POST");
  for (const path of [
    `${child}/delete/all`,
    `${child}/deleted`,
    `${child}/DELETE?x=1`,
  ])
    await assert.rejects(client.api.familyRequest(path, {}), {
      code: "invalid_request",
      status: 0,
    });
  assert.equal(client.requestCount(), 1);
});

test("creating a family with its children is a large first-party V3 write and never a read", async () => {
  const client = clientBoundary();
  client.response(200, { primary: {}, additionalChildren: [] });
  await client.api.familyRequest("/v3/families", { operationId: "op" });
  assert.equal(
    client.request()?.url,
    "https://family.example.invalid/v3/families",
  );
  assert.equal(client.request()?.method, "POST");
  // Same upload allowance as the single-child creation route.
  assert.deepEqual(client.delays, [20000, 120000]);
  for (const [path, body] of [
    ["/v3/families", undefined],
    ["/v3/families/", {}],
    ["/v3/families?x=1", {}],
    ["/v3/familiesx", {}],
  ] as const)
    await assert.rejects(client.api.familyRequest(path, body), {
      code: "invalid_request",
      status: 0,
    });
  assert.equal(client.requestCount(), 1);
});

test("AI requests time out after one minute without automatic retries", async () => {
  for (const stalledPhase of ["response", "body"]) {
    const client = clientBoundary();
    if (stalledPhase === "response") client.delay();
    else client.delayBody();
    const pending = client.api.familyRequest("/v2/sleep-predictions", {
      schemaVersion: 2,
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(client.delays, [20000, 60000], stalledPhase);
    assert.equal(client.request()?.signal.aborted, false);
    client.elapse(60000);
    client.callbacks[1]();
    await assert.rejects(pending, { code: "ai_request_timeout", status: 0 });
    assert.equal(client.request()?.signal.aborted, true);
    assert.equal(client.requestCount(), 1);
    assert.deepEqual(client.cancelled, [1, 2]);
    assert.deepEqual(client.diagnostics.at(-1), [
      "[family-request]",
      {
        operation: "write",
        phase: "api",
        durationMs: 60000,
        outcome: "timeout",
      },
    ]);
  }
});

test("AI timeout classification preserves cancellation and confirmed authorization failures", async () => {
  for (const mode of ["cancel", "forbidden", "token-timeout"] as const) {
    const client = clientBoundary();
    const signal = new AbortController();
    if (mode === "forbidden") {
      client.response(403);
      client.delayBody();
    } else if (mode === "token-timeout") {
      client.token(() => new Promise(() => {}));
    } else client.delay();
    const pending = client.api.familyRequest(
      "/v2/sleep-predictions",
      { schemaVersion: 2 },
      signal.signal,
    );
    await new Promise((resolve) => setImmediate(resolve));
    if (mode === "cancel") signal.abort();
    else client.callbacks[mode === "token-timeout" ? 0 : 1]();
    await assert.rejects(pending, {
      code:
        mode === "cancel"
          ? "network_unavailable"
          : mode === "forbidden"
            ? "forbidden"
            : "ai_request_timeout",
      status: mode === "forbidden" ? 403 : 0,
    });
    assert.equal(client.requestCount(), mode === "token-timeout" ? 0 : 1);
    assert.deepEqual(client.cancelled, mode === "token-timeout" ? [1] : [1, 2]);
  }
});

test("AI HTTP failures retain fixed codes and discard response details", async () => {
  for (const [code, status] of [
    ["ai_timeout", 504],
    ["ai_invalid_response", 503],
    ["ai_provider_busy", 503],
    ["ai_provider_unavailable", 503],
    ["ai_hourly_limit", 429],
    ["ai_daily_limit", 429],
    ["ai_busy", 429],
  ] as const) {
    const client = clientBoundary();
    client.response(status, {
      code,
      message: "private-provider-payload",
      records: [{ note: "private" }],
    });
    await assert.rejects(
      client.api.familyRequest("/v2/sleep-predictions", { schemaVersion: 2 }),
      (error: any) => {
        assert.equal(error.code, code);
        assert.equal(error.status, status);
        assert.equal(error.message, code);
        assert.equal(JSON.stringify(error).includes("private"), false);
        return true;
      },
    );
    assert.equal(client.requestCount(), 1);
    assert.equal(JSON.stringify(client.diagnostics).includes("private"), false);
  }
});

test("long snapshot requests still abort and release their timeout", async () => {
  const client = clientBoundary();
  client.delay();
  const pending = client.api.familyRequest("/v2/families/family-a/snapshot");
  await new Promise((resolve) => setImmediate(resolve));
  client.callbacks[1]();
  await assert.rejects(pending, /network_unavailable/);
  assert.equal(client.request()?.signal.aborted, true);
  assert.deepEqual(client.cancelled, [1, 2]);
});

test("stalled token refresh is bounded and a late token never sends a timed-out request", async () => {
  const client = clientBoundary();
  let release!: (value: string) => void;
  client.token(
    () =>
      new Promise<string>((resolve) => {
        release = resolve;
      }),
  );
  const pending = client.api.familyRequest("/v1/me");
  void pending.catch(() => {});
  await new Promise((resolve) => setImmediate(resolve));
  try {
    assert.equal(
      typeof client.callbacks[0],
      "function",
      "token acquisition must be inside the request deadline",
    );
    client.callbacks[0]();
    await assert.rejects(pending, /network_unavailable/);
    release("late-token");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(client.request(), undefined);
    assert.deepEqual(client.cancelled, [1]);
  } finally {
    release("cleanup-token");
    await pending.catch(() => {});
  }
});

test("session abort settles while token refresh is pending and never sends after late completion", async () => {
  const client = clientBoundary();
  let release!: (value: string) => void;
  client.token(
    () =>
      new Promise<string>((resolve) => {
        release = resolve;
      }),
  );
  const session = new AbortController();
  const pending = client.api.familyRequest("/v1/me", undefined, session.signal);
  let failed = false;
  void pending.catch(() => {
    failed = true;
  });
  await new Promise((resolve) => setImmediate(resolve));
  session.abort();
  await new Promise((resolve) => setImmediate(resolve));
  try {
    assert.equal(
      failed,
      true,
      "cancelling the session must not wait for token refresh",
    );
    await assert.rejects(pending, /network_unavailable/);
    release("late-token");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(client.request(), undefined);
    assert.deepEqual(client.cancelled, [1]);
  } finally {
    release("cleanup-token");
    await pending.catch(() => {});
  }
});

test("token expiry and session replacement retain their authentication errors", async () => {
  for (const code of ["sign_in_required", "session_changed"]) {
    const client = clientBoundary();
    client.token(async () => {
      throw new Error(code);
    });
    await assert.rejects(client.api.familyRequest("/v1/me"), new RegExp(code));
    assert.equal(client.request(), undefined);
  }
});

test("slow token acquisition receives a fresh identity HTTP budget and private phase timings", async () => {
  const client = clientBoundary();
  let release!: (token: string) => void;
  client.token(
    () =>
      new Promise<string>((resolve) => {
        release = resolve;
      }),
  );
  const pending = client.api.familyRequest("/v1/me");
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(client.delays, [20000]);
  client.elapse(14000);
  release("private-token-not-for-logs");
  await pending;
  assert.deepEqual(client.delays, [20000, 30000]);
  assert.deepEqual(client.diagnostics, [
    [
      "[family-request]",
      {
        operation: "identity",
        phase: "token",
        durationMs: 14000,
        outcome: "ok",
      },
    ],
    [
      "[family-request]",
      { operation: "identity", phase: "api", durationMs: 0, outcome: "ok" },
    ],
  ]);
});

test("HTTP timeout includes stalled response parsing and never automatically retries a write", async () => {
  const client = clientBoundary();
  client.delayBody();
  const pending = client.api.familyRequest(
    "/v2/families/private-family/profile",
    {
      profile: { email: "private@example.invalid" },
    },
  );
  void pending.catch(() => {});
  await new Promise((resolve) => setImmediate(resolve));
  client.elapse(15000);
  client.callbacks[1]();
  await assert.rejects(pending, /network_unavailable/);
  assert.equal(client.requestCount(), 1);
  assert.equal(client.request()?.signal.aborted, true);
  assert.deepEqual(client.diagnostics.at(-1), [
    "[family-request]",
    { operation: "write", phase: "api", durationMs: 15000, outcome: "timeout" },
  ]);
  assert.doesNotMatch(
    JSON.stringify(client.diagnostics),
    /private|Bearer|https:|profile/,
  );
});

test("session abort cancels HTTP immediately and diagnostics contain no error details", async () => {
  const client = clientBoundary();
  client.delay();
  const session = new AbortController();
  const pending = client.api.familyRequest("/v1/me", undefined, session.signal);
  void pending.catch(() => {});
  await new Promise((resolve) => setImmediate(resolve));
  session.abort();
  await assert.rejects(pending, /network_unavailable/);
  assert.equal(client.request()?.signal.aborted, true);
  assert.deepEqual(client.diagnostics.at(-1), [
    "[family-request]",
    {
      operation: "identity",
      phase: "api",
      durationMs: 0,
      outcome: "cancelled",
    },
  ]);
});

test("an already cancelled session never begins authentication or an HTTP request", async () => {
  const client = clientBoundary();
  let tokens = 0;
  client.token(async () => {
    tokens++;
    return "unused";
  });
  const session = new AbortController();
  session.abort();
  await assert.rejects(
    client.api.familyRequest("/v1/me", undefined, session.signal),
    /network_unavailable/,
  );
  assert.equal(tokens, 0);
  assert.equal(client.requestCount(), 0);
});

test("HTTP 401 requires sign-in immediately without waiting for an error body", async () => {
  const client = clientBoundary();
  client.response(401);
  client.delayBody();
  await assert.rejects(client.api.familyRequest("/v1/me"), {
    code: "sign_in_required",
    status: 401,
  });
  assert.equal(client.jsonCalls(), 0);
  assert.deepEqual(client.cancelled, [1, 2]);
  assert.deepEqual(client.diagnostics.at(-1), [
    "[family-request]",
    {
      operation: "identity",
      phase: "api",
      durationMs: 0,
      outcome: "authentication",
    },
  ]);
});

test("known client denials retain their status when an error body stalls", async () => {
  for (const status of [400, 403, 404, 408, 409, 429]) {
    const client = clientBoundary();
    client.response(status);
    client.delayBody();
    const pending = client.api.familyRequest("/v1/me");
    void pending.catch(() => {});
    await new Promise((resolve) => setImmediate(resolve));
    client.callbacks[1]();
    await assert.rejects(pending, {
      code: status === 403 ? "forbidden" : "request_failed",
      status,
    });
    assert.equal(client.requestCount(), 1);
  }
});

test("malformed client error bodies cannot turn access denial into a connection failure", async () => {
  for (const status of [400, 403, 409, 429]) {
    const client = clientBoundary();
    client.response(status);
    client.failJson();
    await assert.rejects(client.api.familyRequest("/v1/me"), {
      code: status === 403 ? "forbidden" : "request_failed",
      status,
    });
  }
});

test("normal 403 and other API errors preserve semantic codes and status", async () => {
  for (const [status, code] of [
    [403, "membership_revoked"],
    [409, "record_changed"],
    [503, "service_unavailable"],
    [503, "identity_unavailable"],
  ] as const) {
    const client = clientBoundary();
    client.response(status, { code });
    await assert.rejects(client.api.familyRequest("/v1/me"), { code, status });
  }
});

test("session recognition is a bounded authenticated first-party read with private diagnostics", async () => {
  const client = clientBoundary();
  const response = {
    status: "token_valid",
    userId: "11111111-1111-4111-8111-111111111111",
    accountAccess: "pending",
    familyAccess: "pending",
  };
  client.response(200, response);
  assert.equal(await client.api.familyRequest("/v1/session"), response);
  assert.equal(
    client.request()?.url,
    "https://family.example.invalid/v1/session",
  );
  assert.deepEqual(client.delays, [20000, 15000]);
  assert.equal(client.requestCount(), 1);
  assert.ok(
    JSON.stringify(client.diagnostics).includes('"operation":"session"'),
  );
  assert.ok(!JSON.stringify(client.diagnostics).includes(response.userId));
});

test("session HTTP denials and older-route 404 remain distinguishable from outages", async () => {
  for (const [status, code] of [
    [401, "sign_in_required"],
    [403, "forbidden"],
    [404, "request_failed"],
  ] as const) {
    const client = clientBoundary();
    client.response(status);
    client.failJson();
    await assert.rejects(client.api.familyRequest("/v1/session"), {
      code,
      status,
    });
  }
});

test("logout aborts session recognition before its HTTP deadline", async () => {
  const client = clientBoundary();
  client.delay();
  const session = new AbortController();
  const pending = client.api.familyRequest(
    "/v1/session",
    undefined,
    session.signal,
  );
  await new Promise((resolve) => setImmediate(resolve));
  session.abort();
  await assert.rejects(pending, /network_unavailable/);
  assert.equal(client.request()?.signal.aborted, true);
  assert.deepEqual(client.cancelled, [1, 2]);
});

test("AI durable job cancellation sends DELETE and accepts a bodyless acknowledgement", async () => {
  const client = clientBoundary();
  client.response(204);
  client.failJson();
  assert.equal(
    await client.api.familyRequest(
      "/v2/sleep-prediction-jobs/fictional-id",
      undefined,
      undefined,
      "DELETE",
    ),
    undefined,
  );
  assert.equal(client.request()?.method, "DELETE");
  assert.equal(client.jsonCalls(), 0);
  assert.equal(client.requestCount(), 1);
});

test("AI job status reads have a bounded transport timeout without changing generation or non-AI timeouts", async () => {
  const client = clientBoundary();
  client.delay();
  const pending = client.api.familyRequest(
    "/v2/sleep-prediction-jobs/fictional-id",
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(client.delays, [20000, 15000]);
  client.callbacks[1]();
  await assert.rejects(pending, { code: "ai_request_timeout", status: 0 });
  assert.equal(client.requestCount(), 1);
  assert.equal(client.request()?.signal.aborted, true);
});

test("conditional family reads authenticate one GET and return a modified value with its strong validator", async () => {
  const client = clientBoundary();
  const value = { revision: "8", entries: [] };
  client.response(200, value, '"scope-next"');
  const result = await client.api.familyConditionalRead(
    "/v2/families/family-a/sleep-feed-snapshot",
    '"scope-before"',
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    status: "modified",
    value,
    etag: '"scope-next"',
  });
  assert.equal(client.request()?.method, "GET");
  assert.equal(client.request()?.headers["If-None-Match"], '"scope-before"');
  assert.equal(
    client.request()?.headers.Authorization,
    "Bearer synthetic-test-only",
  );
  assert.equal(client.request()?.headers["X-LittleDays-Care-Schema"], "2");
  assert.equal(client.requestCount(), 1);
  assert.equal(client.jsonCalls(), 1);
  assert.deepEqual(client.delays, [20000, 15000]);
  assert.deepEqual(client.cancelled, [1, 2]);
  assert.doesNotMatch(
    JSON.stringify(client.diagnostics),
    /scope-before|scope-next|family-a|Bearer|entries/,
  );
});

test("matching conditional 304 reads return without parsing a body or retrying", async () => {
  const client = clientBoundary();
  client.response(304, undefined, '"scope-same"');
  client.failJson();
  const result = await client.api.familyConditionalRead(
    "/v2/families/family-a/sleep-feed-snapshot",
    '"scope-same"',
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    status: "not_modified",
    etag: '"scope-same"',
  });
  assert.equal(client.jsonCalls(), 0);
  assert.equal(client.requestCount(), 1);
  assert.deepEqual(client.cancelled, [1, 2]);
});

test("modified conditional reads tolerate missing or unsafe response validators without caching them", async () => {
  for (const etag of [
    null,
    "",
    'W/"weak"',
    "unquoted",
    '"line\r\nbreak"',
    `"${"a".repeat(511)}"`,
  ]) {
    const client = clientBoundary();
    const value = { revision: "1", entries: [] };
    client.response(200, value, etag);
    const result = await client.api.familyConditionalRead(
      "/v2/families/family-a/sleep-feed-snapshot",
      null,
    );
    assert.deepEqual(
      JSON.parse(JSON.stringify(result)),
      { status: "modified", value, etag: null },
      String(etag),
    );
    assert.equal(client.request()?.headers["If-None-Match"], undefined);
    assert.equal(client.jsonCalls(), 1);
  }
  const client = clientBoundary();
  const boundary = `"${"a".repeat(510)}"`;
  client.response(200, { ok: true }, boundary);
  const result = await client.api.familyConditionalRead(
    "/v2/families/family-a/sleep-feed-snapshot",
    null,
  );
  assert.equal(
    result.etag,
    boundary,
    "512 characters including quotes is the maximum accepted validator",
  );
});

test("conditional 304 cannot acknowledge a missing, mismatched or unsafe validator", async () => {
  for (const [expected, returned] of [
    [null, '"scope"'],
    ['"scope"', null],
    ['"scope"', '"other"'],
    ['"scope"', 'W/"scope"'],
    ['"scope"', '"line\r\nbreak"'],
    ['"scope"', `"${"a".repeat(511)}"`],
  ] as const) {
    const client = clientBoundary();
    client.response(304, undefined, returned);
    client.failJson();
    await assert.rejects(
      client.api.familyConditionalRead(
        "/v2/families/family-a/sleep-feed-snapshot",
        expected,
      ),
      { code: "invalid_response" },
    );
    assert.equal(client.jsonCalls(), 0);
    assert.equal(client.requestCount(), 1);
  }
});

test("unsafe outgoing conditional validators fail before token acquisition or HTTP", async () => {
  for (const etag of ['W/"weak"', '"line\r\nbreak"', `"${"a".repeat(511)}"`]) {
    const client = clientBoundary();
    let tokens = 0;
    client.token(async () => {
      tokens++;
      return "unused-token";
    });
    await assert.rejects(
      client.api.familyConditionalRead(
        "/v2/families/family-a/sleep-feed-snapshot",
        etag,
      ),
      { code: "invalid_request", status: 0 },
    );
    assert.equal(tokens, 0);
    assert.equal(client.requestCount(), 0);
    assert.equal(client.jsonCalls(), 0);
    assert.deepEqual(client.delays, []);
    assert.deepEqual(client.diagnostics, []);
  }
});

test("conditional reads reject non-200 success statuses instead of treating them as a snapshot", async () => {
  for (const status of [201, 202, 204]) {
    const client = clientBoundary();
    client.response(status, { revision: "1", entries: [] });
    await assert.rejects(
      client.api.familyConditionalRead(
        "/v2/families/family-a/sleep-feed-snapshot",
        null,
      ),
      { code: "invalid_response" },
    );
    assert.equal(client.requestCount(), 1);
  }
});

test("conditional reads preserve authentication, revocation and deleted-account denials", async () => {
  for (const [status, code] of [
    [401, "sign_in_required"],
    [403, "membership_revoked"],
    [410, "account_deleted"],
  ] as const) {
    const client = clientBoundary();
    client.response(status, { code });
    if (status === 401) client.failJson();
    await assert.rejects(
      client.api.familyConditionalRead(
        "/v2/families/family-a/sleep-feed-snapshot",
        '"scope"',
      ),
      { code, status },
    );
    assert.equal(client.requestCount(), 1);
    if (status === 401) assert.equal(client.jsonCalls(), 0);
  }
});

test("conditional reads cancel before token completion and never send a late request", async () => {
  const client = clientBoundary();
  let release!: (value: string) => void;
  client.token(
    () =>
      new Promise<string>((resolve) => {
        release = resolve;
      }),
  );
  const session = new AbortController();
  const pending = client.api.familyConditionalRead(
    "/v2/families/family-a/sleep-feed-snapshot",
    '"scope"',
    session.signal,
  );
  void pending.catch(() => {});
  await new Promise((resolve) => setImmediate(resolve));
  session.abort();
  await assert.rejects(pending, { code: "network_unavailable" });
  release("late-token");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(client.requestCount(), 0);
  assert.deepEqual(client.cancelled, [1]);
});

test("server timing admits only bounded fixed numeric metrics without exposing raw header values", async () => {
  const client = clientBoundary();
  client.serverTiming(
    'directory_lookup;dur=125.25, sql_commands;dur=84;count=4, private_user_email;dur=2, total;dur=600001, serialize;dur=NaN, family_lock;dur=5;desc="private-family-detail"',
  );
  await client.api.familyRequest("/v1/me");
  const timings = client.diagnostics.filter(
    (entry: any) => entry[0] === "[family-api-timing]",
  );
  assert.deepEqual(timings, [
    [
      "[family-api-timing]",
      {
        operation: "identity",
        status: 200,
        metrics: { directory_lookup: 125.25, sql_commands: 84 },
      },
    ],
  ]);
  assert.doesNotMatch(
    JSON.stringify(client.diagnostics),
    /private|600001|NaN|family_lock/,
  );
});

test("oversized server timing headers are ignored without affecting conditional success", async () => {
  const client = clientBoundary();
  client.serverTiming(`total;dur=1,${"private".repeat(300)}`);
  client.response(304, undefined, '"scope"');
  const result = await client.api.familyConditionalRead(
    "/v2/families/family-a/sleep-feed-snapshot",
    '"scope"',
  );
  assert.equal(result.status, "not_modified");
  assert.equal(
    client.diagnostics.some((entry: any) => entry[0] === "[family-api-timing]"),
    false,
  );
  assert.equal(client.jsonCalls(), 0);
});

test("a refused device access token is exchanged and the request repeated exactly once", async () => {
  const client = clientBoundary();
  const tokens = ["lda1.first", "lda1.second", "lda1.third"];
  const rejected: string[] = [];
  client.token(async () => tokens.shift()!);
  client.rejected((token) => {
    rejected.push(token);
    return token.startsWith("lda1.");
  });
  client.statuses(401);
  client.response(200, { ok: true });
  assert.deepEqual(
    await client.api.familyRequest("/v1/families/family-a/leave", {}),
    { ok: true },
  );
  assert.deepEqual(client.authorizations, [
    "Bearer lda1.first",
    "Bearer lda1.second",
  ]);
  assert.deepEqual(rejected, ["lda1.first"]);

  // A second refusal is final: no further exchange, no third request.
  client.statuses(401, 401);
  await assert.rejects(
    client.api.familyRequest("/v1/me"),
    (error: any) => error.code === "sign_in_required" && error.status === 401,
  );
  assert.equal(client.requestCount(), 4);
  assert.deepEqual(rejected, ["lda1.first", "lda1.third"]);
});

test("a refused Microsoft token and a refused exchange still require sign-in without a repeat", async () => {
  const microsoft = clientBoundary();
  microsoft.token(async () => "synthetic-microsoft-token");
  microsoft.rejected(() => false);
  microsoft.response(401);
  await assert.rejects(
    microsoft.api.familyRequest("/v1/me"),
    (error: any) => error.code === "sign_in_required" && error.status === 401,
  );
  assert.equal(microsoft.requestCount(), 1);

  const device = clientBoundary();
  let calls = 0;
  device.token(async () => {
    if (calls++ === 0) return "lda1.first";
    throw new Error("sign_in_required");
  });
  device.rejected(() => true);
  device.response(401);
  await assert.rejects(
    device.api.familyRequest("/v1/me"),
    (error: any) => error.code === "sign_in_required",
  );
  assert.equal(device.requestCount(), 1);

  // A connection failure during the exchange is not a refusal.
  const offline = clientBoundary();
  calls = 0;
  offline.token(async () => {
    if (calls++ === 0) return "lda1.first";
    throw new Error("network_unavailable");
  });
  offline.rejected(() => true);
  offline.response(401);
  await assert.rejects(
    offline.api.familyRequest("/v1/me"),
    (error: any) => error.code === "network_unavailable",
  );
});
