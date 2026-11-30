import test from "node:test";
import assert from "node:assert/strict";
import type { Entry } from "./domain";
import type { FullFamilySnapshot } from "./family/contracts";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  canControlFeed,
  canDiscardFeed,
  canReplaceRecordConflict,
  discardRecordConflict,
  enqueueFeedDiscard,
  enqueueFeedFinish,
  enqueueRecord,
  projectedFullState,
  recordsForSend,
  replaceRecordConflict,
} from "./family/fullState";
import {
  emptyPilotState,
  parseStoredPilot,
  revokeCache,
  type PilotState,
} from "./family/pilotState";

const liveFeed: Entry = {
  id: "running-feed",
  type: "feed",
  start: "2026-09-01T01:00:00.000Z",
  feedKind: "formula",
  feedRunning: true,
  amount: 120,
  note: "unchanged start",
};
function snapshot(published = false): FullFamilySnapshot {
  return {
    schemaVersion: 2,
    historyId: "history",
    revision: "1",
    crossMemberTimerCompletionEnabled: true,
    conflictReplacementEnabled: true,
    family: {
      id: "family",
      membershipId: "grant",
      role: "owner",
      babyName: "Baby",
      babyBirthDate: "2026-08-01",
      profileVersion: "profile-version",
    },
    profile: { name: "Baby", birthDate: "2026-08-01", sex: "female" },
    members: [
      {
        id: "parent",
        membershipId: "grant",
        displayName: "Parent",
        email: "parent@example.invalid",
        role: "owner",
        status: "active",
        endedAt: null,
      },
    ],
    invitations: [],
    feeds: [],
    ownershipTransfer: null,
    careRecords: [],
    entries: published
      ? [
          {
            entry: { ...liveFeed },
            version: "feed-v1",
            recordedBy: "parent",
            lastEditedBy: "parent",
          },
        ]
      : [],
  };
}
function pending(kind: "create" | "update" = "create"): PilotState {
  return enqueueRecord(
    applyFullSnapshot(emptyPilotState(), snapshot(kind === "update")),
    {
      operationId: "start",
      collection: "entry",
      recordId: liveFeed.id,
      membershipId: "grant",
      historyId: "history",
      kind,
      ...(kind === "update" ? { baseVersion: "feed-v1" } : {}),
      entry: {
        ...liveFeed,
        ...(kind === "update" ? { note: "updated start" } : {}),
      },
    },
  );
}
function accepted(state: PilotState): PilotState {
  return acceptRecordReceipt(state, "start", {
    operationId: "start",
    historyId: "history",
    revision: "2",
  });
}
function committed(state: PilotState): FullFamilySnapshot {
  return {
    ...snapshot(),
    revision: "2",
    entries: [
      {
        entry: { ...state.records![0].operation.entry! },
        version: "confirmed-start-v2",
        recordedBy: "parent",
        lastEditedBy: "parent",
      },
    ],
  };
}

test("feed discard keeps pending and accepted starts immutable across cold restart", () => {
  for (const kind of ["create", "update"] as const) {
    for (const status of ["pending", "accepted"] as const) {
      const original = pending(kind);
      const state = status === "accepted" ? accepted(original) : original;
      const bytes = JSON.stringify(state.records![0].operation);
      assert.equal(canDiscardFeed(state, liveFeed.id), true);
      const discarded = enqueueFeedDiscard(state, liveFeed.id, "discard");
      const restarted = parseStoredPilot(JSON.stringify(discarded));
      assert.equal(JSON.stringify(restarted.records![0].operation), bytes);
      assert.equal(restarted.records![0].status, status);
      assert.deepEqual(restarted.records![0].discardFollowUp, {
        operationId: "discard",
      });
      assert.equal(projectedFullState(restarted)!.entries.length, 0);
      assert.equal(canDiscardFeed(restarted, liveFeed.id), false);
      assert.equal(canControlFeed(restarted, liveFeed.id), false);
      assert.equal(
        recordsForSend(restarted, restarted).length,
        status === "pending" ? 1 : 0,
      );
      if (status === "pending")
        assert.equal(
          JSON.stringify(recordsForSend(restarted, restarted)[0].operation),
          bytes,
        );
    }
  }
});

test("feed discard promotes only the exact acknowledged start into a stable versioned delete", () => {
  const start = pending();
  const discarded = enqueueFeedDiscard(start, liveFeed.id, "discard");
  const beforeReceipt = applyFullSnapshot(discarded, committed(start));
  assert.equal(beforeReceipt.records![0].operation.operationId, "start");
  assert.equal(beforeReceipt.records![0].status, "pending");
  const acknowledged = accepted(discarded);
  assert.equal(applyFullSnapshot(acknowledged, snapshot()), acknowledged);
  assert.equal(recordsForSend(acknowledged, acknowledged).length, 0);
  const promoted = applyFullSnapshot(acknowledged, committed(start));
  assert.deepEqual(promoted.records, [
    {
      origin: start.records![0].origin,
      status: "pending",
      operation: {
        operationId: "discard",
        recordId: liveFeed.id,
        collection: "entry",
        kind: "delete",
        baseVersion: "confirmed-start-v2",
        membershipId: "grant",
        historyId: "history",
      },
    },
  ]);
  assert.equal(recordsForSend(promoted, promoted)[0].operation.kind, "delete");
  assert.equal(
    recordsForSend(acknowledged, promoted).length,
    0,
    "delete must be durably saved before sending",
  );
  const deleteAccepted = acceptRecordReceipt(promoted, "discard", {
    operationId: "discard",
    historyId: "history",
    revision: "3",
  });
  assert.equal(
    deleteAccepted.records![0].status,
    "accepted",
    "receipt still awaits authoritative removal",
  );
  const removed = applyFullSnapshot(deleteAccepted, {
    ...snapshot(),
    revision: "3",
  });
  assert.equal(removed.records!.length, 0);
  assert.equal(projectedFullState(removed)!.entries.length, 0);
});

test("published feed discard uses captured version and strict owner or original-author authorization", () => {
  for (const [role, author, allowed] of [
    ["owner", "other", true],
    ["caregiver", "parent", true],
    ["caregiver", "other", false],
  ] as const) {
    const source = snapshot(true);
    source.family.role = role;
    source.members[0].role = role;
    source.entries[0].recordedBy = author;
    source.entries[0].lastEditedBy = author;
    const state = applyFullSnapshot(emptyPilotState(), source);
    assert.equal(
      canControlFeed(state, liveFeed.id),
      true,
      "completion is a separate capability",
    );
    assert.equal(canDiscardFeed(state, liveFeed.id), allowed);
    if (!allowed) {
      assert.throws(
        () =>
          enqueueFeedDiscard(
            state,
            liveFeed.id,
            "discard",
            "feed-v1",
            liveFeed,
          ),
        /record_forbidden/,
      );
      assert.equal(state.records!.length, 0);
    } else {
      const discarded = enqueueFeedDiscard(
        state,
        liveFeed.id,
        "discard",
        "feed-v1",
        liveFeed,
      );
      assert.equal(discarded.records![0].operation.kind, "delete");
      assert.equal(discarded.records![0].operation.baseVersion, "feed-v1");
      assert.equal(discarded.records![0].operation.entry, undefined);
      assert.equal(discarded.records![0].timerCompletion, undefined);
      assert.equal(discarded.records![0].operation.timerCompletion, undefined);
    }
  }
});

test("feed discard rejects missing completed changed or stale captured records", () => {
  for (const change of [
    "missing",
    "completed",
    "wrong-kind",
    "version",
    "content",
    "unknown-version",
  ] as const) {
    const source = snapshot(true);
    if (change === "missing") source.entries = [];
    if (change === "completed")
      source.entries[0].entry = {
        ...liveFeed,
        feedRunning: undefined,
        end: "2026-09-01T01:05:00.000Z",
      };
    if (change === "wrong-kind")
      source.entries[0].entry = {
        id: liveFeed.id,
        type: "sleep",
        start: liveFeed.start,
        note: "",
      };
    if (change === "content") source.entries[0].entry.note = "changed";
    if (change === "unknown-version") source.entries[0].lastEditedBy = "other";
    const state = applyFullSnapshot(emptyPilotState(), source);
    assert.throws(
      () =>
        enqueueFeedDiscard(
          state,
          liveFeed.id,
          "discard",
          change === "unknown-version"
            ? undefined
            : change === "version"
              ? "stale"
              : "feed-v1",
          liveFeed,
        ),
      /record_changed/,
      change,
    );
    assert.equal(state.records!.length, 0);
  }
});

test("feed discard never rebases over changed deleted completed or reassigned acknowledged starts", () => {
  for (const change of [
    "edit",
    "delete",
    "complete",
    "editor",
    "author",
  ] as const) {
    const start = pending();
    const queued = accepted(enqueueFeedDiscard(start, liveFeed.id, "discard"));
    const remote = committed(start);
    if (change === "edit") remote.entries[0].entry.amount = 90;
    if (change === "delete") remote.entries = [];
    if (change === "complete")
      remote.entries[0].entry = {
        ...liveFeed,
        feedRunning: undefined,
        end: "2026-09-01T01:05:00.000Z",
      };
    if (change === "editor") remote.entries[0].lastEditedBy = "other";
    if (change === "author") {
      remote.family.role = "caregiver";
      remote.members[0].role = "caregiver";
      remote.entries[0].recordedBy = "other";
    }
    const reconciled = applyFullSnapshot(queued, remote);
    assert.equal(reconciled.records![0].status, "failed", change);
    assert.equal(
      reconciled.records![0].error,
      change === "author" ? "record_forbidden" : "record_changed",
    );
    assert.equal(reconciled.records![0].operation.operationId, "start");
    assert.equal(recordsForSend(reconciled, reconciled).length, 0);
    assert.deepEqual(
      projectedFullState(reconciled)!.entries,
      JSON.parse(JSON.stringify(remote.entries.map((r) => r.entry))),
    );
  }
});

test("feed discard locks duplicate discard finish and edit actions without losing start bytes", () => {
  const start = pending();
  const discarded = enqueueFeedDiscard(start, liveFeed.id, "discard");
  assert.throws(
    () => enqueueFeedDiscard(discarded, liveFeed.id, "again"),
    /record_pending/,
  );
  assert.throws(
    () =>
      enqueueFeedFinish(
        discarded,
        liveFeed.id,
        "2026-09-01T01:05:00.000Z",
        90,
        "finish",
      ),
    /record_pending/,
  );
  assert.throws(
    () =>
      enqueueRecord(discarded, {
        ...start.records![0].operation,
        operationId: "edit",
      }),
    /record_pending/,
  );
  const finished = enqueueFeedFinish(
    start,
    liveFeed.id,
    "2026-09-01T01:05:00.000Z",
    90,
    "finish",
  );
  assert.throws(
    () => enqueueFeedDiscard(finished, liveFeed.id, "discard"),
    /record_pending/,
  );
  assert.deepEqual(
    discarded.records![0].operation,
    start.records![0].operation,
  );
});

test("feed discard operation IDs are unique across starts follow-ups and unrelated records", () => {
  const start = pending();
  for (const id of ["", "start"])
    assert.throws(
      () => enqueueFeedDiscard(start, liveFeed.id, id),
      /invalid_operation/,
    );
  const discarded = enqueueFeedDiscard(start, liveFeed.id, "reserved-discard");
  const otherEntry: Entry = {
    id: "other",
    type: "sleep",
    start: liveFeed.start,
    note: "",
  };
  assert.throws(
    () =>
      enqueueRecord(discarded, {
        ...start.records![0].operation,
        operationId: "reserved-discard",
        recordId: otherEntry.id,
        entry: otherEntry,
      }),
    /invalid_operation/,
  );
  const withSleep = enqueueRecord(discarded, {
    ...start.records![0].operation,
    operationId: "sleep-start",
    recordId: otherEntry.id,
    entry: otherEntry,
  });
  assert.equal(withSleep.records!.length, 2);
  const withOtherFeed = {
    ...start,
    records: [
      ...start.records!,
      {
        ...start.records![0],
        operation: {
          ...start.records![0].operation,
          operationId: "other-start",
          recordId: "other-feed",
          entry: { ...liveFeed, id: "other-feed" },
        },
        feedFollowUp: {
          operationId: "reserved-finish",
          stoppedAt: "2026-09-01T01:05:00.000Z",
          amount: 90,
        },
      },
    ],
  };
  assert.throws(
    () => enqueueFeedDiscard(withOtherFeed, liveFeed.id, "reserved-finish"),
    /invalid_operation/,
  );
});

test("stored feed discard rejects malformed mixed inactive and colliding follow-ups", () => {
  const valid = enqueueFeedDiscard(pending(), liveFeed.id, "discard");
  const mutations: ((s: PilotState) => void)[] = [
    (s) => {
      s.records![0].discardFollowUp = null as never;
    },
    (s) => {
      s.records![0].discardFollowUp!.operationId = "";
    },
    (s) => {
      s.records![0].discardFollowUp!.operationId = "start";
    },
    (s) => {
      s.records![0].operation.entry!.feedRunning = false as never;
    },
    (s) => {
      s.records![0].operation.entry!.end = "2026-09-01T01:05:00.000Z";
    },
    (s) => {
      s.records![0].operation.entry!.id = "wrong";
    },
    (s) => {
      s.records![0].operation.kind = "delete";
    },
    (s) => {
      s.records![0].operation.collection = "care";
    },
    (s) => {
      s.records![0].feedFollowUp = {
        operationId: "finish",
        stoppedAt: "2026-09-01T01:05:00.000Z",
        amount: 90,
      };
    },
    (s) => {
      s.records![0].sleepFollowUp = {
        operationId: "sleep",
        stoppedAt: "2026-09-01T01:05:00.000Z",
      };
    },
    (s) => {
      s.records![0].timerCompletion = "feed";
    },
    (s) => {
      s.records!.push({
        ...structuredClone(s.records![0]),
        operation: { ...s.records![0].operation, operationId: "other" },
      });
    },
    (s) => {
      s.records!.push({
        ...structuredClone(s.records![0]),
        discardFollowUp: undefined,
        operation: { ...s.records![0].operation, operationId: "discard" },
      });
    },
  ];
  for (const mutate of mutations) {
    const bad = structuredClone(valid);
    mutate(bad);
    assert.throws(
      () => parseStoredPilot(JSON.stringify(bad)),
      /local_data_invalid/,
    );
  }
  assert.deepEqual(
    parseStoredPilot(JSON.stringify(valid)).records,
    valid.records,
  );
});

test("failed discard-bearing start stays reviewable but cannot overwrite a remote conflict", () => {
  const start = pending("update");
  const discarded = enqueueFeedDiscard(start, liveFeed.id, "discard");
  const failed: PilotState = {
    ...discarded,
    records: discarded.records!.map((q) => ({
      ...q,
      status: "failed",
      serverConflict: true,
      error: "record_changed",
    })),
  };
  const remote = committed(start);
  remote.entries[0].entry.note = "remote winner";
  const reconciled = applyFullSnapshot(failed, remote);
  assert.equal(canReplaceRecordConflict(reconciled, "start"), false);
  assert.throws(
    () => replaceRecordConflict(reconciled, "start", "replacement"),
    /conflict_resolution_unavailable/,
  );
  assert.equal(
    projectedFullState(reconciled)!.entries[0].note,
    "remote winner",
  );
  const dismissed = discardRecordConflict(reconciled, "start");
  assert.equal(dismissed.records!.length, 0);
  assert.equal(projectedFullState(dismissed)!.entries[0].note, "remote winner");
});

test("feed discard waits for an outstanding conflict replacement to be acknowledged", () => {
  const start = pending("update");
  const failed: PilotState = {
    ...start,
    records: start.records!.map((q) => ({
      ...q,
      status: "failed",
      serverConflict: true,
      error: "record_changed",
    })),
  };
  const remote = committed(start);
  remote.entries[0].entry.note = "remote winner";
  const replaced = replaceRecordConflict(
    applyFullSnapshot(failed, remote),
    "start",
    "replacement",
  );
  assert.equal(canDiscardFeed(replaced, liveFeed.id), false);
  assert.throws(
    () => enqueueFeedDiscard(replaced, liveFeed.id, "discard"),
    /record_pending/,
  );
  assert.equal(projectedFullState(replaced)!.entries[0].note, "remote winner");
  assert.equal(replaced.records![0].operation.operationId, "replacement");
  assert.equal(replaced.records![0].discardFollowUp, undefined);
});

test("feed discard never crosses membership history revocation or lifecycle transitions", () => {
  const queued = enqueueFeedDiscard(pending(), liveFeed.id, "discard");
  const transitioning: PilotState = {
    ...queued,
    transition: {
      operationId: "leave",
      kind: "leave",
      path: "/v2/families/family/leave",
      body: {},
      userId: "parent",
      phase: "pending",
    },
  };
  assert.equal(canDiscardFeed(transitioning, liveFeed.id), false);
  assert.throws(
    () => enqueueFeedDiscard(transitioning, liveFeed.id, "again"),
    /transition_pending/,
  );
  assert.equal(recordsForSend(queued, transitioning).length, 0);
  assert.equal(projectedFullState(transitioning), null);
  for (const changed of ["membership", "history"] as const) {
    const remote = snapshot();
    remote.revision = "3";
    if (changed === "membership") {
      remote.family.membershipId = "new-grant";
      remote.members[0].membershipId = "new-grant";
    } else remote.historyId = "new-history";
    const next = applyFullSnapshot(queued, remote);
    assert.equal(next.records!.length, 0, changed);
    assert.equal(recordsForSend(queued, next).length, 0, changed);
  }
  assert.equal(revokeCache(queued).records!.length, 0);
  assert.throws(
    () =>
      acceptRecordReceipt(queued, "start", {
        operationId: "start",
        historyId: "other-history",
        revision: "2",
      }),
    /history_changed/,
  );
  assert.throws(
    () =>
      acceptRecordReceipt(queued, "start", {
        operationId: "other-start",
        historyId: "history",
        revision: "2",
      }),
    /history_changed/,
  );
});

test("a second feed start waits until the discarded first start can be deleted in order", () => {
  const first = pending();
  const discarded = enqueueFeedDiscard(first, liveFeed.id, "discard");
  const second = enqueueRecord(discarded, {
    ...first.records![0].operation,
    operationId: "second-start",
    recordId: "second-feed",
    entry: { ...liveFeed, id: "second-feed" },
  });
  assert.deepEqual(
    recordsForSend(second, second).map((q) => q.operation.operationId),
    ["start"],
  );
  const promoted = applyFullSnapshot(accepted(second), committed(first));
  assert.deepEqual(
    recordsForSend(promoted, promoted).map((q) => q.operation.operationId),
    ["discard", "second-start"],
  );
  assert.deepEqual(
    projectedFullState(promoted)!.entries.map((e) => e.id),
    ["second-feed"],
  );
});
