import assert from "node:assert/strict";
import test from "node:test";
import {
  aiSleepFailureReason,
  aiSleepTransportError,
  type AiSleepApiFailure,
} from "./aiSleepAccess";

test("AI failure categories require exact allowlisted code and status pairs", () => {
  for (const [code, status, reason] of [
    ["ai_request_timeout", 0, "timeout"],
    ["ai_timeout", 504, "timeout"],
    ["ai_invalid_response", 503, "invalid_response"],
    ["ai_provider_busy", 503, "busy"],
    ["ai_provider_unavailable", 503, "unavailable"],
    ["ai_hourly_limit", 429, "hourly_limit"],
    ["ai_daily_limit", 429, "daily_limit"],
    ["ai_busy", 429, "busy"],
    ["rate_limited", 429, "rate_limited"],
    ["prediction_day_changed", 409, "day_changed"],
    ["invalid_input", 422, "invalid_input"],
    ["invalid_prediction_input", 422, "invalid_input"],
    ["sign_in_required", 401, "sign_in_required"],
    ["forbidden", 403, "forbidden"],
    ["recovery_blocked", 503, "unavailable"],
    ["service_unavailable", 503, "unavailable"],
    ["network_unavailable", 0, "network"],
  ] as const) {
    const error = aiSleepTransportError(code, status);
    assert.ok(error, `${code}:${status}`);
    assert.deepEqual(error.failure, { code, status });
    assert.equal(aiSleepFailureReason(error.failure), reason, code);
    for (const wrongStatus of [
      0, 401, 403, 409, 422, 429, 500, 503, 504,
    ].filter((value) => value !== status)) {
      assert.equal(
        aiSleepTransportError(code, wrongStatus),
        null,
        `${code}:${wrongStatus}`,
      );
      assert.equal(
        aiSleepFailureReason({
          code,
          status: wrongStatus,
        } as AiSleepApiFailure),
        undefined,
      );
    }
  }
  for (const code of [
    "private_provider_error",
    "__proto__",
    "constructor",
    "toString",
    "ai_timeout private-payload",
  ])
    assert.equal(aiSleepTransportError(code, 503), null);
  assert.equal(aiSleepTransportError("ai_timeout", "504"), null);
  assert.equal(aiSleepFailureReason(), undefined);
});
