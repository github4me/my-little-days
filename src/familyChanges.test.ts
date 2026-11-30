import assert from "node:assert/strict";
import test from "node:test";
import type { FullFamilySnapshot } from "./family/contracts";
import {
  isChangesCursor,
  mergeFamilyChanges,
  recordDigest,
  type FamilyChangeSet,
} from "./family/familyChanges";
import { applyFullSnapshot, validateFullSnapshot } from "./family/fullState";
import { emptyPilotState, parseStoredPilot } from "./family/pilotState";

const who = { recordedBy: "member", lastEditedBy: "member" };
const feed = (id: string, version: string, amount = 100) => ({
  entry: {
    id,
    type: "feed" as const,
    start: "2026-10-29T00:00:00.000Z",
    end: "2026-10-29T00:10:00.000Z",
    feedKind: "formula" as const,
    amount,
    note: "",
  },
  version,
  ...who,
});
function full(revision: string, entries = [feed("a", "AAAAAAAAB9E=")]) {
  return {
    schemaVersion: 2,
    historyId: "history",
    revision,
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
    entries,
    careRecords: [],
    extraRecords: [],
  } as unknown as FullFamilySnapshot;
}
const keys = (snapshot: FullFamilySnapshot) => [
  ...snapshot.entries.map(
    (item) => ["entry", item.entry.id, item.version] as const,
  ),
  ...snapshot.careRecords.map(
    (item) => ["care", item.record.id, item.version] as const,
  ),
  ...(snapshot.extraRecords ?? []).map(
    (item) => ["extra", item.record.id, item.version] as const,
  ),
];
/** What the service returns: the next envelope with only the changed records. */
function changeSet(
  next: FullFamilySnapshot,
  changedIds: string[],
  deletedEntryIds: string[] = [],
  override: Partial<FamilyChangeSet> = {},
): FamilyChangeSet {
  return {
    schemaVersion: 1,
    cursor: "2001",
    reset: false,
    snapshot: {
      ...next,
      entries: next.entries.filter((item) =>
        changedIds.includes(item.entry.id),
      ),
    },
    deletedEntryIds,
    deletedCareRecordIds: [],
    deletedExtraRecordIds: [],
    recordCount: keys(next).length,
    recordDigest: recordDigest(keys(next)),
    ...override,
  };
}

test("record digest matches the service implementation and ignores order", () => {
  const records = [
    ["entry", "a", "AAAAAAAAB9E="],
    ["care", "宝宝-1", "AAAAAAAAB9I="],
    ["extra", "avatar", "AAAAAAAAB9M="],
  ] as const;
  // The same vectors are asserted in FamilyChangesSqlTests.cs.
  assert.equal(recordDigest([]), "0000000000000000");
  assert.equal(recordDigest(records), "f24c7e9f3ffd3b69");
  assert.equal(recordDigest([...records].reverse()), "f24c7e9f3ffd3b69");
  assert.notEqual(recordDigest(records.slice(0, 2)), "f24c7e9f3ffd3b69");
});

test("cursor accepts only the service's decimal form", () => {
  for (const ok of ["0", "2001", "9223372036854775807"])
    assert.equal(isChangesCursor(ok), true);
  for (const bad of [
    "",
    "-1",
    "1.5",
    "0x10",
    " 1",
    "12345678901234567890",
    5,
    null,
    undefined,
  ])
    assert.equal(isChangesCursor(bad), false);
});

test("previous snapshot plus change set equals the next complete snapshot", () => {
  const previous = validateFullSnapshot(
    full("10", [
      feed("a", "AAAAAAAAB9E="),
      feed("b", "AAAAAAAAB9I="),
      feed("d", "AAAAAAAAB9M="),
    ]),
  );
  // b edited by a partner, c added, d deleted, and the baby renamed.
  const next = full("11", [
    feed("a", "AAAAAAAAB9E="),
    feed("b", "AAAAAAAAB9U=", 150),
    feed("c", "AAAAAAAAB9Y="),
  ]);
  next.profile = { ...next.profile, name: "Renamed" };
  const merged = mergeFamilyChanges(
    previous,
    changeSet(next, ["b", "c"], ["d"]),
  );
  assert.ok(merged);
  assert.equal(merged.cursor, "2001");
  assert.deepEqual(
    validateFullSnapshot(merged.snapshot),
    validateFullSnapshot(next),
  );
  // The merged copy goes through the same application path as a complete read.
  const start = applyFullSnapshot(emptyPilotState(), previous);
  assert.deepEqual(
    applyFullSnapshot(start, merged.snapshot).snapshot,
    applyFullSnapshot(start, next).snapshot,
  );
});

test("repeated delivery and an empty change set are harmless", () => {
  const previous = validateFullSnapshot(full("10"));
  const same = full("10");
  assert.deepEqual(
    mergeFamilyChanges(previous, changeSet(same, []))?.snapshot.entries,
    previous.entries,
  );
  // The service may resend a record the phone already holds at that version.
  assert.deepEqual(
    mergeFamilyChanges(previous, changeSet(same, ["a"]))?.snapshot.entries,
    previous.entries,
  );
});

test("an unprovable merge is refused so the caller reads the complete snapshot", () => {
  const previous = validateFullSnapshot(
    full("10", [feed("a", "AAAAAAAAB9E="), feed("b", "AAAAAAAAB9I=")]),
  );
  const next = full("11", [
    feed("a", "AAAAAAAAB9E="),
    feed("b", "AAAAAAAAB9U=", 150),
  ]);
  const good = changeSet(next, ["b"]);
  assert.ok(mergeFamilyChanges(previous, good));
  // A change the phone never received: same count, different version.
  assert.equal(mergeFamilyChanges(previous, changeSet(next, [])), null);
  // A row removed on the server without a tombstone.
  const fewer = full("11", [feed("a", "AAAAAAAAB9E=")]);
  assert.equal(mergeFamilyChanges(previous, changeSet(fewer, [])), null);
  // The phone's copy is ahead of or different from the server's.
  const stale = validateFullSnapshot(
    full("10", [feed("a", "AAAAAAAAB9k="), feed("b", "AAAAAAAAB9I=")]),
  );
  assert.equal(mergeFamilyChanges(stale, good), null);
  for (const bad of [
    { reset: true },
    { schemaVersion: 2 as unknown as 1 },
    { cursor: "abc" },
    { snapshot: null },
    { recordDigest: "0000000000000000" },
    { recordCount: 3 },
    { deletedEntryIds: [5] as unknown as string[] },
    { snapshot: { ...good.snapshot!, careSchemaVersion: 1 as const } },
    {
      snapshot: {
        ...good.snapshot!,
        family: { ...good.snapshot!.family, id: "other" },
      },
    },
  ])
    assert.equal(mergeFamilyChanges(previous, { ...good, ...bad }), null);
  assert.equal(
    mergeFamilyChanges(previous, null as unknown as FamilyChangeSet),
    null,
  );
  assert.equal(
    mergeFamilyChanges({ ...previous, careSchemaVersion: 1 }, good),
    null,
  );
});

test("the cursor is stored with its snapshot and dropped with the grant", () => {
  const first = applyFullSnapshot(emptyPilotState(), full("10"));
  const stored = parseStoredPilot(
    JSON.stringify({ ...first, changesCursor: "2001" }),
  );
  assert.equal(stored.changesCursor, "2001");
  // Same grant, newer data: the cursor is still a valid lower bound.
  assert.equal(applyFullSnapshot(stored, full("11")).changesCursor, "2001");
  // A different grant or history is a different record set.
  const regranted = full("12");
  regranted.family = { ...regranted.family, membershipId: "grant-2" };
  regranted.members = [{ ...regranted.members[0], membershipId: "grant-2" }];
  assert.equal(applyFullSnapshot(stored, regranted).changesCursor, undefined);
  const rehistory = { ...full("12"), historyId: "history-2" };
  assert.equal(applyFullSnapshot(stored, rehistory).changesCursor, undefined);
});
