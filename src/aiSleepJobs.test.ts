import assert from "node:assert/strict";
import test from "node:test";
import {
  parseAiSleepJob,
  parseAiSleepJobCapabilities,
  parseAiSleepJobRef,
  validAiJobId,
  type AiSleepJobRef,
} from "./aiSleepJobs";
const ref: AiSleepJobRef = {
  schemaVersion: 3,
  operationId: "00000000-0000-0000-0000-000000000001",
  consentGeneration: "00000000-0000-0000-0000-000000000099",
  inputRevision: "a".repeat(64),
  sourceDigest: "b".repeat(64),
  requestNow: "2026-10-12T04:00:00.000Z",
  expiresAt: "2026-10-12T13:00:00.000Z",
  timeZone: "Australia/Melbourne",
  previousJobId: null,
};
const job = {
  jobId: ref.operationId,
  inputRevision: ref.inputRevision,
  requestNow: ref.requestNow,
  expiresAt: ref.expiresAt,
  createdAt: ref.requestNow,
  updatedAt: ref.requestNow,
  status: "queued",
  prediction: null,
  errorCode: null,
};
test("AI job capability requires separate explicit server-storage consent", () => {
  assert.equal(
    parseAiSleepJobCapabilities({
      enabled: true,
      consentVersion: "sleep-ai-jobs-v1",
      remainingDaySchemaVersion: 3,
      remainingDayConsentVersion: "sleep-ai-v2",
    }),
    true,
  );
  assert.equal(
    parseAiSleepJobCapabilities({
      enabled: false,
      consentVersion: "sleep-ai-jobs-v1",
      remainingDaySchemaVersion: 3,
      remainingDayConsentVersion: "sleep-ai-v2",
    }),
    false,
  );
  for (const value of [
    null,
    { enabled: true, consentVersion: "sleep-ai-v2" },
    { enabled: "true", consentVersion: "sleep-ai-jobs-v1" },
    { enabled: true, consentVersion: "sleep-ai-jobs-v1" },
    {
      enabled: true,
      consentVersion: "sleep-ai-jobs-v1",
      remainingDaySchemaVersion: 2,
      remainingDayConsentVersion: "sleep-ai-v2",
    },
  ])
    assert.equal(parseAiSleepJobCapabilities(value), null);
});
test("AI job metadata validates immutable operation, generation, digests and expiry without arbitrary stored fields", () => {
  assert.deepEqual(parseAiSleepJobRef(ref), ref);
  for (const patch of [
    { operationId: "../other" },
    { schemaVersion: 1 },
    { consentGeneration: "" },
    { inputRevision: "bad" },
    { sourceDigest: "bad" },
    { previousJobId: "https://other" },
    { requestNow: "bad" },
    { expiresAt: ref.requestNow },
    { records: [] },
  ])
    assert.equal(parseAiSleepJobRef({ ...ref, ...patch }), null);
  assert(validAiJobId(ref.operationId));
  assert.equal(validAiJobId(null), false);
});

test("AI legacy persisted metadata retains its operation identity and is tagged schema 2 rather than silently upgraded", () => {
  const { schemaVersion: _version, ...legacy } = ref;
  assert.deepEqual(parseAiSleepJobRef(legacy), { ...legacy, schemaVersion: 2 });
});
test("AI job response rejects mismatched identity, revision, submitted clock and terminal shapes", () => {
  assert.deepEqual(parseAiSleepJob(job, ref), job);
  assert(
    parseAiSleepJob({ ...job, requestNow: "2026-10-12T04:00:00+00:00" }, ref),
  );
  for (const patch of [
    { jobId: "other" },
    { inputRevision: "b".repeat(64) },
    { requestNow: "2026-10-12T04:01:00Z" },
    { expiresAt: "2026-10-13T13:00:00Z" },
    { status: "unknown" },
    { prediction: {} },
    { createdAt: "bad" },
    { errorCode: "private message" },
    { status: "completed", prediction: null },
  ])
    assert.equal(parseAiSleepJob({ ...job, ...patch }, ref), null);
});
