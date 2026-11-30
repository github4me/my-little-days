import test from "node:test";
import assert from "node:assert/strict";
import type { FullFamilySnapshot, RecordOperation } from "./family/contracts";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  canDeleteRecord,
  canDiscardFeed,
  canEditRecord,
  enqueueFeedDiscard,
  enqueueRecord,
  enqueueSleepFinish,
  projectedFullState,
  recordsForSend,
  validateFullSnapshot,
} from "./family/fullState";
import { emptyPilotState, parseStoredPilot } from "./family/pilotState";

const start = "2026-10-24T00:00:00.000Z";
const metadata = {
  version: "AAAAAAAAAAE=",
  recordedBy: "owner",
  lastEditedBy: "owner",
};
function snapshot(enabled: boolean | undefined = true): FullFamilySnapshot {
  return {
    schemaVersion: 2,
    collaborativeEditingEnabled: enabled,
    crossMemberTimerCompletionEnabled: true,
    careSchemaVersion: 2,
    extrasSchemaVersion: 1,
    historyId: "history",
    revision: "1",
    family: {
      id: "family",
      membershipId: "grant",
      role: "caregiver",
      babyName: "Baby",
      babyBirthDate: "2026-08-01",
      profileVersion: metadata.version,
    },
    profile: { name: "Baby", birthDate: "2026-08-01", sex: "unspecified" },
    members: [
      {
        id: "member",
        membershipId: "grant",
        role: "caregiver",
        displayName: "Caregiver",
        email: null,
        status: "active",
        endedAt: null,
      },
    ],
    invitations: [],
    feeds: [],
    ownershipTransfer: null,
    entries: [
      {
        ...metadata,
        entry: { id: "sleep", type: "sleep", start, note: "Original" },
      },
    ],
    careRecords: [
      {
        ...metadata,
        record: { id: "care", kind: "bath", time: start, note: "Original" },
      },
    ],
    extraRecords: [
      {
        ...metadata,
        record: {
          id: "checkin",
          kind: "play-checkin",
          day: "2026-10-24",
          activityId: "face",
        },
      },
    ],
  };
}
function update(value = snapshot()): RecordOperation {
  return {
    operationId: "edit",
    membershipId: "grant",
    historyId: "history",
    collection: "entry",
    recordId: "sleep",
    kind: "update",
    baseVersion: metadata.version,
    entry: { ...value.entries[0].entry, note: "My save" },
  };
}
const stateFor = (value = snapshot()) =>
  applyFullSnapshot(emptyPilotState(), value);

test("active collaborators can edit and delete another author's shared records only with advertised capability", () => {
  for (const enabled of [true, false, undefined]) {
    const value = snapshot(enabled);
    if (enabled === undefined) delete value.collaborativeEditingEnabled;
    for (const [collection, id] of [
      ["entry", "sleep"],
      ["care", "care"],
      ["extra", "checkin"],
    ] as const) {
      assert.equal(canEditRecord(value, collection, id), enabled === true);
      assert.equal(canDeleteRecord(value, collection, id), enabled === true);
    }
    for (const id of ["avatar", "play-selection", "reminder-settings"]) {
      assert.equal(canEditRecord(value, "extra", id), false);
      assert.equal(canDeleteRecord(value, "extra", id), false);
    }
  }
});

test("collaboration preserves owner-only settings and legacy author permissions", () => {
  const value = snapshot(false);
  value.entries[0].recordedBy = "member";
  assert.equal(canEditRecord(value, "entry", "sleep"), true);
  assert.equal(canDeleteRecord(value, "entry", "sleep"), true);
  value.family.role = "owner";
  assert.equal(canEditRecord(value, "extra", "avatar"), true);
  assert.equal(canDeleteRecord(value, "extra", "avatar"), false);
  value.extrasSchemaVersion = undefined;
  assert.equal(canEditRecord(value, "extra", "checkin"), false);
  assert.equal(canDeleteRecord(value, "extra", "checkin"), false);
});

test("collaboration capability refresh takes effect without a family revision change", () => {
  const old = snapshot(false);
  const state = stateFor(old);
  assert.equal(
    canEditRecord(state.snapshot as FullFamilySnapshot, "entry", "sleep"),
    false,
  );
  const next = applyFullSnapshot(state, snapshot());
  assert.equal(next.snapshot!.revision, state.snapshot!.revision);
  assert.equal(
    canEditRecord(next.snapshot as FullFamilySnapshot, "entry", "sleep"),
    true,
  );
  assert.equal(
    canDeleteRecord(next.snapshot as FullFamilySnapshot, "entry", "sleep"),
    true,
  );
});

test("collaborative offline updates keep immutable payloads through newer snapshots and restart", () => {
  const initial = snapshot();
  const input = update(initial);
  const queued = enqueueRecord(stateFor(initial), input);
  const expected = { ...input, editPolicy: "last-server-save-wins-v1" };
  assert.equal(
    input.editPolicy,
    undefined,
    "caller-owned request is not mutated",
  );
  assert.deepEqual(queued.records![0].operation, expected);
  const changed = snapshot();
  changed.revision = "2";
  changed.entries[0] = {
    ...changed.entries[0],
    version: "AAAAAAAAAAI=",
    lastEditedBy: "other",
    entry: { ...changed.entries[0].entry, note: "Other save" },
  };
  const restored = parseStoredPilot(
    JSON.stringify(applyFullSnapshot(queued, changed)),
  );
  assert.equal(restored.records![0].status, "pending");
  assert.deepEqual(recordsForSend(restored, restored)[0].operation, expected);
  assert.equal(projectedFullState(restored)!.entries[0].note, "My save");
});

test("collaborative care and extra edits carry the same explicit last-save policy", () => {
  const value = snapshot();
  const operations: RecordOperation[] = [
    {
      operationId: "care-edit",
      collection: "care",
      recordId: "care",
      kind: "update",
      membershipId: "grant",
      historyId: "history",
      baseVersion: metadata.version,
      careRecord: { ...value.careRecords[0].record, note: "Updated" },
    },
    {
      operationId: "extra-edit",
      collection: "extra",
      recordId: "checkin",
      kind: "update",
      membershipId: "grant",
      historyId: "history",
      baseVersion: metadata.version,
      extraRecord: {
        id: "checkin",
        kind: "play-checkin",
        day: "2026-10-24",
        activityId: "smile",
      },
    },
  ];
  for (const operation of operations) {
    const queued = enqueueRecord(stateFor(value), operation);
    assert.deepEqual(queued.records![0].operation, {
      ...operation,
      editPolicy: "last-server-save-wins-v1",
    });
  }
});

test("collaborator deletion opts into first-delete wins without rewriting its observed version", () => {
  for (const [collection, recordId] of [
    ["entry", "sleep"],
    ["care", "care"],
    ["extra", "checkin"],
  ] as const) {
    const operation: RecordOperation = {
      operationId: "delete",
      membershipId: "grant",
      historyId: "history",
      collection,
      recordId,
      kind: "delete",
      baseVersion: metadata.version,
    };
    const queued = enqueueRecord(stateFor(), operation);
    const expected = { ...operation, editPolicy: "first-delete-wins-v1" };
    assert.deepEqual(queued.records![0].operation, expected);
    assert.equal(operation.editPolicy, undefined);
    assert.deepEqual(
      parseStoredPilot(JSON.stringify(queued)).records![0].operation,
      expected,
    );
  }
});

test("new collaborative adds use last-write policy and survive an absent server snapshot", () => {
  const operation: RecordOperation = {
    operationId: "new-add",
    membershipId: "grant",
    historyId: "history",
    collection: "entry",
    recordId: "new-diaper",
    kind: "create",
    entry: {
      id: "new-diaper",
      type: "diaper",
      start,
      diaperKind: "wet",
      note: "New record",
    },
  };
  const queued = enqueueRecord(stateFor(), operation);
  assert.deepEqual(queued.records![0].operation, {
    ...operation,
    editPolicy: "last-server-save-wins-v1",
  });
  const changed = snapshot();
  changed.revision = "2";
  const next = parseStoredPilot(
    JSON.stringify(applyFullSnapshot(queued, changed)),
  );
  assert.equal(next.records![0].status, "pending");
  assert.deepEqual(
    recordsForSend(next, next)[0].operation,
    queued.records![0].operation,
  );
  assert.equal(
    projectedFullState(next)!.entries.find(
      (entry) => entry.id === "new-diaper",
    )!.note,
    "New record",
  );
});

test("first-delete requests survive newer edits and missing targets until the server acknowledges them", () => {
  const queued = enqueueRecord(stateFor(), {
    operationId: "delete",
    membershipId: "grant",
    historyId: "history",
    collection: "entry",
    recordId: "sleep",
    kind: "delete",
    baseVersion: metadata.version,
  });
  const expected = structuredClone(queued.records![0].operation);
  const edited = snapshot();
  edited.revision = "2";
  edited.entries[0].version = "AAAAAAAAAAI=";
  edited.entries[0].entry.note = "A newer edit does not block deletion";
  const next = applyFullSnapshot(queued, edited);
  assert.equal(next.records![0].status, "pending");
  assert.deepEqual(recordsForSend(next, next)[0].operation, expected);
  const deleted = snapshot();
  deleted.revision = "3";
  deleted.entries = [];
  const restored = parseStoredPilot(
    JSON.stringify(applyFullSnapshot(next, deleted)),
  );
  assert.equal(
    restored.records![0].status,
    "pending",
    "absence alone is not a server acknowledgement",
  );
  assert.deepEqual(recordsForSend(restored, restored)[0].operation, expected);
  assert.equal(projectedFullState(restored)!.entries.length, 0);
  const accepted = acceptRecordReceipt(restored, "delete", {
    operationId: "delete",
    historyId: "history",
    revision: "3",
  });
  deleted.revision = "4";
  const acknowledged = applyFullSnapshot(accepted, deleted);
  assert.equal(acknowledged.records!.length, 0);
  assert.equal(projectedFullState(acknowledged)!.entries.length, 0);
});

test("capability refresh never changes legacy queued creates or deletions into new policies", () => {
  const initial = snapshot(false);
  initial.entries[0].recordedBy = "member";
  for (const operation of [
    { ...update(initial), kind: "create" as const, baseVersion: undefined },
    { ...update(initial), kind: "delete" as const, entry: undefined },
  ]) {
    const queued = enqueueRecord(stateFor(initial), operation);
    assert.equal(queued.records![0].operation.editPolicy, undefined);
    const enabled = structuredClone(initial);
    enabled.collaborativeEditingEnabled = true;
    enabled.revision = "2";
    assert.deepEqual(
      applyFullSnapshot(queued, enabled).records![0].operation,
      queued.records![0].operation,
    );
  }
});

test("new capability never upgrades legacy queued requests or owner-only singleton writes", () => {
  const initial = snapshot(false);
  initial.entries[0].recordedBy = "member";
  const queued = enqueueRecord(stateFor(initial), update(initial));
  const changed = structuredClone(initial);
  changed.collaborativeEditingEnabled = true;
  changed.revision = "2";
  const refreshed = applyFullSnapshot(queued, changed);
  assert.deepEqual(refreshed.records![0].operation, update(initial));
  assert.throws(
    () =>
      enqueueRecord(stateFor(), {
        ...update(),
        collection: "extra",
        recordId: "avatar",
        entry: undefined,
        extraRecord: { id: "avatar", kind: "avatar", dataUrl: null },
      }),
    /record_changed|record_forbidden/,
  );
});

test("deleted records and lost collaboration capability stop queued updates without resurrection", () => {
  const queued = enqueueRecord(stateFor(), update());
  for (const change of ["deleted", "capability"] as const) {
    const changed = snapshot();
    changed.revision = "2";
    if (change === "deleted") changed.entries = [];
    else delete changed.collaborativeEditingEnabled;
    const next = applyFullSnapshot(queued, changed);
    assert.equal(next.records![0].status, "failed");
    assert.equal(next.records![0].error, "record_changed");
    assert.deepEqual(next.records![0].operation, queued.records![0].operation);
    assert.equal(recordsForSend(next, next).length, 0);
    if (change === "deleted")
      assert.equal(projectedFullState(next)!.entries.length, 0);
  }
});

test("accepted collaboration receipts do not overwrite a later authoritative edit", () => {
  const queued = enqueueRecord(stateFor(), update());
  const accepted = acceptRecordReceipt(queued, "edit", {
    operationId: "edit",
    historyId: "history",
    revision: "2",
  });
  const changed = snapshot();
  changed.revision = "3";
  changed.entries[0].entry.note = "Later accepted save";
  const next = applyFullSnapshot(accepted, changed);
  assert.deepEqual(next.records, []);
  assert.equal(
    projectedFullState(next)!.entries[0].note,
    "Later accepted save",
  );
});

test("collaborative requests stay isolated from a changed family membership or history", () => {
  const queued = enqueueRecord(stateFor(), update());
  for (const change of ["grant", "history", "family"] as const) {
    const changed = snapshot();
    changed.revision = "2";
    if (change === "grant") {
      changed.family.membershipId = "new-grant";
      changed.members[0].membershipId = "new-grant";
    } else if (change === "history") changed.historyId = "new-history";
    else changed.family.id = "other-family";
    const next = applyFullSnapshot(queued, changed);
    assert.equal(recordsForSend(queued, next).length, 0);
    assert.equal(next.records!.length, 0);
  }
});

test("collaborative timer completion survives a competing completed snapshot", () => {
  const queued = enqueueSleepFinish(
    stateFor(),
    "sleep",
    "2026-10-24T01:00:00Z",
    "finish",
  );
  assert.equal(
    queued.records![0].operation.editPolicy,
    "last-server-save-wins-v1",
  );
  const changed = snapshot();
  changed.revision = "2";
  changed.entries[0].version = "AAAAAAAAAAI=";
  changed.entries[0].entry.end = "2026-10-24T00:45:00Z";
  const next = applyFullSnapshot(queued, changed);
  assert.deepEqual(
    recordsForSend(next, next)[0].operation,
    queued.records![0].operation,
  );
});

const initialSleepStartId = "00000000-0000-0000-0000-000000000000";
const ownSleepStartId = "11111111-1111-1111-1111-111111111111";
const otherSleepStartId = "22222222-2222-2222-2222-222222222222";

function sleepControlSnapshot(): FullFamilySnapshot {
  return {
    ...snapshot(),
    sleepStartId: initialSleepStartId,
    conflictReplacementEnabled: true,
  };
}

function newSleep(
  id = "my-sleep",
  operationId = ownSleepStartId,
): RecordOperation {
  return {
    operationId,
    recordId: id,
    collection: "entry",
    kind: "create",
    membershipId: "grant",
    historyId: "history",
    entry: { id, type: "sleep", start, note: "" },
  };
}

test("a fresh sleep snapshot retires a losing start even after the winning timer ended", () => {
  const before = { ...sleepControlSnapshot(), entries: [] };
  const pending = enqueueRecord(stateFor(before), newSleep());
  assert.equal(
    pending.records![0].operation.observedSleepStartId,
    initialSleepStartId,
  );
  const withFollowUp = enqueueSleepFinish(
    pending,
    "my-sleep",
    "2026-10-24T00:30:00Z",
    "wake",
  );
  const ended = {
    ...sleepControlSnapshot(),
    revision: "3",
    sleepStartId: otherSleepStartId,
  };
  ended.entries[0].entry.end = "2026-10-24T00:25:00Z";
  const next = applyFullSnapshot(withFollowUp, ended);
  assert.deepEqual(recordsForSend(next, next), []);
  assert.deepEqual(next.records, []);
  assert.deepEqual(
    projectedFullState(next)?.entries,
    ended.entries.map(({ entry }) => entry),
  );
});

test("a duplicate sleep action receipt removes optimistic data and never promotes its follow-up", () => {
  const before = { ...sleepControlSnapshot(), entries: [] };
  const queued = enqueueSleepFinish(
    enqueueRecord(stateFor(before), newSleep()),
    "my-sleep",
    "2026-10-24T00:30:00Z",
    "wake",
  );
  const ignored = acceptRecordReceipt(queued, ownSleepStartId, {
    operationId: ownSleepStartId,
    historyId: "history",
    revision: "2",
    sleepActionIgnored: true,
  });
  const persisted = parseStoredPilot(JSON.stringify(ignored));
  assert.deepEqual(projectedFullState(persisted)?.entries, []);
  const winner = {
    ...sleepControlSnapshot(),
    revision: "2",
    sleepStartId: otherSleepStartId,
  };
  const next = applyFullSnapshot(persisted, winner);
  assert.deepEqual(next.records, []);
  assert.equal(projectedFullState(next)?.entries[0].id, "sleep");
});

test("a queued wake leaves another member's recorded end in place after a lost start response", () => {
  const before = { ...sleepControlSnapshot(), entries: [] };
  const queued = enqueueSleepFinish(
    enqueueRecord(stateFor(before), newSleep()),
    "my-sleep",
    "2026-10-24T00:30:00Z",
    "wake",
  );
  const accepted = acceptRecordReceipt(queued, ownSleepStartId, {
    operationId: ownSleepStartId,
    historyId: "history",
    revision: "2",
  });
  const stopped = {
    ...sleepControlSnapshot(),
    revision: "3",
    sleepStartId: ownSleepStartId,
  };
  stopped.entries[0].entry = {
    ...newSleep().entry!,
    end: "2026-10-24T00:25:00Z",
  };
  for (const local of [queued, accepted]) {
    const next = applyFullSnapshot(local, stopped);
    assert.deepEqual(next.records, []);
    assert.deepEqual(projectedFullState(next)?.entries, [
      stopped.entries[0].entry,
    ]);
  }
});

test("an already saved wake replaces a pending stop or short-sleep cancellation in the local view", () => {
  const active = sleepControlSnapshot();
  active.entries[0].recordedBy = "member";
  const before = stateFor(active);
  const stopped = { ...sleepControlSnapshot(), revision: "2" };
  stopped.entries[0].entry.end = "2026-10-24T00:50:00Z";

  for (const [stop, kind] of [
    ["2026-10-24T00:40:00Z", "update"],
    ["2026-10-24T00:00:30Z", "delete"],
  ] as const) {
    const pending = enqueueSleepFinish(before, "sleep", stop, "finish");
    assert.equal(pending.records![0].operation.timerCompletion, "sleep");
    assert.equal(pending.records![0].operation.kind, kind);
    const next = applyFullSnapshot(
      parseStoredPilot(JSON.stringify(pending)),
      stopped,
    );
    assert.deepEqual(next.records, []);
    assert.equal(
      projectedFullState(next)?.entries[0].end,
      stopped.entries[0].entry.end,
    );
    assert.equal(enqueueSleepFinish(next, "sleep", stop, "late"), next);
  }
});

test("successive offline sleep starts refer to their preceding local start", () => {
  const initial = { ...sleepControlSnapshot(), entries: [] };
  const first = enqueueSleepFinish(
    enqueueRecord(stateFor(initial), newSleep()),
    "my-sleep",
    "2026-10-24T00:30:00Z",
    "wake",
  );
  const next = enqueueRecord(first, newSleep("later-sleep", otherSleepStartId));
  assert.equal(
    next.records![1].operation.observedSleepStartId,
    ownSleepStartId,
  );
  assert.equal(recordsForSend(next, next).length, 1);
});

test("collaborative record edits never bypass the active-timer conflict gate", () => {
  const queued = enqueueRecord(stateFor(), update());
  const changed = snapshot();
  changed.revision = "2";
  changed.entries.push({
    ...metadata,
    entry: { id: "other-sleep", type: "sleep", start, note: "" },
  });
  const next = applyFullSnapshot(queued, changed);
  assert.equal(next.records![0].status, "failed");
  assert.equal(next.records![0].error, "active_timer_conflict");
  assert.equal(recordsForSend(next, next).length, 0);
});

test("collaborators discard another member's active feed with first-delete policy and timer identity guards", () => {
  const value = snapshot();
  value.entries = [
    {
      ...metadata,
      entry: {
        id: "feed",
        type: "feed",
        start,
        feedKind: "formula",
        feedRunning: true,
        amount: 0,
        note: "",
      },
    },
  ];
  const state = stateFor(value);
  assert.equal(canDiscardFeed(state, "feed"), true);
  const next = enqueueFeedDiscard(
    state,
    "feed",
    "discard",
    metadata.version,
    value.entries[0].entry,
  );
  assert.equal(next.records![0].operation.kind, "delete");
  assert.equal(next.records![0].operation.editPolicy, "first-delete-wins-v1");
  assert.throws(
    () =>
      enqueueFeedDiscard(
        state,
        "feed",
        "stale-discard",
        "AAAAAAAAAAI=",
        value.entries[0].entry,
      ),
    /record_changed/,
  );
  value.collaborativeEditingEnabled = false;
  assert.equal(canDiscardFeed(stateFor(value), "feed"), false);
});

test("collaboration rejects malformed persisted policies and non-boolean capability flags", () => {
  const queued = enqueueRecord(stateFor(), update());
  for (const edit of [
    { editPolicy: "unknown" },
    { kind: "delete" },
    { replacesOperationId: "older" },
  ]) {
    const bad = structuredClone(queued);
    Object.assign(bad.records![0].operation, edit);
    assert.throws(
      () => parseStoredPilot(JSON.stringify(bad)),
      /local_data_invalid/,
    );
  }
  const bad = snapshot();
  Object.assign(bad, { collaborativeEditingEnabled: "true" });
  assert.throws(() => validateFullSnapshot(bad), /invalid_response/);
});
