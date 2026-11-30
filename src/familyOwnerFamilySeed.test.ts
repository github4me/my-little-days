import assert from "node:assert/strict";
import test from "node:test";
import type { State } from "./domain";
import { primaryChildId } from "./personalChildren";
import {
  ORIGINAL_LOCAL_CHILD_ID,
  prepareOwnerFamilySeed,
  sameOwnerFamilySeed,
  serializeOwnerFamilySeed,
  type OwnerSeedSources,
} from "./family/ownerFamilySeed";
import {
  OWNER_SEED_MAX_BYTES,
  serializeChildSeed,
  serializeOwnerSeed,
} from "./family/ownerSeed";

const owner = "owner@example.test";
const second = "b1000000-0000-4000-8000-000000000001";
const state = (name: string, note = ""): State => ({
  schemaVersion: 1,
  profile: { name, birthDate: "2026-01-02", sex: "female" },
  entries: [
    {
      id: `${name}-feed`,
      type: "feed",
      feedKind: "formula",
      start: "2026-09-02T01:00:00.000Z",
      amount: 60,
      note,
    },
  ],
});
const sources = (): OwnerSeedSources => ({
  first: { childId: second, archived: false, state: state("Lead"), extras: [] },
  others: [
    {
      childId: primaryChildId,
      archived: true,
      state: state("Original"),
      extras: [],
    },
    {
      childId: "b1000000-0000-4000-8000-000000000002",
      archived: false,
      state: state("Third"),
      extras: [],
    },
  ],
});

test("only the first child's seed carries invitations and the device's original child gets a stable identifier", () => {
  const family = prepareOwnerFamilySeed(sources(), "a@example.test", owner);
  assert.deepEqual(family.first.inviteeEmails, ["a@example.test"]);
  assert.deepEqual(
    family.others.map(({ localChildId, archived, seed }) => [
      localChildId,
      archived,
      seed.source.profile.name,
      seed.inviteeEmails.length,
      seed.extrasSchemaVersion,
    ]),
    [
      [ORIGINAL_LOCAL_CHILD_ID, true, "Original", 0, 1],
      ["b1000000-0000-4000-8000-000000000002", false, "Third", 0, 1],
    ],
  );
  // The bytes sent for each child are exactly the bytes whose digest returns.
  const [first, ...others] = serializeOwnerFamilySeed(family);
  assert.equal(first, serializeOwnerSeed(family.first));
  assert.equal(
    others[0],
    `${ORIGINAL_LOCAL_CHILD_ID}|1|${serializeChildSeed(family.others[0].seed)}`,
  );
  assert.equal(
    JSON.parse(serializeChildSeed(family.others[1].seed)).counts.total,
    1,
  );
});

test("a reviewed family seed no longer matches after any child, hidden state, order or membership changes", () => {
  const reviewed = prepareOwnerFamilySeed(sources(), "a@example.test", owner);
  assert.equal(
    sameOwnerFamilySeed(
      reviewed,
      prepareOwnerFamilySeed(sources(), "a@example.test", owner),
    ),
    true,
  );
  const changes: ((value: OwnerSeedSources) => void)[] = [
    (value) => {
      value.others[1].state = state("Third", "edited");
    },
    (value) => {
      value.others[0].archived = false;
    },
    (value) => {
      value.others.reverse();
    },
    (value) => {
      value.others.pop();
    },
    (value) => {
      value.others.push({
        childId: "b1000000-0000-4000-8000-000000000003",
        archived: false,
        state: state("Fourth"),
        extras: [],
      });
    },
    (value) => {
      value.first.state = state("Lead", "edited");
    },
    (value) => {
      value.others[1].extras = [
        { id: "avatar", kind: "avatar", dataUrl: null },
      ];
    },
  ];
  for (const change of changes) {
    const next = sources();
    change(next);
    assert.equal(
      sameOwnerFamilySeed(
        reviewed,
        prepareOwnerFamilySeed(next, "a@example.test", owner),
      ),
      false,
    );
  }
  assert.equal(
    sameOwnerFamilySeed(
      reviewed,
      prepareOwnerFamilySeed(sources(), "b@example.test", owner),
    ),
    false,
  );
});

test("a family seed rejects running timers, malformed sibling entries and an upload over the combined limit", () => {
  const running = sources();
  running.others[1].state.entries[0] = {
    id: "nap",
    type: "sleep",
    start: "2026-09-02T01:00:00.000Z",
    note: "",
  };
  assert.throws(
    () => prepareOwnerFamilySeed(running, "a@example.test", owner),
    /owner_active_timer/,
  );
  const family = prepareOwnerFamilySeed(sources(), "a@example.test", owner);
  assert.throws(
    () =>
      serializeOwnerFamilySeed({
        ...family,
        others: [{ ...family.others[0], localChildId: "primary" }],
      }),
    /owner_invalid_data/,
  );
  assert.throws(
    () =>
      serializeOwnerFamilySeed({
        ...family,
        others: [family.others[0], family.others[0]],
      }),
    /owner_invalid_data/,
  );
  assert.throws(
    () =>
      serializeChildSeed({
        ...family.others[0].seed,
        inviteeEmails: ["a@example.test"],
      }),
    /owner_invalid_data/,
  );
  // Each child fits on its own, but the service bounds the whole request.
  const big = sources();
  const note = "x".repeat(9_000);
  const many = (name: string): State => ({
    ...state(name),
    entries: Array.from({ length: 1000 }, (_, index) => ({
      id: `${name}-${index}`,
      type: "milestone" as const,
      start: "2026-09-02T01:00:00.000Z",
      title: "t",
      note,
    })),
  });
  big.first.state = many("Lead");
  big.others = Array.from({ length: 3 }, (_, index) => ({
    childId: `b1000000-0000-4000-8000-00000000001${index}`,
    archived: false,
    state: many(`Sibling${index}`),
    extras: [],
  }));
  assert.ok(
    serializeOwnerSeed(
      prepareOwnerFamilySeed(
        { first: big.first, others: [big.others[0]] },
        "a@example.test",
        owner,
      ).first,
    ).length < OWNER_SEED_MAX_BYTES,
  );
  assert.throws(
    () => prepareOwnerFamilySeed(big, "a@example.test", owner),
    /owner_data_too_large/,
  );
});
