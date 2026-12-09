import { type Entry, type State, validateEntry, validateState } from "./domain";
import { finishLiveSleep } from "./sleepTimer";
import { finishFeed } from "./feedFinish";
import type { SupportedLocale } from "./locales";

export type WatchCommand = {
  schemaVersion: 1;
  commandId: string;
  recordId: string;
  workspaceKey: string;
  generation: number;
  bridgeId?: string;
  source?: "sleep-control";
  snapshotSequence?: number;
  createdAt: string;
  kind:
    | "create"
    | "finish-sleep"
    | "finish-feed"
    | "discard-feed"
    | "resolve-conflict";
  entry?: Entry;
  stoppedAt?: string;
  amount?: number;
  baseVersion?: string;
  expectedEntry?: Entry;
  dependsOn?: string;
  resolution?: "discard" | "replace";
  conflictOperationId?: string;
};
export type WatchConflict = {
  currentVersion: string;
  currentEditedBy: string;
  currentEntry: Entry;
  proposedEntry: Entry;
  canReplace: boolean;
};
export type WatchReceipt = {
  schemaVersion: 1;
  commandId: string;
  recordId: string;
  workspaceKey: string;
  generation: number;
  bridgeId?: string;
  source?: "sleep-control";
  status: "saved" | "pending" | "shared" | "rejected";
  error?: string;
  conflict?: WatchConflict;
  /** The phone no longer has a failed change to review; not a successful save. */
  resolved?: boolean;
};
export type WatchLedger = Record<
  string,
  { fingerprint: string; receipt: WatchReceipt }
>;
export type WatchContext = {
  schemaVersion: 1;
  workspaceKey: string;
  mode: "personal" | "family";
  status: "ready" | "unavailable";
  expiresAt: string;
  /** Legacy compatibility field consumed by older Watch/widget builds. */
  language: "zh" | "en";
  /** Canonical locale consumed by current Watch/widget builds. */
  locale?: SupportedLocale;
  /** Regional formatting locale; optional for version 1 compatibility. */
  formattingLocale?: string;
  /** New recording can be paused without hiding already-issued conflicts. */
  recordingEnabled?: boolean;
  /** Explicit support for durable, permission-checked feed cancellation. */
  feedDiscardEnabled?: boolean;
  profile: { name: string; birthDate: string };
  entries: (Entry & {
    version?: string;
    canControl?: boolean;
    canDiscard?: boolean;
    pendingOperationId?: string;
  })[];
  totals: {
    feedMl: number;
    feedCount: number;
    diaperCount: number;
    sleepMinutes: number;
  };
  totalsDate: string;
  sleepRanges?: [number, number][];
  // Read-only widget access is independent from the Watch recording rollout.
  widgetTotals?: { feedMl: number; diaperCount: number; sleepMinutes: number };
  /** Only the latest feed timestamp, not its record or family identity. */
  widgetLastFeedAt?: string;
  /** Widget-only sleep anchors; never included in the Watch transport. */
  widgetLastSleepEndedAt?: string;
  widgetSleepStartedAt?: string;
  /** Median recorded sleep length (minutes) for the Lock Screen sleep card. */
  widgetUsualDaySleepMinutes?: number;
  widgetUsualNightSleepMinutes?: number;
  /** Stable elapsed-time origin for today's total while a sleep is ongoing. */
  widgetSleepTotalAnchor?: string;
  /** Dedicated iPhone projection. A null projection clears native surfaces. */
  phone?: PhoneCompanionContext | null;
  bridgeId?: string;
  generation?: number;
  sequence?: number;
  invalidate?: boolean;
};
export type PhoneCompanionContext = Pick<
  WatchContext,
  | "workspaceKey"
  | "status"
  | "expiresAt"
  | "language"
  | "locale"
  | "formattingLocale"
  | "recordingEnabled"
  | "entries"
  | "totalsDate"
  | "widgetTotals"
  | "widgetLastFeedAt"
  | "widgetLastSleepEndedAt"
  | "widgetSleepStartedAt"
  | "widgetUsualDaySleepMinutes"
  | "widgetUsualNightSleepMinutes"
  | "widgetSleepTotalAnchor"
>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const instant = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T/.test(value) &&
  Number.isFinite(Date.parse(value));
export function parseWatchCommand(raw: string): WatchCommand {
  if (raw.length > 16384) throw new Error("invalid_watch_command");
  const c = JSON.parse(raw) as WatchCommand;
  if (
    !c ||
    c.schemaVersion !== 1 ||
    !uuid.test(c.commandId) ||
    typeof c.recordId !== "string" ||
    !c.recordId.trim() ||
    c.recordId.length > 128 ||
    typeof c.workspaceKey !== "string" ||
    !c.workspaceKey ||
    c.workspaceKey.length > 2048 ||
    !Number.isSafeInteger(c.generation) ||
    c.generation < 1 ||
    (c.bridgeId !== undefined && !uuid.test(c.bridgeId)) ||
    (c.source !== undefined &&
      (c.source !== "sleep-control" ||
        (c.kind !== "create" && c.kind !== "finish-sleep"))) ||
    !instant(c.createdAt) ||
    ![
      "create",
      "finish-sleep",
      "finish-feed",
      "discard-feed",
      "resolve-conflict",
    ].includes(c.kind) ||
    (c.dependsOn !== undefined && !uuid.test(c.dependsOn)) ||
    (c.baseVersion !== undefined &&
      (typeof c.baseVersion !== "string" || c.baseVersion.length > 128))
  )
    throw new Error("invalid_watch_command");
  if (c.kind === "resolve-conflict") {
    if (
      !["discard", "replace"].includes(c.resolution ?? "") ||
      !c.conflictOperationId ||
      !uuid.test(c.conflictOperationId) ||
      c.conflictOperationId === c.commandId ||
      c.entry !== undefined ||
      c.stoppedAt !== undefined ||
      c.amount !== undefined ||
      c.expectedEntry !== undefined ||
      c.dependsOn !== undefined ||
      (c.resolution === "replace"
        ? !c.baseVersion
        : c.baseVersion !== undefined)
    )
      throw new Error("invalid_watch_command");
  } else if (c.resolution !== undefined || c.conflictOperationId !== undefined)
    throw new Error("invalid_watch_command");
  else if (c.kind === "create") {
    c.entry = validateEntry(c.entry);
    if (
      c.entry.id !== c.recordId ||
      !["feed", "diaper", "sleep"].includes(c.entry.type) ||
      c.entry.note !== ""
    )
      throw new Error("invalid_watch_command");
    if (
      c.source === "sleep-control" &&
      (c.entry.type !== "sleep" || c.entry.end)
    )
      throw new Error("invalid_watch_command");
  } else if (c.kind !== "discard-feed" && !instant(c.stoppedAt))
    throw new Error("invalid_watch_command");
  if (c.expectedEntry !== undefined)
    c.expectedEntry = validateEntry(c.expectedEntry);
  if (
    c.kind === "discard-feed" &&
    (c.entry !== undefined ||
      c.stoppedAt !== undefined ||
      c.amount !== undefined ||
      !c.expectedEntry ||
      c.expectedEntry.id !== c.recordId ||
      c.expectedEntry.type !== "feed" ||
      c.expectedEntry.feedRunning !== true ||
      c.expectedEntry.end !== undefined ||
      c.expectedEntry.note !== "" ||
      (c.baseVersion !== undefined && !c.baseVersion) ||
      (c.baseVersion !== undefined) === (c.dependsOn !== undefined) ||
      c.dependsOn === c.commandId)
  )
    throw new Error("invalid_watch_command");
  return c;
}

function validateWatchConflict(value: unknown): WatchConflict {
  const conflict = value as WatchConflict;
  if (
    !conflict ||
    typeof conflict !== "object" ||
    typeof conflict.currentVersion !== "string" ||
    !conflict.currentVersion ||
    conflict.currentVersion.length > 128 ||
    typeof conflict.currentEditedBy !== "string" ||
    !conflict.currentEditedBy ||
    conflict.currentEditedBy.length > 80 ||
    typeof conflict.canReplace !== "boolean"
  )
    throw new Error("local_data_invalid");
  const currentEntry = validateEntry(conflict.currentEntry);
  const proposedEntry = validateEntry(conflict.proposedEntry);
  if (
    (currentEntry.type !== "feed" && currentEntry.type !== "sleep") ||
    currentEntry.type !== proposedEntry.type ||
    currentEntry.id !== proposedEntry.id
  )
    throw new Error("local_data_invalid");
  return { ...conflict, currentEntry, proposedEntry };
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonical(v)]),
    );
  return value;
}
export const watchFingerprint = ({
  source: _source,
  ...command
}: WatchCommand) => JSON.stringify(canonical(command));
// Hash this complete source on the phone; never publish its private note.
export const watchDiscardSource = (entry: Entry) =>
  JSON.stringify(canonical(validateEntry(entry)));

function ownWatchStart(
  ledger: WatchLedger | undefined,
  command: WatchCommand,
): WatchCommand {
  const dependency = command.dependsOn && ledger?.[command.dependsOn];
  if (!dependency) throw new Error("watch_dependency_pending");
  if (dependency.receipt.status === "rejected")
    throw new Error("watch_dependency_rejected");
  const original = parseWatchCommand(dependency.fingerprint);
  if (
    original.kind !== "create" ||
    !original.entry ||
    original.recordId !== command.recordId ||
    original.workspaceKey !== command.workspaceKey ||
    original.bridgeId !== command.bridgeId ||
    original.generation !== command.generation
  )
    throw new Error("record_changed");
  return original;
}

export function requireWatchDiscardDependency(
  ledger: WatchLedger | undefined,
  command: WatchCommand,
  current: Entry,
) {
  const original = ownWatchStart(ledger, command);
  if (watchDiscardSource(original.entry!) !== watchDiscardSource(current))
    throw new Error("record_changed");
}
export function watchReceipt(
  command: WatchCommand,
  status: WatchReceipt["status"],
  error?: string,
): WatchReceipt {
  return {
    schemaVersion: 1,
    commandId: command.commandId,
    recordId: command.recordId,
    workspaceKey: command.workspaceKey,
    generation: command.generation,
    ...(command.bridgeId ? { bridgeId: command.bridgeId } : {}),
    ...(command.source ? { source: command.source } : {}),
    status,
    ...(error ? { error } : {}),
  };
}
export function previousWatchReceipt(
  ledger: WatchLedger | undefined,
  command: WatchCommand,
): WatchReceipt | undefined {
  const previous = ledger?.[command.commandId];
  if (previous && previous.fingerprint !== watchFingerprint(command))
    throw new Error("operation_reused");
  return previous?.receipt;
}
export function addWatchReceipt(
  ledger: WatchLedger | undefined,
  command: WatchCommand,
  receipt: WatchReceipt,
): WatchLedger {
  previousWatchReceipt(ledger, command);
  if (!ledger?.[command.commandId] && Object.keys(ledger ?? {}).length >= 10000)
    throw new Error("watch_ledger_full");
  return {
    ...ledger,
    [command.commandId]: { fingerprint: watchFingerprint(command), receipt },
  };
}
export function validateWatchLedger(value: unknown): WatchLedger | undefined {
  if (value === undefined) return undefined;
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length > 10000
  )
    throw new Error("local_data_invalid");
  for (const [id, item] of Object.entries(value as WatchLedger)) {
    if (!item || typeof item.fingerprint !== "string")
      throw new Error("local_data_invalid");
    const command = parseWatchCommand(item.fingerprint);
    const receipt = item.receipt;
    if (
      command.commandId !== id ||
      !receipt ||
      receipt.commandId !== id ||
      receipt.schemaVersion !== 1 ||
      receipt.recordId !== command.recordId ||
      receipt.workspaceKey !== command.workspaceKey ||
      receipt.generation !== command.generation ||
      receipt.bridgeId !== command.bridgeId ||
      (receipt.source !== undefined && receipt.source !== "sleep-control") ||
      !["saved", "pending", "shared", "rejected"].includes(receipt.status) ||
      (receipt.resolved !== undefined &&
        (typeof receipt.resolved !== "boolean" ||
          receipt.status !== "rejected")) ||
      (receipt.conflict !== undefined && receipt.status !== "rejected")
    )
      throw new Error("local_data_invalid");
    if (receipt.conflict !== undefined)
      receipt.conflict = validateWatchConflict(receipt.conflict);
  }
  return value as WatchLedger;
}
export function checkWatchTime(
  command: WatchCommand,
  state: State,
  now = Date.now(),
) {
  const timestamps = [
    command.createdAt,
    command.entry?.start,
    command.entry?.end,
    command.stoppedAt,
  ].filter((v): v is string => !!v);
  if (
    timestamps.some(
      (v) => !Number.isFinite(Date.parse(v)) || Date.parse(v) > now + 60000,
    )
  )
    throw new Error("invalid_record_time");
  const start = command.entry?.start;
  if (start && state.profile.birthDate) {
    const date = new Date(start);
    const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    if (localDate < state.profile.birthDate)
      throw new Error("before_birth_date");
  }
}
export function watchEntryChange(
  state: State,
  command: WatchCommand,
  now = Date.now(),
): Entry | null {
  checkWatchTime(command, state, now);
  if (command.kind === "resolve-conflict")
    throw new Error("invalid_watch_command");
  const entry = state.entries.find((e) => e.id === command.recordId);
  if (command.kind === "create") {
    if (entry) throw new Error("record_changed");
    const created = validateEntry(command.entry);
    if (
      created.type === "sleep" &&
      !created.end &&
      state.entries.some((e) => e.type === "sleep" && !e.end)
    )
      throw new Error("running_sleep");
    if (created.feedRunning && state.entries.some((e) => e.feedRunning))
      throw new Error("running_feed");
    return created;
  }
  if (!entry)
    throw new Error(
      command.dependsOn ? "watch_dependency_pending" : "record_changed",
    );
  if (
    entry.end ||
    (command.kind === "finish-sleep"
      ? entry.type !== "sleep"
      : entry.type !== "feed" || !entry.feedRunning)
  )
    throw new Error("record_changed");
  if (
    command.expectedEntry &&
    (command.expectedEntry.id !== entry.id ||
      command.expectedEntry.start !== entry.start ||
      command.expectedEntry.type !== entry.type ||
      command.expectedEntry.feedKind !== entry.feedKind)
  )
    throw new Error("record_changed");
  if (command.kind === "discard-feed") {
    if (
      !command.expectedEntry ||
      watchDiscardSource({ ...entry, note: "" }) !==
        watchDiscardSource(command.expectedEntry)
    )
      throw new Error("record_changed");
    return null;
  }
  return command.kind === "finish-sleep"
    ? finishLiveSleep(entry, command.stoppedAt!)
    : finishFeed(entry, command.stoppedAt!, command.amount);
}
export function applyPersonalWatchCommand(
  state: State,
  ledger: WatchLedger | undefined,
  command: WatchCommand,
  now = Date.now(),
  currentDiscardVersion?: string,
) {
  const prior = previousWatchReceipt(ledger, command);
  if (prior) return { state, ledger: ledger!, receipt: prior };
  if (
    command.kind === "discard-feed" &&
    command.dependsOn &&
    ledger?.[command.dependsOn]?.receipt.status === "rejected"
  )
    throw new Error("watch_dependency_rejected");
  if (
    command.kind === "discard-feed" &&
    command.dependsOn &&
    ledger?.[command.dependsOn]?.receipt.status === "saved" &&
    !state.entries.some((entry) => entry.id === command.recordId)
  )
    throw new Error("record_changed");
  const entry = watchEntryChange(state, command, now);
  if (command.kind === "discard-feed") {
    const current = state.entries.find((item) => item.id === command.recordId)!;
    if (command.dependsOn) {
      requireWatchDiscardDependency(ledger, command, current);
      if (ledger?.[command.dependsOn]?.receipt.status !== "saved")
        throw new Error("watch_dependency_pending");
    } else if (
      !currentDiscardVersion?.startsWith("sha256:") ||
      command.baseVersion !== currentDiscardVersion
    )
      throw new Error("record_changed");
  }
  const next = validateState({
    ...state,
    entries: [
      ...state.entries.filter((e) => e.id !== command.recordId),
      ...(entry ? [entry] : []),
    ],
  });
  const receipt = watchReceipt(command, "saved");
  return {
    state: next,
    ledger: addWatchReceipt(ledger, command, receipt),
    receipt,
  };
}
