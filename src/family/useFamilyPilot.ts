import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import {
  randomUUID,
  digestStringAsync,
  CryptoDigestAlgorithm,
} from "expo-crypto";
import type {
  FamilySnapshot,
  SharedFeed,
  FeedReceipt,
  FeedOperation,
  AccountDeletion,
  FullFamilySnapshot,
  FamilyCapabilities,
  FamilyActivation,
  FamilyChildrenCapabilities,
  FamilySummary,
  MultiChildFamilyActivation,
  RecordOperation,
  SleepFeedSnapshot,
} from "./contracts";
import { isSleepStartId } from "./contracts";
import type { State, Entry, CareRecord } from "../domain";
import { aiSleepTransportError, type AiSleepAccess } from "../aiSleepAccess";
import type { AiSleepScope } from "../aiSleep";
import { validAiJobId } from "../aiSleepJobs";
import type { SupportedLocale } from "../locales";
import {
  prepareChildSeed,
  serializeChildSeed,
  serializeOwnerSeed,
  type OwnerSeedDraft,
} from "./ownerSeed";
import {
  ORIGINAL_LOCAL_CHILD_ID,
  sameOwnerFamilySeed,
  serializeOwnerFamilySeed,
  type OwnerFamilySeed,
} from "./ownerFamilySeed";
import { loadOwnerSeedSources } from "./ownerSeedSources";
import { primaryChildId as personalPrimaryChildId } from "../personalChildren";
import { drainReminderWrites } from "../personalWrites";
import type { FamilyExtraRecord } from "./extras";
import {
  clearFamilyReminders,
  suspendFamilyReminders,
  loadFamilyReminderOptIn,
  setFamilyReminderOptIn,
  syncFamilyReminders,
} from "./familyReminders";
import {
  clearPersonalForFamilyActivation,
  setPersonalStorageBlocked,
  drainPersonalStorageWrites,
  ensureLegacyFamilyActivationSupported,
  loadState,
} from "../storage";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  canEditRecord,
  canDeleteRecord,
  canReplaceRecordConflict,
  canControlSleep,
  canControlFeed,
  canDiscardFeed,
  enqueueRecord,
  enqueueSleepFinish,
  enqueueFeedFinish,
  enqueueFeedDiscard,
  isFullSnapshot,
  projectedFullState,
  projectedExtraRecords,
  replaceRecordConflict,
  discardRecordConflict,
  recordsForSend,
  requireExtraCapabilities,
  validateFullSnapshot,
} from "./fullState";
import { applySleepFeedSnapshot, isSleepFeedOperation } from "./sleepFeedState";
import {
  applyChildDirectory,
  applyChildReceipt,
  applyChildSleepFeed,
  applyChildSnapshot,
  changeChildView,
  childKey,
  childAvatarUri,
  childPath,
  matchingChild,
  selectedChild,
  type ChildDirectory,
  type ChildAvatar,
  type ChildManagementIntent,
  type ChildRecordReceipt,
  type ChildScope,
  type ChildSleepFeedSnapshot,
  type ChildSnapshot,
  type FamilyChild,
} from "./childWorkspace";
import type { PilotIdentity, TokenSession } from "./identity";
import { familyConfig } from "./config";
import {
  enqueueFamilyWatchCommand,
  familyWatchReceipts,
  reconcileWatchReceipts,
} from "../watchFamily";
import type { WatchCommand } from "../watchProtocol";
import { prepareFamilyPushLogout } from "./familyPush";
import { invalidateWatchContext, suspendWatchContext } from "../watchBridge";
import * as auth from "./auth";
import {
  familyConditionalRead,
  familyRequest,
  PilotApiError,
  type FamilyReadResult,
  type IdentityLookupReason,
} from "./api";
import {
  isChangesCursor,
  mergeFamilyChanges,
  type FamilyChangeSet,
} from "./familyChanges";
import { clearPilot, loadPilot, savePilot } from "./pilotStorage";
import {
  loadDeletionReceipt,
  saveDeletionReceipt,
  clearDeletionReceipt,
  type DeletionReceipt,
} from "./deletionReceipt";
import {
  acceptReceipt,
  applySnapshot,
  emptyPilotState,
  enqueue,
  feedFromDraft,
  projectedFeeds,
  pendingForSend,
  rejectOperation,
  revokeCache,
  originForSnapshot,
  matchesOrigin,
  canEditSharedFeed,
  type FeedDraft,
  type PilotState,
  type PilotTransition,
} from "./pilotState";
import {
  setBackgroundRefreshHandler,
  type BackgroundRefreshOutcome,
} from "./backgroundRefreshBridge";
import {
  loadLastBackgroundRefresh,
  saveLastBackgroundRefresh,
} from "./backgroundRefreshLog";

const errorCode = (error: unknown) =>
  error instanceof Error && /^[a-z_]+$/.test(error.message)
    ? error.message
    : "request_failed";
const retryable = (error: unknown) =>
  !(error instanceof PilotApiError) ||
  error.status === 0 ||
  error.status === 408 ||
  error.status === 429 ||
  error.status >= 500;
const authenticationRequired = (cause: unknown) =>
  ["sign_in_required", "unauthorized"].includes(errorCode(cause)) ||
  (cause instanceof PilotApiError && cause.status === 401);
const connectionFailure = (cause: unknown) =>
  [
    "network_unavailable",
    "network_error",
    "offline",
    "service_unavailable",
    "identity_unavailable",
  ].includes(errorCode(cause)) &&
  (!(cause instanceof PilotApiError) ||
    cause.status === 0 ||
    cause.status === 408 ||
    cause.status >= 500);

type SyncScope = "all" | "family" | "sleep-feed";
const familyRefreshMs = 30_000;
// While Today is on screen, partner records should arrive without a manual
// refresh. An unchanged read is a small 304, so this is checked more often.
const todayRefreshMs = 10_000;
// The faster Today check must not also triple how often an unchanged answer
// rewrites the family cache and republishes Watch authority. Those renewals
// keep the cadence they had before the faster check existed.
const verifiedStampRefreshMs = familyRefreshMs;
const idleInvitationRefreshMs = 10 * 60_000;

function reportSyncTiming(
  scope: SyncScope,
  phase: "lock_wait" | "persist" | "total",
  startedAt: number,
) {
  try {
    console.info("[family-sync]", {
      scope,
      phase,
      durationMs: Math.max(0, Date.now() - startedAt),
    });
  } catch {
    // Fixed metadata only; diagnostics never change sync outcomes.
  }
}

export type FamilyAuthStatus =
  | "signed_out"
  | "checking"
  | "authenticated"
  | "token_confirmed"
  | "reauth_required"
  | "unverified";

export function useFamilyPilot(
  notificationLocale: SupportedLocale = "en",
  familyScreenVisible = false,
  todayVisible = false,
) {
  const configured = !!familyConfig,
    webUnsupported = Platform.OS === "web";
  const [identity, setIdentity] = useState<PilotIdentity | null>(null);
  const [tokenRecognized, setTokenRecognized] = useState(false);
  const [sessionAvailable, setSessionAvailableValue] = useState(false);
  const availableSession = useRef(false);
  const pendingSignInAccount = useRef<string | null>(null);
  const recognizedAccount = useRef<string | null>(null);
  const recognitionGeneration = useRef(0);
  const sessionDenialGeneration = useRef(0);
  const sessionDenialStatus = useRef(401);
  const sessionEndpointUnavailable = useRef(false);
  const [sessionUnresolved, setSessionUnresolved] = useState(
    configured && !webUnsupported,
  );
  const [authStatus, setAuthStatus] = useState<FamilyAuthStatus>(
    configured && !webUnsupported ? "checking" : "signed_out",
  );
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletion | null>(
    null,
  );
  const [state, setState] = useState<PilotState>(emptyPilotState);
  const childRound = useRef<{ epoch: number; task: Promise<void> } | null>(
    null,
  );
  const childManagementActive = useRef(false);
  const childPortraitRound = useRef<Promise<void> | null>(null);
  const portraitCache = useRef<Record<string, string | null>>({});
  const [portraits, setPortraits] = useState<Record<string, string | null>>({});
  const childWrite = useRef<Promise<unknown> | null>(null);
  const childValidators = useRef(
    new WeakMap<PilotState, { path: string; etag: string; revision: string }>(),
  );
  const [ready, setReady] = useState(false);
  const verified = useRef(false);
  const verifiedSnapshots = useRef(0);
  const [booting, setBooting] = useState(configured && !webUnsupported);
  // Readable from the background refresh handler, which outlives renders.
  const restoring = useRef(configured && !webUnsupported);
  function finishBooting() {
    restoring.current = false;
    setBooting(false);
  }
  const [activationSerial, setActivationSerial] = useState(0);
  const [aiAccessRevision, setAiAccessRevision] = useState(0);
  const [notificationsEnabled, setNotificationsEnabledValue] = useState(false);
  const reminderOptIn = useRef(false);
  function displayReminderOptIn(enabled: boolean) {
    reminderOptIn.current = enabled;
    setNotificationsEnabledValue(enabled);
  }
  const [notificationError, setNotificationError] = useState<string | null>(
    null,
  );
  const notificationContext = useRef<string | null>(null);
  const notificationGeneration = useRef(0);
  const markReady = (value: boolean) => {
    verified.current = value;
    if (!value) void suspendWatchContext().catch(() => {});
    if (!value) void stopNotificationDelivery().catch(() => {});
    if (mounted.current) setReady(value);
  };
  const [busy, setBusy] = useState(false),
    [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  // When a silent push last refreshed the family in the background (Today).
  const [lastBackgroundRefreshAt, setLastBackgroundRefreshAt] = useState<
    number | null
  >(null);
  const [error, setError] = useState<string | null>(null),
    [notice, setNoticeValue] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeToken = useRef(0);
  const feedbackError =
    error === "sign_in_cancelled" ||
    (authStatus === "authenticated" &&
      (error === "sign_in_required" || error === "unauthorized"))
      ? null
      : error;
  const feedbackContext = JSON.stringify([
    identity?.user.id,
    state.snapshot?.family.id,
    state.snapshot?.family.membershipId,
    state.snapshot?.historyId,
    authStatus,
    feedbackError
      ? ["error", feedbackError]
      : notice && notice !== "saved_locally"
        ? ["notice", notice, noticeToken.current]
        : null,
  ]);
  const [feedbackPresentation, setFeedbackPresentation] = useState({
    context: feedbackContext,
    dismissedKey: null as string | null,
  });
  // The controller outlives individual tabs. Reset presentation when an issue
  // changes or resolves, even while its screen is unmounted; keep all data intact.
  const currentFeedback =
    feedbackPresentation.context === feedbackContext
      ? feedbackPresentation
      : { context: feedbackContext, dismissedKey: null };
  if (currentFeedback !== feedbackPresentation)
    setFeedbackPresentation(currentFeedback);
  const current = useRef(state),
    durable = useRef(state),
    who = useRef(identity),
    epoch = useRef(0),
    mounted = useRef(true);
  const commands = useRef(false),
    syncLock = useRef<Promise<void> | null>(null);
  const syncScope = useRef<SyncScope>("all");
  const successfulSync = useRef(0);
  const accountReads = useRef(0);
  const sharingScreen = useRef(false);
  const noFamilyCheck = useRef<{
    epoch: number;
    identity: PilotIdentity;
    at: number;
  } | null>(null);
  const identityInFlight = useRef<{
    epoch: number;
    accountId?: string;
    denial: number;
    signal: AbortSignal;
    result: Promise<PilotIdentity>;
  } | null>(null);
  const recognitionInFlight = useRef<{
    epoch: number;
    accountId: string | null;
    signal: AbortSignal;
    result: Promise<boolean>;
  } | null>(null);
  const fullSnapshotValidator = useRef<{
    etag: string;
    epoch: number;
    denialGeneration: number;
    userId: string;
    snapshot: PilotState["snapshot"];
    records: PilotState["records"];
    queue: PilotState["queue"];
    acknowledgedRevision: PilotState["acknowledgedRevision"];
  } | null>(null);
  const sleepFeedValidator = useRef<{
    etag: string;
    epoch: number;
    denialGeneration: number;
    userId: string;
    snapshot: PilotState["snapshot"];
    records: PilotState["records"];
    queue: PilotState["queue"];
  } | null>(null);
  const authenticating = useRef(false);
  const lifecycleActive = useRef(false);
  const signedOut = useRef(false);
  const logoutAccount = useRef<string | null>(null);
  const cleanupPending = useRef(false);
  const cacheRestored = useRef(false);
  const authPaused = useRef(false);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const feedDiscardWrite = useRef<Promise<void> | null>(null);
  const requests = useRef(new AbortController());
  const foreground = useRef(AppState.currentState === "active");
  // Reads a silent family refresh push asked for while the app is not in the
  // foreground. Only reads: queued writes still wait for the foreground.
  const backgroundReads = useRef(0);
  const backgroundRefresh = useRef<() => Promise<BackgroundRefreshOutcome>>(
    async () => "none",
  );
  const backgroundGeneration = useRef(0);
  const reconnectRetry = useRef(false);
  const backgroundRetryPending = useRef(false);
  const syncConnectionError = useRef<string | null>(null);
  const identityUnavailable = useRef(false);
  const aiIdentityDenied = useRef(false);
  const failures = useRef(0),
    nextRefresh = useRef(0);
  // Time of the last successful family read in this process; 0 until one
  // succeeds, and again whenever the family read stops being healthy.
  const lastFamilyRead = useRef(0);
  const todayOnScreen = useRef(todayVisible);
  todayOnScreen.current = todayVisible;
  // Set once when an API answers that it has no change-set route.
  const changesUnsupported = useRef(false);
  const isCurrent = (e: number) => mounted.current && e === epoch.current;
  const check = (e: number) => {
    if (!isCurrent(e)) throw new Error("session_changed");
  };
  const accountKey = (id: string) =>
    `${familyConfig?.apiUrl}|${familyConfig?.tenantId}|${id}`;
  const primaryChildArchived = (s: PilotState) =>
    !!s.childWorkspace?.directory.children.find((child) => child.isPrimary)
      ?.archivedAt;
  const watchWorkspaceKey = (s: PilotState) => {
    const snapshot = s.snapshot;
    if (!snapshot) return null;
    const origin = originForSnapshot(snapshot);
    const primary = s.childWorkspace?.directory.children.find(
      (child) => child.isPrimary,
    );
    const legacy = `${accountKey(origin.userId)}|${origin.familyId}|${origin.membershipId}|${origin.historyId}`;
    return primary && primary.epoch !== primary.id
      ? `${legacy}|${primary.epoch}`
      : legacy;
  };
  const controlWorkspaceKey = (s: PilotState, child?: FamilyChild) => {
    const workspace = watchWorkspaceKey(s);
    return workspace && child && !child.isPrimary
      ? `${workspace}|child:${childKey(child)}`
      : workspace;
  };
  function stopNotificationDelivery(clearPreference = false): Promise<void> {
    // Invalidate callbacks and the native foreground handler synchronously;
    // React effects can run later than a revoked grant or an expired token.
    const generation = ++notificationGeneration.current;
    notificationContext.current = null;
    if (mounted.current) displayReminderOptIn(false);
    return (
      clearPreference ? clearFamilyReminders() : suspendFamilyReminders()
    ).catch((cause) => {
      if (mounted.current && notificationGeneration.current === generation)
        setNotificationError(
          cause instanceof Error ? cause.message : "request_failed",
        );
      throw cause;
    });
  }
  function setNotice(value: string | null) {
    const token = ++noticeToken.current;
    if (noticeTimer.current !== null) clearTimeout(noticeTimer.current);
    noticeTimer.current = null;
    if (mounted.current) setNoticeValue(value);
    if (value === "sign_in_cancelled" || value === "verification_cancelled") {
      const e = epoch.current;
      noticeTimer.current = setTimeout(() => {
        if (isCurrent(e) && token === noticeToken.current) {
          noticeTimer.current = null;
          setNoticeValue(null);
        }
      }, 5000);
    }
  }
  function pauseAuthentication() {
    if (signedOut.current) return;
    clearRecognition();
    const alreadyPaused = authPaused.current;
    authPaused.current = true;
    setAuthStatus("reauth_required");
    markReady(false);
    if (!alreadyPaused && who.current)
      void auth
        .markReauthenticationRequired(who.current.user.id)
        .catch(() => {});
  }
  function requireAuthentication() {
    if (authPaused.current || signedOut.current)
      throw new Error("sign_in_required");
  }
  function showIdentity(value: PilotIdentity | null) {
    who.current = value;
    if (mounted.current) setIdentity(value);
  }
  function clearRecognition() {
    recognitionGeneration.current++;
    recognizedAccount.current = null;
    noFamilyCheck.current = null;
    if (mounted.current) setTokenRecognized(false);
  }
  function setSessionAvailable(value: boolean) {
    availableSession.current = value;
    if (mounted.current) setSessionAvailableValue(value);
  }
  async function rejectAccountMismatch(e: number): Promise<never> {
    check(e);
    void invalidateWatchContext().catch(() => {});
    // Invalidate both session recognition and authoritative responses before
    // asynchronous credential cleanup. Preserve the original account's disk rows.
    clearRecognition();
    epoch.current++;
    const nextEpoch = epoch.current;
    signedOut.current = true;
    setSessionAvailable(false);
    pendingSignInAccount.current = null;
    authPaused.current = false;
    requests.current.abort();
    requests.current = new AbortController();
    syncLock.current = null;
    cacheRestored.current = false;
    markReady(false);
    showIdentity(null);
    showState(emptyPilotState(), true);
    setSessionUnresolved(false);
    setAuthStatus("signed_out");
    setSyncing(false);
    finishBooting();
    setError("account_mismatch");
    await stopNotificationDelivery(true).catch(() => {});
    if (isCurrent(nextEpoch)) await auth.signOut();
    throw new Error("account_mismatch");
  }
  async function recognizeSession(e: number, expectedAccountId?: string) {
    if (sessionEndpointUnavailable.current) return false;
    const expected =
      pendingSignInAccount.current ??
      expectedAccountId ??
      recognizedAccount.current ??
      who.current?.user.id;
    const generation = ++recognitionGeneration.current;
    try {
      const session = await familyRequest<TokenSession>(
        "/v1/session",
        undefined,
        requests.current.signal,
      );
      check(e);
      if (generation !== recognitionGeneration.current) return false;
      if (
        session?.status !== "token_valid" ||
        session.accountAccess !== "pending" ||
        session.familyAccess !== "pending" ||
        typeof session.userId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          session.userId,
        ) ||
        session.userId === "00000000-0000-0000-0000-000000000000"
      )
        throw new Error("invalid_response");
      if (expected && session.userId !== expected)
        return await rejectAccountMismatch(e);
      recognizedAccount.current = session.userId;
      authPaused.current = false;
      setTokenRecognized(true);
      setAuthStatus((previous) =>
        previous === "authenticated" ? previous : "token_confirmed",
      );
      setError((previous) =>
        previous === "sign_in_required" || previous === "unauthorized"
          ? null
          : previous,
      );
      // Do not save an identity, restore a cache, enable notifications or mark
      // the family ready from this response.
      return true;
    } catch (cause) {
      if (!isCurrent(e) && errorCode(cause) === "account_mismatch") throw cause;
      check(e);
      if (generation !== recognitionGeneration.current) return false;
      if (cause instanceof PilotApiError && cause.status === 404) {
        sessionEndpointUnavailable.current = true;
        return false;
      }
      if (authenticationRequired(cause)) {
        sessionDenialGeneration.current++;
        sessionDenialStatus.current = 401;
        pauseAuthentication();
        setError("sign_in_required");
      } else if (cause instanceof PilotApiError && cause.status === 403) {
        const deniedAccount =
          who.current?.user.id ??
          recognizedAccount.current ??
          pendingSignInAccount.current;
        sessionDenialGeneration.current++;
        sessionDenialStatus.current = 403;
        clearRecognition();
        markReady(false);
        identityUnavailable.current = true;
        if (deniedAccount)
          void auth.markReauthenticationRequired(deniedAccount).catch(() => {});
        setAuthStatus("unverified");
        setError(errorCode(cause));
      } else if (!connectionFailure(cause)) {
        clearRecognition();
        markReady(false);
        setAuthStatus("unverified");
        setError(errorCode(cause));
      } else if (
        !authPaused.current &&
        !who.current &&
        !recognizedAccount.current
      ) {
        setAuthStatus("unverified");
      }
      throw cause;
    }
  }
  function recognizeInBackground(e: number, expectedAccountId?: string) {
    if (authPaused.current || signedOut.current) return Promise.resolve(false);
    const accountId =
      pendingSignInAccount.current ??
      expectedAccountId ??
      recognizedAccount.current ??
      who.current?.user.id ??
      null;
    const previous = recognitionInFlight.current;
    if (
      previous?.epoch === e &&
      previous.accountId === accountId &&
      previous.signal === requests.current.signal
    )
      return previous.result;
    // Recognition handles denials itself. A directory-backed read can recover
    // from an unavailable token endpoint.
    const result = recognizeSession(e, expectedAccountId).catch(() => false);
    const probe = {
      epoch: e,
      accountId,
      signal: requests.current.signal,
      result,
    };
    recognitionInFlight.current = probe;
    void result.then(() => {
      if (recognitionInFlight.current === probe)
        recognitionInFlight.current = null;
    });
    return result;
  }
  function showState(value: PilotState, committed = false) {
    const full = fullSnapshotValidator.current;
    if (
      full &&
      (full.snapshot !== value.snapshot ||
        full.records !== value.records ||
        full.queue !== value.queue ||
        full.acknowledgedRevision !== value.acknowledgedRevision ||
        value.transition)
    )
      fullSnapshotValidator.current = null;
    const validator = sleepFeedValidator.current;
    if (
      validator &&
      (validator.snapshot !== value.snapshot ||
        validator.records !== value.records ||
        validator.queue !== value.queue ||
        value.transition)
    )
      sleepFeedValidator.current = null;
    if (committed) durable.current = value;
    current.current = value;
    if (mounted.current) setState(value);
  }
  function family() {
    if (
      !state.snapshot ||
      !matchesOrigin(
        originForSnapshot(state.snapshot),
        current.current.snapshot,
      )
    )
      throw new Error("membership_changed");
    if (current.current.transition) throw new Error("transition_pending");
    if (who.current?.accountDeletion) throw new Error("account_deleted");
    const f = current.current.snapshot?.family;
    if (!f) throw new Error("family_unavailable");
    return f;
  }
  function ownerFamily() {
    const f = family();
    if (f.role !== "owner") throw new Error("owner_required");
    return f;
  }
  async function persist(
    change: (s: PilotState) => PilotState,
    e = epoch.current,
    rollbackOnFailure = true,
    discardOwnerSetup = false,
    commitBeforeShowing = false,
  ) {
    // A receipt/snapshot must not inherit an optimistic discard that later
    // fails its own disk write. Re-evaluate its change only after that intent
    // is durably committed or rolled back.
    if (feedDiscardWrite.current) await feedDiscardWrite.current;
    while (childWrite.current) await childWrite.current;
    check(e);
    const id = who.current?.user.id;
    if (!id) throw new Error("sign_in_required");
    const previous = current.current;
    const changed = change(previous);
    if (commitBeforeShowing && changed === previous) return previous;
    const next = reconcileWatchReceipts(changed);
    if (
      previous.snapshot &&
      (!next.snapshot ||
        !matchesOrigin(originForSnapshot(previous.snapshot), next.snapshot) ||
        watchWorkspaceKey(previous) !== watchWorkspaceKey(next))
    )
      void invalidateWatchContext().catch(() => {});
    if (!commitBeforeShowing) showState(next);
    // Register the write immediately in the platform-wide ordered store. An
    // already accepted local Save may finish after navigation, for this account
    // only; a reopened screen waits behind it before loading its cache.
    const write = savePilot(accountKey(id), next, {
      discardOwnerSetup:
        discardOwnerSetup ||
        next.transition?.kind === "delete-account" ||
        !!who.current?.accountDeletion,
    }).then(() => {
      if (isCurrent(e)) {
        if (commitBeforeShowing) showState(next, true);
        else durable.current = next;
      }
    });
    writes.current = write.catch(() => {});
    const childBarrier = commitBeforeShowing ? writes.current : null;
    if (childBarrier) childWrite.current = childBarrier;
    try {
      await write;
      check(e);
    } catch (cause) {
      if (rollbackOnFailure && isCurrent(e) && current.current === next)
        showState(previous);
      if (isCurrent(e)) setError("local_save_failed");
      throw new Error(isCurrent(e) ? "local_save_failed" : "session_changed");
    } finally {
      if (childBarrier && childWrite.current === childBarrier)
        childWrite.current = null;
    }
    return next;
  }

  // Share the existing serialized account store so logout and revocation clear
  // the directory, snapshots, and child journals together with the legacy cache.
  const persistChild = (change: (s: PilotState) => PilotState, e: number) =>
    persist(change, e, true, false, true);

  function childAuthority(e: number, parent: FullFamilySnapshot) {
    check(e);
    const origin = originForSnapshot(parent);
    if (
      !verified.current ||
      authPaused.current ||
      signedOut.current ||
      lifecycleActive.current ||
      current.current.transition ||
      who.current?.user.id !== origin.userId ||
      who.current.accountDeletion ||
      !matchesOrigin(origin, current.current.snapshot)
    )
      throw new Error("membership_changed");
  }

  function portraitKey(parent: FullFamilySnapshot, child: FamilyChild) {
    return JSON.stringify([
      originForSnapshot(parent),
      childKey(child),
      child.avatarVersion,
    ]);
  }

  function refreshChildPortraits(e: number, parent: FullFamilySnapshot) {
    if (!foreground.current || childPortraitRound.current) return;
    const workspace = current.current.childWorkspace;
    const eligible = (workspace?.directory.children ?? []).filter(
      (child) => child.avatarVersion && !child.archivedAt && !child.isPrimary,
    );
    const keys = new Set(eligible.map((child) => portraitKey(parent, child)));
    const existing = portraitCache.current;
    const retained = Object.fromEntries(
      Object.entries(existing).filter(([key]) => keys.has(key)),
    );
    if (Object.keys(retained).length !== Object.keys(existing).length) {
      portraitCache.current = retained;
      setPortraits(retained);
    }
    const pending = eligible.filter((child) => {
      const snapshot = workspace?.views[childKey(child)]?.snapshot;
      return (
        !Object.hasOwn(retained, portraitKey(parent, child)) &&
        !(
          snapshot &&
          isFullSnapshot(snapshot) &&
          snapshot.extraRecords?.some(
            ({ record, version }) =>
              record.kind === "avatar" && version === child.avatarVersion,
          )
        )
      );
    });
    if (!pending.length) return;
    const task = (async () => {
      async function readNext() {
        while (foreground.current) {
          const child = pending.shift();
          if (!child) return;
          try {
            childAuthority(e, parent);
            const response = await familyRequest<ChildAvatar>(
              `${childPath(parent.family.id, child.id)}/avatar`,
              undefined,
              requests.current.signal,
            );
            childAuthority(e, parent);
            const currentChild = matchingChild(
              current.current.childWorkspace,
              child,
            );
            if (
              !currentChild ||
              currentChild.archivedAt ||
              currentChild.avatarVersion !== child.avatarVersion
            )
              continue;
            const uri = childAvatarUri(parent, child, response);
            if (uri === undefined) continue;
            const updated = {
              ...portraitCache.current,
              [portraitKey(parent, child)]: uri,
            };
            portraitCache.current = updated;
            setPortraits(updated);
          } catch {
            // A portrait may be refreshed on the next verified directory read.
            // A failed optional image must not block profile or record access.
          }
        }
      }
      await Promise.all([readNext(), readNext()]);
    })();
    childPortraitRound.current = task;
    void task.finally(() => {
      if (childPortraitRound.current === task)
        childPortraitRound.current = null;
    });
  }

  async function readChildDirectory(e: number, parent: FullFamilySnapshot) {
    childAuthority(e, parent);
    const data = await familyRequest<ChildDirectory>(
      childPath(parent.family.id),
      undefined,
      requests.current.signal,
    );
    childAuthority(e, parent);
    const saved = await persistChild((s) => {
      childAuthority(e, parent);
      return applyChildDirectory(s, data);
    }, e);
    refreshChildPortraits(e, parent);
    return saved;
  }

  async function readChild(
    e: number,
    parent: FullFamilySnapshot,
    target: FamilyChild,
    scoped: boolean,
  ) {
    childAuthority(e, parent);
    const basePath = childPath(parent.family.id, target.id);
    const previous = current.current.childWorkspace?.views[childKey(target)];
    const shortRead = scoped && !!previous?.snapshot;
    const path = `${basePath}/${shortRead ? "sleep-feed-snapshot" : "snapshot"}`;
    const validator = previous && childValidators.current.get(previous);
    let response = await familyConditionalRead<
      ChildSnapshot | ChildSleepFeedSnapshot
    >(
      path,
      validator?.path === path && validator.revision === target.revision
        ? validator.etag
        : null,
      requests.current.signal,
    );
    childAuthority(e, parent);
    if (response.status === "not_modified") {
      const workspace = current.current.childWorkspace;
      const live = matchingChild(workspace, target);
      if (
        live?.revision === target.revision &&
        workspace?.views[childKey(target)] === previous
      )
        return;
      response = await familyConditionalRead<
        ChildSnapshot | ChildSleepFeedSnapshot
      >(path, null, requests.current.signal);
      if (response.status === "not_modified")
        throw new Error("invalid_response");
    }
    const { value, etag } = response;
    const saved = await persistChild((s) => {
      childAuthority(e, parent);
      return shortRead
        ? applyChildSleepFeed(s, target, value as ChildSleepFeedSnapshot)
        : applyChildSnapshot(s, target, value as ChildSnapshot);
    }, e);
    const view = saved.childWorkspace?.views[childKey(target)];
    const live = matchingChild(saved.childWorkspace, target);
    if (view && live && view !== previous && etag)
      childValidators.current.set(view, {
        path,
        etag,
        revision: live.revision,
      });
  }

  function syncChildViews(e: number, scope: SyncScope): Promise<void> {
    if (childRound.current?.epoch === e) return childRound.current.task;
    const parent = current.current.snapshot;
    if (
      !isFullSnapshot(parent) ||
      (!current.current.childWorkspace &&
        (scope === "sleep-feed" || parent.childDirectorySchemaVersion !== 1)) ||
      !foreground.current ||
      childManagementActive.current
    )
      return Promise.resolve();
    const denialGeneration = sessionDenialGeneration.current;
    const grantIssues = [
      "forbidden",
      "membership_revoked",
      "membership_changed",
      "history_changed",
      "pilot_not_admitted",
      "identity_not_supported",
      "account_deleted",
    ];
    const task = (async () => {
      const scoped = scope === "sleep-feed";
      if (!scoped) await readChildDirectory(e, parent);
      const workspace = current.current.childWorkspace;
      const selected = selectedChild(workspace);
      const children = [...(workspace?.directory.children ?? [])];
      children.sort(
        (a, b) => Number(b.id === selected?.id) - Number(a.id === selected?.id),
      );
      for (const child of children) {
        if (child.isPrimary || child.archivedAt || !foreground.current)
          continue;
        const key = childKey(child);
        const cached = workspace?.views[key];
        const isSelected = selected?.id === child.id;
        const queued = cached?.records?.some(
          (item) => item.status !== "failed",
        );
        const dueReminderRefresh =
          reminderOptIn.current &&
          child.hasReminders &&
          cached?.snapshot?.revision !== child.revision;
        if (
          (!isSelected && !queued && !dueReminderRefresh) ||
          (scoped && !isSelected)
        )
          continue;
        const useScoped = scoped && isSelected;
        try {
          await readChild(e, parent, child, useScoped);
          const attempted = new Set<string>();
          // A receipt or snapshot can release a dependent timer operation.
          // Limit the immediate follow-up, leaving subsequent retries queued.
          for (let pass = 0; pass < 2; pass++) {
            const view = current.current.childWorkspace?.views[key];
            const durableView = durable.current.childWorkspace?.views[key];
            if (!view || !durableView) break;
            let sent = false;
            for (const item of recordsForSend(durableView, view)) {
              const operationId = item.operation.operationId;
              if (
                !foreground.current ||
                attempted.has(operationId) ||
                (parent.watchRecordingEnabled !== true &&
                  !!durableView.watchLedger?.[operationId]) ||
                (useScoped && !isSleepFeedOperation(view, item.operation))
              )
                continue;
              childAuthority(e, parent);
              const live = matchingChild(current.current.childWorkspace, child);
              if (!live || live.archivedAt) break;
              attempted.add(operationId);
              let receipt: ChildRecordReceipt;
              try {
                receipt = await familyRequest<ChildRecordReceipt>(
                  `${childPath(parent.family.id, child.id)}/record-operations`,
                  {
                    childId: child.id,
                    childEpoch: child.epoch,
                    operation: item.operation,
                  },
                  requests.current.signal,
                );
              } catch (cause) {
                const code = errorCode(cause);
                if (
                  retryable(cause) ||
                  authenticationRequired(cause) ||
                  grantIssues.includes(code) ||
                  code === "child_epoch_changed" ||
                  code === "child_archived"
                )
                  throw cause;
                await persistChild((s) => {
                  childAuthority(e, parent);
                  return changeChildView(s, child, (v) => ({
                    ...v,
                    records: (v.records ?? []).map((q) =>
                      q.operation.operationId === item.operation.operationId
                        ? {
                            ...q,
                            status: "failed",
                            error: code,
                            ...(code === "record_changed" &&
                            cause instanceof PilotApiError &&
                            cause.status === 412
                              ? { serverConflict: true }
                              : {}),
                          }
                        : q,
                    ),
                  }));
                }, e);
                continue;
              }
              await persistChild((s) => {
                childAuthority(e, parent);
                return applyChildReceipt(s, child, item.operation, receipt);
              }, e);
              sent = true;
            }
            if (!sent || !foreground.current) break;
            await readChild(e, parent, child, useScoped);
          }
        } catch (cause) {
          if (
            !isCurrent(e) ||
            authenticationRequired(cause) ||
            grantIssues.includes(errorCode(cause)) ||
            (cause instanceof PilotApiError && cause.status === 403)
          )
            throw cause;
          if (isSelected) setError(errorCode(cause));
        }
      }
    })().catch(async (cause) => {
      if (
        !isCurrent(e) ||
        denialGeneration !== sessionDenialGeneration.current ||
        !matchesOrigin(originForSnapshot(parent), current.current.snapshot)
      )
        return;
      if (authenticationRequired(cause)) pauseAuthentication();
      else if (
        grantIssues.includes(errorCode(cause)) ||
        (cause instanceof PilotApiError && cause.status === 403)
      ) {
        // Recheck the authoritative family grant before discarding its cache.
        markReady(false);
        if (scope !== "all") void refreshNow("all", "recovery");
      }
      setError(errorCode(cause));
    });
    const tracked = { epoch: e, task };
    childRound.current = tracked;
    void task.finally(() => {
      if (childRound.current === tracked) childRound.current = null;
    });
    return task;
  }
  function identify(
    e: number,
    reason: IdentityLookupReason,
    expectedAccountId?: string,
    deferConnectionError: () => boolean = () => false,
  ) {
    const expected =
      expectedAccountId ??
      pendingSignInAccount.current ??
      recognizedAccount.current ??
      undefined;
    const accountId = expected ?? who.current?.user.id;
    const denialGeneration = sessionDenialGeneration.current;
    const signal = requests.current.signal;
    const pending = identityInFlight.current;
    if (
      pending &&
      pending.epoch === e &&
      pending.accountId === accountId &&
      pending.denial === denialGeneration &&
      pending.signal === signal
    )
      return pending.result;
    const result = identifyOnce(
      e,
      reason,
      expected,
      denialGeneration,
      deferConnectionError,
    );
    const entry = {
      epoch: e,
      accountId,
      denial: denialGeneration,
      signal,
      result,
    };
    identityInFlight.current = entry;
    const clear = () => {
      if (identityInFlight.current === entry) identityInFlight.current = null;
    };
    void result.then(clear, clear);
    return result;
  }
  async function identifyOnce(
    e: number,
    reason: IdentityLookupReason,
    expected: string | undefined,
    denialGeneration: number,
    deferConnectionError: () => boolean,
  ) {
    let result: PilotIdentity;
    try {
      result = await familyRequest<PilotIdentity>(
        "/v1/me",
        undefined,
        requests.current.signal,
        undefined,
        reason,
      );
      if (denialGeneration !== sessionDenialGeneration.current)
        throw new PilotApiError(
          sessionDenialStatus.current === 401
            ? "sign_in_required"
            : "forbidden",
          sessionDenialStatus.current,
        );
    } catch (cause) {
      check(e);
      if (cause instanceof PilotApiError && cause.status === 410)
        aiIdentityDenied.current = true;
      if (authenticationRequired(cause)) pauseAuthentication();
      else if (!authPaused.current) {
        identityUnavailable.current = true;
        if (cause instanceof PilotApiError && cause.status === 403)
          clearRecognition();
        if (!connectionFailure(cause) || !deferConnectionError())
          setAuthStatus(
            connectionFailure(cause) && recognizedAccount.current
              ? "token_confirmed"
              : "unverified",
          );
        void stopNotificationDelivery().catch(() => {});
      }
      throw cause;
    }
    check(e);
    if (!result?.user?.id || !Array.isArray(result.families)) {
      if (!authPaused.current) setAuthStatus("unverified");
      void stopNotificationDelivery().catch(() => {});
      throw new Error("invalid_response");
    }
    const confirmedAccount = expected ?? recognizedAccount.current;
    if (confirmedAccount && result.user.id !== confirmedAccount)
      return await rejectAccountMismatch(e);
    if (who.current && who.current.user.id !== result.user.id) {
      pauseAuthentication();
      throw new Error("account_mismatch");
    }
    authPaused.current = false;
    recognitionGeneration.current++;
    recognizedAccount.current = result.user.id;
    setTokenRecognized(true);
    identityUnavailable.current = false;
    aiIdentityDenied.current = false;
    setAuthStatus("authenticated");
    if (!who.current || !cacheRestored.current) {
      const stored = await loadPilot(accountKey(result.user.id));
      check(e);
      showState(stored, true);
      cacheRestored.current = true;
    }
    showIdentity(result);
    pendingSignInAccount.current = null;
    setSessionUnresolved(false);
    const cached = current.current.snapshot;
    if (
      result.accountDeletion ||
      (cached?.family.role === "owner" &&
        result.families.some(
          (grant) =>
            grant.id === cached.family.id &&
            grant.membershipId === cached.family.membershipId &&
            grant.role !== "owner",
        ))
    )
      markReady(false);
    const revoked =
      cached &&
      !current.current.transition &&
      !result.families.some(
        (f) =>
          f.id === cached.family.id &&
          f.membershipId === cached.family.membershipId,
      );
    if (revoked || result.accountDeletion)
      void invalidateWatchContext().catch(() => {});
    if (revoked) showState(revokeCache(current.current));
    if (revoked || result.accountDeletion) {
      // Clear before identity/cache writes: a stalled or failed disk write must
      // not leave this family's notifications active after verified removal.
      await stopNotificationDelivery(true).catch(() => {});
      check(e);
    }
    // Save the newly verified grant independently of the SQLite cache. On a
    // subsequent launch it also prevents exposure of an obsolete row whose
    // cleanup failed because the disk was full.
    await auth.saveIdentity(result);
    check(e);
    if (revoked || result.accountDeletion) {
      await persist(revokeCache, e, false, true);
    }
    accountReads.current++;
    return result;
  }
  async function snapshot(
    e: number,
    familyId: string,
    expected?: PilotTransition["activation"],
    known?: FullFamilySnapshot,
  ) {
    const denialGeneration = sessionDenialGeneration.current;
    const userId = who.current?.user.id;
    const assertContext = () => {
      check(e);
      if (denialGeneration !== sessionDenialGeneration.current)
        throw new PilotApiError(
          sessionDenialStatus.current === 401
            ? "sign_in_required"
            : "forbidden",
          sessionDenialStatus.current,
        );
      if (authPaused.current || signedOut.current)
        throw new Error("sign_in_required");
      if (!userId || who.current?.user.id !== userId)
        throw new Error("account_mismatch");
    };
    const usableValidator = () => {
      const value = fullSnapshotValidator.current;
      const s = current.current;
      return !expected &&
        !s.transition &&
        verified.current &&
        !who.current?.accountDeletion &&
        value?.epoch === e &&
        value.denialGeneration === denialGeneration &&
        value.userId === userId &&
        value.snapshot === s.snapshot &&
        value.records === s.records &&
        value.queue === s.queue &&
        value.acknowledgedRevision === s.acknowledgedRevision &&
        isFullSnapshot(s.snapshot) &&
        s.snapshot.family.id === familyId &&
        who.current?.families.some(
          (f) =>
            f.id === familyId &&
            f.membershipId === s.snapshot!.family.membershipId &&
            f.role === s.snapshot!.family.role,
        )
        ? value
        : null;
    };
    const rememberValidator = (etag: string | null, applied: PilotState) => {
      if (
        etag &&
        !expected &&
        !current.current.transition &&
        current.current === applied &&
        userId
      ) {
        fullSnapshotValidator.current = {
          etag,
          epoch: e,
          denialGeneration,
          userId,
          snapshot: applied.snapshot,
          records: applied.records,
          queue: applied.queue,
          acknowledgedRevision: applied.acknowledgedRevision,
        };
      }
    };
    // The change set is only a faster transport for the same complete
    // snapshot. Anything it cannot prove (an older API, an unusable cursor, a
    // count or digest that does not match this phone's copy) falls through to
    // the complete read below; every later check is identical for both.
    const readFamily = async (
      etag: string | null,
    ): Promise<FamilyReadResult<FullFamilySnapshot>> => {
      const base = current.current;
      const cursor = base.changesCursor;
      if (
        !expected &&
        !changesUnsupported.current &&
        !base.transition &&
        isChangesCursor(cursor) &&
        isFullSnapshot(base.snapshot) &&
        base.snapshot.family.id === familyId
      ) {
        try {
          const changes = await familyConditionalRead<FamilyChangeSet>(
            `/v2/families/${familyId}/changes?after=${cursor}`,
            etag,
            requests.current.signal,
          );
          if (changes.status === "not_modified") return changes;
          assertContext();
          const now = current.current;
          const merged =
            now.changesCursor === cursor &&
            !now.transition &&
            isFullSnapshot(now.snapshot) &&
            now.snapshot.family.id === familyId
              ? mergeFamilyChanges(now.snapshot, changes.value)
              : null;
          if (merged)
            return {
              status: "modified",
              value: merged.snapshot,
              etag: changes.etag,
              changesCursor: merged.cursor,
            };
        } catch (cause) {
          if (!(cause instanceof PilotApiError)) throw cause;
          // 404/405: this API predates the route. 422: it refused the cursor.
          if (cause.status === 404 || cause.status === 405)
            changesUnsupported.current = true;
          else if (cause.status !== 422) throw cause;
        }
        assertContext();
      }
      return familyConditionalRead<FullFamilySnapshot>(
        `/v2/families/${familyId}/snapshot`,
        etag,
        requests.current.signal,
      );
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      assertContext();
      const validator = usableValidator();
      const response = await readFamily(validator?.etag ?? null);
      assertContext();
      if (response.status === "not_modified") {
        let refreshed = false;
        if (
          validator &&
          usableValidator() === validator &&
          response.etag === validator.etag
        ) {
          // Nothing changed and this exact state was verified moments ago:
          // the stored verification time is renewed at most once per ordinary
          // refresh interval, not on every faster Today check.
          const verifiedAt = Date.parse(current.current.watchVerifiedAt ?? "");
          if (
            Number.isFinite(verifiedAt) &&
            Math.abs(Date.now() - verifiedAt) < verifiedStampRefreshMs
          ) {
            verifiedSnapshots.current++;
            markReady(true);
            return true;
          }
          await auth.saveCacheOrigin(
            originForSnapshot(current.current.snapshot!),
          );
          assertContext();
          const applied = await persist(
            (s) => {
              if (usableValidator() !== validator) return s;
              refreshed = true;
              return { ...s, watchVerifiedAt: new Date().toISOString() };
            },
            e,
            false,
          );
          assertContext();
          if (refreshed) {
            verifiedSnapshots.current++;
            markReady(true);
            rememberValidator(response.etag, applied);
            return true;
          }
        }
        fullSnapshotValidator.current = null;
        if (attempt === 0) continue;
        throw new Error("invalid_response");
      }
      fullSnapshotValidator.current = null;
      const result = response.value;
      if (
        result.family?.id !== familyId ||
        !result.members?.some(
          (m) =>
            m.id === who.current?.user.id &&
            m.membershipId === result.family.membershipId &&
            m.status === "active",
        )
      )
        throw new Error("invalid_response");
      if (
        expected &&
        (result.family.membershipId !== expected.membershipId ||
          (expected.historyId && result.historyId !== expected.historyId))
      )
        throw new Error("membership_changed");
      const checked = validateFullSnapshot(result);
      if (known && !matchesOrigin(originForSnapshot(known), checked)) {
        markReady(false);
        void invalidateWatchContext().catch(() => {});
        await stopNotificationDelivery(true);
        assertContext();
        await auth.saveCacheOrigin(originForSnapshot(checked));
        assertContext();
        await persist(revokeCache, e, false);
        throw new Error(
          checked.family.membershipId === known.family.membershipId
            ? "history_changed"
            : "membership_changed",
        );
      }
      const previous = current.current.snapshot;
      if (previous?.family.role === "owner" && checked.family.role !== "owner")
        markReady(false);
      if (previous && !matchesOrigin(originForSnapshot(previous), result)) {
        void invalidateWatchContext().catch(() => {});
        markReady(false);
        await stopNotificationDelivery(true);
        assertContext();
      }
      // Once the server has disproved the old grant/history, a local disk error
      // must not make that old family or obsolete admin permissions return.
      if (
        who.current?.families.some(
          (grant) =>
            grant.id === checked.family.id &&
            grant.membershipId === checked.family.membershipId &&
            grant.role !== checked.family.role,
        )
      ) {
        const checkedIdentity = {
          ...who.current,
          families: who.current.families.map((grant) =>
            grant.id === checked.family.id &&
            grant.membershipId === checked.family.membershipId
              ? { ...grant, role: checked.family.role }
              : grant,
          ),
        };
        showIdentity(checkedIdentity);
        await auth.saveIdentity(checkedIdentity);
        assertContext();
      }
      await auth.saveCacheOrigin(originForSnapshot(checked));
      assertContext();
      let changed = false;
      const applied = await persist(
        (s) => {
          assertContext();
          const next = applyFullSnapshot(s, checked);
          changed = next !== s;
          return changed
            ? {
                ...next,
                watchVerifiedAt: new Date().toISOString(),
                // Advance only together with the snapshot it describes.
                changesCursor: response.changesCursor ?? undefined,
              }
            : s;
        },
        e,
        false,
      );
      assertContext();
      // An older projection cannot prove freshness after a newer write receipt.
      if (!changed) return false;
      verifiedSnapshots.current++;
      markReady(true);
      rememberValidator(response.etag, applied);
      if (
        previous &&
        (previous.historyId !== result.historyId ||
          previous.family.membershipId !== result.family.membershipId)
      )
        setNotice("sharing_context_changed");
      return true;
    }
    return false;
  }
  async function refreshMembership(e: number, confirmed?: PilotIdentity) {
    const me = confirmed ?? (await identify(e, "lifecycle"));
    const f = me.families[0];
    if (me.accountDeletion || !f) {
      await stopNotificationDelivery(true);
      check(e);
      await persist(revokeCache, e, false);
      markReady(true);
    } else {
      await snapshot(e, f.id);
    }
    return me;
  }
  async function sleepFeedSnapshot(
    e: number,
    familyId: string,
    unconditional = false,
  ) {
    const denialGeneration = sessionDenialGeneration.current;
    const userId = who.current?.user.id;
    const assertContext = () => {
      check(e);
      if (denialGeneration !== sessionDenialGeneration.current)
        throw new PilotApiError(
          sessionDenialStatus.current === 401
            ? "sign_in_required"
            : "forbidden",
          sessionDenialStatus.current,
        );
      if (authPaused.current) throw new Error("sign_in_required");
      if (!userId || who.current?.user.id !== userId)
        throw new Error("account_mismatch");
      const previous = current.current.snapshot;
      if (
        !verified.current ||
        !isFullSnapshot(previous) ||
        current.current.transition
      )
        throw new Error("refresh_required");
      if (previous.family.id !== familyId)
        throw new Error("membership_changed");
      return previous;
    };
    const usableValidator = () => {
      const value = sleepFeedValidator.current;
      return !unconditional &&
        value?.epoch === e &&
        value.denialGeneration === denialGeneration &&
        value.userId === userId &&
        value.snapshot === current.current.snapshot &&
        value.records === current.current.records &&
        value.queue === current.current.queue
        ? value
        : null;
    };
    // A local save can invalidate a validator while HTTP is in flight. Retry
    // once without it rather than treating that stale304 as current data.
    for (let attempt = 0; attempt < 2; attempt++) {
      assertContext();
      const validator = usableValidator();
      const response = await familyConditionalRead<SleepFeedSnapshot>(
        `/v2/families/${familyId}/sleep-feed-snapshot`,
        validator?.etag ?? null,
        requests.current.signal,
      );
      const previous = assertContext();
      if (response.status === "not_modified") {
        if (
          validator &&
          usableValidator() === validator &&
          response.etag === validator.etag
        )
          return true;
        sleepFeedValidator.current = null;
        unconditional = true;
        if (attempt === 0) continue;
        throw new Error("invalid_response");
      }
      sleepFeedValidator.current = null;
      const result = response.value;
      if (
        !result ||
        typeof result !== "object" ||
        result.familyId !== familyId ||
        result.userId !== userId
      )
        throw new Error("invalid_response");
      if (
        result.membershipId !== previous.family.membershipId ||
        result.historyId !== previous.historyId ||
        result.role !== previous.family.role
      ) {
        markReady(false);
        if (
          result.membershipId !== previous.family.membershipId ||
          result.historyId !== previous.historyId
        ) {
          await stopNotificationDelivery(true);
          check(e);
          await persist(revokeCache, e, false);
        }
        throw new Error("membership_changed");
      }
      let applied: PilotState | undefined;
      let changed = false;
      const started = Date.now();
      try {
        applied = await persist(
          (s) => {
            const next = applySleepFeedSnapshot(s, result);
            changed = next !== s;
            return next;
          },
          e,
          false,
        );
      } finally {
        reportSyncTiming("sleep-feed", "persist", started);
      }
      assertContext();
      if (response.etag && changed && current.current === applied) {
        sleepFeedValidator.current = {
          etag: response.etag,
          epoch: e,
          denialGeneration,
          userId,
          snapshot: current.current.snapshot,
          records: current.current.records,
          queue: current.current.queue,
        };
      }
      // Never mark the complete cache, Watch authority or AI setup refreshed.
      return changed;
    }
    return false;
  }
  function savedFamilySeed(body: Record<string, unknown>): OwnerFamilySeed {
    const others = body.additionalSeeds as
      | { localChildId: string; seed: OwnerSeedDraft; archived?: boolean }[]
      | undefined;
    if (!body.primarySeed || !Array.isArray(others) || others.length === 0)
      throw new Error("owner_source_changed");
    return {
      first: body.primarySeed as OwnerSeedDraft,
      others: others.map((child) => ({
        localChildId: child.localChildId,
        archived: child.archived === true,
        seed: child.seed,
      })),
    };
  }

  // Before a family is created or joined, compare the request that would be
  // sent with what this device holds right now. Creating uploads every child
  // profile, so the set of children, which of them are hidden, and each
  // reviewed byte must be unchanged. Joining uploads nothing and still requires
  // a single original profile.
  async function requireActivationSources(
    kind: PilotTransition["kind"],
    path: string,
    body: Record<string, unknown>,
  ) {
    if (
      kind !== "create" ||
      (path !== "/v2/families" && path !== "/v3/families")
    ) {
      await ensureLegacyFamilyActivationSupported();
      return;
    }
    const sources = await loadOwnerSeedSources();
    if (path === "/v2/families") {
      // The single-child route is used only when one profile exists here.
      if (sources.others.length)
        throw new Error("multi_child_family_unsupported");
      const seed = body.seed as OwnerSeedDraft;
      const latest = {
        ...seed,
        source: sources.first.state,
        ...(seed.extrasSchemaVersion === 1
          ? { extraRecords: sources.first.extras }
          : {}),
      };
      if (serializeOwnerSeed(latest) !== serializeOwnerSeed(seed))
        throw new Error("owner_source_changed");
      return;
    }
    const saved = savedFamilySeed(body);
    const latest: OwnerFamilySeed = {
      first: {
        ...saved.first,
        source: sources.first.state,
        extraRecords: sources.first.extras,
      },
      others: sources.others.map((child) => ({
        localChildId:
          child.childId === personalPrimaryChildId
            ? ORIGINAL_LOCAL_CHILD_ID
            : child.childId,
        archived: child.archived,
        seed: prepareChildSeed(child.state, child.extras),
      })),
    };
    if (!sameOwnerFamilySeed(latest, saved))
      throw new Error("owner_source_changed");
  }

  async function resumeTransition(e: number, beforeMutation?: PilotIdentity) {
    requireAuthentication();
    const intent = current.current.transition;
    if (!intent) return;
    await stopNotificationDelivery();
    check(e);
    if (intent.userId !== who.current?.user.id)
      throw new Error("account_mismatch");
    if (intent.phase === "pending") {
      if (["create", "join"].includes(intent.kind)) {
        setPersonalStorageBlocked(true);
        await drainReminderWrites();
        await drainPersonalStorageWrites();
        if (!intent.dispatched) {
          try {
            await requireActivationSources(
              intent.kind,
              intent.path,
              intent.body,
            );
          } catch (cause) {
            // No request was sent: release the intent so the user can repair
            // unreadable source data and explicitly review it again.
            await persist((s) => ({ ...s, transition: null }), e, false, true);
            throw cause;
          }
        }
        if (!intent.dispatched)
          await persist(
            (s) => ({ ...s, transition: { ...intent, dispatched: true } }),
            e,
          );
      }
      if (intent.origin) {
        const me = beforeMutation ?? (await identify(e, "lifecycle"));
        const grant = me.families.find(
          (f) =>
            f.id === intent.origin!.familyId &&
            f.membershipId === intent.origin!.membershipId,
        );
        // A lost departure response can be retried while no family is active.
        // Never apply an old command to a replacement membership (even when it
        // happens to be a new grant in the same family).
        const departedWithoutReplacement =
          !me.families.length && ["leave", "close"].includes(intent.kind);
        if (grant) await snapshot(e, grant.id);
        if (
          (!grant || !matchesOrigin(intent.origin, current.current.snapshot)) &&
          !departedWithoutReplacement
        ) {
          await persist(
            (s) => ({
              ...revokeCache(s),
              transition: {
                ...intent,
                phase: "rejected",
                error: "membership_changed",
              },
            }),
            e,
            false,
          );
          await refreshMembership(e, me);
          await persist((s) => ({ ...s, transition: null }), e, false);
          throw new Error("membership_changed");
        }
      }
      let receipt: DeletionReceipt | null = null;
      if (intent.kind === "delete-account") {
        receipt = await loadDeletionReceipt();
        if (
          !receipt ||
          receipt.deletionId !== intent.operationId ||
          receipt.apiUrl !== familyConfig?.apiUrl
        ) {
          receipt = {
            apiUrl: familyConfig!.apiUrl,
            deletionId: intent.operationId,
            receiptSecret: (randomUUID() + randomUUID()).replaceAll("-", ""),
            status: "pending",
            requestedAt: new Date().toISOString(),
          };
          await saveDeletionReceipt(receipt);
        }
        check(e);
        setDeletionStatus({
          deletionId: receipt.deletionId,
          status: receipt.status,
          requestedAt: receipt.requestedAt,
        });
      }
      try {
        const response = await familyRequest<AccountDeletion>(
          intent.path,
          {
            ...intent.body,
            operationId: intent.operationId,
            ...(intent.origin
              ? {
                  membershipId: intent.origin.membershipId,
                  historyId: intent.origin.historyId,
                }
              : {}),
            ...(receipt ? { receiptSecret: receipt.receiptSecret } : {}),
          },
          requests.current.signal,
        );
        check(e);
        if (receipt) {
          if (
            response.deletionId !== receipt.deletionId ||
            !response.requestedAt ||
            !["pending", "awaiting_identity_deletion", "completed"].includes(
              response.status,
            )
          )
            throw new Error("invalid_response");
          await saveDeletionReceipt({
            ...receipt,
            status: response.status,
            requestedAt: response.requestedAt,
          });
          check(e);
          setDeletionStatus(response);
        }
        let activation: PilotTransition["activation"];
        if (intent.path === "/v2/families") {
          const activated = response as unknown as FamilyActivation;
          validateFullSnapshot(activated.snapshot);
          const digest = await digestStringAsync(
            CryptoDigestAlgorithm.SHA256,
            serializeOwnerSeed(intent.body.seed as OwnerSeedDraft),
          );
          if (
            activated.operationId !== intent.operationId ||
            activated.snapshot.family.id !== activated.familyId ||
            activated.snapshot.family.membershipId !== activated.membershipId ||
            activated.snapshot.historyId !== activated.historyId ||
            activated.seedDigest?.toLowerCase() !== digest.toLowerCase()
          )
            throw new Error("invalid_response");
          activation = {
            familyId: activated.familyId,
            membershipId: activated.membershipId,
            historyId: activated.historyId,
            ...((intent.body.seed as OwnerSeedDraft).extrasSchemaVersion === 1
              ? { extrasSchemaVersion: 1 as const }
              : {}),
          };
        } else if (intent.path === "/v3/families") {
          const created = response as unknown as MultiChildFamilyActivation;
          const activated = created?.primary;
          const saved = savedFamilySeed(intent.body);
          if (!activated || !Array.isArray(created.additionalChildren))
            throw new Error("invalid_response");
          validateFullSnapshot(activated.snapshot);
          const sha256 = (text: string) =>
            digestStringAsync(CryptoDigestAlgorithm.SHA256, text);
          if (
            activated.operationId !== intent.operationId ||
            activated.snapshot.family.id !== activated.familyId ||
            activated.snapshot.family.membershipId !== activated.membershipId ||
            activated.snapshot.historyId !== activated.historyId ||
            activated.seedDigest?.toLowerCase() !==
              (await sha256(serializeOwnerSeed(saved.first))).toLowerCase() ||
            created.additionalChildren.length !== saved.others.length
          )
            throw new Error("invalid_response");
          // Every reviewed sibling must be acknowledged exactly once, under its
          // own new identity and with the digest of the bytes that were sent.
          const assigned = new Set<string>();
          for (const child of saved.others) {
            const receipt = created.additionalChildren.find(
              (item) =>
                typeof item?.localChildId === "string" &&
                item.localChildId.toLowerCase() ===
                  child.localChildId.toLowerCase(),
            );
            const childId = receipt?.childId?.toLowerCase();
            if (
              !receipt ||
              !childId ||
              !isSleepStartId(receipt.childId) ||
              childId === activated.familyId.toLowerCase() ||
              assigned.has(childId) ||
              receipt.seedDigest?.toLowerCase() !==
                (await sha256(serializeChildSeed(child.seed))).toLowerCase()
            )
              throw new Error("invalid_response");
            assigned.add(childId);
          }
          activation = {
            familyId: activated.familyId,
            membershipId: activated.membershipId,
            historyId: activated.historyId,
            extrasSchemaVersion: 1 as const,
          };
        } else if (intent.kind === "join") {
          const joined = response as unknown as FamilySummary;
          if (
            !joined.id ||
            !joined.membershipId ||
            joined.id !== intent.familyId
          )
            throw new Error("invalid_response");
          activation = {
            familyId: joined.id,
            membershipId: joined.membershipId,
            ...(intent.body.requiredExtrasSchemaVersion === 1
              ? { extrasSchemaVersion: 1 as const }
              : {}),
          };
        }
        await persist(
          (s) => ({
            ...(["leave", "close", "delete-account"].includes(intent.kind)
              ? revokeCache(s)
              : s),
            transition: {
              ...intent,
              dispatched: true,
              phase: "committed",
              ...(activation ? { activation, body: {} } : {}),
            },
          }),
          e,
          false,
        );
      } catch (cause) {
        check(e);
        if (
          retryable(cause) ||
          authenticationRequired(cause) ||
          ["sign_in_required", "unauthorized", "local_save_failed"].includes(
            errorCode(cause),
          )
        )
          throw cause;
        if (receipt) {
          await clearDeletionReceipt();
          setDeletionStatus(null);
        }
        await persist(
          (s) => ({
            ...s,
            transition: {
              ...intent,
              phase: "rejected",
              error: errorCode(cause),
            },
          }),
          e,
          false,
        );
      }
    }
    // A response is not a replacement dataset. Keep the workspace frozen until
    // verified membership and its full snapshot are durably refreshed.
    const committed = current.current.transition;
    // If the command had already finished before this sync began, discovery
    // in this round is also a post-command read. A new mutation needs a new one.
    const afterMutation =
      intent.phase === "pending" ? undefined : beforeMutation;
    if (
      committed?.phase === "committed" &&
      ["leave", "close", "delete-account"].includes(committed.kind)
    ) {
      await stopNotificationDelivery(true);
      check(e);
    }
    if (
      committed?.phase === "committed" &&
      ["create", "join"].includes(committed.kind)
    ) {
      const expected = committed.activation;
      if (!expected) throw new Error("membership_changed");
      const me = afterMutation ?? (await identify(e, "lifecycle"));
      const grant = me.families.find(
        (f) =>
          f.id === expected.familyId &&
          f.membershipId === expected.membershipId,
      );
      if (!grant || me.accountDeletion) {
        // The server has disproved this activation's grant. Another membership
        // must never supply its replacement data or authorize personal cleanup.
        markReady(false);
        await persist(() => emptyPilotState(), e);
        markReady(true);
        setNotice("membership_revoked");
        return;
      }
      try {
        await snapshot(e, grant.id, expected);
      } catch (cause) {
        if (
          cause instanceof PilotApiError &&
          !retryable(cause) &&
          errorCode(cause) === "family_schema_unsupported"
        ) {
          // Older clients could commit a join to a legacy family. Verified
          // schema rejection ends local activation without erasing personal
          // records or leaving the family; explicit sign-out remains available.
          markReady(false);
          await persist(() => emptyPilotState(), e);
        }
        throw cause;
      }
    } else await refreshMembership(e, afterMutation);
    const failure = current.current.transition?.error;
    if (!failure && ["create", "join"].includes(intent.kind)) {
      // A journal survives a crash between server commit and local replacement.
      // Retrying repeats this idempotent cleanup before exposing the family.
      const expected = current.current.transition?.activation;
      const actual = current.current.snapshot;
      if (
        !expected ||
        !isFullSnapshot(actual) ||
        actual.family.id !== expected.familyId ||
        actual.family.membershipId !== expected.membershipId ||
        (expected.historyId && actual.historyId !== expected.historyId)
      )
        throw new Error("membership_changed");
      if (!expected.historyId)
        await persist(
          (s) => ({
            ...s,
            transition: {
              ...s.transition!,
              activation: { ...expected, historyId: actual.historyId },
            },
          }),
          e,
          false,
        );
      if (
        expected.extrasSchemaVersion === 1 &&
        actual.extrasSchemaVersion !== 1
      )
        throw new Error("extras_sharing_unavailable");
      // A created family's reviewed seed covered every child on this device.
      await clearPersonalForFamilyActivation(
        intent.kind === "create" &&
          (intent.path === "/v2/families" || intent.path === "/v3/families"),
      );
      check(e);
      setActivationSerial((value) => value + 1);
    }
    await persist((s) => ({ ...s, transition: null }), e, false, true);
    if (failure) throw new Error(failure);
  }
  function knownFamily() {
    const cached = current.current.snapshot;
    return verified.current &&
      !identityUnavailable.current &&
      !aiIdentityDenied.current &&
      !current.current.transition &&
      isFullSnapshot(cached) &&
      who.current &&
      !who.current.accountDeletion &&
      who.current.families.some(
        (f) =>
          f.id === cached.family.id &&
          f.membershipId === cached.family.membershipId &&
          f.role === cached.family.role,
      )
      ? cached
      : null;
  }
  function invitationInterval() {
    return sharingScreen.current ? familyRefreshMs : idleInvitationRefreshMs;
  }
  function freshNoFamily(e: number) {
    const last = noFamilyCheck.current;
    if (
      !last ||
      last.epoch !== e ||
      last.identity !== who.current ||
      !verified.current ||
      identityUnavailable.current ||
      aiIdentityDenied.current ||
      current.current.transition ||
      current.current.snapshot ||
      recognizedAccount.current !== last.identity.user.id
    )
      return false;
    const elapsed = Date.now() - last.at;
    return elapsed >= 0 && elapsed < invitationInterval();
  }
  async function runSync(
    scope: SyncScope,
    reason: IdentityLookupReason,
    preflight?: PilotIdentity,
  ) {
    if (
      !configured ||
      webUnsupported ||
      (!foreground.current && backgroundReads.current === 0) ||
      authenticating.current ||
      lifecycleActive.current ||
      signedOut.current ||
      authPaused.current
    )
      return;
    const e = epoch.current;
    if (scope !== "all" && freshNoFamily(e)) return;
    const background = backgroundGeneration.current;
    const reconnecting = reconnectRetry.current;
    const denial = sessionDenialGeneration.current;
    let readingKnownFamily = false;
    reconnectRetry.current = false;
    // A suspended request can time out just as iOS restores the app. Give
    // automatic reconnection one fresh attempt before showing a network error;
    // explicit actions and all authorization/data errors keep their normal path.
    const deferConnectionError = () =>
      !commands.current &&
      !lifecycleActive.current &&
      !authenticating.current &&
      !authPaused.current &&
      !signedOut.current &&
      !requests.current.signal.aborted &&
      (!foreground.current ||
        background !== backgroundGeneration.current ||
        reconnecting);
    setSyncing(true);
    try {
      // Cold restore can render saved data immediately. Before using its family
      // ID for online work, match the live token to the account that owns it.
      if (
        (reason === "startup" || reason === "foreground") &&
        knownFamily() &&
        !recognizedAccount.current
      ) {
        await recognitionInFlight.current?.result;
        check(e);
        if (denial !== sessionDenialGeneration.current) return;
      }
      const known =
        scope !== "all" && recognizedAccount.current === who.current?.user.id
          ? knownFamily()
          : null;
      const me = known
        ? who.current!
        : preflight && preflight === who.current
          ? preflight
          : await identify(
              e,
              current.current.transition ? "lifecycle" : reason,
              undefined,
              deferConnectionError,
            );
      if (
        !isCurrent(e) ||
        denial !== sessionDenialGeneration.current ||
        authPaused.current
      )
        return;
      if (current.current.transition) {
        if (scope === "sleep-feed") return;
        await resumeTransition(e, me);
        successfulSync.current++;
        failures.current = 0;
        nextRefresh.current = Date.now() + familyRefreshMs;
        syncConnectionError.current = null;
        setError(null);
        return;
      }
      const f = me.families[0];
      if (!f || me.accountDeletion) {
        await stopNotificationDelivery(true);
        check(e);
        if (
          current.current.snapshot ||
          current.current.draft ||
          current.current.queue.length ||
          current.current.records?.length
        ) {
          await persist(revokeCache, e, false);
          setNotice("membership_revoked");
        }
        if (denial !== sessionDenialGeneration.current || authPaused.current)
          return;
        failures.current = 0;
        const at = Date.now();
        noFamilyCheck.current = !me.accountDeletion
          ? { epoch: e, identity: me, at }
          : null;
        nextRefresh.current =
          at + (me.accountDeletion ? familyRefreshMs : invitationInterval());
        syncConnectionError.current = null;
        markReady(true);
        successfulSync.current++;
        // Identity-only refresh cannot resolve a failed local write. Successful
        // authentication still clears obsolete login and connectivity errors.
        setError((previous) =>
          previous === "local_save_failed" ? previous : null,
        );
        return;
      }
      // Refresh grants/history before sending offline work, not merely after it.
      noFamilyCheck.current = null;
      if (
        scope === "sleep-feed" &&
        (!verified.current || !isFullSnapshot(current.current.snapshot))
      )
        return;
      readingKnownFamily = !!known && scope === "family";
      const read =
        scope === "sleep-feed"
          ? await sleepFeedSnapshot(e, f.id)
          : await snapshot(e, f.id, undefined, known ?? undefined);
      if (!read) return;
      check(e);
      if (
        denial !== sessionDenialGeneration.current ||
        authPaused.current ||
        signedOut.current
      )
        return;
      if (
        known &&
        scope === "family" &&
        recognizedAccount.current === me.user.id
      ) {
        // A live, complete, grant-bound read also confirms account access.
        // Token recognition, a local cache and sleep/feed-only reads cannot.
        setAuthStatus("authenticated");
      }
      const dispatchDenialGeneration = sessionDenialGeneration.current;
      const assertDispatch = () => {
        check(e);
        if (dispatchDenialGeneration !== sessionDenialGeneration.current)
          throw new PilotApiError(
            sessionDenialStatus.current === 401
              ? "sign_in_required"
              : "forbidden",
            sessionDenialStatus.current,
          );
        if (authPaused.current || signedOut.current)
          throw new Error("sign_in_required");
        if (!verified.current || current.current.transition)
          throw new Error("refresh_required");
      };
      const attempted = new Set<string>();
      // Reconciliation can promote a queued timer stop or expose a save made
      // during HTTP. Reuse that authoritative read instead of another preflight.
      // Bound the drain and never retry an operation inside this round.
      for (let pass = 0; pass < 3; pass++) {
        let mutationAttempted = false;
        for (const queued of recordsForSend(durable.current, current.current)) {
          if (attempted.has(queued.operation.operationId)) continue;
          if (
            scope === "sleep-feed" &&
            !isSleepFeedOperation(current.current, queued.operation)
          )
            continue;
          check(e);
          if (!foreground.current) break;
          const item = recordsForSend(durable.current, current.current).find(
            (q) => q.operation.operationId === queued.operation.operationId,
          );
          if (!item) continue;
          assertDispatch();
          attempted.add(item.operation.operationId);
          try {
            mutationAttempted = true;
            const receipt = await familyRequest<FeedReceipt>(
              `/v2/families/${f.id}/record-operations`,
              item.operation,
              requests.current.signal,
            );
            await persist(
              (s) =>
                acceptRecordReceipt(s, item.operation.operationId, receipt),
              e,
            );
          } catch (cause) {
            check(e);
            const code = errorCode(cause);
            if (
              retryable(cause) ||
              authenticationRequired(cause) ||
              [
                "sign_in_required",
                "unauthorized",
                "membership_revoked",
                "membership_changed",
                "history_changed",
                "forbidden",
              ].includes(code)
            )
              throw cause;
            await persist(
              (s) => ({
                ...s,
                records: (s.records ?? []).map((q) =>
                  q.operation.operationId === item.operation.operationId
                    ? {
                        ...q,
                        status: "failed",
                        error: code,
                        ...(code === "record_changed" &&
                        cause instanceof PilotApiError &&
                        cause.status === 412
                          ? { serverConflict: true }
                          : {}),
                      }
                    : q,
                ),
              }),
              e,
            );
            setNotice("change_not_shared");
          }
        }
        const work =
          scope === "sleep-feed"
            ? []
            : pendingForSend(durable.current, current.current);
        for (const q of work) {
          if (attempted.has(q.operation.operationId)) continue;
          check(e);
          if (!foreground.current) break;
          const op = pendingForSend(durable.current, current.current).find(
            (x) =>
              x.operation.operationId === q.operation.operationId &&
              x.status === "pending",
          )?.operation;
          if (!op) continue;
          assertDispatch();
          attempted.add(op.operationId);
          try {
            mutationAttempted = true;
            const receipt = await familyRequest<FeedReceipt>(
              `/v1/families/${f.id}/feed-operations`,
              op,
              requests.current.signal,
            );
            check(e);
            await persist((s) => acceptReceipt(s, op.operationId, receipt), e);
          } catch (cause) {
            check(e);
            const code = errorCode(cause);
            if (
              code === "sign_in_required" ||
              code === "unauthorized" ||
              (cause instanceof PilotApiError && cause.status === 401)
            )
              throw new Error("sign_in_required");
            if (retryable(cause)) throw cause;
            await persist((s) => rejectOperation(s, op.operationId, code), e);
            setNotice("change_not_shared");
            if (
              [
                "forbidden",
                "membership_revoked",
                "pilot_not_admitted",
                "identity_not_supported",
              ].includes(code)
            ) {
              await stopNotificationDelivery(true).catch(() => {});
              check(e);
              await persist(revokeCache, e, false);
              throw cause;
            }
            if (code === "history_changed" || code === "membership_changed")
              break;
            // Independent records continue even if one edit was rejected.
          }
        }
        // An idle refresh already has authoritative data. Read again only after
        // a write attempt, including conflicts, to reconcile receipts/winners.
        if (mutationAttempted) {
          const refreshed =
            scope === "sleep-feed"
              ? await sleepFeedSnapshot(e, f.id, true)
              : await snapshot(e, f.id, undefined, known ?? undefined);
          if (!refreshed) return;
        } else break;
      }
      successfulSync.current++;
      failures.current = 0;
      lastFamilyRead.current = Date.now();
      if (scope !== "sleep-feed") setLastSyncedAt(lastFamilyRead.current);
      // The fresh snapshot can materialize a timer stop that was waiting for
      // its original create/update receipt. Any work beyond this round's bound
      // stays durable and is eligible for the next foreground round.
      nextRefresh.current =
        Date.now() +
        (recordsForSend(durable.current, current.current).length
          ? 0
          : familyRefreshMs);
      syncConnectionError.current = null;
      setError(null);
      void syncChildViews(e, scope);
    } catch (cause) {
      if (!isCurrent(e)) return;
      // A late response cannot change a newer session decision. A confirmed
      // forbidden error from the read/write guard still needs cache cleanup.
      if (
        denial !== sessionDenialGeneration.current &&
        !(
          sessionDenialStatus.current === 403 &&
          cause instanceof PilotApiError &&
          cause.status === 403 &&
          cause.code === "forbidden"
        )
      )
        return;
      if (cause instanceof PilotApiError && cause.status === 403) {
        clearRecognition();
        markReady(false);
        setAuthStatus("unverified");
      }
      if (connectionFailure(cause) && deferConnectionError()) {
        nextRefresh.current = 0;
        return "reconnect";
      }
      const code = authenticationRequired(cause)
        ? "sign_in_required"
        : errorCode(cause);
      if (code === "account_deleted") {
        identityUnavailable.current = true;
        aiIdentityDenied.current = true;
        setAuthStatus("unverified");
      }
      if (
        [
          "sign_in_required",
          "unauthorized",
          "invalid_response",
          "full_sharing_unavailable",
          "family_schema_unsupported",
          "membership_changed",
          "history_changed",
          "identity_not_supported",
          "account_deleted",
        ].includes(code)
      )
        markReady(false);
      if (authenticationRequired(cause)) pauseAuthentication();
      if (
        [
          "forbidden",
          "membership_revoked",
          "pilot_not_admitted",
          "identity_not_supported",
          "account_deleted",
        ].includes(code) &&
        who.current
      ) {
        markReady(false);
        await stopNotificationDelivery(true).catch(() => {});
        if (!isCurrent(e)) return;
        const denied = { ...who.current, families: [], pendingInvitations: [] };
        showIdentity(denied);
        await auth.saveIdentity(denied).catch(() => {});
        await persist(revokeCache, e, false).catch(() => {});
      }
      failures.current = Math.min(5, failures.current + 1);
      lastFamilyRead.current = 0;
      nextRefresh.current =
        Date.now() + Math.min(300000, 15000 * 2 ** failures.current);
      syncConnectionError.current =
        connectionFailure(cause) && !commands.current ? code : null;
      setError(code);
      if (
        readingKnownFamily &&
        [
          "membership_revoked",
          "membership_changed",
          "history_changed",
        ].includes(code)
      )
        return "rediscover";
    } finally {
      if (isCurrent(e)) setSyncing(false);
    }
  }
  function sync(
    scope: SyncScope,
    reason: IdentityLookupReason,
    preflight?: PilotIdentity,
  ): Promise<void> {
    if (syncLock.current) return syncLock.current;
    syncScope.current = scope;
    const e = epoch.current;
    const promise = (async () => {
      let outcome = await runSync(scope, reason, preflight);
      while (outcome === "reconnect" && isCurrent(e) && foreground.current) {
        // Reuse this lock: never overlap requests or send queued work before
        // the new membership/snapshot check. A fresh failure uses normal backoff.
        reconnectRetry.current = false;
        outcome = await runSync(scope, reason);
      }
      if (outcome === "rediscover" && isCurrent(e) && foreground.current) {
        // The old grant cannot send any more work. Discover once under the
        // same sync lock, including a possible replacement family or history.
        outcome = await runSync("all", "recovery");
      }
      if (isCurrent(e)) {
        backgroundRetryPending.current = outcome === "reconnect";
        reconnectRetry.current = false;
      }
    })();
    syncLock.current = promise;
    void promise.finally(() => {
      if (syncLock.current === promise) syncLock.current = null;
    });
    return promise;
  }
  // The same verified read as a foreground refresh, so the cache, Today, the
  // widget and the Watch update through the one application path. A cold
  // background launch first waits for the saved family to be restored.
  backgroundRefresh.current = async () => {
    if (!configured || webUnsupported || signedOut.current) return "none";
    for (let wait = 0; wait < 40 && restoring.current; wait++)
      await new Promise((resolve) => setTimeout(resolve, 200));
    if (
      !availableSession.current ||
      !who.current ||
      !isFullSnapshot(current.current.snapshot) ||
      signedOut.current ||
      authPaused.current ||
      lifecycleActive.current ||
      current.current.transition
    )
      return "none";
    const e = epoch.current;
    const before = verifiedSnapshots.current;
    backgroundReads.current++;
    try {
      await refreshNow("family", "recovery");
    } finally {
      backgroundReads.current--;
    }
    // A failed read is not reported as an error in the background; the next
    // foreground refresh retries it as usual.
    if (!isCurrent(e) || verifiedSnapshots.current <= before) return "none";
    const at = Date.now();
    setLastBackgroundRefreshAt(at);
    await saveLastBackgroundRefresh(at);
    return "new";
  };
  async function refreshNow(
    scope: SyncScope = "family",
    reason: IdentityLookupReason = "recovery",
  ) {
    const started = Date.now();
    try {
      const e = epoch.current;
      // Several callers can wake behind a scoped read. Recheck any pass
      // another caller started before deciding our requested scope is covered.
      while (syncLock.current) {
        const completedBeforeWait = successfulSync.current;
        const denialBeforeWait = sessionDenialGeneration.current;
        const accountReadsBeforeWait = accountReads.current;
        const existingScope = syncScope.current;
        const waiting = Date.now();
        try {
          await syncLock.current;
        } finally {
          reportSyncTiming(scope, "lock_wait", waiting);
        }
        if (
          !isCurrent(e) ||
          denialBeforeWait !== sessionDenialGeneration.current
        )
          return;
        // A save made during an earlier sync may already have been sent and
        // reconciled. Only start another round for work it did not complete.
        const s = current.current;
        if (
          successfulSync.current > completedBeforeWait &&
          (scope === "sleep-feed" || existingScope !== "sleep-feed") &&
          (scope !== "all" ||
            existingScope === "all" ||
            accountReads.current > accountReadsBeforeWait) &&
          !s.transition &&
          !s.records?.some(
            (q) =>
              q.status !== "failed" &&
              (scope !== "sleep-feed" || isSleepFeedOperation(s, q.operation)),
          ) &&
          (scope === "sleep-feed" ||
            !s.queue.some((q) => q.status !== "failed")) &&
          !identityUnavailable.current &&
          !authPaused.current &&
          (!s.snapshot || verified.current)
        )
          return;
      }
      return await sync(scope, reason);
    } finally {
      reportSyncTiming(scope, "total", started);
    }
  }
  async function downloadSnapshotForBackup(): Promise<FullFamilySnapshot> {
    const e = epoch.current;
    check(e);
    requireAuthentication();
    if (!verified.current) throw new Error("refresh_required");
    const f = family();
    const before = current.current.snapshot;
    if (!isFullSnapshot(before) || !who.current)
      throw new Error("refresh_required");
    const origin = originForSnapshot(before);
    if (origin.userId !== who.current.user.id)
      throw new Error("membership_changed");
    // Fetch from the authorized server rather than exporting the optimistic
    // projection or the device cache. Do not disturb queued local changes.
    let result: FullFamilySnapshot;
    try {
      result = await familyRequest<FullFamilySnapshot>(
        `/v2/families/${f.id}/snapshot`,
        undefined,
        requests.current.signal,
      );
    } catch (cause) {
      if (isCurrent(e) && authenticationRequired(cause)) pauseAuthentication();
      else if (
        isCurrent(e) &&
        cause instanceof PilotApiError &&
        cause.status === 403
      ) {
        clearRecognition();
        markReady(false);
        setAuthStatus("unverified");
        setError(errorCode(cause));
      }
      throw cause;
    }
    check(e);
    requireAuthentication();
    if (
      !verified.current ||
      !matchesOrigin(origin, current.current.snapshot) ||
      !Array.isArray(result.members) ||
      !matchesOrigin(origin, result) ||
      who.current?.user.id !== origin.userId ||
      !result.members?.some(
        (member) =>
          member.id === origin.userId &&
          member.membershipId === origin.membershipId &&
          member.status === "active",
      )
    )
      throw new Error("membership_changed");
    return validateFullSnapshot(result);
  }
  async function refreshActiveTimer(type: "sleep" | "feed") {
    const e = epoch.current;
    if (scopedChild) {
      const before = displaySnapshot();
      await childRound.current?.task;
      await syncChildViews(e, "sleep-feed");
      const after = displaySnapshot();
      const childView =
        current.current.childWorkspace?.views[childKey(scopedChild)];
      const active =
        childView &&
        projectedFullState(childView)?.entries.find((entry) =>
          type === "sleep"
            ? entry.type === "sleep" && !entry.end
            : entry.feedRunning,
        );
      return { refreshed: before !== after, activeId: active?.id ?? null };
    }
    const before = verifiedSnapshots.current;
    const previous = current.current.snapshot;
    if (!previous || !who.current || current.current.transition)
      return { refreshed: false, activeId: null as string | null };
    const origin = originForSnapshot(previous);
    await refreshNow();
    const stillCurrent =
      isCurrent(e) &&
      verified.current &&
      !current.current.transition &&
      who.current?.user.id === origin.userId &&
      !who.current.accountDeletion &&
      matchesOrigin(origin, current.current.snapshot);
    // A connectivity failure can leave the same verified snapshot in place,
    // which is safe for offline-first recording. A changed account, grant,
    // family or history is different: the caller must not continue its save
    // against whatever sharing context became current while this request ran.
    if (!stillCurrent) throw new Error("membership_changed");
    const active = projectedFullState(current.current)?.entries.find((entry) =>
      type === "sleep"
        ? entry.type === "sleep" && !entry.end
        : entry.type === "feed" && !!entry.feedRunning && !entry.end,
    );
    return {
      refreshed: verifiedSnapshots.current > before,
      activeId: active?.id ?? null,
    };
  }
  async function action<T>(
    task: (e: number) => Promise<T>,
    allowTransition = false,
    preserveError = false,
  ): Promise<T> {
    if (commands.current) throw new Error("action_busy");
    commands.current = true;
    reconnectRetry.current = false;
    backgroundRetryPending.current = false;
    syncConnectionError.current = null;
    setBusy(true);
    if (!preserveError)
      setError(authPaused.current ? "sign_in_required" : null);
    setNotice(null);
    const e = epoch.current;
    try {
      if (current.current.transition && !allowTransition)
        throw new Error("transition_pending");
      return await task(e);
    } catch (cause) {
      if (isCurrent(e)) {
        const code = errorCode(cause);
        if (code === "sign_in_cancelled" || code === "verification_cancelled")
          setNotice(code);
        else {
          if (authenticationRequired(cause)) pauseAuthentication();
          else if (
            cause instanceof PilotApiError &&
            cause.status === 403 &&
            // The account and its family access are unchanged; only this
            // irreversible operation needs the email to be verified again.
            code !== "verification_required"
          ) {
            clearRecognition();
            markReady(false);
            setAuthStatus("unverified");
          }
          setError(
            authPaused.current &&
              !["local_save_failed", "sign_out_failed"].includes(code)
              ? "sign_in_required"
              : code,
          );
        }
      }
      throw cause;
    } finally {
      commands.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const start = useCallback(async () => {
    if (!configured || webUnsupported) return;
    const e = epoch.current;
    let cached: PilotIdentity | null = null;
    let hasSession = false;
    try {
      const deletion = await loadDeletionReceipt();
      check(e);
      if (deletion && deletion.apiUrl === familyConfig?.apiUrl)
        setDeletionStatus({
          deletionId: deletion.deletionId,
          status: deletion.status,
          requestedAt: deletion.requestedAt,
        });
      hasSession = await auth.hasSession();
      check(e);
      if (!hasSession) {
        setSessionAvailable(false);
        await stopNotificationDelivery(true);
        check(e);
        signedOut.current = true;
        setSessionUnresolved(false);
        setAuthStatus("signed_out");
        return;
      }
      // A stored session with an unknown identity must keep personal writes
      // blocked while the recovery screen verifies which workspace it owns.
      setSessionUnresolved(true);
      cached = await auth.loadIdentity();
      check(e);
      if (cached) {
        const guard = await auth.loadCacheGuard(cached.user.id);
        check(e);
        const stored = await loadPilot(accountKey(cached.user.id));
        check(e);
        cacheRestored.current = true;
        showIdentity(cached);
        setSessionUnresolved(false);
        const source = stored.snapshot?.family;
        const cachedGrant = source
          ? cached.families.find(
              (f) =>
                f.id === source.id && f.membershipId === source.membershipId,
            )
          : undefined;
        const cachedMember =
          cachedGrant && Array.isArray(stored.snapshot?.members)
            ? stored.snapshot.members.find(
                (member) =>
                  member.id === cached!.user.id &&
                  member.membershipId === cachedGrant.membershipId &&
                  member.status === "active",
              )
            : undefined;
        const grantMatches = !source || (!!cachedGrant && !!cachedMember);
        const originMatches =
          !guard?.origin ||
          (grantMatches && matchesOrigin(guard.origin, stored.snapshot));
        if (!grantMatches || !originMatches || cached.accountDeletion)
          void invalidateWatchContext().catch(() => {});
        const cachedState =
          grantMatches && cachedGrant && stored.snapshot
            ? applySnapshot(stored, {
                ...stored.snapshot,
                family: {
                  ...cachedGrant,
                  role:
                    cachedGrant.role === "owner" &&
                    source?.role === "owner" &&
                    cachedMember?.role === "owner"
                      ? "owner"
                      : "caregiver",
                },
              })
            : stored;
        showState(
          grantMatches || stored.transition ? cachedState : revokeCache(stored),
          true,
        );
        if (
          grantMatches &&
          cachedGrant &&
          originMatches &&
          !guard?.reauthRequired &&
          isFullSnapshot(cachedState.snapshot) &&
          !stored.transition &&
          !cached.accountDeletion
        ) {
          validateFullSnapshot(cachedState.snapshot);
          markReady(true);
        }
        if (guard?.reauthRequired) {
          authPaused.current = true;
          setAuthStatus("reauth_required");
          markReady(false);
          setError("sign_in_required");
        }
        if (cached.accountDeletion || (!grantMatches && !stored.transition))
          await persist(revokeCache, e, false, true);
        // A restored, same-account cache gets the same bounded connection grace
        // as foreground resume. Known access/storage problems never get hidden.
        reconnectRetry.current =
          grantMatches &&
          originMatches &&
          !guard?.reauthRequired &&
          !stored.transition &&
          !cached.accountDeletion;
      }
      // Only local restoration gates startup. The existing sync lock continues
      // identity checks, downloads and queued uploads after the app can render.
      // Do not let foreground/timer checks race a still-pending cache restore:
      // that old local result could otherwise replace a fresh server revocation.
      setSessionAvailable(true);
      finishBooting();
      recognizeInBackground(e, cached?.user.id);
      await sync("family", "startup");
    } catch (cause) {
      if (isCurrent(e)) {
        if (cached && !who.current) {
          showIdentity(cached);
        }
        markReady(false);
        if (authenticationRequired(cause)) pauseAuthentication();
        else if (!authPaused.current) setAuthStatus("unverified");
        setError(
          authenticationRequired(cause) ? "sign_in_required" : errorCode(cause),
        );
      }
    } finally {
      if (isCurrent(e)) {
        setSessionAvailable(hasSession);
        finishBooting();
      }
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void start();
    const subscription = AppState.addEventListener("change", (value) => {
      const wasForeground = foreground.current;
      foreground.current = value === "active";
      if (wasForeground && !foreground.current) backgroundGeneration.current++;
      if (!wasForeground && foreground.current && availableSession.current) {
        // If the interrupted attempt already failed in the background, this
        // foreground check IS its fresh retry, not a new two-attempt budget.
        reconnectRetry.current = !backgroundRetryPending.current;
        backgroundRetryPending.current = false;
        const previousError = syncConnectionError.current;
        if (previousError && !authPaused.current && !commands.current) {
          syncConnectionError.current = null;
          setError((previous) =>
            previous === previousError ? null : previous,
          );
          setAuthStatus((previous) =>
            previous === "unverified" ? "checking" : previous,
          );
        }
        recognizeInBackground(
          epoch.current,
          who.current?.user.id ?? recognizedAccount.current ?? undefined,
        );
        // A complete family read already in flight also verifies access. A
        // sleep/feed-only read must finish before refreshing the whole family.
        void (syncLock.current && syncScope.current === "sleep-feed"
          ? refreshNow("family", "foreground")
          : sync("family", "foreground"));
      }
    });
    const timer = setInterval(() => {
      if (!availableSession.current || !foreground.current) return;
      const now = Date.now();
      if (
        now >= nextRefresh.current ||
        // Only after a healthy family read: never shortens a failure backoff
        // or the slower no-family invitation check.
        (todayOnScreen.current &&
          failures.current === 0 &&
          !!knownFamily() &&
          lastFamilyRead.current > 0 &&
          now - lastFamilyRead.current >= todayRefreshMs &&
          nextRefresh.current - now <= familyRefreshMs)
      )
        void sync("family", "poll");
    }, 5000);
    return () => {
      mounted.current = false;
      epoch.current++;
      requests.current.abort();
      subscription.remove();
      clearInterval(timer);
      if (noticeTimer.current !== null) clearTimeout(noticeTimer.current);
      noticeToken.current++;
      void stopNotificationDelivery().catch(() => {});
    };
  }, [start]);
  useEffect(() => {
    let alive = true;
    void loadLastBackgroundRefresh().then((at) => {
      if (alive && at !== null)
        setLastBackgroundRefreshAt((current) => current ?? at);
    });
    const release = setBackgroundRefreshHandler(() =>
      backgroundRefresh.current(),
    );
    return () => {
      alive = false;
      release();
    };
  }, []);
  useEffect(() => {
    sharingScreen.current = familyScreenVisible;
    if (
      familyScreenVisible &&
      availableSession.current &&
      foreground.current &&
      who.current?.families.length === 0 &&
      !who.current.accountDeletion &&
      !current.current.transition
    ) {
      void refreshNow("all", "family_open");
    } else if (
      !familyScreenVisible &&
      noFamilyCheck.current &&
      freshNoFamily(epoch.current) &&
      !failures.current
    ) {
      nextRefresh.current = noFamilyCheck.current.at + idleInvitationRefreshMs;
    }
  }, [familyScreenVisible]);

  // Irreversible operations need the account's email to have been verified
  // within the last few minutes. Verify BEFORE the operation is saved as a
  // durable intent, so a cancelled or failed verification changes nothing.
  // While this phone still uses a Microsoft token nothing is asked here.
  async function ensureVerifiedSignIn(e: number) {
    requireAuthentication();
    if (!(await auth.verificationRequired())) return;
    check(e);
    await auth.verifyIdentity(who.current?.user.email);
    check(e);
  }
  async function mutate(
    path: string,
    body: Record<string, unknown>,
    e: number,
    kind: PilotTransition["kind"] = "manage",
    activationFamilyId?: string,
  ) {
    lifecycleActive.current = true;
    try {
      requireAuthentication();
      if (!who.current) throw new Error("refresh_required");
      await syncLock.current;
      check(e);
      requireAuthentication();
      if (current.current.transition) throw new Error("transition_pending");
      if (!who.current || who.current.accountDeletion)
        throw new Error("account_deleted");
      if (["create", "join"].includes(kind)) {
        await requireActivationSources(kind, path, body);
        const watch = await import("../watchBridge");
        await watch.suspendWatchContext();
        if ((await watch.pendingWatchCommands()).length)
          throw new Error("watch_pending");
        check(e);
      }
      await stopNotificationDelivery();
      check(e);
      const intent: PilotTransition = {
        operationId: randomUUID(),
        path,
        body,
        kind,
        userId: who.current.user.id,
        familyId: activationFamilyId ?? current.current.snapshot?.family.id,
        ...(["manage", "leave", "close"].includes(kind) &&
        current.current.snapshot
          ? { origin: originForSnapshot(current.current.snapshot) }
          : {}),
        phase: "pending",
      };
      if (["create", "join"].includes(kind)) setPersonalStorageBlocked(true);
      await persist((s) => ({ ...s, transition: intent }), e);
      await resumeTransition(e);
    } finally {
      lifecycleActive.current = false;
    }
  }
  function reminderSources(
    s: PilotState,
  ): Parameters<typeof syncFamilyReminders>[4] {
    const workspace = s.childWorkspace;
    return (workspace?.directory.children ?? []).flatMap((child) => {
      if (child.isPrimary || child.archivedAt) return [];
      const key = childKey(child);
      const view = workspace?.views[key];
      if (
        child.hasReminders === false &&
        view?.snapshot?.revision !== child.revision &&
        !view?.records?.some(
          (item) =>
            item.status !== "failed" &&
            item.operation.extraRecord?.kind === "reminder",
        )
      )
        return [];
      const records = view
        ? projectedExtraRecords(view).flatMap(({ record }) =>
            record.kind === "reminder" ? [record] : [],
          )
        : [];
      return records.length && view
        ? [
            {
              childKey: key,
              records,
              entries: projectedFullState(view)?.entries ?? [],
            },
          ]
        : [];
    });
  }

  function syncReminderDelivery(origin: string, s: PilotState) {
    const primaryActive = !primaryChildArchived(s);
    return syncFamilyReminders(
      origin,
      primaryActive ? projectedExtraRecords(s).map((item) => item.record) : [],
      primaryActive ? (projectedFullState(s)?.entries ?? []) : [],
      notificationLocale,
      reminderSources(s),
    );
  }

  const notificationOrigin =
    ready &&
    authStatus === "authenticated" &&
    !identityUnavailable.current &&
    !state.transition &&
    isFullSnapshot(state.snapshot) &&
    state.snapshot.extrasSchemaVersion === 1 &&
    identity
      ? JSON.stringify([
          accountKey(identity.user.id),
          state.snapshot.family.id,
          state.snapshot.family.membershipId,
          state.snapshot.historyId,
        ])
      : null;
  notificationContext.current = notificationOrigin;
  useEffect(() => {
    let active = true;
    const generation = notificationGeneration.current;
    setNotificationError(null);
    const update = async () => {
      if (notificationOrigin) {
        if (
          notificationContext.current !== notificationOrigin ||
          identityUnavailable.current ||
          authPaused.current ||
          signedOut.current ||
          !verified.current
        )
          return;
        await syncReminderDelivery(notificationOrigin, state);
        const enabled = await loadFamilyReminderOptIn(notificationOrigin);
        if (
          active &&
          notificationContext.current === notificationOrigin &&
          notificationGeneration.current === generation
        ) {
          const wasEnabled = reminderOptIn.current;
          displayReminderOptIn(enabled);
          if (enabled && !wasEnabled && state.childWorkspace)
            void syncChildViews(epoch.current, "family");
        }
      } else {
        displayReminderOptIn(false);
        if (
          !booting &&
          (authStatus === "signed_out" ||
            (authStatus === "authenticated" &&
              !identity?.families.length &&
              !state.transition))
        )
          await stopNotificationDelivery(true);
        else await stopNotificationDelivery();
      }
    };
    void update().catch((cause) => {
      if (
        active &&
        (!notificationOrigin ||
          (notificationContext.current === notificationOrigin &&
            notificationGeneration.current === generation))
      )
        setNotificationError(
          cause instanceof Error ? cause.message : "request_failed",
        );
    });
    return () => {
      active = false;
    };
  }, [
    notificationOrigin,
    state.snapshot,
    state.records,
    state.childWorkspace?.directory.children,
    state.childWorkspace?.views,
    state.transition,
    booting,
    authStatus,
    tokenRecognized,
    notificationLocale,
  ]);

  function sleepAiScope(s: PilotState): AiSleepScope | null {
    const snapshot = s.snapshot;
    if (!snapshot)
      return { familyId: null, membershipId: null, historyId: null };
    if (!isFullSnapshot(snapshot)) return null;
    const child = selectedChild(s.childWorkspace);
    if (s.childWorkspace && !child) return null;
    return {
      familyId: snapshot.family.id,
      membershipId: snapshot.family.membershipId,
      historyId: snapshot.historyId,
      // The untouched original child keeps its legacy wire scope.
      ...(child && (!child.isPrimary || child.epoch !== child.id)
        ? { childId: child.id, childEpoch: child.epoch }
        : {}),
    };
  }

  function sleepAiAccess(): AiSleepAccess | null {
    const e = epoch.current;
    const userId = who.current?.user.id;
    const scope = sleepAiScope(current.current);
    if (!scope) return null;
    const scopeKey = JSON.stringify(scope);
    const matchesScope = (value: AiSleepScope | null) =>
      value !== null &&
      value.familyId === scope.familyId &&
      value.membershipId === scope.membershipId &&
      value.historyId === scope.historyId &&
      value.childId === scope.childId &&
      value.childEpoch === scope.childEpoch;
    const permitted = () => {
      if (
        !configured ||
        webUnsupported ||
        !userId ||
        !isCurrent(e) ||
        who.current?.user.id !== userId ||
        who.current.accountDeletion ||
        identityUnavailable.current ||
        authPaused.current ||
        signedOut.current ||
        lifecycleActive.current ||
        current.current.transition ||
        !availableSession.current ||
        recognizedAccount.current !== userId ||
        !matchesScope(sleepAiScope(current.current))
      )
        return false;
      const active = current.current.snapshot;
      if (scope.familyId) {
        return (
          verified.current &&
          isFullSnapshot(active) &&
          active.family.id === scope.familyId &&
          active.family.membershipId === scope.membershipId &&
          active.historyId === scope.historyId &&
          who.current.families.some(
            (grant) =>
              grant.id === scope.familyId &&
              grant.membershipId === scope.membershipId,
          )
        );
      }
      return !active && who.current.families.length === 0;
    };
    if (authStatus !== "authenticated" || !permitted()) return null;
    const request = async (
      path: string,
      body: unknown,
      signal: AbortSignal,
      method?: "DELETE",
    ) => {
      if (!permitted() || signal.aborted) throw new Error("session_changed");
      const controller = new AbortController();
      const sessionSignal = requests.current.signal;
      const abort = () => controller.abort();
      signal.addEventListener("abort", abort, { once: true });
      sessionSignal.addEventListener("abort", abort, { once: true });
      if (signal.aborted || sessionSignal.aborted) abort();
      try {
        const result = await familyRequest<unknown>(
          path,
          body,
          controller.signal,
          method,
        );
        if (!permitted() || controller.signal.aborted)
          throw new Error("session_changed");
        return result;
      } finally {
        signal.removeEventListener("abort", abort);
        sessionSignal.removeEventListener("abort", abort);
      }
    };
    const consentScope = JSON.stringify([
      familyConfig?.apiUrl,
      userId,
      scopeKey,
    ]);
    const jobError = (error: unknown): never => {
      if (error instanceof PilotApiError) {
        const safe = aiSleepTransportError(error.code, error.status);
        if (safe) throw safe;
      }
      throw error;
    };
    return {
      authorityKey: JSON.stringify([consentScope, e, aiAccessRevision]),
      consentScope,
      scope,
      capabilities: (signal) =>
        request("/v2/sleep-predictions/capabilities", undefined, signal),
      predict: (input, signal) => {
        if (!matchesScope(input))
          return Promise.reject(new Error("session_changed"));
        return request("/v2/sleep-predictions", input, signal).catch(
          (error: unknown) => {
            if (error instanceof PilotApiError) {
              const safe = aiSleepTransportError(error.code, error.status);
              if (safe) throw safe;
            }
            throw error;
          },
        );
      },
      jobs: {
        capabilities: async (signal) => {
          const value = await request(
            "/v2/sleep-prediction-jobs/capabilities",
            undefined,
            signal,
          ).catch(jobError);
          if (
            scope.childId &&
            value &&
            typeof value === "object" &&
            (!("childScopeVersion" in value) || value.childScopeVersion !== 1)
          )
            return { ...value, enabled: false };
          return value;
        },
        submit: (input, signal) => {
          if (!matchesScope(input.request))
            return Promise.reject(new Error("session_changed"));
          return request("/v2/sleep-prediction-jobs", input, signal).catch(
            jobError,
          );
        },
        get: (id, signal) =>
          validAiJobId(id)
            ? request(
                `/v2/sleep-prediction-jobs/${id}`,
                undefined,
                signal,
              ).catch(jobError)
            : Promise.reject(new Error("invalid_job_id")),
        cancel: async (id, signal) => {
          if (!validAiJobId(id)) throw new Error("invalid_job_id");
          await request(
            `/v2/sleep-prediction-jobs/${id}`,
            undefined,
            signal,
            "DELETE",
          ).catch(jobError);
        },
        revoke: async (id, signal) => {
          if (!validAiJobId(id)) throw new Error("invalid_job_id");
          await request(
            `/v2/sleep-prediction-jobs/consents/${id}`,
            undefined,
            signal,
            "DELETE",
          ).catch(jobError);
        },
      },
    };
  }

  function sleepAiReconnecting() {
    const account = who.current;
    const snapshot = current.current.snapshot;
    if (
      !configured ||
      webUnsupported ||
      !account ||
      recognizedAccount.current !== account.user.id ||
      account.accountDeletion ||
      aiIdentityDenied.current ||
      signedOut.current ||
      authPaused.current ||
      lifecycleActive.current ||
      current.current.transition ||
      (pendingSignInAccount.current &&
        pendingSignInAccount.current !== account.user.id)
    )
      return null;
    if (
      snapshot &&
      (!isFullSnapshot(snapshot) ||
        !account.families.some(
          (grant) =>
            grant.id === snapshot.family.id &&
            grant.membershipId === snapshot.family.membershipId,
        ))
    )
      return null;
    if (!snapshot && account.families.length !== 0) return null;
    const scope = sleepAiScope(current.current);
    if (!scope) return null;
    return {
      consentScope: JSON.stringify([
        familyConfig?.apiUrl,
        account.user.id,
        JSON.stringify(scope),
      ]),
      scope,
    };
  }

  const roster = ready && !state.transition ? state.childWorkspace : undefined;
  const activeChild = selectedChild(roster);
  const scopedChild =
    activeChild && !activeChild.isPrimary ? activeChild : undefined;
  const display = scopedChild
    ? (roster?.views[childKey(scopedChild)] ?? emptyPilotState())
    : roster && !activeChild
      ? emptyPilotState()
      : state;

  function displaySnapshot() {
    const live = selectedChild(current.current.childWorkspace);
    const presented = activeChild?.id ?? state.snapshot?.family.id;
    const active = current.current.childWorkspace
      ? live?.id
      : current.current.snapshot?.family.id;
    if (
      !presented ||
      presented !== active ||
      (activeChild && live?.epoch !== activeChild.epoch)
    )
      throw new Error("child_epoch_changed");
    const source = scopedChild
      ? current.current.childWorkspace?.views[childKey(scopedChild)]
      : current.current;
    const snapshot = source?.snapshot ?? null;
    if (!isFullSnapshot(snapshot)) throw new Error("refresh_required");
    return snapshot;
  }

  async function writeDisplayRecord(
    e: number,
    change: (view: PilotState) => PilotState,
    scope: SyncScope,
  ) {
    displaySnapshot();
    if (scopedChild) {
      await writeChildRecord(
        e,
        scopedChild,
        (view) => {
          displaySnapshot();
          return change(view);
        },
        scope,
      );
    } else {
      await persist((s) => {
        displaySnapshot();
        return change(s);
      }, e);
      void refreshNow(scope);
    }
  }

  async function writeChildRecord(
    e: number,
    child: FamilyChild,
    change: (view: PilotState) => PilotState,
    scope: SyncScope,
  ) {
    await persistChild((s) => changeChildView(s, child, change), e);
    // A round already in flight may have stopped before this write became durable.
    void (async () => {
      await childRound.current?.task;
      if (isCurrent(e)) await syncChildViews(e, scope);
    })();
  }

  function currentParent(e: number) {
    const parent = current.current.snapshot;
    if (!isFullSnapshot(parent)) throw new Error("refresh_required");
    family();
    childAuthority(e, parent);
    return parent;
  }

  function managedChild(e: number, target: Pick<FamilyChild, "id" | "epoch">) {
    const parent = currentParent(e);
    if (parent.family.role !== "owner") throw new Error("owner_required");
    const child = matchingChild(current.current.childWorkspace, target);
    if (!child || child.archivedAt) throw new Error("child_epoch_changed");
    return { parent, child };
  }

  async function manageChild(
    e: number,
    path: string,
    fields: Record<string, unknown>,
  ) {
    const parent = currentParent(e);
    if (parent.family.role !== "owner") throw new Error("owner_required");
    childManagementActive.current = true;
    try {
      await childRound.current?.task;
      childAuthority(e, parent);
      let intent: ChildManagementIntent | undefined =
        current.current.childWorkspace?.management;
      if (
        intent &&
        (intent.path !== path ||
          JSON.stringify(intent.fields) !== JSON.stringify(fields))
      )
        throw new Error("transition_pending");
      if (!intent) {
        intent = { operationId: randomUUID(), path, fields };
        await persistChild((s) => {
          childAuthority(e, parent);
          if (!s.childWorkspace) throw new Error("refresh_required");
          return {
            ...s,
            childWorkspace: { ...s.childWorkspace, management: intent },
          };
        }, e);
      }
      const id = intent.operationId;
      const clear = () =>
        persistChild((s) => {
          childAuthority(e, parent);
          if (
            !s.childWorkspace ||
            s.childWorkspace.management?.operationId !== id
          )
            return s;
          return {
            ...s,
            childWorkspace: { ...s.childWorkspace, management: undefined },
          };
        }, e);
      try {
        await familyRequest<FamilyChild>(
          intent.path,
          {
            ...intent.fields,
            operationId: id,
            membershipId: parent.family.membershipId,
            historyId: parent.historyId,
          },
          requests.current.signal,
        );
      } catch (cause) {
        if (!retryable(cause) && !authenticationRequired(cause)) await clear();
        throw cause;
      }
      const next = await readChildDirectory(e, parent);
      const focus = selectedChild(next.childWorkspace);
      if (focus && !focus.isPrimary) await readChild(e, parent, focus, false);
      await clear();
    } finally {
      childManagementActive.current = false;
    }
  }

  return {
    aiSleepAccess: sleepAiAccess(),
    aiSleepReconnecting: sleepAiReconnecting(),
    childDirectory: roster?.directory ?? null,
    childManagementPending: !!roster?.management,
    saveChildProfile: (
      target: Pick<FamilyChild, "id" | "epoch">,
      profile: State["profile"],
      baseVersion: string,
    ) =>
      action(async (e) => {
        const { parent, child } = managedChild(e, target);
        await manageChild(
          e,
          `${childPath(parent.family.id, child.id)}/profile`,
          {
            childId: child.id,
            childEpoch: child.epoch,
            baseVersion,
            profile,
          },
        );
        if (child.isPrimary) void refreshNow("family");
      }),
    saveChildAvatar: (
      target: Pick<FamilyChild, "id" | "epoch">,
      dataUrl: string | null,
    ) =>
      action(async (e) => {
        const { parent, child } = managedChild(e, target);
        if (
          !child.isPrimary &&
          !current.current.childWorkspace?.views[childKey(child)]
        )
          await readChild(e, parent, child, false);
        function queueAvatar(view: PilotState) {
          managedChild(e, target);
          const snapshot = view.snapshot;
          if (!isFullSnapshot(snapshot) || snapshot.extrasSchemaVersion !== 1)
            throw new Error("extras_sharing_unavailable");
          if (
            !canEditRecord(snapshot, "extra", "avatar") ||
            view.records?.some(
              ({ operation, status }) =>
                operation.collection === "extra" &&
                operation.recordId === "avatar" &&
                status !== "failed",
            )
          )
            throw new Error("record_pending");
          const baseVersion = snapshot.extraRecords?.find(
            ({ record }) => record.id === "avatar",
          )?.version;
          return enqueueRecord(view, {
            operationId: randomUUID(),
            recordId: "avatar",
            membershipId: parent.family.membershipId,
            historyId: parent.historyId,
            collection: "extra",
            kind: baseVersion ? "update" : "create",
            ...(baseVersion ? { baseVersion } : {}),
            extraRecord: { id: "avatar", kind: "avatar", dataUrl },
          });
        }
        if (child.isPrimary) {
          await persist(queueAvatar, e);
          void refreshNow("family");
        } else await writeChildRecord(e, child, queueAvatar, "family");
        setNotice("saved_locally");
      }),
    activeChild: activeChild ?? null,
    childAvatars: Object.fromEntries(
      (roster?.directory.children ?? []).flatMap((child) => {
        if (child.archivedAt) return [];
        const childView = child.isPrimary
          ? state
          : roster?.views[childKey(child)];
        const avatar =
          childView &&
          projectedExtraRecords(childView).find(
            (item) => item.record.kind === "avatar",
          )?.record;
        const uri =
          isFullSnapshot(state.snapshot) && child.avatarVersion
            ? portraits[portraitKey(state.snapshot, child)]
            : undefined;
        const data = avatar?.kind === "avatar" ? avatar.dataUrl : uri;
        return data ? [[child.id, data]] : [];
      }),
    ),
    openChildDirectory: () =>
      action(async (e) => {
        const parent = currentParent(e);
        childManagementActive.current = true;
        try {
          await childRound.current?.task;
          await readChildDirectory(e, parent);
        } finally {
          childManagementActive.current = false;
        }
      }),
    selectFamilyChild: (id: string) =>
      action(async (e) => {
        const parent = currentParent(e);
        const child = current.current.childWorkspace?.directory.children.find(
          (item) => item.id === id && !item.archivedAt,
        );
        if (!child) throw new Error("child_unavailable");
        if (
          !child.isPrimary &&
          !current.current.childWorkspace?.views[childKey(child)]
        )
          await readChild(e, parent, child, false);
        await persistChild((s) => {
          childAuthority(e, parent);
          const live = matchingChild(s.childWorkspace, child);
          if (!live || live.archivedAt) throw new Error("child_epoch_changed");
          return {
            ...s,
            childWorkspace: { ...s.childWorkspace!, selectedId: id },
          };
        }, e);
        void (async () => {
          await childRound.current?.task;
          if (isCurrent(e)) await syncChildViews(e, "family");
        })();
      }),
    addFamilyChild: (profile: State["profile"]) =>
      action(async (e) => {
        const parent = currentParent(e);
        const directory = current.current.childWorkspace?.directory;
        if (
          !directory?.canAddChild &&
          !current.current.childWorkspace?.management
        )
          throw new Error("child_creation_disabled");
        await manageChild(e, childPath(parent.family.id), { profile });
      }),
    retryChildManagement: () =>
      action(async (e) => {
        const pending = current.current.childWorkspace?.management;
        if (pending) await manageChild(e, pending.path, pending.fields);
      }),
    archiveFamilyChild: (id: string, archived: boolean) =>
      action(async (e) => {
        const parent = currentParent(e);
        const workspace = current.current.childWorkspace;
        const child = workspace?.directory.children.find(
          (item) => item.id === id,
        );
        if (
          !child ||
          (child.isPrimary && !workspace?.directory.canArchivePrimary)
        )
          throw new Error("child_unavailable");
        const path = `${childPath(parent.family.id, id)}/archive`;
        const retry = workspace?.management;
        const view = child.isPrimary
          ? current.current
          : workspace?.views[childKey(child)];
        if (archived && view?.records?.some((item) => item.status !== "failed"))
          throw new Error("record_pending");
        await manageChild(
          e,
          path,
          retry?.path === path && retry.fields.archived === archived
            ? retry.fields
            : {
                childId: id,
                childEpoch: child.epoch,
                baseVersion: child.profileVersion,
                archived,
              },
        );
      }),
    // Permanent, owner-only and never optimistic: nothing is erased on this
    // device until the service confirms the deletion and returns a directory
    // that no longer lists the child. Other members' devices erase their copy
    // the same way on their next verified directory read.
    deleteFamilyChild: (id: string) =>
      action(async (e) => {
        const parent = currentParent(e);
        const workspace = current.current.childWorkspace;
        const retry = workspace?.management;
        const path = `${childPath(parent.family.id, id)}/delete`;
        // A confirmed deletion removes the child from the directory, so an
        // interrupted request can only be resumed from its saved intent.
        // The owner decided on 3 December 2026 that deleting a child does not
        // need a fresh email verification, unlike the account and family
        // operations; the confirmation dialog is the safeguard.
        if (retry?.path === path) {
          await manageChild(e, path, retry.fields);
        } else {
          const child = workspace?.directory.children.find(
            (item) => item.id === id && !item.deletedAt,
          );
          if (!child) throw new Error("child_unavailable");
          if (workspace?.directory.canDeleteChild !== true)
            throw new Error("child_deletion_disabled");
          // A family always keeps one child profile. The service enforces
          // this too; refusing here avoids a request that cannot succeed.
          if (
            workspace.directory.children.filter((item) => !item.deletedAt)
              .length <= 1
          )
            throw new Error("last_child");
          await manageChild(e, path, {
            childId: id,
            childEpoch: child.epoch,
            baseVersion: child.profileVersion,
          });
        }
        // The original child's history is the family-level snapshot; replace
        // the cached copy with the server's now-empty one straight away.
        if (id === parent.family.id) void refreshNow("family");
      }),
    notificationsEnabled,
    notificationError,
    setNotificationsEnabled: async (enabled: boolean) => {
      const origin = notificationContext.current;
      const generation = notificationGeneration.current;
      const e = epoch.current;
      const stillCurrent = () =>
        isCurrent(e) &&
        verified.current &&
        !identityUnavailable.current &&
        !authPaused.current &&
        !signedOut.current &&
        !lifecycleActive.current &&
        !current.current.transition &&
        notificationContext.current === origin &&
        notificationGeneration.current === generation;
      if (!origin || !stillCurrent()) throw new Error("refresh_required");
      await setFamilyReminderOptIn(origin, enabled);
      if (!stillCurrent()) throw new Error("session_changed");
      await syncReminderDelivery(origin, current.current);
      if (!stillCurrent()) throw new Error("session_changed");
      setNotificationError(null);
      displayReminderOptIn(enabled);
      if (enabled && current.current.childWorkspace)
        void syncChildViews(e, "family");
    },
    activationSerial,
    activationPending:
      !!state.transition && ["create", "join"].includes(state.transition.kind),
    booting,
    authStatus,
    tokenRecognized,
    sessionAvailable,
    ready,
    watchWorkspaceKey: watchWorkspaceKey(state),
    watchRecordingEnabled:
      isFullSnapshot(state.snapshot) &&
      !primaryChildArchived(state) &&
      state.snapshot.watchRecordingEnabled === true,
    watchExpiresAt: new Date(
      (Date.parse(state.watchVerifiedAt ?? "") || 0) + 24 * 60 * 60 * 1000,
    ).toISOString(),
    watchReceipts: familyWatchReceipts(state),
    // Opaque stable identity, not a fresh projection on every app-clock render.
    companionRevision: state as object,
    getWatchState: () => ({
      admissionBlocked: lifecycleActive.current,
      readableState:
        verified.current &&
        !primaryChildArchived(current.current) &&
        isFullSnapshot(current.current.snapshot)
          ? projectedFullState(current.current)
          : null,
      workspaceKey: watchWorkspaceKey(current.current),
      expiresAt: new Date(
        (Date.parse(current.current.watchVerifiedAt ?? "") || 0) +
          24 * 60 * 60 * 1000,
      ).toISOString(),
      state:
        verified.current &&
        !primaryChildArchived(current.current) &&
        isFullSnapshot(current.current.snapshot) &&
        current.current.snapshot.watchRecordingEnabled === true
          ? projectedFullState(current.current)
          : null,
      snapshot:
        verified.current &&
        !primaryChildArchived(current.current) &&
        isFullSnapshot(current.current.snapshot)
          ? current.current.snapshot
          : null,
      receipts: familyWatchReceipts(current.current),
      pending: current.current.records ?? [],
    }),
    getPhoneCompanionState: () => {
      const active = current.current;
      const child = selectedChild(active.childWorkspace);
      const sibling = child && !child.isPrimary ? child : undefined;
      const view = sibling
        ? active.childWorkspace?.views[childKey(sibling)]
        : active;
      const authorized =
        verified.current &&
        !identityUnavailable.current &&
        !authPaused.current &&
        !signedOut.current &&
        !lifecycleActive.current &&
        !active.transition &&
        (!active.childWorkspace || !!child);
      const snapshot =
        authorized && view && isFullSnapshot(view.snapshot)
          ? view.snapshot
          : null;
      return {
        workspaceKey: authorized ? controlWorkspaceKey(active, sibling) : null,
        readableState: snapshot && view ? projectedFullState(view) : null,
        snapshot,
        pending: authorized ? (view?.records ?? []) : [],
        receipts: authorized && view ? familyWatchReceipts(view) : [],
        recordingEnabled:
          authorized &&
          !!snapshot &&
          isFullSnapshot(active.snapshot) &&
          active.snapshot.watchRecordingEnabled === true,
      };
    },
    getCompanionReceipts: () => [
      ...familyWatchReceipts(current.current),
      ...Object.values(current.current.childWorkspace?.views ?? {}).flatMap(
        familyWatchReceipts,
      ),
    ],
    applyWatchCommand: (command: WatchCommand) =>
      action(async (e) => {
        if (
          !verified.current ||
          !current.current.watchVerifiedAt ||
          Date.now() - Date.parse(current.current.watchVerifiedAt) >=
            24 * 60 * 60 * 1000
        )
          throw new Error("refresh_required");
        const s = current.current;
        if (command.workspaceKey !== watchWorkspaceKey(s)) {
          if (command.source !== "sleep-control" || !isFullSnapshot(s.snapshot))
            throw new Error("membership_changed");
          const parent = s.snapshot;
          const child = s.childWorkspace?.directory.children.find(
            (item) =>
              !item.isPrimary &&
              !item.archivedAt &&
              command.workspaceKey === controlWorkspaceKey(s, item),
          );
          if (!child) throw new Error("membership_changed");
          childAuthority(e, parent);
          if (parent.watchRecordingEnabled !== true)
            throw new Error("watch_recording_unavailable");
          const saved = await persistChild((state) => {
            childAuthority(e, parent);
            const live = matchingChild(state.childWorkspace, child);
            if (
              !live ||
              live.archivedAt ||
              controlWorkspaceKey(state, live) !== command.workspaceKey
            )
              throw new Error("membership_changed");
            if (
              !isFullSnapshot(state.snapshot) ||
              state.snapshot.watchRecordingEnabled !== true
            )
              throw new Error("watch_recording_unavailable");
            return changeChildView(state, child, (view) =>
              enqueueFamilyWatchCommand(view, command),
            );
          }, e);
          const receipt = familyWatchReceipts(
            saved.childWorkspace!.views[childKey(child)],
          ).find((item) => item.commandId === command.commandId);
          if (!receipt) throw new Error("local_save_failed");
          void (async () => {
            await childRound.current?.task;
            if (isCurrent(e)) await syncChildViews(e, "family");
          })();
          return receipt;
        }
        if (
          !isFullSnapshot(current.current.snapshot) ||
          primaryChildArchived(current.current) ||
          (command.kind !== "resolve-conflict" &&
            current.current.snapshot.watchRecordingEnabled !== true)
        )
          throw new Error("watch_recording_unavailable");
        family();
        const write = persist((s) => {
          if (primaryChildArchived(s))
            throw new Error("watch_recording_unavailable");
          return enqueueFamilyWatchCommand(s, command);
        }, e);
        if (command.kind === "discard-feed") {
          // Register only after persist has begun, so this write cannot wait
          // on its own barrier. Concurrent start receipts must re-read the
          // committed/rolled-back intent, just as with a phone discard.
          const barrier = write.then(
            () => {},
            () => {},
          );
          feedDiscardWrite.current = barrier;
          try {
            await write;
          } finally {
            if (feedDiscardWrite.current === barrier)
              feedDiscardWrite.current = null;
          }
        } else await write;
        const receipt = familyWatchReceipts(current.current).find(
          (r) => r.commandId === command.commandId,
        );
        if (!receipt) throw new Error("local_save_failed");
        void refreshNow();
        return receipt;
      }),
    hasFamilyMembership: !!identity?.families.length || !!state.snapshot,
    sharedMode:
      sessionUnresolved ||
      !!state.snapshot ||
      !!identity?.families.length ||
      !!state.transition,
    sharedState:
      ready && !state.transition ? projectedFullState(display) : null,
    sharedExtras:
      ready && !state.transition ? projectedExtraRecords(display) : [],
    fullSnapshot:
      ready && !state.transition && isFullSnapshot(display.snapshot)
        ? display.snapshot
        : null,
    recordPending: display.records?.filter((q) => q.status !== "failed") ?? [],
    recordConflicts:
      display.records?.filter((q) => q.status === "failed") ?? [],
    canReplaceRecordConflict: (operationId: string) =>
      ready && canReplaceRecordConflict(display, operationId),
    canEditRecord: (collection: "entry" | "care" | "extra", id: string) =>
      ready &&
      !state.transition &&
      isFullSnapshot(display.snapshot) &&
      canEditRecord(display.snapshot, collection, id) &&
      !(display.records ?? []).some(
        (q) =>
          q.operation.collection === collection &&
          q.operation.recordId === id &&
          q.status !== "failed",
      ),
    canDeleteRecord: (collection: "entry" | "care" | "extra", id: string) =>
      ready &&
      !state.transition &&
      isFullSnapshot(display.snapshot) &&
      canDeleteRecord(display.snapshot, collection, id) &&
      !(display.records ?? []).some(
        (q) =>
          q.operation.collection === collection &&
          q.operation.recordId === id &&
          q.status !== "failed",
      ),
    canControlSleep: (id: string) => ready && canControlSleep(display, id),
    finishSleep: (id: string, stoppedAt: string) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        family();
        const operationId = randomUUID();
        await writeDisplayRecord(
          e,
          (s) => enqueueSleepFinish(s, id, stoppedAt, operationId),
          "sleep-feed",
        );
        setNotice("saved_locally");
      }),
    canControlFeed: (id: string) => ready && canControlFeed(display, id),
    canDiscardFeed: (id: string) => ready && canDiscardFeed(display, id),
    canDiscardPrimaryFeed: (id: string) =>
      ready && !primaryChildArchived(state) && canDiscardFeed(state, id),
    discardFeed: (id: string, baseVersion?: string, expectedEntry?: Entry) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        family();
        const operationId = randomUUID();
        if (scopedChild) {
          await writeDisplayRecord(
            e,
            (s) =>
              enqueueFeedDiscard(
                s,
                id,
                operationId,
                baseVersion,
                expectedEntry,
              ),
            "sleep-feed",
          );
          setNotice("saved_locally");
          return;
        }
        displaySnapshot();
        const write = persist((s) => {
          displaySnapshot();
          return enqueueFeedDiscard(
            s,
            id,
            operationId,
            baseVersion,
            expectedEntry,
          );
        }, e);
        const barrier = write.then(
          () => {},
          () => {},
        );
        feedDiscardWrite.current = barrier;
        try {
          await write;
        } finally {
          if (feedDiscardWrite.current === barrier)
            feedDiscardWrite.current = null;
        }
        setNotice("saved_locally");
        void refreshNow("sleep-feed");
      }),
    finishFeed: (
      id: string,
      stoppedAt: string,
      amount?: number,
      baseVersion?: string,
      expectedEntry?: Entry,
    ) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        family();
        const operationId = randomUUID();
        await writeDisplayRecord(
          e,
          (s) =>
            enqueueFeedFinish(
              s,
              id,
              stoppedAt,
              amount,
              operationId,
              baseVersion,
              expectedEntry,
            ),
          "sleep-feed",
        );
        setNotice("saved_locally");
      }),
    saveRecord: (
      collection: "entry" | "care" | "extra",
      value: Entry | CareRecord | FamilyExtraRecord,
      baseVersion?: string,
    ) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        const f = family(),
          snapshot = displaySnapshot();
        if (
          collection === "care" &&
          (value as CareRecord).kind === "supplement" &&
          snapshot.careSchemaVersion !== 2
        )
          throw new Error("supplement_sharing_unavailable");
        const op: RecordOperation = {
          operationId: randomUUID(),
          recordId: value.id,
          membershipId: f.membershipId,
          historyId: snapshot.historyId,
          collection,
          kind: baseVersion ? "update" : "create",
          ...(baseVersion ? { baseVersion } : {}),
          ...(collection === "entry"
            ? { entry: value as Entry }
            : collection === "extra"
              ? { extraRecord: value as FamilyExtraRecord }
              : { careRecord: value as CareRecord }),
        };
        await writeDisplayRecord(
          e,
          (s) => enqueueRecord(s, op),
          isSleepFeedOperation(display, op) ? "sleep-feed" : "family",
        );
        setNotice("saved_locally");
      }),
    deleteRecord: (
      collection: "entry" | "care" | "extra",
      id: string,
      baseVersion: string,
    ) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        const f = family(),
          snapshot = displaySnapshot();
        const op: RecordOperation = {
          operationId: randomUUID(),
          recordId: id,
          membershipId: f.membershipId,
          historyId: snapshot.historyId,
          collection,
          kind: "delete",
          baseVersion,
        };
        await writeDisplayRecord(
          e,
          (s) => enqueueRecord(s, op),
          isSleepFeedOperation(display, op) ? "sleep-feed" : "family",
        );
      }),
    replaceRecordConflict: (operationId: string, expectedVersion?: string) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        family();
        await writeDisplayRecord(
          e,
          (s) =>
            replaceRecordConflict(
              s,
              operationId,
              randomUUID(),
              expectedVersion,
            ),
          "family",
        );
        setNotice("saved_locally");
      }),
    discardRecordConflict: (operationId: string) =>
      action(async (e) => {
        if (scopedChild)
          await writeDisplayRecord(
            e,
            (s) => discardRecordConflict(s, operationId),
            "family",
          );
        else await persist((s) => discardRecordConflict(s, operationId), e);
      }),
    saveFullProfile: (profile: State["profile"], baseVersion: string) =>
      action(async (e) => {
        if (!verified.current) throw new Error("refresh_required");
        const f = ownerFamily();
        displaySnapshot();
        if (scopedChild) {
          await manageChild(e, `${childPath(f.id, scopedChild.id)}/profile`, {
            childId: scopedChild.id,
            childEpoch: scopedChild.epoch,
            baseVersion,
            profile,
          });
          return;
        }
        await mutate(
          `/v2/families/${f.id}/profile`,
          { profile, baseVersion },
          e,
        );
      }),
    createFamilyFromSeed: (seed: OwnerSeedDraft) =>
      action(async (e) => {
        if (who.current?.families.length || current.current.snapshot)
          throw new Error("already_in_family");
        if (seed.extrasSchemaVersion !== 1 || !Array.isArray(seed.extraRecords))
          throw new Error("owner_source_changed");
        const capabilities = requireExtraCapabilities(
          await familyRequest<FamilyCapabilities>(
            "/v2/capabilities",
            undefined,
            requests.current.signal,
          ),
        );
        const checked = JSON.parse(serializeOwnerSeed(seed)) as OwnerSeedDraft;
        if (
          checked.source.careRecords?.some(
            (record) => record.kind === "supplement",
          ) &&
          capabilities.careSchemaVersion !== 2
        )
          throw new Error("supplement_sharing_unavailable");
        await mutate(
          "/v2/families",
          {
            consentRevision: "family-sharing-v1",
            declinePendingInvitations: true,
            seed: checked,
          },
          e,
          "create",
        );
      }),
    // Creates one family from every child profile on this device. The service
    // commits all of them in one transaction or none; nothing local is cleared
    // until its response and a fresh authorized snapshot are verified.
    createFamilyWithChildren: (family: OwnerFamilySeed) =>
      action(async (e) => {
        if (who.current?.families.length || current.current.snapshot)
          throw new Error("already_in_family");
        if (
          !family.others.length ||
          family.first.extrasSchemaVersion !== 1 ||
          !Array.isArray(family.first.extraRecords)
        )
          throw new Error("owner_source_changed");
        serializeOwnerFamilySeed(family);
        const capabilities = requireExtraCapabilities(
          await familyRequest<FamilyCapabilities>(
            "/v2/capabilities",
            undefined,
            requests.current.signal,
          ),
        );
        const children = await familyRequest<FamilyChildrenCapabilities>(
          "/v3/capabilities",
          undefined,
          requests.current.signal,
        );
        // The deployed service may predate this route, or have it switched off.
        if (children?.canImportChildren !== true)
          throw new Error("multi_child_family_unsupported");
        if (
          !Number.isInteger(children.maxChildren) ||
          family.others.length + 1 > children.maxChildren
        )
          throw new Error("child_limit");
        const first = JSON.parse(
          serializeOwnerSeed(family.first),
        ) as OwnerSeedDraft;
        const others = family.others.map((child) => ({
          localChildId: child.localChildId,
          seed: JSON.parse(serializeChildSeed(child.seed)) as OwnerSeedDraft,
          archived: child.archived,
        }));
        if (
          [first, ...others.map(({ seed }) => seed)].some((seed) =>
            seed.source.careRecords?.some(
              (record) => record.kind === "supplement",
            ),
          ) &&
          capabilities.careSchemaVersion !== 2
        )
          throw new Error("supplement_sharing_unavailable");
        await mutate(
          "/v3/families",
          {
            consentRevision: "family-sharing-multi-child-v1",
            declinePendingInvitations: true,
            primarySeed: first,
            additionalSeeds: others,
          },
          e,
          "create",
        );
        // Show the uploaded siblings without waiting for the next poll.
        void refreshNow("family");
      }),
    configured,
    webUnsupported,
    user: identity?.user ?? null,
    snapshot: state.transition || !ready ? null : state.snapshot,
    feeds: projectedFeeds(state, identity?.user.id ?? ""),
    draft: state.transition ? null : state.draft,
    pending: state.transition
      ? []
      : state.queue.filter((q) => q.status === "pending"),
    conflicts: state.transition
      ? []
      : state.queue.filter((q) => q.status === "failed"),
    inbox: identity?.pendingInvitations ?? [],
    accountDeletion: identity?.accountDeletion ?? null,
    deletionStatus,
    dismissDeletionStatus: () =>
      action(async () => {
        const receipt = await loadDeletionReceipt();
        if (receipt?.status !== "completed")
          throw new Error("deletion_pending");
        await clearDeletionReceipt();
        setDeletionStatus(null);
      }),
    checkDeletionStatus: () =>
      action(async (e) => {
        const receipt = await loadDeletionReceipt();
        if (!receipt || receipt.apiUrl !== familyConfig?.apiUrl)
          throw new Error("deletion_receipt_unavailable");
        const statusRequest = new AbortController();
        const abortStatus = () => statusRequest.abort();
        const sessionSignal = requests.current.signal;
        sessionSignal.addEventListener("abort", abortStatus);
        const timeout = setTimeout(abortStatus, 15000);
        let response: Response;
        try {
          response = await fetch(
            `${receipt.apiUrl}/v1/account-deletion-status`,
            {
              method: "POST",
              credentials: "omit",
              redirect: "error",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                deletionId: receipt.deletionId,
                receiptSecret: receipt.receiptSecret,
              }),
              signal: statusRequest.signal,
            },
          );
        } finally {
          clearTimeout(timeout);
          sessionSignal.removeEventListener("abort", abortStatus);
        }
        check(e);
        if (!response.ok) throw new Error("deletion_status_unavailable");
        const result = (await response.json()) as AccountDeletion;
        check(e);
        if (
          result.deletionId !== receipt.deletionId ||
          !result.requestedAt ||
          !["pending", "awaiting_identity_deletion", "completed"].includes(
            result.status,
          )
        )
          throw new Error("invalid_response");
        await saveDeletionReceipt({
          ...receipt,
          status: result.status,
          requestedAt: result.requestedAt,
        });
        check(e);
        setDeletionStatus(result);
        if (
          current.current.transition?.kind === "delete-account" &&
          current.current.transition.operationId === receipt.deletionId &&
          who.current
        ) {
          await persist(
            (s) => ({ ...revokeCache(s), transition: null }),
            e,
            false,
          );
          const deletedIdentity = {
            ...who.current,
            families: [],
            pendingInvitations: [],
            accountDeletion: result,
          };
          showIdentity(deletedIdentity);
          await auth.saveIdentity(deletedIdentity);
        }
        setError(null);
        return result;
      }, true),
    transitionPending: !!state.transition,
    canEditFeed: (feed: SharedFeed) =>
      !!state.snapshot &&
      !state.transition &&
      canEditSharedFeed(state.snapshot, feed),
    busy,
    syncing,
    // When this phone last confirmed the complete family data with the
    // service in this session; null before the first confirmation.
    lastSyncedAt: state.snapshot && !state.transition ? lastSyncedAt : null,
    lastBackgroundRefreshAt:
      state.snapshot && !state.transition ? lastBackgroundRefreshAt : null,
    error,
    notice,
    dismissedFeedback: currentFeedback.dismissedKey,
    dismissFeedback: (key: string | null) =>
      setFeedbackPresentation((previous) =>
        previous.context === feedbackContext
          ? { ...previous, dismissedKey: key }
          : previous,
      ),
    hasPrivateWork:
      !!state.draft ||
      state.queue.some((q) => q.status !== "accepted") ||
      !!state.records?.some((q) => q.status !== "accepted"),
    signIn: () => {
      if (commands.current) return Promise.reject(new Error("action_busy"));
      const unavailable = cleanupPending.current
        ? "sign_out_failed"
        : !configured
          ? "not_configured"
          : webUnsupported
            ? "native_required"
            : null;
      if (unavailable) {
        setError(unavailable);
        return Promise.reject(new Error(unavailable));
      }
      // Browser sign-in must not queue behind a stalled SQL-backed refresh.
      // Keep the prior workspace until the browser succeeds (cancellation is
      // reversible), but invalidate every pending response from that attempt.
      epoch.current++;
      recognitionGeneration.current++;
      requests.current.abort();
      requests.current = new AbortController();
      syncLock.current = null;
      setSyncing(false);
      return action(
        async (e) => {
          if (cleanupPending.current) throw new Error("sign_out_failed");
          if (!configured) throw new Error("not_configured");
          if (webUnsupported) throw new Error("native_required");
          authenticating.current = true;
          const previous = who.current;
          let recognized = false;
          let backgroundVerification = false;
          let preflight: PilotIdentity | undefined;
          try {
            await writes.current;
            check(e);
            await auth.signIn(previous?.user.email);
            check(e);
            signedOut.current = false;
            setSessionAvailable(true);
            pendingSignInAccount.current =
              previous?.user.id ?? pendingSignInAccount.current;
            // A successful explicit browser login replaces the old expired-token
            // pause. It grants no access; any new probe denial pauses us again.
            authPaused.current = false;
            clearRecognition();
            sessionEndpointUnavailable.current = false;
            setAuthStatus("checking");
            // Preserve previous work on disk, but don't show it under a new identity.
            showIdentity(null);
            cacheRestored.current = false;
            setSessionUnresolved(true);
            markReady(false);
            showState(emptyPilotState(), true);
            try {
              recognized = await recognizeSession(e, previous?.user.id);
            } catch (cause) {
              if (!connectionFailure(cause)) throw cause;
              backgroundVerification = true;
              setError(errorCode(cause));
            }
            if (!recognized && !backgroundVerification)
              preflight = await identify(e, "sign_in", previous?.user.id);
          } finally {
            authenticating.current = false;
          }
          if (recognized || backgroundVerification) {
            reconnectRetry.current = true;
            void refreshNow("all", "sign_in");
          } else await sync("all", "sign_in", preflight);
        },
        true,
        true,
      );
    },
    signOut: () =>
      action(async (beforeLogoutEpoch) => {
        if (
          current.current.transition &&
          ["create", "join"].includes(current.current.transition.kind)
        )
          throw new Error("transition_pending");
        lifecycleActive.current = true;
        try {
          // Logout discards this workspace after durable local confirmation.
          // Cancel its background transfer rather than waiting for a large
          // snapshot timeout; drain it before touching cache/credentials.
          requests.current.abort();
          // Final logout cleanup below still attempts credentials and cache if
          // the native notification service is temporarily unavailable.
          await stopNotificationDelivery().catch(() => {});
          await prepareFamilyPushLogout().catch(() => {});
          await syncLock.current;
          check(beforeLogoutEpoch);
          // Commit the discard before deleting credentials. If the process dies
          // during final row cleanup, a later explicit login loads an EMPTY
          // workspace rather than resurrecting work the user discarded.
          const departingAccount =
            who.current?.user.id ??
            recognizedAccount.current ??
            pendingSignInAccount.current ??
            logoutAccount.current;
          if (who.current)
            await persist(
              () => emptyPilotState(),
              beforeLogoutEpoch,
              true,
              true,
            );
          else if (departingAccount) {
            await writes.current;
            check(beforeLogoutEpoch);
            await savePilot(accountKey(departingAccount), emptyPilotState(), {
              discardOwnerSetup: true,
            });
            check(beforeLogoutEpoch);
          }
          cleanupPending.current = true;
          logoutAccount.current = departingAccount;
          epoch.current++;
          const e = epoch.current;
          signedOut.current = true;
          setSessionAvailable(false);
          pendingSignInAccount.current = null;
          clearRecognition();
          setSessionUnresolved(false);
          authPaused.current = false;
          setAuthStatus("signed_out");
          requests.current.abort();
          requests.current = new AbortController();
          syncLock.current = null;
          showIdentity(null);
          cacheRestored.current = false;
          markReady(false);
          showState(emptyPilotState(), true);
          setSyncing(false);
          const results = await Promise.allSettled([
            auth.signOut(),
            stopNotificationDelivery(true),
            (async () => {
              await writes.current;
              if (logoutAccount.current)
                await clearPilot(accountKey(logoutAccount.current));
            })(),
          ]);
          if (results.some((result) => result.status === "rejected")) {
            if (isCurrent(e)) setError("sign_out_failed");
            throw new Error("sign_out_failed");
          }
          logoutAccount.current = null;
          cleanupPending.current = false;
          setError(null);
          setNotice("signed_out");
        } finally {
          // A failed local discard leaves the user signed in. Do not leave
          // that still-current session with a permanently aborted signal.
          if (isCurrent(beforeLogoutEpoch) && requests.current.signal.aborted)
            requests.current = new AbortController();
          lifecycleActive.current = false;
        }
      }, true),
    refreshSleepFeed: async () => {
      if (scopedChild) {
        const e = epoch.current;
        await childRound.current?.task;
        if (isCurrent(e)) await syncChildViews(e, "sleep-feed");
      } else await refreshNow("sleep-feed");
    },
    refresh: async () => {
      const e = epoch.current;
      await refreshNow("all", "manual");
      // An explicit status refresh must also recheck a previously failed AI
      // capability request. This revision is not an access grant or new consent.
      if (
        isCurrent(e) &&
        who.current &&
        recognizedAccount.current === who.current.user.id &&
        availableSession.current &&
        !identityUnavailable.current &&
        !authPaused.current &&
        !signedOut.current &&
        (!current.current.snapshot || verified.current)
      )
        setAiAccessRevision((value) => value + 1);
    },
    downloadSnapshotForBackup: async () => {
      if (!scopedChild) return downloadSnapshotForBackup();
      const e = epoch.current;
      requireAuthentication();
      const parent = currentParent(e);
      displaySnapshot();
      const incoming = await familyRequest<ChildSnapshot>(
        `${childPath(parent.family.id, scopedChild.id)}/snapshot`,
        undefined,
        requests.current.signal,
      );
      childAuthority(e, parent);
      displaySnapshot();
      const latest = current.current;
      const confirmed = applyChildSnapshot(latest, scopedChild, incoming);
      const result =
        confirmed.childWorkspace?.views[childKey(scopedChild)]?.snapshot ??
        null;
      if (latest === confirmed || !isFullSnapshot(result))
        throw new Error("refresh_required");
      return result;
    },
    refreshActiveTimer,
    refreshForNotification: async (): Promise<boolean> => {
      const e = epoch.current;
      const before = verifiedSnapshots.current;
      const previous = current.current.snapshot;
      if (!previous || !who.current || current.current.transition) return false;
      const origin = originForSnapshot(previous);
      await refreshNow();
      // refresh() intentionally absorbs offline failures for the ordinary UI.
      // A notification deep-link needs a new successful authoritative snapshot,
      // not merely a still-readable cache or a fulfilled refresh promise.
      return (
        isCurrent(e) &&
        verified.current &&
        verifiedSnapshots.current > before &&
        !current.current.transition &&
        who.current?.user.id === origin.userId &&
        !who.current.accountDeletion &&
        matchesOrigin(origin, current.current.snapshot)
      );
    },
    createFamily: (babyName: string) =>
      action(async (e) => {
        if (!babyName.trim() || babyName.trim().length > 60)
          throw new Error("invalid_input");
        await mutate(
          "/v1/families",
          { babyName: babyName.trim() },
          e,
          "create",
        );
      }),
    acceptInvitation: (id: string) =>
      action(async (e) => {
        requireExtraCapabilities(
          await familyRequest<FamilyCapabilities>(
            "/v2/capabilities",
            undefined,
            requests.current.signal,
          ),
        );
        const invitation = who.current?.pendingInvitations.find(
          (item) => item.id === id,
        );
        if (!invitation) throw new Error("invitation_unavailable");
        await mutate(
          `/v1/invitations/${id}/accept`,
          {
            declineOtherInvitations: true,
            requiredSchemaVersion: 2,
            requiredExtrasSchemaVersion: 1,
          },
          e,
          "join",
          invitation.familyId,
        );
      }),
    declineInvitation: (id: string) =>
      action(async (e) => {
        await mutate(`/v1/invitations/${id}/decline`, {}, e);
      }),
    createInvitation: (email: string) =>
      action(async (e) => {
        const f = ownerFamily();
        await mutate(
          `/v1/families/${f.id}/invitations`,
          { email: email.trim() },
          e,
        );
      }),
    revokeInvitation: (id: string) =>
      action(async (e) => {
        await mutate(
          `/v1/families/${ownerFamily().id}/invitations/${id}/revoke`,
          {},
          e,
        );
      }),
    removeMember: (id: string) =>
      action(async (e) => {
        const target = current.current.snapshot?.members.find(
          (m) => m.id === id && m.status === "active",
        );
        if (!target) throw new Error("member_unavailable");
        await mutate(
          `/v1/families/${ownerFamily().id}/members/${id}/remove`,
          { targetMembershipId: target.membershipId },
          e,
        );
      }),
    leaveFamily: () =>
      action(async (e) => {
        if (family().role === "owner") throw new Error("owner_cannot_leave");
        await mutate(`/v1/families/${family().id}/leave`, {}, e, "leave");
      }),
    updateProfile: (babyName: string, babyBirthDate: string | null) =>
      action(async (e) => {
        const f = ownerFamily();
        await mutate(
          `/v1/families/${f.id}/profile`,
          { babyName, babyBirthDate, baseVersion: f.profileVersion },
          e,
        );
      }),
    nominateOwner: (userId: string) =>
      action(async (e) => {
        ownerFamily();
        await ensureVerifiedSignIn(e);
        await mutate(
          `/v1/families/${ownerFamily().id}/ownership-transfer`,
          { userId },
          e,
        );
      }),
    cancelOwnership: () =>
      action(async (e) => {
        const f = ownerFamily(),
          transfer = current.current.snapshot?.ownershipTransfer;
        if (!transfer) throw new Error("transfer_unavailable");
        await mutate(
          `/v1/families/${f.id}/ownership-transfer/${transfer.id}/cancel`,
          {},
          e,
        );
      }),
    acceptOwnership: () =>
      action(async (e) => {
        const f = family(),
          transfer = current.current.snapshot?.ownershipTransfer;
        if (!transfer || transfer.toUserId !== who.current?.user.id)
          throw new Error("transfer_unavailable");
        await ensureVerifiedSignIn(e);
        await mutate(
          `/v1/families/${f.id}/ownership-transfer/${transfer.id}/accept`,
          {},
          e,
        );
      }),
    closeFamily: () =>
      action(async (e) => {
        const f = ownerFamily();
        if (
          current.current.snapshot?.members.some(
            (m) => m.status === "active" && m.id !== who.current?.user.id,
          )
        )
          throw new Error("family_has_members");
        await ensureVerifiedSignIn(e);
        await mutate(`/v1/families/${f.id}/close`, {}, e, "close");
      }),
    deleteAccount: () =>
      action(async (e) => {
        if (current.current.snapshot?.family.role === "owner")
          throw new Error("family_owner_cannot_delete");
        await ensureVerifiedSignIn(e);
        await mutate("/v1/account/delete", {}, e, "delete-account");
      }),
    beginFeed: (feed?: SharedFeed) =>
      action(async (e) => {
        const context = current.current.snapshot;
        if (!context) throw new Error("family_unavailable");
        if (feed) {
          feed = context.feeds.find((f) => f.id === feed!.id);
          if (!feed) throw new Error("record_changed");
          if (!canEditSharedFeed(context, feed))
            throw new Error("record_forbidden");
        }
        if (
          feed &&
          current.current.queue.some(
            (q) => q.operation.recordId === feed!.id && q.status !== "failed",
          )
        )
          throw new Error("record_pending");
        const end = new Date().toISOString(),
          start = new Date(Date.now() - 20 * 60000).toISOString();
        await persist(
          (s) => ({
            ...s,
            draft: {
              recordId: feed?.id ?? randomUUID(),
              baseVersion: feed?.version,
              start: feed?.start ?? start,
              end: feed?.end ?? end,
              amount: String(feed?.amount ?? 120),
              note: feed?.note ?? "",
              historyId: context.historyId,
              membershipId: context.family.membershipId,
              origin: originForSnapshot(context),
            },
          }),
          e,
        );
      }),
    setDraft: async (draft: FeedDraft) => {
      try {
        if (commands.current) throw new Error("action_busy");
        if (current.current.transition) throw new Error("transition_pending");
        if (
          !current.current.draft ||
          current.current.draft.recordId !== draft.recordId
        )
          throw new Error("draft_changed");
        await persist((s) => ({
          ...s,
          draft: {
            ...s.draft!,
            start: draft.start,
            end: draft.end,
            amount: draft.amount,
            note: draft.note,
          },
        }));
      } catch (cause) {
        if (mounted.current) setError(errorCode(cause));
        throw cause;
      }
    },
    discardDraft: () =>
      action(async (e) => {
        await persist((s) => ({ ...s, draft: null }), e);
      }),
    saveDraft: () =>
      action(async (e) => {
        const s = current.current,
          draft = s.draft;
        if (!draft || !s.snapshot) throw new Error("family_unavailable");
        if (!matchesOrigin(draft.origin, s.snapshot))
          throw new Error("membership_changed");
        if (draft.historyId !== s.snapshot.historyId)
          throw new Error("history_changed");
        if (draft.membershipId !== s.snapshot.family.membershipId)
          throw new Error("membership_changed");
        const op: FeedOperation = {
          operationId: randomUUID(),
          recordId: draft.recordId,
          kind: draft.baseVersion ? "update" : "create",
          baseVersion: draft.baseVersion,
          historyId: s.snapshot.historyId,
          membershipId: s.snapshot.family.membershipId,
          feed: feedFromDraft(draft),
        };
        await persist((value) => enqueue(value, op), e);
        setNotice("saved_locally");
        void refreshNow();
      }),
    deleteFeed: (id: string) =>
      action(async (e) => {
        const s = current.current,
          feed = s.snapshot?.feeds.find((f) => f.id === id);
        if (!feed || !s.snapshot) throw new Error("record_changed");
        if (!canEditSharedFeed(s.snapshot, feed))
          throw new Error("record_forbidden");
        const op: FeedOperation = {
          operationId: randomUUID(),
          recordId: id,
          kind: "delete",
          baseVersion: feed.version,
          historyId: s.snapshot.historyId,
          membershipId: s.snapshot.family.membershipId,
        };
        await persist((value) => enqueue(value, op), e);
        setNotice("saved_locally");
        void refreshNow();
      }),
    reviewConflict: (operationId: string) =>
      action(async (e) => {
        const s = current.current,
          item = s.queue.find(
            (q) =>
              q.operation.operationId === operationId && q.status === "failed",
          );
        if (!item || !s.snapshot) throw new Error("family_unavailable");
        if (!matchesOrigin(item.origin, s.snapshot))
          throw new Error("membership_changed");
        const latest = s.snapshot.feeds.find(
            (f) => f.id === item.operation.recordId,
          ),
          value = item.operation.feed ?? latest;
        if (!value) throw new Error("record_changed");
        if (latest && !canEditSharedFeed(s.snapshot, latest))
          throw new Error("record_forbidden");
        if (!latest && item.operation.kind !== "create")
          throw new Error("record_changed");
        await persist(
          (valueState) => ({
            ...valueState,
            draft: {
              recordId: latest?.id ?? randomUUID(),
              baseVersion: latest?.version,
              start: value.start,
              end: value.end,
              amount: String(value.amount),
              note: value.note,
              historyId: s.snapshot!.historyId,
              membershipId: s.snapshot!.family.membershipId,
              origin: item.origin,
            },
          }),
          e,
        );
        setNotice(latest ? "review_latest" : "review_as_new");
      }),
    discardConflict: (operationId: string) =>
      action(async (e) => {
        await persist(
          (s) => ({
            ...s,
            queue: s.queue.filter(
              (q) =>
                q.operation.operationId !== operationId ||
                q.status !== "failed",
            ),
          }),
          e,
        );
      }),
    reviewPrivateDraft: () =>
      action(async (e) => {
        const s = current.current;
        if (!s.draft || !s.snapshot) throw new Error("family_unavailable");
        if (!matchesOrigin(s.draft.origin, s.snapshot))
          throw new Error("membership_changed");
        const latest = s.snapshot.feeds.find((f) => f.id === s.draft!.recordId);
        if (latest && !canEditSharedFeed(s.snapshot, latest))
          throw new Error("record_forbidden");
        if (!latest && s.draft.baseVersion) throw new Error("record_changed");
        await persist(
          (value) => ({
            ...value,
            draft: {
              ...s.draft!,
              recordId: latest?.id ?? randomUUID(),
              baseVersion: latest?.version,
            },
          }),
          e,
        );
        setNotice(latest ? "review_latest" : "review_as_new");
      }),
  };
}
