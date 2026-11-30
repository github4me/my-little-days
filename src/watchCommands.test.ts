import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { initialState, type Entry } from "./domain";
import {
  applyPersonalWatchCommand,
  parseWatchCommand,
  watchDiscardSource,
  validateWatchLedger,
  type WatchCommand,
} from "./watchProtocol";
import {
  enqueueFamilyWatchCommand,
  familyWatchReceipts,
  reconcileWatchReceipts,
} from "./watchFamily";
import {
  emptyPilotState,
  revokeCache,
  parseStoredPilot,
} from "./family/pilotState";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  projectedFullState,
  recordsForSend,
  discardRecordConflict,
} from "./family/fullState";
import type { FullFamilySnapshot } from "./family/contracts";

const start = "2026-09-18T01:00:00.000Z";
const now = Date.parse(start) + 120000;
const commandId = "11111111-1111-4111-8111-111111111111";
const stopId = "22222222-2222-4222-8222-222222222222";
const recordId = "33333333-3333-4333-8333-333333333333";
const entry: Entry = { id: recordId, type: "sleep", start, note: "" };
function command(overrides: Partial<WatchCommand> = {}): WatchCommand {
  return {
    schemaVersion: 1,
    commandId,
    recordId,
    workspaceKey: "test-workspace",
    generation: 1,
    createdAt: start,
    kind: "create",
    entry,
    ...overrides,
  };
}
function snapshot(): FullFamilySnapshot {
  return {
    schemaVersion: 2,
    watchRecordingEnabled: true,
    conflictReplacementEnabled: true,
    historyId: "history",
    revision: "1",
    family: {
      id: "family",
      babyName: "Baby",
      role: "owner",
      membershipId: "grant",
      babyBirthDate: null,
      profileVersion: "profile",
    },
    profile: initialState.profile,
    members: [
      {
        id: "owner",
        displayName: "Parent",
        email: null,
        role: "owner",
        membershipId: "grant",
        status: "active",
        endedAt: null,
      },
    ],
    entries: [],
    careRecords: [],
    feeds: [],
    invitations: [],
    ownershipTransfer: null,
  };
}
const state = () => ({ ...emptyPilotState(), snapshot: snapshot() });
test("Swift wire fixtures satisfy the phone domain contract, including empty notes and bottle placeholder volume", () => {
  const nappy = parseWatchCommand(
    fs.readFileSync(
      path.join(process.cwd(), "watch/Fixtures/command-v1.json"),
      "utf8",
    ),
  );
  const feed = parseWatchCommand(
    fs.readFileSync(
      path.join(process.cwd(), "watch/Fixtures/feed-start-v1.json"),
      "utf8",
    ),
  );
  assert.equal(nappy.entry?.note, "");
  assert.equal(feed.entry?.feedRunning, true);
  assert.equal(feed.entry?.amount, 0);
  assert.equal(feed.entry?.note, "");
  assert.ok(feed.bridgeId);
});
test("Watch protocol restricts the record surface and preserves imported timer identities", () => {
  assert.equal(parseWatchCommand(JSON.stringify(command())).recordId, recordId);
  assert.equal(
    parseWatchCommand(
      JSON.stringify(
        command({
          recordId: "imported-timer",
          entry: { ...entry, id: "imported-timer" },
        }),
      ),
    ).recordId,
    "imported-timer",
  );
  for (const overrides of [
    { schemaVersion: 2 },
    { generation: 0 },
    { commandId: "not-uuid" },
    { entry: { ...entry, type: "milestone", title: "no" } },
    { entry: { ...entry, note: "private note" } },
  ])
    assert.throws(() =>
      parseWatchCommand(JSON.stringify({ ...command(), ...overrides })),
    );
});
test("Watch conflict resolution commands require an immutable source and reviewed version", () => {
  const valid = command({
    commandId: "44444444-4444-4444-8444-444444444444",
    kind: "resolve-conflict",
    entry: undefined,
    conflictOperationId: stopId,
    resolution: "replace",
    baseVersion: "reviewed-version",
  });
  assert.equal(parseWatchCommand(JSON.stringify(valid)).resolution, "replace");
  for (const invalid of [
    { ...valid, conflictOperationId: undefined },
    { ...valid, conflictOperationId: valid.commandId },
    { ...valid, resolution: "overwrite" },
    { ...valid, baseVersion: undefined },
    { ...valid, entry },
    {
      ...valid,
      resolution: "discard",
      baseVersion: "discard-must-not-adopt-a-version",
    },
  ])
    assert.throws(
      () => parseWatchCommand(JSON.stringify(invalid)),
      /invalid_watch_command/,
    );
});
test("personal ingestion commits a dedup receipt with exactly one record and rejects ID reuse", () => {
  const first = applyPersonalWatchCommand(initialState, {}, command(), now);
  const replay = applyPersonalWatchCommand(
    first.state,
    first.ledger,
    command(),
    now,
  );
  assert.equal(replay.state.entries.length, 1);
  assert.equal(replay.receipt.status, "saved");
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        first.state,
        first.ledger,
        command({ entry: { ...entry, start: new Date(now).toISOString() } }),
        now,
      ),
    /operation_reused/,
  );
});
test("Watch live sleep obeys exact cancellation boundary and captured stop time", () => {
  for (const duration of [59999, 60000]) {
    const first = applyPersonalWatchCommand(initialState, {}, command(), now);
    const stoppedAt = new Date(Date.parse(start) + duration).toISOString();
    const stopped = applyPersonalWatchCommand(
      first.state,
      first.ledger,
      command({
        commandId: stopId,
        kind: "finish-sleep",
        entry: undefined,
        stoppedAt,
        dependsOn: commandId,
      }),
      now,
    );
    assert.equal(stopped.state.entries.length, duration < 60000 ? 0 : 1);
    if (duration === 60000)
      assert.equal(stopped.state.entries[0].end, stoppedAt);
  }
});
test("Watch rejects competing timers, future timestamps, and missing dependencies", () => {
  const first = applyPersonalWatchCommand(initialState, {}, command(), now);
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        first.state,
        first.ledger,
        command({
          commandId: stopId,
          recordId: "other",
          entry: { ...entry, id: "other" },
        }),
        now,
      ),
    /running_sleep/,
  );
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        initialState,
        {},
        command({ createdAt: new Date(now + 60001).toISOString() }),
        now,
      ),
    /invalid_record_time/,
  );
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        initialState,
        {},
        command({
          commandId: stopId,
          kind: "finish-sleep",
          entry: undefined,
          stoppedAt: new Date(now).toISOString(),
          dependsOn: commandId,
        }),
        now,
      ),
    /watch_dependency_pending/,
  );
});
test("family command ID is the stable operation ID and a queued start can be stopped before receipt", () => {
  const created = enqueueFamilyWatchCommand(state(), command(), now);
  assert.equal(created.records?.[0].operation.operationId, commandId);
  assert.equal(enqueueFamilyWatchCommand(created, command(), now), created);
  const stopped = enqueueFamilyWatchCommand(
    created,
    command({
      commandId: stopId,
      kind: "finish-sleep",
      entry: undefined,
      stoppedAt: new Date(now).toISOString(),
      dependsOn: commandId,
    }),
    now,
  );
  assert.equal(stopped.records?.[0].sleepFollowUp?.operationId, stopId);
  assert.equal(stopped.records?.[0].operation.entry?.end, undefined);
  assert.equal(
    projectedFullState(stopped)?.entries[0].end,
    new Date(now).toISOString(),
  );
  assert.equal(familyWatchReceipts(stopped)[1].status, "pending");
});
test("server receipt updates durable Watch status, and late stop adopts only the unchanged own start", () => {
  const created = enqueueFamilyWatchCommand(state(), command(), now);
  const accepted = acceptRecordReceipt(created, commandId, {
    operationId: commandId,
    historyId: "history",
    revision: "2",
  });
  assert.equal(familyWatchReceipts(accepted)[0].status, "shared");
  const incoming = {
    ...snapshot(),
    revision: "2",
    entries: [
      { entry, version: "v1", recordedBy: "owner", lastEditedBy: "owner" },
    ],
  };
  const refreshed = applyFullSnapshot(accepted, incoming);
  const stop = command({
    commandId: stopId,
    kind: "finish-sleep",
    entry: undefined,
    stoppedAt: new Date(now).toISOString(),
    dependsOn: commandId,
  });
  const stopped = enqueueFamilyWatchCommand(refreshed, stop, now);
  assert.equal(stopped.records?.[0].operation.baseVersion, "v1");
  const edited: FullFamilySnapshot = {
    ...incoming,
    entries: [{ ...incoming.entries[0], lastEditedBy: "other" }],
  };
  assert.throws(
    () =>
      enqueueFamilyWatchCommand({ ...refreshed, snapshot: edited }, stop, now),
    /record_changed/,
  );
});
test("dismissed family failures retain idempotency but no longer ask Watch to review", () => {
  const created = enqueueFamilyWatchCommand(state(), command(), now);
  const failed = reconcileWatchReceipts({
    ...created,
    records: created.records!.map((q) => ({
      ...q,
      status: "failed",
      error: "record_changed",
    })),
  });
  assert.equal(
    familyWatchReceipts({ ...failed, records: [] })[0].status,
    "rejected",
  );
  assert.equal(familyWatchReceipts(failed)[0].resolved, undefined);
  const discarded = reconcileWatchReceipts(
    discardRecordConflict(failed, commandId),
  );
  assert.equal(familyWatchReceipts(discarded)[0].resolved, true);
  assert.equal(familyWatchReceipts(discarded)[0].conflict, undefined);
  assert.equal(
    enqueueFamilyWatchCommand(discarded, command(), now),
    discarded,
    "Duplicate delivery cannot recreate a discarded record",
  );
  assert.equal(
    familyWatchReceipts(created)[0].resolved,
    undefined,
    "A genuinely pending operation must remain pending",
  );
  assert.equal(revokeCache(failed).watchLedger, undefined);
});
test("Watch shows authoritative conflict details and queues replace or discard resolution", () => {
  const activeSnapshot = snapshot();
  activeSnapshot.entries = [
    {
      entry,
      version: "active-version",
      recordedBy: "owner",
      lastEditedBy: "owner",
    },
  ];
  const stop = command({
    commandId: stopId,
    kind: "finish-sleep",
    entry: undefined,
    stoppedAt: new Date(now).toISOString(),
    baseVersion: "active-version",
    expectedEntry: entry,
  });
  const pending = enqueueFamilyWatchCommand(
    { ...emptyPilotState(), snapshot: activeSnapshot },
    stop,
    now,
  );
  const currentEnd = new Date(now - 30_000).toISOString();
  const currentSnapshot: FullFamilySnapshot = {
    ...activeSnapshot,
    revision: "2",
    members: [
      ...activeSnapshot.members,
      {
        id: "other",
        displayName: "Other Parent",
        email: null,
        role: "caregiver",
        membershipId: "other-grant",
        status: "active",
        endedAt: null,
      },
    ],
    entries: [
      {
        entry: { ...entry, end: currentEnd },
        version: "current-version",
        recordedBy: "owner",
        lastEditedBy: "other",
        endedBy: "other",
      },
    ],
  };
  const staleConflict = reconcileWatchReceipts({
    ...pending,
    records: pending.records!.map((item) => ({
      ...item,
      status: "failed" as const,
      error: "timer_already_finished",
      serverConflict: true,
    })),
  });
  assert.equal(familyWatchReceipts(staleConflict)[0].conflict, undefined);
  const conflicted = reconcileWatchReceipts({
    ...staleConflict,
    snapshot: currentSnapshot,
  });
  const rejected = familyWatchReceipts(conflicted)[0];
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.conflict?.currentEditedBy, "Other Parent");
  assert.equal(rejected.conflict?.currentEntry.end, currentEnd);
  assert.equal(rejected.conflict?.proposedEntry.end, stop.stoppedAt);
  assert.equal(rejected.conflict?.canReplace, true);

  // Pausing new Watch recording must not strand an already issued conflict.
  currentSnapshot.watchRecordingEnabled = false;

  const replace = command({
    commandId: "44444444-4444-4444-8444-444444444444",
    kind: "resolve-conflict",
    entry: undefined,
    resolution: "replace",
    conflictOperationId: stopId,
    baseVersion: "current-version",
  });
  const replacing = enqueueFamilyWatchCommand(conflicted, replace, now);
  assert.equal(replacing.records![0].operation.operationId, replace.commandId);
  assert.equal(replacing.records![0].operation.replacesOperationId, stopId);
  assert.equal(recordsForSend(replacing, replacing).length, 1);
  assert.equal(
    familyWatchReceipts(replacing).find(
      (receipt) => receipt.commandId === replace.commandId,
    )?.status,
    "pending",
  );

  const discard = command({
    commandId: "55555555-5555-4555-8555-555555555555",
    kind: "resolve-conflict",
    entry: undefined,
    resolution: "discard",
    conflictOperationId: stopId,
    baseVersion: undefined,
  });
  const discarded = enqueueFamilyWatchCommand(conflicted, discard, now);
  assert.equal(discarded.records?.length, 0);
  assert.equal(
    familyWatchReceipts(discarded).find(
      (receipt) => receipt.commandId === stopId,
    )?.resolved,
    true,
  );
  assert.equal(
    familyWatchReceipts(replacing).find(
      (receipt) => receipt.commandId === stopId,
    )?.resolved,
    true,
  );
  const deleted = {
    ...conflicted,
    snapshot: { ...currentSnapshot, entries: [] },
  };
  const deletedReceipt = familyWatchReceipts(deleted).find(
    (receipt) => receipt.commandId === stopId,
  );
  assert.equal(deletedReceipt?.resolved, true);
  assert.equal(deletedReceipt?.conflict, undefined);
  assert.equal(
    deleted.records?.length,
    1,
    "Only dismiss the Watch notice, never delete the phone's failed intent",
  );
  assert.equal(
    familyWatchReceipts(discarded).find(
      (receipt) => receipt.commandId === discard.commandId,
    )?.status,
    "shared",
  );
});
test("bottle completion requires actual volume while breastfeeding keeps no estimate", () => {
  for (const feedKind of ["formula", "breast-left"] as const) {
    const feed: Entry = {
      ...entry,
      type: "feed",
      feedKind,
      feedRunning: true,
      ...(feedKind === "formula" ? { amount: 120 } : {}),
    };
    const first = applyPersonalWatchCommand(
      initialState,
      {},
      command({ entry: feed }),
      now,
    );
    const stop = command({
      commandId: stopId,
      kind: "finish-feed",
      entry: undefined,
      stoppedAt: new Date(now).toISOString(),
      amount: feedKind === "formula" ? 85 : undefined,
      dependsOn: commandId,
    });
    const result = applyPersonalWatchCommand(
      first.state,
      first.ledger,
      stop,
      now,
    );
    assert.equal(
      result.state.entries[0].amount,
      feedKind === "formula" ? 85 : undefined,
    );
    assert.equal(result.state.entries[0].feedRunning, undefined);
  }
});

const liveFeed: Entry = {
  id: recordId,
  type: "feed",
  start,
  feedRunning: true,
  feedKind: "formula",
  amount: 0,
  note: "",
};
const discardVersion = (entry: Entry) =>
  `sha256:${createHash("sha256").update(watchDiscardSource(entry)).digest("hex")}`;
function discardCommand(overrides: Partial<WatchCommand> = {}): WatchCommand {
  return command({
    commandId: stopId,
    kind: "discard-feed",
    entry: undefined,
    expectedEntry: { ...liveFeed, note: "" },
    baseVersion: "v1",
    ...overrides,
  });
}

test("Watch discard wire requires an active redacted feed and one immutable version or start dependency", () => {
  assert.equal(
    parseWatchCommand(JSON.stringify(discardCommand())).kind,
    "discard-feed",
  );
  assert.equal(
    parseWatchCommand(
      JSON.stringify(
        discardCommand({
          baseVersion: undefined,
          dependsOn: commandId,
        }),
      ),
    ).dependsOn,
    commandId,
  );
  assert.equal(
    parseWatchCommand(
      JSON.stringify(
        discardCommand({
          expectedEntry: {
            ...liveFeed,
            feedKind: "breast-left",
            amount: undefined,
          },
        }),
      ),
    ).expectedEntry?.amount,
    undefined,
    "Discarding direct feeding needs no invented milk volume",
  );
  for (const change of [
    { stoppedAt: new Date(now).toISOString() },
    { amount: 0 },
    { entry: liveFeed },
    { expectedEntry: undefined },
    { expectedEntry: { ...liveFeed, id: "another" } },
    {
      expectedEntry: {
        ...liveFeed,
        end: new Date(now).toISOString(),
        feedRunning: undefined,
      },
    },
    { expectedEntry: entry },
    { expectedEntry: { ...liveFeed, note: "private" } },
    { baseVersion: undefined },
    { baseVersion: "" },
    { dependsOn: commandId },
    { baseVersion: undefined, dependsOn: stopId },
  ])
    assert.throws(
      () => parseWatchCommand(JSON.stringify(discardCommand(change))),
      /invalid_watch_command/,
      JSON.stringify(change),
    );
  for (const raw of [
    null,
    {},
    { ...discardCommand(), baseVersion: null },
    { ...discardCommand(), expectedEntry: null },
    { ...discardCommand(), expectedEntry: { ...liveFeed, canDiscard: true } },
  ])
    assert.throws(
      () => parseWatchCommand(JSON.stringify(raw)),
      "Missing/foreign wire fields cannot enter the record domain",
    );
});

test("personal Watch discard uses a full private-note digest while its command stays redacted", () => {
  const feed = { ...liveFeed, amount: 137.5, note: "private original note" };
  const reordered = {
    note: feed.note,
    amount: 137.5,
    feedKind: "formula",
    feedRunning: true,
    start,
    type: "feed",
    id: recordId,
  } as Entry;
  assert.equal(watchDiscardSource(feed), watchDiscardSource(reordered));
  const another: Entry = { ...entry, id: "unrelated" };
  const current = { ...initialState, entries: [feed, another] };
  const originalBytes = JSON.stringify(current);
  const version = discardVersion(feed);
  const discard = discardCommand({
    expectedEntry: { ...feed, note: "" },
    baseVersion: version,
  });
  const result = applyPersonalWatchCommand(current, {}, discard, now, version);
  assert.deepEqual(result.state.entries, [another]);
  assert.equal(result.receipt.status, "saved");
  assert.equal(
    JSON.stringify(current),
    originalBytes,
    "No mutation before durable caller commit",
  );
  assert.doesNotMatch(
    result.ledger[stopId].fingerprint,
    /private original note/,
  );
  assert.equal(
    validateWatchLedger(result.ledger)?.[stopId].receipt.status,
    "saved",
  );
  const replay = applyPersonalWatchCommand(
    result.state,
    result.ledger,
    discard,
    now,
  );
  assert.equal(replay.state, result.state);
  assert.equal(replay.receipt, result.receipt);
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        result.state,
        result.ledger,
        { ...discard, baseVersion: "sha256:different" },
        now,
      ),
    /operation_reused/,
  );
});

test("personal Watch discard rejects note-only edits, changed, completed, missing and unguarded timers", () => {
  const feed = { ...liveFeed, note: "private original note" };
  const discard = discardCommand({ baseVersion: discardVersion(feed) });
  for (const changed of [
    { ...feed, note: "new private note" },
    { ...feed, amount: 5 },
    { ...feed, feedKind: "expressed" },
    { ...feed, start: new Date(now - 1000).toISOString() },
    { ...feed, feedRunning: undefined, end: new Date(now).toISOString() },
  ] as Entry[]) {
    const state = { ...initialState, entries: [changed] };
    assert.throws(
      () =>
        applyPersonalWatchCommand(
          state,
          {},
          discard,
          now,
          discardVersion(changed),
        ),
      /record_changed/,
    );
    assert.deepEqual(state.entries, [changed]);
  }
  assert.throws(
    () => applyPersonalWatchCommand(initialState, {}, discard, now),
    /record_changed/,
  );
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        { ...initialState, entries: [feed] },
        {},
        discard,
        now,
      ),
    /record_changed/,
  );
});

test("personal Watch discard accepts only its exact unchanged same-workspace offline start", () => {
  const startCommand = command({ entry: liveFeed });
  const created = applyPersonalWatchCommand(
    initialState,
    {},
    startCommand,
    now,
  );
  const discard = discardCommand({
    baseVersion: undefined,
    dependsOn: commandId,
  });
  const result = applyPersonalWatchCommand(
    created.state,
    created.ledger,
    discard,
    now,
  );
  assert.deepEqual(result.state.entries, []);
  assert.equal(
    result.ledger[commandId].fingerprint,
    created.ledger[commandId].fingerprint,
  );
  assert.equal(result.ledger[stopId].receipt.status, "saved");
  assert.throws(
    () => applyPersonalWatchCommand(created.state, {}, discard, now),
    /watch_dependency_pending/,
  );
  assert.throws(
    () => applyPersonalWatchCommand(initialState, created.ledger, discard, now),
    /record_changed/,
    "An acknowledged start removed on phone is stale, not an undelivered dependency",
  );
  for (const change of [
    { workspaceKey: "other" },
    { generation: 2 },
    { bridgeId: "22222222-2222-4222-8222-222222222222" },
  ])
    assert.throws(
      () =>
        applyPersonalWatchCommand(
          created.state,
          created.ledger,
          { ...discard, ...change },
          now,
        ),
      /record_changed/,
    );
  assert.throws(
    () =>
      applyPersonalWatchCommand(
        {
          ...created.state,
          entries: [{ ...liveFeed, note: "edited after start" }],
        },
        created.ledger,
        discard,
        now,
      ),
    /record_changed/,
  );
  for (const status of ["pending", "rejected"] as const) {
    const ledger = {
      ...created.ledger,
      [commandId]: {
        ...created.ledger[commandId],
        receipt: { ...created.receipt, status },
      },
    };
    assert.throws(
      () => applyPersonalWatchCommand(created.state, ledger, discard, now),
      status === "pending"
        ? /watch_dependency_pending/
        : /watch_dependency_rejected/,
    );
    assert.throws(
      () => applyPersonalWatchCommand(initialState, ledger, discard, now),
      status === "pending"
        ? /watch_dependency_pending/
        : /watch_dependency_rejected/,
      "A missing target cannot turn a terminal rejected start into an endless pending dependency",
    );
  }
});

test("family Watch discard preserves queued start bytes through restart, late acknowledgement and delete receipt", () => {
  const created = enqueueFamilyWatchCommand(
    state(),
    command({ entry: liveFeed }),
    now,
  );
  const bytes = JSON.stringify(created.records![0].operation);
  const discard = discardCommand({
    baseVersion: undefined,
    dependsOn: commandId,
  });
  const canceled = enqueueFamilyWatchCommand(created, discard, now);
  assert.equal(JSON.stringify(canceled.records![0].operation), bytes);
  assert.equal(canceled.records![0].discardFollowUp?.operationId, stopId);
  assert.deepEqual(projectedFullState(canceled)?.entries, []);
  assert.equal(enqueueFamilyWatchCommand(canceled, discard, now), canceled);
  const restarted = parseStoredPilot(JSON.stringify(canceled));
  assert.equal(restarted.records![0].discardFollowUp?.operationId, stopId);
  assert.equal(
    familyWatchReceipts(restarted).find((r) => r.commandId === stopId)?.status,
    "pending",
  );
  const accepted = acceptRecordReceipt(restarted, commandId, {
    operationId: commandId,
    historyId: "history",
    revision: "2",
  });
  assert.equal(
    familyWatchReceipts(accepted).find((r) => r.commandId === stopId)?.status,
    "pending",
  );
  const promoted = applyFullSnapshot(accepted, {
    ...snapshot(),
    revision: "2",
    entries: [
      {
        entry: liveFeed,
        recordedBy: "owner",
        lastEditedBy: "owner",
        version: "created-v1",
      },
    ],
  });
  assert.deepEqual(promoted.records![0].operation, {
    operationId: stopId,
    recordId,
    collection: "entry",
    kind: "delete",
    baseVersion: "created-v1",
    membershipId: "grant",
    historyId: "history",
  });
  assert.equal(
    recordsForSend(promoted, promoted)[0].operation.operationId,
    stopId,
  );
  const deleted = acceptRecordReceipt(promoted, stopId, {
    operationId: stopId,
    historyId: "history",
    revision: "3",
  });
  const reconciled = applyFullSnapshot(deleted, {
    ...snapshot(),
    revision: "3",
  });
  assert.equal(
    familyWatchReceipts(reconciled).find((r) => r.commandId === stopId)?.status,
    "shared",
  );
  assert.deepEqual(projectedFullState(reconciled)?.entries, []);
  assert.equal(enqueueFamilyWatchCommand(reconciled, discard, now), reconciled);
});

test("family Watch discard rejects dependent start failures without reporting delete success", () => {
  const created = enqueueFamilyWatchCommand(
    state(),
    command({ entry: liveFeed }),
    now,
  );
  const discard = discardCommand({
    baseVersion: undefined,
    dependsOn: commandId,
  });
  const canceled = enqueueFamilyWatchCommand(created, discard, now);
  const failed = {
    ...canceled,
    records: canceled.records!.map((item) => ({
      ...item,
      status: "failed" as const,
      error: "record_changed",
    })),
  };
  const receipt = familyWatchReceipts(failed).find(
    (r) => r.commandId === stopId,
  )!;
  assert.equal(receipt.status, "rejected");
  assert.equal(receipt.error, "record_changed");
  assert.equal(receipt.conflict, undefined);
  const startFailed = {
    ...created,
    records: created.records!.map((item) => ({
      ...item,
      status: "failed" as const,
      error: "record_forbidden",
    })),
  };
  assert.throws(
    () => enqueueFamilyWatchCommand(startFailed, discard, now),
    /watch_dependency_rejected/,
  );
  assert.equal(startFailed.watchLedger?.[stopId], undefined);
});

test("family Watch discard uses exact published version and author permission while caregivers can finish others timers", () => {
  const feed = { ...liveFeed, note: "private original note" };
  const familySnapshot: FullFamilySnapshot = {
    ...snapshot(),
    crossMemberTimerCompletionEnabled: true,
    entries: [
      {
        entry: feed,
        recordedBy: "other",
        lastEditedBy: "other",
        version: "v1",
      },
    ],
  };
  const owner = { ...emptyPilotState(), snapshot: familySnapshot };
  const discard = discardCommand();
  const canceled = enqueueFamilyWatchCommand(owner, discard, now);
  assert.equal(canceled.records![0].operation.kind, "delete");
  assert.equal(canceled.records![0].operation.baseVersion, "v1");
  assert.equal(canceled.records![0].operation.entry, undefined);
  assert.doesNotMatch(
    canceled.watchLedger![stopId].fingerprint,
    /private original note/,
  );
  const caregiver = {
    ...owner,
    snapshot: {
      ...familySnapshot,
      family: { ...familySnapshot.family, role: "caregiver" as const },
    },
  };
  assert.throws(
    () => enqueueFamilyWatchCommand(caregiver, discard, now),
    /record_forbidden/,
  );
  const finished = enqueueFamilyWatchCommand(
    caregiver,
    command({
      commandId: stopId,
      kind: "finish-feed",
      entry: undefined,
      expectedEntry: liveFeed,
      amount: 135,
      stoppedAt: new Date(now).toISOString(),
      baseVersion: "v1",
    }),
    now,
  );
  assert.equal(finished.records![0].operation.kind, "update");
  assert.equal(finished.records![0].operation.entry?.amount, 135);
  assert.equal(finished.records![0].operation.entry?.note, feed.note);
  for (const changed of [
    {
      ...familySnapshot.entries[0],
      version: "v2",
      entry: { ...feed, note: "updated private note" },
    },
    {
      ...familySnapshot.entries[0],
      entry: {
        ...feed,
        end: new Date(now).toISOString(),
        feedRunning: undefined,
      },
    },
  ])
    assert.throws(
      () =>
        enqueueFamilyWatchCommand(
          {
            ...owner,
            snapshot: {
              ...familySnapshot,
              entries: [changed],
            } as FullFamilySnapshot,
          },
          discard,
          now,
        ),
      /record_changed/,
    );
  assert.throws(
    () =>
      enqueueFamilyWatchCommand(
        {
          ...owner,
          snapshot: { ...familySnapshot, entries: [] } as FullFamilySnapshot,
        },
        discard,
        now,
      ),
    /record_changed/,
  );
});

test("family Watch discard adopts a late own-start version only when the exact start survived", () => {
  const created = enqueueFamilyWatchCommand(
    state(),
    command({ entry: liveFeed }),
    now,
  );
  const accepted = acceptRecordReceipt(created, commandId, {
    operationId: commandId,
    historyId: "history",
    revision: "2",
  });
  const incoming = {
    ...snapshot(),
    revision: "2",
    entries: [
      {
        entry: liveFeed,
        recordedBy: "owner",
        lastEditedBy: "owner",
        version: "v1",
      },
    ],
  };
  const refreshed = applyFullSnapshot(accepted, incoming);
  const discard = discardCommand({
    baseVersion: undefined,
    dependsOn: commandId,
  });
  assert.throws(
    () =>
      enqueueFamilyWatchCommand(
        {
          ...refreshed,
          snapshot: { ...incoming, entries: [] } as FullFamilySnapshot,
        },
        discard,
        now,
      ),
    /record_changed/,
  );
  assert.equal(
    enqueueFamilyWatchCommand(refreshed, discard, now).records![0].operation
      .baseVersion,
    "v1",
  );
  assert.throws(
    () =>
      enqueueFamilyWatchCommand(
        {
          ...refreshed,
          snapshot: {
            ...incoming,
            entries: [
              {
                ...incoming.entries[0],
                entry: { ...liveFeed, note: "changed" },
              },
            ],
          } as FullFamilySnapshot,
        },
        discard,
        now,
      ),
    /record_changed/,
  );
  assert.throws(
    () =>
      enqueueFamilyWatchCommand(
        refreshed,
        { ...discard, workspaceKey: "another-workspace" },
        now,
      ),
    /record_changed/,
  );
});
