import { familyConfig } from "./config";
import { getAccessToken, rejectAccessToken } from "./auth";

export class PilotApiError extends Error {
  constructor(
    public code: string,
    public status = 0,
  ) {
    super(code);
  }
}

export type FamilyReadResult<T> =
  | {
      status: "modified";
      value: T;
      etag: string | null;
      // Sent only with a complete V2 family snapshot by an API that supports
      // GET /v2/families/{id}/changes. Absent on older APIs.
      changesCursor?: string | null;
    }
  | { status: "not_modified"; etag: string };

const uuidPathPart = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const childDirectoryPath = new RegExp(
  `^/v3/families/${uuidPathPart}/children$`,
  "i",
);
const childResourcePath = new RegExp(
  `^/v3/families/${uuidPathPart}/children/${uuidPathPart}/(snapshot|sleep-feed-snapshot|record-operations|profile|archive|delete|avatar)$`,
  "i",
);

function responseCursor(value: string | null | undefined): string | null {
  return typeof value === "string" && /^\d{1,19}$/.test(value) ? value : null;
}
function responseEtag(value: string | null | undefined): string | null {
  return typeof value === "string" &&
    value.length <= 512 &&
    /^"[\x21\x23-\x7e]+"$/.test(value)
    ? value
    : null;
}

// Only fixed numeric metrics are admitted. Never copy arbitrary server header
// text, validators, URLs or request/response values into diagnostics.
function reportServerTiming(
  operation: "session" | "identity" | "read" | "write",
  status: number,
  value: string | null | undefined,
) {
  if (!value || value.length > 2048) return;
  const allowed = new Set([
    "directory_token",
    "directory_lookup",
    "directory_uniqueness",
    "sql_commands",
    "global_lock",
    "family_lock",
    "transaction",
    "serialize",
    "total",
  ]);
  const metrics: Record<string, number> = {};
  for (const part of value.split(",").slice(0, 16)) {
    const match =
      /^([a-z_]+);dur=([0-9]+(?:\.[0-9]+)?)(?:;count=([0-9]+))?$/.exec(
        part.trim(),
      );
    if (!match || !allowed.has(match[1])) continue;
    const duration = Number(match[2]);
    if (!Number.isFinite(duration) || duration > 600000) continue;
    metrics[match[1]] = duration;
  }
  if (!Object.keys(metrics).length) return;
  try {
    console.info("[family-api-timing]", { operation, status, metrics });
  } catch {
    // Profiling cannot affect an authorized request's outcome.
  }
}
// Local timing diagnostics contain only fixed phases/outcomes and elapsed time.
// Never include URLs, request/response data, identities, tokens or error text.
function reportPhase(
  operation: "session" | "identity" | "read" | "write",
  phase: "token" | "api",
  startedAt: number,
  outcome: "ok" | "cancelled" | "timeout" | "authentication" | "failed",
) {
  try {
    console.info("[family-request]", {
      operation,
      phase,
      durationMs: Math.max(0, Date.now() - startedAt),
      outcome,
    });
  } catch {
    // Diagnostics must never affect authentication or recording.
  }
}

export type IdentityLookupReason =
  | "sign_in"
  | "startup"
  | "foreground"
  | "poll"
  | "family_open"
  | "manual"
  | "lifecycle"
  | "recovery";

// Every call is to the configured first-party origin.
export async function familyRequest<T>(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  method?: "PUT" | "DELETE",
  identityReason?: IdentityLookupReason,
): Promise<T> {
  const result = await executeRequest<T>(
    path,
    body,
    signal,
    method,
    undefined,
    identityReason,
  );
  if (result.status !== "modified") throw new PilotApiError("invalid_response");
  return result.value;
}

/** A validator is usable only with the controller's unchanged scoped cache. */
export function familyConditionalRead<T>(
  path: string,
  etag: string | null,
  signal?: AbortSignal,
): Promise<FamilyReadResult<T>> {
  return executeRequest<T>(path, undefined, signal, undefined, { etag });
}

async function executeRequest<T>(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  method?: "PUT" | "DELETE",
  conditional?: { etag: string | null },
  identityReason?: IdentityLookupReason,
): Promise<FamilyReadResult<T>> {
  if (!familyConfig) throw new PilotApiError("not_configured");
  const config = familyConfig;
  const sleepPrediction =
    path === "/v2/sleep-predictions" && body !== undefined;
  const sleepJob = path.startsWith("/v2/sleep-prediction-jobs");
  const childResource = childResourcePath.exec(path)?.[1];
  const v3Route =
    path === "/v3/capabilities" ||
    // Creating a family from every child on this device is a write only.
    (path === "/v3/families" && body !== undefined) ||
    childDirectoryPath.test(path) ||
    childResource !== undefined;
  if ((!/^\/v[12]\//.test(path) && !v3Route) || path.includes("://"))
    throw new PilotApiError("invalid_request");
  if (
    conditional?.etag !== undefined &&
    conditional.etag !== null &&
    responseEtag(conditional.etag) === null
  )
    throw new PilotApiError("invalid_request");
  const diagnosticOperation =
    path === "/v1/session" && body === undefined
      ? "session"
      : path === "/v1/me" && body === undefined
        ? "identity"
        : body === undefined
          ? "read"
          : "write";
  const timeout = new AbortController();
  let timedOut = false;
  const abort = () => timeout.abort();
  const expire = () => {
    timedOut = true;
    abort();
  };
  const connectionError = () =>
    new PilotApiError(
      (sleepPrediction || sleepJob) && timedOut && !signal?.aborted
        ? "ai_request_timeout"
        : "network_unavailable",
    );
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) timeout.abort();
  // A supported 12 MiB photo is roughly 16 MiB on the wire. Its creation,
  // updates and subsequent family downloads need the same bounded transfer
  // window; keep account and small-record failures responsive.
  type RecordPayload = {
    collection?: unknown;
    extraRecord?: { kind?: unknown };
  };
  const envelope =
    body && typeof body === "object"
      ? (body as RecordPayload & { operation?: RecordPayload })
      : null;
  const operation =
    childResource === "record-operations" ? envelope?.operation : envelope;
  const largeTransfer =
    path === "/v2/families" ||
    path === "/v3/families" ||
    (body === undefined &&
      (childResource === "snapshot" ||
        childResource === "avatar" ||
        /^\/v2\/families\/[^/?#]+\/snapshot$/.test(path))) ||
    ((childResource === "record-operations" ||
      /^\/v2\/families\/[^/?#]+\/record-operations$/.test(path)) &&
      operation?.collection === "extra" &&
      operation.extraRecord?.kind === "avatar");
  // Token acquisition and HTTP get separate budgets: refreshing an expired
  // token must not consume the first API request's entire transfer window.
  const apiTimeout = largeTransfer
    ? 120000
    : sleepPrediction
      ? 60000
      : path === "/v1/me" && body === undefined
        ? 30000
        : 15000;
  // Native silent refresh has a 15s network deadline. This outer safety cap
  // must expire later, so a fresh retry cannot rejoin an expiring shared lock.
  let timer = setTimeout(expire, 20000);
  let abortWait = () => {};
  let phase: "token" | "api" = "token";
  let startedAt = Date.now();
  let responseStatus = 0;
  const knownClientError = () =>
    responseStatus >= 400 && responseStatus < 500
      ? new PilotApiError(
          responseStatus === 401
            ? "sign_in_required"
            : responseStatus === 403
              ? "forbidden"
              : "request_failed",
          responseStatus,
        )
      : null;
  try {
    if (timeout.signal.aborted) throw connectionError();
    // Discovery/token refresh is network work too. A stalled refresh must not
    // retain the sync lock indefinitely or send a request after this session ends.
    const aborted = new Promise<never>((_, reject) => {
      abortWait = () => reject(knownClientError() ?? connectionError());
      timeout.signal.addEventListener("abort", abortWait, { once: true });
    });
    let token = await Promise.race([getAccessToken(), aborted]);
    let repeated = false;
    if (timeout.signal.aborted) throw connectionError();
    clearTimeout(timer);
    reportPhase(diagnosticOperation, phase, startedAt, "ok");
    phase = "api";
    startedAt = Date.now();
    timer = setTimeout(expire, apiTimeout);
    const send = async (): Promise<FamilyReadResult<T>> => {
      const response = await fetch(`${config.apiUrl}${path}`, {
        method: method ?? (body === undefined ? "GET" : "POST"),
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          ...(diagnosticOperation === "identity" && identityReason
            ? { "X-LittleDays-Identity-Reason": identityReason }
            : {}),
          ...(path.startsWith("/v2/")
            ? { "X-LittleDays-Care-Schema": "2" }
            : {}),
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(conditional?.etag ? { "If-None-Match": conditional.etag } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: timeout.signal,
        redirect: "error",
      });
      if (timeout.signal.aborted) throw connectionError();
      // A refused device access token is exchanged and the request repeated
      // once. A 401 is decided before the service does any work, so repeating
      // even a write cannot apply it twice. A refused exchange, a second
      // refusal, or a refused Microsoft token still requires a new sign-in.
      if (response.status === 401 && !repeated && rejectAccessToken(token)) {
        repeated = true;
        token = await getAccessToken();
        if (timeout.signal.aborted) throw connectionError();
        return send();
      }
      responseStatus = response.status;
      reportServerTiming(
        diagnosticOperation,
        response.status,
        response.headers?.get("Server-Timing"),
      );
      if (conditional && response.status === 304) {
        const etag = responseEtag(response.headers?.get("ETag"));
        if (!conditional.etag || etag !== conditional.etag)
          throw new PilotApiError("invalid_response");
        return { status: "not_modified" as const, etag };
      }
      // Headers already establish expiry. A slow/malformed error body must
      // never turn a confirmed 401 into a quietly retried connection failure.
      if (response.status === 401)
        throw new PilotApiError("sign_in_required", 401);
      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as {
          code?: string;
        } | null;
        const code =
          error?.code && /^[a-z_]{1,60}$/.test(error.code)
            ? error.code
            : response.status === 403
              ? "forbidden"
              : response.status >= 500
                ? "service_unavailable"
                : "request_failed";
        throw new PilotApiError(code, response.status);
      }
      if (conditional && response.status !== 200)
        throw new PilotApiError("invalid_response");
      const value =
        response.status === 204
          ? (undefined as T)
          : ((await response.json()) as T);
      const cursor = conditional
        ? responseCursor(response.headers?.get("X-LittleDays-Changes-Cursor"))
        : null;
      return {
        status: "modified" as const,
        value,
        etag: conditional ? responseEtag(response.headers?.get("ETag")) : null,
        // Present only when the service sent one, so results from an older
        // API keep their original shape.
        ...(cursor ? { changesCursor: cursor } : {}),
      };
    };
    const result = await Promise.race([send(), aborted]);
    if (timeout.signal.aborted) throw connectionError();
    reportPhase(diagnosticOperation, phase, startedAt, "ok");
    return result;
  } catch (error) {
    const code = (error as Error | null)?.message;
    reportPhase(
      diagnosticOperation,
      phase,
      startedAt,
      signal?.aborted
        ? "cancelled"
        : timeout.signal.aborted
          ? "timeout"
          : code === "sign_in_required" || code === "session_changed"
            ? "authentication"
            : "failed",
    );
    if (error instanceof PilotApiError) throw error;
    if (code === "sign_in_required" || code === "session_changed")
      throw new PilotApiError(code);
    const denied = knownClientError();
    if (denied) throw denied;
    throw new PilotApiError("network_unavailable");
  } finally {
    clearTimeout(timer);
    timeout.signal.removeEventListener("abort", abortWait);
    signal?.removeEventListener("abort", abort);
  }
}
