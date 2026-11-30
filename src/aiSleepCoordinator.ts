import type { Entry } from "./domain";
import {
  AiSleepTransportError,
  aiSleepTransportError,
  type AiSleepApiFailure,
  type AiSleepFailureReason,
} from "./aiSleepAccess";
import {
  AI_SLEEP_CONSENT_VERSION,
  buildAiSleepInput,
  validateAiSleepResponse,
  aiSleepDayBounds,
  validateAiSleepPreviousEstimate,
  type AiSleepRequest,
  type AiSleepResponse,
  type AiSleepScope,
  type AiSleepInvalidReason,
  type AiSleepPreviousEstimate,
} from "./aiSleep";

export type AiSleepClientState = {
  status:
    | "disabled"
    | "consent_required"
    | "sign_in_required"
    | "invalid_input"
    | "loading"
    | "ready"
    | "insufficient_data"
    | "unavailable"
    | "expired";
  response?: AiSleepResponse;
  invalidReason?: AiSleepInvalidReason;
  apiFailure?: AiSleepApiFailure;
  failureReason?: AiSleepFailureReason;
};
export type AiSleepContext = {
  enabled: boolean;
  consentVersion: string | null;
  /** Bind to authenticated account and authoritative access epoch, never a token. */
  authorityKey: string | null;
  profileKey: string;
  birthDate: string;
  entries: readonly Entry[];
  timeZone: string;
  scope: AiSleepScope;
};
type Dependencies = {
  digest: (value: string) => Promise<string>;
  transport: (request: AiSleepRequest, signal: AbortSignal) => Promise<unknown>;
  now?: () => number;
  onState?: (state: AiSleepClientState) => void;
};

/** In-memory only. No network retry loop and no local prediction fallback. */
export class AiSleepCoordinator {
  private state: AiSleepClientState = { status: "disabled" };
  private context: AiSleepContext | null = null;
  private fingerprint: string | null = null;
  private continuityKey: string | null = null;
  private previous: AiSleepPreviousEstimate | null = null;
  private epoch = 0;
  private controller: AbortController | null = null;
  private disposed = false;
  constructor(private readonly dependencies: Dependencies) {}

  getState(): AiSleepClientState {
    return this.state;
  }

  private publish(state: AiSleepClientState) {
    this.state = state;
    this.dependencies.onState?.(state);
  }

  private clear() {
    this.epoch += 1;
    this.controller?.abort();
    this.controller = null;
  }

  async update(context: AiSleepContext): Promise<void> {
    if (this.disposed) return;
    // Do not retain references to mutable application entry objects.
    this.context = {
      ...context,
      scope: { ...context.scope },
      entries: context.entries.map((entry) => ({ ...entry })),
    };
    const gate = !context.enabled
      ? "disabled"
      : context.consentVersion !== AI_SLEEP_CONSENT_VERSION
        ? "consent_required"
        : !context.authorityKey
          ? "sign_in_required"
          : null;
    if (gate) {
      this.clear();
      this.fingerprint = null;
      this.continuityKey = null;
      this.previous = null;
      this.publish({ status: gate });
      return;
    }
    const now = (this.dependencies.now ?? Date.now)();
    const built = buildAiSleepInput({ ...this.context, now: new Date(now) });
    if (!built.ok) {
      this.clear();
      this.fingerprint = null;
      this.continuityKey = null;
      this.previous = null;
      this.publish({
        status: "invalid_input",
        invalidReason: built.reason,
      });
      return;
    }
    const continuityKey = JSON.stringify([
      context.authorityKey,
      context.profileKey,
      context.birthDate,
      context.scope,
      context.timeZone,
      context.consentVersion,
      aiSleepDayBounds(context.timeZone, now).localDay,
    ]);
    if (continuityKey !== this.continuityKey) {
      this.previous = null;
      this.continuityKey = continuityKey;
    }
    const fingerprint = JSON.stringify([
      context.authorityKey,
      context.profileKey,
      built.revisionSource,
    ]);
    if (fingerprint === this.fingerprint) {
      if (
        this.state.response &&
        Date.parse(this.state.response.expiresAt) <= now
      )
        this.publish({ status: "expired" });
      return;
    }
    this.clear();
    this.fingerprint = fingerprint;
    const epoch = this.epoch;
    const controller = new AbortController();
    this.controller = controller;
    this.publish({ status: "loading" });
    const current = () =>
      !this.disposed && epoch === this.epoch && !controller.signal.aborted;
    try {
      const previousEstimate = validateAiSleepPreviousEstimate(
        this.previous,
        context.timeZone,
        now,
      );
      const revision = await this.dependencies.digest(
        JSON.stringify([built.revisionSource, previousEstimate]),
      );
      if (!current()) return;
      if (!/^[0-9a-f]{64}$/i.test(revision)) throw new Error("invalid_digest");
      const request: AiSleepRequest = {
        ...built.input,
        inputRevision: revision.toLowerCase(),
        previousEstimate,
      };
      const raw = await this.dependencies.transport(request, controller.signal);
      if (!current()) return;
      const response = validateAiSleepResponse(
        raw,
        request,
        (this.dependencies.now ?? Date.now)(),
      );
      if (response?.status === "ready") {
        this.previous = {
          generatedAt: response.generatedAt,
          periods: response.periods.map((period) => ({ ...period })),
        };
      }
      this.publish(
        response && response.status !== "unavailable"
          ? { status: response.status, response }
          : {
              status: "unavailable",
              ...(!response
                ? { failureReason: "invalid_response" as const }
                : {}),
            },
      );
    } catch (error) {
      // Never expose provider errors, tokens or child records in UI/logs.
      const safe =
        error instanceof AiSleepTransportError
          ? aiSleepTransportError(error.failure.code, error.failure.status)
              ?.failure
          : undefined;
      if (current())
        this.publish({
          status: "unavailable",
          ...(safe ? { apiFailure: safe } : {}),
        });
    } finally {
      if (current()) this.controller = null;
    }
  }

  dispose(): void {
    this.clear();
    this.context = null;
    this.fingerprint = null;
    this.continuityKey = null;
    this.previous = null;
    this.disposed = true;
    this.state = { status: "disabled" };
  }
}
