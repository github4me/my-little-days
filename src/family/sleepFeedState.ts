import type { Entry } from "../domain";
import type {
  FullFamilySnapshot,
  RecordOperation,
  SleepFeedSnapshot,
} from "./contracts";
import { isSleepStartId } from "./contracts";
import {
  applyFullSnapshot,
  isFullSnapshot,
  type QueuedRecord,
} from "./fullState";
import { originForSnapshot, type PilotState } from "./pilotState";

const isSleepFeed = (type: Entry["type"] | undefined) =>
  type === "sleep" || type === "feed";

export function isSleepFeedOperation(
  state: PilotState,
  operation: RecordOperation,
): boolean {
  if (operation.collection !== "entry" || !isFullSnapshot(state.snapshot))
    return false;
  return isSleepFeed(
    operation.entry?.type ??
      operation.timerCompletion ??
      state.snapshot.entries.find(
        ({ entry }) => entry.id === operation.recordId,
      )?.entry.type ??
      (operation.kind === "delete"
        ? state.records?.find(
            (item) => item.operation.operationId === operation.operationId,
          )?.recordType
        : undefined),
  );
}

/** A scoped read never claims that other collections or the full cache are fresh. */
export function applySleepFeedSnapshot(
  state: PilotState,
  incoming: SleepFeedSnapshot,
): PilotState {
  const previous = state.snapshot;
  if (!isFullSnapshot(previous) || state.transition)
    throw new Error("refresh_required");
  const origin = originForSnapshot(previous);
  if (
    incoming?.schemaVersion !== 1 ||
    incoming.familyId !== origin.familyId ||
    incoming.userId !== origin.userId ||
    incoming.membershipId !== origin.membershipId ||
    incoming.historyId !== origin.historyId ||
    incoming.role !== previous.family.role
  )
    throw new Error("membership_changed");
  if (
    typeof incoming.revision !== "string" ||
    !/^\d{1,20}$/.test(incoming.revision) ||
    (incoming.sleepStartId !== undefined &&
      !isSleepStartId(incoming.sleepStartId)) ||
    !Array.isArray(incoming.entries) ||
    incoming.entries.some(
      (item) => !item?.entry || !isSleepFeed(item.entry.type),
    )
  )
    throw new Error("invalid_response");
  const protectedEntries = previous.entries.filter(
    ({ entry }) => !isSleepFeed(entry.type),
  );
  const protectedIds = new Set(protectedEntries.map(({ entry }) => entry.id));
  if (incoming.entries.some(({ entry }) => protectedIds.has(entry.id)))
    throw new Error("invalid_response");

  const selected = (state.records ?? [])
    .filter((item) => isSleepFeedOperation(state, item.operation))
    .map((item): QueuedRecord => {
      if (item.operation.kind !== "delete" || item.recordType) return item;
      const type = previous.entries.find(
        ({ entry }) => entry.id === item.operation.recordId,
      )?.entry.type;
      return type === "sleep" || type === "feed"
        ? { ...item, recordType: type }
        : item;
    });
  // Reuse the established timer/conflict reconciliation only for this scope.
  // Never expose this temporary union as a complete newer family snapshot or
  // allow its global revision to acknowledge an unrelated collection's writes.
  const scopedState = { ...state, queue: [], records: selected };
  let reconciled: PilotState;
  try {
    reconciled = applyFullSnapshot(scopedState, {
      ...previous,
      revision: incoming.revision,
      sleepStartId: incoming.sleepStartId,
      entries: [...protectedEntries, ...incoming.entries],
    });
  } catch {
    throw new Error("invalid_response");
  }
  if (reconciled === scopedState) return state;

  const selectedIds = new Set(
    selected.map((item) => item.operation.operationId),
  );
  const remaining = [...(reconciled.records ?? [])];
  const records = (state.records ?? []).flatMap<QueuedRecord>((item) => {
    if (!selectedIds.has(item.operation.operationId)) return [item];
    const ids = new Set([
      item.operation.operationId,
      item.sleepFollowUp?.operationId,
      item.feedFollowUp?.operationId,
      item.discardFollowUp?.operationId,
    ]);
    const result: QueuedRecord[] = [];
    while (remaining.length && ids.has(remaining[0].operation.operationId))
      result.push(remaining.shift()!);
    return result;
  });
  if (remaining.length) throw new Error("invalid_response");
  const snapshot: FullFamilySnapshot = {
    ...previous,
    sleepStartId: incoming.sleepStartId,
    entries: [
      ...protectedEntries,
      ...(reconciled.snapshot as FullFamilySnapshot).entries.filter(
        ({ entry }) => isSleepFeed(entry.type),
      ),
    ],
  };
  return {
    ...state,
    snapshot,
    records,
    watchLedger: reconciled.watchLedger,
    // This is a lower bound for a future *full* read, not a full-cache receipt.
    // It prevents a delayed older snapshot from undoing this scoped read.
    acknowledgedRevision: incoming.revision,
  };
}
