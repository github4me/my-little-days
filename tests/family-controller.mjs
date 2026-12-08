import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { createHash } from "node:crypto";

// Exercise the real hook and native persistence module with deterministic React,
// identity, HTTP and SQLite boundaries. No network, secrets or device are used.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tick = () => new Promise((resolve) => setImmediate(resolve));
// The Keychain protection move has its own tests (tests/keychain.mjs). Here the
// records are read and written by name, as before.
function passThroughKeychain(store) {
  return {
    readItem: (key) => store.getItemAsync(key),
    writeItem: (key, value) => store.setItemAsync(key, value),
    removeItem: (key) => store.deleteItemAsync(key),
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
async function until(predicate, description) {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail(`Timed out waiting for ${description}`);
}

function fixture() {
  const member = {
    id: "user-a",
    displayName: "Test caregiver",
    email: "test-a@example.invalid",
    role: "owner",
    membershipId: "grant-a",
    status: "active",
    endedAt: null,
  };
  const family = {
    id: "family-a",
    babyName: "Fictional baby",
    role: "owner",
    membershipId: "grant-a",
    babyBirthDate: null,
    profileVersion: "0",
  };
  const end = new Date(Date.now() - 60_000).toISOString();
  const start = new Date(Date.now() - 1_260_000).toISOString();
  return {
    identity: {
      user: member,
      families: [family],
      pendingInvitations: [
        {
          id: "invite-b",
          familyId: "family-b",
          ownerDisplayName: "Owner",
          expiresAt: "2027-01-01T00:00:00Z",
        },
      ],
      accountDeletion: null,
    },
    state: {
      schema: 2,
      snapshot: {
        schemaVersion: 2,
        crossMemberTimerCompletionEnabled: true,
        profile: { name: "Baby", birthDate: "", sex: "unspecified" },
        entries: [],
        careRecords: [],
        extrasSchemaVersion: 1,
        extraRecords: [],
        family,
        historyId: "history-a",
        revision: "0",
        members: [member],
        invitations: [],
        feeds: [],
        ownershipTransfer: null,
      },
      draft: {
        recordId: "draft-a",
        start,
        end,
        amount: "120",
        note: "",
        membershipId: "grant-a",
        historyId: "history-a",
        origin: {
          familyId: "family-a",
          userId: "user-a",
          membershipId: "grant-a",
          historyId: "history-a",
        },
      },
      queue: [],
      acknowledgedRevision: null,
      transition: null,
    },
  };
}

function makeWorld({ offline = true, queued = false, userId = "user-a" } = {}) {
  const data =
    userId === "user-a"
      ? fixture()
      : JSON.parse(JSON.stringify(fixture()).replaceAll("user-a", userId));
  if (queued)
    data.state.queue.push({
      status: "pending",
      origin: structuredClone(data.state.draft.origin),
      operation: {
        operationId: "saved-operation-a",
        recordId: "saved-record-a",
        kind: "create",
        historyId: "history-a",
        membershipId: "grant-a",
        feed: {
          start: data.state.draft.start,
          end: data.state.draft.end,
          amount: 90,
          note: "Previously saved",
        },
      },
    });
  const account = `https://pilot.example.invalid|tenant-a|${userId}`;
  const world = {
    account,
    data,
    disk: new Map([[account, JSON.stringify(data.state)]]),
    ownerSetupDisk: new Map(),
    identity: structuredClone(data.identity),
    cachedIdentity: structuredClone(data.identity),
    cacheGuard: null,
    server: structuredClone(data.state.snapshot),
    session: true,
    offline,
    snapshotOffline: false,
    transactions: [],
    http: [],
    feedsSent: [],
    authSignOutCalls: 0,
    authSignInCalls: 0,
    // Whether the device session's email verification has gone stale, and the
    // verification attempts made for irreversible actions.
    verificationRequired: false,
    verifications: [],
    beforeVerification: async () => {},
    deleteCalls: 0,
    readCalls: 0,
    beforeCommit: async () => {},
    beforeRead: async () => {},
    beforeDelete: async () => {},
    beforeAuthSignOut: async () => {},
    beforeAuthSignIn: async () => {},
    beforeSessionRead: async () => {},
    beforeIdentityLoad: async () => {},
    beforeIdentify: async () => {},
    beforeRecognize: async () => {},
    beforeAiSleep: async () => {},
    tokenSession: null,
    tokenSessionError: null,
    beforeSnapshot: async () => {},
    beforeSleepFeedSnapshot: async () => {},
    beforeMutation: async () => {},
    mutationReceipts: new Map(),
    deletionReceipt: null,
    beforeReceiptSave: async () => {},
    personalClears: 0,
    additionalPersonalChildren: false,
    notificationCalls: [],
    notificationOptIn: new Map(),
    beforeNotificationEnable: async () => {},
    beforeNotificationClear: async () => {},
    beforeIdentitySave: async () => {},
    beforeCacheOriginSave: async () => {},
    personalExtras: [],
    beforeReminderDrain: async () => {},
    beforePersonalClear: async () => {},
    recordsSent: [],
    beforeRecord: async () => {},
    recordReceipts: new Map(),
    recordTombstones: new Set(),
    personalSource: {
      schemaVersion: 1,
      profile: { name: "Baby", birthDate: "", sex: "unspecified" },
      entries: [],
    },
  };
  let timerClock = 0;
  let timerSequence = 0;
  world.timers = new Map();
  world.intervals = new Map();
  world.runIntervals = () => {
    for (const callback of world.intervals.values()) callback();
  };
  world.advanceTimers = (milliseconds) => {
    timerClock += milliseconds;
    for (const [id, timer] of world.timers) {
      if (timer.at <= timerClock) {
        world.timers.delete(id);
        timer.callback();
      }
    }
  };
  const contexts = new Map();
  const appStateListeners = new Set();
  world.changeAppState = (value) => {
    overrides["react-native"].AppState.currentState = value;
    for (const listener of appStateListeners) listener(value);
  };
  let activeReact;
  let operationSequence = 0;
  const ownerSetupDisk = world.ownerSetupDisk;
  class PilotApiError extends Error {
    constructor(code, status = 0) {
      super(code);
      this.code = code;
      this.status = status;
    }
  }
  const database = {
    execAsync: async () => {},
    getFirstAsync: async (query, key) => {
      world.readCalls++;
      await world.beforeRead();
      const payload = (
        query.includes("owner_setup_drafts") ? ownerSetupDisk : world.disk
      ).get(key);
      return payload === undefined ? null : { payload };
    },
    withExclusiveTransactionAsync: async (callback) => {
      const transaction = {
        number: world.transactions.length + 1,
        writes: [],
        deletes: [],
      };
      world.transactions.push(transaction);
      await callback({
        runAsync: async (query, key, payload) => {
          if (query.startsWith("DELETE ")) {
            assert.match(
              query,
              /^DELETE FROM (pilot_accounts|owner_setup_drafts) WHERE account_id = \?$/,
            );
            if (query.includes("pilot_accounts")) {
              world.deleteCalls++;
              await world.beforeDelete();
            }
            transaction.deletes.push([query, key]);
          } else {
            assert.match(query, /^INSERT OR REPLACE INTO pilot_accounts/);
            transaction.writes.push([key, payload]);
          }
        },
      });
      await world.beforeCommit(transaction);
      for (const [key, payload] of transaction.writes)
        world.disk.set(key, payload);
      for (const [query, key] of transaction.deletes)
        (query.includes("owner_setup_drafts")
          ? ownerSetupDisk
          : world.disk
        ).delete(key);
    },
    runAsync: async (query, key) => {
      assert.match(query, /^DELETE /);
      world.deleteCalls++;
      await world.beforeDelete();
      world.disk.delete(key);
    },
  };
  const personalSiblings = () =>
    world.personalSiblings ??
    (world.additionalPersonalChildren
      ? [
          {
            id: "b1000000-0000-4000-8000-000000000001",
            state: {
              schemaVersion: 1,
              profile: { name: "Sibling", birthDate: "", sex: "unspecified" },
              entries: [],
            },
            archived: false,
            extras: [],
          },
        ]
      : []);
  const overrides = {
    "./backgroundRefreshLog": {
      loadLastBackgroundRefresh: async () =>
        world.lastBackgroundRefresh ?? null,
      saveLastBackgroundRefresh: async (at) => {
        world.lastBackgroundRefresh = at;
      },
    },
    "./backgroundRefreshBridge": {
      setBackgroundRefreshHandler: (handler) => {
        world.backgroundRefresh = handler;
        return () => {
          if (world.backgroundRefresh === handler)
            world.backgroundRefresh = null;
        };
      },
    },
    "./familyPush": { prepareFamilyPushLogout: async () => {} },
    "../watchBridge": {
      suspendWatchContext: async () => {
        world.watchSuspends = (world.watchSuspends ?? 0) + 1;
      },
      invalidateWatchContext: async () => {
        world.watchInvalidations = (world.watchInvalidations ?? 0) + 1;
      },
      pendingWatchCommands: async () => world.watchInbox ?? [],
    },
    "./storageProtection": { protectFamilyStorage: async () => {} },
    storage: {
      ensureLegacyFamilyActivationSupported: async () => {
        if (world.additionalPersonalChildren)
          throw new Error("multi_child_family_unsupported");
      },
      clearPersonalForFamilyActivation: async (created = false) => {
        await world.beforePersonalClear();
        world.personalClears++;
        (world.personalClearModes ??= []).push(created);
      },
      // Every child profile on this device. `additionalPersonalChildren` is the
      // older boolean switch; `personalSiblings` holds real sibling data.
      listPersonalChildren: async () => [
        ...(world.personalOriginalRemoved
          ? []
          : [
              {
                id: "primary",
                ...structuredClone(world.personalSource.profile),
                archived: world.personalOriginalHidden === true,
              },
            ]),
        ...personalSiblings().map(({ id, state, archived }) => ({
          id,
          ...structuredClone(state.profile),
          archived: archived === true,
        })),
      ],
      loadPersonalChildForSeed: async (childId = "primary") => {
        const sibling = personalSiblings().find(({ id }) => id === childId);
        return sibling
          ? {
              state: structuredClone(sibling.state),
              archived: sibling.archived === true,
            }
          : {
              state: structuredClone(world.personalSource),
              archived: world.personalOriginalHidden === true,
            };
      },
      setPersonalStorageBlocked: (value) => {
        world.personalBlocked = value;
      },
      drainPersonalStorageWrites: async () => {},
      loadState: async () => structuredClone(world.personalSource),
    },
    react: {
      useState: (...args) => activeReact.useState(...args),
      useRef: (...args) => activeReact.useRef(...args),
      useCallback: (...args) => activeReact.useCallback(...args),
      useEffect: (...args) => activeReact.useEffect(...args),
    },
    "react-native": {
      Platform: { OS: "ios" },
      AppState: {
        currentState: "active",
        addEventListener: (event, listener) => {
          assert.equal(event, "change");
          appStateListeners.add(listener);
          return { remove: () => appStateListeners.delete(listener) };
        },
      },
    },
    "expo-crypto": {
      CryptoDigestAlgorithm: { SHA256: "sha256" },
      digestStringAsync: async (_, value) =>
        createHash("sha256").update(value).digest("hex"),
      randomUUID: () =>
        `00000000-0000-4000-8000-${String(++operationSequence).padStart(12, "0")}`,
    },
    "expo-sqlite": { openDatabaseAsync: async () => database },
    "./personalExtras": {
      loadPersonalExtras: async (childId) => {
        if (world.personalCaptureError)
          throw new Error(world.personalCaptureError);
        const sibling = personalSiblings().find(({ id }) => id === childId);
        return structuredClone(sibling ? sibling.extras : world.personalExtras);
      },
    },
    "../personalWrites": {
      drainReminderWrites: async () => world.beforeReminderDrain(),
    },
    "./familyReminders": {
      loadFamilyReminderOptIn: async (origin) =>
        world.notificationOptIn.get(origin) ?? false,
      setFamilyReminderOptIn: async (origin, enabled) => {
        world.notificationCalls.push({ kind: "permission", origin, enabled });
        await world.beforeNotificationEnable();
        world.notificationOptIn.set(origin, enabled);
      },
      syncFamilyReminders: async (
        origin,
        records,
        _entries,
        _locale,
        children = [],
      ) => {
        world.notificationCalls.push({
          kind: "sync",
          origin,
          records: structuredClone(records),
          children: structuredClone(children),
        });
      },
      suspendFamilyReminders: async () => {
        world.notificationCalls.push({ kind: "suspend" });
      },
      clearFamilyReminders: async () => {
        world.notificationCalls.push({ kind: "clear" });
        await world.beforeNotificationClear();
        world.notificationOptIn.clear();
      },
    },
    config: {
      familyConfig: {
        apiUrl: "https://pilot.example.invalid",
        tenantId: "tenant-a",
      },
    },
    auth: {
      hasSession: async () => {
        await world.beforeSessionRead();
        return world.session;
      },
      loadIdentity: async () => {
        const cached = structuredClone(world.cachedIdentity);
        await world.beforeIdentityLoad();
        return cached;
      },
      loadCacheGuard: async () => structuredClone(world.cacheGuard),
      markReauthenticationRequired: async (userId) => {
        world.cacheGuard = {
          userId,
          reauthRequired: true,
          origin: world.cacheGuard?.origin ?? null,
        };
      },
      saveCacheOrigin: async (origin) => {
        await world.beforeCacheOriginSave(origin);
        if (world.cacheGuard?.reauthRequired)
          throw new Error("sign_in_required");
        world.cacheGuard = {
          userId: origin.userId,
          reauthRequired: false,
          origin: structuredClone(origin),
        };
      },
      saveIdentity: async (identity) => {
        await world.beforeIdentitySave();
        world.cachedIdentity = structuredClone(identity);
      },
      verificationRequired: async () => world.verificationRequired,
      verifyIdentity: async (email) => {
        world.verifications.push(email ?? null);
        await world.beforeVerification();
        world.verificationRequired = false;
      },
      signIn: async () => {
        world.authSignInCalls++;
        await world.beforeAuthSignIn();
        world.session = true;
        world.cachedIdentity = null;
        world.cacheGuard = null;
      },
      signOut: async () => {
        world.authSignOutCalls++;
        await world.beforeAuthSignOut();
        world.session = false;
        world.cachedIdentity = null;
        world.cacheGuard = null;
      },
    },
    deletionReceipt: {
      loadDeletionReceipt: async () => structuredClone(world.deletionReceipt),
      saveDeletionReceipt: async (receipt) => {
        await world.beforeReceiptSave(receipt);
        world.deletionReceipt = structuredClone(receipt);
      },
      clearDeletionReceipt: async () => {
        world.deletionReceipt = null;
      },
    },
    api: {
      PilotApiError,
      familyConditionalRead: async (url, etag, signal) => {
        const changes = url.includes("/changes?after=");
        const full = url.endsWith("/snapshot");
        let responseEtag =
          full || changes
            ? (world.fullEtag ?? null)
            : world.sleepFeedEtag === undefined
              ? `"scope-${world.server.revision}"`
              : world.sleepFeedEtag;
        const requestIndex = world.http.length;
        const pending = overrides.api.familyRequest(url, undefined, signal);
        world.http[requestIndex].etag = etag;
        const value = await pending;
        if (url.startsWith("/v3/"))
          responseEtag = `"${url}:${value.child?.revision ?? value.revision}"`;
        const override = full
          ? world.fullConditionalResponse
          : world.sleepFeedConditionalResponse;
        if (override) return structuredClone(override);
        return etag !== null && etag === responseEtag
          ? { status: "not_modified", etag: responseEtag }
          : {
              status: "modified",
              value,
              etag: responseEtag,
              // Only a service with the change-set route sends a cursor.
              ...(full && !url.startsWith("/v3/") && world.changesCursor
                ? { changesCursor: world.changesCursor }
                : {}),
            };
      },
      familyRequest: async (url, operation, signal, method, reason) => {
        world.http.push({ url, operation, ...(reason ? { reason } : {}) });
        if (world.offline) throw new PilotApiError("network_unavailable");
        if (url === "/v3/capabilities" && operation === undefined)
          return structuredClone(
            world.childCapabilities ?? {
              multiChildSchemaVersion: 1,
              canAddChild: true,
              maxChildren: 5,
              canDeleteChild: false,
              canImportChildren: true,
            },
          );
        if (
          url.startsWith("/v3/") &&
          url !== "/v3/families" &&
          world.childRequest
        )
          return world.childRequest(url, operation, PilotApiError);
        if (url.startsWith("/v2/sleep-prediction-jobs") && world.aiJobRequest)
          return world.aiJobRequest(url, operation);
        if (url.startsWith("/v2/sleep-predictions")) {
          await world.beforeAiSleep(signal);
          if (world.aiFailure) {
            if (world.aiFailure.typed)
              throw new PilotApiError(
                world.aiFailure.code,
                world.aiFailure.status,
              );
            throw Object.assign(
              new Error("private arbitrary server detail"),
              world.aiFailure,
            );
          }
          return {
            enabled: false,
            consentVersion: "sleep-ai-v1",
            provider: "OpenAI",
            requiresSignIn: true,
          };
        }
        if (url === "/v1/session") {
          await world.beforeRecognize(signal);
          if (world.tokenSessionError)
            throw new PilotApiError(
              world.tokenSessionError.code,
              world.tokenSessionError.status,
            );
          if (!world.tokenSession)
            throw new PilotApiError("request_failed", 404);
          return structuredClone(world.tokenSession);
        }
        if (url === "/v1/me") {
          await world.beforeIdentify(signal);
          if (world.identityError)
            throw new PilotApiError(
              world.identityError.code,
              world.identityError.status,
            );
          if (world.identityDenied)
            throw new PilotApiError("identity_not_supported", 403);
          return structuredClone(world.identity);
        }
        if (url === "/v2/capabilities")
          return (
            world.capabilities ?? {
              schemaVersion: 2,
              recordKinds: [
                "feed",
                "diaper",
                "sleep",
                "growth",
                "milestone",
                "care",
              ],
              maxSeedBytes: 33554432,
              extrasSchemaVersion: 1,
            }
          );
        if (url.endsWith("/record-operations")) {
          const durable = JSON.parse(world.disk.get(account));
          world.recordsSent.push({
            operation: structuredClone(operation),
            durablySaved: durable.records.some(
              (q) => q.operation.operationId === operation.operationId,
            ),
          });
          if (world.recordReceipts.has(operation.operationId))
            return structuredClone(
              world.recordReceipts.get(operation.operationId),
            );
          const collection =
              operation.collection === "entry"
                ? "entries"
                : operation.collection === "extra"
                  ? "extraRecords"
                  : "careRecords",
            field = collection === "entries" ? "entry" : "record";
          const found = world.server[collection].find(
            (r) => r[field].id === operation.recordId,
          );
          const tombstoneKey = `${operation.collection}:${operation.recordId}`;
          if (
            !found &&
            operation.kind === "delete" &&
            operation.editPolicy === "first-delete-wins-v1" &&
            world.server.collaborativeEditingEnabled === true &&
            world.recordTombstones.has(tombstoneKey)
          ) {
            const receipt = {
              operationId: operation.operationId,
              historyId: world.server.historyId,
              revision: world.server.revision,
            };
            world.recordReceipts.set(operation.operationId, receipt);
            await world.beforeRecord(operation);
            return receipt;
          }
          if (
            operation.kind !== "create" &&
            (!found ||
              (found.version !== operation.baseVersion &&
                !(
                  ((operation.kind === "update" &&
                    operation.editPolicy === "last-server-save-wins-v1") ||
                    (operation.kind === "delete" &&
                      operation.editPolicy === "first-delete-wins-v1")) &&
                  world.server.collaborativeEditingEnabled === true
                )))
          )
            throw new PilotApiError("record_changed", 412);
          world.server[collection] = world.server[collection].filter(
            (r) => r[field].id !== operation.recordId,
          );
          if (operation.kind === "delete")
            world.recordTombstones.add(tombstoneKey);
          world.server.revision = String(Number(world.server.revision) + 1);
          if (operation.kind !== "delete")
            world.server[collection].push({
              [field]:
                operation.entry ??
                operation.careRecord ??
                operation.extraRecord,
              version: world.server.revision,
              recordedBy: found?.recordedBy ?? world.identity.user.id,
              lastEditedBy: world.identity.user.id,
              ...(collection === "entries" &&
              found?.entry &&
              !found.entry.end &&
              operation.entry?.end
                ? { endedBy: world.identity.user.id }
                : found?.endedBy
                  ? { endedBy: found.endedBy }
                  : {}),
            });
          const receipt = {
            operationId: operation.operationId,
            historyId: world.server.historyId,
            revision: world.server.revision,
          };
          world.recordReceipts.set(operation.operationId, receipt);
          await world.beforeRecord(operation);
          return receipt;
        }
        if (url.endsWith("/sleep-feed-snapshot")) {
          const result = structuredClone(
            world.sleepFeedResponse ?? {
              schemaVersion: 1,
              familyId: world.server.family.id,
              userId: world.identity.user.id,
              membershipId: world.server.family.membershipId,
              historyId: world.server.historyId,
              role: world.server.family.role,
              revision: world.server.revision,
              entries: world.server.entries.filter(
                ({ entry }) => entry.type === "sleep" || entry.type === "feed",
              ),
            },
          );
          await world.beforeSleepFeedSnapshot(signal);
          if (world.sleepFeedError)
            throw new PilotApiError(
              world.sleepFeedError.code,
              world.sleepFeedError.status ?? 0,
            );
          return result;
        }
        if (url.includes("/changes?after=")) {
          // An API released before the route answers 404 with no code.
          if (!world.changesRoute)
            throw new PilotApiError("request_failed", 404);
          return structuredClone(world.changesRoute(url, PilotApiError));
        }
        if (url.endsWith("/snapshot")) {
          await world.beforeSnapshot(signal);
          if (world.snapshotError)
            throw new PilotApiError(
              world.snapshotError.code,
              world.snapshotError.status,
            );
          if (world.snapshotOffline)
            throw new PilotApiError("network_unavailable");
          if (world.snapshotDenied) throw new PilotApiError("forbidden", 403);
          if (
            !world.identity.families.some(
              (family) => url === `/v2/families/${family.id}/snapshot`,
            )
          )
            throw new PilotApiError("membership_revoked", 403);
          if (world.snapshotUnsupported)
            throw new PilotApiError("family_schema_unsupported", 409);
          return structuredClone(world.server);
        }
        if (url.endsWith("/feed-operations")) {
          const committed = JSON.parse(world.disk.get(account));
          world.feedsSent.push({
            operation: structuredClone(operation),
            durablySaved: committed.queue.some(
              (item) => item.operation.operationId === operation.operationId,
            ),
          });
          world.server.revision = String(Number(world.server.revision) + 1);
          if (operation.kind === "delete")
            world.server.feeds = world.server.feeds.filter(
              (feed) => feed.id !== operation.recordId,
            );
          else {
            world.server.feeds = world.server.feeds.filter(
              (feed) => feed.id !== operation.recordId,
            );
            world.server.feeds.push({
              ...operation.feed,
              id: operation.recordId,
              version: world.server.revision,
              recordedBy: world.identity.user.id,
              lastEditedBy: world.identity.user.id,
            });
          }
          return {
            operationId: operation.operationId,
            historyId: world.server.historyId,
            revision: world.server.revision,
          };
        }
        if (operation?.operationId) {
          const previous = world.mutationReceipts.get(operation.operationId);
          if (previous) return structuredClone(previous);
          const committed = JSON.parse(world.disk.get(account));
          assert.equal(
            committed.transition?.operationId,
            operation.operationId,
            "Lifecycle mutation was sent before its durable intent",
          );
          if (url.endsWith("/leave") || url.endsWith("/close"))
            world.identity.families = [];
          else if (
            url.endsWith("/accept") &&
            url.startsWith("/v1/invitations/")
          ) {
            world.identity.families = [structuredClone(world.server.family)];
          } else if (url === "/v2/families" || url === "/v3/families") {
            // V3 creates the same original child plus every additional seed.
            const seed = operation.seed ?? operation.primarySeed;
            if (url === "/v3/families")
              world.importedChildren = operation.additionalSeeds.map(
                (item, index) => ({
                  localChildId: item.localChildId,
                  childId:
                    "c1000000-0000-4000-8000-" +
                    String(index + 1).padStart(12, "0"),
                  archived: item.archived === true,
                  seed: structuredClone(item.seed),
                }),
              );
            world.server.extraRecords = (seed.extraRecords ?? []).map(
              (record) => ({
                record: structuredClone(record),
                version: "1",
                recordedBy: "user-a",
                lastEditedBy: "user-a",
              }),
            );
            world.server.profile = structuredClone(seed.source.profile);
            world.server.entries = seed.source.entries.map((entry) => ({
              entry: structuredClone(entry),
              version: "1",
              recordedBy: "user-a",
              lastEditedBy: "user-a",
            }));
            world.server.careRecords = (seed.source.careRecords ?? []).map(
              (record) => ({
                record: structuredClone(record),
                version: "1",
                recordedBy: "user-a",
                lastEditedBy: "user-a",
              }),
            );
            world.identity.families = [structuredClone(world.server.family)];
          } else if (url === "/v1/account/delete") {
            world.identity.families = [];
            world.identity.accountDeletion = {
              status: "pending",
              requestedAt: new Date().toISOString(),
            };
          }
          const receipt =
            url === "/v1/account/delete"
              ? {
                  deletionId: operation.operationId,
                  ...world.identity.accountDeletion,
                }
              : url === "/v2/families"
                ? {
                    operationId: operation.operationId,
                    familyId: world.server.family.id,
                    membershipId: world.server.family.membershipId,
                    historyId: world.server.historyId,
                    seedDigest: createHash("sha256")
                      .update(JSON.stringify(operation.seed))
                      .digest("hex"),
                    snapshot: structuredClone(world.server),
                  }
                : url === "/v3/families"
                  ? {
                      primary: {
                        operationId: operation.operationId,
                        familyId: world.server.family.id,
                        membershipId: world.server.family.membershipId,
                        historyId: world.server.historyId,
                        seedDigest: createHash("sha256")
                          .update(JSON.stringify(operation.primarySeed))
                          .digest("hex"),
                        snapshot: structuredClone(world.server),
                      },
                      additionalChildren: world.importedChildren.map(
                        ({ localChildId, childId, seed }) => ({
                          localChildId,
                          childId,
                          seedDigest: createHash("sha256")
                            .update(JSON.stringify(seed))
                            .digest("hex"),
                        }),
                      ),
                    }
                  : url.startsWith("/v1/invitations/") &&
                      url.endsWith("/accept")
                    ? structuredClone(world.server.family)
                    : { ok: true };
          world.mutationReceipts.set(operation.operationId, receipt);
          await world.beforeMutation(url, operation);
          if (world.tamperMutationResponse)
            return world.tamperMutationResponse(structuredClone(receipt));
          return world.corruptMutationResponse ? {} : receipt;
        }
        throw new Error(`Unexpected request ${url}`);
      },
    },
  };
  function loadModule(filename) {
    if (contexts.has(filename)) return contexts.get(filename).exports;
    const module = { exports: {} };
    contexts.set(filename, module);
    const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const require = (specifier) => {
      if (overrides[specifier]) return overrides[specifier];
      if (specifier.startsWith(".")) {
        const basename = path.basename(specifier);
        if (
          ["auth", "api", "config", "deletionReceipt", "storage"].includes(
            basename,
          )
        )
          return overrides[basename];
        const base = path.resolve(path.dirname(filename), specifier);
        const next = [".native.ts", ".ts"]
          .map((extension) => base + extension)
          .find((candidate) => fs.existsSync(candidate));
        assert.ok(next, `Unknown module ${specifier}`);
        return loadModule(next);
      }
      throw new Error(`Unstubbed module ${specifier}`);
    };
    vm.runInNewContext(
      code,
      {
        module,
        exports: module.exports,
        require,
        Date: class extends Date {
          constructor(...args) {
            super(...(args.length ? args : [world.now ?? Date.now()]));
          }
          static now() {
            return world.now ?? Date.now();
          }
        },
        Map,
        Set,
        BigInt,
        Promise,
        Error,
        AbortController,
        structuredClone,
        setTimeout: (callback, delay) => {
          const id = ++timerSequence;
          world.timers.set(id, { callback, at: timerClock + delay });
          return id;
        },
        clearTimeout: (id) => world.timers.delete(id),
        fetch: async (url, request) => {
          assert.equal(
            url,
            "https://pilot.example.invalid/v1/account-deletion-status",
          );
          const body = JSON.parse(request.body);
          assert.equal(body.receiptSecret, world.deletionReceipt.receiptSecret);
          return {
            ok: true,
            json: async () => ({
              deletionId: body.deletionId,
              status: "completed",
              requestedAt: world.deletionReceipt.requestedAt,
            }),
          };
        },
        setInterval: (callback) => {
          const id = ++timerSequence;
          world.intervals.set(id, callback);
          return id;
        },
        clearInterval: (id) => world.intervals.delete(id),
      },
      { filename },
    );
    return module.exports;
  }
  const { useFamilyPilot } = loadModule(
    path.join(root, "src/family/useFamilyPilot.ts"),
  );
  world.mount = () => {
    const slots = [];
    const effects = [];
    let cursor = 0;
    const sameDeps = (left, right) =>
      left?.length === right?.length &&
      left.every((item, index) => Object.is(item, right[index]));
    const react = {
      useState(initial) {
        const index = cursor++;
        if (!(index in slots))
          slots[index] = typeof initial === "function" ? initial() : initial;
        return [
          slots[index],
          (next) => {
            slots[index] =
              typeof next === "function" ? next(slots[index]) : next;
            world.onStateChange?.(slots[index]);
          },
        ];
      },
      useRef(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = { current: initial };
        return slots[index];
      },
      useCallback(callback, dependencies) {
        const index = cursor++;
        if (
          !(index in slots) ||
          !sameDeps(slots[index].dependencies, dependencies)
        )
          slots[index] = { callback, dependencies };
        return slots[index].callback;
      },
      useEffect(callback, dependencies) {
        const index = cursor++;
        if (
          !(index in slots) ||
          !sameDeps(slots[index].dependencies, dependencies)
        ) {
          slots[index] = { dependencies };
          effects.push(callback);
        }
      },
    };
    function result() {
      cursor = 0;
      activeReact = react;
      const value = useFamilyPilot(
        undefined,
        world.familyScreenVisible,
        world.todayVisible,
      );
      activeReact = undefined;
      return value;
    }
    result();
    const cleanups = effects.splice(0).map((effect) => effect());
    return {
      result,
      flushEffects: () => {
        cleanups.push(...effects.splice(0).map((effect) => effect()));
      },
      unmount: () => cleanups.forEach((cleanup) => cleanup?.()),
    };
  };
  world.read = () => {
    const payload = world.disk.get(account);
    return payload ? JSON.parse(payload) : null;
  };
  return world;
}

async function boot(world) {
  const controller = world.mount();
  await until(
    () =>
      controller.result().user?.id === "user-a" &&
      world.http.length > 0 &&
      !controller.result().syncing,
    "cached offline bootstrap",
  );
  return controller;
}

const recognizedUserId = "11111111-1111-4111-8111-111111111111";
const otherRecognizedUserId = "22222222-2222-4222-8222-222222222222";
function recognitionWorld() {
  const world = ownerWorld();
  world.identity.user.id = recognizedUserId;
  world.identity.pendingInvitations = [];
  world.cachedIdentity = null;
  world.session = false;
  world.tokenSession = {
    status: "token_valid",
    userId: recognizedUserId,
    accountAccess: "pending",
    familyAccess: "pending",
  };
  return world;
}
async function signedOutController(world) {
  const controller = world.mount();
  await until(() => !controller.result().booting, "signed-out initialization");
  return controller;
}

test("fresh sign-in recognizes its token promptly while SQL-backed identity remains pending", async () => {
  const world = recognitionWorld();
  const controller = await signedOutController(world);
  const me = deferred();
  world.beforeIdentify = () => me.promise;
  try {
    await controller.result().signIn();
    assert.equal(controller.result().authStatus, "token_confirmed");
    assert.equal(controller.result().tokenRecognized, true);
    assert.equal(controller.result().busy, false);
    assert.equal(controller.result().syncing, true);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().sharedMode, true);
    assert.equal(world.cachedIdentity, null);
    await assert.rejects(
      controller.result().createFamily("New baby"),
      /refresh_required/,
    );
    assert.equal(
      world.http.some((request) => request.operation),
      false,
    );
    me.resolve();
    await until(
      () => !controller.result().syncing,
      "authoritative account completion",
    );
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().user.id, recognizedUserId);
    assert.equal(world.cachedIdentity.user.id, recognizedUserId);
    const probes = world.http.filter(
      (request) => request.url === "/v1/session",
    ).length;
    await controller.result().refresh();
    assert.equal(
      world.http.filter((request) => request.url === "/v1/session").length,
      probes,
    );
  } finally {
    me.resolve();
    controller.unmount();
  }
});

for (const code of [
  "identity_unavailable",
  "service_unavailable",
  "network_unavailable",
])
  test(`recognized sign-in survives ${code} and retains bounded background retry`, async () => {
    const world = recognitionWorld();
    const controller = await signedOutController(world);
    let attempts = 0;
    world.beforeIdentify = async () => {
      attempts++;
    };
    world.identityError = {
      code,
      status: code === "network_unavailable" ? 0 : 503,
    };
    try {
      await controller.result().signIn();
      await until(() => !controller.result().syncing, "failed account check");
      assert.equal(attempts, 2);
      assert.equal(controller.result().authStatus, "token_confirmed");
      assert.equal(controller.result().tokenRecognized, true);
      assert.equal(controller.result().error, code);
      assert.equal(controller.result().user, null);
      assert.equal(controller.result().ready, false);
      assert.equal(world.authSignOutCalls, 0);
      world.identityError = null;
      await controller.result().refresh();
      assert.equal(controller.result().authStatus, "authenticated");
    } finally {
      controller.unmount();
    }
  });

for (const field of ["status", "userId", "accountAccess", "familyAccess"])
  test(`malformed session ${field} cannot create an authoritative identity`, async () => {
    const world = recognitionWorld();
    world.tokenSession[field] = "forged";
    const controller = await signedOutController(world);
    try {
      await assert.rejects(controller.result().signIn(), /invalid_response/);
      assert.equal(controller.result().tokenRecognized, false);
      assert.equal(controller.result().user, null);
      assert.equal(controller.result().ready, false);
      assert.equal(world.cachedIdentity, null);
      assert.equal(
        world.http.some((request) => request.url === "/v1/me"),
        false,
      );
    } finally {
      controller.unmount();
    }
  });

test("authoritative identity must match the recognized token subject", async () => {
  const world = recognitionWorld();
  const controller = await signedOutController(world);
  world.identity.user.id = otherRecognizedUserId;
  try {
    await controller.result().signIn();
    await until(() => !world.session, "wrong-subject logout");
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().error, "account_mismatch");
    assert.equal(world.cachedIdentity, null);
  } finally {
    controller.unmount();
  }
});

test("a different recognized account cannot expose or overwrite the previous account's private work", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const original = world.disk.get(world.account);
  world.offline = false;
  world.tokenSession = recognitionWorld().tokenSession;
  try {
    await assert.rejects(controller.result().signIn(), /account_mismatch/);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(world.disk.get(world.account), original);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    controller.unmount();
  }
});

test("logout cancels pending authoritative identity without losing recognized-state controls", async () => {
  const world = recognitionWorld();
  const controller = await signedOutController(world);
  let signal;
  world.beforeIdentify = (value) => {
    signal = value;
    return new Promise((_, reject) =>
      value.addEventListener(
        "abort",
        () => reject(new Error("network_unavailable")),
        { once: true },
      ),
    );
  };
  try {
    await controller.result().signIn();
    await until(() => signal, "pending account request");
    await controller.result().signOut();
    assert.equal(signal.aborted, true);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().ready, false);
    assert.equal(world.session, false);
  } finally {
    controller.unmount();
  }
});

test("replacement sign-in and duplicate taps cannot wait for or invalidate a SQL request", async () => {
  const world = recognitionWorld();
  world.session = true;
  const oldMe = deferred();
  let attempts = 0;
  world.beforeIdentify = () =>
    ++attempts === 1 ? oldMe.promise : Promise.resolve();
  const controller = world.mount();
  const browser = deferred();
  world.beforeAuthSignIn = () => browser.promise;
  try {
    await until(() => attempts === 1, "stalled startup identity");
    const login = controller.result().signIn();
    await until(
      () => world.authSignInCalls === 1,
      "browser launched without waiting for SQL",
    );
    await assert.rejects(controller.result().signIn(), /action_busy/);
    browser.resolve();
    await login;
    await until(
      () => controller.result().authStatus === "authenticated",
      "accepted login completes",
    );
    oldMe.resolve();
    await tick();
    assert.equal(world.authSignInCalls, 1);
    assert.equal(controller.result().user.id, recognizedUserId);
  } finally {
    browser.resolve();
    oldMe.resolve();
    controller.unmount();
  }
});

test("cancelled browser login never calls token recognition or erases cached private work", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const original = world.disk.get(world.account);
  const requests = world.http.length;
  world.beforeAuthSignIn = async () => {
    throw new Error("sign_in_cancelled");
  };
  try {
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    assert.equal(world.http.length, requests);
    assert.equal(world.disk.get(world.account), original);
    assert.equal(controller.result().user.id, "user-a");
    assert.equal(controller.result().notice, "sign_in_cancelled");
  } finally {
    controller.unmount();
  }
});

test("an older API without session recognition safely waits for authoritative sign-in", async () => {
  const world = recognitionWorld();
  world.tokenSession = null;
  const controller = await signedOutController(world);
  const me = deferred();
  world.beforeIdentify = () => me.promise;
  try {
    const login = controller.result().signIn();
    await until(
      () => world.http.some((request) => request.url === "/v1/me"),
      "legacy API identity",
    );
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().user, null);
    me.resolve();
    await login;
    assert.equal(controller.result().authStatus, "authenticated");
    assert.deepEqual(
      world.http
        .filter(({ url }) => url === "/v1/me")
        .map(({ reason }) => reason),
      ["sign_in"],
    );
  } finally {
    me.resolve();
    controller.unmount();
  }
});

test("authoritative account deletion outranks a delayed token-only response", async () => {
  const world = recognitionWorld();
  world.session = true;
  world.identity.accountDeletion = {
    deletionId: "delete-a",
    status: "pending",
    requestedAt: "2026-09-01T00:00:00Z",
  };
  const recognition = deferred();
  world.beforeRecognize = () => recognition.promise;
  const controller = world.mount();
  try {
    await until(
      () =>
        controller.result().authStatus === "authenticated" &&
        !controller.result().syncing,
      "authoritative deletion",
    );
    recognition.resolve();
    await tick();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().accountDeletion.status, "pending");
    assert.equal(controller.result().sharedState, null);
  } finally {
    recognition.resolve();
    controller.unmount();
  }
});

test("healthy foreground recognition preserves verified account controls while the authoritative refresh runs", async () => {
  const world = recognitionWorld();
  const controller = await signedOutController(world);
  const me = deferred();
  try {
    await controller.result().signIn();
    await until(
      () => !controller.result().syncing,
      "initial authoritative verification",
    );
    world.beforeIdentify = () => me.promise;
    const probes = world.http.filter(
      (request) => request.url === "/v1/session",
    ).length;
    world.changeAppState("background");
    world.changeAppState("active");
    await until(
      () =>
        world.http.filter((request) => request.url === "/v1/session").length ===
        probes + 1,
      "foreground token check",
    );
    await tick();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().user.id, recognizedUserId);
    assert.equal(controller.result().ready, true);
    me.resolve();
    await until(
      () => !controller.result().syncing,
      "foreground authority complete",
    );
    assert.equal(controller.result().authStatus, "authenticated");
  } finally {
    me.resolve();
    controller.unmount();
  }
});

for (const denial of [null, 401, 403])
  test(`repeated foreground returns coalesce the same pending token probe${denial ? ` and preserve its ${denial} denial` : " without losing authenticated controls"}`, async () => {
    const world = recognitionWorld();
    const c = await signedOutController(world);
    const gate = deferred();
    try {
      await c.result().signIn();
      await until(() => !c.result().syncing, "initial account verification");
      world.http.length = 0;
      world.beforeRecognize = () => gate.promise;
      world.beforeIdentify = () => gate.promise;
      if (denial)
        world.tokenSessionError = {
          status: denial,
          code: denial === 401 ? "sign_in_required" : "forbidden",
        };
      world.changeAppState("background");
      world.changeAppState("active");
      await until(
        () => world.http.some(({ url }) => url === "/v1/session"),
        "one pending foreground token probe",
      );
      world.changeAppState("background");
      world.changeAppState("active");
      world.changeAppState("background");
      world.changeAppState("active");
      await tick();
      assert.equal(
        world.http.filter(({ url }) => url === "/v1/session").length,
        1,
        "one matching epoch, account and request signal must share one in-flight probe",
      );
      gate.resolve();
      await until(
        () =>
          !c.result().syncing &&
          (!denial || c.result().error === world.tokenSessionError.code),
        "coalesced token probe completes",
      );
      if (denial) {
        assert.equal(c.result().error, world.tokenSessionError.code);
        assert.equal(c.result().tokenRecognized, false);
        assert.equal(c.result().ready, false);
        assert.equal(c.result().sharedState, null);
      } else {
        assert.equal(c.result().error, null);
        assert.equal(c.result().authStatus, "authenticated");
        assert.equal(c.result().tokenRecognized, true);
        assert.equal(c.result().user.id, recognizedUserId);
      }
      assert.equal(world.authSignOutCalls, 0);
      assert.equal(world.recordsSent.length, 0);
    } finally {
      gate.resolve();
      c.unmount();
    }
  });

test("saved credentials remain recoverable when session recognition and account services are temporarily unavailable", async () => {
  const world = recognitionWorld();
  const controller = await signedOutController(world);
  world.tokenSessionError = { code: "service_unavailable", status: 503 };
  world.identityError = { code: "identity_unavailable", status: 503 };
  try {
    await controller.result().signIn();
    await until(
      () => !controller.result().syncing,
      "unavailable initial verification",
    );
    assert.equal(controller.result().sessionAvailable, true);
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().ready, false);
    world.tokenSessionError = null;
    world.identityError = null;
    world.changeAppState("background");
    world.changeAppState("active");
    await until(
      () => controller.result().authStatus === "authenticated",
      "automatic recovery without another browser login",
    );
    assert.equal(world.authSignInCalls, 1);
    assert.equal(controller.result().user.id, recognizedUserId);
  } finally {
    controller.unmount();
  }
});

test("successful browser reauthentication resumes account verification after a transient session probe failure", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const me = deferred();
  try {
    world.offline = false;
    world.identityError = { code: "sign_in_required", status: 401 };
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "reauth_required");
    world.identityError = null;
    world.tokenSessionError = { code: "service_unavailable", status: 503 };
    const requests = world.http.filter(
      (request) => request.url === "/v1/me",
    ).length;
    world.beforeIdentify = () => me.promise;
    await controller.result().signIn();
    await until(
      () =>
        world.http.filter((request) => request.url === "/v1/me").length >
        requests,
      "fresh account verification after browser reauth",
    );
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().sessionAvailable, true);
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(world.feedsSent.length, 0);
    world.identityError = { code: "sign_in_required", status: 401 };
    me.resolve();
    await until(() => !controller.result().syncing, "fresh account denial");
    assert.equal(controller.result().authStatus, "reauth_required");
    assert.equal(controller.result().ready, false);
    const deniedRequests = world.http.length;
    world.changeAppState("background");
    world.changeAppState("active");
    world.runIntervals();
    await tick();
    assert.equal(
      world.http.length,
      deniedRequests,
      "a new 401 reinstates the retry barrier",
    );
  } finally {
    me.resolve();
    controller.unmount();
  }
});

test("a repeated explicit sign-in preserves the original account binding after the first probe is denied", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const original = world.disk.get(world.account);
  try {
    world.offline = false;
    world.tokenSessionError = { code: "sign_in_required", status: 401 };
    await assert.rejects(controller.result().signIn(), /sign_in_required/);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().authStatus, "reauth_required");
    world.tokenSessionError = null;
    world.tokenSession = {
      ...recognitionWorld().tokenSession,
      userId: otherRecognizedUserId,
    };
    await assert.rejects(controller.result().signIn(), /account_mismatch/);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().ready, false);
    assert.equal(world.disk.get(world.account), original);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    controller.unmount();
  }
});

for (const blockedRead of ["identity", "workspace"])
  test(`foreground and timer checks wait for the initial local ${blockedRead} restore before checking authority`, async () => {
    const world = makeWorld({ offline: false, queued: true });
    const local = deferred();
    let entered = false;
    const block = async () => {
      entered = true;
      await local.promise;
    };
    if (blockedRead === "identity") world.beforeIdentityLoad = block;
    else world.beforeRead = block;
    world.identity.families = [];
    const controller = world.mount();
    try {
      await until(() => entered, "blocked local bootstrap");
      world.changeAppState("background");
      world.changeAppState("active");
      world.runIntervals();
      await tick();
      assert.equal(
        world.http.length,
        0,
        "authority requests cannot race an unfinished cache restore",
      );
      assert.equal(controller.result().ready, false);
      local.resolve();
      await until(
        () =>
          controller.result().authStatus === "authenticated" &&
          !controller.result().syncing,
        "authoritative revocation after local restore",
      );
      assert.equal(controller.result().user.id, "user-a");
      assert.equal(controller.result().snapshot, null);
      assert.equal(controller.result().sharedState, null);
      assert.equal(controller.result().pending.length, 0);
      assert.equal(world.feedsSent.length, 0);
      world.runIntervals();
      await tick();
      assert.equal(
        controller.result().snapshot,
        null,
        "the old local grant cannot overwrite revocation later",
      );
    } finally {
      local.resolve();
      controller.unmount();
    }
  });

test("foreground recognition after a transient probe failure cannot replace the bound previous account", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const original = world.disk.get(world.account);
  world.offline = false;
  world.tokenSessionError = { code: "service_unavailable", status: 503 };
  world.beforeIdentify = (signal) =>
    new Promise((_, reject) =>
      signal.addEventListener(
        "abort",
        () => reject(new Error("network_unavailable")),
        { once: true },
      ),
    );
  try {
    await controller.result().signIn();
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().tokenRecognized, false);
    world.tokenSessionError = null;
    world.tokenSession = {
      ...recognitionWorld().tokenSession,
      userId: otherRecognizedUserId,
    };
    world.identity.user.id = otherRecognizedUserId;
    world.changeAppState("background");
    world.changeAppState("active");
    await until(() => !world.session, "foreground subject mismatch logout");
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().tokenRecognized, false);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().error, "account_mismatch");
    assert.equal(world.disk.get(world.account), original);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    controller.unmount();
  }
});

test("session forbidden persists the cached-access guard before a stalled authoritative request can finish", async () => {
  const world = makeWorld({ offline: false, queued: true });
  world.tokenSessionError = { code: "forbidden", status: 403 };
  const me = deferred();
  world.beforeIdentify = () => me.promise;
  const controller = world.mount();
  let reopened;
  try {
    await until(
      () =>
        controller.result().error === "forbidden" &&
        world.cacheGuard?.reauthRequired,
      "durable session denial guard",
    );
    assert.equal(controller.result().sharedState, null);
    controller.unmount();
    world.tokenSessionError = null;
    reopened = world.mount();
    await until(() => !reopened.result().booting, "guarded restart");
    assert.equal(reopened.result().ready, false);
    assert.equal(reopened.result().sharedState, null);
    assert.equal(world.read().queue.length, 1);
  } finally {
    reopened?.unmount();
    controller.unmount();
    me.resolve();
  }
});

for (const recognized of [true, false])
  test(`logout during ${recognized ? "recognized" : "unverified"} reauthentication durably discards the bound old workspace`, async () => {
    const world = makeWorld({ queued: true });
    const replaceSubject = (value) =>
      JSON.parse(JSON.stringify(value).replaceAll("user-a", recognizedUserId));
    const previousAccount = world.account;
    world.account = previousAccount.replace("user-a", recognizedUserId);
    world.identity = replaceSubject(world.identity);
    world.cachedIdentity = replaceSubject(world.cachedIdentity);
    world.server = replaceSubject(world.server);
    world.disk.set(
      world.account,
      JSON.stringify(replaceSubject(world.data.state)),
    );
    world.disk.delete(previousAccount);
    const controller = world.mount();
    try {
      await until(
        () =>
          controller.result().user?.id === recognizedUserId &&
          !controller.result().syncing,
        "bound cached workspace",
      );
      world.offline = false;
      world.tokenSession = recognitionWorld().tokenSession;
      if (!recognized)
        world.tokenSessionError = { code: "service_unavailable", status: 503 };
      world.beforeIdentify = (signal) =>
        new Promise((_, reject) =>
          signal.addEventListener(
            "abort",
            () => reject(new Error("network_unavailable")),
            { once: true },
          ),
        );
      await controller.result().signIn();
      assert.equal(controller.result().user, null);
      assert.equal(controller.result().tokenRecognized, recognized);
      assert.equal(
        JSON.parse(world.disk.get(world.account)).queue.length,
        1,
        "reauthentication alone retains private work",
      );
      await controller.result().signOut();
      assert.equal(controller.result().sessionAvailable, false);
      assert.equal(world.disk.has(world.account), false);
      world.beforeIdentify = async () => {};
      world.tokenSessionError = null;
      world.identity.families = [];
      await controller.result().signIn();
      await until(
        () => !controller.result().syncing,
        "new login after explicit discard",
      );
      assert.equal(controller.result().pending.length, 0);
      assert.equal(controller.result().draft, null);
      assert.equal(world.feedsSent.length, 0);
    } finally {
      controller.unmount();
    }
  });

test("sign-in requested during an accepted lifecycle command does not abort that command", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  const mutation = deferred();
  world.beforeMutation = () => mutation.promise;
  try {
    const deleting = controller.result().deleteAccount();
    await until(
      () => world.http.some((request) => request.url === "/v1/account/delete"),
      "accepted deletion command",
    );
    await assert.rejects(controller.result().signIn(), /action_busy/);
    assert.equal(world.authSignInCalls, 0);
    mutation.resolve();
    await deleting;
    assert.ok(controller.result().accountDeletion);
    assert.equal(controller.result().transitionPending, false);
  } finally {
    mutation.resolve();
    controller.unmount();
  }
});

for (const status of [401, 403])
  test(`session ${status} cannot be hidden by a later in-flight identity success`, async () => {
    const world = recognitionWorld();
    world.session = true;
    world.tokenSessionError = {
      code: status === 401 ? "sign_in_required" : "forbidden",
      status,
    };
    const me = deferred();
    world.beforeIdentify = () => me.promise;
    const controller = world.mount();
    try {
      await until(() => controller.result().error, "visible token denial");
      me.resolve();
      await until(
        () => !controller.result().syncing,
        "stale successful account response",
      );
      assert.equal(controller.result().tokenRecognized, false);
      assert.equal(controller.result().ready, false);
      assert.equal(controller.result().user, null);
      assert.equal(
        controller.result().error,
        status === 401 ? "sign_in_required" : "forbidden",
      );
    } finally {
      me.resolve();
      controller.unmount();
    }
  });

test("AI sleep access requires authoritative identity and binds requests to the current family grant", async () => {
  const offline = makeWorld();
  const cold = await boot(offline);
  assert.equal(
    cold.result().aiSleepAccess,
    null,
    "cached identity is not cloud authorization",
  );
  cold.unmount();
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    const access = c.result().aiSleepAccess;
    assert.ok(access);
    assert.equal(access.scope.familyId, "family-a");
    const count = world.http.length;
    await assert.rejects(
      access.predict(
        { ...access.scope, membershipId: "other-grant" },
        new AbortController().signal,
      ),
      /session_changed/,
    );
    assert.equal(
      world.http.length,
      count,
      "wrong scope never sends a record payload",
    );
    const response = await access.capabilities(new AbortController().signal);
    assert.equal(response.enabled, false);
    assert.equal(world.http.at(-1).url, "/v2/sleep-predictions/capabilities");
    assert.equal(world.http.at(-1).operation, undefined);
  } finally {
    c.unmount();
  }
});

test("explicit status refresh renews the AI availability key only after verified recovery", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    const initial = c.result().aiSleepAccess;
    await c.result().refresh();
    const refreshed = c.result().aiSleepAccess;
    assert.notEqual(refreshed.authorityKey, initial.authorityKey);
    assert.equal(refreshed.consentScope, initial.consentScope);
    world.identityError = { code: "network_unavailable", status: 0 };
    await c.result().refresh();
    assert.equal(c.result().aiSleepAccess, null);
    world.identityError = null;
    await c.result().refresh();
    assert.ok(c.result().aiSleepAccess);
    assert.notEqual(
      c.result().aiSleepAccess.authorityKey,
      refreshed.authorityKey,
    );
    assert.equal(c.result().aiSleepAccess.consentScope, initial.consentScope);
  } finally {
    c.unmount();
  }
});

test("status refresh waiting on a failed sync performs a fresh identity check even without queued writes", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  let calls = 0;
  world.beforeIdentify = async () => {
    if (++calls === 1) {
      await gate.promise;
      throw new Error("network_unavailable");
    }
  };
  try {
    const earlier = c.result().refresh();
    await until(() => calls === 1, "earlier sync waiting for network");
    const explicit = c.result().refresh();
    gate.resolve();
    await Promise.all([earlier, explicit]);
    assert.equal(calls, 2);
    assert.equal(c.result().authStatus, "authenticated");
    assert.ok(c.result().aiSleepAccess);
    assert.equal(c.result().error, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

for (const failure of [
  { code: "network_unavailable", status: 0 },
  { code: "identity_unavailable", status: 503 },
])
  test(`AI sleep reconnecting retains only presentation scope after ${failure.code}`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      const access = c.result().aiSleepAccess;
      const expected = JSON.parse(
        JSON.stringify(c.result().aiSleepReconnecting),
      );
      assert.deepEqual(expected, {
        consentScope: access.consentScope,
        scope: {
          familyId: "family-a",
          membershipId: "grant-a",
          historyId: "history-a",
        },
      });
      world.identityError = failure;
      await c.result().refresh();
      assert.equal(c.result().aiSleepAccess, null);
      assert.deepEqual(
        JSON.parse(JSON.stringify(c.result().aiSleepReconnecting)),
        expected,
      );
      assert.deepEqual(Object.keys(c.result().aiSleepReconnecting).sort(), [
        "consentScope",
        "scope",
      ]);
      const requests = world.http.length;
      await assert.rejects(
        access.capabilities(new AbortController().signal),
        /session_changed/,
      );
      assert.equal(
        world.http.length,
        requests,
        "presentation continuity grants no API access",
      );
      world.identityError = null;
      await c.result().refresh();
      assert.equal(
        c.result().aiSleepAccess.consentScope,
        expected.consentScope,
      );
      assert.deepEqual(
        JSON.parse(JSON.stringify(c.result().aiSleepReconnecting)),
        expected,
      );
    } finally {
      c.unmount();
    }
  });

test("AI sleep reconnecting is absent for an unrecognized offline cache", async () => {
  const c = await boot(makeWorld());
  try {
    assert.equal(
      c.result().user.id,
      "user-a",
      "fixture exposes same-account cached UI",
    );
    assert.equal(c.result().tokenRecognized, false);
    assert.equal(c.result().aiSleepAccess, null);
    assert.equal(c.result().aiSleepReconnecting, null);
  } finally {
    c.unmount();
  }
});

test("AI sleep reconnecting clears on true signout and stays cleared after refresh", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    assert.equal(c.result().aiSleepReconnecting.scope.membershipId, "grant-a");
    await c.result().signOut();
    assert.equal(c.result().authStatus, "signed_out");
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(c.result().aiSleepAccess, null);
    const requests = world.http.length;
    await c.result().refresh();
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(world.http.length, requests);
  } finally {
    c.unmount();
  }
});

test("AI sleep reconnecting rejects a different verified account without retaining its old scope", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    assert.equal(c.result().aiSleepReconnecting.scope.familyId, "family-a");
    world.identity.user.id = "user-b";
    await c.result().refresh();
    assert.equal(c.result().authStatus, "signed_out");
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(c.result().aiSleepAccess, null);
    assert.equal(c.result().sharedState, null);
    assert.equal(world.recordsSent.length, 0);
  } finally {
    c.unmount();
  }
});

test("AI sleep reconnecting clears an old grant before the replacement snapshot arrives", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  let awaitingSnapshot = false;
  try {
    const previousScope = c.result().aiSleepReconnecting.consentScope;
    world.identity.families[0].membershipId = "grant-b";
    world.server.family.membershipId = "grant-b";
    world.server.members[0].membershipId = "grant-b";
    world.beforeSnapshot = () => {
      awaitingSnapshot = true;
      return gate.promise;
    };
    const refresh = c.result().refresh();
    await until(() => awaitingSnapshot, "replacement grant snapshot");
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(c.result().aiSleepAccess, null);
    gate.resolve();
    await refresh;
    assert.equal(c.result().aiSleepReconnecting.scope.membershipId, "grant-b");
    assert.notEqual(c.result().aiSleepReconnecting.consentScope, previousScope);
    assert.equal(c.result().aiSleepAccess.scope.membershipId, "grant-b");
  } finally {
    gate.resolve();
    c.unmount();
  }
});

for (const failure of [
  { code: "unauthorized", status: 401, expected: "sign_in_required" },
  { code: "membership_revoked", status: 403, expected: "membership_revoked" },
  { code: "account_deleted", status: 410, expected: "account_deleted" },
])
  test(`AI sleep reconnecting clears after authoritative ${failure.code} denial`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      assert.equal(
        c.result().aiSleepReconnecting.scope.membershipId,
        "grant-a",
      );
      world.identityError = failure;
      await c.result().refresh();
      assert.equal(c.result().error, failure.expected);
      assert.equal(c.result().aiSleepAccess, null);
      assert.equal(c.result().aiSleepReconnecting, null);
      assert.equal(world.recordsSent.length, 0);
      if (failure.status === 410) {
        world.identityError = { code: "network_unavailable", status: 0 };
        await c.result().refresh();
        assert.equal(
          c.result().aiSleepReconnecting,
          null,
          "a later network error cannot erase an authoritative denial",
        );
        world.identityError = null;
        await c.result().refresh();
        assert.equal(
          c.result().aiSleepReconnecting.scope.membershipId,
          "grant-a",
          "only fresh exact-account verification restores the presentation scope",
        );
        assert.equal(c.result().aiSleepAccess.scope.membershipId, "grant-a");
      }
    } finally {
      c.unmount();
    }
  });

test("AI sleep reconnecting clears throughout a pending family lifecycle transition", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  world.beforeMutation = () => gate.promise;
  try {
    assert.equal(c.result().aiSleepReconnecting.scope.familyId, "family-a");
    const closing = c.result().closeFamily();
    await until(
      () => world.http.some((request) => request.url.endsWith("/close")),
      "pending family closure",
    );
    assert.equal(c.result().transitionPending, true);
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(c.result().aiSleepAccess, null);
    assert.equal(
      world.read().transition.kind,
      "close",
      "transition is durably pending, not completed optimistically",
    );
    gate.resolve();
    await closing;
    assert.equal(c.result().transitionPending, false);
    assert.equal(c.result().snapshot, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("AI sleep reconnecting clears a confirmed account deletion before identity persistence finishes", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  let savingIdentity = false;
  try {
    assert.equal(c.result().aiSleepReconnecting.scope.familyId, "family-a");
    world.identity.accountDeletion = {
      status: "pending",
      requestedAt: "2026-10-14T00:00:00Z",
    };
    world.beforeIdentitySave = () => {
      savingIdentity = true;
      return gate.promise;
    };
    const refresh = c.result().refresh();
    await until(() => savingIdentity, "account deletion identity persistence");
    assert.equal(c.result().aiSleepReconnecting, null);
    assert.equal(c.result().aiSleepAccess, null);
    assert.equal(c.result().accountDeletion.status, "pending");
    gate.resolve();
    await refresh;
    assert.equal(c.result().aiSleepReconnecting, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("AI sleep access discards late responses after logout and denies reuse of the captured port", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    const access = c.result().aiSleepAccess;
    assert.ok(access);
    let aborted = false;
    world.beforeAiSleep = (signal) => {
      signal.addEventListener("abort", () => {
        aborted = true;
      });
      return gate.promise;
    };
    const pending = access.capabilities(new AbortController().signal);
    const rejected = assert.rejects(pending, /session_changed/);
    await c.result().signOut();
    assert.equal(c.result().aiSleepAccess, null);
    gate.resolve();
    await rejected;
    assert.equal(aborted, true);
    const count = world.http.length;
    await assert.rejects(
      access.predict(access.scope, new AbortController().signal),
      /session_changed/,
    );
    assert.equal(world.http.length, count);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("AI sleep debug class boundary translates only allowlisted PilotApiError code and status pairs", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    const access = c.result().aiSleepAccess;
    for (const failure of [
      { typed: true, code: "rate_limited", status: 429 },
      { typed: true, code: "prediction_day_changed", status: 409 },
      { typed: true, code: "invalid_input", status: 422 },
    ]) {
      world.aiFailure = failure;
      await assert.rejects(
        access.predict(access.scope, new AbortController().signal),
        (error) => {
          assert.equal(error.message, "ai_sleep_request_failed");
          assert.deepEqual(JSON.parse(JSON.stringify(error.failure)), {
            code: failure.code,
            status: failure.status,
          });
          return true;
        },
      );
    }
    for (const failure of [
      { typed: false, code: "rate_limited", status: 429 },
      { typed: true, code: "private_provider_detail", status: 429 },
      { typed: true, code: "rate_limited", status: 500 },
    ]) {
      world.aiFailure = failure;
      await assert.rejects(
        access.predict(access.scope, new AbortController().signal),
        (error) => {
          assert.equal(error.failure, undefined);
          return true;
        },
      );
    }
  } finally {
    c.unmount();
  }
});

test("idle refresh downloads one snapshot and coalesces repeated refresh taps", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.beforeSnapshot = () => gate.promise;
    const first = c.result().refresh();
    await until(
      () => world.http.some((r) => r.url.endsWith("/snapshot")),
      "refresh snapshot",
    );
    const second = c.result().refresh();
    assert.ok(
      c.result().sharedState,
      "cached UI remains visible during refresh",
    );
    gate.resolve();
    await Promise.all([first, second]);
    assert.equal(world.http.filter((r) => r.url === "/v1/me").length, 1);
    assert.equal(
      world.http.filter((r) => r.url.endsWith("/snapshot")).length,
      1,
    );
  } finally {
    gate.resolve();
    c.unmount();
  }
});

for (const scope of ["all", "sleep-feed"])
  test(`a ${scope} refresh waiting on a failed read retries instead of treating its valid cache as success`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    const gate = deferred();
    const path = scope === "all" ? "/snapshot" : "/sleep-feed-snapshot";
    const refresh = () =>
      scope === "all" ? c.result().refresh() : c.result().refreshSleepFeed();
    let reads = 0;
    const beforeRead = async () => {
      if (++reads === 1) {
        await gate.promise;
        throw new Error("network_unavailable");
      }
    };
    if (scope === "all") world.beforeSnapshot = beforeRead;
    else world.beforeSleepFeedSnapshot = beforeRead;
    try {
      world.http.length = 0;
      const first = refresh();
      await until(() => reads === 1, "first refresh is pending");
      const waiting = refresh();
      world.server.revision = "1";
      world.server.entries = [
        refreshSharedEntry(refreshEntry("recovered-feed", "feed")),
      ];
      gate.resolve();
      await Promise.all([first, waiting]);
      assert.equal(
        world.http.filter(({ url }) => url.endsWith(path)).length,
        2,
        "the explicit waiting refresh must perform its own read after failure",
      );
      assert.equal(c.result().sharedState.entries[0].id, "recovered-feed");
      assert.equal(c.result().error, null);
      assert.equal(c.result().ready, true);
      assert.equal(c.result().syncing, false);
      assert.equal(world.recordsSent.length, 0);
    } finally {
      gate.resolve();
      c.unmount();
    }
  });

for (const failed of [false, true])
  test(`a scoped refresh waiting on a ${failed ? "failed" : "successful"} full read ${failed ? "performs its own scoped read" : "reuses the covering read"}`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    const gate = deferred();
    world.beforeSnapshot = async () => {
      await gate.promise;
      if (failed) throw new Error("network_unavailable");
    };
    try {
      world.http.length = 0;
      const full = c.result().refresh();
      await until(
        () => world.http.some(({ url }) => url.endsWith("/snapshot")),
        "pending covering full read",
      );
      const scoped = c.result().refreshSleepFeed();
      world.server.revision = "1";
      world.server.entries = [
        refreshSharedEntry(refreshEntry("covered-feed", "feed")),
      ];
      gate.resolve();
      await Promise.all([full, scoped]);
      assert.equal(
        world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
        1,
      );
      assert.equal(
        world.http.filter(({ url }) => url.endsWith("/sleep-feed-snapshot"))
          .length,
        failed ? 1 : 0,
      );
      assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 1);
      assert.equal(c.result().sharedState.entries[0].id, "covered-feed");
      assert.equal(c.result().error, null);
      assert.equal(c.result().syncing, false);
    } finally {
      gate.resolve();
      c.unmount();
    }
  });

function refreshEntry(id, type, fields = {}) {
  return {
    id,
    type,
    start: "2026-09-01T01:00:00.000Z",
    note: "",
    ...(type === "feed" || type === "sleep"
      ? { end: "2026-09-01T01:30:00.000Z" }
      : {}),
    ...(type === "feed" ? { feedKind: "expressed", amount: 90 } : {}),
    ...(type === "diaper" ? { diaperKind: "wet" } : {}),
    ...fields,
  };
}
function refreshSharedEntry(entry, version = "1") {
  return { entry, version, recordedBy: "user-a", lastEditedBy: "user-a" };
}

function childrenWorld() {
  const world = makeWorld({ offline: false });
  const primary = "a1000000-0000-4000-8000-000000000001";
  const a = "a1000000-0000-4000-8000-000000000002";
  const b = "a1000000-0000-4000-8000-000000000003";
  const epoch = "a2000000-0000-4000-8000-000000000001";
  const replaceId = (value) =>
    JSON.parse(JSON.stringify(value).replaceAll("family-a", primary));
  world.identity = replaceId(world.identity);
  world.cachedIdentity = replaceId(world.cachedIdentity);
  world.server = replaceId(world.server);
  world.server.childDirectorySchemaVersion = 1;
  world.disk.set(world.account, JSON.stringify(replaceId(world.data.state)));
  const grant = {
    schemaVersion: 1,
    familyId: primary,
    userId: "user-a",
    membershipId: "grant-a",
    historyId: "history-a",
    role: "owner",
  };
  const child = (id, name) => ({
    id,
    epoch: id === primary ? id : epoch,
    isPrimary: id === primary,
    profile: { name, birthDate: "", sex: "unspecified" },
    profileVersion: "1",
    revision: "1",
    archivedAt: null,
  });
  const directory = {
    ...grant,
    canAddChild: true,
    canArchivePrimary: true,
    maxChildren: 10,
    children: [child(primary, "Original"), child(a, "A"), child(b, "B")],
  };
  const origin = `/v3/families/${primary}/children`;
  const records = {
    [a]: refreshSharedEntry(refreshEntry("same-feed", "feed", { amount: 90 })),
    [b]: refreshSharedEntry(refreshEntry("same-feed", "feed", { amount: 150 })),
  };
  const deletions = {};
  world.childRequest = async (url, envelope, ApiError) => {
    if (url === origin) return structuredClone(directory);
    const [id, route] = url.slice(origin.length + 1).split("/");
    // A repeated deletion returns its stored receipt after the child is gone.
    if (route === "delete" && deletions[envelope.operationId])
      return structuredClone(deletions[envelope.operationId]);
    const target = directory.children.find((item) => item.id === id);
    assert.ok(target);
    if (route === "delete") {
      assert.deepEqual(Object.keys(envelope).sort(), [
        "baseVersion",
        "childEpoch",
        "childId",
        "historyId",
        "membershipId",
        "operationId",
      ]);
      assert.equal(envelope.childId, id);
      assert.equal(envelope.childEpoch, target.epoch);
      assert.equal(envelope.baseVersion, target.profileVersion);
      assert.equal(
        world.read().childWorkspace.management.operationId,
        envelope.operationId,
      );
      await world.beforeChildDelete?.(envelope, ApiError);
      // The service keeps one child profile in every family.
      if (directory.children.filter((item) => !item.deletedAt).length <= 1)
        throw new ApiError("last_child", 409);
      const deletedAt = new Date().toISOString();
      if (target.isPrimary) {
        // The original profile remains as an archived, neutral placeholder.
        target.archivedAt = target.deletedAt = deletedAt;
        target.profile = { name: "Baby", birthDate: "", sex: "unspecified" };
        target.epoch =
          "a2000000-0000-4000-8000-" +
          String(Number(target.revision) + 1).padStart(12, "0");
        target.revision = target.profileVersion = String(
          Number(target.revision) + 1,
        );
        world.server.entries = [];
        world.server.revision = String(Number(world.server.revision) + 1);
      } else {
        directory.children.splice(directory.children.indexOf(target), 1);
        directory.deletedChildIds = [...(directory.deletedChildIds ?? []), id];
        delete records[id];
      }
      deletions[envelope.operationId] = { childId: id, deletedAt };
      const result = structuredClone(deletions[envelope.operationId]);
      await world.afterChildDelete?.(envelope, ApiError);
      return result;
    }
    if (route === "snapshot")
      return {
        ...grant,
        child: structuredClone(target),
        entries: records[id] ? [structuredClone(records[id])] : [],
        careRecords: [],
        extraRecords: structuredClone(world.additionalChildExtras?.[id] ?? []),
      };
    if (route === "avatar")
      return {
        ...grant,
        childId: id,
        childEpoch: target.epoch,
        avatar:
          world.additionalChildExtras?.[id]?.find(
            ({ record }) => record.kind === "avatar",
          ) ?? null,
      };
    if (route === "sleep-feed-snapshot")
      return {
        ...grant,
        childId: id,
        childEpoch: epoch,
        revision: target.revision,
        entries: records[id] ? [structuredClone(records[id])] : [],
      };
    if (route === "profile") {
      assert.equal(envelope.childId, id);
      assert.equal(envelope.childEpoch, target.epoch);
      assert.equal(envelope.baseVersion, target.profileVersion);
      target.profile = structuredClone(envelope.profile);
      target.revision = target.profileVersion = String(
        Number(target.revision) + 1,
      );
      return structuredClone(target);
    }
    if (route === "archive") {
      assert.equal(envelope.childId, id);
      assert.equal(envelope.childEpoch, target.epoch);
      assert.equal(envelope.baseVersion, target.profileVersion);
      assert.equal(
        world.read().childWorkspace.management.operationId,
        envelope.operationId,
      );
      await world.beforeChildArchive?.();
      target.archivedAt = envelope.archived ? new Date().toISOString() : null;
      target.epoch =
        "a2000000-0000-4000-8000-" +
        String(Number(target.revision) + 1).padStart(12, "0");
      target.revision = target.profileVersion = String(
        Number(target.revision) + 1,
      );
      return structuredClone(target);
    }
    assert.equal(route, "record-operations");
    assert.equal(envelope.childId, id);
    assert.equal(envelope.childEpoch, epoch);
    const pending = world.read().childWorkspace.views[`${id}:${epoch}`].records;
    assert.ok(
      pending.some(
        (q) => q.operation.operationId === envelope.operation.operationId,
      ),
    );
    if (world.beforeChildRecord) {
      const result = await world.beforeChildRecord(envelope, ApiError);
      if (result) return result;
    }
    target.revision = String(Number(target.revision) + 1);
    if (envelope.operation.collection === "extra") {
      world.additionalChildExtras ??= {};
      world.additionalChildExtras[id] = [
        {
          record: structuredClone(envelope.operation.extraRecord),
          version: target.revision,
          recordedBy: "user-a",
          lastEditedBy: "user-a",
        },
      ];
    } else
      records[id] = refreshSharedEntry(
        envelope.operation.entry,
        target.revision,
      );
    return {
      childId: id,
      childEpoch: epoch,
      operationId: envelope.operation.operationId,
      historyId: grant.historyId,
      revision: target.revision,
    };
  };
  return { world, primary, a, b, epoch, directory };
}

test("the settings editor saves a different child's profile and photo without switching the current child", async () => {
  const { world, a, b, epoch } = childrenWorld();
  const c = await boot(world);
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    await c.result().selectFamilyChild(b);
    const target = { id: a, epoch };
    const profile = { name: "Renamed A", birthDate: "", sex: "female" };
    await c.result().saveChildProfile(target, profile, "1");
    assert.deepEqual(
      {
        ...c.result().childDirectory.children.find(({ id }) => id === a)
          .profile,
      },
      profile,
    );
    const avatar = "data:image/jpeg;base64,/9j/AA==";
    await c.result().saveChildAvatar(target, avatar);
    await until(
      () => world.additionalChildExtras?.[a]?.[0].record.dataUrl === avatar,
      "A's photo write",
    );
    assert.equal(c.result().activeChild.id, b);
    assert.equal(c.result().sharedState.profile.name, "B");
    assert.equal(c.result().childAvatars[b], undefined);
    assert.equal(world.read().snapshot.extraRecords.length, 0);
    await assert.rejects(
      c.result().saveChildAvatar({ id: a, epoch: b }, null),
      /child_epoch_changed/,
    );
  } finally {
    c.unmount();
  }
});

test("a shared child write stays durable and scoped when selecting a sibling during its response", async () => {
  const { world, a, b, epoch } = childrenWorld();
  let c = await boot(world);
  const reply = deferred();
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "automatic roster discovery",
    );
    await c.result().selectFamilyChild(a);
    world.beforeChildRecord = () => reply.promise;
    const old = c.result();
    const entry = { ...old.sharedState.entries[0], amount: 120 };
    await old.saveRecord("entry", entry, "1");
    await until(
      () => world.http.some(({ operation }) => operation?.childId === a),
      "A's scoped write",
    );
    await c.result().selectFamilyChild(b);
    assert.equal(c.result().sharedState.entries[0].amount, 150);
    assert.equal(
      world.read().childWorkspace.views[`${a}:${epoch}`].records[0].status,
      "pending",
    );
    await assert.rejects(
      () => old.saveRecord("entry", entry, "1"),
      /child_epoch_changed/,
    );
    reply.resolve();
    await until(
      () =>
        world.read().childWorkspace.views[`${a}:${epoch}`].records.length === 0,
      "A's confirmed revision",
    );
    assert.equal(c.result().sharedState.entries[0].amount, 150);
    assert.equal(
      world.read().snapshot.entries.length,
      0,
      "Legacy primary was left intact",
    );
    assert.equal(
      world.read().childWorkspace.views[`${a}:${epoch}`].snapshot.entries[0]
        .entry.amount,
      120,
    );
    c.unmount();
    c = await boot(world);
    assert.equal(c.result().activeChild?.id, b);
    assert.equal(c.result().sharedState.entries[0].amount, 150);
  } finally {
    reply.resolve();
    c.unmount();
  }
});

test("a mismatched child receipt stays pending and a record-level denial does not revoke the family", async () => {
  const { world, a, b, epoch } = childrenWorld();
  const c = await boot(world);
  try {
    await c.result().openChildDirectory();
    await c.result().selectFamilyChild(a);
    world.beforeChildRecord = async ({ operation }) => ({
      childId: b,
      childEpoch: epoch,
      operationId: operation.operationId,
      historyId: "history-a",
      revision: "2",
    });
    await c
      .result()
      .saveRecord(
        "entry",
        { ...c.result().sharedState.entries[0], amount: 110 },
        "1",
      );
    await until(
      () => c.result().error === "child_epoch_changed",
      "a mismatched receipt is rejected",
    );
    const key = `${a}:${epoch}`;
    const saved = world.read().childWorkspace.views[key].records[0];
    assert.equal(saved.status, "pending");
    world.beforeChildRecord = async (_, ApiError) => {
      throw new ApiError("record_forbidden", 403);
    };
    await c.result().refreshSleepFeed();
    await until(
      () => c.result().recordConflicts.length === 1,
      "record-level failure",
    );
    const failed = world.read().childWorkspace.views[key].records[0];
    assert.equal(failed.operation.operationId, saved.operation.operationId);
    assert.equal(failed.error, "record_forbidden");
    assert.equal(c.result().ready, true);
    assert.equal(c.result().activeChild?.id, a);
  } finally {
    c.unmount();
  }
});

test("the last shared child is hidden after archival is confirmed and is selectable after restoration", async () => {
  const { world, primary, directory } = childrenWorld();
  for (const child of directory.children.slice(1))
    child.archivedAt = new Date().toISOString();
  world.server.entries = [
    refreshSharedEntry(refreshEntry("original-feed", "feed")),
  ];
  const c = await boot(world);
  const archive = deferred();
  try {
    await until(() => c.result().childDirectory !== null, "the family roster");
    assert.equal(c.result().activeChild?.id, primary);
    const originalNativeWorkspace = c.result().getWatchState().workspaceKey;
    world.beforeChildArchive = () => archive.promise;
    const saving = c.result().archiveFamilyChild(primary, true);
    await until(
      () => world.http.some(({ url }) => url.endsWith("/archive")),
      "archival request",
    );
    assert.equal(c.result().activeChild?.id, primary);
    assert.equal(c.result().sharedState.entries[0].id, "original-feed");
    archive.resolve();
    await saving;
    assert.equal(c.result().activeChild, null);
    assert.equal(c.result().sharedState, null);
    assert.equal(c.result().getWatchState().readableState, null);
    assert.equal(world.read().snapshot.entries[0].entry.id, "original-feed");
    await c.result().archiveFamilyChild(primary, false);
    assert.equal(c.result().activeChild?.id, primary);
    assert.equal(c.result().sharedState.entries[0].id, "original-feed");
    assert.notEqual(
      c.result().getWatchState().workspaceKey,
      originalNativeWorkspace,
    );
  } finally {
    archive.resolve();
    c.unmount();
  }
});

test("the family admin permanently removes a sibling only after the service confirms it", async () => {
  const { world, primary, a, b, epoch, directory } = childrenWorld();
  const c = await boot(world);
  const confirm = deferred();
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    // Without the advertised capability nothing is sent.
    await assert.rejects(
      c.result().deleteFamilyChild(a),
      /child_deletion_disabled/,
    );
    assert.equal(
      world.http.some(({ url }) => url.endsWith("/delete")),
      false,
    );
    directory.canDeleteChild = true;
    await c.result().openChildDirectory();
    await c.result().selectFamilyChild(a);
    assert.equal(c.result().sharedState.entries[0].amount, 90);
    assert.ok(world.read().childWorkspace.views[`${a}:${epoch}`]);

    world.beforeChildDelete = () => confirm.promise;
    const removing = c.result().deleteFamilyChild(a);
    await until(
      () => world.http.some(({ url }) => url.endsWith(`/${a}/delete`)),
      "deletion request",
    );
    // Not optimistic: the child and its cached history stay until confirmed.
    assert.equal(c.result().activeChild?.id, a);
    assert.ok(world.read().childWorkspace.views[`${a}:${epoch}`]);
    assert.equal(c.result().childManagementPending, true);
    confirm.resolve();
    await removing;

    assert.deepEqual(
      c.result().childDirectory.children.map(({ id }) => id),
      [primary, b],
    );
    assert.deepEqual(c.result().childDirectory.deletedChildIds, [a]);
    assert.equal(c.result().activeChild?.id, primary);
    assert.equal(c.result().childManagementPending, false);
    const saved = world.read().childWorkspace;
    assert.equal(saved.management, undefined);
    assert.equal(
      Object.keys(saved.views).some((key) => key.startsWith(a)),
      false,
    );
    assert.deepEqual(saved.directory.deletedChildIds, [a]);
    // The sibling and the original profile are untouched.
    await c.result().selectFamilyChild(b);
    assert.equal(c.result().sharedState.entries[0].amount, 150);
    await assert.rejects(c.result().deleteFamilyChild(a), /child_unavailable/);
  } finally {
    confirm.resolve();
    c.unmount();
  }
});

test("a hidden shared child can be removed and an interrupted removal resumes with the same operation after a restart", async () => {
  const { world, a, directory } = childrenWorld();
  directory.canDeleteChild = true;
  directory.children.find(({ id }) => id === a).archivedAt =
    new Date().toISOString();
  let c = await boot(world);
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    // The service commits, but its reply never reaches this phone.
    world.afterChildDelete = (_envelope, ApiError) => {
      world.afterChildDelete = undefined;
      throw new ApiError("network_unavailable");
    };
    await assert.rejects(
      c.result().deleteFamilyChild(a),
      /network_unavailable/,
    );
    const pending = world.read().childWorkspace.management;
    assert.ok(pending.path.endsWith(`/${a}/delete`));
    assert.deepEqual(Object.keys(pending.fields).sort(), [
      "baseVersion",
      "childEpoch",
      "childId",
    ]);
    assert.equal(c.result().childManagementPending, true);
    // The child is still listed locally because nothing was confirmed.
    assert.equal(
      c.result().childDirectory.children.some(({ id }) => id === a),
      true,
    );

    // The saved intent survives an app restart and is the only way to resume.
    c.unmount();
    c = await boot(world);
    await until(
      () => c.result().childManagementPending === true,
      "the restored removal intent",
    );
    await c.result().retryChildManagement();
    const sent = world.http.filter(({ url }) => url.endsWith("/delete"));
    assert.equal(sent.length, 2);
    assert.equal(sent[0].operation.operationId, pending.operationId);
    assert.equal(sent[1].operation.operationId, pending.operationId);
    assert.equal(
      c.result().childDirectory.children.some(({ id }) => id === a),
      false,
    );
    assert.equal(world.read().childWorkspace.management, undefined);
  } finally {
    c.unmount();
  }
});

test("the admin cannot remove a family's last child, and a refusal from the service changes nothing", async () => {
  const { world, primary, a, b, directory } = childrenWorld();
  directory.canDeleteChild = true;
  const c = await boot(world);
  const deletes = () =>
    world.http.filter(({ url }) => url.endsWith("/delete")).length;
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    // The service is authoritative: another device may already have removed
    // the siblings this phone still lists.
    world.beforeChildDelete = (_envelope, ApiError) => {
      world.beforeChildDelete = undefined;
      throw new ApiError("last_child", 409);
    };
    await assert.rejects(c.result().deleteFamilyChild(a), /last_child/);
    assert.equal(deletes(), 1);
    assert.equal(world.read().childWorkspace.management, undefined);
    assert.equal(c.result().childManagementPending, false);
    assert.equal(c.result().childDirectory.children.length, 3);

    await c.result().deleteFamilyChild(a);
    await c.result().deleteFamilyChild(primary);
    assert.equal(deletes(), 3);
    // Only B is left. The deleted original's placeholder is not a child.
    assert.equal(c.result().activeChild?.id, b);
    await assert.rejects(c.result().deleteFamilyChild(b), /last_child/);
    assert.equal(deletes(), 3);
    assert.equal(world.read().childWorkspace.management, undefined);
    assert.equal(
      c.result().childDirectory.children.some(({ id }) => id === b),
      true,
    );
    // The fake service enforces the same rule if a request does arrive.
    assert.equal(
      directory.children.filter((item) => !item.deletedAt).length,
      1,
    );
  } finally {
    c.unmount();
  }
});

test("another member's device erases a removed sibling and its unsent records on the next directory read", async () => {
  const { world, a, b, epoch, directory } = childrenWorld();
  const c = await boot(world);
  const held = deferred();
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    await c.result().selectFamilyChild(a);
    // Leave one write for A unsent on this device.
    world.beforeChildRecord = (_envelope, ApiError) =>
      held.promise.then(() => {
        throw new ApiError("network_unavailable");
      });
    const entry = { ...c.result().sharedState.entries[0], amount: 120 };
    await c.result().saveRecord("entry", entry, "1");
    await until(
      () => world.http.some(({ operation }) => operation?.childId === a),
      "A's scoped write",
    );
    held.resolve();
    await until(
      () =>
        world.read().childWorkspace.views[`${a}:${epoch}`]?.records?.length ===
        1,
      "A's queued record",
    );
    world.beforeChildRecord = undefined;

    // The admin removes A from another phone.
    directory.children.splice(
      directory.children.findIndex(({ id }) => id === a),
      1,
    );
    directory.deletedChildIds = [a];
    await c.result().openChildDirectory();

    assert.equal(
      c.result().childDirectory.children.some(({ id }) => id === a),
      false,
    );
    assert.notEqual(c.result().activeChild?.id, a);
    assert.equal(
      Object.keys(world.read().childWorkspace.views).some((key) =>
        key.startsWith(a),
      ),
      false,
    );
    await c.result().selectFamilyChild(b);
    assert.equal(c.result().sharedState.entries[0].amount, 150);
    await assert.rejects(c.result().selectFamilyChild(a), /child_unavailable/);
  } finally {
    held.resolve();
    c.unmount();
  }
});

test("removing the original shared child keeps only a neutral placeholder and clears its history", async () => {
  const { world, primary, a, directory } = childrenWorld();
  directory.canDeleteChild = true;
  world.server.entries = [
    refreshSharedEntry(refreshEntry("original-feed", "feed")),
  ];
  const c = await boot(world);
  try {
    await until(() => c.result().childDirectory !== null, "the family roster");
    assert.equal(c.result().activeChild?.id, primary);
    assert.equal(c.result().sharedState.entries[0].id, "original-feed");

    await c.result().deleteFamilyChild(primary);

    const placeholder = c
      .result()
      .childDirectory.children.find(({ id }) => id === primary);
    assert.ok(placeholder.deletedAt);
    assert.ok(placeholder.archivedAt);
    // A neutral default, never the removed child's name.
    assert.equal(placeholder.profile.name, "Baby");
    // Recording moves to a remaining sibling; the original is never offered.
    assert.equal(c.result().activeChild?.id, a);
    assert.equal(c.result().getWatchState().readableState, null);
    await assert.rejects(
      c.result().selectFamilyChild(primary),
      /child_unavailable/,
    );
    await assert.rejects(
      c.result().deleteFamilyChild(primary),
      /child_unavailable/,
    );
    await until(
      () => world.read().snapshot.entries.length === 0,
      "the emptied original history",
    );
    assert.equal((world.read().records ?? []).length, 0);
  } finally {
    c.unmount();
  }
});

test("sibling portraits are available before opening their record histories", async () => {
  const { world, a, b, directory } = childrenWorld();
  const urls = {
    [a]: "data:image/jpeg;base64,/9j/AA==",
    [b]: "data:image/jpeg;base64,/9j/AQ==",
  };
  world.additionalChildExtras = Object.fromEntries(
    [a, b].map((id) => [
      id,
      [
        {
          record: { kind: "avatar", id: "avatar", dataUrl: urls[id] },
          version: "image-one",
          recordedBy: "user-a",
          lastEditedBy: "user-a",
        },
      ],
    ]),
  );
  directory.children
    .filter((child) => !child.isPrimary)
    .forEach((child) => {
      child.avatarVersion = "image-one";
    });
  const c = await boot(world);
  try {
    await until(
      () =>
        c.result().childAvatars[b] === urls[b] &&
        c.result().childAvatars[a] === urls[a],
      "both scoped portraits",
    );
    assert.equal(
      world.http.filter(
        ({ url }) => url.startsWith("/v3/") && url.endsWith("/snapshot"),
      ).length,
      0,
    );
    await c.result().openChildDirectory();
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/avatar")).length,
      2,
    );
  } finally {
    c.unmount();
  }
});

test("the phone follows selection and drains a lock-screen tap into the captured sibling after switching", async () => {
  const { world, a, b, epoch } = childrenWorld();
  world.server.watchRecordingEnabled = true;
  const c = await boot(world);
  try {
    await until(() => c.result().childDirectory !== null, "the family roster");
    const watch = c.result().getWatchState().workspaceKey;
    await c.result().selectFamilyChild(a);
    const first = c.result().getPhoneCompanionState();
    assert.equal(first.readableState.entries[0].amount, 90);
    const timestamp = new Date().toISOString();
    const command = {
      schemaVersion: 1,
      source: "sleep-control",
      workspaceKey: first.workspaceKey,
      commandId: "a3000000-0000-4000-8000-000000000010",
      recordId: "sleep-for-a",
      generation: 1,
      createdAt: timestamp,
      kind: "create",
      entry: { id: "sleep-for-a", type: "sleep", start: timestamp, note: "" },
    };
    await c.result().selectFamilyChild(b);
    assert.equal(
      c.result().getPhoneCompanionState().readableState.entries[0].amount,
      150,
    );
    assert.equal(c.result().getWatchState().workspaceKey, watch);
    assert.notEqual(
      c.result().getPhoneCompanionState().workspaceKey,
      first.workspaceKey,
    );
    world.offline = true;
    const receipt = await c.result().applyWatchCommand(command);
    assert.equal(receipt.status, "pending");
    assert.equal(receipt.source, "sleep-control");
    assert.equal(
      world.read().childWorkspace.views[`${a}:${epoch}`].records[0].operation
        .recordId,
      command.recordId,
    );
    assert.equal(
      world.read().childWorkspace.views[`${b}:${epoch}`].records.length,
      0,
    );
    assert.equal(
      c
        .result()
        .sharedState.entries.some((entry) => entry.id === command.recordId),
      false,
    );
    assert.equal(
      c
        .result()
        .getCompanionReceipts()
        .some((item) => item.commandId === command.commandId),
      true,
    );
    await assert.rejects(
      () => c.result().applyWatchCommand({ ...command, source: undefined }),
      /membership_changed/,
    );
  } finally {
    c.unmount();
  }
});

test("device reminder opt-in loads unvisited children and archive removes only the archived rule", async () => {
  const { world, a, b, directory } = childrenWorld();
  world.additionalChildExtras = Object.fromEntries(
    [a, b].map((id) => [
      id,
      [
        {
          record: {
            id: "auto",
            kind: "reminder",
            settings: {
              kind: "feed",
              mode: "after-feed",
              title: "Feed",
              minutes: 30,
              dailyTime: "",
              silent: true,
            },
          },
          version: "1",
          recordedBy: "user-a",
          lastEditedBy: "user-a",
        },
      ],
    ]),
  );
  directory.children
    .filter((child) => !child.isPrimary)
    .forEach((child) => {
      child.hasReminders = true;
    });
  const c = await boot(world);
  try {
    await until(() => c.result().childDirectory !== null, "the family roster");
    await c.result().setNotificationsEnabled(true);
    await until(
      () => Object.keys(world.read().childWorkspace.views).length === 2,
      "both reminder snapshots",
    );
    c.result();
    c.flushEffects();
    await until(
      () => world.notificationCalls.some((call) => call.children?.length === 2),
      "two-child delivery",
    );
    const delivered = world.notificationCalls
      .filter((call) => call.kind === "sync")
      .at(-1);
    assert.deepEqual(
      delivered.children.map((child) => child.entries[0].amount),
      [90, 150],
    );
    await c.result().archiveFamilyChild(b, true);
    c.result();
    c.flushEffects();
    await until(
      () =>
        world.notificationCalls.filter((call) => call.kind === "sync").at(-1)
          ?.children.length === 1,
      "delivery only for live child",
    );
    assert.equal(
      world.notificationCalls.filter((call) => call.kind === "sync").at(-1)
        .children[0].entries[0].amount,
      90,
    );
  } finally {
    c.unmount();
  }
});

test("shared AI keeps each child's scope and ignores a job reply after switching siblings", async () => {
  const { world, a, b, epoch } = childrenWorld();
  const c = await boot(world);
  const job = deferred();
  const signal = new AbortController().signal;
  const jobId = "a3000000-0000-4000-8000-000000000001";
  let supportsChildScope = false;
  world.aiJobRequest = async (url) => {
    if (url.endsWith("/capabilities"))
      return {
        enabled: true,
        ...(supportsChildScope ? { childScopeVersion: 1 } : {}),
      };
    return job.promise;
  };
  try {
    await until(() => c.result().childDirectory !== null, "family roster");
    assert.equal(c.result().aiSleepAccess.scope.childId, undefined);
    await c.result().selectFamilyChild(a);
    const first = c.result().aiSleepAccess;
    assert.equal(first.scope.childId, a);
    assert.equal(first.scope.childEpoch, epoch);
    assert.equal((await first.jobs.capabilities(signal)).enabled, false);
    supportsChildScope = true;
    assert.equal((await first.jobs.capabilities(signal)).enabled, true);
    const late = assert.rejects(
      first.jobs.get(jobId, signal),
      /session_changed/,
    );
    await until(
      () => world.http.some(({ url }) => url.endsWith(jobId)),
      "first child's pending job read",
    );
    await c.result().selectFamilyChild(b);
    const second = c.result().aiSleepAccess;
    assert.equal(second.scope.childId, b);
    assert.notEqual(second.consentScope, first.consentScope);
    await assert.rejects(
      second.jobs.submit({ request: first.scope }, signal),
      /session_changed/,
    );
    await assert.rejects(first.jobs.get(jobId, signal), /session_changed/);
    job.resolve({ status: "completed" });
    await late;
    await c.result().selectFamilyChild(a);
    assert.equal(c.result().aiSleepAccess.consentScope, first.consentScope);
  } finally {
    job.resolve();
    c.unmount();
  }
});

test("a cached family opens through its live token and full snapshot without an account lookup", async () => {
  const world = makeWorld({ offline: false, userId: recognizedUserId });
  world.tokenSession = {
    status: "token_valid",
    userId: recognizedUserId,
    accountAccess: "pending",
    familyAccess: "pending",
  };
  const token = deferred(),
    family = deferred();
  world.beforeRecognize = () => token.promise;
  world.beforeSnapshot = () => family.promise;
  const c = world.mount();
  try {
    await until(
      () => world.http.some(({ url }) => url === "/v1/session"),
      "token check after cache restore",
    );
    assert.ok(c.result().sharedState);
    assert.equal(c.result().aiSleepAccess, null);
    assert.deepEqual(
      world.http.map(({ url }) => url),
      ["/v1/session"],
    );
    token.resolve();
    await until(
      () => world.http.some(({ url }) => url.endsWith("/snapshot")),
      "verified subject requests family",
    );
    assert.equal(c.result().aiSleepAccess, null);
    family.resolve();
    await until(() => !c.result().syncing, "authorized family read");
    assert.equal(c.result().authStatus, "authenticated");
    assert.ok(c.result().aiSleepAccess);
    assert.deepEqual(
      world.http.map(({ url }) => url),
      ["/v1/session", "/v2/families/family-a/snapshot"],
    );
  } finally {
    token.resolve();
    family.resolve();
    c.unmount();
  }
});

test("cold restore discovers a replacement membership once and never sends the old outbox", async () => {
  const world = makeWorld({
    offline: false,
    queued: true,
    userId: recognizedUserId,
  });
  world.tokenSession = {
    status: "token_valid",
    userId: recognizedUserId,
    accountAccess: "pending",
    familyAccess: "pending",
  };
  world.identity.families[0].membershipId = "replacement";
  world.server.family.membershipId = "replacement";
  world.server.members[0].membershipId = "replacement";
  const c = world.mount();
  try {
    await until(
      () =>
        c.result().fullSnapshot?.family.membershipId === "replacement" &&
        !c.result().syncing,
      "replacement family confirmed",
    );
    assert.deepEqual(
      world.http.map(({ url, reason }) => reason ?? url),
      [
        "/v1/session",
        "/v2/families/family-a/snapshot",
        "recovery",
        "/v2/families/family-a/snapshot",
      ],
    );
    assert.equal(world.read().queue.length, 0);
    assert.equal(world.feedsSent.length, 0);
    assert.equal(c.result().authStatus, "authenticated");
  } finally {
    c.unmount();
  }
});

test("opening Family Sharing checks invitations immediately and shares a pending account refresh", async () => {
  const world = ownerWorld();
  world.now = Date.now();
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.changeAppState("background");
    world.changeAppState("active");
    await tick();
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 0);
    world.beforeIdentify = () => gate.promise;
    world.familyScreenVisible = true;
    c.result();
    c.flushEffects();
    await until(
      () => world.http.some(({ url }) => url === "/v1/me"),
      "immediate invitation lookup",
    );
    const manual = c.result().refresh();
    world.identity.pendingInvitations[0].id = "fresh-invite";
    gate.resolve();
    await manual;
    assert.equal(c.result().inbox[0].id, "fresh-invite");
    assert.deepEqual(
      world.http
        .filter(({ url }) => url === "/v1/me")
        .map(({ reason }) => reason),
      ["family_open"],
    );
    world.now += 30_000;
    world.runIntervals();
    await until(() => !c.result().syncing, "visible inbox poll");
    assert.deepEqual(
      world.http
        .filter(({ url }) => url === "/v1/me")
        .map(({ reason }) => reason),
      ["family_open", "poll"],
    );
    world.familyScreenVisible = false;
    c.result();
    c.flushEffects();
    world.http.length = 0;
    world.now += 599_999;
    world.runIntervals();
    await tick();
    assert.deepEqual(world.http, []);
    world.now++;
    world.runIntervals();
    await until(() => !c.result().syncing, "ten minute check");
    assert.deepEqual(
      world.http.map(({ reason }) => reason),
      ["poll"],
    );
    await c.result().refresh();
    assert.deepEqual(
      world.http.map(({ reason }) => reason),
      ["poll", "manual"],
    );
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("a silent refresh push reads the family in the background through the ordinary path, and only then", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  world.fullEtag = '"full-0"';
  const c = await boot(world);
  try {
    await until(() => !c.result().syncing, "initial read");
    world.changeAppState("background");
    world.http.length = 0;
    world.server.revision = "1";
    world.fullEtag = '"full-1"';
    world.server.entries = [
      refreshSharedEntry(refreshEntry("partner-feed", "feed")),
    ];
    // Polling stays foreground-only.
    world.now += 60_000;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);

    assert.equal(c.result().lastBackgroundRefreshAt, null);
    assert.equal(await world.backgroundRefresh(), "new");
    assert.deepEqual(
      world.http.map(({ url, etag }) => [url, etag]),
      [["/v2/families/family-a/snapshot", '"full-0"']],
    );
    // Today can show when this happened, and it survives a restart.
    assert.equal(typeof world.lastBackgroundRefresh, "number");
    await until(
      () => c.result().lastBackgroundRefreshAt === world.lastBackgroundRefresh,
      "background refresh time",
    );
    assert.deepEqual(
      Array.from(c.result().sharedState.entries, ({ id }) => id),
      ["partner-feed"],
    );
    // The allowance ends with the read.
    world.http.length = 0;
    world.now += 60_000;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);

    // A connection failure in the background is not shown as an error.
    world.offline = true;
    assert.equal(await world.backgroundRefresh(), "none");
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
  assert.equal(world.backgroundRefresh, null, "handler removed on unmount");
});

test("a silent refresh push does nothing after sign-out", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await until(() => !c.result().syncing, "initial read");
    await c.result().signOut();
    world.changeAppState("background");
    world.http.length = 0;
    assert.equal(await world.backgroundRefresh(), "none");
    assert.equal(world.http.length, 0);
  } finally {
    c.unmount();
  }
});

test("verified family polling uses one conditional request every thirty seconds and imports the complete workspace", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  world.fullEtag = '"full-0"';
  const c = await boot(world);
  try {
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 1);
    world.http.length = 0;
    world.server.revision = "1";
    world.fullEtag = '"full-1"';
    world.server.profile.name = "Updated shared profile";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("partner-feed", "feed")),
      refreshSharedEntry(refreshEntry("partner-sleep", "sleep")),
      refreshSharedEntry(refreshEntry("partner-diaper", "diaper")),
    ];
    world.now += 29_999;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);
    world.now++;
    world.runIntervals();
    world.runIntervals();
    await until(() => !c.result().syncing, "one coalesced workspace poll");
    assert.deepEqual(
      world.http.map(({ url, etag }) => [url, etag]),
      [["/v2/families/family-a/snapshot", '"full-0"']],
    );
    assert.equal(c.result().sharedState.profile.name, "Updated shared profile");
    assert.deepEqual(
      Array.from(c.result().sharedState.entries, ({ id }) => id).sort(),
      ["partner-diaper", "partner-feed", "partner-sleep"],
    );
    const snapshot = c.result().fullSnapshot;
    world.http.length = 0;
    world.now += 30_000;
    world.runIntervals();
    await until(() => !c.result().syncing, "unchanged workspace poll");
    assert.deepEqual(
      world.http.map(({ url, etag }) => [url, etag]),
      [["/v2/families/family-a/snapshot", '"full-1"']],
    );
    assert.equal(c.result().fullSnapshot, snapshot);
    assert.equal(
      world.read().watchVerifiedAt,
      new Date(world.now).toISOString(),
    );
    assert.equal(c.result().ready, true);
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

for (const context of ["unverified", "no family"])
  test(`family polling retains identity discovery for ${context} context`, async () => {
    const world = context === "no family" ? ownerWorld() : makeWorld();
    world.now = Date.now();
    const c = await boot(world);
    try {
      world.offline = false;
      if (context === "no family")
        world.identity.pendingInvitations[0].id = "new-invitation";
      world.http.length = 0;
      world.now += 30_000;
      world.runIntervals();
      if (context === "no family") {
        await tick();
        assert.deepEqual(
          world.http,
          [],
          "no invitation lookup after thirty seconds outside Family Sharing",
        );
        world.now += 570_000;
        world.runIntervals();
      }
      await until(() => !c.result().syncing, "identity discovery poll");
      assert.deepEqual(
        world.http.map(({ url }) => url),
        context === "no family"
          ? ["/v1/me"]
          : ["/v1/me", "/v2/families/family-a/snapshot"],
      );
      assert.equal(c.result().authStatus, "authenticated");
      assert.equal(c.result().ready, true);
      assert.equal(c.result().error, null);
      if (context === "no family") {
        assert.equal(c.result().snapshot, null);
        assert.equal(c.result().inbox[0].id, "new-invitation");
      } else assert.equal(c.result().fullSnapshot.family.id, "family-a");
    } finally {
      c.unmount();
    }
  });

for (const trigger of ["manual refresh", "foreground return"])
  test(`a ${trigger} waiting on family polling fetches only the outstanding data`, async () => {
    const world = makeWorld({ offline: false });
    world.now = Date.now();
    const c = await boot(world);
    const gate = deferred();
    try {
      world.http.length = 0;
      world.now += 30_000;
      world.beforeSnapshot = () => gate.promise;
      world.runIntervals();
      await until(() => c.result().syncing, "workspace poll is in flight");
      world.identity.user.displayName = "Refreshed account name";
      world.server.profile.name = "Partner update";
      let refresh;
      if (trigger === "manual refresh") refresh = c.result().refresh();
      else {
        world.changeAppState("background");
        world.changeAppState("active");
      }
      await tick();
      assert.deepEqual(
        world.http.map(({ url }) => url),
        ["/v2/families/family-a/snapshot"],
      );
      gate.resolve();
      await refresh;
      await until(
        () =>
          c.result().sharedState?.profile.name === "Partner update" &&
          (trigger !== "manual refresh" ||
            c.result().user.displayName === "Refreshed account name") &&
          !c.result().syncing,
        "full account refresh completes after polling",
      );
      assert.deepEqual(
        world.http.map(({ url }) => url),
        trigger === "foreground return"
          ? ["/v2/families/family-a/snapshot"]
          : [
              "/v2/families/family-a/snapshot",
              "/v1/me",
              "/v2/families/family-a/snapshot",
            ],
      );
      assert.equal(c.result().ready, true);
      assert.equal(c.result().error, null);
    } finally {
      gate.resolve();
      c.unmount();
    }
  });

test("a manual account refresh still runs when foreground and manual both wait on a sleep/feed read", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const scoped = deferred();
  const full = deferred();
  try {
    world.http.length = 0;
    world.beforeSleepFeedSnapshot = () => scoped.promise;
    world.beforeSnapshot = () => full.promise;
    const pull = c.result().refreshSleepFeed();
    await until(
      () => world.http.some(({ url }) => url.endsWith("/sleep-feed-snapshot")),
      "scoped read starts",
    );
    world.changeAppState("background");
    world.changeAppState("active");
    const manual = c.result().refresh();
    world.identity.user.displayName = "New account name";
    scoped.resolve();
    await until(
      () => world.http.some(({ url }) => url.endsWith("/snapshot")),
      "foreground family read starts",
    );
    full.resolve();
    await Promise.all([pull, manual]);
    assert.deepEqual(
      world.http
        .filter(({ url }) => url === "/v1/me")
        .map(({ reason }) => reason),
      ["manual"],
    );
    assert.equal(c.result().user.displayName, "New account name");
  } finally {
    scoped.resolve();
    full.resolve();
    c.unmount();
  }
});

test("a sleep-feed save arriving during family polling drains without another identity or preflight read", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.now += 30_000;
    world.beforeSnapshot = () => gate.promise;
    world.runIntervals();
    await until(() => c.result().syncing, "workspace poll is in flight");
    const entry = refreshEntry("saved-during-poll", "feed");
    await c.result().saveRecord("entry", entry);
    const queued = structuredClone(world.read().records[0].operation);
    assert.equal(world.recordsSent.length, 0);
    gate.resolve();
    await until(
      () => !c.result().syncing && c.result().recordPending.length === 0,
      "poll reconciles the durable save",
    );
    await tick();
    assert.deepEqual(
      world.http.map(({ url }) => url),
      [
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/snapshot",
      ],
    );
    assert.deepEqual(world.recordsSent, [
      { operation: queued, durablySaved: true },
    ]);
    assert.equal(c.result().sharedState.entries[0].id, entry.id);
    assert.equal(c.result().error, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("family polling applies a server role downgrade without relying on a separate identity response", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  const c = await boot(world);
  try {
    world.http.length = 0;
    world.server.revision = "1";
    world.server.family.role = "caregiver";
    world.server.members[0].role = "caregiver";
    world.now += 30_000;
    world.runIntervals();
    await until(
      () => !c.result().syncing,
      "role downgrade from workspace poll",
    );
    assert.deepEqual(
      world.http.map(({ url }) => url),
      ["/v2/families/family-a/snapshot"],
    );
    assert.equal(c.result().fullSnapshot.family.role, "caregiver");
    assert.equal(world.cachedIdentity.families[0].role, "caregiver");
    assert.equal(world.read().snapshot.family.role, "caregiver");
    assert.equal(c.result().ready, true);
    assert.equal(c.result().error, null);
    await assert.rejects(
      c.result().createInvitation("new@example.invalid"),
      /owner_required/,
    );
    assert.equal(
      world.http.length,
      1,
      "downgraded role must not dispatch an owner operation",
    );
  } finally {
    c.unmount();
  }
});

for (const [status, code] of [
  [401, "sign_in_required"],
  [403, "membership_revoked"],
  [410, "account_deleted"],
])
  test(`family polling honors ${status} ${code} before dispatching a queued write`, async () => {
    const world = makeWorld({ offline: false });
    world.now = Date.now();
    const c = await boot(world);
    const gate = deferred();
    try {
      world.http.length = 0;
      world.now += 30_000;
      world.beforeSnapshot = () => gate.promise;
      world.snapshotError = { status, code };
      world.runIntervals();
      await until(() => c.result().syncing, "workspace poll is in flight");
      await c
        .result()
        .saveRecord("entry", refreshEntry("must-not-send", "feed"));
      gate.resolve();
      await until(
        () => !c.result().syncing && c.result().error === code,
        "authoritative denial",
      );
      await tick();
      assert.equal(c.result().ready, false);
      assert.equal(c.result().sharedState, null);
      assert.equal(c.result().aiSleepAccess, null);
      assert.equal(world.recordsSent.length, 0);
      assert.equal(world.feedsSent.length, 0);
      assert.equal(world.authSignOutCalls, 0);
      if (status === 401) {
        const count = world.http.length;
        world.now += 300_000;
        world.runIntervals();
        await tick();
        assert.equal(
          world.http.length,
          count,
          "401 must pause automatic retries",
        );
        assert.equal(
          world.read().records[0].operation.recordId,
          "must-not-send",
        );
      } else assert.equal(c.result().snapshot, null);
    } finally {
      gate.resolve();
      c.unmount();
    }
  });

test("an unchanged full refresh renews only complete-cache verification and permits timer preflight without merging a response body", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  world.fullEtag = '"full-0"';
  const c = await boot(world);
  try {
    const before = structuredClone(world.read());
    const snapshot = c.result().fullSnapshot;
    const revision = c.result().companionRevision;
    world.now += 60_000;
    world.http.length = 0;
    const timer = await c.result().refreshActiveTimer("sleep");
    assert.deepEqual(
      world.http
        .filter(({ url }) => url.endsWith("/snapshot"))
        .map(({ etag }) => etag),
      ['"full-0"'],
    );
    assert.equal(c.result().fullSnapshot, snapshot);
    assert.notEqual(c.result().companionRevision, revision);
    const after = world.read();
    assert.equal(after.watchVerifiedAt, new Date(world.now).toISOString());
    assert.deepEqual(
      { ...after, watchVerifiedAt: before.watchVerifiedAt },
      before,
    );
    assert.equal(timer.refreshed, true);
    assert.equal(timer.activeId, null);
    assert.equal(
      c.result().watchExpiresAt,
      new Date(world.now + 24 * 60 * 60 * 1000).toISOString(),
    );
    assert.equal(c.result().ready, true);
    assert.equal(c.result().error, null);
    await c.result().refresh();
    assert.equal(world.http.at(-1).etag, '"full-0"');
  } finally {
    c.unmount();
  }
});

test("an older server without full ETags still downloads a full response on each refresh", async () => {
  const world = makeWorld({ offline: false });
  world.fullEtag = null;
  const c = await boot(world);
  try {
    world.http.length = 0;
    await c.result().refresh();
    world.server.revision = "1";
    world.server.profile.name = "Fresh compatible profile";
    await c.result().refresh();
    assert.deepEqual(
      world.http
        .filter(({ url }) => url.endsWith("/snapshot"))
        .map(({ etag }) => etag),
      [null, null],
    );
    assert.equal(
      c.result().sharedState.profile.name,
      "Fresh compatible profile",
    );
    assert.equal(c.result().fullSnapshot.revision, "1");
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

test("a scoped update invalidates the full validator and a stale full body cannot renew full-cache verification", async () => {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  world.fullEtag = '"full-0"';
  const c = await boot(world);
  try {
    const verifiedAt = world.read().watchVerifiedAt;
    world.server.revision = "2";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("scope-newer-feed", "feed"), "2"),
    ];
    await c.result().refreshSleepFeed();
    assert.equal(world.read().acknowledgedRevision, "2");
    world.server.revision = "1";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("stale-full-feed", "feed"), "1"),
    ];
    world.fullEtag = '"full-1"';
    world.now += 60_000;
    world.http.length = 0;
    const timer = await c.result().refreshActiveTimer("sleep");
    assert.equal(world.http.at(-1).etag, null);
    assert.equal(world.read().watchVerifiedAt, verifiedAt);
    assert.equal(c.result().sharedState.entries[0].id, "scope-newer-feed");
    assert.equal(world.read().acknowledgedRevision, "2");
    assert.equal(timer.refreshed, false);
    world.server.revision = "2";
    world.fullEtag = '"full-2"';
    world.server.entries = [
      refreshSharedEntry(refreshEntry("scope-newer-feed", "feed"), "2"),
    ];
    await c.result().refresh();
    assert.equal(
      world.http.at(-1).etag,
      null,
      "a stale body must not install its validator for the newer local basis",
    );
    assert.equal(
      world.read().watchVerifiedAt,
      new Date(world.now).toISOString(),
    );
    await c.result().refresh();
    assert.equal(world.http.at(-1).etag, '"full-2"');
  } finally {
    c.unmount();
  }
});

test("a full 304 without a verified basis retries once and never activates the cached workspace", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.fullConditionalResponse = {
      status: "not_modified",
      etag: '"unsolicited-full"',
    };
    const before = structuredClone(world.read());
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(
      world.http
        .filter(({ url }) => url.endsWith("/snapshot"))
        .map(({ etag }) => etag),
      [null, null],
    );
    assert.deepEqual(world.read(), before);
    assert.equal(c.result().ready, false);
    assert.equal(c.result().error, "invalid_response");
    assert.equal(c.result().aiSleepAccess, null);
  } finally {
    c.unmount();
  }
});

for (const action of ["create", "update", "delete", "care"])
  test(`a local ${action} invalidates the full validator and its receipt requires an unconditional body`, async () => {
    const world = makeWorld({ offline: false });
    const entry = refreshEntry("full-validator-feed", "feed");
    world.fullEtag = '"full-0"';
    world.server.collaborativeEditingEnabled = true;
    world.server.entries = [refreshSharedEntry(entry)];
    const c = await boot(world);
    try {
      world.offline = true;
      if (action === "create")
        await c
          .result()
          .saveRecord("entry", refreshEntry("full-created-sleep", "sleep"));
      else if (action === "update")
        await c.result().saveRecord("entry", { ...entry, amount: 170 }, "1");
      else if (action === "delete")
        await c.result().deleteRecord("entry", entry.id, "1");
      else
        await c.result().saveRecord("care", {
          id: "full-created-bath",
          kind: "bath",
          time: "2026-09-01T01:00:00.000Z",
          note: "",
        });
      await until(() => !c.result().syncing, "offline operation stays durable");
      const expected = structuredClone(world.read().records[0].operation);
      world.offline = false;
      world.http.length = 0;
      await c.result().refresh();
      assert.deepEqual(
        world.http
          .filter(({ url }) => url.endsWith("/snapshot"))
          .map(({ etag }) => etag),
        [null, null],
      );
      assert.deepEqual(
        world.recordsSent.map(({ operation }) => operation),
        [expected],
      );
      assert.equal(world.recordsSent[0].durablySaved, true);
      assert.equal(world.read().records.length, 0);
      assert.equal(c.result().error, null);
      if (action === "delete") {
        assert.equal(world.server.entries.length, 0);
        assert.equal(expected.editPolicy, "first-delete-wins-v1");
        assert.equal(world.recordTombstones.has(`entry:${entry.id}`), true);
      } else if (action === "update") {
        assert.equal(world.server.entries[0].entry.amount, 170);
        assert.equal(expected.editPolicy, "last-server-save-wins-v1");
      }
    } finally {
      c.unmount();
    }
  });

test("a matching full 304 invalidated by a local write retries once before sending its unchanged durable operation", async () => {
  const world = makeWorld({ offline: false });
  world.fullEtag = '"full-0"';
  const c = await boot(world);
  const gate = deferred();
  let reads = 0;
  world.beforeSnapshot = () =>
    ++reads === 1 ? gate.promise : Promise.resolve();
  try {
    world.http.length = 0;
    const refresh = c.result().refresh();
    await until(() => reads === 1, "full conditional request is pending");
    await c
      .result()
      .saveRecord("entry", refreshEntry("full-race-diaper", "diaper"));
    const operation = structuredClone(world.read().records[0].operation);
    gate.resolve();
    await refresh;
    await until(() => !c.result().syncing, "full local-save race reconciles");
    assert.deepEqual(
      world.http
        .filter(({ url }) => url.endsWith("/snapshot"))
        .map(({ etag }) => etag),
      ['"full-0"', null, null],
    );
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation),
      [operation],
    );
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.read().records.length, 0);
    assert.equal(c.result().sharedState.entries[0].id, "full-race-diaper");
    assert.equal(c.result().error, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("sleep/feed refresh replaces only its records and does not refresh AI or complete-cache authority", async () => {
  const world = makeWorld({ offline: false });
  const diaper = refreshSharedEntry(refreshEntry("diaper-kept", "diaper"));
  world.server.entries = [
    refreshSharedEntry(refreshEntry("old-feed", "feed")),
    refreshSharedEntry(refreshEntry("old-sleep", "sleep")),
    diaper,
  ];
  const c = await boot(world);
  try {
    const before = structuredClone(world.read());
    const authority = c.result().aiSleepAccess.authorityKey;
    const watchExpiry = c.result().watchExpiresAt;
    world.http.length = 0;
    world.server.revision = "8";
    world.server.profile.name = "Not downloaded by this refresh";
    world.server.entries = [
      refreshSharedEntry(
        refreshEntry("fresh-feed", "feed", { amount: 145 }),
        "8",
      ),
      refreshSharedEntry(refreshEntry("fresh-sleep", "sleep"), "7"),
      refreshSharedEntry(
        refreshEntry("diaper-kept", "diaper", { note: "New unrelated edit" }),
        "6",
      ),
      refreshSharedEntry(
        refreshEntry("new-diaper-not-downloaded", "diaper"),
        "5",
      ),
    ];
    await c.result().refreshSleepFeed();
    const after = world.read();
    assert.deepEqual(after.snapshot.entries, [
      diaper,
      ...world.server.entries.slice(0, 2),
    ]);
    assert.deepEqual(
      { ...after.snapshot, entries: before.snapshot.entries },
      before.snapshot,
      "unrelated collections, profile, membership and complete snapshot revision stay untouched",
    );
    assert.equal(after.acknowledgedRevision, "8");
    assert.equal(after.watchVerifiedAt, before.watchVerifiedAt);
    assert.equal(c.result().watchExpiresAt, watchExpiry);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.deepEqual(
      world.http.map(({ url, operation }) => ({ url, operation })),
      [
        {
          url: "/v2/families/family-a/sleep-feed-snapshot",
          operation: undefined,
        },
      ],
    );
    assert.equal(c.result().error, null);
    assert.equal(c.result().syncing, false);
  } finally {
    c.unmount();
  }
});

test("unchanged sleep/feed refresh keeps AI authority and coalesces duplicate pulls into one scoped read", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    const authority = c.result().aiSleepAccess.authorityKey;
    const before = structuredClone(world.read());
    world.http.length = 0;
    world.beforeSleepFeedSnapshot = () => gate.promise;
    const first = c.result().refreshSleepFeed();
    await until(
      () => world.http.some(({ url }) => url.endsWith("/sleep-feed-snapshot")),
      "scoped refresh read",
    );
    const second = c.result().refreshSleepFeed();
    const third = c.result().refreshSleepFeed();
    assert.equal(c.result().syncing, true);
    assert.ok(
      c.result().sharedState,
      "cached UI stays readable while the scoped request is pending",
    );
    gate.resolve();
    await Promise.all([first, second, third]);
    assert.deepEqual(
      world.http.map(({ url }) => url),
      ["/v2/families/family-a/sleep-feed-snapshot"],
    );
    assert.deepEqual(world.read().snapshot, before.snapshot);
    assert.equal(world.read().watchVerifiedAt, before.watchVerifiedAt);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.equal(c.result().syncing, false);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("verified sleep/feed refresh reuses a matching 304 without identity, persistence or freshness side effects", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await c.result().refreshSleepFeed();
    const before = structuredClone(world.read());
    const revision = c.result().companionRevision;
    const authority = c.result().aiSleepAccess.authorityKey;
    const transactions = world.transactions.length;
    world.http.length = 0;
    await c.result().refreshSleepFeed();
    assert.deepEqual(
      world.http.map(({ url, etag }) => ({ url, etag })),
      [{ url: "/v2/families/family-a/sleep-feed-snapshot", etag: '"scope-0"' }],
    );
    assert.deepEqual(world.read(), before);
    assert.equal(world.transactions.length, transactions);
    assert.equal(c.result().companionRevision, revision);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.equal(c.result().syncing, false);
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

test("a nonempty reconciled Watch ledger retains the scoped validator and makes the next 304 side-effect free", async () => {
  const world = makeWorld({ offline: false });
  const command = {
    schemaVersion: 1,
    commandId: "71111111-1111-4111-8111-111111111111",
    recordId: "watch-record-already-shared",
    workspaceKey: `${world.account}|family-a|grant-a|history-a`,
    generation: 1,
    createdAt: new Date().toISOString(),
    kind: "create",
    entry: refreshEntry("watch-record-already-shared", "diaper"),
  };
  world.data.state.watchLedger = {
    [command.commandId]: {
      fingerprint: JSON.stringify(command),
      receipt: {
        schemaVersion: 1,
        commandId: command.commandId,
        recordId: command.recordId,
        workspaceKey: command.workspaceKey,
        generation: 1,
        status: "shared",
      },
    },
  };
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const c = await boot(world);
  try {
    assert.equal(c.result().watchReceipts.length, 1);
    await c.result().refreshSleepFeed();
    const before = structuredClone(world.read());
    assert.equal(Object.keys(before.watchLedger).length, 1);
    const revision = c.result().companionRevision;
    const authority = c.result().aiSleepAccess.authorityKey;
    const transactions = world.transactions.length;
    world.http.length = 0;
    await c.result().refreshSleepFeed();
    assert.deepEqual(
      world.http.map(({ url, etag }) => ({ url, etag })),
      [{ url: "/v2/families/family-a/sleep-feed-snapshot", etag: '"scope-0"' }],
    );
    assert.deepEqual(world.read(), before);
    assert.equal(world.transactions.length, transactions);
    assert.equal(c.result().companionRevision, revision);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.equal(c.result().watchReceipts[0].status, "shared");
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

test("a modified scoped response cannot arm a validator after a newer local state begins persisting", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  let saving;
  try {
    await c.result().refreshSleepFeed();
    const verifiedAt = world.read().watchVerifiedAt;
    const authority = c.result().aiSleepAccess.authorityKey;
    world.server.revision = "1";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("downloaded-before-local-save", "feed")),
    ];
    let commitHeld = false;
    world.beforeCommit = async (transaction) => {
      if (
        !commitHeld &&
        transaction.writes.some(
          ([, payload]) => JSON.parse(payload).acknowledgedRevision === "1",
        )
      ) {
        commitHeld = true;
        await gate.promise;
      }
    };
    world.http.length = 0;
    const refresh = c.result().refreshSleepFeed();
    await until(
      () => commitHeld,
      "modified response waits for durable persistence",
    );
    saving = c
      .result()
      .saveRecord("entry", refreshEntry("newer-local-feed", "feed"));
    await until(
      () =>
        c
          .result()
          .recordPending.some(
            ({ operation }) => operation.recordId === "newer-local-feed",
          ),
      "newer optimistic state supersedes the persisting response",
    );
    gate.resolve();
    await Promise.all([refresh, saving]);
    await until(
      () =>
        !c.result().syncing &&
        world.recordsSent.length === 1 &&
        world.read().records.length === 0,
      "newer durable save reconciles after the modified read",
    );
    const reads = world.http.filter(({ url }) =>
      url.endsWith("/sleep-feed-snapshot"),
    );
    assert.deepEqual(
      reads.map(({ etag }) => etag),
      ['"scope-0"', null, null],
      "the modified response's validator cannot validate a newer locally changed cache basis",
    );
    assert.equal(world.recordsSent[0].operation.recordId, "newer-local-feed");
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.read().watchVerifiedAt, verifiedAt);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.equal(
      c
        .result()
        .sharedState.entries.some(({ id }) => id === "newer-local-feed"),
      true,
    );
  } finally {
    gate.resolve();
    await saving?.catch(() => {});
    c.unmount();
  }
});

test("a compatible server without ETags keeps scoped reads unconditional and never advances complete-cache authority", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.sleepFeedEtag = null;
    world.http.length = 0;
    const verifiedAt = world.read().watchVerifiedAt;
    await c.result().refreshSleepFeed();
    await c.result().refreshSleepFeed();
    assert.deepEqual(
      world.http.map(({ url, etag }) => ({ url, etag })),
      [0, 1].map(() => ({
        url: "/v2/families/family-a/sleep-feed-snapshot",
        etag: null,
      })),
    );
    assert.equal(world.read().watchVerifiedAt, verifiedAt);
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

for (const context of ["role", "membership", "history"])
  test(`a verified full ${context} change clears the previous scoped validator`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      await c.result().refreshSleepFeed();
      if (context === "role") {
        world.identity.families[0].role = "caregiver";
        world.server.family.role = "caregiver";
        world.server.members[0].role = "caregiver";
      } else if (context === "membership") {
        world.identity.families[0].membershipId = "grant-new";
        world.server.family.membershipId = "grant-new";
        world.server.members[0].membershipId = "grant-new";
      } else world.server.historyId = "history-new";
      await c.result().refresh();
      assert.equal(c.result().ready, true);
      world.http.length = 0;
      await c.result().refreshSleepFeed();
      assert.deepEqual(
        world.http.map(({ url, etag }) => ({ url, etag })),
        [{ url: "/v2/families/family-a/sleep-feed-snapshot", etag: null }],
      );
      assert.equal(c.result().error, null);
    } finally {
      c.unmount();
    }
  });

test("a scoped 304 without a verified validator is retried once and never becomes a cache grant", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    const before = structuredClone(world.read());
    world.sleepFeedConditionalResponse = {
      status: "not_modified",
      etag: '"unsolicited"',
    };
    world.http.length = 0;
    await c.result().refreshSleepFeed();
    assert.deepEqual(
      world.http.map(({ etag }) => etag),
      [null, null],
    );
    assert.deepEqual(world.read(), before);
    assert.equal(c.result().error, "invalid_response");
    assert.equal(c.result().ready, false);
    assert.equal(c.result().syncing, false);
    assert.equal(c.result().aiSleepAccess, null);
  } finally {
    c.unmount();
  }
});

for (const scope of ["full", "scoped"])
  for (const status of [401, 403])
    test(`a token ${status} denial outranks a late matching ${scope} 304`, async () => {
      const world = makeWorld({ offline: false });
      const replaceSubject = (value) =>
        JSON.parse(
          JSON.stringify(value).replaceAll("user-a", recognizedUserId),
        );
      world.identity = replaceSubject(world.identity);
      world.cachedIdentity = replaceSubject(world.cachedIdentity);
      world.server = replaceSubject(world.server);
      const account = world.account.replace("user-a", recognizedUserId);
      world.disk.set(account, JSON.stringify(replaceSubject(world.data.state)));
      world.tokenSession = {
        status: "token_valid",
        userId: recognizedUserId,
        accountAccess: "pending",
        familyAccess: "pending",
      };
      world.fullEtag = '"full-0"';
      const c = world.mount();
      await until(
        () =>
          c.result().user?.id === recognizedUserId &&
          c.result().ready &&
          !c.result().syncing,
        "verified recognized family before scoped request",
      );
      const gate = deferred();
      try {
        if (scope === "scoped") await c.result().refreshSleepFeed();
        if (scope === "scoped")
          world.beforeSleepFeedSnapshot = () => gate.promise;
        else world.beforeSnapshot = () => gate.promise;
        world.http.length = 0;
        const pending =
          scope === "scoped"
            ? c.result().refreshSleepFeed()
            : c.result().refresh();
        await until(
          () =>
            world.http.some(
              ({ etag }) =>
                etag === (scope === "scoped" ? '"scope-0"' : '"full-0"'),
            ),
          "pending matching conditional request",
        );
        world.tokenSessionError = {
          status,
          code: status === 401 ? "sign_in_required" : "forbidden",
        };
        world.changeAppState("background");
        world.changeAppState("active");
        await until(
          () => c.result().error === world.tokenSessionError.code,
          "new token denial before old scoped result",
        );
        gate.resolve();
        await pending;
        await until(
          () => !c.result().syncing,
          "denied scoped response finishes",
        );
        assert.equal(c.result().ready, false);
        assert.equal(c.result().sharedState, null);
        assert.equal(c.result().aiSleepAccess, null);
        assert.equal(c.result().error, world.tokenSessionError.code);
        assert.equal(world.recordsSent.length, 0);
      } finally {
        gate.resolve();
        c.unmount();
      }
    });

for (const action of ["create", "update", "delete", "unrelated"])
  test(`local ${action} invalidates the scoped validator before the next read and target receipts require an unconditional read`, async () => {
    const world = makeWorld({ offline: false });
    const entry = refreshEntry("validator-feed", "feed");
    world.server.collaborativeEditingEnabled = true;
    world.server.entries = [refreshSharedEntry(entry)];
    const c = await boot(world);
    try {
      await c.result().refreshSleepFeed();
      world.offline = true;
      if (action === "create")
        await c
          .result()
          .saveRecord("entry", refreshEntry("created-sleep", "sleep"));
      else if (action === "update")
        await c.result().saveRecord("entry", { ...entry, amount: 145 }, "1");
      else if (action === "delete")
        await c.result().deleteRecord("entry", entry.id, "1");
      else
        await c
          .result()
          .saveRecord("entry", refreshEntry("pending-diaper", "diaper"));
      await until(
        () => !c.result().syncing,
        "offline local operation is durable",
      );
      const operations = structuredClone(world.read().records);
      if (action === "update") {
        world.server.revision = "2";
        world.server.entries[0].version = "2";
        world.server.entries[0].entry.amount = 175;
        world.server.entries[0].recordedBy = "other-user";
        world.server.entries[0].lastEditedBy = "other-user";
      }
      world.offline = false;
      world.http.length = 0;
      await c.result().refreshSleepFeed();
      const reads = world.http.filter(({ url }) =>
        url.endsWith("/sleep-feed-snapshot"),
      );
      assert.equal(
        reads[0].etag,
        null,
        "no old validator may survive any changed record queue",
      );
      if (action === "unrelated") {
        assert.equal(reads.length, 1);
        assert.equal(world.recordsSent.length, 0);
        assert.deepEqual(world.read().records, operations);
      } else {
        assert.equal(reads.length, 2);
        assert.equal(
          reads[1].etag,
          null,
          "a receipt invalidates the pre-write validator",
        );
        assert.deepEqual(
          world.recordsSent.map(({ operation }) => operation),
          operations.map(({ operation }) => operation),
        );
        assert.equal(world.read().records.length, 0);
        if (action === "update") {
          assert.equal(world.recordsSent[0].operation.baseVersion, "1");
          assert.equal(
            world.recordsSent[0].operation.editPolicy,
            "last-server-save-wins-v1",
          );
          assert.equal(
            world.server.entries[0].entry.amount,
            145,
            "the latest successful scoped save wins over the other member's newer prior version",
          );
          assert.equal(world.server.entries[0].recordedBy, "other-user");
        }
      }
      assert.equal(c.result().error, null);
    } finally {
      c.unmount();
    }
  });

for (const type of ["feed", "sleep"])
  test(`an online ${type} save uses only scoped preflight and receipt reads while retaining an unrelated pending queue`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      await c.result().refreshSleepFeed();
      world.offline = true;
      await c.result().saveRecord("care", {
        id: "pending-bath",
        kind: "bath",
        time: "2026-09-01T01:00:00.000Z",
        note: "",
      });
      await until(
        () => !c.result().syncing,
        "unrelated offline care queue is durable",
      );
      const unrelated = structuredClone(world.read().records);
      world.offline = false;
      // Restore the temporarily unavailable identity through the scoped path
      // without draining the unrelated queue, then measure the verified save.
      await c.result().refreshSleepFeed();
      assert.deepEqual(world.read().records, unrelated);
      world.http.length = 0;
      const authority = c.result().aiSleepAccess.authorityKey;
      await c
        .result()
        .saveRecord("entry", refreshEntry(`online-${type}`, type));
      await until(
        () => !c.result().syncing && world.recordsSent.length === 1,
        "target save reconciles through scoped transport",
      );
      assert.deepEqual(
        world.http.map(({ url }) => url),
        [
          "/v2/families/family-a/sleep-feed-snapshot",
          "/v2/families/family-a/record-operations",
          "/v2/families/family-a/sleep-feed-snapshot",
        ],
      );
      assert.equal(world.recordsSent[0].operation.recordId, `online-${type}`);
      assert.equal(world.recordsSent[0].durablySaved, true);
      assert.deepEqual(world.read().records, unrelated);
      assert.equal(c.result().aiSleepAccess.authorityKey, authority);
      assert.equal(
        world.http
          .filter(({ url }) => url.endsWith("/sleep-feed-snapshot"))
          .every(({ etag }) => etag === null),
        true,
      );
    } finally {
      c.unmount();
    }
  });

test("a 304 arriving after a local write retries once unconditionally before sending the durable operation", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    await c.result().refreshSleepFeed();
    world.http.length = 0;
    let reads = 0;
    world.beforeSleepFeedSnapshot = () =>
      ++reads === 1 ? gate.promise : Promise.resolve();
    const refresh = c.result().refreshSleepFeed();
    await until(() => reads === 1, "conditional read is pending");
    await c
      .result()
      .saveRecord("entry", refreshEntry("saved-during-304", "feed"));
    const operation = structuredClone(world.read().records[0].operation);
    gate.resolve();
    await refresh;
    await until(
      () => !c.result().syncing,
      "conditional local-save reconciliation finishes",
    );
    assert.deepEqual(
      world.http
        .filter(({ url }) => url.endsWith("/sleep-feed-snapshot"))
        .map(({ etag }) => etag),
      ['"scope-0"', null, null],
    );
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation),
      [operation],
    );
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.read().records.length, 0);
    assert.equal(c.result().sharedState.entries[0].id, "saved-during-304");
  } finally {
    gate.resolve();
    c.unmount();
  }
});

for (const [status, code] of [
  [401, "sign_in_required"],
  [403, "membership_revoked"],
  [410, "account_deleted"],
])
  test(`an authorized scoped ${status} ${code} cannot be accepted as cached success`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      await c.result().refreshSleepFeed();
      world.sleepFeedError = { status, code };
      world.http.length = 0;
      await c.result().refreshSleepFeed();
      assert.equal(c.result().ready, false);
      assert.equal(c.result().sharedState, null);
      assert.equal(c.result().aiSleepAccess, null);
      assert.equal(c.result().error, code);
      assert.equal(c.result().syncing, false);
      assert.equal(
        world.http.some(({ url }) => url === "/v1/me"),
        false,
      );
      if (status !== 401) assert.equal(world.read().snapshot, null);
      if (status === 410) {
        assert.equal(
          world.deletionReceipt,
          null,
          "a denial is not proof of completed account deletion",
        );
        world.sleepFeedError = null;
        await c.result().refresh();
        assert.equal(
          c.result().ready,
          true,
          "normal full authority verification can restore the still-existing account",
        );
      }
    } finally {
      c.unmount();
    }
  });

test("sleep/feed refresh sends only target operations and preserves unrelated and legacy pending work", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.offline = true;
    for (const entry of [
      refreshEntry("queued-feed", "feed"),
      refreshEntry("queued-sleep", "sleep"),
      refreshEntry("queued-diaper", "diaper"),
    ]) {
      await c.result().saveRecord("entry", entry);
      await until(() => !c.result().syncing, "offline record remains pending");
    }
    await c.result().saveRecord("care", {
      id: "queued-care",
      kind: "bath",
      time: "2026-09-01T01:00:00.000Z",
      note: "",
    });
    await until(() => !c.result().syncing, "offline care remains pending");
    await c.result().saveRecord("extra", {
      id: "play-selection",
      kind: "play-selection",
      selection: { included: ["face"], excluded: [] },
    });
    await until(() => !c.result().syncing, "offline extra remains pending");
    await c.result().saveDraft();
    await until(
      () => !c.result().syncing,
      "offline legacy feed remains pending",
    );
    const before = structuredClone(world.read());
    const unrelatedPending = before.records.filter(
      ({ operation }) =>
        !["queued-feed", "queued-sleep"].includes(operation.recordId),
    );
    assert.deepEqual(
      unrelatedPending.map(({ operation }) => operation.recordId),
      ["queued-diaper", "queued-care", "play-selection"],
    );
    assert.equal(before.queue.length, 1);
    world.http.length = 0;
    world.offline = false;
    await c.result().refreshSleepFeed();
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation.recordId),
      ["queued-feed", "queued-sleep"],
    );
    assert.ok(world.recordsSent.every(({ durablySaved }) => durablySaved));
    assert.deepEqual(world.read().records, unrelatedPending);
    assert.deepEqual(world.read().queue, before.queue);
    assert.equal(world.feedsSent.length, 0);
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
      0,
    );
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/sleep-feed-snapshot"))
        .length,
      2,
      "pre-send authority and post-send receipt reconciliation are both scoped",
    );
    await c.result().refresh();
    assert.deepEqual(
      world.recordsSent.slice(2).map(({ operation }) => operation.recordId),
      ["queued-diaper", "queued-care", "play-selection"],
    );
    assert.equal(
      world.feedsSent.length,
      1,
      "explicit general sync still drains the legacy outbox",
    );
    assert.equal(world.read().records.length, 0);
    assert.equal(world.read().queue.length, 0);
  } finally {
    c.unmount();
  }
});

test("failed sleep/feed refresh preserves the durable cache and can retry without renewing AI authority", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    const before = structuredClone(world.read());
    const authority = c.result().aiSleepAccess.authorityKey;
    world.sleepFeedError = { code: "network_unavailable" };
    await c.result().refreshSleepFeed();
    assert.deepEqual(world.read(), before);
    assert.ok(c.result().sharedState);
    assert.equal(c.result().error, "network_unavailable");
    assert.equal(c.result().syncing, false);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    world.sleepFeedError = null;
    world.server.revision = "1";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("retried-feed", "feed")),
    ];
    await c.result().refreshSleepFeed();
    assert.equal(c.result().sharedState.entries[0].id, "retried-feed");
    assert.equal(c.result().error, null);
    assert.equal(c.result().syncing, false);
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
  } finally {
    c.unmount();
  }
});

for (const accepted of [false, true]) {
  test(`sleep/feed refresh reconciles ${accepted ? "accepted" : "pending first-delete-wins"} deletions omitted from its response without sending an unrelated deletion`, async () => {
    const world = makeWorld({ offline: false });
    world.server.collaborativeEditingEnabled = true;
    world.server.entries = [
      refreshSharedEntry(refreshEntry("deleted-feed", "feed")),
      refreshSharedEntry(refreshEntry("deleted-sleep", "sleep")),
      refreshSharedEntry(refreshEntry("pending-diaper-delete", "diaper")),
    ];
    const c = await boot(world);
    try {
      world.offline = true;
      for (const id of [
        "deleted-feed",
        "deleted-sleep",
        "pending-diaper-delete",
      ]) {
        await c.result().deleteRecord("entry", id, "1");
        await until(
          () => !c.result().syncing,
          "offline deletion remains pending",
        );
      }
      const before = structuredClone(world.read());
      const targets = before.records
        .slice(0, 2)
        .map(({ operation }) => operation);
      const unrelated = before.records[2];
      assert.ok(
        targets.every(
          ({ editPolicy }) => editPolicy === "first-delete-wins-v1",
        ),
      );
      world.offline = false;
      if (accepted) {
        let reads = 0;
        world.beforeSleepFeedSnapshot = async () => {
          if (++reads === 2) throw new Error("network_unavailable");
        };
        await c.result().refreshSleepFeed();
        assert.deepEqual(
          world.recordsSent.map(({ operation }) => operation),
          targets,
        );
        assert.deepEqual(
          world
            .read()
            .records.slice(0, 2)
            .map(({ status }) => status),
          ["accepted", "accepted"],
        );
        world.beforeSleepFeedSnapshot = async () => {};
      } else {
        world.server.entries = world.server.entries.filter(
          ({ entry }) => entry.type === "diaper",
        );
        world.server.revision = "5";
        world.recordTombstones.add("entry:deleted-feed");
        world.recordTombstones.add("entry:deleted-sleep");
      }
      await c.result().refreshSleepFeed();
      assert.deepEqual(
        world.recordsSent.map(({ operation }) => operation),
        targets,
        "local scope metadata must not mutate or omit either immutable deletion request",
      );
      assert.ok(world.recordsSent.every(({ durablySaved }) => durablySaved));
      assert.deepEqual(world.read().records, [unrelated]);
      assert.deepEqual(
        world.read().snapshot.entries.map(({ entry }) => entry.id),
        ["pending-diaper-delete"],
      );
      assert.deepEqual(
        Array.from(c.result().sharedState.entries),
        [],
        "the unrelated local deletion remains pending and deleted target records never reappear",
      );
      assert.deepEqual(
        world.server.entries.map(({ entry }) => entry.id),
        ["pending-diaper-delete"],
      );
      assert.equal(c.result().error, null);
      assert.equal(world.feedsSent.length, 0);
    } finally {
      c.unmount();
    }
  });
}

test("a general refresh waiting on a scoped refresh still fetches the full family snapshot", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.beforeSleepFeedSnapshot = () => gate.promise;
    const scoped = c.result().refreshSleepFeed();
    await until(
      () => world.http.some(({ url }) => url.endsWith("/sleep-feed-snapshot")),
      "in-flight scoped read",
    );
    const general = c.result().refresh();
    world.server.profile.name = "Fresh full profile";
    gate.resolve();
    await Promise.all([scoped, general]);
    assert.deepEqual(
      world.http.map(({ url }) => url),
      [
        "/v2/families/family-a/sleep-feed-snapshot",
        "/v1/me",
        "/v2/families/family-a/snapshot",
      ],
    );
    assert.equal(c.result().sharedState.profile.name, "Fresh full profile");
    assert.equal(c.result().syncing, false);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("an older scoped response cannot undo a newer sleep/feed refresh or its acknowledgement floor", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.server.revision = "8";
    world.sleepFeedEtag = '"scope-eight"';
    world.server.entries = [
      refreshSharedEntry(refreshEntry("fresh-feed", "feed"), "8"),
    ];
    await c.result().refreshSleepFeed();
    const before = structuredClone(world.read());
    const authority = c.result().aiSleepAccess.authorityKey;
    world.server.revision = "7";
    world.sleepFeedEtag = '"scope-seven"';
    world.server.entries = [
      refreshSharedEntry(refreshEntry("stale-feed", "feed"), "7"),
    ];
    await c.result().refreshSleepFeed();
    assert.deepEqual(world.read(), before);
    assert.equal(c.result().sharedState.entries[0].id, "fresh-feed");
    assert.equal(world.read().acknowledgedRevision, "8");
    assert.equal(c.result().aiSleepAccess.authorityKey, authority);
    assert.equal(c.result().error, null);
    world.server.revision = "8";
    world.sleepFeedEtag = '"scope-eight"';
    world.server.entries = before.snapshot.entries;
    await c.result().refreshSleepFeed();
    assert.equal(
      world.http.at(-1).etag,
      null,
      "a stale 200 must not install a validator for an older cache basis",
    );
  } finally {
    c.unmount();
  }
});

test("a scoped response preserves records queued mid-flight and sends only new sleep/feed work before a general sync", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const scopedGate = deferred();
  const generalGate = deferred();
  try {
    world.http.length = 0;
    world.server.revision = "1";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("downloaded-feed", "feed")),
    ];
    let scopedReads = 0;
    world.beforeSleepFeedSnapshot = () =>
      ++scopedReads === 1 ? scopedGate.promise : Promise.resolve();
    world.beforeSnapshot = () => generalGate.promise;
    const scoped = c.result().refreshSleepFeed();
    await until(
      () => scopedReads === 1,
      "in-flight scoped response before local saves",
    );
    await c
      .result()
      .saveRecord("entry", refreshEntry("mid-flight-feed", "feed"));
    await c
      .result()
      .saveRecord("entry", refreshEntry("mid-flight-diaper", "diaper"));
    const queued = structuredClone(world.read().records);
    const targetOperation = queued.find(
      ({ operation }) => operation.recordId === "mid-flight-feed",
    ).operation;
    const unrelated = queued.find(
      ({ operation }) => operation.recordId === "mid-flight-diaper",
    );
    scopedGate.resolve();
    await scoped;
    await until(
      () => world.http.some(({ url }) => url.endsWith("/snapshot")),
      "independent general sync waits for its full authority read",
    );
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation),
      [targetOperation],
    );
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.deepEqual(world.read().records, [unrelated]);
    assert.deepEqual(
      world
        .read()
        .snapshot.entries.map(({ entry }) => entry.id)
        .sort(),
      ["downloaded-feed", "mid-flight-feed"],
    );
    assert.equal(
      c
        .result()
        .sharedState.entries.some(({ id }) => id === "mid-flight-diaper"),
      true,
      "the new unrelated optimistic record survives the scoped merge",
    );
    assert.equal(
      world.server.entries.some(
        ({ entry }) => entry.id === "mid-flight-diaper",
      ),
      false,
      "the scoped phase never dispatches unrelated work",
    );
    generalGate.resolve();
    await until(
      () => !c.result().syncing && world.read().records.length === 0,
      "independent general sync completes normally",
    );
    assert.equal(
      world.recordsSent.at(-1).operation.recordId,
      "mid-flight-diaper",
    );
  } finally {
    scopedGate.resolve();
    generalGate.resolve();
    c.unmount();
  }
});

for (const [field, value, expectedError] of [
  ["userId", "other-user", "invalid_response"],
  ["familyId", "other-family", "invalid_response"],
  ["membershipId", "other-grant", "membership_changed"],
  ["historyId", "other-history", "membership_changed"],
  ["role", "caregiver", "membership_changed"],
]) {
  test(`sleep/feed refresh rejects a response for changed ${field} without importing its records`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      world.sleepFeedResponse = {
        schemaVersion: 1,
        familyId: "family-a",
        userId: "user-a",
        membershipId: "grant-a",
        historyId: "history-a",
        role: "owner",
        revision: "99",
        entries: [
          refreshSharedEntry(refreshEntry("wrong-context-feed", "feed"), "99"),
        ],
        [field]: value,
      };
      await c.result().refreshSleepFeed();
      assert.equal(c.result().error, expectedError);
      assert.equal(c.result().ready, false);
      assert.equal(c.result().syncing, false);
      assert.equal(
        world
          .read()
          .snapshot?.entries.some(
            ({ entry }) => entry.id === "wrong-context-feed",
          ) ?? false,
        false,
      );
      assert.equal(world.recordsSent.length, 0);
      if (field === "membershipId" || field === "historyId") {
        assert.equal(
          world.read().snapshot,
          null,
          "obsolete grants/history cannot stay a writable family cache",
        );
        assert.equal(c.result().sharedState, null);
      }
    } finally {
      c.unmount();
    }
  });
}

test("sleep/feed refresh discards a late response after account sign-out", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    world.server.revision = "2";
    world.server.entries = [
      refreshSharedEntry(refreshEntry("late-feed", "feed"), "2"),
    ];
    let signal;
    world.beforeSleepFeedSnapshot = (value) => {
      signal = value;
      return gate.promise;
    };
    const pending = c.result().refreshSleepFeed();
    await until(() => signal, "pending scoped read before sign-out");
    const signingOut = c.result().signOut();
    await until(() => signal.aborted, "sign-out aborts scoped read");
    assert.equal(signal.aborted, true);
    gate.resolve();
    await Promise.all([pending, signingOut]);
    assert.equal(c.result().user, null);
    assert.equal(c.result().sharedState, null);
    assert.equal(c.result().aiSleepAccess, null);
    assert.equal(
      world.read(),
      null,
      "the old response must not recreate signed-out account storage",
    );
    assert.equal(c.result().syncing, false);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("family backup reads a fresh authorized server snapshot without exporting local projections", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.http.length = 0;
    world.server.revision = "9";
    world.server.entries.push({
      version: "AAAA",
      recordedBy: "user-a",
      lastEditedBy: "user-a",
      entry: {
        id: "confirmed-feed",
        type: "feed",
        start: new Date(Date.now() - 60_000).toISOString(),
        end: new Date().toISOString(),
        feedKind: "expressed",
        amount: 83,
        note: "",
      },
    });
    const localBefore = JSON.stringify(world.read());
    const downloaded = await c.result().downloadSnapshotForBackup();
    assert.equal(downloaded.revision, "9");
    assert.equal(downloaded.entries[0].entry.id, "confirmed-feed");
    assert.equal(c.result().fullSnapshot.revision, "0");
    assert.equal(JSON.stringify(world.read()), localBefore);
    assert.deepEqual(
      world.http.map((request) => request.url),
      ["/v2/families/family-a/snapshot"],
    );
  } finally {
    c.unmount();
  }
});

test("family backup discards a late server response after sign-out", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.beforeSnapshot = () => gate.promise;
    const download = c.result().downloadSnapshotForBackup();
    await until(
      () => world.http.some((request) => request.url.endsWith("/snapshot")),
      "family backup download",
    );
    await c.result().signOut();
    gate.resolve();
    await assert.rejects(download, /session_changed/);
    assert.equal(c.result().fullSnapshot, null);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("family backup never falls back to cached data or a different server history", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.snapshotOffline = true;
    await assert.rejects(
      c.result().downloadSnapshotForBackup(),
      /network_unavailable/,
    );
    assert.ok(c.result().fullSnapshot, "the readable cache is not exported");
    world.snapshotOffline = false;
    world.server.historyId = "restored-other-history";
    await assert.rejects(
      c.result().downloadSnapshotForBackup(),
      /membership_changed/,
    );
  } finally {
    c.unmount();
  }
});

test("family backup revocation denies export and hides the stale shared workspace", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.snapshotDenied = true;
    await assert.rejects(c.result().downloadSnapshotForBackup(), /forbidden/);
    assert.equal(c.result().ready, false);
    assert.equal(c.result().fullSnapshot, null);
  } finally {
    c.unmount();
  }
});

test("a save included in an in-flight refresh does not schedule an empty second sync", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const gate = deferred();
  try {
    world.http.length = 0;
    world.beforeSnapshot = () => gate.promise;
    const refresh = c.result().refresh();
    await until(
      () => world.http.some((r) => r.url.endsWith("/snapshot")),
      "pre-write snapshot",
    );
    const entry = {
      id: "responsive-diaper",
      type: "diaper",
      start: new Date().toISOString(),
      diaperKind: "wet",
      note: "",
    };
    await c.result().saveRecord("entry", entry);
    assert.equal(c.result().sharedState.entries[0].id, entry.id);
    assert.equal(world.recordsSent.length, 0);
    gate.resolve();
    await refresh;
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(world.recordsSent.length, 1);
    assert.equal(world.http.filter((r) => r.url === "/v1/me").length, 1);
    assert.equal(
      world.http.filter((r) => r.url.endsWith("/snapshot")).length,
      2,
      "grants before write and authoritative result after write",
    );
    assert.equal(world.read().records.length, 0);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("a sleep/feed save arriving during receipt reconciliation drains under the same lock without another preflight", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const receiptRead = deferred();
  let reads = 0;
  world.beforeSleepFeedSnapshot = () =>
    ++reads === 2 ? receiptRead.promise : Promise.resolve();
  try {
    world.http.length = 0;
    await c
      .result()
      .saveRecord("entry", refreshEntry("first-in-drain", "feed"));
    await until(() => reads === 2, "first receipt reconciliation is pending");
    const first = structuredClone(world.recordsSent[0].operation);
    assert.equal(world.read().records[0].status, "accepted");
    await c
      .result()
      .saveRecord("entry", refreshEntry("second-in-drain", "sleep"));
    const second = structuredClone(
      world
        .read()
        .records.find(
          ({ operation }) => operation.recordId === "second-in-drain",
        ).operation,
    );
    assert.equal(world.recordsSent.length, 1);
    receiptRead.resolve();
    await until(
      () => !c.result().syncing && world.read().records.length === 0,
      "both durable writes reconcile without an interval tick",
    );
    assert.deepEqual(
      world.http.map(({ url }) => url),
      [
        "/v2/families/family-a/sleep-feed-snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/sleep-feed-snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/sleep-feed-snapshot",
      ],
      "the confirmed first post-write read is already the authority for the next write",
    );
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation),
      [first, second],
    );
    assert.ok(world.recordsSent.every(({ durablySaved }) => durablySaved));
    assert.deepEqual(world.server.entries.map(({ entry }) => entry.id).sort(), [
      "first-in-drain",
      "second-in-drain",
    ]);
    assert.equal(c.result().error, null);
  } finally {
    receiptRead.resolve();
    c.unmount();
  }
});

test("a continuing stream of durable writes drains at most three passes before taking a fresh sync lock", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  let reads = 0;
  world.beforeSnapshot = async () => {
    const read = ++reads;
    if (read >= 2 && read <= 4)
      await c
        .result()
        .saveRecord("entry", refreshEntry(`bounded-drain-${read}`, "diaper"));
  };
  try {
    world.http.length = 0;
    await c
      .result()
      .saveRecord("entry", refreshEntry("bounded-drain-1", "diaper"));
    await until(
      () => world.recordsSent.length === 4 && !c.result().syncing,
      "bounded first round and separately authorized residual work finish",
    );
    assert.deepEqual(
      world.http.map(({ url }) => url),
      [
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/snapshot",
        "/v2/families/family-a/record-operations",
        "/v2/families/family-a/snapshot",
      ],
      "a fourth newly queued write remains durable and starts a separately authorized round",
    );
    assert.deepEqual(
      world.recordsSent.map(({ operation }) => operation.recordId),
      [1, 2, 3, 4].map((n) => `bounded-drain-${n}`),
    );
    assert.equal(
      new Set(world.recordsSent.map(({ operation }) => operation.operationId))
        .size,
      4,
    );
    assert.ok(world.recordsSent.every(({ durablySaved }) => durablySaved));
    assert.equal(world.read().records.length, 0);
    assert.equal(c.result().error, null);
  } finally {
    c.unmount();
  }
});

test("a failed receipt reconciliation retains its accepted write and never retries it before an explicit fresh read", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const receiptRead = deferred();
  let reads = 0;
  world.beforeSleepFeedSnapshot = async () => {
    if (++reads === 2) {
      await receiptRead.promise;
      throw new Error("network_unavailable");
    }
  };
  try {
    await c
      .result()
      .saveRecord(
        "entry",
        refreshEntry("accepted-before-read-failure", "feed"),
      );
    await until(() => reads === 2, "accepted write awaits its snapshot");
    const original = structuredClone(world.recordsSent[0].operation);
    receiptRead.resolve();
    await until(() => !c.result().syncing, "post-read failure is reported");
    assert.equal(world.recordsSent.length, 1);
    assert.deepEqual(world.recordsSent[0].operation, original);
    assert.equal(world.read().records[0].status, "accepted");
    assert.equal(c.result().error, "network_unavailable");
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(reads, 2, "a failed post-read cannot start a retry loop");
    world.beforeSleepFeedSnapshot = async () => {};
    await c.result().refreshSleepFeed();
    assert.equal(
      world.recordsSent.length,
      1,
      "an accepted write is not resent",
    );
    assert.equal(world.read().records.length, 0);
    assert.equal(c.result().error, null);
  } finally {
    receiptRead.resolve();
    c.unmount();
  }
});

for (const nextKind of ["record", "legacy feed"])
  for (const status of [401, 403])
    test(`a token ${status} during the first record POST prevents the next durable ${nextKind} from being sent`, async () => {
      const world = makeWorld({
        userId: recognizedUserId,
        queued: nextKind === "legacy feed",
      });
      world.tokenSession = {
        status: "token_valid",
        userId: recognizedUserId,
        accountAccess: "pending",
        familyAccess: "pending",
      };
      const c = world.mount();
      const firstReceipt = deferred();
      try {
        await until(
          () => c.result().user?.id === recognizedUserId && !c.result().syncing,
          "offline recognized-family cache is restored",
        );
        await c
          .result()
          .saveRecord("entry", refreshEntry("denied-drain-first", "feed"));
        await until(
          () => !c.result().syncing,
          "first offline intent is durable",
        );
        if (nextKind === "record") {
          await c
            .result()
            .saveRecord("entry", refreshEntry("denied-drain-second", "sleep"));
          await until(
            () => !c.result().syncing,
            "second offline intent is durable",
          );
        }
        const original = world
          .read()
          .records.map(({ operation }) => structuredClone(operation));
        const legacy = structuredClone(world.read().queue);
        world.beforeRecord = () => firstReceipt.promise;
        world.offline = false;
        const refresh = c.result().refresh();
        await until(
          () => world.recordsSent.length === 1,
          "first POST is pending",
        );
        world.tokenSessionError = {
          status,
          code: status === 401 ? "sign_in_required" : "forbidden",
        };
        world.changeAppState("background");
        world.changeAppState("active");
        await until(
          () => c.result().error === world.tokenSessionError.code,
          "new token denial before the first receipt is returned",
        );
        firstReceipt.resolve();
        await refresh;
        await until(() => !c.result().syncing, "denied write drain stops");
        assert.deepEqual(
          world.recordsSent.map(({ operation }) => operation),
          [original[0]],
          "no record POST may start after the newer token denial",
        );
        assert.equal(world.recordsSent[0].durablySaved, true);
        assert.equal(
          world.feedsSent.length,
          0,
          "no legacy POST may start after token denial",
        );
        assert.equal(
          world.server.entries.some(
            ({ entry }) => entry.id === "denied-drain-second",
          ),
          false,
        );
        if (status === 401) {
          assert.deepEqual(
            world.read().records.map(({ operation }) => operation),
            original,
            "authentication expiry preserves both immutable intents for recovery",
          );
          if (nextKind === "record")
            assert.equal(world.read().records[1].status, "pending");
          assert.deepEqual(world.read().queue, legacy);
        } else {
          assert.equal(world.read().snapshot, null);
          assert.equal(world.cacheGuard.reauthRequired, true);
        }
        assert.equal(c.result().ready, false);
        assert.equal(c.result().sharedState, null);
        assert.equal(c.result().error, world.tokenSessionError.code);
      } finally {
        firstReceipt.resolve();
        c.unmount();
      }
    });

for (const status of [401, 403])
  test(`a token ${status} while a full response waits for the discard barrier prevents persisted freshness and body import`, async () => {
    const world = makeWorld({ offline: false, userId: recognizedUserId });
    world.now = Date.now();
    world.tokenSession = {
      status: "token_valid",
      userId: recognizedUserId,
      accountAccess: "pending",
      familyAccess: "pending",
    };
    world.server.entries = [refreshSharedEntry(liveFeed)];
    const c = world.mount();
    const readGate = deferred();
    const discardCommit = deferred();
    let discardBlocked = false;
    let originSaved = false;
    try {
      await until(
        () => c.result().user?.id === recognizedUserId && !c.result().syncing,
        "recognized family with a published feed is ready",
      );
      const verifiedAt = world.read().watchVerifiedAt;
      const firstTransaction = world.transactions.length;
      world.now += 60_000;
      world.server.profile.name = "Late denied profile must not persist";
      world.server.revision = "2";
      world.beforeSnapshot = () => readGate.promise;
      world.beforeCacheOriginSave = async () => {
        originSaved = true;
      };
      world.beforeCommit = async (transaction) => {
        if (
          !discardBlocked &&
          transaction.writes.some(([, payload]) =>
            JSON.parse(payload).records?.some(
              ({ operation }) =>
                operation.recordId === liveFeed.id &&
                operation.kind === "delete",
            ),
          )
        ) {
          discardBlocked = true;
          await discardCommit.promise;
        }
      };
      const refresh = c.result().refresh();
      await until(
        () => world.http.at(-1)?.url.endsWith("/snapshot"),
        "full response is pending",
      );
      const discard = c.result().discardFeed(liveFeed.id, "1", liveFeed);
      await until(() => discardBlocked, "durable discard commit is held");
      readGate.resolve();
      await until(
        () => originSaved,
        "full response reaches its persist barrier",
      );
      await tick();
      world.tokenSessionError = {
        status,
        code: status === 401 ? "sign_in_required" : "forbidden",
      };
      world.changeAppState("background");
      world.changeAppState("active");
      await until(
        () => c.result().error === world.tokenSessionError.code,
        "new token denial wins while the snapshot waits for disk",
      );
      discardCommit.resolve();
      await Promise.all([refresh, discard]);
      await until(() => !c.result().syncing, "denied snapshot finishes");
      const attemptedStates = world.transactions
        .slice(firstTransaction)
        .flatMap(({ writes }) =>
          writes.map(([, payload]) => JSON.parse(payload)),
        );
      assert.equal(
        attemptedStates.some(
          ({ watchVerifiedAt }) =>
            watchVerifiedAt === new Date(world.now).toISOString(),
        ),
        false,
        "a full response denied during the persistence barrier must never renew disk Watch authority",
      );
      assert.equal(
        attemptedStates.some(
          ({ snapshot }) =>
            snapshot?.profile.name === "Late denied profile must not persist",
        ),
        false,
      );
      if (status === 401)
        assert.equal(world.read().watchVerifiedAt, verifiedAt);
      else assert.equal(world.read().snapshot, null);
      assert.equal(world.recordsSent.length, 0);
      assert.equal(c.result().ready, false);
      assert.equal(c.result().sharedState, null);
      assert.equal(c.result().error, world.tokenSessionError.code);
    } finally {
      readGate.resolve();
      discardCommit.resolve();
      c.unmount();
    }
  });

for (const failDiscard of [false, true]) {
  test(`logout cancels a stalled API snapshot${failDiscard ? " and a failed local discard permits later refresh" : " without waiting for timeout"}`, async () => {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    let requestSignal;
    let release;
    world.beforeSnapshot = (signal) =>
      new Promise((resolve, reject) => {
        requestSignal = signal;
        release = resolve;
        signal.addEventListener(
          "abort",
          () => reject(new Error("network_unavailable")),
          { once: true },
        );
      });
    try {
      const refresh = c.result().refresh();
      await until(() => requestSignal, "blocked cancellable snapshot");
      if (failDiscard)
        world.beforeCommit = async () => {
          throw new Error("disk full");
        };
      const logout = c.result().signOut();
      // Attach before yielding so a deliberate local failure is handled.
      const result = logout.then(
        () => null,
        (error) => error,
      );
      await until(
        () => requestSignal.aborted,
        "logout abort without server reply",
      );
      const error = await result;
      await refresh;
      if (failDiscard) {
        assert.match(error.message, /local_save_failed/);
        assert.equal(world.authSignOutCalls, 0);
        assert.ok(c.result().user);
        world.beforeCommit = async () => {};
        world.beforeSnapshot = async (signal) =>
          assert.equal(signal.aborted, false);
        await c.result().refresh();
        assert.equal(c.result().error, null);
      } else {
        assert.equal(error, null);
        assert.equal(c.result().user, null);
        assert.equal(c.result().sharedState, null);
        assert.equal(world.read(), null);
      }
    } finally {
      release?.();
      c.unmount();
    }
  });
}

test("quiet resume retries an interrupted identity check without flashing offline or repeating queued writes", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const interrupted = deferred();
  const fresh = deferred();
  const states = [];
  let attempts = 0;
  let activeRequests = 0;
  let maxActiveRequests = 0;
  world.http.length = 0;
  world.beforeIdentify = async () => {
    const attempt = ++attempts;
    maxActiveRequests = Math.max(maxActiveRequests, ++activeRequests);
    try {
      await (attempt === 1 ? interrupted.promise : fresh.promise);
    } finally {
      activeRequests--;
    }
  };
  world.onStateChange = (value) => states.push(value);
  try {
    const refresh = controller.result().refresh();
    await until(() => attempts === 1, "identity check before backgrounding");
    world.changeAppState("background");
    world.changeAppState("active");
    interrupted.reject(new Error("network_unavailable"));
    await until(() => attempts === 2, "fresh foreground identity retry");
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    assert.equal(controller.result().error, null);
    assert.notEqual(controller.result().authStatus, "unverified");
    await controller.result().saveRecord("entry", {
      id: "quiet-resume-diaper",
      type: "diaper",
      start: new Date().toISOString(),
      diaperKind: "wet",
      note: "Saved while reconnecting",
    });
    assert.equal(world.read().records.length, 1);
    assert.equal(world.recordsSent.length, 0);
    fresh.resolve();
    await refresh;
    await until(
      () => !controller.result().syncing && world.recordsSent.length === 1,
      "verified retry and durable queued write",
    );
    assert.equal(maxActiveRequests, 1, "identity checks must not overlap");
    assert.equal(attempts, 2, "only one fresh foreground retry is needed");
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.read().records.length, 0);
    assert.equal(states.includes("network_unavailable"), false);
    assert.equal(states.includes("unverified"), false);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    assert.equal(controller.result().authStatus, "authenticated");
  } finally {
    world.onStateChange = null;
    interrupted.resolve();
    fresh.resolve();
    controller.unmount();
  }
});

test("quiet resume reports a continuing outage after its one fresh identity retry fails", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const interrupted = deferred();
  const fresh = deferred();
  let attempts = 0;
  world.beforeIdentify = () =>
    ++attempts === 1 ? interrupted.promise : fresh.promise;
  try {
    const refresh = controller.result().refresh();
    await until(() => attempts === 1, "identity request before suspension");
    world.changeAppState("background");
    world.changeAppState("active");
    interrupted.reject(new Error("network_unavailable"));
    await until(() => attempts === 2, "one immediate foreground retry");
    assert.equal(controller.result().error, null);
    assert.notEqual(controller.result().authStatus, "unverified");
    fresh.reject(new Error("network_unavailable"));
    await refresh;
    await until(() => !controller.result().syncing, "confirmed outage");
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(attempts, 2, "persistent outage must not create a retry loop");
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().authStatus, "token_confirmed");
    assert.equal(controller.result().tokenRecognized, true);
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    assert.equal(world.authSignOutCalls, 0);
  } finally {
    interrupted.resolve();
    fresh.resolve();
    controller.unmount();
  }
});

test("quiet resume retries its first new connectivity failure without an old in-flight request", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const fresh = deferred();
  const states = [];
  let attempts = 0;
  world.onStateChange = (value) => states.push(value);
  world.beforeSnapshot = async () => {
    if (++attempts === 1) throw new Error("network_unavailable");
    await fresh.promise;
  };
  try {
    assert.equal(controller.result().syncing, false);
    world.changeAppState("background");
    world.changeAppState("active");
    await until(() => attempts === 2, "fresh resume retry without old request");
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    fresh.resolve();
    await until(() => !controller.result().syncing, "successful resume");
    assert.equal(attempts, 2);
    assert.equal(states.includes("network_unavailable"), false);
    assert.equal(states.includes("unverified"), false);
    assert.equal(controller.result().authStatus, "authenticated");
  } finally {
    world.onStateChange = null;
    fresh.resolve();
    controller.unmount();
  }
});

test("quiet resume defers a background failure only until one fresh foreground attempt fails", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const interrupted = deferred();
  const fresh = deferred();
  let attempts = 0;
  world.beforeIdentify = () =>
    ++attempts === 1 ? interrupted.promise : fresh.promise;
  try {
    const refresh = controller.result().refresh();
    await until(() => attempts === 1, "request before entering background");
    world.changeAppState("background");
    interrupted.reject(new Error("network_unavailable"));
    await refresh;
    assert.equal(attempts, 1, "do not retry while backgrounded");
    assert.equal(controller.result().syncing, false);
    assert.equal(controller.result().error, null);
    assert.notEqual(controller.result().authStatus, "unverified");
    assert.equal(controller.result().ready, true);
    world.changeAppState("active");
    await until(() => attempts === 2, "one foreground check after old failure");
    assert.equal(controller.result().error, null);
    fresh.reject(new Error("network_unavailable"));
    await until(
      () => !controller.result().syncing,
      "confirmed foreground outage",
    );
    assert.equal(
      attempts,
      2,
      "the background failure already used the grace attempt",
    );
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().authStatus, "token_confirmed");
    assert.equal(controller.result().tokenRecognized, true);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
  } finally {
    interrupted.resolve();
    fresh.resolve();
    controller.unmount();
  }
});

test("quiet resume keeps reminder delivery suspended across local saves and renders until identity succeeds", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const interrupted = deferred();
  const fresh = deferred();
  let attempts = 0;
  world.beforeIdentify = () =>
    ++attempts === 1 ? interrupted.promise : fresh.promise;
  try {
    controller.flushEffects();
    await tick();
    const enable = controller.result().setNotificationsEnabled;
    await enable(true);
    const before = world.notificationCalls.length;
    const refresh = controller.result().refresh();
    await until(() => attempts === 1, "identity check before suspend");
    world.changeAppState("background");
    world.changeAppState("active");
    interrupted.reject(new Error("network_unavailable"));
    await until(() => attempts === 2, "quiet foreground retry");
    assert.ok(
      world.notificationCalls
        .slice(before)
        .some((call) => call.kind === "suspend"),
      "connectivity uncertainty suspends notifications even while the UI stays quiet",
    );
    await assert.rejects(enable(true), /refresh_required|session_changed/);
    await controller.result().saveRecord("entry", {
      id: "quiet-resume-reminder-guard",
      type: "diaper",
      start: new Date().toISOString(),
      diaperKind: "wet",
      note: "Saved offline while identity is pending",
    });
    controller.result();
    controller.flushEffects();
    await tick();
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(world.recordsSent.length, 0);
    assert.equal(world.read().records.length, 1);
    assert.equal(
      world.notificationCalls
        .slice(before)
        .some((call) => ["permission", "sync"].includes(call.kind)),
      false,
      "neither a stale enable callback nor queued-record effects may restart reminders",
    );
    fresh.resolve();
    await refresh;
    await until(() => !controller.result().syncing, "fresh verified identity");
    controller.result();
    controller.flushEffects();
    await tick();
    await controller.result().setNotificationsEnabled(true);
    assert.ok(
      world.notificationCalls
        .slice(before)
        .some((call) => call.kind === "sync"),
      "delivery can resume only after fresh identity succeeds",
    );
  } finally {
    interrupted.resolve();
    fresh.resolve();
    controller.unmount();
  }
});

test("quiet resume cannot retry or restore cached history after logout during its fresh check", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const interrupted = deferred();
  let attempts = 0;
  let retrySignal;
  let releaseRetry;
  world.beforeIdentify = (signal) => {
    if (++attempts === 1) return interrupted.promise;
    retrySignal = signal;
    return new Promise((resolve, reject) => {
      releaseRetry = resolve;
      signal.addEventListener(
        "abort",
        () => reject(new Error("network_unavailable")),
        {
          once: true,
        },
      );
    });
  };
  try {
    const refresh = controller.result().refresh();
    await until(() => attempts === 1, "identity request before background");
    world.changeAppState("background");
    world.changeAppState("active");
    interrupted.reject(new Error("network_unavailable"));
    await until(() => retrySignal, "fresh cancellable identity request");
    await controller.result().signOut();
    await refresh;
    assert.equal(retrySignal.aborted, true);
    releaseRetry();
    world.changeAppState("background");
    world.changeAppState("active");
    await controller.result().refresh();
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(attempts, 2);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().error, null);
    assert.equal(world.read(), null);
    assert.equal(world.cachedIdentity, null);
    assert.equal(world.authSignOutCalls, 1);
    assert.equal(world.recordsSent.length, 0);
  } finally {
    interrupted.resolve();
    releaseRetry?.();
    controller.unmount();
  }
});

for (const failure of [
  { code: "unauthorized", status: 401, expected: "sign_in_required" },
  { code: "network_unavailable", status: 401, expected: "sign_in_required" },
  { code: "sign_in_required", status: 0, expected: "sign_in_required" },
  { code: "membership_revoked", status: 403, expected: "membership_revoked" },
])
  test(`quiet resume never suppresses ${failure.code} or exposes its cached family`, async () => {
    const world = makeWorld({ offline: false });
    const controller = await boot(world);
    const gate = deferred();
    let attempts = 0;
    world.beforeIdentify = () => {
      attempts++;
      return gate.promise;
    };
    try {
      const refresh = controller.result().refresh();
      await until(() => attempts === 1, "pending identity verification");
      world.changeAppState("background");
      world.changeAppState("active");
      world.identityError = failure;
      gate.resolve();
      await refresh;
      for (let i = 0; i < 5; i++) await tick();
      assert.equal(
        attempts,
        1,
        "security rejection is not a connectivity retry",
      );
      assert.equal(controller.result().error, failure.expected);
      assert.equal(controller.result().ready, false);
      assert.equal(controller.result().sharedState, null);
      assert.equal(world.recordsSent.length, 0);
      if (failure.expected === "sign_in_required") {
        assert.equal(controller.result().authStatus, "reauth_required");
        assert.equal(world.cacheGuard.reauthRequired, true);
      } else {
        assert.equal(controller.result().snapshot, null);
        assert.equal(world.cachedIdentity.families.length, 0);
      }
    } finally {
      gate.resolve();
      controller.unmount();
    }
  });

test("quiet resume does not silence an explicit invitation action failure", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  const gate = deferred();
  let attempted = false;
  world.beforeMutation = async () => {
    attempted = true;
    await gate.promise;
  };
  try {
    const action = controller
      .result()
      .createInvitation("guest@example.invalid");
    const result = assert.rejects(action, /network_unavailable/);
    await until(() => attempted, "explicit invitation request");
    world.changeAppState("background");
    world.changeAppState("active");
    gate.reject(new Error("network_unavailable"));
    await result;
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().transitionPending, true);
    assert.ok(
      world.read().transition,
      "uncertain action intent remains durable",
    );
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("quiet cold startup retries its first connection failure while keeping only validated cached data visible", async () => {
  const world = makeWorld({ offline: false, queued: true });
  const initial = deferred();
  const retry = deferred();
  const states = [];
  let attempts = 0;
  let active = 0;
  let maxActive = 0;
  world.beforeIdentify = async () => {
    const attempt = ++attempts;
    maxActive = Math.max(maxActive, ++active);
    try {
      await (attempt === 1 ? initial.promise : retry.promise);
    } finally {
      active--;
    }
  };
  world.onStateChange = (value) => states.push(value);
  const controller = world.mount();
  try {
    await until(() => attempts === 1, "first cold identity check");
    initial.reject(new Error("network_unavailable"));
    await until(() => attempts === 2, "quiet cold identity retry");
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().authStatus, "checking");
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    assert.equal(world.feedsSent.length, 0);
    await controller.result().saveRecord("entry", {
      id: "cold-start-diaper",
      type: "diaper",
      start: new Date().toISOString(),
      diaperKind: "wet",
      note: "Saved during quiet cold verification",
    });
    assert.equal(world.read().records.length, 1);
    assert.equal(world.recordsSent.length, 0);
    const firstRefresh = controller.result().refresh();
    const secondRefresh = controller.result().refresh();
    retry.resolve();
    await Promise.all([firstRefresh, secondRefresh]);
    await until(() => !controller.result().syncing, "cold retry settlement");
    assert.equal(attempts, 2);
    assert.equal(maxActive, 1);
    assert.equal(world.feedsSent.length, 1);
    assert.equal(world.recordsSent.length, 1);
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.read().records.length, 0);
    assert.equal(world.read().queue.length, 0);
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, null);
    assert.equal(states.includes("network_unavailable"), false);
    assert.equal(states.includes("unverified"), false);
  } finally {
    world.onStateChange = null;
    initial.resolve();
    retry.resolve();
    controller.unmount();
  }
});

test("quiet cold startup also retries a cached account that has not joined a family", async () => {
  const world = makeWorld({ offline: false });
  world.identity.families = [];
  world.cachedIdentity.families = [];
  world.data.state.snapshot = null;
  world.data.state.draft = null;
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const retry = deferred();
  let attempts = 0;
  world.beforeIdentify = async () => {
    if (++attempts === 1) throw new Error("network_unavailable");
    await retry.promise;
  };
  const controller = world.mount();
  try {
    await until(() => attempts === 2, "cached no-family identity retry");
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().authStatus, "checking");
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().user.id, "user-a");
    assert.equal(controller.result().sharedState, null);
    retry.resolve();
    await until(() => !controller.result().syncing, "verified no-family retry");
    assert.equal(attempts, 2);
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().sharedMode, false);
    assert.equal(controller.result().error, null);
  } finally {
    retry.resolve();
    controller.unmount();
  }
});

test("quiet cold startup surfaces a persistent connection failure after exactly one retry", async () => {
  const world = makeWorld({ offline: false, queued: true });
  const retry = deferred();
  let attempts = 0;
  world.beforeIdentify = async () => {
    if (++attempts === 1) throw new Error("network_unavailable");
    await retry.promise;
  };
  const controller = world.mount();
  try {
    await until(() => attempts === 2, "bounded cold retry");
    assert.equal(controller.result().authStatus, "checking");
    assert.equal(controller.result().error, null);
    retry.reject(new Error("network_unavailable"));
    await until(() => !controller.result().syncing, "persistent cold outage");
    for (let index = 0; index < 5; index++) await tick();
    assert.equal(attempts, 2);
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    assert.equal(world.read().queue.length, 1);
    assert.equal(world.feedsSent.length, 0);
    assert.equal(world.authSignOutCalls, 0);
  } finally {
    retry.resolve();
    controller.unmount();
  }
});

for (const failure of [
  { code: "unauthorized", status: 401, expected: "sign_in_required" },
  { code: "network_unavailable", status: 401, expected: "sign_in_required" },
  { code: "membership_revoked", status: 403, expected: "membership_revoked" },
])
  test(`quiet cold startup never retries or hides ${failure.code} (${failure.status})`, async () => {
    const world = makeWorld({ offline: false, queued: true });
    world.identityError = failure;
    const controller = await boot(world);
    try {
      assert.equal(
        world.http.filter((request) => request.url === "/v1/me").length,
        1,
      );
      assert.equal(controller.result().error, failure.expected);
      assert.equal(controller.result().ready, false);
      assert.equal(controller.result().sharedState, null);
      assert.equal(world.feedsSent.length, 0);
      if (failure.expected === "sign_in_required") {
        assert.equal(controller.result().authStatus, "reauth_required");
        assert.equal(world.cacheGuard.reauthRequired, true);
      } else {
        assert.equal(controller.result().snapshot, null);
        assert.equal(world.cachedIdentity.families.length, 0);
      }
    } finally {
      controller.unmount();
    }
  });

test("quiet cold startup cannot restore data after logout interrupts its retry", async () => {
  const world = makeWorld({ offline: false, queued: true });
  let attempts = 0;
  let retrySignal;
  let release;
  world.beforeIdentify = (signal) => {
    if (++attempts === 1) throw new Error("network_unavailable");
    retrySignal = signal;
    return new Promise((resolve, reject) => {
      release = resolve;
      signal.addEventListener(
        "abort",
        () => reject(new Error("network_unavailable")),
        {
          once: true,
        },
      );
    });
  };
  const controller = world.mount();
  try {
    await until(() => retrySignal, "cancellable cold retry");
    await controller.result().signOut();
    assert.equal(retrySignal.aborted, true);
    release();
    await controller.result().refresh();
    for (let index = 0; index < 5; index++) await tick();
    assert.equal(attempts, 2);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().error, null);
    assert.equal(world.read(), null);
    assert.equal(world.cachedIdentity, null);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    release?.();
    controller.unmount();
  }
});

test("cold startup local storage errors are reported without a connectivity retry", async () => {
  const world = makeWorld({ offline: false });
  world.beforeRead = async () => {
    throw new Error("local_data_invalid");
  };
  const controller = world.mount();
  try {
    await until(
      () => !controller.result().booting,
      "failed local cache restore",
    );
    assert.equal(world.http.length, 0);
    assert.equal(controller.result().error, "local_data_invalid");
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
  } finally {
    controller.unmount();
  }
});

test("cold startup without a cached identity retains recovery after a connection failure", async () => {
  const world = makeWorld({ offline: false });
  world.cachedIdentity = null;
  world.identityError = { code: "network_unavailable", status: 0 };
  const controller = world.mount();
  try {
    await until(
      () => world.http.length > 0 && !controller.result().syncing,
      "uncached identity failure",
    );
    assert.equal(
      world.http.filter((request) => request.url === "/v1/me").length,
      1,
    );
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().error, "network_unavailable");
  } finally {
    controller.unmount();
  }
});

test("cached bootstrap stays checking until identity is verified, and offline stays unverified", async () => {
  const world = makeWorld({ offline: false, queued: true });
  const identityGate = deferred();
  world.beforeIdentify = () => identityGate.promise;
  const controller = world.mount();
  try {
    await until(() => controller.result().user, "cached identity");
    assert.equal(controller.result().authStatus, "checking");
    assert.equal(controller.result().ready, true);
    world.identityError = { code: "network_unavailable", status: 0 };
    identityGate.resolve();
    await until(() => !controller.result().syncing, "offline identity check");
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(world.read().queue.length, 1);
    assert.notEqual(world.read().draft, null);
    assert.equal(world.personalClears, 0);
    assert.equal(world.authSignOutCalls, 0);
    world.identityError = null;
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, null);
  } finally {
    identityGate.resolve();
    controller.unmount();
  }
});

test("startup exposes validated cached history and extras while identity refresh is still pending", async () => {
  const world = makeWorld({ offline: false });
  const gate = deferred();
  const entry = {
    id: "cached-growth",
    type: "growth",
    start: "2026-09-01T01:00:00Z",
    weight: 3.725,
    note: "Cached history",
  };
  world.data.state.snapshot.entries = [
    { entry, version: "1", recordedBy: "user-a", lastEditedBy: "user-a" },
  ];
  world.data.state.snapshot.extraRecords = [
    {
      record: { id: "avatar", kind: "avatar", dataUrl: null },
      version: "1",
      recordedBy: "user-a",
      lastEditedBy: "user-a",
    },
  ];
  world.disk.set(world.account, JSON.stringify(world.data.state));
  world.server = structuredClone(world.data.state.snapshot);
  world.server.profile.name = "Refreshed baby";
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  try {
    await until(() => world.http.length > 0, "background identity request");
    const local = controller.result();
    assert.equal(local.booting, false);
    assert.equal(local.authStatus, "checking");
    assert.equal(local.ready, true);
    assert.equal(local.sharedState.profile.name, "Baby");
    assert.equal(local.sharedState.entries[0].note, "Cached history");
    assert.equal(local.fullSnapshot.historyId, "history-a");
    assert.equal(local.sharedExtras[0].record.kind, "avatar");
    await local.saveRecord("entry", {
      ...entry,
      id: "new-growth",
      note: "Saved during refresh",
    });
    assert.equal(world.read().records.length, 1);
    assert.equal(world.recordsSent.length, 0);
    assert.equal(controller.result().sharedState.entries.length, 2);
    gate.resolve();
    await until(
      () => !controller.result().syncing && world.recordsSent.length === 1,
      "background snapshot and queued save",
    );
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(
      controller.result().sharedState.profile.name,
      "Refreshed baby",
    );
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

for (const cache of [
  "missing-snapshot",
  "missing-row",
  "corrupt-row",
  "invalid-profile",
])
  test(`startup releases local loading without exposing ${cache} family data`, async () => {
    const world = makeWorld({ offline: false });
    const gate = deferred();
    world.beforeIdentify = () => gate.promise;
    if (cache === "missing-row") world.disk.delete(world.account);
    else if (cache === "corrupt-row") world.disk.set(world.account, "not-json");
    else {
      if (cache === "missing-snapshot") world.data.state.snapshot = null;
      else world.data.state.snapshot.profile.sex = "invalid";
      world.disk.set(world.account, JSON.stringify(world.data.state));
    }
    const controller = world.mount();
    try {
      await until(
        () => !controller.result().booting,
        "local bootstrap complete",
      );
      assert.equal(controller.result().ready, false);
      assert.equal(controller.result().sharedState, null);
      assert.equal(
        controller.result().sharedMode,
        true,
        "Known family must stay in recovery instead of falling back to personal data",
      );
      assert.equal(world.recordsSent.length, 0);
    } finally {
      controller.unmount();
      gate.resolve();
    }
  });

test("startup with a session but no cached identity remains in recovery until background identity resolves", async () => {
  const world = makeWorld({ offline: false });
  world.cachedIdentity = null;
  world.identity.families = [];
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  try {
    await until(() => world.http.length > 0, "uncached identity request");
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().user, null);
    gate.resolve();
    await until(
      () => !controller.result().syncing,
      "verified no-family account",
    );
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().sharedMode, false);
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

for (const mismatch of ["user", "membership", "inactive"])
  test(`cached family does not expose an active grant with a ${mismatch} member mismatch`, async () => {
    const world = makeWorld({ offline: false });
    const member = world.data.state.snapshot.members[0];
    if (mismatch === "user") member.id = "user-b";
    if (mismatch === "membership") member.membershipId = "other-grant";
    if (mismatch === "inactive") member.status = "removed";
    world.disk.set(world.account, JSON.stringify(world.data.state));
    const gate = deferred();
    world.beforeIdentify = () => gate.promise;
    const controller = world.mount();
    try {
      await until(() => !controller.result().booting, "member validation");
      assert.equal(controller.result().ready, false);
      assert.equal(controller.result().sharedState, null);
      assert.equal(controller.result().fullSnapshot, null);
      assert.equal(world.feedsSent.length, 0);
    } finally {
      controller.unmount();
      gate.resolve();
    }
  });

for (const blocked of [
  "transition",
  "deletion",
  "revoked",
  "expired",
  "old-origin",
])
  test(`startup keeps ${blocked} cached family hidden without waiting for the API`, async () => {
    const world = makeWorld({ offline: false });
    if (blocked === "transition")
      world.data.state.transition = {
        operationId: "pending-join",
        path: "/v2/invitations/invite-b/accept",
        body: {},
        kind: "join",
        userId: "user-a",
        phase: "pending",
      };
    if (blocked === "deletion")
      world.cachedIdentity.accountDeletion = {
        deletionId: "deletion",
        status: "pending",
        requestedAt: "2026-09-01T01:00:00Z",
      };
    if (blocked === "revoked") world.cachedIdentity.families = [];
    if (blocked === "expired" || blocked === "old-origin")
      world.cacheGuard = {
        userId: "user-a",
        reauthRequired: blocked === "expired",
        origin: { ...world.data.state.draft.origin, historyId: "new-history" },
      };
    world.disk.set(world.account, JSON.stringify(world.data.state));
    const gate = deferred();
    world.beforeIdentify = () => gate.promise;
    const controller = world.mount();
    try {
      await until(() => !controller.result().booting, "guarded bootstrap");
      assert.equal(controller.result().sharedState, null);
      assert.equal(controller.result().fullSnapshot, null);
      assert.equal(controller.result().ready, false);
      assert.equal(world.feedsSent.length, 0);
      if (blocked === "expired")
        assert.equal(controller.result().authStatus, "reauth_required");
      if (blocked === "transition")
        await assert.rejects(
          controller.result().signOut(),
          /transition_pending/,
        );
    } finally {
      controller.unmount();
      gate.resolve();
    }
  });

test("a different background identity immediately hides the restored account and never sends its pending work", async () => {
  const world = makeWorld({ offline: false, queued: true });
  world.identity.user.id = "user-b";
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  try {
    await until(() => world.http.length > 0, "pending account verification");
    assert.equal(controller.result().sharedState.profile.name, "Baby");
    gate.resolve();
    await until(
      () => !controller.result().syncing,
      "mismatched identity rejection",
    );
    assert.equal(controller.result().authStatus, "reauth_required");
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().fullSnapshot, null);
    assert.equal(world.feedsSent.length, 0);
    assert.equal(world.recordsSent.length, 0);
    assert.equal(
      world.read().queue[0].operation.operationId,
      "saved-operation-a",
    );
    assert.equal(world.cachedIdentity.user.id, "user-a");
    assert.equal(world.cacheGuard.reauthRequired, true);
    assert.equal(
      world.http.filter((request) => request.url === "/v1/me").length,
      1,
    );
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("an unmounted startup refresh cannot replace its cached data or send queued work", async () => {
  const world = makeWorld({ offline: false, queued: true });
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  await until(() => world.http.length > 0, "startup request before unmount");
  const before = world.disk.get(world.account);
  controller.unmount();
  gate.resolve();
  for (let index = 0; index < 10; index++) await tick();
  assert.equal(world.disk.get(world.account), before);
  assert.equal(world.feedsSent.length, 0);
  assert.equal(world.recordsSent.length, 0);
});

test("native session-read failure leaves a responsive recovery screen instead of personal data", async () => {
  const world = makeWorld({ offline: false });
  world.beforeSessionRead = async () => {
    throw new Error("local_data_invalid");
  };
  const controller = world.mount();
  try {
    await until(
      () => !controller.result().booting,
      "failed secure session read",
    );
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().user, null);
    assert.equal(world.http.length, 0);
    await controller.result().signOut();
    assert.equal(controller.result().sharedMode, false);
    assert.equal(controller.result().authStatus, "signed_out");
  } finally {
    controller.unmount();
  }
});

test("sign out during startup refresh remains signed out after the pending response settles", async () => {
  const world = makeWorld({ offline: false });
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  try {
    await until(() => world.http.length > 0, "startup request before sign out");
    assert.equal(controller.result().booting, false);
    const signingOut = controller.result().signOut();
    gate.resolve();
    await signingOut;
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().sharedMode, false);
    assert.equal(world.read(), null);
    const requests = world.http.length;
    await controller.result().refresh();
    for (let index = 0; index < 5; index++) await tick();
    assert.equal(world.http.length, requests);
    assert.equal(controller.result().sharedState, null);
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("known family without a cache can leave local loading while the first snapshot is pending", async () => {
  const world = makeWorld({ offline: false });
  world.disk.delete(world.account);
  const gate = deferred();
  world.beforeSnapshot = () => gate.promise;
  const controller = world.mount();
  try {
    await until(
      () => world.http.some((request) => request.url.endsWith("/snapshot")),
      "first snapshot request",
    );
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    gate.resolve();
    await until(() => !controller.result().syncing, "first snapshot completes");
    assert.equal(controller.result().sharedState.profile.name, "Baby");
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("cached account owner status cannot elevate a caregiver snapshot before verification", async () => {
  const world = makeWorld({ offline: false });
  world.data.state.snapshot.family.role = "caregiver";
  world.data.state.snapshot.members[0].role = "caregiver";
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const controller = world.mount();
  try {
    await until(() => !controller.result().booting, "conservative cache roles");
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().fullSnapshot.family.role, "caregiver");
    assert.equal(controller.result().canEditRecord("extra", "avatar"), false);
  } finally {
    controller.unmount();
    gate.resolve();
  }
});

test("a fresh identity downgrade hides cached admin permissions while the replacement snapshot is pending", async () => {
  const world = makeWorld({ offline: false, queued: true });
  world.identity.families[0].role = "caregiver";
  world.server.family.role = "caregiver";
  world.server.members[0].role = "caregiver";
  const gate = deferred();
  world.beforeSnapshot = () => gate.promise;
  const controller = world.mount();
  try {
    await until(
      () => world.http.some((request) => request.url.endsWith("/snapshot")),
      "snapshot after identity downgrade",
    );
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().fullSnapshot, null);
    assert.equal(controller.result().canEditRecord("extra", "avatar"), false);
    assert.equal(world.feedsSent.length, 0);
    assert.equal(world.read().queue.length, 1);
    gate.resolve();
    await until(
      () => !controller.result().syncing,
      "replacement caregiver snapshot",
    );
    assert.equal(controller.result().ready, true);
    assert.equal(controller.result().fullSnapshot.family.role, "caregiver");
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("a newly confirmed account deletion hides cache before identity persistence can stall", async () => {
  const world = makeWorld({ offline: false });
  world.identity.accountDeletion = {
    deletionId: "deletion",
    status: "pending",
    requestedAt: "2026-09-01T01:00:00Z",
  };
  const gate = deferred();
  let savingIdentity = false;
  world.beforeIdentitySave = () => {
    savingIdentity = true;
    return gate.promise;
  };
  const controller = world.mount();
  try {
    await until(() => savingIdentity, "deleting identity write");
    assert.equal(controller.result().booting, false);
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().fullSnapshot, null);
    assert.equal(world.read().snapshot.family.id, "family-a");
    gate.resolve();
    await until(() => !controller.result().syncing, "deletion cache cleanup");
    assert.equal(controller.result().sharedState, null);
    assert.equal(world.read().snapshot, null);
  } finally {
    gate.resolve();
    controller.unmount();
  }
});

test("a local read failure preserves unknown activation recovery and reloads its journal on refresh", async () => {
  const world = joinWorld();
  const intent = {
    operationId: "pending-join",
    path: "/v2/invitations/invite-b/accept",
    body: {
      declineOtherInvitations: true,
      requiredSchemaVersion: 2,
      requiredExtrasSchemaVersion: 1,
    },
    kind: "join",
    userId: "user-a",
    phase: "pending",
  };
  world.data.state.transition = intent;
  world.disk.set(world.account, JSON.stringify(world.data.state));
  world.beforeRead = async () => {
    throw new Error("local_data_invalid");
  };
  const controller = world.mount();
  const gate = deferred();
  try {
    await until(() => !controller.result().booting, "failed local read");
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().ready, false);
    world.beforeRead = async () => {};
    world.beforeMutation = () => gate.promise;
    const refresh = controller.result().refresh();
    await until(
      () => controller.result().activationPending,
      "reloaded activation journal",
    );
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(world.personalClears, 0);
    controller.unmount();
    gate.resolve();
    await refresh;
  } finally {
    controller.unmount();
    gate.resolve();
  }
});

test("a verified role downgrade hides old admin permissions before cache guard persistence can fail", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  world.server.family.role = "caregiver";
  world.server.members[0].role = "caregiver";
  world.beforeCacheOriginSave = async () => {
    throw new Error("local_save_failed");
  };
  try {
    await controller.result().refresh();
    assert.equal(controller.result().ready, false);
    assert.equal(controller.result().sharedState, null);
    assert.equal(controller.result().canEditRecord("extra", "avatar"), false);
  } finally {
    controller.unmount();
  }
});

test("a snapshot role downgrade survives failed SQLite persistence and restart of an older admin cache", async () => {
  const world = makeWorld({ offline: false });
  const first = await boot(world);
  world.server.family.role = "caregiver";
  world.server.members[0].role = "caregiver";
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  await first.result().refresh();
  assert.equal(world.cachedIdentity.families[0].role, "caregiver");
  assert.equal(world.read().snapshot.family.role, "owner");
  first.unmount();
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const reopened = world.mount();
  try {
    await until(
      () => !reopened.result().booting,
      "narrowed cached role restart",
    );
    assert.equal(reopened.result().ready, true);
    assert.equal(reopened.result().fullSnapshot.family.role, "caregiver");
    assert.equal(reopened.result().canEditRecord("extra", "avatar"), false);
  } finally {
    reopened.unmount();
    gate.resolve();
  }
});

test("known expired authentication stays hidden on restart without a network response", async () => {
  const world = makeWorld({ offline: false });
  const first = await boot(world);
  world.identityError = { code: "sign_in_required", status: 401 };
  await first.result().refresh();
  assert.equal(world.cacheGuard.reauthRequired, true);
  first.unmount();
  world.identityError = null;
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const reopened = world.mount();
  try {
    await until(() => !reopened.result().booting, "expired local restart");
    assert.equal(reopened.result().authStatus, "reauth_required");
    assert.equal(reopened.result().sharedState, null);
    assert.equal(reopened.result().ready, false);
  } finally {
    reopened.unmount();
    gate.resolve();
  }
});

test("a newer verified history guard keeps an older SQLite cache hidden after failed persistence and restart", async () => {
  const world = makeWorld({ offline: false });
  const first = await boot(world);
  world.server.historyId = "new-history";
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  await first.result().refresh();
  assert.equal(world.read().snapshot.historyId, "history-a");
  assert.equal(world.cacheGuard.origin.historyId, "new-history");
  first.unmount();
  const gate = deferred();
  world.beforeIdentify = () => gate.promise;
  const reopened = world.mount();
  try {
    await until(() => !reopened.result().booting, "history guard restart");
    assert.equal(reopened.result().ready, false);
    assert.equal(reopened.result().sharedState, null);
  } finally {
    reopened.unmount();
    gate.resolve();
  }
});

test("expired session survives cancelled reauthentication without changing cached work", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  world.offline = false;
  world.identityError = { code: "sign_in_required", status: 401 };
  try {
    await controller.result().refresh();
    const before = world.disk.get(world.account);
    assert.equal(controller.result().authStatus, "reauth_required");
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_cancelled");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    assert.equal(controller.result().authStatus, "reauth_required");
    assert.equal(controller.result().error, "sign_in_required");
    assert.equal(controller.result().notice, "sign_in_cancelled");
    assert.equal(world.disk.get(world.account), before);
    assert.equal(world.personalClears, 0);
    assert.equal(world.authSignOutCalls, 0);
    world.advanceTimers(4999);
    assert.equal(controller.result().notice, "sign_in_cancelled");
    world.advanceTimers(1);
    assert.equal(controller.result().notice, null);
    assert.equal(controller.result().error, "sign_in_required");
    assert.equal(controller.result().authStatus, "reauth_required");
  } finally {
    controller.unmount();
  }
});

test("failed browser reauthentication preserves expiry while fresh credentials with an unavailable old API remain unverified", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.identityError = { code: "unauthorized", status: 401 };
    await controller.result().refresh();
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_failed");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_failed/);
    assert.equal(controller.result().authStatus, "reauth_required");
    assert.equal(controller.result().error, "sign_in_required");
    world.advanceTimers(5000);
    assert.equal(controller.result().error, "sign_in_required");
    world.beforeAuthSignIn = async () => {};
    world.identityError = { code: "network_unavailable", status: 0 };
    await assert.rejects(controller.result().signIn(), /network_unavailable/);
    assert.equal(controller.result().authStatus, "unverified");
    assert.equal(controller.result().ready, false);
  } finally {
    controller.unmount();
  }
});

test("successful reauthentication without a family clears the expired error", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.identityError = { code: "unauthorized", status: 401 };
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "reauth_required");
    world.identityError = null;
    await controller.result().signIn();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().snapshot, null);
    assert.equal(controller.result().user.id, "user-a");
  } finally {
    controller.unmount();
  }
});

test("successful no-family refresh clears an obsolete sign-in error", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_failed");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_failed/);
    assert.equal(controller.result().error, "sign_in_failed");
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, null);
  } finally {
    controller.unmount();
  }
});

test("feedback dismissal survives controller renders but not a later sign-out event or stale close", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  try {
    await controller.result().signOut();
    const first = controller.result();
    assert.equal(first.notice, "signed_out");
    first.dismissFeedback("sign-out-banner");
    assert.equal(controller.result().dismissedFeedback, "sign-out-banner");
    assert.equal(controller.result().notice, "signed_out");
    assert.equal(controller.result().authStatus, "signed_out");

    await controller.result().signIn();
    assert.equal(controller.result().dismissedFeedback, null);
    await controller.result().signOut();
    assert.equal(controller.result().notice, "signed_out");
    assert.equal(controller.result().dismissedFeedback, null);
    first.dismissFeedback("sign-out-banner");
    assert.equal(controller.result().dismissedFeedback, null);
    controller.result().dismissFeedback("new-sign-out-banner");
    first.dismissFeedback("sign-out-banner");
    assert.equal(controller.result().dismissedFeedback, "new-sign-out-banner");
  } finally {
    controller.unmount();
  }
});

test("dismissed errors survive unchanged polling without clearing work and reappear after recovery", async () => {
  const world = makeWorld({ offline: true, queued: true });
  const controller = await boot(world);
  try {
    const before = controller.result();
    assert.equal(before.error, "network_unavailable");
    const disk = world.disk.get(world.account);
    before.dismissFeedback("network-banner");
    assert.equal(controller.result().dismissedFeedback, "network-banner");
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().authStatus, before.authStatus);
    assert.equal(
      controller.result().transitionPending,
      before.transitionPending,
    );
    assert.equal(world.disk.get(world.account), disk);
    await controller.result().refresh();
    assert.equal(controller.result().dismissedFeedback, "network-banner");

    world.offline = false;
    await controller.result().refresh();
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().dismissedFeedback, null);
    world.offline = true;
    await controller.result().refresh();
    assert.equal(controller.result().error, "network_unavailable");
    assert.equal(controller.result().dismissedFeedback, null);
  } finally {
    controller.unmount();
  }
});

test("first cancelled login stays signed out and uses a temporary notice", async () => {
  const world = ownerWorld();
  world.session = false;
  world.cachedIdentity = null;
  const controller = world.mount();
  try {
    await until(() => !controller.result().booting, "signed-out bootstrap");
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_cancelled");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().notice, "sign_in_cancelled");
    world.advanceTimers(5000);
    assert.equal(controller.result().notice, null);
    assert.equal(world.session, false);
    assert.equal(world.personalClears, 0);
  } finally {
    controller.unmount();
  }
});

test("cancelling login preserves a verified session and an old timer cannot clear a newer notice", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  try {
    const before = world.disk.get(world.account);
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_cancelled");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, null);
    assert.equal(controller.result().snapshot.family.id, "family-a");
    assert.equal(world.disk.get(world.account), before);
    const oldTimer = [...world.timers.values()][0].callback;
    world.advanceTimers(2500);
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    oldTimer();
    assert.equal(controller.result().notice, "sign_in_cancelled");
    world.advanceTimers(2500);
    assert.equal(controller.result().notice, "sign_in_cancelled");
    world.advanceTimers(2500);
    assert.equal(controller.result().notice, null);
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    const cancelledTimer = [...world.timers.values()][0].callback;
    await controller.result().signOut();
    cancelledTimer();
    assert.equal(controller.result().notice, "signed_out");
    assert.equal(controller.result().authStatus, "signed_out");
  } finally {
    controller.unmount();
  }
});

test("cancellation notice expiry does not dismiss an unresolved local-save failure", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  try {
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    await assert.rejects(
      controller
        .result()
        .setDraft({ ...controller.result().draft, amount: "150" }),
      /local_save_failed/,
    );
    world.beforeAuthSignIn = async () => {
      throw new Error("sign_in_cancelled");
    };
    await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
    assert.equal(controller.result().error, "local_save_failed");
    world.advanceTimers(5000);
    assert.equal(controller.result().notice, null);
    assert.equal(controller.result().error, "local_save_failed");
  } finally {
    controller.unmount();
  }
});

test("identity-only no-family verification does not clear a failed local write", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    await assert.rejects(
      controller.result().discardDraft(),
      /local_save_failed/,
    );
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "authenticated");
    assert.equal(controller.result().error, "local_save_failed");
    world.advanceTimers(5000);
    assert.equal(controller.result().error, "local_save_failed");
  } finally {
    controller.unmount();
  }
});

test("unmount cancels transient notice cleanup without letting stale callbacks update state", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  world.beforeAuthSignIn = async () => {
    throw new Error("sign_in_cancelled");
  };
  await assert.rejects(controller.result().signIn(), /sign_in_cancelled/);
  const staleTimer = [...world.timers.values()][0].callback;
  controller.unmount();
  assert.equal(world.timers.size, 0);
  staleTimer();
  assert.equal(controller.result().notice, "sign_in_cancelled");
});

test("known expired authentication blocks destructive intent and receipt writes", async () => {
  const world = ownerWorld();
  world.ownerSetupDisk.set(world.account, "private-personal-history");
  const controller = await boot(world);
  try {
    world.identityError = { code: "token_expired", status: 401 };
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "reauth_required");
    const before = world.disk.get(world.account);
    const mutations = world.http.filter((request) => request.operation).length;
    await assert.rejects(
      controller.result().deleteAccount(),
      /sign_in_required/,
    );
    await assert.rejects(
      controller.result().declineInvitation("invite-b"),
      /sign_in_required/,
    );
    assert.equal(world.deletionReceipt, null);
    assert.equal(world.read().transition, null);
    assert.equal(world.disk.get(world.account), before);
    assert.equal(
      world.http.filter((request) => request.operation).length,
      mutations,
    );
    assert.equal(
      world.ownerSetupDisk.get(world.account),
      "private-personal-history",
    );
    assert.equal(world.personalClears, 0);
    await controller.result().signOut();
    assert.equal(controller.result().authStatus, "signed_out");
  } finally {
    controller.unmount();
  }
});

test("an action auth rejection pauses authentication and retains its unresolved transition", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.beforeMutation = async () => {
      throw new Error("sign_in_required");
    };
    await assert.rejects(
      controller.result().deleteAccount(),
      /sign_in_required/,
    );
    assert.equal(controller.result().authStatus, "reauth_required");
    assert.equal(controller.result().transitionPending, true);
    world.advanceTimers(5000);
    assert.equal(controller.result().error, "sign_in_required");
    assert.equal(controller.result().transitionPending, true);
  } finally {
    controller.unmount();
  }
});

test("a stale server action after explicit logout cannot turn signed out into expired", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  const deleteAccount = controller.result().deleteAccount;
  try {
    await controller.result().signOut();
    await assert.rejects(deleteAccount(), /sign_in_required/);
    assert.equal(controller.result().authStatus, "signed_out");
    assert.equal(world.deletionReceipt, null);
    assert.equal(world.read(), null);
  } finally {
    controller.unmount();
  }
});

test("full record offline save survives restart and sends exactly the durably saved operation", async () => {
  const world = makeWorld();
  const first = await boot(world);
  const entry = {
    id: "growth-full",
    type: "growth",
    start: "2026-09-01T01:00:00.000Z",
    weight: 3.725,
    note: "Original precise value",
  };
  await first.result().saveRecord("entry", entry);
  assert.equal(world.recordsSent.length, 0);
  const op = world.read().records[0].operation;
  first.unmount();
  world.offline = false;
  const next = world.mount();
  await until(
    () => world.recordsSent.length === 1 && !next.result().syncing,
    "full record restart sync",
  );
  assert.equal(world.recordsSent[0].durablySaved, true);
  assert.deepEqual(world.recordsSent[0].operation, op);
  assert.equal(next.result().sharedState.entries[0].weight, 3.725);
  assert.equal(world.read().records.length, 0);
  next.unmount();
});

const liveSleep = {
  id: "live-sleep",
  type: "sleep",
  start: "2026-09-01T01:00:00.000Z",
  note: "",
};
test("timer starts are durably projected before their authoritative preflight finishes", async () => {
  const timerFeed = {
    id: "preflight-feed",
    type: "feed",
    feedKind: "formula",
    feedRunning: true,
    amount: 120,
    start: "2026-09-01T01:00:00.000Z",
    note: "",
  };
  for (const entry of [liveSleep, timerFeed]) {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    const gate = deferred();
    try {
      world.http.length = 0;
      world.beforeSleepFeedSnapshot = () => gate.promise;
      await c.result().saveRecord("entry", entry);
      await until(
        () =>
          world.http.some((request) =>
            request.url.endsWith("/sleep-feed-snapshot"),
          ),
        `${entry.type} timer preflight`,
      );
      const projected = c
        .result()
        .sharedState.entries.find((item) => item.id === entry.id);
      assert.equal(
        JSON.stringify(projected),
        JSON.stringify(entry),
        entry.type,
      );
      assert.equal(world.read().records.length, 1, entry.type);
      assert.equal(
        world.read().records[0].operation.recordId,
        entry.id,
        entry.type,
      );
      assert.equal(world.recordsSent.length, 0, entry.type);
      gate.resolve();
      await until(
        () => world.recordsSent.length === 1 && !c.result().syncing,
        `${entry.type} timer background send`,
      );
      assert.equal(world.recordsSent[0].durablySaved, true, entry.type);
    } finally {
      gate.resolve();
      c.unmount();
    }
  }
});

test("an unrelated remote feed remains independent while a sleep stop projects and syncs", async () => {
  const world = makeWorld({ offline: false });
  world.server.entries = [
    {
      entry: liveSleep,
      version: "sleep-version",
      recordedBy: "user-a",
      lastEditedBy: "user-a",
    },
  ];
  world.server.revision = "1";
  const c = await boot(world);
  const gate = deferred();
  const stoppedAt = "2026-09-01T01:05:00.000Z";
  const remoteFeed = {
    id: "other-members-feed",
    type: "feed",
    start: "2026-09-01T01:02:00.000Z",
    end: "2026-09-01T01:04:00.000Z",
    feedKind: "formula",
    amount: 90,
    note: "",
  };
  try {
    world.server.entries.push({
      entry: remoteFeed,
      version: "feed-version",
      recordedBy: "other-user",
      lastEditedBy: "other-user",
    });
    world.server.revision = "2";
    world.http.length = 0;
    world.beforeSleepFeedSnapshot = () => gate.promise;

    await c.result().finishSleep(liveSleep.id, stoppedAt);
    await until(
      () =>
        world.http.some((request) =>
          request.url.endsWith("/sleep-feed-snapshot"),
        ),
      "sleep-stop preflight",
    );
    assert.equal(
      c.result().sharedState.entries.find((entry) => entry.id === liveSleep.id)
        ?.end,
      stoppedAt,
    );
    assert.equal(world.read().records[0].timerCompletion, "sleep");
    assert.equal(world.recordsSent.length, 0);
    assert.equal(c.result().recordConflicts.length, 0);

    gate.resolve();
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "independent sleep completion",
    );
    assert.equal(world.recordsSent[0].operation.recordId, liveSleep.id);
    assert.equal(world.recordsSent[0].operation.entry.end, stoppedAt);
    assert.deepEqual(
      world.server.entries.find((item) => item.entry.id === remoteFeed.id)
        ?.entry,
      remoteFeed,
    );
    assert.equal(c.result().recordConflicts.length, 0);
    assert.equal(world.read().records.length, 0);
  } finally {
    gate.resolve();
    c.unmount();
  }
});

test("timer preflight finds an active sleep before either member can queue a duplicate", async () => {
  for (const recordedBy of ["other-user", "user-a"]) {
    const world = makeWorld({ offline: false });
    const c = await boot(world);
    try {
      world.server.entries = [
        {
          entry: liveSleep,
          version: "1",
          recordedBy,
          lastEditedBy: recordedBy,
        },
      ];
      world.server.revision = "2";
      const result = await c.result().refreshActiveTimer("sleep");
      assert.equal(result.refreshed, true, recordedBy);
      assert.equal(result.activeId, liveSleep.id, recordedBy);
      assert.equal(c.result().canControlSleep(liveSleep.id), true, recordedBy);
      assert.equal(world.recordsSent.length, 0, recordedBy);
    } finally {
      c.unmount();
    }
  }
});
test("timer preflight distinguishes an offline snapshot from a changed sharing context", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.snapshotOffline = true;
    const offline = await c.result().refreshActiveTimer("sleep");
    assert.equal(offline.refreshed, false);
    assert.equal(offline.activeId, null);

    world.snapshotOffline = false;
    let replaceGrant = true;
    world.beforeSnapshot = async () => {
      if (!replaceGrant) return;
      replaceGrant = false;
      const family = {
        ...world.identity.families[0],
        id: "family-b",
        membershipId: "grant-b",
      };
      world.identity.families = [family];
      world.server = {
        ...world.server,
        family,
        historyId: "history-b",
        revision: "0",
        entries: [],
        members: [
          {
            ...world.server.members[0],
            membershipId: "grant-b",
          },
        ],
      };
    };
    const attemptedStart = { ...liveSleep, id: "new-family-sleep" };
    await assert.rejects(async () => {
      await c.result().refreshActiveTimer("sleep");
      await c.result().saveRecord("entry", attemptedStart);
    }, /membership_changed/);
    assert.equal(c.result().fullSnapshot?.family.id, "family-b");
    assert.equal(c.result().fullSnapshot?.family.membershipId, "grant-b");
    assert.equal(world.server.entries.length, 0);
    assert.equal(world.recordsSent.length, 0);
    assert.equal(
      c
        .result()
        .sharedState.entries.some((entry) => entry.id === attemptedStart.id),
      false,
    );
  } finally {
    c.unmount();
  }
});
test("a caregiver can finish another member's active sleep without gaining ordinary edit permission", async () => {
  const world = makeWorld({ offline: false });
  world.server.family.role = "caregiver";
  world.server.members[0].role = "caregiver";
  world.server.entries = [
    {
      entry: liveSleep,
      version: "1",
      recordedBy: "other-user",
      lastEditedBy: "other-user",
    },
  ];
  const c = await boot(world);
  try {
    assert.equal(c.result().canEditRecord("entry", liveSleep.id), false);
    assert.equal(c.result().canControlSleep(liveSleep.id), true);
    await c.result().finishSleep(liveSleep.id, "2026-09-01T01:02:00.000Z");
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "cross-member sleep finish",
    );
    assert.equal(world.recordsSent[0].operation.kind, "update");
    assert.equal(world.server.entries[0].recordedBy, "other-user");
    assert.equal(world.server.entries[0].endedBy, world.identity.user.id);
    assert.equal(world.server.entries[0].entry.end, "2026-09-01T01:02:00.000Z");
  } finally {
    c.unmount();
  }
});
test("live sleep controls project start and quick discard without waiting for the API", async () => {
  const world = makeWorld({ offline: false });
  const receipt = deferred();
  world.beforeRecord = async (operation) => {
    if (operation.kind === "create") await receipt.promise;
  };
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveSleep);
    await until(() => world.recordsSent.length === 1, "in-flight sleep create");
    assert.equal(c.result().canEditRecord("entry", liveSleep.id), false);
    assert.equal(c.result().canControlSleep(liveSleep.id), true);
    const original = structuredClone(world.recordsSent[0].operation);
    await c.result().finishSleep(liveSleep.id, "2026-09-01T01:00:10.000Z");
    assert.equal(c.result().sharedState.entries.length, 0);
    assert.equal(c.result().canControlSleep(liveSleep.id), false);
    assert.deepEqual(world.read().records[0].operation, original);
    assert.ok(world.read().records[0].sleepFollowUp);
    await assert.rejects(
      c.result().finishSleep(liveSleep.id, "2026-09-01T01:00:11.000Z"),
      /record_pending/,
    );
    receipt.resolve();
    await until(
      () => world.recordsSent.length === 2 && !c.result().syncing,
      "durable quick-sleep removal",
    );
    assert.equal(world.recordsSent[1].operation.kind, "delete");
    assert.notEqual(
      world.recordsSent[1].operation.operationId,
      original.operationId,
    );
    assert.ok(world.recordsSent.every((sent) => sent.durablySaved));
    assert.equal(world.server.entries.length, 0);
  } finally {
    receipt.resolve();
    c.unmount();
  }
});
test("offline completed sleep survives restart and drains original create then versioned finish without another refresh", async () => {
  const world = makeWorld();
  const first = await boot(world);
  await first.result().saveRecord("entry", liveSleep);
  await first.result().finishSleep(liveSleep.id, "2026-09-01T01:01:00.000Z");
  const original = structuredClone(world.read().records[0].operation);
  const followUpId = world.read().records[0].sleepFollowUp.operationId;
  assert.equal(
    first.result().sharedState.entries[0].end,
    "2026-09-01T01:01:00.000Z",
  );
  first.unmount();
  world.offline = false;
  world.http.length = 0;
  const next = world.mount();
  try {
    await until(
      () => world.recordsSent.length === 2 && !next.result().syncing,
      "restarted original sleep create and durable finish",
    );
    assert.equal(
      next.result().sharedState.entries[0].end,
      "2026-09-01T01:01:00.000Z",
    );
    assert.deepEqual(world.recordsSent[0].operation, original);
    assert.equal(world.recordsSent[1].operation.operationId, followUpId);
    assert.equal(world.recordsSent[1].operation.baseVersion, "1");
    assert.equal(world.server.entries[0].entry.end, "2026-09-01T01:01:00.000Z");
    assert.equal(world.read().records.length, 0);
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 1);
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
      3,
      "one initial authority read and one receipt read for each immutable operation",
    );
  } finally {
    next.unmount();
  }
});
test("failed durable sleep stop rolls back projection and does not send the stop", async () => {
  const world = makeWorld();
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveSleep);
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    await assert.rejects(
      c.result().finishSleep(liveSleep.id, "2026-09-01T01:00:10.000Z"),
      /local_save_failed/,
    );
    assert.equal(c.result().canControlSleep(liveSleep.id), true);
    assert.equal(c.result().sharedState.entries[0].end, undefined);
    assert.equal(world.read().records[0].sleepFollowUp, undefined);
    assert.equal(world.recordsSent.length, 0);
  } finally {
    c.unmount();
  }
});
test("lost sleep-create response retries the immutable ID before applying the durable stop", async () => {
  const world = makeWorld({ offline: false });
  let failResponse = true;
  world.beforeRecord = async () => {
    if (failResponse) {
      failResponse = false;
      throw new Error("network_unavailable");
    }
  };
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveSleep);
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "lost sleep-create response",
    );
    assert.equal(c.result().error, "network_unavailable");
    const original = structuredClone(world.recordsSent[0].operation);
    world.offline = true;
    await c.result().finishSleep(liveSleep.id, "2026-09-01T01:00:10.000Z");
    world.offline = false;
    await c.result().refresh();
    await c.result().refresh();
    assert.deepEqual(world.recordsSent[1].operation, original);
    assert.equal(world.recordsSent.at(-1).operation.kind, "delete");
    assert.equal(world.server.entries.length, 0);
    assert.equal(world.read().records.length, 0);
  } finally {
    c.unmount();
  }
});
test("accepted sleep with an unavailable snapshot resumes its stop safely after restart", async () => {
  const world = makeWorld();
  const first = await boot(world);
  await first.result().saveRecord("entry", liveSleep);
  await first.result().finishSleep(liveSleep.id, "2026-09-01T01:00:10.000Z");
  world.beforeRecord = async () => {
    world.snapshotOffline = true;
  };
  world.offline = false;
  await first.result().refresh();
  assert.equal(world.read().records[0].status, "accepted");
  assert.equal(first.result().sharedState.entries.length, 0);
  first.unmount();
  world.snapshotOffline = false;
  world.beforeRecord = async () => {};
  const next = world.mount();
  try {
    await until(
      () => world.recordsSent.length === 2 && !next.result().syncing,
      "resuming accepted sleep stop",
    );
    assert.equal(world.recordsSent[1].operation.kind, "delete");
    assert.equal(world.server.entries.length, 0);
    assert.equal(world.read().records.length, 0);
  } finally {
    next.unmount();
  }
});
test("directory revocation stays hidden after restart even when family SQLite purge fails", async () => {
  const world = makeWorld({ offline: false });
  const first = await boot(world);
  assert.ok(first.result().sharedState);
  world.identityDenied = true;
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  await first.result().refresh();
  assert.equal(first.result().sharedState, null);
  assert.deepEqual(world.cachedIdentity.families, []);
  first.unmount();
  world.offline = true;
  const next = world.mount();
  await until(() => !next.result().booting, "revoked restart");
  assert.equal(next.result().sharedState, null);
  next.unmount();
});
test("full record conflict refreshes winner and preserves failed operation without overwriting", async () => {
  const world = makeWorld({ offline: false });
  const entry = {
    id: "full",
    type: "diaper",
    start: "2026-09-01T01:00:00.000Z",
    diaperKind: "wet",
    note: "winner",
  };
  world.server.entries = [
    { entry, version: "2", recordedBy: "user-a", lastEditedBy: "other" },
  ];
  const c = await boot(world);
  await c.result().saveRecord("entry", { ...entry, note: "loser" }, "1");
  await until(
    () => c.result().recordConflicts.length === 1 && !c.result().syncing,
    "conflict refresh",
  );
  assert.equal(c.result().sharedState.entries[0].note, "winner");
  assert.equal(c.result().recordConflicts[0].error, "record_changed");
  c.unmount();
});
function ownerWorld() {
  const world = makeWorld({ offline: false });
  world.identity.families = [];
  world.cachedIdentity.families = [];
  world.data.state.snapshot = null;
  world.data.state.draft = null;
  world.disk.set(world.account, JSON.stringify(world.data.state));
  world.personalSource.entries = [
    {
      id: "first",
      type: "feed",
      feedKind: "expressed",
      start: "2026-09-01T01:00:00.000Z",
      amount: 81.125,
      note: "Owner history",
    },
  ];
  return world;
}

test("Watch commands persist stable operation and receipt together, survive restart and reject other workspaces", async () => {
  const world = makeWorld({ offline: false });
  world.server.watchRecordingEnabled = true;
  const controller = await boot(world);
  const command = {
    schemaVersion: 1,
    commandId: "71111111-1111-4111-8111-111111111111",
    recordId: "72222222-2222-4222-8222-222222222222",
    workspaceKey: controller.result().watchWorkspaceKey,
    generation: 1,
    createdAt: new Date().toISOString(),
    kind: "create",
    entry: {
      id: "72222222-2222-4222-8222-222222222222",
      type: "diaper",
      start: new Date().toISOString(),
      diaperKind: "wet",
      note: "",
    },
  };
  try {
    world.offline = true;
    const receipt = await controller.result().applyWatchCommand(command);
    assert.equal(receipt.status, "pending");
    assert.equal(
      world.read().records[0].operation.operationId,
      command.commandId,
    );
    assert.equal(
      world.read().watchLedger[command.commandId].receipt.status,
      "pending",
    );
    const replay = await controller.result().applyWatchCommand(command);
    assert.equal(replay.status, "pending");
    assert.equal(world.read().records.length, 1);
    await assert.rejects(
      controller
        .result()
        .applyWatchCommand({ ...command, workspaceKey: "another-account" }),
      /membership_changed/,
    );
  } finally {
    controller.unmount();
  }
  const restarted = await boot(world);
  try {
    assert.equal(restarted.result().watchReceipts[0].status, "pending");
    world.offline = false;
    await restarted.result().refresh();
    assert.equal(restarted.result().watchReceipts[0].status, "shared");
    assert.equal(world.recordsSent[0].operation.operationId, command.commandId);
    assert.equal(
      world.read().watchLedger[command.commandId].receipt.status,
      "shared",
    );
  } finally {
    restarted.unmount();
  }
});

test("Watch family ingestion failure commits neither record nor receipt", async () => {
  const world = makeWorld({ offline: false });
  world.server.watchRecordingEnabled = true;
  const controller = await boot(world);
  try {
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    const id = "73333333-3333-4333-8333-333333333333";
    await assert.rejects(
      controller.result().applyWatchCommand({
        schemaVersion: 1,
        commandId: id,
        recordId: id,
        workspaceKey: controller.result().watchWorkspaceKey,
        generation: 1,
        createdAt: new Date().toISOString(),
        kind: "create",
        entry: {
          id,
          type: "diaper",
          start: new Date().toISOString(),
          diaperKind: "wet",
          note: "",
        },
      }),
      /local_save_failed/,
    );
    assert.equal(world.read().records?.length ?? 0, 0);
    assert.equal(world.read().watchLedger, undefined);
    assert.equal(controller.result().sharedState.entries.length, 0);
  } finally {
    controller.unmount();
  }
});

for (const flag of [undefined, false]) {
  test(`family Watch admission stays disabled when snapshot flag is ${String(flag)}`, async () => {
    const world = makeWorld({ offline: false });
    if (flag !== undefined) world.server.watchRecordingEnabled = flag;
    const controller = await boot(world);
    try {
      assert.equal(controller.result().watchRecordingEnabled, false);
      assert.equal(controller.result().getWatchState().state, null);
      assert.ok(
        controller.result().getWatchState().readableState,
        "read-only widget aggregates do not require the Watch write rollout",
      );
      assert.ok(
        controller.result().sharedState,
        "ordinary phone records remain available",
      );
      const id = "74444444-4444-4444-8444-444444444444";
      await assert.rejects(
        controller.result().applyWatchCommand({
          schemaVersion: 1,
          commandId: id,
          recordId: id,
          workspaceKey: controller.result().watchWorkspaceKey,
          generation: 1,
          createdAt: new Date().toISOString(),
          kind: "create",
          entry: {
            id,
            type: "diaper",
            start: new Date().toISOString(),
            diaperKind: "wet",
            note: "",
          },
        }),
        /watch_recording_unavailable/,
      );
      assert.equal(world.read().records?.length ?? 0, 0);
    } finally {
      controller.unmount();
    }
  });
}

test("disabling server Watch admission pauses durable Watch outbox until the timer guard returns", async () => {
  const world = makeWorld({ offline: false });
  world.server.watchRecordingEnabled = true;
  const controller = await boot(world);
  try {
    assert.equal(controller.result().watchRecordingEnabled, true);
    assert.ok(controller.result().getWatchState().state);
    world.offline = true;
    const id = "75555555-5555-4555-8555-555555555555";
    await controller.result().applyWatchCommand({
      schemaVersion: 1,
      commandId: id,
      recordId: id,
      workspaceKey: controller.result().watchWorkspaceKey,
      generation: 1,
      createdAt: new Date().toISOString(),
      kind: "create",
      entry: {
        id,
        type: "diaper",
        start: new Date().toISOString(),
        diaperKind: "wet",
        note: "",
      },
    });
    world.offline = false;
    world.server.watchRecordingEnabled = false;
    await controller.result().refresh();
    assert.equal(controller.result().getWatchState().state, null);
    assert.equal(world.recordsSent.length, 0);
    assert.equal(world.read().watchLedger[id].receipt.status, "pending");
    assert.equal(world.read().records.length, 1);
    world.server.watchRecordingEnabled = true;
    await controller.result().refresh();
    assert.equal(world.recordsSent.length, 1);
    assert.equal(world.read().watchLedger[id].receipt.status, "shared");
  } finally {
    controller.unmount();
  }
});

test("confirmed family revocation invalidates native Watch context before another snapshot exists", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  try {
    const prior = world.watchInvalidations ?? 0;
    world.identity.families = [];
    await controller.result().refresh();
    assert.ok(world.watchInvalidations > prior);
    assert.equal(controller.result().watchWorkspaceKey, null);
    assert.equal(controller.result().getWatchState().state, null);
  } finally {
    controller.unmount();
  }
});

test("notification refresh distinguishes a readable offline cache from newly verified access", async () => {
  const world = makeWorld({ offline: false });
  const controller = await boot(world);
  try {
    world.http.length = 0;
    world.offline = true;
    assert.equal(await controller.result().refreshForNotification(), false);
    assert.ok(
      controller.result().sharedState,
      "ordinary offline reading remains available",
    );
    world.offline = false;
    assert.equal(await controller.result().refreshForNotification(), true);
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 0);
    world.identity.families = [];
    assert.equal(await controller.result().refreshForNotification(), false);
    assert.deepEqual(
      world.http
        .filter(({ url }) => url === "/v1/me")
        .map(({ reason }) => reason),
      ["recovery"],
    );
  } finally {
    controller.unmount();
  }
});

test("family creation fences a known undrained Watch inbox before committing a transition", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.watchInbox = ["pending-native-command"];
    await assert.rejects(
      controller.result().createFamilyFromSeed(ownerSeed(world)),
      /watch_pending/,
    );
    assert.equal(world.read().transition, null);
    assert.ok(world.watchSuspends > 0);
    assert.equal(world.mutationReceipts.size, 0);
  } finally {
    controller.unmount();
  }
});
function ownerSeed(world) {
  return {
    schemaVersion: 1,
    source: structuredClone(world.personalSource),
    inviteeEmails: ["family@example.test"],
    extrasSchemaVersion: 1,
    extraRecords: structuredClone(world.personalExtras),
    counts: {
      feed: 1,
      diaper: 0,
      sleep: 0,
      growth: 0,
      milestone: 0,
      care: 0,
      total: 1,
    },
  };
}
test("extras capability is required before new creation or join can clear personal data", async () => {
  for (const method of ["create", "join"]) {
    const world = ownerWorld();
    world.capabilities = {
      schemaVersion: 2,
      recordKinds: ["feed", "diaper", "sleep", "growth", "milestone", "care"],
      maxSeedBytes: 33554432,
    };
    const c = await boot(world);
    await assert.rejects(
      method === "create"
        ? c.result().createFamilyFromSeed(ownerSeed(world))
        : c.result().acceptInvitation("invite-b"),
      /sharing_unavailable/,
    );
    assert.equal(world.personalClears, 0);
    assert.equal(
      world.http.some((q) => q.operation?.operationId),
      false,
    );
    c.unmount();
  }
});
test("family creation compares extras again under the personal storage barrier", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  const seed = ownerSeed(world);
  world.personalExtras.push({
    id: "play-selection",
    kind: "play-selection",
    selection: { included: ["face"], excluded: [] },
  });
  await assert.rejects(
    c.result().createFamilyFromSeed(seed),
    /owner_source_changed/,
  );
  assert.equal(world.personalClears, 0);
  assert.equal(
    world.http.some((q) => q.url === "/v2/families"),
    false,
  );
  c.unmount();
});
test("a reminder already being scheduled must finish before the final reviewed source comparison", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  const seed = ownerSeed(world);
  world.beforeReminderDrain = async () => {
    world.personalExtras.push({
      id: "reminder-settings",
      kind: "reminder-settings",
      settings: null,
    });
  };
  await assert.rejects(
    c.result().createFamilyFromSeed(seed),
    /owner_source_changed/,
  );
  assert.equal(
    world.http.some((q) => q.url === "/v2/families"),
    false,
  );
  assert.equal(world.personalClears, 0);
  c.unmount();
});
test("family extras save through the durable versioned outbox and survive refresh", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const record = {
    id: "play-selection",
    kind: "play-selection",
    selection: { included: ["face"], excluded: [] },
  };
  await c.result().saveRecord("extra", record);
  await until(
    () => world.recordsSent.length === 1 && !c.result().syncing,
    "extra synchronization",
  );
  assert.equal(world.recordsSent[0].durablySaved, true);
  assert.deepEqual(world.recordsSent[0].operation.extraRecord, record);
  assert.equal(c.result().sharedExtras[0].record.kind, "play-selection");
  c.unmount();
});

test("collaborator hook persists an offline cross-author update and syncs the last save before allowing deletion", async () => {
  const world = makeWorld({ offline: false });
  world.data.state.snapshot.family.role = "caregiver";
  world.data.state.snapshot.members[0].role = "caregiver";
  world.identity.families[0].role = "caregiver";
  world.data.state.snapshot.collaborativeEditingEnabled = true;
  const entry = {
    id: "shared-diaper",
    type: "diaper",
    start: new Date().toISOString(),
    diaperKind: "wet",
    note: "Owner's record",
  };
  world.data.state.snapshot.entries = [
    { entry, version: "1", recordedBy: "other", lastEditedBy: "other" },
  ];
  world.server = structuredClone(world.data.state.snapshot);
  const c = await boot(world);
  try {
    assert.equal(c.result().canEditRecord("entry", entry.id), true);
    assert.equal(c.result().canDeleteRecord("entry", entry.id), true);
    assert.equal(c.result().canEditRecord("extra", "avatar"), false);
    world.offline = true;
    await c
      .result()
      .saveRecord("entry", { ...entry, note: "My offline save" }, "1");
    await until(() => !c.result().syncing, "offline save completes locally");
    const operation = structuredClone(world.read().records[0].operation);
    assert.equal(operation.editPolicy, "last-server-save-wins-v1");
    assert.equal(
      c.result().canDeleteRecord("entry", entry.id),
      false,
      "do not delete an unresolved pending save",
    );
    world.server.entries[0].version = "2";
    world.server.entries[0].entry.note = "Other newer save";
    world.server.revision = "2";
    world.offline = false;
    await c.result().refresh();
    await until(
      () => world.read().records.length === 0 && !c.result().syncing,
      "collaborative outbox acknowledged",
    );
    assert.deepEqual(world.recordsSent[0].operation, operation);
    assert.equal(world.recordsSent[0].durablySaved, true);
    assert.equal(world.server.entries[0].entry.note, "My offline save");
    assert.equal(world.server.entries[0].recordedBy, "other");
    assert.equal(world.server.entries[0].lastEditedBy, "user-a");
    assert.equal(c.result().canDeleteRecord("entry", entry.id), true);
    world.offline = true;
    await c
      .result()
      .deleteRecord("entry", entry.id, world.server.entries[0].version);
    await until(
      () => !c.result().syncing,
      "offline deletion is durably pending",
    );
    const deletion = structuredClone(world.read().records[0].operation);
    world.server.entries[0].entry.note =
      "Changed after the deletion was queued";
    world.server.entries[0].version = "4";
    world.server.revision = "4";
    world.offline = false;
    await c.result().refresh();
    await until(
      () => world.read().records.length === 0 && !c.result().syncing,
      "collaborator deletion acknowledged",
    );
    assert.equal(world.server.entries.length, 0);
    assert.deepEqual(world.recordsSent[1].operation, deletion);
    assert.equal(world.recordsSent[1].durablySaved, true);
    assert.equal(world.recordsSent[1].operation.kind, "delete");
    assert.equal(
      world.recordsSent[1].operation.editPolicy,
      "first-delete-wins-v1",
    );
  } finally {
    c.unmount();
  }
});
test("extra read failure before dispatch releases creation intent without clearing personal history", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  world.personalCaptureError = "avatar_read_failed";
  await assert.rejects(
    c.result().createFamilyFromSeed(ownerSeed(world)),
    /avatar_read_failed/,
  );
  assert.equal(world.read().transition, null);
  assert.equal(world.personalClears, 0);
  assert.equal(
    world.http.some((q) => q.url === "/v2/families"),
    false,
  );
  c.unmount();
});
test("a newly submitted seed without the extras review cannot activate a family", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  const seed = ownerSeed(world);
  delete seed.extrasSchemaVersion;
  delete seed.extraRecords;
  await assert.rejects(
    c.result().createFamilyFromSeed(seed),
    /owner_source_changed/,
  );
  assert.equal(world.personalClears, 0);
  assert.equal(world.read().transition, null);
  c.unmount();
});
test("family reminder delivery needs explicit local enable and logout clears it", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  assert.equal(c.result().notificationsEnabled, false);
  assert.equal(
    world.notificationCalls.some((call) => call.kind === "permission"),
    false,
  );
  await c.result().setNotificationsEnabled(true);
  assert.equal(c.result().notificationsEnabled, true);
  assert.equal(world.notificationOptIn.size, 1);
  await c.result().signOut();
  await until(
    () => world.notificationCalls.some((call) => call.kind === "clear"),
    "notification cleanup",
  );
  assert.equal(world.notificationOptIn.size, 0);
  c.unmount();
});

test("known auth expiry suspends notification delivery before another render", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const enable = c.result().setNotificationsEnabled;
  await enable(true);
  const before = world.notificationCalls.length;
  world.identityError = { code: "unauthorized", status: 401 };
  await c.result().refresh();
  assert.ok(
    world.notificationCalls
      .slice(before)
      .some((call) => call.kind === "suspend"),
  );
  await assert.rejects(
    enable(true),
    /refresh_required|sign_in_required|session_changed/,
  );
  assert.equal(
    world.notificationCalls
      .slice(before)
      .some((call) => call.kind === "permission"),
    false,
  );
  c.unmount();
});

test("pending notification enable cannot schedule after auth expiry without a render", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  const permission = deferred();
  world.beforeNotificationEnable = () => permission.promise;
  const enable = c.result().setNotificationsEnabled(true);
  await until(
    () => world.notificationCalls.some((call) => call.kind === "permission"),
    "native permission request",
  );
  world.identityError = { code: "unauthorized", status: 401 };
  await c.result().refresh();
  const before = world.notificationCalls.length;
  permission.resolve();
  await assert.rejects(enable, /session_changed|refresh_required/);
  assert.equal(
    world.notificationCalls.slice(before).some((call) => call.kind === "sync"),
    false,
  );
  c.unmount();
});

test("verified revocation cancels notifications before an identity cache write can stall", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  await c.result().setNotificationsEnabled(true);
  const write = deferred();
  world.beforeIdentitySave = () => write.promise;
  world.identity.families = [];
  const before = world.notificationCalls.length;
  const refresh = c.result().refresh();
  await tick();
  assert.ok(
    world.notificationCalls.slice(before).some((call) => call.kind === "clear"),
  );
  write.resolve();
  await refresh;
  c.unmount();
});

for (const method of ["leaveFamily", "closeFamily"]) {
  test(`${method} waits for native notification cleanup before reporting success`, async () => {
    const world = makeWorld({ offline: false });
    if (method === "leaveFamily") {
      world.server.family.role = "caregiver";
      world.identity.families[0].role = "caregiver";
      world.cachedIdentity.families[0].role = "caregiver";
      world.data.state.snapshot.family.role = "caregiver";
      world.disk.set(world.account, JSON.stringify(world.data.state));
    }
    const c = await boot(world);
    await c.result().setNotificationsEnabled(true);
    const cleanup = deferred();
    world.beforeNotificationClear = () => cleanup.promise;
    let completed = false;
    const departure = c
      .result()
      [method]()
      .then(() => {
        completed = true;
      });
    await tick();
    await tick();
    assert.ok(world.notificationCalls.some((call) => call.kind === "clear"));
    assert.equal(completed, false);
    cleanup.resolve();
    await departure;
    assert.equal(world.notificationOptIn.size, 0);
    c.unmount();
  });
}
test("lost full creation response restarts the same reviewed seed operation before activation cleanup", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  world.ownerSetupDisk.set(world.account, "private-source-draft");
  world.beforeMutation = async () => {
    throw new Error("network_unavailable");
  };
  await assert.rejects(
    c.result().createFamilyFromSeed(ownerSeed(world)),
    /network_unavailable/,
  );
  const operation = world.read().transition.operationId;
  assert.equal(world.personalClears, 0);
  assert.equal(c.result().sharedState, null);
  await assert.rejects(c.result().signOut(), /transition_pending/);
  c.unmount();
  world.beforeMutation = async () => {};
  const reopened = world.mount();
  await until(
    () => world.read().transition === null && !reopened.result().syncing,
    "full activation replay",
  );
  const sent = world.http.filter((q) => q.url === "/v2/families");
  assert.equal(sent.length, 2);
  assert.equal(sent[0].operation.declinePendingInvitations, true);
  assert.equal(sent[1].operation.declinePendingInvitations, true);
  assert.equal(sent[1].operation.operationId, operation);
  assert.equal(world.personalClears, 1);
  assert.equal(world.ownerSetupDisk.has(world.account), false);
  assert.equal(reopened.result().sharedState.entries[0].amount, 81.125);
  reopened.unmount();
});
test("activation stays frozen across restart when local cleanup fails and retries without another create", async () => {
  const world = ownerWorld();
  const c = await boot(world);
  world.beforePersonalClear = async () => {
    throw new Error("cleanup_failed");
  };
  await assert.rejects(
    c.result().createFamilyFromSeed(ownerSeed(world)),
    /cleanup_failed/,
  );
  assert.equal(world.read().transition.phase, "committed");
  assert.deepEqual(world.read().transition.body, {});
  assert.equal(c.result().sharedState, null);
  c.unmount();
  world.beforePersonalClear = async () => {};
  const beforeRestart = world.http.length;
  const next = world.mount();
  await until(() => world.read().transition === null, "cleanup resumed");
  assert.equal(world.http.filter((q) => q.url === "/v2/families").length, 1);
  assert.deepEqual(
    world.http
      .slice(beforeRestart)
      .filter(({ url }) => url === "/v1/me")
      .map(({ reason }) => reason),
    ["lifecycle"],
  );
  assert.equal(world.personalClears, 1);
  next.unmount();
});
test("activation handles a revoked grant or corrupt seed receipt without clearing personal data", async () => {
  for (const corruption of ["destination", "digest"]) {
    const world = ownerWorld();
    const c = await boot(world);
    world.beforeMutation = async (_, op) => {
      if (corruption === "digest")
        world.mutationReceipts.get(op.operationId).seedDigest = "wrong";
      else {
        world.server.family.membershipId = "new-grant";
        world.server.members[0].membershipId = "new-grant";
        world.identity.families = [structuredClone(world.server.family)];
      }
    };
    if (corruption === "digest")
      await assert.rejects(
        c.result().createFamilyFromSeed(ownerSeed(world)),
        /invalid_response/,
      );
    else await c.result().createFamilyFromSeed(ownerSeed(world));
    assert.equal(world.personalClears, 0);
    assert.equal(c.result().sharedState, null);
    if (corruption === "digest") assert.notEqual(world.read().transition, null);
    else {
      assert.equal(world.read().transition, null);
      assert.equal(world.read().snapshot, null);
      assert.equal(c.result().notice, "membership_revoked");
    }
    c.unmount();
  }
});
test("unsupported full capabilities never submit seed or clear private storage", async () => {
  const world = ownerWorld();
  world.capabilities = {
    schemaVersion: 1,
    recordKinds: ["feed"],
    maxSeedBytes: 1,
  };
  const c = await boot(world);
  await assert.rejects(
    c.result().createFamilyFromSeed(ownerSeed(world)),
    /full_sharing_unavailable/,
  );
  assert.equal(world.personalClears, 0);
  assert.equal(
    world.http.some((q) => q.url === "/v2/families"),
    false,
  );
  c.unmount();
});
test("a sync in flight cannot send an optimistic outbox Save before SQLite commits", async () => {
  const world = makeWorld({ offline: false });
  const snapshotWrite = deferred();
  const outboxWrite = deferred();
  world.beforeCommit = async ({ number }) => {
    if (number === 1) await snapshotWrite.promise;
    if (number === 2) await outboxWrite.promise;
  };
  const controller = world.mount();
  try {
    await until(
      () => world.transactions.length === 1,
      "first snapshot disk write",
    );
    const saving = controller.result().saveDraft();
    snapshotWrite.resolve();
    await until(() => world.transactions.length === 2, "outbox disk write");
    for (let index = 0; index < 10; index++) await tick();
    assert.equal(world.feedsSent.length, 0, "An unsaved operation was sent");
    outboxWrite.resolve();
    await saving;
    await until(
      () => world.feedsSent.length === 1 && !controller.result().syncing,
      "saved operation synchronization",
    );
    assert.ok(world.feedsSent.every((item) => item.durablySaved));
  } finally {
    snapshotWrite.resolve();
    outboxWrite.resolve();
    controller.unmount();
  }
});

for (const failure of ["credentials", "cache", "both"])
  test(`logout remains closed and reports an explicit error when ${failure} cleanup fails`, async () => {
    const world = makeWorld();
    const controller = await boot(world);
    if (failure !== "cache")
      world.beforeAuthSignOut = async () => {
        throw new Error("Native credential deletion failed");
      };
    if (failure !== "credentials")
      world.beforeDelete = async () => {
        throw new Error("Native database deletion failed");
      };
    try {
      await assert.rejects(controller.result().signOut(), {
        message: "sign_out_failed",
      });
      assert.equal(controller.result().user, null);
      assert.equal(controller.result().snapshot, null);
      assert.equal(controller.result().error, "sign_out_failed");
      assert.equal(
        world.authSignOutCalls,
        1,
        "Credential cleanup must still run if cache cleanup fails",
      );
      assert.equal(
        world.deleteCalls,
        1,
        "Cache cleanup must still run if credential cleanup fails",
      );
      const requestCount = world.http.length;
      await controller.result().refresh();
      assert.equal(
        world.http.length,
        requestCount,
        "Confirmed logout must prevent further authenticated requests",
      );
      await assert.rejects(controller.result().signIn(), {
        message: "sign_out_failed",
      });
      assert.equal(
        world.authSignInCalls,
        0,
        "Unfinished cleanup must block authentication even through direct hook calls",
      );
      world.beforeAuthSignOut = async () => {};
      world.beforeDelete = async () => {};
      await controller.result().signOut();
      assert.equal(
        world.read(),
        null,
        "Retry must clear the departing account even though user is already null",
      );
      assert.equal(world.session, false);
    } finally {
      controller.unmount();
    }
  });

for (const operation of ["typing", "save"])
  test(`${operation} reports local_save_failed when SQLite fails`, async () => {
    const world = makeWorld();
    const controller = await boot(world);
    world.beforeCommit = async () => {
      throw new Error("Native disk is full");
    };
    try {
      const promise =
        operation === "typing"
          ? controller.result().setDraft({
              ...controller.result().draft,
              note: "Cannot persist",
            })
          : controller.result().saveDraft();
      await assert.rejects(promise, { message: "local_save_failed" });
      assert.equal(controller.result().error, "local_save_failed");
      assert.equal(world.read().queue.length, 0);
      assert.equal(world.feedsSent.length, 0);
    } finally {
      controller.unmount();
    }
  });

test("failed credential cleanup blocks sign-in even without a verified account", async () => {
  const world = makeWorld();
  world.session = false;
  world.cachedIdentity = null;
  const controller = world.mount();
  world.beforeAuthSignOut = async () => {
    throw new Error("Native credential deletion failed");
  };
  try {
    await assert.rejects(controller.result().signOut(), {
      message: "sign_out_failed",
    });
    assert.equal(controller.result().user, null);
    await assert.rejects(controller.result().signIn(), {
      message: "sign_out_failed",
    });
    assert.equal(world.authSignInCalls, 0);
    world.beforeAuthSignOut = async () => {};
    await controller.result().signOut();
    assert.equal(world.session, false);
  } finally {
    controller.unmount();
  }
});

test("navigation drains already accepted typing and reopening waits for those disk writes", async () => {
  const world = makeWorld();
  const first = await boot(world);
  const gate = deferred();
  world.beforeCommit = async ({ number }) => {
    if (number === 1) await gate.promise;
  };
  const firstTyping = first
    .result()
    .setDraft({ ...first.result().draft, note: "First keystroke" });
  await until(() => world.transactions.length === 1, "first typing disk write");
  const lastTyping = first
    .result()
    .setDraft({ ...first.result().draft, note: "Latest keystroke" });
  const settlements = Promise.allSettled([firstTyping, lastTyping]);
  first.unmount();
  const reopened = world.mount();
  try {
    for (let index = 0; index < 5; index++) await tick();
    assert.equal(
      reopened.result().user,
      null,
      "Reopening exposed a stale cache while accepted writes were pending",
    );
    gate.resolve();
    await settlements;
    await until(
      () => reopened.result().user?.id === "user-a",
      "reopened account data",
    );
    assert.equal(world.read().draft.note, "Latest keystroke");
    assert.equal(reopened.result().draft.note, "Latest keystroke");
  } finally {
    gate.resolve();
    reopened.unmount();
  }
});

test("reauthentication with the same account retains private drafts and saved work", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  world.offline = false;
  world.snapshotOffline = true;
  try {
    await controller.result().signIn();
    assert.equal(controller.result().user.id, "user-a");
    assert.equal(controller.result().draft.recordId, "draft-a");
    assert.equal(
      controller.result().pending[0].operation.operationId,
      "saved-operation-a",
    );
    assert.equal(
      world.read().queue[0].operation.operationId,
      "saved-operation-a",
    );
    assert.equal(world.authSignOutCalls, 0);
  } finally {
    controller.unmount();
  }
});

test("reauthentication as a different account hides the original data and never sends its queue", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  world.beforeAuthSignIn = async () => {
    world.identity = {
      user: {
        id: "user-b",
        displayName: "Other test account",
        email: "test-b@example.invalid",
      },
      families: [],
    };
    world.offline = false;
  };
  try {
    await assert.rejects(controller.result().signIn(), {
      message: "account_mismatch",
    });
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().snapshot, null);
    assert.equal(controller.result().draft, null);
    assert.equal(controller.result().pending.length, 0);
    assert.equal(
      world.read().queue[0].operation.operationId,
      "saved-operation-a",
    );
    assert.equal(world.feedsSent.length, 0);
    assert.equal(world.session, false);
  } finally {
    controller.unmount();
  }
});

test("revocation and joining another family erase every recovery payload", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  const oldDraft = structuredClone(controller.result().draft);
  world.offline = false;
  world.identity.families = [];
  try {
    await controller.result().refresh();
    assert.equal(controller.result().draft, null);
    assert.equal(controller.result().conflicts.length, 0);
    assert.equal(world.read().queue.length, 0);
    const b = {
      ...world.server.family,
      id: "family-b",
      membershipId: "grant-b",
    };
    world.server = {
      ...world.server,
      family: b,
      members: [{ ...world.server.members[0], membershipId: "grant-b" }],
    };
    world.identity.families = [b];
    await controller.result().refresh();
    await assert.rejects(
      controller.result().setDraft(oldDraft),
      /draft_changed/,
    );
    await assert.rejects(
      controller.result().reviewPrivateDraft(),
      /family_unavailable/,
    );
    await assert.rejects(
      controller.result().reviewConflict("saved-operation-a"),
      /family_unavailable/,
    );
    assert.equal(world.feedsSent.length, 0);
    assert.equal(world.read().snapshot.family.id, "family-b");
  } finally {
    controller.unmount();
  }
});

test("lost leave response freezes workspace and restart reuses the durable operation", async () => {
  const world = makeWorld({ queued: true });
  world.data.state.snapshot.family.role = "caregiver";
  world.cachedIdentity.families[0].role = "caregiver";
  world.identity.families[0].role = "caregiver";
  world.server.family.role = "caregiver";
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const controller = await boot(world);
  world.offline = false;
  world.beforeMutation = async () => {
    throw new Error("network_unavailable");
  };
  await assert.rejects(
    controller.result().leaveFamily(),
    /network_unavailable/,
  );
  const intent = world.read().transition;
  assert.equal(intent.kind, "leave");
  assert.equal(controller.result().transitionPending, true);
  assert.equal(controller.result().snapshot, null);
  assert.equal(controller.result().draft, null);
  await assert.rejects(controller.result().saveDraft(), /transition_pending/);
  controller.unmount();
  world.beforeMutation = async () => {};
  const reopened = world.mount();
  try {
    await until(
      () =>
        world.read().transition === null &&
        world.http.filter((r) => r.url.endsWith("/leave")).length === 2,
      "idempotent leave recovery",
    );
    const requests = world.http.filter((r) => r.url.endsWith("/leave"));
    assert.equal(
      requests[0].operation.operationId,
      requests[1].operation.operationId,
    );
    assert.equal(requests[0].operation.operationId, intent.operationId);
    assert.equal(world.read().snapshot, null);
    assert.equal(world.read().draft, null);
    assert.equal(world.read().queue.length, 0);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    reopened.unmount();
  }
});

test("join keeps old storage intact until the replacement snapshot is downloaded", async () => {
  const world = makeWorld();
  const controller = await boot(world);
  const before = world.read();
  const b = { ...world.server.family, id: "family-b", membershipId: "grant-b" };
  world.server = {
    ...world.server,
    family: b,
    members: [{ ...world.server.members[0], membershipId: "grant-b" }],
  };
  world.offline = false;
  world.snapshotOffline = true;
  try {
    await assert.rejects(
      controller.result().acceptInvitation("invite-b"),
      /network_unavailable/,
    );
    assert.equal(controller.result().transitionPending, true);
    assert.equal(world.read().transition.phase, "committed");
    assert.deepEqual(world.read().draft, before.draft);
    assert.equal(world.read().snapshot.family.id, "family-a");
    world.snapshotOffline = false;
    await controller.result().refresh();
    assert.equal(world.read().transition, null);
    assert.equal(world.read().snapshot.family.id, "family-b");
    assert.equal(world.read().draft, null);
    assert.equal(world.read().queue.length, 0);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    controller.unmount();
  }
});

function joinWorld() {
  const world = ownerWorld();
  world.server.family.id = "family-b";
  world.server.family.membershipId = "grant-b";
  world.server.members[0].membershipId = "grant-b";
  return world;
}

function siblingProfile(id, name, { archived = false, amount = 60 } = {}) {
  return {
    id,
    archived,
    state: {
      schemaVersion: 1,
      profile: { name, birthDate: "2026-01-02", sex: "female" },
      entries: [
        {
          id: `${name}-feed`,
          type: "feed",
          feedKind: "formula",
          start: "2026-09-02T01:00:00.000Z",
          amount,
          note: `${name} history`,
        },
      ],
    },
    extras: [{ id: "avatar", kind: "avatar", dataUrl: null }],
  };
}
function siblingSeed(sibling) {
  return {
    schemaVersion: 1,
    source: structuredClone(sibling.state),
    inviteeEmails: [],
    extrasSchemaVersion: 1,
    extraRecords: structuredClone(sibling.extras),
    counts: {
      feed: sibling.state.entries.length,
      diaper: 0,
      sleep: 0,
      growth: 0,
      milestone: 0,
      care: 0,
      total: sibling.state.entries.length,
    },
  };
}
function familySeed(world) {
  return {
    first: ownerSeed(world),
    others: world.personalSiblings.map((sibling) => ({
      localChildId: sibling.id,
      archived: sibling.archived === true,
      seed: siblingSeed(sibling),
    })),
  };
}
function multiChildOwnerWorld() {
  const world = ownerWorld();
  world.personalSiblings = [
    siblingProfile("b1000000-0000-4000-8000-000000000001", "Second"),
    siblingProfile("b1000000-0000-4000-8000-000000000002", "Hidden", {
      archived: true,
      amount: 45,
    }),
  ];
  return world;
}

test("a device with several child profiles creates one family from all of them, keeping a hidden child hidden", async () => {
  const world = multiChildOwnerWorld();
  const c = await boot(world);
  try {
    await c.result().createFamilyWithChildren(familySeed(world));
    assert.equal(world.read().transition, null);
    assert.deepEqual(
      world.http
        .map(({ url }) => url)
        .filter(
          (url) => url.includes("capabilities") || url.endsWith("/families"),
        ),
      ["/v2/capabilities", "/v3/capabilities", "/v3/families"],
    );
    const sent = world.http.find(({ url }) => url === "/v3/families").operation;
    assert.deepEqual(Object.keys(sent).sort(), [
      "additionalSeeds",
      "consentRevision",
      "declinePendingInvitations",
      "operationId",
      "primarySeed",
    ]);
    assert.equal(sent.consentRevision, "family-sharing-multi-child-v1");
    assert.equal(sent.declinePendingInvitations, true);
    assert.equal(sent.primarySeed.source.entries[0].amount, 81.125);
    assert.deepEqual(
      [...sent.primarySeed.inviteeEmails],
      ["family@example.test"],
    );
    assert.deepEqual(
      sent.additionalSeeds.map(({ localChildId, archived, seed }) => [
        localChildId,
        archived,
        seed.source.profile.name,
        seed.source.entries[0].amount,
        seed.inviteeEmails.length,
      ]),
      [
        ["b1000000-0000-4000-8000-000000000001", false, "Second", 60, 0],
        ["b1000000-0000-4000-8000-000000000002", true, "Hidden", 45, 0],
      ],
    );
    // Every profile was uploaded, so every profile may be cleared locally.
    assert.equal(world.personalClears, 1);
    assert.deepEqual(world.personalClearModes, [true]);
    assert.equal(c.result().sharedState.entries[0].amount, 81.125);
    assert.equal(
      world.http.some(({ url }) => url === "/v2/families"),
      false,
    );
  } finally {
    c.unmount();
  }
});

test("several children are never uploaded to a service that cannot take them, and nothing local is cleared", async () => {
  for (const [capabilities, code] of [
    // The currently deployed service: children exist but not this route.
    [
      { multiChildSchemaVersion: 1, canAddChild: true, maxChildren: 5 },
      /multi_child_family_unsupported/,
    ],
    [
      {
        multiChildSchemaVersion: 1,
        canAddChild: false,
        maxChildren: 5,
        canImportChildren: false,
      },
      /multi_child_family_unsupported/,
    ],
    [
      {
        multiChildSchemaVersion: 1,
        canAddChild: true,
        maxChildren: 2,
        canImportChildren: true,
      },
      /child_limit/,
    ],
  ]) {
    const world = multiChildOwnerWorld();
    world.childCapabilities = capabilities;
    const c = await boot(world);
    try {
      await assert.rejects(
        c.result().createFamilyWithChildren(familySeed(world)),
        code,
      );
      assert.equal(
        world.http.some(({ url }) => url === "/v3/families"),
        false,
      );
      assert.equal(world.read().transition, null);
      assert.equal(world.personalClears, 0);
    } finally {
      c.unmount();
    }
  }
});

test("any change to any child between review and upload stops the request before it is sent", async () => {
  for (const change of [
    (world) => {
      world.personalSiblings[0].state.entries[0].amount = 61;
    },
    (world) => {
      world.personalSiblings[1].archived = false;
    },
    (world) => {
      world.personalSiblings.push(
        siblingProfile("b1000000-0000-4000-8000-000000000003", "Third"),
      );
    },
    (world) => {
      world.personalSiblings.pop();
    },
    (world) => {
      world.personalSiblings[0].extras = [
        {
          id: "avatar",
          kind: "avatar",
          dataUrl: "data:image/jpeg;base64,/9j/AA==",
        },
      ];
    },
    (world) => {
      world.personalSource.entries[0].amount = 82;
    },
  ]) {
    const world = multiChildOwnerWorld();
    const c = await boot(world);
    try {
      const reviewed = familySeed(world);
      change(world);
      await assert.rejects(
        c.result().createFamilyWithChildren(reviewed),
        /owner_source_changed/,
      );
      assert.equal(
        world.http.some(({ url }) => url === "/v3/families"),
        false,
      );
      assert.equal(world.read().transition, null);
      assert.equal(world.personalClears, 0);
    } finally {
      c.unmount();
    }
  }
});

test("a lost multi-child creation response resumes the same operation, and a receipt that omits or alters a child is refused", async () => {
  const world = multiChildOwnerWorld();
  const c = await boot(world);
  world.beforeMutation = async () => {
    throw new Error("network_unavailable");
  };
  await assert.rejects(
    c.result().createFamilyWithChildren(familySeed(world)),
    /network_unavailable/,
  );
  const saved = world.read().transition;
  assert.equal(saved.path, "/v3/families");
  assert.equal(saved.phase, "pending");
  assert.equal(world.personalClears, 0);
  c.unmount();
  world.beforeMutation = async () => {};
  const reopened = world.mount();
  await until(
    () => world.read().transition === null && !reopened.result().syncing,
    "multi-child activation replay",
  );
  const sent = world.http.filter(({ url }) => url === "/v3/families");
  assert.equal(sent.length, 2);
  assert.equal(sent[1].operation.operationId, saved.operationId);
  // Byte-identical: the service matches the retry to its stored receipt.
  assert.equal(
    JSON.stringify(sent[1].operation),
    JSON.stringify(sent[0].operation),
  );
  assert.equal(world.personalClears, 1);
  reopened.unmount();

  for (const tamper of [
    (receipt) => {
      receipt.additionalChildren.pop();
      return receipt;
    },
    (receipt) => {
      receipt.additionalChildren[0].seedDigest = "0".repeat(64);
      return receipt;
    },
    (receipt) => {
      receipt.additionalChildren[1].childId =
        receipt.additionalChildren[0].childId;
      return receipt;
    },
    (receipt) => {
      receipt.additionalChildren[0].childId = receipt.primary.familyId;
      return receipt;
    },
    (receipt) => {
      receipt.primary.seedDigest = "0".repeat(64);
      return receipt;
    },
  ]) {
    const next = multiChildOwnerWorld();
    next.tamperMutationResponse = tamper;
    const controller = await boot(next);
    try {
      await assert.rejects(
        controller.result().createFamilyWithChildren(familySeed(next)),
        /invalid_response/,
      );
      assert.equal(next.personalClears, 0);
      assert.equal(controller.result().sharedState, null);
    } finally {
      controller.unmount();
    }
  }
});

test("when the original profile was removed, the one remaining child creates a single-child family", async () => {
  const world = ownerWorld();
  world.personalOriginalRemoved = true;
  world.personalSiblings = [
    siblingProfile("b1000000-0000-4000-8000-000000000001", "Only"),
  ];
  const only = world.personalSiblings[0];
  const c = await boot(world);
  try {
    await c.result().createFamilyFromSeed({
      ...siblingSeed(only),
      inviteeEmails: ["family@example.test"],
    });
    const sent = world.http.find(({ url }) => url === "/v2/families").operation;
    assert.equal(sent.seed.source.profile.name, "Only");
    assert.equal(
      world.http.some(({ url }) => url === "/v3/families"),
      false,
    );
    assert.equal(world.personalClears, 1);
    assert.deepEqual(world.personalClearModes, [true]);
  } finally {
    c.unmount();
  }
});

test("children uploaded when the family was created are shared, a hidden one stays hidden, and the admin can permanently remove them", async () => {
  const world = multiChildOwnerWorld();
  const primary = "a1000000-0000-4000-8000-000000000001";
  const epoch = "a2000000-0000-4000-8000-000000000001";
  const replaceId = (value) =>
    JSON.parse(JSON.stringify(value).replaceAll("family-a", primary));
  world.identity = replaceId(world.identity);
  world.cachedIdentity = replaceId(world.cachedIdentity);
  world.server = replaceId(world.server);
  world.server.childDirectorySchemaVersion = 1;
  const grant = {
    schemaVersion: 1,
    familyId: primary,
    userId: "user-a",
    membershipId: "grant-a",
    historyId: "history-a",
    role: "owner",
  };
  const removed = [];
  const deletions = {};
  const siblings = () =>
    world.importedChildren
      .filter(({ childId }) => !removed.includes(childId))
      .map(({ childId, archived, seed }) => ({
        id: childId,
        epoch,
        isPrimary: false,
        profile: structuredClone(seed.source.profile),
        profileVersion: "1",
        revision: "1",
        archivedAt: archived ? "2026-11-26T00:00:00.000Z" : null,
      }));
  const origin = `/v3/families/${primary}/children`;
  // The service's view of the family that the upload created.
  world.childRequest = async (url, envelope) => {
    if (url === origin)
      return {
        ...grant,
        canAddChild: true,
        canArchivePrimary: true,
        canDeleteChild: true,
        deletedChildIds: [...removed],
        maxChildren: 5,
        children: [
          {
            id: primary,
            epoch: primary,
            isPrimary: true,
            profile: structuredClone(world.server.profile),
            profileVersion: "1",
            revision: "1",
            archivedAt: null,
          },
          ...siblings(),
        ],
      };
    const [id, route] = url.slice(origin.length + 1).split("/");
    if (route === "delete" && deletions[envelope.operationId])
      return structuredClone(deletions[envelope.operationId]);
    const target = siblings().find((child) => child.id === id);
    assert.ok(target, `unknown child ${id}`);
    const imported = world.importedChildren.find(
      ({ childId }) => childId === id,
    );
    if (route === "snapshot")
      return {
        ...grant,
        child: target,
        entries: imported.seed.source.entries.map((entry) =>
          refreshSharedEntry(structuredClone(entry)),
        ),
        careRecords: [],
        extraRecords: [],
      };
    if (route === "avatar")
      return { ...grant, childId: id, childEpoch: epoch, avatar: null };
    assert.equal(route, "delete");
    assert.equal(envelope.childEpoch, target.epoch);
    assert.equal(envelope.baseVersion, target.profileVersion);
    removed.push(id);
    deletions[envelope.operationId] = {
      childId: id,
      deletedAt: new Date().toISOString(),
    };
    return structuredClone(deletions[envelope.operationId]);
  };
  const c = await boot(world);
  try {
    await c.result().createFamilyWithChildren(familySeed(world));
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "the uploaded children in the family directory",
    );
    const [second, hidden] = world.importedChildren.map(
      ({ childId }) => childId,
    );
    const listed = c.result().childDirectory.children;
    assert.deepEqual(
      listed.map(({ profile, archivedAt }) => [profile.name, !!archivedAt]),
      [
        [world.personalSource.profile.name, false],
        ["Second", false],
        ["Hidden", true],
      ],
    );
    assert.equal(c.result().childDirectory.canDeleteChild, true);
    await c.result().selectFamilyChild(second);
    assert.equal(c.result().sharedState.profile.name, "Second");
    assert.equal(c.result().sharedState.entries[0].amount, 60);

    // The admin removes the hidden upload without showing it again.
    await c.result().deleteFamilyChild(hidden);
    assert.deepEqual(
      c.result().childDirectory.children.map(({ id }) => id),
      [primary, second],
    );
    // And an uploaded child that is in use.
    await c.result().deleteFamilyChild(second);
    assert.deepEqual(
      c.result().childDirectory.children.map(({ id }) => id),
      [primary],
    );
    assert.deepEqual(
      [...c.result().childDirectory.deletedChildIds].sort(),
      [hidden, second].sort(),
    );
    assert.equal(c.result().activeChild?.id, primary);
    assert.deepEqual(Object.keys(world.read().childWorkspace.views), []);
  } finally {
    c.unmount();
  }
});

test("a personal roster with additional children blocks legacy activation before dispatch or cleanup", async () => {
  const world = joinWorld();
  const controller = await boot(world);
  world.additionalPersonalChildren = true;
  try {
    await assert.rejects(
      controller.result().acceptInvitation("invite-b"),
      /multi_child_family_unsupported/,
    );
    await assert.rejects(
      controller.result().createFamilyFromSeed(ownerSeed(world)),
      /multi_child_family_unsupported/,
    );
    assert.equal(world.personalClears, 0);
    assert.equal(world.read().transition, null);
    assert.equal(
      world.http.some(
        ({ url }) =>
          url === "/v1/invitations/invite-b/accept" || url === "/v2/families",
      ),
      false,
    );
  } finally {
    controller.unmount();
  }
});

test("lost join response durably retries the same consent and required schema after restart", async () => {
  const world = joinWorld();
  const controller = await boot(world);
  world.beforeMutation = async () => {
    throw new Error("network_unavailable");
  };
  await assert.rejects(
    controller.result().acceptInvitation("invite-b"),
    /network_unavailable/,
  );
  const intent = world.read().transition;
  assert.equal(intent.body.declineOtherInvitations, true);
  assert.equal(intent.body.requiredSchemaVersion, 2);
  assert.equal(intent.phase, "pending");
  assert.equal(world.personalClears, 0);
  controller.unmount();
  world.offline = true;
  const reopened = world.mount();
  try {
    await until(() => !reopened.result().booting, "offline join restart");
    assert.equal(reopened.result().activationPending, true);
    assert.equal(world.read().transition.operationId, intent.operationId);
    await assert.rejects(reopened.result().signOut(), /transition_pending/);
    world.beforeMutation = async () => {};
    world.offline = false;
    const beforeReplay = world.http.length;
    await reopened.result().refresh();
    assert.deepEqual(
      world.http
        .slice(beforeReplay)
        .filter(({ url }) => url === "/v1/me" || url.endsWith("/accept"))
        .map(({ url, reason }) => reason ?? url),
      ["lifecycle", "/v1/invitations/invite-b/accept", "lifecycle"],
      "a newly replayed mutation needs its own post-command account check",
    );
    const calls = world.http.filter((r) => r.url.endsWith("/accept"));
    assert.equal(calls.length, 2);
    for (const call of calls)
      assert.deepEqual(structuredClone(call.operation), {
        declineOtherInvitations: true,
        requiredSchemaVersion: 2,
        requiredExtrasSchemaVersion: 1,
        operationId: intent.operationId,
      });
    assert.equal(world.read().transition, null);
    assert.equal(world.personalClears, 1);
    assert.equal(reopened.result().fullSnapshot.family.id, "family-b");
  } finally {
    reopened.unmount();
  }
});

for (const recovery of ["refresh", "restart"])
  test(`revoked committed join recovers on ${recovery} without deleting personal history`, async () => {
    const world = joinWorld();
    let controller = await boot(world);
    const personal = structuredClone(world.personalSource);
    world.snapshotOffline = true;
    await assert.rejects(
      controller.result().acceptInvitation("invite-b"),
      /network_unavailable/,
    );
    assert.equal(world.read().transition.phase, "committed");
    world.identity.families = [];
    if (recovery === "restart") {
      controller.unmount();
      controller = world.mount();
      await until(() => !controller.result().booting, "revoked join restart");
    } else await controller.result().refresh();
    try {
      assert.equal(controller.result().activationPending, false);
      assert.equal(controller.result().sharedMode, false);
      assert.equal(controller.result().notice, "membership_revoked");
      assert.equal(world.read().transition, null);
      assert.equal(world.read().snapshot, null);
      assert.equal(world.read().draft, null);
      assert.equal(world.read().queue.length, 0);
      assert.equal(world.personalClears, 0);
      assert.deepEqual(world.personalSource, personal);
      assert.equal(
        world.http.filter((r) => r.url.endsWith("/accept")).length,
        1,
      );
      await controller.result().signOut();
      assert.equal(controller.result().user, null);
      assert.equal(world.personalClears, 0);
    } finally {
      controller.unmount();
    }
  });

for (const replacementFamilyId of ["family-b", "family-c"])
  test(`committed join cannot activate a replacement grant in ${replacementFamilyId}`, async () => {
    const world = joinWorld();
    const controller = await boot(world);
    world.snapshotOffline = true;
    await assert.rejects(
      controller.result().acceptInvitation("invite-b"),
      /network_unavailable/,
    );
    world.snapshotOffline = false;
    world.server.family.id = replacementFamilyId;
    world.server.family.membershipId = "replacement-grant";
    world.server.members[0].membershipId = "replacement-grant";
    world.identity.families = [structuredClone(world.server.family)];
    const beforeRefresh = world.http.length;
    try {
      await controller.result().refresh();
      assert.equal(world.read().transition, null);
      assert.equal(world.read().snapshot, null);
      assert.equal(controller.result().fullSnapshot, null);
      assert.equal(controller.result().notice, "membership_revoked");
      assert.equal(world.personalClears, 0);
      assert.equal(
        world.http
          .slice(beforeRefresh)
          .some((r) => r.url.endsWith("/snapshot")),
        false,
      );
      assert.equal(
        world.http.filter((r) => r.url.endsWith("/accept")).length,
        1,
      );
      await controller.result().signOut();
      assert.equal(world.personalClears, 0);
    } finally {
      controller.unmount();
    }
  });

test("revoked join waits for durable cleanup before releasing its activation journal", async () => {
  const world = joinWorld();
  const controller = await boot(world);
  world.snapshotOffline = true;
  await assert.rejects(
    controller.result().acceptInvitation("invite-b"),
    /network_unavailable/,
  );
  const operation = world.read().transition.operationId;
  world.identity.families = [];
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  try {
    await controller.result().refresh();
    assert.equal(controller.result().activationPending, true);
    assert.equal(world.read().transition.operationId, operation);
    assert.equal(world.personalClears, 0);
    world.beforeCommit = async () => {};
    await controller.result().refresh();
    assert.equal(controller.result().activationPending, false);
    assert.equal(world.read().transition, null);
    assert.equal(world.personalClears, 0);
  } finally {
    controller.unmount();
  }
});

test("a grant changed between verification and snapshot cannot populate the activation cache", async () => {
  const world = joinWorld();
  const controller = await boot(world);
  world.snapshotOffline = true;
  await assert.rejects(
    controller.result().acceptInvitation("invite-b"),
    /network_unavailable/,
  );
  world.snapshotOffline = false;
  world.server.family.membershipId = "replacement-grant";
  world.server.members[0].membershipId = "replacement-grant";
  try {
    await controller.result().refresh();
    assert.equal(controller.result().error, "membership_changed");
    assert.equal(controller.result().activationPending, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(world.read().snapshot, null);
    assert.equal(world.personalClears, 0);
    world.identity.families = [structuredClone(world.server.family)];
    await controller.result().refresh();
    assert.equal(controller.result().activationPending, false);
    assert.equal(world.read().snapshot, null);
    assert.equal(world.personalClears, 0);
  } finally {
    controller.unmount();
  }
});

test("an older committed unsupported join permits safe logout without deleting personal history", async () => {
  const world = joinWorld();
  world.identity.families = [structuredClone(world.server.family)];
  world.cachedIdentity = structuredClone(world.identity);
  world.data.state.transition = {
    operationId: "legacy-join-operation",
    kind: "join",
    path: "/v1/invitations/invite-b/accept",
    body: {},
    userId: "user-a",
    familyId: "family-b",
    phase: "committed",
    dispatched: true,
    activation: { familyId: "family-b", membershipId: "grant-b" },
  };
  world.disk.set(world.account, JSON.stringify(world.data.state));
  world.snapshotUnsupported = true;
  const controller = await boot(world);
  try {
    assert.equal(controller.result().error, "family_schema_unsupported");
    assert.equal(controller.result().activationPending, false);
    assert.equal(controller.result().sharedMode, true);
    assert.equal(controller.result().sharedState, null);
    assert.equal(world.personalClears, 0);
    assert.equal(world.read().transition, null);
    assert.equal(
      world.http.some((r) => r.url.endsWith("/accept")),
      false,
    );
    await controller.result().signOut();
    assert.equal(controller.result().sharedMode, false);
    assert.equal(world.personalClears, 0);
  } finally {
    controller.unmount();
  }
});

test("an uncertain leave is never replayed against a new membership grant", async () => {
  const world = makeWorld();
  world.data.state.snapshot.family.role = "caregiver";
  world.cachedIdentity.families[0].role = "caregiver";
  world.identity.families[0].role = "caregiver";
  world.server.family.role = "caregiver";
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const controller = await boot(world);
  world.offline = false;
  world.beforeMutation = async () => {
    throw new Error("network_unavailable");
  };
  try {
    await assert.rejects(
      controller.result().leaveFamily(),
      /network_unavailable/,
    );
    const b = {
      ...world.server.family,
      membershipId: "new-grant",
      role: "caregiver",
    };
    world.identity.families = [b];
    world.server = {
      ...world.server,
      family: b,
      members: [{ ...world.server.members[0], membershipId: "new-grant" }],
    };
    await controller.result().refresh();
    assert.equal(world.http.filter((r) => r.url.endsWith("/leave")).length, 1);
    assert.equal(world.read().transition, null);
    assert.equal(controller.result().snapshot, null);
    assert.equal(world.read().snapshot.family.membershipId, "new-grant");
    assert.equal(controller.result().draft, null);
    assert.equal(controller.result().error, "membership_changed");
  } finally {
    controller.unmount();
  }
});

test("failed lifecycle intent persistence sends no membership mutation", async () => {
  const world = makeWorld();
  const controller = await boot(world);
  world.offline = false;
  world.beforeCommit = async () => {
    throw new Error("disk unavailable");
  };
  try {
    await assert.rejects(
      controller.result().closeFamily(),
      /local_save_failed/,
    );
    assert.equal(world.http.filter((r) => r.url.endsWith("/close")).length, 0);
    assert.equal(world.read().transition, null);
    assert.notEqual(world.read().draft, null);
  } finally {
    controller.unmount();
  }
});

test("membership refresh prevents an old admin's queued edit from being sent after downgrade", async () => {
  const world = makeWorld();
  const other = {
    ...world.data.state.draft,
    id: "other-feed",
    amount: 120,
    version: "v1",
    recordedBy: "other-user",
    lastEditedBy: "other-user",
  };
  world.data.state.snapshot.feeds = [other];
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const controller = await boot(world);
  try {
    await controller.result().beginFeed(other);
    await controller.result().saveDraft();
    await until(() => !controller.result().syncing, "offline queue pause");
    world.server.feeds = [other];
    world.server.family.role = "caregiver";
    world.server.members[0].role = "caregiver";
    world.identity.families[0].role = "caregiver";
    world.offline = false;
    await controller.result().refresh();
    assert.equal(world.feedsSent.length, 0);
    assert.equal(controller.result().conflicts[0].error, "record_forbidden");
    await assert.rejects(
      controller.result().beginFeed(other),
      /record_forbidden/,
    );
    await assert.rejects(
      controller.result().deleteFeed(other.id),
      /record_forbidden/,
    );
    await assert.rejects(
      controller.result().createInvitation("b@example.test"),
      /owner_required/,
    );
  } finally {
    controller.unmount();
  }
});

test("deletion receipt is durable before network and a lost response reuses its secret", async () => {
  const world = makeWorld();
  world.ownerSetupDisk.set(world.account, "staged-personal-history");
  world.data.state.snapshot.family.role = "caregiver";
  world.cachedIdentity.families[0].role = "caregiver";
  world.identity.families[0].role = "caregiver";
  world.server.family.role = "caregiver";
  world.disk.set(world.account, JSON.stringify(world.data.state));
  const controller = await boot(world);
  world.offline = false;
  world.beforeReceiptSave = async () => {
    throw new Error("secure_store_unavailable");
  };
  try {
    await assert.rejects(
      controller.result().deleteAccount(),
      /secure_store_unavailable/,
    );
    assert.equal(
      world.ownerSetupDisk.has(world.account),
      false,
      "Explicit deletion intent durably discards setup before network",
    );
    assert.equal(
      world.http.filter((r) => r.url === "/v1/account/delete").length,
      0,
    );
    assert.equal(controller.result().transitionPending, true);
    world.beforeReceiptSave = async () => {};
    world.beforeMutation = async () => {
      throw new Error("network_unavailable");
    };
    await controller.result().refresh();
    const sent = world.http.find(
      (r) => r.url === "/v1/account/delete",
    ).operation;
    assert.match(sent.receiptSecret, /^[a-f0-9]{64}$/);
    assert.equal(world.deletionReceipt.receiptSecret, sent.receiptSecret);
    assert.equal(
      JSON.stringify(world.read()).includes(sent.receiptSecret),
      false,
    );
    world.beforeMutation = async () => {};
    await controller.result().refresh();
    const again = world.http.filter((r) => r.url === "/v1/account/delete")[1]
      .operation;
    assert.equal(again.operationId, sent.operationId);
    assert.equal(again.receiptSecret, sent.receiptSecret);
    assert.equal(world.read().snapshot, null);
    assert.equal(world.read().draft, null);
    assert.equal(world.read().transition, null);
    await controller.result().signOut();
    assert.notEqual(world.deletionReceipt, null);
    await controller.result().checkDeletionStatus();
    assert.equal(controller.result().deletionStatus.status, "completed");
    assert.equal(controller.result().user, null);
  } finally {
    controller.unmount();
  }
});

function nativeAuthWorld() {
  const secure = new Map();
  const world = {
    secure,
    exchanges: [],
    refreshes: [],
    beforeSet: async () => {},
    beforeDeleteKey: async () => {},
    token: (name) => ({
      accessToken: name,
      refreshToken: `refresh-${name}`,
      issuedAt: Math.floor(Date.now() / 1000),
      expiresIn: 3600,
    }),
  };
  let requestNumber = 0;
  const config = {
    apiUrl: "https://pilot.example.invalid",
    tenantId: "tenant-a",
    clientId: "client-a",
    authority: "https://identity.example.invalid",
    scope: "Family.ReadWrite",
  };
  const dependencies = {
    "expo-secure-store": {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: "device-only",
      getItemAsync: async (key) => secure.get(key) ?? null,
      setItemAsync: async (key, value) => {
        await world.beforeSet(key, value);
        secure.set(key, value);
      },
      deleteItemAsync: async (key) => {
        await world.beforeDeleteKey(key);
        secure.delete(key);
      },
    },
    "expo-auth-session": {
      ResponseType: { Code: "code" },
      Prompt: { Login: "login" },
      TokenError: class extends Error {},
      fetchDiscoveryAsync: async () => ({}),
      makeRedirectUri: () => "mylittledays://auth",
      AuthRequest: class {
        codeVerifier = "synthetic-pkce-verifier";
        constructor() {
          this.number = ++requestNumber;
        }
        async promptAsync() {
          return {
            type: "success",
            params: { code: `synthetic-code-${this.number}` },
          };
        }
      },
      exchangeCodeAsync: async () => {
        const response = deferred();
        world.exchanges.push(response);
        return response.promise;
      },
      refreshAsync: async () => {
        const response = deferred();
        world.refreshes.push(response);
        return response.promise;
      },
    },
    "./config": { familyConfig: config },
  };
  dependencies["./keychain"] = passThroughKeychain(
    dependencies["expo-secure-store"],
  );
  const filename = path.join(root, "src/family/auth.native.ts");
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  world.reloadAuth = () => {
    const module = { exports: {} };
    vm.runInNewContext(
      code,
      {
        module,
        exports: module.exports,
        require: (name) => {
          assert.ok(dependencies[name], `Unstubbed auth dependency ${name}`);
          return dependencies[name];
        },
        Date,
        Promise,
        Error,
        setTimeout,
        clearTimeout,
      },
      { filename },
    );
    world.auth = module.exports;
  };
  world.reloadAuth();
  world.expireToken = () => {
    const key = "my-little-days.family-pilot.tokens";
    const stored = JSON.parse(secure.get(key));
    secure.set(key, JSON.stringify({ ...stored, expiresAt: 0 }));
  };
  return world;
}

test("a stale native token exchange cannot delete a newer verified identity", async () => {
  const world = nativeAuthWorld();
  const older = world.auth.signIn();
  const olderResult = Promise.allSettled([older]);
  await until(() => world.exchanges.length === 1, "older token exchange");
  const newer = world.auth.signIn();
  await until(() => world.exchanges.length === 2, "newer token exchange");
  world.exchanges[1].resolve(world.token("newer-access-token"));
  await newer;
  const identity = {
    user: {
      id: "user-b",
      displayName: "Test B",
      email: "test-b@example.invalid",
    },
    families: [],
  };
  await world.auth.saveIdentity(identity);
  world.exchanges[0].resolve(world.token("older-access-token"));
  await olderResult;
  assert.equal((await world.auth.loadIdentity())?.user.id, "user-b");
  assert.equal(await world.auth.getAccessToken(), "newer-access-token");
});

test("a native token write from an old refresh cannot erase a subsequent login", async () => {
  const world = nativeAuthWorld();
  const firstSignIn = world.auth.signIn();
  await until(() => world.exchanges.length === 1, "first token exchange");
  world.exchanges[0].resolve(world.token("first-access-token"));
  await firstSignIn;
  world.expireToken();
  const gate = deferred();
  let oldWriteStarted = false;
  world.beforeSet = async (_key, value) => {
    if (value.includes("old-refreshed-access-token")) {
      oldWriteStarted = true;
      await gate.promise;
    }
  };
  const refreshing = world.auth.getAccessToken();
  const refreshedResult = Promise.allSettled([refreshing]);
  await until(() => world.refreshes.length === 1, "old refresh");
  world.refreshes[0].resolve(world.token("old-refreshed-access-token"));
  await until(() => oldWriteStarted, "old native token write");
  const signingOut = world.auth.signOut();
  const signingIn = world.auth.signIn();
  await until(() => world.exchanges.length === 2, "replacement token exchange");
  world.exchanges[1].resolve(world.token("replacement-access-token"));
  for (let index = 0; index < 5; index++) await tick();
  gate.resolve();
  await Promise.all([signingOut, signingIn, refreshedResult]);
  assert.equal(await world.auth.hasSession(), true);
  assert.equal(await world.auth.getAccessToken(), "replacement-access-token");
});

test("a replacement login does not wait for an older session’s refresh response", async () => {
  const world = nativeAuthWorld();
  const firstSignIn = world.auth.signIn();
  await until(() => world.exchanges.length === 1, "first token exchange");
  world.exchanges[0].resolve(world.token("first-access-token"));
  await firstSignIn;
  world.expireToken();
  const oldRefresh = world.auth.getAccessToken();
  const oldResult = Promise.allSettled([oldRefresh]);
  await until(
    () => world.refreshes.length === 1,
    "old session refresh request",
  );
  await world.auth.signOut();
  const replacement = world.auth.signIn();
  await until(() => world.exchanges.length === 2, "replacement token exchange");
  world.exchanges[1].resolve(world.token("replacement-access-token"));
  await replacement;
  let accessToken;
  const access = world.auth.getAccessToken().then((value) => {
    accessToken = value;
  });
  try {
    for (let index = 0; index < 5; index++) await tick();
    assert.equal(accessToken, "replacement-access-token");
  } finally {
    world.refreshes[0].resolve(world.token("obsolete-refreshed-token"));
    await Promise.allSettled([access, oldResult]);
  }
});

test("native logout marker survives module restart even when key deletion fails", async () => {
  const world = nativeAuthWorld();
  const signingIn = world.auth.signIn();
  await until(
    () => world.exchanges.length === 1,
    "login before interrupted logout",
  );
  world.exchanges[0].resolve(world.token("old-token"));
  await signingIn;
  await world.auth.saveIdentity({ user: { id: "user-a" }, families: [] });
  world.beforeDeleteKey = async () => {
    throw new Error("native_delete_failed");
  };
  await assert.rejects(world.auth.signOut(), /sign_out_failed/);
  assert.ok(world.secure.has("my-little-days.family-pilot.tokens"));
  assert.ok(world.secure.has("my-little-days.family-pilot.signed-out"));
  world.reloadAuth();
  assert.equal(await world.auth.hasSession(), false);
  assert.equal(await world.auth.loadIdentity(), null);
  await assert.rejects(world.auth.getAccessToken(), /sign_in_required/);
  world.beforeDeleteKey = async () => {};
  const next = world.auth.signIn();
  await until(() => world.exchanges.length === 2, "fresh explicit login");
  world.exchanges[1].resolve(world.token("fresh-token"));
  await next;
  assert.equal(await world.auth.getAccessToken(), "fresh-token");
  assert.equal(
    world.secure.has("my-little-days.family-pilot.signed-out"),
    false,
  );
});

test("logout discard survives restart and explicit login when final SQLite row cleanup fails", async () => {
  const world = makeWorld({ queued: true });
  world.ownerSetupDisk.set(world.account, "staged-personal-history");
  const controller = await boot(world);
  world.beforeDelete = async () => {
    throw new Error("disk_delete_failed");
  };
  await assert.rejects(controller.result().signOut(), /sign_out_failed/);
  assert.equal(world.read().snapshot, null);
  assert.equal(world.read().draft, null);
  assert.equal(world.read().queue.length, 0);
  assert.equal(world.ownerSetupDisk.has(world.account), false);
  assert.equal(world.session, false);
  controller.unmount();
  world.beforeDelete = async () => {};
  const reopened = world.mount();
  world.offline = false;
  try {
    await reopened.result().signIn();
    await reopened.result().refresh();
    assert.equal(world.feedsSent.length, 0);
    assert.equal(reopened.result().draft, null);
    assert.equal(world.read().queue.length, 0);
    assert.equal(world.ownerSetupDisk.has(world.account), false);
  } finally {
    reopened.unmount();
  }
});

test("logout reports a failed purge before changing credentials when the discard cannot persist", async () => {
  const world = makeWorld({ queued: true });
  world.ownerSetupDisk.set(world.account, "staged-personal-history");
  const controller = await boot(world);
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  try {
    await assert.rejects(controller.result().signOut(), /local_save_failed/);
    assert.equal(world.authSignOutCalls, 0);
    assert.equal(world.session, true);
    assert.equal(world.read().queue.length, 1);
    assert.equal(
      world.ownerSetupDisk.get(world.account),
      "staged-personal-history",
    );
    assert.equal(controller.result().notice, null);
  } finally {
    controller.unmount();
  }
});

test("a malformed successful deletion response preserves its durable receipt for retry", async () => {
  const world = makeWorld();
  world.cachedIdentity.families = [];
  world.identity.families = [];
  const controller = await boot(world);
  world.offline = false;
  world.corruptMutationResponse = true;
  try {
    await assert.rejects(
      controller.result().deleteAccount(),
      /invalid_response/,
    );
    const receipt = structuredClone(world.deletionReceipt);
    assert.equal(world.read().transition.phase, "pending");
    assert.equal(controller.result().transitionPending, true);
    world.corruptMutationResponse = false;
    await controller.result().refresh();
    assert.equal(world.deletionReceipt.receiptSecret, receipt.receiptSecret);
    assert.equal(world.read().transition, null);
    const calls = world.http.filter((r) => r.url === "/v1/account/delete");
    assert.equal(calls.length, 2);
    assert.equal(
      calls[0].operation.operationId,
      calls[1].operation.operationId,
    );
    assert.equal(controller.result().deletionStatus.status, "pending");
  } finally {
    controller.unmount();
  }
});

test("verified revocation stays hidden across a restart even if SQLite cleanup fails", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  world.offline = false;
  world.identity.families = [];
  world.beforeCommit = async () => {
    throw new Error("disk_full");
  };
  await controller.result().refresh();
  assert.equal(controller.result().snapshot, null);
  assert.equal(controller.result().draft, null);
  assert.equal(world.cachedIdentity.families.length, 0);
  assert.equal(
    world.read().queue.length,
    1,
    "Synthetic disk failure retains old physical row",
  );
  controller.unmount();
  world.offline = true;
  const reopened = world.mount();
  try {
    await until(
      () => reopened.result().user?.id === "user-a",
      "cached identity after failed purge",
    );
    assert.equal(reopened.result().snapshot, null);
    assert.equal(reopened.result().draft, null);
    assert.equal(reopened.result().pending.length, 0);
    assert.equal(world.feedsSent.length, 0);
  } finally {
    reopened.unmount();
  }
});

test("explicit logout can discard an unresolved offline lifecycle intent without replay on login", async () => {
  const world = makeWorld({ queued: true });
  const controller = await boot(world);
  try {
    // No request reaches the server; the intent remains pending on disk.
    await assert.rejects(
      controller.result().closeFamily(),
      /network_unavailable/,
    );
    assert.equal(controller.result().transitionPending, true);
    const closeCalls = world.http.filter((r) =>
      r.url.endsWith("/close"),
    ).length;
    await controller.result().signOut();
    assert.equal(controller.result().user, null);
    assert.equal(controller.result().transitionPending, false);
    assert.equal(world.read(), null);
    world.offline = false;
    await controller.result().signIn();
    await controller.result().refresh();
    assert.equal(controller.result().snapshot.family.id, "family-a");
    assert.equal(
      world.http.filter((r) => r.url.endsWith("/close")).length,
      closeCalls,
    );
    assert.equal(world.feedsSent.length, 0);
    assert.equal(controller.result().draft, null);
  } finally {
    controller.unmount();
  }
});

const liveFeed = {
  id: "live-feed",
  type: "feed",
  feedKind: "formula",
  feedRunning: true,
  amount: 120,
  start: "2026-09-01T01:00:00.000Z",
  note: "Feed note",
};
test("pending feed can finish with actual amount while its start API response is delayed", async () => {
  const world = makeWorld({ offline: false });
  const receipt = deferred();
  world.beforeRecord = async (op) => {
    if (op.kind === "create") await receipt.promise;
  };
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(() => world.recordsSent.length === 1, "pending feed start");
    assert.equal(c.result().canControlFeed(liveFeed.id), true);
    assert.equal(c.result().canEditRecord("entry", liveFeed.id), false);
    const original = structuredClone(world.recordsSent[0].operation);
    await c
      .result()
      .finishFeed(
        liveFeed.id,
        "2026-09-01T01:10:00.000Z",
        85,
        undefined,
        liveFeed,
      );
    assert.equal(c.result().sharedState.entries[0].amount, 85);
    assert.equal(c.result().sharedState.entries[0].feedRunning, undefined);
    assert.equal(c.result().canControlFeed(liveFeed.id), false);
    assert.deepEqual(world.read().records[0].operation, original);
    await assert.rejects(
      c.result().finishFeed(liveFeed.id, "2026-09-01T01:10:00.000Z", 90),
      /record_pending/,
    );
    receipt.resolve();
    await until(
      () => world.recordsSent.length === 2 && !c.result().syncing,
      "finished feed shared",
    );
    assert.equal(world.recordsSent[1].operation.kind, "update");
    assert.equal(world.recordsSent[1].operation.entry.amount, 85);
    assert.equal(world.recordsSent[1].operation.entry.feedRunning, undefined);
    assert.ok(world.recordsSent.every((sent) => sent.durablySaved));
    assert.equal(world.server.entries[0].entry.amount, 85);
  } finally {
    receipt.resolve();
    c.unmount();
  }
});
test("durable offline feed finish drains after restart with original create and stable selected-amount update", async () => {
  const world = makeWorld();
  const first = await boot(world);
  await first.result().saveRecord("entry", liveFeed);
  await first
    .result()
    .finishFeed(
      liveFeed.id,
      "2026-09-01T01:10:00.000Z",
      123.5,
      undefined,
      liveFeed,
    );
  const original = structuredClone(world.read().records[0].operation);
  const finishId = world.read().records[0].feedFollowUp.operationId;
  first.unmount();
  world.offline = false;
  world.http.length = 0;
  const next = world.mount();
  try {
    await until(
      () => world.recordsSent.length === 2 && !next.result().syncing,
      "restored feed start and durable finish",
    );
    assert.equal(next.result().sharedState.entries[0].amount, 123.5);
    assert.deepEqual(world.recordsSent[0].operation, original);
    assert.equal(world.recordsSent[1].operation.operationId, finishId);
    assert.equal(world.recordsSent[1].operation.entry.amount, 123.5);
    assert.equal(world.read().records.length, 0);
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 1);
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
      3,
    );
  } finally {
    next.unmount();
  }
});
test("feed confirmation rejects changed original content after a pending start has been acknowledged", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "saved feed start",
    );
    world.server.entries[0].entry = { ...liveFeed, note: "remote edit" };
    world.server.entries[0].version = "2";
    world.server.entries[0].lastEditedBy = "other-user";
    world.server.revision = "2";
    await c.result().refresh();
    await assert.rejects(
      c
        .result()
        .finishFeed(
          liveFeed.id,
          "2026-09-01T01:10:00.000Z",
          85,
          undefined,
          liveFeed,
        ),
      /record_changed/,
    );
    assert.equal(world.recordsSent.length, 1);
    assert.equal(c.result().sharedState.entries[0].note, "remote edit");
  } finally {
    c.unmount();
  }
});
test("feed confirmation disk failure keeps the running feed and does not store the changed amount", async () => {
  const world = makeWorld();
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    await assert.rejects(
      c
        .result()
        .finishFeed(
          liveFeed.id,
          "2026-09-01T01:10:00.000Z",
          85,
          undefined,
          liveFeed,
        ),
      /local_save_failed/,
    );
    assert.equal(c.result().canControlFeed(liveFeed.id), true);
    assert.equal(c.result().sharedState.entries[0].amount, 120);
    assert.equal(world.read().records[0].feedFollowUp, undefined);
    assert.equal(world.recordsSent.length, 0);
  } finally {
    c.unmount();
  }
});

test("feed discard persists separate intent while start is in flight and deletes only after its receipt", async () => {
  const world = makeWorld({ offline: false });
  const receipt = deferred();
  world.beforeRecord = async (operation) => {
    if (operation.kind === "create") await receipt.promise;
  };
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(() => world.recordsSent.length === 1, "in-flight feed start");
    const original = structuredClone(world.recordsSent[0].operation);
    assert.equal(c.result().canDiscardFeed(liveFeed.id), true);
    await c.result().discardFeed(liveFeed.id, undefined, liveFeed);
    const discardId = world.read().records[0].discardFollowUp.operationId;
    assert.deepEqual(world.read().records[0].operation, original);
    assert.equal(c.result().sharedState.entries.length, 0);
    assert.equal(c.result().notice, "saved_locally");
    assert.equal(c.result().recordPending.length, 1);
    assert.equal(
      world.recordsSent.length,
      1,
      "no deletion before original receipt",
    );
    assert.equal(c.result().canDiscardFeed(liveFeed.id), false);
    assert.equal(c.result().canControlFeed(liveFeed.id), false);
    await assert.rejects(c.result().discardFeed(liveFeed.id), /record_pending/);
    receipt.resolve();
    await until(
      () => world.recordsSent.length === 2 && !c.result().syncing,
      "versioned feed discard",
    );
    assert.deepEqual(world.recordsSent[1].operation, {
      operationId: discardId,
      recordId: liveFeed.id,
      collection: "entry",
      kind: "delete",
      baseVersion: "1",
      membershipId: "grant-a",
      historyId: "history-a",
    });
    assert.ok(world.recordsSent.every((sent) => sent.durablySaved));
    assert.equal(world.server.entries.length, 0);
    assert.equal(world.read().records.length, 0);
  } finally {
    receipt.resolve();
    c.unmount();
  }
});

test("feed discard offline cold restart drains exact start before its durable delete without another refresh", async () => {
  const world = makeWorld();
  const first = await boot(world);
  await first.result().saveRecord("entry", liveFeed);
  await first.result().discardFeed(liveFeed.id, undefined, liveFeed);
  const original = structuredClone(world.read().records[0].operation);
  const discardId = world.read().records[0].discardFollowUp.operationId;
  first.unmount();
  world.offline = false;
  world.http.length = 0;
  const next = world.mount();
  try {
    await until(
      () => world.recordsSent.length === 2 && !next.result().syncing,
      "restored discarded feed start and its durable delete",
    );
    assert.equal(next.result().sharedState.entries.length, 0);
    assert.deepEqual(world.recordsSent[0].operation, original);
    assert.equal(world.recordsSent[1].operation.operationId, discardId);
    assert.equal(world.recordsSent[1].operation.kind, "delete");
    assert.equal(world.recordsSent[1].operation.baseVersion, "1");
    assert.ok(world.recordsSent.every((sent) => sent.durablySaved));
    assert.equal(world.read().records.length, 0);
    assert.equal(world.server.entries.length, 0);
    assert.equal(world.http.filter(({ url }) => url === "/v1/me").length, 1);
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
      3,
    );
  } finally {
    next.unmount();
  }
});

test("feed discard disk failure preserves the in-flight start and never sends deletion", async () => {
  const world = makeWorld({ offline: false });
  const receipt = deferred();
  world.beforeRecord = async (operation) => {
    if (operation.kind === "create") await receipt.promise;
  };
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(
      () => world.recordsSent.length === 1,
      "start before failed discard",
    );
    const original = structuredClone(world.read().records[0].operation);
    world.beforeCommit = async () => {
      throw new Error("disk_full");
    };
    await assert.rejects(
      c.result().discardFeed(liveFeed.id, undefined, liveFeed),
      /local_save_failed/,
    );
    assert.equal(c.result().error, "local_save_failed");
    assert.equal(c.result().canDiscardFeed(liveFeed.id), true);
    assert.equal(c.result().sharedState.entries[0].feedRunning, true);
    assert.deepEqual(world.read().records[0].operation, original);
    assert.equal(world.read().records[0].discardFollowUp, undefined);
    world.beforeCommit = async () => {};
    receipt.resolve();
    await until(
      () => !c.result().syncing,
      "original start acknowledgement after failed discard",
    );
    assert.equal(world.recordsSent.length, 1);
    assert.equal(world.server.entries[0].entry.feedRunning, true);
    assert.equal(c.result().sharedState.entries[0].feedRunning, true);
  } finally {
    receipt.resolve();
    c.unmount();
  }
});

function watchFeedTimerCommands(controller) {
  const start = {
    schemaVersion: 1,
    commandId: "7a111111-1111-4111-8111-111111111111",
    recordId: liveFeed.id,
    workspaceKey: controller.result().watchWorkspaceKey,
    generation: 1,
    createdAt: new Date().toISOString(),
    kind: "create",
    entry: { ...liveFeed, amount: 0, note: "" },
  };
  return {
    start,
    discard: {
      ...start,
      commandId: "7a222222-2222-4222-8222-222222222222",
      kind: "discard-feed",
      entry: undefined,
      expectedEntry: start.entry,
      dependsOn: start.commandId,
    },
  };
}

for (const watch of [false, true]) {
  test(`${watch ? "Watch " : ""}feed discard one-shot disk failure cannot leak into an overlapping start receipt`, async () => {
    const world = makeWorld({ offline: false });
    if (watch) world.server.watchRecordingEnabled = true;
    const receipt = deferred();
    const discardCommit = deferred();
    let discardBlocked = false;
    world.beforeRecord = async (operation) => {
      if (operation.kind === "create") await receipt.promise;
    };
    const c = await boot(world);
    const watchCommands = watchFeedTimerCommands(c);
    try {
      if (watch) await c.result().applyWatchCommand(watchCommands.start);
      else await c.result().saveRecord("entry", liveFeed);
      await until(
        () => world.recordsSent.length === 1,
        "overlapping start request",
      );
      world.beforeCommit = async (transaction) => {
        if (
          !discardBlocked &&
          transaction.writes.some(([, payload]) =>
            JSON.parse(payload).records?.some((q) => q.discardFollowUp),
          )
        ) {
          discardBlocked = true;
          await discardCommit.promise;
          throw new Error("one_time_disk_failure");
        }
      };
      const rejectedDiscard = assert.rejects(
        watch
          ? c.result().applyWatchCommand(watchCommands.discard)
          : c.result().discardFeed(liveFeed.id, undefined, liveFeed),
        /local_save_failed/,
      );
      await until(() => discardBlocked, "blocked discard transaction");
      receipt.resolve();
      // Drain the already-released receipt while the discard transaction remains
      // blocked. A receipt must not copy this uncommitted deletion intent.
      await tick();
      discardCommit.resolve();
      await rejectedDiscard;
      await until(
        () => !c.result().syncing,
        "overlapping receipt reconciliation",
      );
      await c.result().refresh();
      assert.equal(
        world.recordsSent.length,
        1,
        "a rejected discard must never reach the service",
      );
      assert.equal(world.server.entries[0].entry.feedRunning, true);
      assert.equal(c.result().sharedState.entries[0].feedRunning, true);
      assert.equal(c.result().canDiscardFeed(liveFeed.id), true);
      assert.equal(
        world.read().records.length,
        0,
        "only the acknowledged original start is cleared",
      );
      if (watch) {
        assert.equal(
          world.read().watchLedger[watchCommands.discard.commandId],
          undefined,
          "Failed discard must not leave a durable successful/pending Watch receipt",
        );
        assert.equal(
          world.read().watchLedger[watchCommands.start.commandId].receipt
            .status,
          "shared",
        );
        assert.equal(c.result().watchReceipts.length, 1);
      }
    } finally {
      receipt.resolve();
      discardCommit.resolve();
      c.unmount();
    }
  });

  test(`${watch ? "Watch " : ""}feed discard successful disk commit retains intent when the start receipt overlaps`, async () => {
    const world = makeWorld({ offline: false });
    if (watch) world.server.watchRecordingEnabled = true;
    const receipt = deferred();
    const discardCommit = deferred();
    let discardBlocked = false;
    world.beforeRecord = async (operation) => {
      if (operation.kind === "create") await receipt.promise;
    };
    const c = await boot(world);
    const watchCommands = watchFeedTimerCommands(c);
    try {
      if (watch) await c.result().applyWatchCommand(watchCommands.start);
      else await c.result().saveRecord("entry", liveFeed);
      await until(
        () => world.recordsSent.length === 1,
        "start before successful overlapping discard",
      );
      world.beforeCommit = async (transaction) => {
        if (
          !discardBlocked &&
          transaction.writes.some(([, payload]) =>
            JSON.parse(payload).records?.some((q) => q.discardFollowUp),
          )
        ) {
          discardBlocked = true;
          await discardCommit.promise;
        }
      };
      const saving = watch
        ? c.result().applyWatchCommand(watchCommands.discard)
        : c.result().discardFeed(liveFeed.id, undefined, liveFeed);
      await until(() => discardBlocked, "delayed successful discard commit");
      receipt.resolve();
      await tick();
      assert.equal(
        world.recordsSent.length,
        1,
        "delete waits for its intent to reach disk",
      );
      discardCommit.resolve();
      await saving;
      await until(
        () => world.recordsSent.length === 2 && !c.result().syncing,
        "overlapping successful discard reconciliation",
      );
      assert.equal(world.recordsSent[1].operation.kind, "delete");
      assert.equal(world.recordsSent[1].operation.baseVersion, "1");
      assert.ok(world.recordsSent.every((sent) => sent.durablySaved));
      assert.equal(world.server.entries.length, 0);
      assert.equal(world.read().records.length, 0);
      assert.equal(c.result().sharedState.entries.length, 0);
      if (watch) {
        assert.equal(
          world.recordsSent[1].operation.operationId,
          watchCommands.discard.commandId,
        );
        assert.equal(
          world.read().watchLedger[watchCommands.discard.commandId].receipt
            .status,
          "shared",
        );
        assert.equal(
          world.read().watchLedger[watchCommands.start.commandId].receipt
            .status,
          "shared",
        );
        assert.equal(c.result().watchReceipts.length, 2);
      }
    } finally {
      receipt.resolve();
      discardCommit.resolve();
      c.unmount();
    }
  });
}

test("feed discard controller denies cross-member deletion even when completion is allowed", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "published feed for authorization",
    );
    world.identity.families[0].role = "caregiver";
    world.server.family.role = "caregiver";
    world.server.members[0].role = "caregiver";
    world.server.crossMemberTimerCompletionEnabled = true;
    world.server.entries[0].recordedBy = "other-user";
    world.server.entries[0].lastEditedBy = "other-user";
    world.server.revision = "2";
    await c.result().refresh();
    assert.equal(c.result().canControlFeed(liveFeed.id), true);
    assert.equal(c.result().canDiscardFeed(liveFeed.id), false);
    await assert.rejects(
      c.result().discardFeed(liveFeed.id, "1", liveFeed),
      /record_forbidden/,
    );
    assert.equal(world.recordsSent.length, 1);
    assert.equal(world.read().records.length, 0);
    assert.equal(c.result().sharedState.entries[0].feedRunning, true);
  } finally {
    c.unmount();
  }
});

test("published feed discard conflict preserves the remote winner and offers no unsafe replacement", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await c.result().saveRecord("entry", liveFeed);
    await until(
      () => world.recordsSent.length === 1 && !c.result().syncing,
      "published feed before discard race",
    );
    world.offline = true;
    await c.result().discardFeed(liveFeed.id, "1", liveFeed);
    await until(() => !c.result().syncing, "offline discard pause");
    const discard = structuredClone(world.read().records[0].operation);
    world.server.entries[0].entry = { ...liveFeed, note: "remote winner" };
    world.server.entries[0].lastEditedBy = "other-user";
    world.server.entries[0].version = "2";
    world.server.revision = "2";
    world.offline = false;
    await c.result().refresh();
    assert.equal(world.recordsSent.length, 2);
    assert.deepEqual(world.recordsSent[1].operation, discard);
    assert.equal(discard.baseVersion, "1");
    assert.equal(c.result().recordConflicts.length, 1);
    assert.equal(
      c.result().canReplaceRecordConflict(discard.operationId),
      false,
    );
    assert.equal(world.server.entries[0].entry.note, "remote winner");
    assert.equal(c.result().sharedState.entries[0].note, "remote winner");
  } finally {
    c.unmount();
  }
});

// The service's record digest (FamilyService.RecordDigest); its vectors are
// pinned in src/familyChanges.test.ts and FamilyChangesSqlTests.cs.
function changeDigest(snapshot) {
  let first = 0;
  let second = 0;
  const add = (collection, id, version) => {
    const text = `${collection}\n${id}\n${version}`;
    let a = 2166136261;
    let b = 0x9747b28c;
    for (let i = 0; i < text.length; i++) {
      a = Math.imul(a ^ text.charCodeAt(i), 16777619) >>> 0;
      b = (Math.imul(b ^ text.charCodeAt(i), 0x01000193) + 0x9e3779b9) >>> 0;
    }
    first = (first + a) >>> 0;
    second = (second + b) >>> 0;
  };
  for (const item of snapshot.entries)
    add("entry", item.entry.id, item.version);
  for (const item of snapshot.careRecords)
    add("care", item.record.id, item.version);
  for (const item of snapshot.extraRecords ?? [])
    add("extra", item.record.id, item.version);
  return (
    first.toString(16).padStart(8, "0") + second.toString(16).padStart(8, "0")
  );
}
/** What the service returns for the current fake server state. */
function changeSetFor(world, cursor, changedIds, deletedEntryIds = []) {
  const server = world.server;
  return {
    schemaVersion: 1,
    cursor,
    reset: false,
    snapshot: {
      ...server,
      entries: server.entries.filter(({ entry }) =>
        changedIds.includes(entry.id),
      ),
      careRecords: [],
      extraRecords: [],
    },
    deletedEntryIds,
    deletedCareRecordIds: [],
    deletedExtraRecordIds: [],
    recordCount:
      server.entries.length +
      server.careRecords.length +
      (server.extraRecords ?? []).length,
    recordDigest: changeDigest(server),
  };
}
function changesWorld() {
  const world = makeWorld({ offline: false });
  world.now = Date.now();
  world.fullEtag = '"full-1"';
  world.changesCursor = "100";
  world.server.revision = "1";
  world.server.careSchemaVersion = 2;
  world.server.careRecords = [];
  world.server.extraRecords = [];
  world.server.entries = [
    refreshSharedEntry(refreshEntry("feed-1", "feed"), "AAAAAAAAAGQ="),
    refreshSharedEntry(refreshEntry("old-diaper", "diaper"), "AAAAAAAAAGU="),
  ];
  return world;
}
const familyReads = (world) =>
  world.http
    .filter(({ url }) => url.startsWith("/v2/families/family-a/"))
    .map(({ url, etag }) => [url.replace("/v2/families/family-a", ""), etag]);

test("a complete read stores the service cursor and later refreshes read only the changes", async () => {
  const world = changesWorld();
  const c = await boot(world);
  try {
    assert.equal(world.read().changesCursor, "100");
    assert.deepEqual(familyReads(world), [["/snapshot", null]]);
    // A partner adds a sleep and deletes the nappy; the baby is renamed.
    world.server.revision = "2";
    world.fullEtag = '"full-2"';
    world.server.profile.name = "Renamed by partner";
    world.server.entries = [
      world.server.entries[0],
      refreshSharedEntry(
        refreshEntry("partner-sleep", "sleep"),
        "AAAAAAAAAGk=",
      ),
    ];
    world.changesRoute = () =>
      changeSetFor(world, "105", ["partner-sleep"], ["old-diaper"]);
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [["/changes?after=100", '"full-1"']]);
    assert.equal(c.result().sharedState.profile.name, "Renamed by partner");
    assert.deepEqual(
      Array.from(c.result().sharedState.entries, ({ id }) => id).sort(),
      ["feed-1", "partner-sleep"],
    );
    // Compared as text: the controller runs in its own realm.
    assert.equal(
      JSON.stringify(
        c
          .result()
          .fullSnapshot.entries.map(({ entry, version }) => [entry, version]),
      ),
      JSON.stringify(
        world.server.entries.map(({ entry, version }) => [entry, version]),
      ),
    );
    assert.equal(c.result().fullSnapshot.revision, "2");
    assert.equal(world.read().changesCursor, "105");
    assert.equal(c.result().error, null);
    assert.equal(c.result().ready, true);
    // Unchanged: the same validator answers the change-set route with a 304.
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [["/changes?after=105", '"full-2"']]);
    assert.equal(world.read().changesCursor, "105");
    // The cursor survives a restart with its snapshot, so opening the app
    // does not download the whole history again.
    c.unmount();
    world.http.length = 0;
    const reopened = await boot(world);
    try {
      assert.deepEqual(familyReads(world), [["/changes?after=105", null]]);
      assert.equal(reopened.result().error, null);
      assert.equal(world.read().changesCursor, "105");
    } finally {
      reopened.unmount();
    }
  } finally {
    c.unmount();
  }
});

test("a change set that cannot be proven is replaced by one complete read", async () => {
  const world = changesWorld();
  const c = await boot(world);
  try {
    world.server.revision = "2";
    world.fullEtag = '"full-2"';
    world.changesCursor = "200";
    world.server.entries = [
      world.server.entries[0],
      refreshSharedEntry(
        refreshEntry("partner-sleep", "sleep"),
        "AAAAAAAAAGk=",
      ),
      refreshSharedEntry(refreshEntry("missed", "diaper"), "AAAAAAAAAGo="),
    ];
    // The service omits one changed record: count and digest disagree with
    // the merged copy, exactly as after a hard-deleted or missed row.
    world.changesRoute = () => ({
      ...changeSetFor(world, "105", ["partner-sleep"], ["old-diaper"]),
    });
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [
      ["/changes?after=100", '"full-1"'],
      ["/snapshot", '"full-1"'],
    ]);
    // Compared as text: the controller runs in its own realm.
    assert.equal(
      JSON.stringify(
        c
          .result()
          .fullSnapshot.entries.map(({ entry, version }) => [entry, version]),
      ),
      JSON.stringify(
        world.server.entries.map(({ entry, version }) => [entry, version]),
      ),
    );
    assert.equal(world.read().changesCursor, "200");
    assert.equal(c.result().error, null);
    // A service that asks for a reset is treated the same way.
    world.server.revision = "3";
    world.fullEtag = '"full-3"';
    world.changesCursor = "300";
    world.server.profile.name = "After reset";
    world.changesRoute = () => ({
      ...changeSetFor(world, "250", []),
      reset: true,
      snapshot: null,
    });
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [
      ["/changes?after=200", '"full-2"'],
      ["/snapshot", '"full-2"'],
    ]);
    assert.equal(c.result().sharedState.profile.name, "After reset");
    assert.equal(world.read().changesCursor, "300");
  } finally {
    c.unmount();
  }
});

test("an API without the change-set route is asked once and complete reads continue", async () => {
  const world = changesWorld();
  const c = await boot(world);
  try {
    // The stored cursor outlives an API rollback to a build without the route.
    world.changesRoute = undefined;
    world.changesCursor = undefined;
    world.server.revision = "2";
    world.fullEtag = '"full-2"';
    world.server.profile.name = "From the older API";
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [
      ["/changes?after=100", '"full-1"'],
      ["/snapshot", '"full-1"'],
    ]);
    assert.equal(c.result().sharedState.profile.name, "From the older API");
    assert.equal(c.result().error, null);
    // The complete read came without a cursor, so none is kept.
    assert.equal(world.read().changesCursor, undefined);
    world.server.revision = "3";
    world.fullEtag = '"full-3"';
    world.http.length = 0;
    await c.result().refresh();
    assert.deepEqual(familyReads(world), [["/snapshot", '"full-2"']]);
  } finally {
    c.unmount();
  }
});

test("a refused change-set read keeps the complete snapshot's error handling", async () => {
  const world = changesWorld();
  const c = await boot(world);
  try {
    world.changesRoute = (_url, ApiError) => {
      throw new ApiError("membership_revoked", 403);
    };
    world.http.length = 0;
    await c
      .result()
      .refresh()
      .catch(() => {});
    await until(() => !c.result().syncing, "refused change-set read");
    // No complete read is attempted behind an authorization refusal.
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/snapshot")).length,
      0,
    );
    assert.equal(c.result().fullSnapshot, null);
  } finally {
    c.unmount();
  }
});

test("Today checks every ten seconds while healthy without rewriting an unchanged cache more often", async () => {
  const world = changesWorld();
  world.changesRoute = () => changeSetFor(world, "100", []);
  world.todayVisible = true;
  const c = await boot(world);
  try {
    const verifiedAt = world.read().watchVerifiedAt;
    world.http.length = 0;
    world.now += 9_999;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);
    world.now++;
    world.runIntervals();
    world.runIntervals();
    await until(() => !c.result().syncing, "first Today check");
    assert.deepEqual(familyReads(world), [["/changes?after=100", '"full-1"']]);
    // Unchanged ten seconds after the last verification: nothing is rewritten.
    assert.equal(world.read().watchVerifiedAt, verifiedAt);
    world.http.length = 0;
    world.now += 10_000;
    world.runIntervals();
    await until(() => !c.result().syncing, "second Today check");
    world.now += 10_000;
    world.runIntervals();
    await until(() => !c.result().syncing, "third Today check");
    assert.equal(familyReads(world).length, 2);
    // Thirty seconds after the last stored verification it is renewed, at
    // the cadence it had before the faster check existed.
    assert.equal(
      world.read().watchVerifiedAt,
      new Date(world.now).toISOString(),
    );
    // Away from Today the ordinary thirty-second interval applies again.
    world.todayVisible = false;
    c.result();
    world.http.length = 0;
    world.now += 29_999;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);
    world.now++;
    world.runIntervals();
    await until(() => !c.result().syncing, "ordinary interval");
    assert.equal(familyReads(world).length, 1);
    // A failure hands control back to the existing backoff.
    world.todayVisible = true;
    c.result();
    world.snapshotOffline = true;
    world.changesRoute = (_url, ApiError) => {
      throw new ApiError("network_unavailable");
    };
    world.now += 10_000;
    world.runIntervals();
    await until(() => !c.result().syncing, "failed Today check");
    world.http.length = 0;
    world.now += 10_000;
    world.runIntervals();
    await tick();
    assert.equal(world.http.length, 0);
  } finally {
    c.unmount();
  }
});

test("an irreversible action verifies the email first, and a cancelled verification changes nothing", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    world.verificationRequired = true;
    world.beforeVerification = async () => {
      throw new Error("verification_cancelled");
    };
    const requests = world.http.length;
    await assert.rejects(c.result().closeFamily(), /verification_cancelled/);
    assert.equal(world.verifications.length, 1);
    assert.equal(world.http.length, requests, "nothing was sent");
    assert.equal(world.read().transition, null, "no intent was saved");
    assert.equal(c.result().notice, "verification_cancelled");
    assert.equal(c.result().error, null);
    assert.equal(c.result().authStatus, "authenticated");
    assert.notEqual(c.result().snapshot, null);

    // A code for another account, or an unreachable service, is an error that
    // leaves the account and its family exactly as they were.
    world.beforeVerification = async () => {
      throw new Error("verification_account_mismatch");
    };
    await assert.rejects(
      c.result().closeFamily(),
      /verification_account_mismatch/,
    );
    assert.equal(c.result().error, "verification_account_mismatch");
    assert.equal(c.result().authStatus, "authenticated");
    assert.equal(world.http.length, requests);
    assert.equal(world.read().transition, null);

    world.beforeVerification = async () => {};
    await c.result().closeFamily();
    assert.equal(world.verifications.length, 3);
    assert.equal(
      world.http.filter((request) => request.url.endsWith("/close")).length,
      1,
    );
    assert.equal(c.result().snapshot, null);
  } finally {
    c.unmount();
  }
});

test("a recently verified session performs irreversible actions without asking again", async () => {
  const world = makeWorld({ offline: false });
  const c = await boot(world);
  try {
    await c.result().closeFamily();
    assert.deepEqual(world.verifications, []);
    assert.equal(c.result().snapshot, null);
  } finally {
    c.unmount();
  }
});

test("deleting a child never asks for an email verification, even when one would be needed", async () => {
  const { world, a, directory } = childrenWorld();
  directory.canDeleteChild = true;
  const c = await boot(world);
  try {
    await until(
      () => c.result().childDirectory?.children.length === 3,
      "family child directory",
    );
    world.verificationRequired = true;
    world.beforeVerification = async () => {
      throw new Error("verification_cancelled");
    };
    await c.result().deleteFamilyChild(a);
    assert.deepEqual(world.verifications, []);
    assert.equal(
      world.http.filter(({ url }) => url.endsWith("/delete")).length,
      1,
    );
    assert.equal(
      c.result().childDirectory.children.some(({ id }) => id === a),
      false,
    );
    // The account and family operations still ask.
    await assert.rejects(c.result().closeFamily(), /verification_cancelled/);
    assert.equal(world.verifications.length, 1);
  } finally {
    c.unmount();
  }
});

test("known expired authentication never opens an email verification", async () => {
  const world = ownerWorld();
  const controller = await boot(world);
  try {
    world.verificationRequired = true;
    world.identityError = { code: "token_expired", status: 401 };
    await controller.result().refresh();
    assert.equal(controller.result().authStatus, "reauth_required");
    await assert.rejects(
      controller.result().deleteAccount(),
      /sign_in_required|family_owner_cannot_delete/,
    );
    assert.deepEqual(world.verifications, []);
  } finally {
    controller.unmount();
  }
});
