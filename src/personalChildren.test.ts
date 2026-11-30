import assert from "node:assert/strict";
import test from "node:test";
import { initialState, type Entry } from "./domain";
import { activePersonalChild, primaryChildId } from "./personalChildren";
import { setPersonalStorageBlocked } from "./personalWrites";
import {
  clearPersonalForFamilyActivation,
  createPersonalChild,
  ensureLegacyFamilyActivationSupported,
  listPersonalChildren,
  loadAllPlayCheckins,
  loadAvatarUri,
  loadPersonalChildForSeed,
  loadPlayCheckins,
  loadRecovery,
  loadSelectedPersonalChild,
  loadState,
  removePersonalChildData,
  saveAvatarUri,
  savePlayCheckins,
  saveState,
  selectPersonalChild,
  setPersonalChildArchived,
} from "./storage.web";

test("each child retains its own active timer, photos, check-ins and recovery; the legacy family API cannot discard them", async () => {
  const oldStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return values.size;
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  setPersonalStorageBlocked(false);
  try {
    const profile = {
      name: "Sam",
      birthDate: "2025-11-19",
      sex: "unspecified",
    } as const;
    const nap: Entry = {
      id: "nap",
      type: "sleep",
      start: "2026-11-19T01:00:00Z",
      note: "",
    };
    await saveState({ ...initialState, profile, entries: [nap] });
    await ensureLegacyFamilyActivationSupported();
    await assert.rejects(
      setPersonalChildArchived(primaryChildId, true),
      /child_active_timer/,
    );
    const childId = await createPersonalChild(profile);
    await selectPersonalChild(childId);
    assert.equal(await loadSelectedPersonalChild(), childId);
    assert.deepEqual(
      (await listPersonalChildren()).map((child) => [child.id, child.name]),
      [
        [primaryChildId, profile.name],
        [childId, profile.name],
      ],
    );
    assert.deepEqual((await loadState(childId)).entries, []);

    const secondNap = { ...nap, start: "2026-11-19T02:00:00Z" };
    await saveState(
      { ...initialState, profile, entries: [secondNap] },
      false,
      childId,
    );
    await saveAvatarUri("original.jpg");
    await saveAvatarUri("second.jpg", childId);
    await savePlayCheckins("2026-11-19", ["peekaboo"]);
    await savePlayCheckins("2026-11-19", ["tummy-time"], childId);
    assert.deepEqual((await loadState()).entries, [nap]);
    assert.deepEqual((await loadState(childId)).entries, [secondNap]);
    assert.equal(await loadAvatarUri(), "original.jpg");
    assert.equal(await loadAvatarUri(childId), "second.jpg");
    assert.deepEqual(await loadPlayCheckins("2026-11-19"), ["peekaboo"]);
    assert.deepEqual(await loadPlayCheckins("2026-11-19", childId), [
      "tummy-time",
    ]);

    await assert.rejects(
      setPersonalChildArchived(childId, true),
      /child_active_timer/,
    );
    const endedNap = { ...secondNap, end: "2026-11-19T02:30:00Z" };
    await saveState(
      { ...initialState, profile, entries: [endedNap] },
      true,
      childId,
    );
    assert.deepEqual((await loadRecovery(childId))?.entries, [secondNap]);
    assert.equal(await loadRecovery(), null);
    await setPersonalChildArchived(childId, true);
    assert.equal((await listPersonalChildren())[1].archived, true);
    await assert.rejects(selectPersonalChild(childId), /child_unavailable/);
    await assert.rejects(
      saveState(initialState, false, childId),
      /child_unavailable/,
    );
    await assert.rejects(
      ensureLegacyFamilyActivationSupported(),
      /multi_child_family_unsupported/,
    );
    await assert.rejects(
      clearPersonalForFamilyActivation(),
      /multi_child_family_unsupported/,
    );
    assert.deepEqual((await loadState()).entries, [nap]);
    setPersonalStorageBlocked(false);
    const endedPrimaryNap = { ...nap, end: "2026-11-19T01:40:00Z" };
    await saveState({ ...initialState, profile, entries: [endedPrimaryNap] });
    const originalHistory = values.get("little-days-v1");
    await setPersonalChildArchived(primaryChildId, true);
    assert.equal(
      activePersonalChild(await listPersonalChildren(), primaryChildId),
      null,
    );
    assert.equal(values.get("little-days-v1"), originalHistory);
    await assert.rejects(loadState(), /child_unavailable/);
    await assert.rejects(
      selectPersonalChild(primaryChildId),
      /child_unavailable/,
    );
    await assert.rejects(saveState(initialState), /child_unavailable/);
    await setPersonalChildArchived(primaryChildId, false);
    assert.deepEqual((await loadState()).entries, [endedPrimaryNap]);
    assert.equal(await loadAvatarUri(), "original.jpg");
    await setPersonalChildArchived(childId, false);
    assert.deepEqual((await loadState(childId)).entries, [endedNap]);
  } finally {
    setPersonalStorageBlocked(false);
    if (oldStorage)
      Object.defineProperty(globalThis, "localStorage", oldStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("permanently removing a private child erases its scoped data and never recreates the removed primary profile", async () => {
  const oldStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return values.size;
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  setPersonalStorageBlocked(false);
  try {
    const profile = {
      name: "Test child",
      birthDate: "2026-01-01",
      sex: "female",
    } as const;
    const childId = await createPersonalChild(profile);
    const endedNap: Entry = {
      id: "ended-nap",
      type: "sleep",
      start: "2026-11-20T01:00:00Z",
      end: "2026-11-20T02:00:00Z",
      note: "",
    };
    await saveState(
      { ...initialState, profile, entries: [{ ...endedNap, end: undefined }] },
      false,
      childId,
    );
    await assert.rejects(
      removePersonalChildData(childId),
      /child_active_timer/,
    );
    await saveState(
      { ...initialState, profile, entries: [endedNap] },
      true,
      childId,
    );
    await saveAvatarUri("child.jpg", childId);
    await savePlayCheckins("2026-11-20", ["peekaboo"], childId);
    await selectPersonalChild(childId);

    await removePersonalChildData(childId);

    assert.deepEqual(
      (await listPersonalChildren()).map((child) => child.id),
      [primaryChildId],
    );
    assert.equal(await loadSelectedPersonalChild(), primaryChildId);
    await assert.rejects(loadState(childId), /child_unavailable/);
    assert.equal(await loadAvatarUri(childId), null);
    assert.deepEqual(await loadPlayCheckins("2026-11-20", childId), []);
    assert.equal(await loadRecovery(childId), null);

    await removePersonalChildData(primaryChildId);

    assert.deepEqual(await listPersonalChildren(), []);
    await assert.rejects(loadState(), /child_unavailable/);
    assert.deepEqual(await listPersonalChildren(), []);
    const replacement = await createPersonalChild(profile);
    assert.deepEqual(
      (await listPersonalChildren()).map((child) => child.id),
      [replacement],
    );
  } finally {
    setPersonalStorageBlocked(false);
    if (oldStorage)
      Object.defineProperty(globalThis, "localStorage", oldStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("a hidden private child can be permanently removed without being shown again", async () => {
  const oldStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return values.size;
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  setPersonalStorageBlocked(false);
  try {
    const profile = {
      name: "Hidden child",
      birthDate: "2026-01-01",
      sex: "male",
    } as const;
    const childId = await createPersonalChild(profile);
    await saveAvatarUri("hidden.jpg", childId);
    await savePlayCheckins("2026-11-20", ["peekaboo"], childId);
    await setPersonalChildArchived(childId, true);
    assert.equal(
      (await listPersonalChildren()).find((child) => child.id === childId)
        ?.archived,
      true,
    );

    await removePersonalChildData(childId);

    assert.deepEqual(
      (await listPersonalChildren()).map((child) => child.id),
      [primaryChildId],
    );
    assert.equal(await loadAvatarUri(childId), null);
    assert.deepEqual(await loadPlayCheckins("2026-11-20", childId), []);
    await assert.rejects(removePersonalChildData(childId), /child_unavailable/);

    await setPersonalChildArchived(primaryChildId, true);
    await removePersonalChildData(primaryChildId);

    assert.deepEqual(await listPersonalChildren(), []);
    await assert.rejects(
      removePersonalChildData(primaryChildId),
      /child_unavailable/,
    );
    await assert.rejects(
      setPersonalChildArchived(primaryChildId, false),
      /child_unavailable/,
    );
    // With every profile gone there is nothing a joined family could replace.
    await ensureLegacyFamilyActivationSupported();
    assert.deepEqual(await listPersonalChildren(), []);
  } finally {
    setPersonalStorageBlocked(false);
    if (oldStorage)
      Object.defineProperty(globalThis, "localStorage", oldStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("family creation can read every child including a hidden one, and only a created family clears them all", async () => {
  const oldStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return values.size;
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  setPersonalStorageBlocked(false);
  try {
    const original = {
      ...initialState,
      profile: { name: "Original", birthDate: "", sex: "unspecified" as const },
    };
    await saveState(original);
    await savePlayCheckins("2026-11-19", ["peekaboo"]);
    const visible = await createPersonalChild({
      name: "Visible",
      birthDate: "2026-01-01",
      sex: "female",
    });
    const hidden = await createPersonalChild({
      name: "Hidden",
      birthDate: "2026-02-02",
      sex: "male",
    });
    await saveAvatarUri("visible.jpg", visible);
    await savePlayCheckins("2026-11-20", ["peekaboo"], visible);
    await savePlayCheckins("2026-11-21", ["peekaboo"], hidden);
    await setPersonalChildArchived(hidden, true);

    // A hidden profile stays unreadable for recording but is part of the upload.
    await assert.rejects(loadState(hidden), /child_unavailable/);
    const seed = await loadPersonalChildForSeed(hidden);
    assert.equal(seed.archived, true);
    assert.equal(seed.state.profile.name, "Hidden");
    assert.deepEqual(await loadPersonalChildForSeed(), {
      state: original,
      archived: false,
    });
    assert.equal((await loadPersonalChildForSeed(visible)).archived, false);
    assert.equal(
      (await listPersonalChildren()).find(({ id }) => id === hidden)?.archived,
      true,
    );
    // Each child's check-ins stay with that child.
    assert.deepEqual(await loadAllPlayCheckins(), [
      { day: "2026-11-19", ids: ["peekaboo"] },
    ]);
    assert.deepEqual(await loadAllPlayCheckins(visible), [
      { day: "2026-11-20", ids: ["peekaboo"] },
    ]);
    assert.deepEqual(await loadAllPlayCheckins(hidden), [
      { day: "2026-11-21", ids: ["peekaboo"] },
    ]);

    // Joining never discards several profiles.
    await assert.rejects(
      clearPersonalForFamilyActivation(),
      /multi_child_family_unsupported/,
    );
    assert.equal((await listPersonalChildren()).length, 3);
    // A family created from all of them clears all of them.
    await clearPersonalForFamilyActivation(true);
    setPersonalStorageBlocked(false);
    const remaining = await listPersonalChildren();
    assert.deepEqual(
      remaining.map(({ id, name, archived }) => [id, name, archived]),
      [[primaryChildId, initialState.profile.name, false]],
    );
    assert.equal(await loadAvatarUri(visible), null);
    assert.deepEqual(await loadAllPlayCheckins(), []);
    assert.equal(
      [...values.keys()].some((key) => key.includes("child:")),
      false,
    );
  } finally {
    setPersonalStorageBlocked(false);
    if (oldStorage)
      Object.defineProperty(globalThis, "localStorage", oldStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
