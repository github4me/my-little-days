import {
  AI_SLEEP_CONSENT_VERSION,
  AI_SLEEP_SCHEMA_VERSION,
  buildAiSleepInput,
  aiSleepDayBounds,
  validateAiSleepPreviousEstimate,
  validateAiSleepResponse,
  type AiSleepPreviousEstimate,
  type AiSleepRequest,
} from "./aiSleep";
import {
  AiSleepTransportError,
  aiSleepTransportError,
  aiSleepJobFailure,
  type AiSleepApiFailure,
} from "./aiSleepAccess";
import type { AiSleepClientState, AiSleepContext } from "./aiSleepCoordinator";
import {
  AI_SLEEP_JOB_CONSENT_VERSION,
  AI_SLEEP_JOB_POLL_MS,
  parseAiSleepJob,
  type AiSleepJob,
  type AiSleepJobAccess,
  type AiSleepJobRef,
  type AiSleepJobSubmission,
} from "./aiSleepJobs";

export type AiSleepJobContext = AiSleepContext & {
  storageScope: string;
  consentGeneration: string | null;
};
type Dependencies = {
  digest: (value: string) => Promise<string>;
  uuid: () => string;
  jobs: AiSleepJobAccess;
  load: (scope: string) => Promise<AiSleepJobRef | null>;
  save: (
    scope: string,
    generation: string,
    value: AiSleepJobRef | null,
  ) => Promise<void>;
  now?: () => number;
  onState: (state: AiSleepClientState) => void;
  schedule?: (
    callback: () => void,
    ms: number,
  ) => ReturnType<typeof setTimeout>;
  unschedule?: (timer: ReturnType<typeof setTimeout>) => void;
};

/** A phone transport can end; an acknowledged server job is not cancelled by it. */
export class AiSleepJobCoordinator {
  private state: AiSleepClientState = { status: "disabled" };
  private context: AiSleepJobContext | null = null;
  private ref: AiSleepJobRef | null = null;
  private envelope: AiSleepJobSubmission | null = null;
  private previous: AiSleepPreviousEstimate | null = null;
  private previousJobId: string | null = null;
  private continuity = "";
  private fingerprint = "";
  private epoch = 0;
  private disposed = false;
  private foreground = true;
  private controller: AbortController | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;
  private resumePending = false;
  private submitNext = false;
  private retryFingerprint = "";
  private transientFailures = 0;
  constructor(private readonly dependencies: Dependencies) {}
  getState() {
    return this.state;
  }
  private now() {
    return (this.dependencies.now ?? Date.now)();
  }
  private publish(state: AiSleepClientState) {
    this.state = state;
    this.dependencies.onState(state);
  }
  private stopTimer() {
    if (this.timer !== null)
      (this.dependencies.unschedule ?? clearTimeout)(this.timer);
    this.timer = null;
  }
  private invalidate() {
    this.epoch++;
    this.stopTimer();
    this.controller?.abort();
    this.controller = null;
    this.running = null;
  }
  setForeground(value: boolean) {
    this.foreground = value;
    this.stopTimer();
    if (!value) this.controller?.abort();
    else {
      this.resumePending = true;
      if (!this.ref && this.context && this.state.status === "loading") {
        this.fingerprint = "";
        void this.update(this.context);
      } else void this.step();
    }
  }
  private later(ms = AI_SLEEP_JOB_POLL_MS) {
    if (this.disposed || !this.foreground || this.state.status !== "loading")
      return;
    this.stopTimer();
    this.timer = (this.dependencies.schedule ?? setTimeout)(() => {
      this.timer = null;
      if (!this.ref && this.context) {
        this.fingerprint = "";
        void this.update(this.context);
      } else void this.step();
    }, ms) as ReturnType<typeof setTimeout>;
  }
  private transientRetryDelay() {
    this.transientFailures = Math.min(5, this.transientFailures + 1);
    return Math.min(
      60_000,
      AI_SLEEP_JOB_POLL_MS * 2 ** (this.transientFailures - 1),
    );
  }
  async update(context: AiSleepJobContext): Promise<void> {
    if (this.disposed) return;
    this.context = {
      ...context,
      scope: { ...context.scope },
      entries: context.entries.map((x) => ({ ...x })),
    };
    const gate = !context.enabled
      ? "disabled"
      : context.consentVersion !== AI_SLEEP_CONSENT_VERSION ||
          !context.consentGeneration
        ? "consent_required"
        : !context.authorityKey
          ? "sign_in_required"
          : null;
    if (gate) {
      this.invalidate();
      this.retryFingerprint = "";
      this.transientFailures = 0;
      this.ref = null;
      this.envelope = null;
      this.previous = null;
      this.previousJobId = null;
      this.fingerprint = "";
      this.publish({ status: gate });
      return;
    }
    const now = this.now();
    const built = buildAiSleepInput({ ...context, now: new Date(now) });
    if (!built.ok) {
      this.invalidate();
      this.fingerprint = "";
      this.publish({ status: "invalid_input", invalidReason: built.reason });
      return;
    }
    const fingerprint = JSON.stringify([
      context.authorityKey,
      context.storageScope,
      context.consentGeneration,
      built.revisionSource,
    ]);
    if (fingerprint !== this.retryFingerprint) {
      this.retryFingerprint = fingerprint;
      this.transientFailures = 0;
    }
    if (fingerprint === this.fingerprint) {
      if (this.ref && Date.parse(this.ref.expiresAt) <= now) {
        this.invalidate();
        this.publish({ status: "expired" });
      }
      return;
    }
    const oldRef = this.ref;
    const oldEnvelope = this.envelope;
    const oldPending = this.state.status === "loading";
    this.invalidate();
    const epoch = this.epoch;
    const preparation = new AbortController();
    this.controller = preparation;
    const current = () =>
      !this.disposed && epoch === this.epoch && !preparation.signal.aborted;
    this.fingerprint = fingerprint;
    this.ref = null;
    this.envelope = null;
    const continuity = JSON.stringify([
      context.storageScope,
      context.consentGeneration,
      context.timeZone,
      aiSleepDayBounds(context.timeZone, now).localDay,
    ]);
    if (continuity !== this.continuity) {
      this.previous = null;
      this.previousJobId = null;
      this.continuity = continuity;
    }
    this.publish({ status: "loading" });
    try {
      const sourceDigest = await this.dependencies.digest(built.revisionSource);
      if (!current()) return;
      const saved = await this.dependencies.load(context.storageScope);
      if (!current()) return;
      if (
        saved &&
        saved.schemaVersion === AI_SLEEP_SCHEMA_VERSION &&
        saved.consentGeneration === context.consentGeneration &&
        saved.sourceDigest === sourceDigest &&
        saved.timeZone === context.timeZone &&
        Date.parse(saved.expiresAt) > now
      ) {
        const original = buildAiSleepInput({
          ...context,
          now: new Date(saved.requestNow),
        });
        if (
          !original.ok ||
          (await this.dependencies.digest(original.revisionSource)) !==
            sourceDigest
        )
          throw new Error("invalid_saved_job");
        if (!current()) return;
        this.ref = saved;
        this.submitNext = false;
      } else {
        if (saved && saved.schemaVersion !== AI_SLEEP_SCHEMA_VERSION) {
          // Keep the durable old identity until cancellation is acknowledged.
          // Never rebuild an old request under a new schema or reuse its output.
          await this.dependencies.jobs.cancel(
            saved.operationId,
            preparation.signal,
          );
          if (!current()) return;
        }
        if (
          saved &&
          saved.schemaVersion === AI_SLEEP_SCHEMA_VERSION &&
          (saved.operationId !== oldRef?.operationId || !oldEnvelope) &&
          saved.consentGeneration === context.consentGeneration &&
          saved.timeZone === context.timeZone &&
          Date.parse(saved.expiresAt) > now &&
          !this.previous
        ) {
          if (!this.foreground) {
            this.fingerprint = "";
            return;
          }
          const restored = await this.recoverPrevious(
            saved,
            preparation.signal,
          );
          if (!current()) return;
          this.previous = restored?.estimate ?? null;
          this.previousJobId = restored?.id ?? null;
        }
        const previousEstimate = validateAiSleepPreviousEstimate(
          this.previous,
          context.timeZone,
          now,
        );
        const inputRevision = await this.dependencies.digest(
          JSON.stringify([built.revisionSource, previousEstimate]),
        );
        if (!current()) return;
        const ref: AiSleepJobRef = {
          schemaVersion: AI_SLEEP_SCHEMA_VERSION,
          operationId: this.dependencies.uuid(),
          consentGeneration: context.consentGeneration!,
          sourceDigest,
          inputRevision,
          requestNow: built.input.now,
          timeZone: context.timeZone,
          expiresAt: new Date(
            aiSleepDayBounds(context.timeZone, now).todayEnd,
          ).toISOString(),
          previousJobId: previousEstimate ? this.previousJobId : null,
        };
        // Persist the operation ID before the first byte can reach the server.
        await this.dependencies.save(
          context.storageScope,
          context.consentGeneration!,
          ref,
        );
        if (!current()) return;
        this.ref = ref;
        this.envelope = {
          operationId: ref.operationId,
          consentVersion: AI_SLEEP_JOB_CONSENT_VERSION,
          consentGeneration: ref.consentGeneration,
          request: { ...built.input, inputRevision, previousEstimate },
        };
        this.submitNext = true;
        if (
          oldPending &&
          oldRef &&
          oldRef.operationId !== this.previousJobId &&
          oldRef.consentGeneration === ref.consentGeneration
        ) {
          // This is supersession, never backgrounding. Completion is still fenced.
          void this.dependencies.jobs
            .cancel(oldRef.operationId, new AbortController().signal)
            .catch(() => {});
        }
      }
      if (current()) void this.step();
    } catch (error) {
      if (current()) {
        const failure = this.safeFailure(error);
        if (
          failure &&
          [
            "network_unavailable",
            "ai_request_timeout",
            "service_unavailable",
          ].includes(failure.code)
        )
          this.later(this.transientRetryDelay());
        else
          this.publish({
            status: "unavailable",
            ...(failure ? { apiFailure: failure } : {}),
          });
      }
    }
  }
  private async recoverPrevious(
    saved: AiSleepJobRef,
    signal: AbortSignal,
  ): Promise<{ id: string; estimate: AiSleepPreviousEstimate } | null> {
    let raw: unknown = null;
    try {
      raw = await this.dependencies.jobs.get(saved.operationId, signal);
    } catch (error) {
      if (this.safeFailure(error)?.code !== "job_not_found") throw error;
    }
    const job = raw === null ? null : parseAiSleepJob(raw, saved);
    if (raw !== null && !job) throw new Error("invalid_saved_job");
    let id = saved.operationId;
    let prediction: unknown =
      job?.status === "completed" ? job.prediction : null;
    if (!prediction && saved.previousJobId) {
      id = saved.previousJobId;
      const prior = (await this.dependencies.jobs.get(
        id,
        signal,
      )) as AiSleepJob;
      if (prior?.jobId !== id || prior.status !== "completed")
        throw new Error("missing_prior_estimate");
      prediction = prior.prediction;
    }
    if (
      !prediction ||
      (prediction as { schemaVersion?: number }).schemaVersion !==
        AI_SLEEP_SCHEMA_VERSION ||
      (prediction as { status?: string }).status !== "ready"
    )
      return null;
    const data = prediction as AiSleepPreviousEstimate;
    const estimate = validateAiSleepPreviousEstimate(
      { generatedAt: data.generatedAt, periods: data.periods },
      saved.timeZone,
      this.now(),
    );
    if (!estimate) throw new Error("invalid_prior_estimate");
    return { id, estimate };
  }
  private requestFor(ref: AiSleepJobRef): AiSleepRequest | null {
    if (!this.context || ref.schemaVersion !== AI_SLEEP_SCHEMA_VERSION)
      return null;
    const built = buildAiSleepInput({
      ...this.context,
      now: new Date(ref.requestNow),
    });
    return built.ok
      ? {
          ...built.input,
          inputRevision: ref.inputRevision,
          previousEstimate: null,
        }
      : null;
  }
  private safeFailure(error: unknown): AiSleepApiFailure | undefined {
    return error instanceof AiSleepTransportError
      ? aiSleepTransportError(error.failure.code, error.failure.status)?.failure
      : undefined;
  }
  private async step(): Promise<void> {
    if (
      this.disposed ||
      !this.foreground ||
      this.state.status !== "loading" ||
      !this.ref ||
      !this.context
    )
      return;
    if (this.running) {
      this.resumePending = true;
      return;
    }
    this.stopTimer();
    this.resumePending = false;
    const epoch = this.epoch,
      ref = this.ref,
      context = this.context;
    if (Date.parse(ref.expiresAt) <= this.now()) {
      this.publish({ status: "expired" });
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    const current = () =>
      !this.disposed && epoch === this.epoch && !controller.signal.aborted;
    let retryDelay = AI_SLEEP_JOB_POLL_MS;
    const operation = (async () => {
      try {
        const submit = this.submitNext && this.envelope;
        this.submitNext = false;
        const raw = submit
          ? await this.dependencies.jobs.submit(submit, controller.signal)
          : await this.dependencies.jobs.get(
              ref.operationId,
              controller.signal,
            );
        if (!current()) return;
        const job = parseAiSleepJob(raw, ref);
        if (!job) {
          this.publish({
            status: "unavailable",
            failureReason: "invalid_response",
          });
          return;
        }
        // Healthy jobs keep their normal cadence. Only failed requests back
        // off; the durable job and its pending presentation remain unchanged.
        this.transientFailures = 0;
        if (job.status === "queued" || job.status === "running") return;
        if (
          job.status === "expired" ||
          Date.parse(job.expiresAt) <= this.now()
        ) {
          this.publish({ status: "expired" });
          return;
        }
        if (job.status === "failed" || job.status === "cancelled") {
          const safe = aiSleepJobFailure(job.errorCode);
          this.publish({
            status: "unavailable",
            ...(safe ? { apiFailure: safe } : {}),
          });
          return;
        }
        const request = this.requestFor(ref);
        const response =
          request &&
          validateAiSleepResponse(job.prediction, request, this.now());
        if (!response) {
          this.publish({
            status: "unavailable",
            failureReason: "invalid_response",
          });
          return;
        }
        if (response.status === "ready") {
          this.previous = {
            generatedAt: response.generatedAt,
            periods: response.periods.map((x) => ({ ...x })),
          };
          this.previousJobId = ref.operationId;
        }
        this.publish(
          response.status === "unavailable"
            ? { status: "unavailable" }
            : { status: response.status, response },
        );
      } catch (error) {
        if (!current()) return;
        const failure = this.safeFailure(error);
        if (failure?.code === "job_not_found") {
          // A missing acknowledgement is not permission to create another job.
          if (this.now() - Date.parse(ref.requestNow) > 5 * 60000) {
            await this.dependencies.jobs.cancel(
              ref.operationId,
              controller.signal,
            );
            if (!current()) return;
            await this.dependencies.save(
              context.storageScope,
              ref.consentGeneration,
              null,
            );
            if (!current()) return;
            this.ref = null;
            this.envelope = null;
            this.fingerprint = "";
            void this.update(context);
          } else {
            if (!this.envelope) {
              const request = this.requestFor(ref);
              if (!request) throw new Error("invalid_saved_job");
              if (ref.previousJobId) {
                const previous = (await this.dependencies.jobs.get(
                  ref.previousJobId,
                  controller.signal,
                )) as {
                  jobId?: string;
                  status?: string;
                  prediction?: AiSleepPreviousEstimate;
                };
                if (!current()) return;
                const estimate =
                  previous?.jobId === ref.previousJobId &&
                  previous.status === "completed" &&
                  previous.prediction &&
                  (previous.prediction as { schemaVersion?: number })
                    .schemaVersion === AI_SLEEP_SCHEMA_VERSION
                    ? validateAiSleepPreviousEstimate(
                        {
                          generatedAt: previous.prediction.generatedAt,
                          periods: previous.prediction.periods,
                        },
                        ref.timeZone,
                        Date.parse(ref.requestNow),
                      )
                    : null;
                if (!estimate) throw new Error("missing_prior_estimate");
                request.previousEstimate = estimate;
              }
              const built = buildAiSleepInput({
                ...context,
                now: new Date(ref.requestNow),
              });
              if (
                !built.ok ||
                (await this.dependencies.digest(
                  JSON.stringify([
                    built.revisionSource,
                    request.previousEstimate,
                  ]),
                )) !== ref.inputRevision
              )
                throw new Error("saved_revision_mismatch");
              if (!current()) return;
              this.envelope = {
                operationId: ref.operationId,
                consentVersion: AI_SLEEP_JOB_CONSENT_VERSION,
                consentGeneration: ref.consentGeneration,
                request,
              };
            }
            this.submitNext = true;
          }
        } else if (
          failure &&
          ![
            "network_unavailable",
            "ai_request_timeout",
            "service_unavailable",
            "ai_provider_unavailable",
            "ai_busy",
            "rate_limited",
          ].includes(failure.code)
        ) {
          this.publish({ status: "unavailable", apiFailure: failure });
        } else retryDelay = this.transientRetryDelay();
        // A failed status read says nothing about the worker's durable outcome.
      }
    })();
    this.running = operation;
    try {
      await operation;
    } catch (error) {
      if (current()) {
        const failure = this.safeFailure(error);
        if (
          failure &&
          ![
            "network_unavailable",
            "ai_request_timeout",
            "service_unavailable",
            "ai_provider_unavailable",
            "ai_busy",
            "rate_limited",
          ].includes(failure.code)
        )
          this.publish({ status: "unavailable", apiFailure: failure });
        else if (
          error instanceof Error &&
          [
            "invalid_saved_job",
            "missing_prior_estimate",
            "saved_revision_mismatch",
          ].includes(error.message)
        )
          this.publish({
            status: "unavailable",
            failureReason: "invalid_response",
          });
        else retryDelay = this.transientRetryDelay();
        // A failed lookup/cancel during unknown-POST reconciliation is retryable.
      }
    } finally {
      if (this.running === operation) this.running = null;
      if (this.controller === controller) this.controller = null;
      if (!this.disposed && epoch === this.epoch)
        this.later(this.resumePending ? 0 : retryDelay);
    }
  }
  dispose() {
    this.disposed = true;
    this.invalidate();
    this.context = null;
    this.ref = null;
    this.envelope = null;
    this.previous = null;
  }
}
