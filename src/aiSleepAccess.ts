import type { AiSleepRequest, AiSleepScope } from "./aiSleep";
import type { AiSleepJobAccess } from "./aiSleepJobs";

const SAFE_API_FAILURES = {
  ai_request_timeout: 0,
  ai_timeout: 504,
  ai_invalid_response: 503,
  ai_provider_busy: 503,
  ai_provider_unavailable: 503,
  ai_hourly_limit: 429,
  ai_daily_limit: 429,
  ai_busy: 429,
  rate_limited: 429,
  prediction_day_changed: 409,
  invalid_input: 422,
  invalid_prediction_input: 422,
  sign_in_required: 401,
  forbidden: 403,
  recovery_blocked: 503,
  service_unavailable: 503,
  network_unavailable: 0,
  job_not_found: 404,
  ai_consent_revoked: 403,
  idempotency_conflict: 409,
  operation_reused: 409,
  account_deleted: 410,
  membership_revoked: 403,
  membership_changed: 409,
  history_changed: 409,
  child_not_found: 404,
  child_archived: 409,
  child_epoch_changed: 409,
} as const;
export type AiSleepApiFailure = {
  code: keyof typeof SAFE_API_FAILURES;
  status: (typeof SAFE_API_FAILURES)[keyof typeof SAFE_API_FAILURES];
};

export type AiSleepFailureReason =
  | "timeout"
  | "invalid_response"
  | "busy"
  | "hourly_limit"
  | "daily_limit"
  | "rate_limited"
  | "network"
  | "sign_in_required"
  | "forbidden"
  | "invalid_input"
  | "day_changed"
  | "unavailable";

/** Fixed presentation categories only; never return server or provider text. */
export function aiSleepFailureReason(
  failure?: AiSleepApiFailure,
): AiSleepFailureReason | undefined {
  if (!failure || !aiSleepTransportError(failure.code, failure.status))
    return undefined;
  switch (failure.code) {
    case "ai_request_timeout":
    case "ai_timeout":
      return "timeout";
    case "ai_invalid_response":
    case "operation_reused":
    case "idempotency_conflict":
      return "invalid_response";
    case "ai_busy":
    case "ai_provider_busy":
      return "busy";
    case "ai_hourly_limit":
      return "hourly_limit";
    case "ai_daily_limit":
      return "daily_limit";
    case "rate_limited":
      return "rate_limited";
    case "network_unavailable":
      return "network";
    case "sign_in_required":
      return "sign_in_required";
    case "forbidden":
    case "account_deleted":
    case "membership_revoked":
    case "membership_changed":
    case "history_changed":
    case "ai_consent_revoked":
      return "forbidden";
    case "invalid_input":
    case "invalid_prediction_input":
      return "invalid_input";
    case "prediction_day_changed":
      return "day_changed";
    default:
      return "unavailable";
  }
}

/** A durable terminal job carries a code, not an HTTP failure status. */
export function aiSleepJobFailure(
  code: unknown,
): AiSleepApiFailure | undefined {
  if (typeof code !== "string" || !Object.hasOwn(SAFE_API_FAILURES, code))
    return undefined;
  return aiSleepTransportError(
    code,
    SAFE_API_FAILURES[code as keyof typeof SAFE_API_FAILURES],
  )?.failure;
}

/** Only the first-party API adapter may translate a recognized API exception. */
export class AiSleepTransportError extends Error {
  constructor(public readonly failure: AiSleepApiFailure) {
    super("ai_sleep_request_failed");
  }
}

export function aiSleepTransportError(
  code: unknown,
  status: unknown,
): AiSleepTransportError | null {
  if (
    typeof code !== "string" ||
    !Object.hasOwn(SAFE_API_FAILURES, code) ||
    SAFE_API_FAILURES[code as keyof typeof SAFE_API_FAILURES] !== status
  )
    return null;
  return new AiSleepTransportError({
    code: code as AiSleepApiFailure["code"],
    status: status as AiSleepApiFailure["status"],
  });
}

/** First-party access only. No provider credential or bearer token reaches UI. */
export type AiSleepAccess = {
  authorityKey: string;
  consentScope: string;
  scope: AiSleepScope;
  capabilities: (signal: AbortSignal) => Promise<unknown>;
  predict: (request: AiSleepRequest, signal: AbortSignal) => Promise<unknown>;
  jobs?: AiSleepJobAccess;
};

/** Presentation identity only. Never grants access or carries request methods. */
export type AiSleepReconnectContext = Pick<
  AiSleepAccess,
  "consentScope" | "scope"
>;

export type AiSleepCapabilities = {
  enabled: boolean;
  consentVersion: "sleep-ai-v1";
  provider: "OpenAI";
  requiresSignIn: true;
  wholeDaySchemaVersion: 2;
  wholeDayConsentVersion: "sleep-ai-v2";
  remainingDaySchemaVersion: 3;
  remainingDayConsentVersion: "sleep-ai-v2";
};

export function parseAiSleepCapabilities(
  value: unknown,
): AiSleepCapabilities | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (
    typeof data.enabled !== "boolean" ||
    data.consentVersion !== "sleep-ai-v1" ||
    data.provider !== "OpenAI" ||
    data.requiresSignIn !== true ||
    data.wholeDaySchemaVersion !== 2 ||
    data.wholeDayConsentVersion !== "sleep-ai-v2" ||
    data.remainingDaySchemaVersion !== 3 ||
    data.remainingDayConsentVersion !== "sleep-ai-v2"
  )
    return null;
  return {
    enabled: data.enabled,
    consentVersion: data.consentVersion,
    provider: data.provider,
    requiresSignIn: data.requiresSignIn,
    wholeDaySchemaVersion: data.wholeDaySchemaVersion,
    wholeDayConsentVersion: data.wholeDayConsentVersion,
    remainingDaySchemaVersion: data.remainingDaySchemaVersion,
    remainingDayConsentVersion: data.remainingDayConsentVersion,
  };
}
