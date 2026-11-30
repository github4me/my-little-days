import type { Entry } from "./domain";

export const AI_SLEEP_CONSENT_VERSION = "sleep-ai-v2";
export const AI_SLEEP_SCHEMA_VERSION = 3;
const DAY = 86_400_000;
const MINUTE = 60_000;
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type AiSleepScope = {
  familyId: string | null;
  membershipId: string | null;
  historyId: string | null;
  childId?: string;
  childEpoch?: string;
};
const validScopeId = (value: unknown): value is string =>
  typeof value === "string" &&
  GUID.test(value) &&
  value !== "00000000-0000-0000-0000-000000000000";
export type AiSleepRecord = {
  kind: "sleep" | "feed";
  start: string;
  end: string | null;
  ongoing: boolean;
  feedKind: "formula" | "expressed" | "breast" | null;
  amountMl: number | null;
};
export type AiSleepRequest = AiSleepScope & {
  schemaVersion: typeof AI_SLEEP_SCHEMA_VERSION;
  inputRevision: string;
  consentVersion: typeof AI_SLEEP_CONSENT_VERSION;
  ageDays: number;
  timeZone: string;
  now: string;
  records: AiSleepRecord[];
  previousEstimate: AiSleepPreviousEstimate | null;
};
export type AiSleepPeriod = {
  sleepStart: string;
  sleepEnd: string;
  /** A window in which to begin settling, not time spent settling. */
  sootheStart: string | null;
  sootheEnd: string | null;
};
export type AiSleepPreviousEstimate = {
  generatedAt: string;
  periods: AiSleepPeriod[];
};
export type AiSleepResponse = {
  schemaVersion: typeof AI_SLEEP_SCHEMA_VERSION;
  inputRevision: string;
  status: "ready" | "insufficient_data" | "unavailable";
  generatedAt: string;
  expiresAt: string;
  periods: AiSleepPeriod[];
};
export type AiSleepInput = Omit<
  AiSleepRequest,
  "inputRevision" | "previousEstimate"
>;
export type AiSleepInputResult =
  | { ok: true; input: AiSleepInput; revisionSource: string }
  | {
      ok: false;
      reason: AiSleepInvalidReason;
    };
export type AiSleepInvalidReason =
  | "birth_date"
  | "time_zone"
  | "records"
  | "too_many_records"
  | "scope"
  | "record_timestamp"
  | "record_future"
  | "record_duration"
  | "record_feed"
  | "record_state";

function dateOrdinal(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === date
    ? timestamp / DAY
    : NaN;
}

function timestamp(value: unknown): number {
  if (typeof value !== "string") return NaN;
  const match =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (
    !match ||
    !Number.isFinite(dateOrdinal(match[1])) ||
    Number(match[2]) > 23 ||
    Number(match[3]) > 59 ||
    Number(match[4]) > 59
  )
    return NaN;
  return Date.parse(value);
}

function zonedClock(timeZone: string) {
  // An explicit IANA zone is required; a numeric offset cannot model DST.
  if (!timeZone || (timeZone !== "UTC" && !timeZone.includes("/")))
    throw new Error("time_zone");
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = (time: number) => {
    const values = Object.fromEntries(
      formatter.formatToParts(time).map((part) => [part.type, part.value]),
    );
    const result = {
      day: dateOrdinal(`${values.year}-${values.month}-${values.day}`),
      hour: Number(values.hour),
      minute: Number(values.minute),
      second: Number(values.second),
    };
    if (!Object.values(result).every(Number.isFinite))
      throw new Error("time_zone");
    return result;
  };
  const dayStart = (day: number) => {
    // Search calendar dates, not a fixed 168-hour subtraction. This also handles
    // zones whose offset changes at local midnight.
    let low = day * DAY - 2 * DAY;
    let high = day * DAY + 2 * DAY;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (parts(middle).day < day) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  return { parts, dayStart };
}

export function aiSleepDayBounds(timeZone: string, now: number) {
  const clock = zonedClock(timeZone);
  const localDay = clock.parts(now).day;
  const todayStart = clock.dayStart(localDay);
  const todayEnd = clock.dayStart(localDay + 1);
  return { localDay, todayStart, todayEnd };
}

/** Only data minimization and calendar arithmetic; never predicts sleep. */
export function buildAiSleepInput({
  entries,
  birthDate,
  now,
  timeZone,
  scope,
}: {
  entries: readonly Entry[];
  birthDate: string;
  now: Date;
  timeZone: string;
  scope: AiSleepScope;
}): AiSleepInputResult {
  const scopeValues = [scope.familyId, scope.membershipId, scope.historyId];
  if (
    (!scopeValues.every((value) => value === null) &&
      !scopeValues.every(validScopeId)) ||
    ((scope.childId !== undefined || scope.childEpoch !== undefined) &&
      (!validScopeId(scope.familyId) ||
        !validScopeId(scope.childId) ||
        !validScopeId(scope.childEpoch)))
  )
    return { ok: false, reason: "scope" };
  let clock: ReturnType<typeof zonedClock>;
  let today: number;
  try {
    clock = zonedClock(timeZone);
    today = clock.parts(now.getTime()).day;
  } catch {
    return { ok: false, reason: "time_zone" };
  }
  const birth = dateOrdinal(birthDate);
  const ageDays = today - birth;
  if (!Number.isFinite(birth) || ageDays < 0 || ageDays > 2191)
    return { ok: false, reason: "birth_date" };
  const at = now.getTime();
  // Send the seven complete local calendar days before today, plus today's
  // observations. A rolling 168-hour cutoff loses part of the oldest baseline
  // day and does not match calendar weeks across daylight-saving changes.
  const cutoff = clock.dayStart(today - 7);
  const records: AiSleepRecord[] = [];
  for (const entry of entries) {
    if (entry.type !== "sleep" && entry.type !== "feed") continue;
    const start = timestamp(entry.start);
    const end = entry.end === undefined ? null : timestamp(entry.end);
    // An independently valid exclusion endpoint is enough to exclude old data;
    // unrelated malformed history must not block today's minimized request.
    if (
      entry.type === "feed"
        ? Number.isFinite(start) && start < cutoff
        : end !== null && Number.isFinite(end) && end <= cutoff
    )
      continue;
    if (
      !Number.isFinite(start) ||
      (end !== null && (!Number.isFinite(end) || end < start))
    )
      return { ok: false, reason: "record_timestamp" };
    // Endpoints are preserved; clipping a sleep would invent a wake/start time.
    if (
      start > at ||
      (end !== null && end > at) ||
      (entry.type === "sleep" && start < cutoff - DAY)
    )
      return { ok: false, reason: "record_future" };
    if (entry.type === "sleep" && start === end) continue;
    if (entry.feedRunning && (entry.type !== "feed" || end !== null))
      return { ok: false, reason: "record_state" };
    const timedEnd =
      end ?? (entry.type === "sleep" || entry.feedRunning ? at : start);
    if (timedEnd - start > DAY) return { ok: false, reason: "record_duration" };
    let feedKind: AiSleepRecord["feedKind"] = null;
    let amountMl: number | null = null;
    if (entry.type === "feed") {
      if (entry.feedKind === "formula" || entry.feedKind === "expressed") {
        feedKind = entry.feedKind;
        if (
          typeof entry.amount !== "number" ||
          !Number.isFinite(entry.amount) ||
          entry.amount < 0 ||
          entry.amount > 2000
        )
          return { ok: false, reason: "record_feed" };
        amountMl = entry.amount;
      } else if (
        ["breast-left", "breast-right", "breast-both"].includes(
          entry.feedKind ?? "",
        )
      ) {
        feedKind = "breast";
      } else return { ok: false, reason: "record_feed" };
    }
    records.push({
      kind: entry.type,
      start: new Date(start).toISOString(),
      end: end === null ? null : new Date(end).toISOString(),
      ongoing:
        entry.type === "sleep" ? end === null : entry.feedRunning === true,
      feedKind,
      amountMl,
    });
  }
  if (records.length > 512) return { ok: false, reason: "too_many_records" };
  records.sort(
    (a, b) =>
      a.start.localeCompare(b.start) ||
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
  );
  // Overlapping user-entered sleeps are uncertain evidence for the model, not
  // invalid input. Preserve every interval; do not merge or pick an endpoint.
  const input: AiSleepInput = {
    schemaVersion: AI_SLEEP_SCHEMA_VERSION,
    consentVersion: AI_SLEEP_CONSENT_VERSION,
    ...scope,
    ageDays,
    timeZone,
    now: now.toISOString(),
    records,
  };
  // Clock ticks do not change record revision. Midnight, age, zone, and every
  // minimized record/state do. Caller separately binds account/profile epochs.
  const { now: _now, ...stable } = input;
  return {
    ok: true,
    input,
    revisionSource: JSON.stringify({ ...stable, localDay: today }),
  };
}

function exactKeys(
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    Object.keys(value).every((key) => keys.includes(key))
  );
}

function validPeriods(
  periods: unknown,
  bounds: ReturnType<typeof aiSleepDayBounds>,
  from: number,
  request?: AiSleepRequest,
  previousGenerated?: number,
): periods is AiSleepPeriod[] {
  if (!Array.isArray(periods) || periods.length > 24) return false;
  const fromMinute = Math.floor(from / MINUTE);
  const ongoing = request?.records.some(
    (record) =>
      record.kind === "sleep" && record.ongoing && record.end === null,
  );
  let previousEnd = -Infinity;
  for (const period of periods) {
    if (
      !exactKeys(period, ["sleepStart", "sleepEnd", "sootheStart", "sootheEnd"])
    )
      return false;
    const start = timestamp(period.sleepStart);
    const end = timestamp(period.sleepEnd);
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      Math.floor(start / MINUTE) < fromMinute ||
      start >= bounds.todayEnd ||
      end <= from ||
      end > bounds.todayEnd ||
      end <= start ||
      end - start > DAY ||
      start < previousEnd
    )
      return false;
    if (period.sootheStart === null || period.sootheEnd === null) {
      if (
        period.sootheStart !== null ||
        period.sootheEnd !== null ||
        previousEnd !== -Infinity ||
        (request
          ? !ongoing || Math.floor(start / MINUTE) !== fromMinute
          : previousGenerated === undefined || start > previousGenerated)
      )
        return false;
    } else {
      const sootheStart = timestamp(period.sootheStart);
      const sootheEnd = timestamp(period.sootheEnd);
      if (
        !Number.isFinite(sootheStart) ||
        !Number.isFinite(sootheEnd) ||
        Math.floor(sootheStart / MINUTE) < fromMinute ||
        sootheStart >= sootheEnd ||
        sootheEnd > start ||
        sootheStart < start - 4 * 60 * MINUTE ||
        sootheStart < previousEnd
      )
        return false;
    }
    previousEnd = end;
  }
  return true;
}

/** Previously accepted output is only bounded context, never current facts. */
export function validateAiSleepPreviousEstimate(
  value: unknown,
  timeZone: string,
  now: number,
): AiSleepPreviousEstimate | null {
  if (!exactKeys(value, ["generatedAt", "periods"])) return null;
  try {
    const bounds = aiSleepDayBounds(timeZone, now);
    const generated = timestamp(value.generatedAt);
    if (
      !Number.isFinite(generated) ||
      generated < bounds.todayStart ||
      generated >= bounds.todayEnd ||
      generated > now ||
      !validPeriods(
        value.periods,
        bounds,
        bounds.todayStart,
        undefined,
        generated,
      )
    )
      return null;
    return value as AiSleepPreviousEstimate;
  } catch {
    return null;
  }
}

/** Fail closed: validation never sorts, shifts, fills or repairs model times. */
export function validateAiSleepResponse(
  value: unknown,
  request: AiSleepRequest,
  now: number,
): AiSleepResponse | null {
  if (
    !exactKeys(value, [
      "schemaVersion",
      "inputRevision",
      "status",
      "generatedAt",
      "expiresAt",
      "periods",
    ]) ||
    value.schemaVersion !== AI_SLEEP_SCHEMA_VERSION ||
    value.inputRevision !== request.inputRevision ||
    !["ready", "insufficient_data", "unavailable"].includes(
      value.status as string,
    ) ||
    !Array.isArray(value.periods) ||
    value.periods.length > 24
  )
    return null;
  const generated = timestamp(value.generatedAt);
  const expires = timestamp(value.expiresAt);
  const requested = timestamp(request.now);
  let bounds: ReturnType<typeof aiSleepDayBounds>;
  try {
    bounds = aiSleepDayBounds(request.timeZone, requested);
  } catch {
    return null;
  }
  if (
    !Number.isFinite(now) ||
    !Number.isFinite(generated) ||
    !Number.isFinite(expires) ||
    generated < requested - 5 * MINUTE ||
    generated > now + 5 * MINUTE ||
    generated < bounds.todayStart ||
    generated >= bounds.todayEnd ||
    expires <= generated ||
    expires <= now ||
    expires !== bounds.todayEnd
  )
    return null;
  if (value.status !== "ready")
    return value.periods.length === 0 ? (value as AiSleepResponse) : null;
  return validPeriods(value.periods, bounds, requested, request)
    ? (value as AiSleepResponse)
    : null;
}
