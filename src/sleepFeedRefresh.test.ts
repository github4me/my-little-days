import assert from "node:assert/strict";
import test from "node:test";
import type {
  FullFamilySnapshot,
  RecordOperation,
  SleepFeedSnapshot,
} from "./family/contracts";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  enqueueRecord,
  enqueueSleepFinish,
  projectedFullState,
} from "./family/fullState";
import {
  emptyPilotState,
  parseStoredPilot,
  type PilotState,
} from "./family/pilotState";
import {
  applySleepFeedSnapshot,
  isSleepFeedOperation,
} from "./family/sleepFeedState";

const start = "2026-10-29T00:00:00.000Z";
const end = "2026-10-29T01:00:00.000Z";
const metadata = { version: "1", recordedBy: "member", lastEditedBy: "member" };
function full(): FullFamilySnapshot {
  return {
    schemaVersion: 2,
    historyId: "history",
    revision: "1",
    collaborativeEditingEnabled: true,
    crossMemberTimerCompletionEnabled: true,
    conflictReplacementEnabled: true,
    extrasSchemaVersion: 1,
    careSchemaVersion: 2,
    profile: { name: "Baby", birthDate: "2026-08-01", sex: "unspecified" },
    family: {
      id: "family",
      membershipId: "grant",
      role: "owner",
      babyName: "Baby",
      babyBirthDate: "2026-08-01",
      profileVersion: "1",
    },
    members: [
      {
        id: "member",
        membershipId: "grant",
        role: "owner",
        displayName: "Member",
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
        entry: { id: "sleep", type: "sleep", start, end, note: "" },
      },
      {
        ...metadata,
        entry: {
          id: "feed",
          type: "feed",
          start,
          end,
          amount: 100,
          feedKind: "formula",
          note: "",
        },
      },
      {
        ...metadata,
        entry: {
          id: "diaper",
          type: "diaper",
          start,
          diaperKind: "wet",
          note: "",
        },
      },
    ],
    careRecords: [
      {
        ...metadata,
        record: { id: "care", kind: "bath", time: start, note: "" },
      },
    ],
    extraRecords: [
      {
        ...metadata,
        record: {
          id: "checkin",
          kind: "play-checkin",
          day: "2026-10-29",
          activityId: "face",
        },
      },
    ],
  };
}
const stateFor = (snapshot = full()) => ({
  ...applyFullSnapshot(emptyPilotState(), snapshot),
  watchVerifiedAt: start,
});
function scoped(snapshot = full(), revision = "5"): SleepFeedSnapshot {
  return {
    schemaVersion: 1,
    familyId: "family",
    userId: "member",
    membershipId: "grant",
    historyId: "history",
    role: "owner",
    revision,
    sleepStartId: snapshot.sleepStartId,
    entries: snapshot.entries.filter(({ entry }) => entry.type !== "diaper"),
  };
}
function operation(
  id: string,
  kind: "sleep" | "feed" | "diaper",
): RecordOperation {
  return {
    operationId: id,
    recordId: kind,
    membershipId: "grant",
    historyId: "history",
    kind: "update",
    collection: "entry",
    baseVersion: "1",
    entry: {
      ...full().entries.find(({ entry }) => entry.id === kind)!.entry,
      note: id,
    },
  };
}

test("sleep/feed refresh updates only its records and preserves other data and full-cache freshness", () => {
  const before = stateFor();
  const incoming = scoped();
  incoming.entries = [
    {
      ...metadata,
      version: "2",
      entry: {
        id: "feed",
        type: "feed",
        start,
        end,
        amount: 150,
        feedKind: "formula",
        note: "",
      },
    },
    {
      ...metadata,
      version: "3",
      entry: { id: "new-sleep", type: "sleep", start, end, note: "" },
    },
  ];
  const after = applySleepFeedSnapshot(before, incoming);
  assert.deepEqual(
    projectedFullState(after)
      ?.entries.map((entry) => entry.id)
      .sort(),
    ["diaper", "feed", "new-sleep"],
  );
  const snapshot = after.snapshot as FullFamilySnapshot;
  assert.equal(
    snapshot.entries.find(({ entry }) => entry.id === "feed")?.entry.amount,
    150,
  );
  assert.equal(
    snapshot.entries.find(({ entry }) => entry.id === "diaper"),
    (before.snapshot as FullFamilySnapshot).entries[2],
  );
  for (const field of [
    "profile",
    "careRecords",
    "extraRecords",
    "members",
    "invitations",
    "family",
  ] as const)
    assert.equal(
      snapshot[field],
      (before.snapshot as FullFamilySnapshot)[field],
    );
  assert.equal(snapshot.revision, "1");
  assert.equal(after.acknowledgedRevision, "5");
  assert.equal(after.watchVerifiedAt, before.watchVerifiedAt);
  assert.equal(after.queue, before.queue);
  assert.equal(after.draft, before.draft);
});

test("sleep/feed refresh acknowledges only scoped receipts and retains unrelated queued projections", () => {
  let before: PilotState = stateFor();
  for (const [id, kind] of [
    ["sleep-save", "sleep"],
    ["diaper-save", "diaper"],
    ["feed-save", "feed"],
  ] as const) {
    before = enqueueRecord(before, operation(id, kind));
    before = acceptRecordReceipt(before, id, {
      operationId: id,
      historyId: "history",
      revision: "3",
    });
  }
  const diaper = before.records!.find(
    (item) => item.operation.operationId === "diaper-save",
  );
  const incoming = scoped();
  incoming.entries[0] = {
    ...incoming.entries[0],
    entry: { ...incoming.entries[0].entry, note: "Server sleep" },
  };
  const after = applySleepFeedSnapshot(before, incoming);
  assert.deepEqual(
    after.records?.map((item) => item.operation.operationId),
    ["diaper-save"],
  );
  assert.equal(after.records?.[0], diaper);
  assert.equal(
    projectedFullState(after)?.entries.find((entry) => entry.id === "diaper")
      ?.note,
    "diaper-save",
  );
  assert.equal(
    projectedFullState(after)?.entries.find((entry) => entry.id === "sleep")
      ?.note,
    "Server sleep",
  );
  const complete = full();
  complete.revision = "5";
  complete.entries[2].entry.note = "Confirmed diaper";
  const reconciled = applyFullSnapshot(after, complete);
  assert.deepEqual(reconciled.records, []);
  assert.equal(
    projectedFullState(reconciled)?.entries.find(
      (entry) => entry.id === "diaper",
    )?.note,
    "Confirmed diaper",
  );
});

test("sleep/feed refresh promotes an accepted timer follow-up without reordering unrelated work", () => {
  const snapshot = full();
  snapshot.entries = snapshot.entries.filter(
    ({ entry }) => entry.type !== "sleep",
  );
  let before: PilotState = stateFor(snapshot);
  before = enqueueRecord(before, operation("diaper-before", "diaper"));
  const startOperation: RecordOperation = {
    operationId: "start",
    recordId: "timer",
    membershipId: "grant",
    historyId: "history",
    kind: "create",
    collection: "entry",
    entry: { id: "timer", type: "sleep", start, note: "" },
  };
  before = enqueueRecord(before, startOperation);
  before = enqueueSleepFinish(before, "timer", end, "stop");
  before = enqueueRecord(before, operation("feed-after", "feed"));
  before = acceptRecordReceipt(before, "start", {
    operationId: "start",
    historyId: "history",
    revision: "2",
  });
  const incoming = scoped(snapshot);
  incoming.entries.push({
    ...metadata,
    version: "2",
    entry: startOperation.entry!,
  });
  const after = applySleepFeedSnapshot(before, incoming);
  assert.deepEqual(
    after.records?.map((item) => item.operation.operationId),
    ["diaper-before", "stop", "feed-after"],
  );
  assert.equal(after.records?.[1].operation.baseVersion, "2");
  assert.equal(after.records?.[1].operation.entry?.end, end);
  assert.equal(after.records?.[1].status, "pending");
  assert.equal(after.records?.[0], before.records?.[0]);
});

test("sleep/feed refresh adopts the first saved wake and retires a duplicate stop", () => {
  const initial = full();
  initial.sleepStartId = "11111111-1111-1111-1111-111111111111";
  delete initial.entries[0].entry.end;
  const queued = enqueueSleepFinish(
    enqueueRecord(stateFor(initial), operation("unrelated", "diaper")),
    "sleep",
    "2026-10-29T00:45:00Z",
    "later-stop",
  );
  const saved = full();
  saved.sleepStartId = initial.sleepStartId;
  const after = applySleepFeedSnapshot(queued, scoped(saved));
  assert.deepEqual(after.records, [queued.records![0]]);
  assert.equal(
    projectedFullState(after)?.entries.find(({ id }) => id === "sleep")?.end,
    end,
  );
});

test("sleep/feed refresh ignores stale reads and prevents older full snapshots from rolling records back", () => {
  const before = stateFor();
  const after = applySleepFeedSnapshot(before, scoped());
  assert.equal(applySleepFeedSnapshot(after, scoped(full(), "4")), after);
  assert.equal(applyFullSnapshot(after, { ...full(), revision: "4" }), after);
  assert.equal(
    (
      applyFullSnapshot(after, { ...full(), revision: "5" })
        .snapshot as FullFamilySnapshot
    ).revision,
    "5",
  );
  const acknowledged = { ...before, acknowledgedRevision: "8" };
  assert.equal(
    applySleepFeedSnapshot(acknowledged, scoped(full(), "7")),
    acknowledged,
  );
});

test("sleep/feed refresh rejects changed authority and never activates an incomplete cache", () => {
  const before = stateFor();
  for (const change of [
    { familyId: "other" },
    { userId: "other" },
    { membershipId: "other" },
    { historyId: "other" },
    { role: "caregiver" },
  ] as const)
    assert.throws(
      () => applySleepFeedSnapshot(before, { ...scoped(), ...change }),
      /membership_changed/,
    );
  assert.throws(
    () => applySleepFeedSnapshot(emptyPilotState(), scoped()),
    /refresh_required/,
  );
  assert.equal(before.snapshot?.revision, "1");
  assert.equal(before.acknowledgedRevision, null);
});

test("sleep/feed refresh rejects invalid types duplicate IDs revisions and cross-type replacement", () => {
  const before = stateFor();
  const invalid = [
    { ...scoped(), revision: "-1" },
    { ...scoped(), revision: "1.5" },
    { ...scoped(), entries: [...scoped().entries, scoped().entries[0]] },
    { ...scoped(), entries: [full().entries[2]] },
    {
      ...scoped(),
      entries: [
        {
          ...metadata,
          entry: { id: "diaper", type: "sleep", start, note: "" },
        },
      ],
    },
    {
      ...scoped(),
      entries: [
        {
          ...metadata,
          entry: { id: "bad", type: "sleep", start: "bad", note: "" },
        },
      ],
    },
    { ...scoped(), entries: [null] },
  ];
  for (const input of invalid)
    assert.throws(
      () => applySleepFeedSnapshot(before, input as SleepFeedSnapshot),
      /invalid_response|invalid_entry/,
    );
  assert.equal(before.snapshot?.revision, "1");
});

test("sleep/feed operation selection excludes other collections and recognizes deletions by cached type", () => {
  const state = stateFor();
  assert.equal(isSleepFeedOperation(state, operation("sleep", "sleep")), true);
  assert.equal(isSleepFeedOperation(state, operation("feed", "feed")), true);
  assert.equal(
    isSleepFeedOperation(state, operation("diaper", "diaper")),
    false,
  );
  assert.equal(
    isSleepFeedOperation(state, {
      ...operation("delete", "sleep"),
      kind: "delete",
      entry: undefined,
    }),
    true,
  );
  assert.equal(
    isSleepFeedOperation(state, {
      ...operation("unknown", "sleep"),
      kind: "delete",
      recordId: "unknown",
      entry: undefined,
    }),
    false,
  );
  assert.equal(
    isSleepFeedOperation(state, {
      ...operation("care", "sleep"),
      collection: "care",
      entry: undefined,
    }),
    false,
  );
});

test("sleep/feed refresh preserves pending deletion scope when the server has already removed its row", () => {
  for (const type of ["sleep", "feed"] as const) {
    const deletion: RecordOperation = {
      ...operation("delete-" + type, type),
      kind: "delete",
      entry: undefined,
    };
    let before = enqueueRecord(stateFor(), deletion);
    const originalOperation = structuredClone(before.records![0].operation);
    const input = scoped();
    input.entries = input.entries.filter(({ entry }) => entry.id !== type);
    before = applySleepFeedSnapshot(before, input);
    assert.equal(before.records?.[0].recordType, type);
    assert.equal(before.records?.[0].status, "pending");
    assert.deepEqual(before.records?.[0].operation, originalOperation);
    assert.equal(
      isSleepFeedOperation(before, before.records![0].operation),
      true,
    );
    before = parseStoredPilot(JSON.stringify(before));
    assert.equal(
      isSleepFeedOperation(before, before.records![0].operation),
      true,
    );
    before = acceptRecordReceipt(before, deletion.operationId, {
      operationId: deletion.operationId,
      historyId: "history",
      revision: "5",
    });
    const after = applySleepFeedSnapshot(before, input);
    assert.deepEqual(after.records, []);
    assert.equal(
      projectedFullState(after)?.entries.some((entry) => entry.id === type),
      false,
    );
  }
});
