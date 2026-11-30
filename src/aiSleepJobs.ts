import type { AiSleepRequest, AiSleepResponse } from "./aiSleep";

export const AI_SLEEP_JOB_CONSENT_VERSION = "sleep-ai-jobs-v1";
export const AI_SLEEP_JOB_POLL_MS = 4000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIGEST = /^[0-9a-f]{64}$/i;
export const validAiJobId = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

export type AiSleepJobSubmission = {
  operationId: string;
  consentVersion: typeof AI_SLEEP_JOB_CONSENT_VERSION;
  consentGeneration: string;
  request: AiSleepRequest;
};
export type AiSleepJob = {
  jobId: string;
  inputRevision: string;
  requestNow: string;
  status:
    "queued" | "running" | "completed" | "failed" | "cancelled" | "expired";
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  prediction: AiSleepResponse | null;
  errorCode: string | null;
};
/** Metadata only: never contains records, a birth date, name, or forecast. */
export type AiSleepJobRef = {
  /** Missing on legacy persisted references; normalize to 2 without replaying. */
  schemaVersion: 2 | 3;
  operationId: string;
  consentGeneration: string;
  inputRevision: string;
  sourceDigest: string;
  requestNow: string;
  timeZone: string;
  expiresAt: string;
  previousJobId: string | null;
};
export type AiSleepJobAccess = {
  capabilities: (signal: AbortSignal) => Promise<unknown>;
  submit: (
    input: AiSleepJobSubmission,
    signal: AbortSignal,
  ) => Promise<unknown>;
  get: (jobId: string, signal: AbortSignal) => Promise<unknown>;
  cancel: (jobId: string, signal: AbortSignal) => Promise<void>;
  revoke: (generation: string, signal: AbortSignal) => Promise<void>;
};

export function parseAiSleepJobCapabilities(value: unknown): boolean | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  return typeof raw.enabled === "boolean" &&
    raw.consentVersion === AI_SLEEP_JOB_CONSENT_VERSION &&
    raw.remainingDaySchemaVersion === 3 &&
    raw.remainingDayConsentVersion === "sleep-ai-v2"
    ? raw.enabled
    : null;
}
export function parseAiSleepJobRef(value: unknown): AiSleepJobRef | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as AiSleepJobRef;
  const legacy = !Object.hasOwn(raw, "schemaVersion");
  if (
    (!legacy && raw.schemaVersion !== 2 && raw.schemaVersion !== 3) ||
    !validAiJobId(raw.operationId) ||
    !validAiJobId(raw.consentGeneration) ||
    typeof raw.inputRevision !== "string" ||
    !DIGEST.test(raw.inputRevision) ||
    typeof raw.sourceDigest !== "string" ||
    !DIGEST.test(raw.sourceDigest) ||
    typeof raw.requestNow !== "string" ||
    !Number.isFinite(Date.parse(raw.requestNow)) ||
    typeof raw.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(raw.expiresAt)) ||
    Date.parse(raw.expiresAt) <= Date.parse(raw.requestNow) ||
    typeof raw.timeZone !== "string" ||
    raw.timeZone.length > 100 ||
    (raw.previousJobId !== null && !validAiJobId(raw.previousJobId)) ||
    Object.keys(raw).length !== (legacy ? 8 : 9)
  )
    return null;
  return {
    schemaVersion: legacy ? 2 : raw.schemaVersion,
    operationId: raw.operationId,
    consentGeneration: raw.consentGeneration,
    inputRevision: raw.inputRevision,
    sourceDigest: raw.sourceDigest,
    requestNow: raw.requestNow,
    timeZone: raw.timeZone,
    expiresAt: raw.expiresAt,
    previousJobId: raw.previousJobId,
  };
}
export function parseAiSleepJob(
  value: unknown,
  ref: AiSleepJobRef,
): AiSleepJob | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as AiSleepJob;
  if (
    raw.jobId !== ref.operationId ||
    raw.inputRevision !== ref.inputRevision ||
    Date.parse(raw.requestNow) !== Date.parse(ref.requestNow) ||
    Date.parse(raw.expiresAt) !== Date.parse(ref.expiresAt) ||
    ![
      "queued",
      "running",
      "completed",
      "failed",
      "cancelled",
      "expired",
    ].includes(raw.status) ||
    !Number.isFinite(Date.parse(raw.createdAt)) ||
    !Number.isFinite(Date.parse(raw.updatedAt)) ||
    (raw.status === "completed" ? !raw.prediction : raw.prediction !== null) ||
    (raw.errorCode !== null &&
      (typeof raw.errorCode !== "string" ||
        !/^[a-z_]{1,60}$/.test(raw.errorCode)))
  )
    return null;
  return raw;
}
