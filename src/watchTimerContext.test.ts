import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type { Entry } from "./domain";
import { watchTimerContextEntry } from "./watchTimerContext";

const entry: Entry = {
  id: "fixture-feed",
  type: "feed",
  start: "2026-10-11T02:00:00.000Z",
  feedKind: "formula",
  feedRunning: true,
  amount: 0,
  note: "private fixture note",
};
const digest = async (value: string) =>
  createHash("sha256").update(value).digest("hex");

test("personal Watch discard metadata binds hidden notes and exact amount without sending notes", async () => {
  const controls = {
    mode: "personal" as const,
    canControl: true,
    canDiscard: true,
  };
  const first = await watchTimerContextEntry(entry, controls, digest);
  assert.equal(first.canDiscard, true);
  assert.equal(first.note, "");
  assert.match(first.version!, /^sha256:[0-9a-f]{64}$/);
  assert.equal(JSON.stringify(first).includes(entry.note), false);
  const noted = await watchTimerContextEntry(
    { ...entry, note: "changed fixture note" },
    controls,
    digest,
  );
  const changed = await watchTimerContextEntry(
    { ...entry, amount: 5 },
    controls,
    digest,
  );
  assert.notEqual(first.version, noted.version);
  assert.notEqual(first.version, changed.version);
  assert.equal(
    (await watchTimerContextEntry({ ...entry }, controls, digest)).version,
    first.version,
  );
  assert.equal(entry.note, "private fixture note");
});

test("Watch discard metadata never grants deletion from finish permission alone", async () => {
  for (const permissions of [
    { canControl: true, canDiscard: false },
    { canControl: false, canDiscard: true },
  ]) {
    const result = await watchTimerContextEntry(
      entry,
      { mode: "family", version: "server-v2", ...permissions },
      async () => {
        throw new Error("family does not hash notes");
      },
    );
    assert.equal(result.canDiscard, false);
    assert.equal(result.canControl, permissions.canControl);
    assert.equal(result.version, "server-v2");
    assert.equal(result.note, "");
  }
  const pending = await watchTimerContextEntry(
    entry,
    {
      mode: "family",
      canControl: true,
      canDiscard: true,
      pendingOperationId: "fixture-operation",
    },
    digest,
  );
  assert.equal(pending.canDiscard, true);
  assert.equal(pending.version, undefined);
  assert.equal(pending.pendingOperationId, "fixture-operation");
});

test("only a running feed receives personal discard revision metadata", async () => {
  for (const value of [
    { ...entry, feedRunning: undefined },
    { ...entry, end: "2026-10-11T02:15:00.000Z" },
    {
      id: "fixture-sleep",
      type: "sleep" as const,
      start: entry.start,
      note: "",
    },
  ]) {
    const result = await watchTimerContextEntry(
      value,
      { mode: "personal", canControl: true, canDiscard: true },
      async () => {
        throw new Error("ineligible timer must not hash");
      },
    );
    assert.equal(result.canDiscard, false);
    assert.equal(result.version, undefined);
  }
});
