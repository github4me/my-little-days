import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from "expo-crypto";
import type { Entry } from "./domain";
import { AI_SLEEP_CONSENT_VERSION, buildAiSleepInput } from "./aiSleep";
import { type AiSleepClientState } from "./aiSleepCoordinator";
import {
  AiSleepJobCoordinator,
  type AiSleepJobContext,
} from "./aiSleepJobCoordinator";
import {
  aiSleepFailureReason,
  AiSleepTransportError,
  type AiSleepAccess,
  type AiSleepReconnectContext,
} from "./aiSleepAccess";
import {
  AI_SLEEP_JOB_CONSENT_VERSION,
  parseAiSleepJobCapabilities,
  type AiSleepJobAccess,
} from "./aiSleepJobs";
import { aiSleepJobStorage } from "./aiSleepJobStorage";
import type { AiSleepViewModel } from "./aiSleepView";

type Setup = {
  key: string;
  capability: { enabled: boolean } | null;
  consented: boolean;
  generation: string | null;
  loading: boolean;
  error: boolean;
};
const EMPTY: Setup = {
  key: "",
  capability: null,
  consented: false,
  generation: null,
  loading: false,
  error: false,
};
const NO_SCOPE = { familyId: null, membershipId: null, historyId: null };
class ConsentFailure extends Error {
  constructor(
    readonly reason: NonNullable<AiSleepViewModel["consentErrorReason"]>,
  ) {
    super("ai_consent_operation_failed");
  }
}

/** Optional first-party cloud feature. Neither this hook nor UI predicts times. */
export function useAiSleep({
  entries,
  birthDate,
  now,
  profileKey,
  access,
  reconnecting,
  onReconnect,
  onSignIn,
  requestNow = Date.now,
}: {
  entries: readonly Entry[];
  birthDate: string;
  now: number;
  profileKey: string;
  access?: AiSleepAccess | null;
  reconnecting?: AiSleepReconnectContext | null;
  onReconnect?: () => Promise<void>;
  onSignIn?: () => void;
  /** Fresh request clock, separate from the UI timer; injectable for tests. */
  requestNow?: () => number;
}): AiSleepViewModel {
  const [setup, setSetup] = useState<Setup>(EMPTY);
  const setupRef = useRef(setup);
  setupRef.current = setup;
  const [result, setResult] = useState<{
    key: string;
    state: AiSleepClientState;
  }>({ key: "", state: { status: "disabled" } });
  const [saving, setSaving] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const recovery = useRef<{ key: string } | null>(null);
  const [setupRetry, setSetupRetry] = useState(0);
  const [consentError, setConsentError] = useState(false);
  const [consentErrorAction, setConsentErrorAction] = useState<
    "enable" | "revoke" | undefined
  >();
  const [consentErrorReason, setConsentErrorReason] =
    useState<AiSleepViewModel["consentErrorReason"]>();
  const consentOperation = useRef<{
    key: string;
    enabled: boolean;
    promise: Promise<void>;
  } | null>(null);
  const revocation = useRef<{
    key: string;
    scope: string;
    generation: string;
    controller: AbortController;
    promise: Promise<void>;
  } | null>(null);
  const requestNowRef = useRef(requestNow);
  requestNowRef.current = requestNow;
  const portRef = useRef(access);
  portRef.current = access;
  const coordinator = useRef<AiSleepJobCoordinator | null>(null);
  const contextRef = useRef<AiSleepJobContext | null>(null);
  const foreground = useRef(AppState.currentState === "active");
  const resumeSetup = useRef<(() => void) | null>(null);
  const publication = useRef<{ key: string } | null>(null);
  const consentRevision = useRef(0);
  const mounted = useRef(false);
  // Retain only same-scope consent/control presentation during revalidation,
  // never an access port, forecast, payload or permission to send a request.
  const pendingPresentation = useRef<{
    identity: string;
    storageScope: string;
    expiresAt: number;
    pending: boolean;
  } | null>(null);
  const pendingRevokeScope = useRef<{
    identity: string;
    storageScope: string;
  } | null>(null);
  const presentationIdentity = (value: AiSleepReconnectContext) =>
    JSON.stringify([value.consentScope, value.scope, profileKey]);
  const presentIdentity = access ?? reconnecting;
  if (
    pendingRevokeScope.current &&
    (!presentIdentity ||
      pendingRevokeScope.current.identity !==
        presentationIdentity(presentIdentity))
  )
    pendingRevokeScope.current = null;
  const reconnectsConsent =
    !access &&
    !!reconnecting &&
    pendingPresentation.current?.identity ===
      presentationIdentity(reconnecting) &&
    pendingPresentation.current.expiresAt > requestNow();
  const reconnectsPending =
    reconnectsConsent && !!pendingPresentation.current?.pending;
  if (!access && !reconnectsConsent) pendingPresentation.current = null;
  const setupKey = JSON.stringify([
    access?.authorityKey ?? null,
    access?.consentScope ?? null,
    access?.scope ?? NO_SCOPE,
    profileKey,
  ]);
  const keyRef = useRef(setupKey);
  keyRef.current = setupKey;
  const consentScope = access
    ? JSON.stringify([
        access.consentScope,
        access.scope,
        profileKey,
        AI_SLEEP_JOB_CONSENT_VERSION,
      ])
    : null;
  let timeZone = "";
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* Fail closed. */
  }
  const minimized = buildAiSleepInput({
    entries,
    birthDate,
    now: new Date(requestNow()),
    timeZone,
    scope: access?.scope ?? NO_SCOPE,
  });
  // Reordering records or editing old/excluded fields must not purchase another
  // prediction. Changes to the exact minimized input still mask stale UI now.
  const recordKey = minimized.ok
    ? minimized.revisionSource
    : JSON.stringify(["invalid", minimized.reason]);
  const currentSetup = setup.key === setupKey ? setup : EMPTY;
  const resultKey = JSON.stringify([
    setupKey,
    recordKey,
    currentSetup.consented,
    currentSetup.generation,
    currentSetup.capability?.enabled,
  ]);

  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener("change", (value) => {
      foreground.current = value === "active";
      coordinator.current?.setForeground(foreground.current);
      resumeSetup.current?.();
    });
    return () => {
      subscription.remove();
      mounted.current = false;
      ++consentRevision.current;
      revocation.current?.controller.abort();
      coordinator.current?.dispose();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const revision = ++consentRevision.current;
    setSaving(false);
    setRecovering(false);
    setConsentError(false);
    setConsentErrorAction(undefined);
    setConsentErrorReason(undefined);
    const port = portRef.current;
    if (!port?.jobs || !consentScope) {
      setSetup({ ...EMPTY, key: setupKey });
      return () => controller.abort();
    }
    const loadingSetup = { ...EMPTY, key: setupKey, loading: true };
    setupRef.current = loadingSetup;
    setSetup(loadingSetup);
    let pendingSetup = true,
      running = false,
      again = false,
      failures = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const current = () =>
      !controller.signal.aborted && keyRef.current === setupKey;
    const clear = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    const run = async () => {
      clear();
      if (!current() || !foreground.current) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      let retry = false;
      try {
        const pendingRevoke = pendingRevokeScope.current;
        if (pendingRevoke?.storageScope === consentScope) {
          await aiSleepJobStorage.revoke(consentScope);
          if (pendingRevokeScope.current === pendingRevoke)
            pendingRevokeScope.current = null;
          if (!current()) return;
        }
        const capability =
          pendingSetup && consentRevision.current === revision
            ? port.jobs!.capabilities(controller.signal).then(
                (raw) => ({ raw, failed: false as const }),
                (error) => ({ error, failed: true as const }),
              )
            : null;
        const session = await aiSleepJobStorage.read(consentScope);
        if (!current()) return;
        if (pendingSetup && consentRevision.current === revision) {
          try {
            const outcome = await capability!;
            if (outcome.failed) throw outcome.error;
            const raw = outcome.raw;
            if (!current() || consentRevision.current !== revision) return;
            const enabled = parseAiSleepJobCapabilities(raw);
            pendingSetup = false;
            setSetup({
              key: setupKey,
              capability: enabled === null ? null : { enabled },
              consented: session.generation !== null,
              generation: session.generation,
              loading: false,
              error: enabled === null,
            });
          } catch (error) {
            if (!current() || consentRevision.current !== revision) return;
            const terminal =
              error instanceof AiSleepTransportError &&
              ["sign_in_required", "forbidden"].includes(
                aiSleepFailureReason(error.failure) ?? "",
              );
            if (terminal) {
              pendingSetup = false;
              setSetup({ ...EMPTY, key: setupKey, error: true });
            } else retry = true; // Connectivity cannot erase a durable pending job.
          }
        }
        if (session.pendingRevocation && current()) {
          try {
            await reconcileRevocation(
              port,
              consentScope,
              session.pendingRevocation,
              setupKey,
            );
          } catch {
            retry = true;
          }
        }
      } catch {
        if (
          current() &&
          pendingRevokeScope.current?.storageScope === consentScope
        ) {
          setConsentError(true);
          setConsentErrorAction("revoke");
          setConsentErrorReason("storage");
        }
        if (current() && pendingSetup && consentRevision.current === revision) {
          pendingSetup = false;
          setSetup({ ...EMPTY, key: setupKey, error: true });
        }
      } finally {
        running = false;
        if (current() && foreground.current && (retry || again)) {
          const delay = again
            ? 0
            : Math.min(60000, 4000 * 2 ** Math.min(failures++, 4));
          again = false;
          timer = setTimeout(() => {
            void run();
          }, delay);
        } else if (!retry) failures = 0;
      }
    };
    const wake = () => {
      clear();
      if (foreground.current) void run();
    };
    resumeSetup.current = wake;
    void run();
    return () => {
      controller.abort();
      if (revocation.current?.key === setupKey) {
        revocation.current.controller.abort();
        revocation.current = null;
      }
      clear();
      if (resumeSetup.current === wake) resumeSetup.current = null;
    };
  }, [setupKey, consentScope, setupRetry]);

  // Own one coordinator across record revisions so the last accepted plan can
  // inform the next request. Scope changes dispose it; no global child cache.
  useEffect(
    () => () => {
      coordinator.current?.dispose();
      coordinator.current = null;
      contextRef.current = null;
      publication.current = null;
    },
    [setupKey],
  );

  useEffect(() => {
    const port = portRef.current;
    const context: AiSleepJobContext = {
      enabled:
        !!currentSetup.capability?.enabled &&
        !currentSetup.loading &&
        !currentSetup.error,
      consentVersion: currentSetup.consented ? AI_SLEEP_CONSENT_VERSION : null,
      authorityKey: port?.authorityKey ?? null,
      profileKey,
      birthDate,
      entries,
      timeZone,
      scope: port?.scope ?? NO_SCOPE,
      storageScope: consentScope ?? "",
      consentGeneration: currentSetup.generation,
    };
    if (!coordinator.current) {
      const owner = { key: resultKey };
      publication.current = owner;
      const jobCall = <K extends keyof AiSleepJobAccess>(
        method: K,
        ...args: Parameters<AiSleepJobAccess[K]>
      ) => {
        const currentPort = portRef.current;
        if (
          !currentPort?.jobs ||
          keyRef.current !== setupKey ||
          currentPort.authorityKey !== context.authorityKey ||
          JSON.stringify(currentPort.scope) !== JSON.stringify(context.scope)
        )
          return Promise.reject(new Error("sign_in_required"));
        return (
          currentPort.jobs[method] as (
            ...values: Parameters<AiSleepJobAccess[K]>
          ) => Promise<unknown>
        )(...args);
      };
      coordinator.current = new AiSleepJobCoordinator({
        digest: (text) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text),
        uuid: randomUUID,
        jobs: {
          capabilities: (signal) => jobCall("capabilities", signal),
          submit: (input, signal) => jobCall("submit", input, signal),
          get: (id, signal) => jobCall("get", id, signal),
          cancel: async (id, signal) => {
            await jobCall("cancel", id, signal);
          },
          revoke: async (id, signal) => {
            await jobCall("revoke", id, signal);
          },
        },
        load: async (scope) => (await aiSleepJobStorage.read(scope)).job,
        save: (scope, generation, job) =>
          aiSleepJobStorage.saveJob(scope, generation, job),
        now: () => requestNowRef.current(),
        onState: (state) => {
          if (mounted.current) setResult({ key: owner.key, state });
        },
      });
      coordinator.current.setForeground(foreground.current);
    }
    if (publication.current) publication.current.key = resultKey;
    contextRef.current = context;
    void coordinator.current.update(context);
    // resultKey is the exact immutable data/authority/consent snapshot; array and
    // transport identities otherwise change on harmless parent clock renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultKey]);

  useEffect(() => {
    if (contextRef.current)
      void coordinator.current?.update(contextRef.current);
  }, [Math.floor(now / 60_000)]);

  // Setup recovery and an explicit enable share the entire revoke + durable
  // acknowledgement. Neither caller may start a competing server cleanup.
  function reconcileRevocation(
    port: AiSleepAccess,
    scope: string,
    generation: string,
    key: string,
  ): Promise<void> {
    const existing = revocation.current;
    if (
      existing &&
      existing.key === key &&
      existing.scope === scope &&
      existing.generation === generation
    )
      return existing.promise;
    existing?.controller.abort();
    const controller = new AbortController();
    const current = () =>
      mounted.current && keyRef.current === key && !controller.signal.aborted;
    const owner = {
      key,
      scope,
      generation,
      controller,
      promise: Promise.resolve(),
    };
    owner.promise = (async () => {
      // A delayed setup read may refer to an already acknowledged generation.
      const stored = await aiSleepJobStorage.read(scope);
      if (!current()) throw new ConsentFailure("access_changed");
      if (stored.pendingRevocation !== generation) return;
      try {
        if (!port.jobs) throw new Error("not_configured");
        await port.jobs.revoke(generation, controller.signal);
      } catch (error) {
        const reason =
          error instanceof AiSleepTransportError
            ? aiSleepFailureReason(error.failure)
            : undefined;
        throw new ConsentFailure(
          reason === "sign_in_required"
            ? reason
            : reason === "forbidden"
              ? "access_changed"
              : "connection",
        );
      }
      if (!current()) throw new ConsentFailure("access_changed");
      await aiSleepJobStorage.acknowledgeRevocation(scope, generation);
    })().finally(() => {
      if (revocation.current === owner) revocation.current = null;
    });
    revocation.current = owner;
    return owner.promise;
  }

  function setConsent(enabled: boolean): Promise<void> {
    const existing = consentOperation.current;
    if (existing?.key === setupKey && existing.enabled === enabled)
      return existing.promise;
    const owner = { key: setupKey, enabled, promise: Promise.resolve() };
    owner.promise = performSetConsent(enabled).finally(() => {
      if (consentOperation.current === owner) consentOperation.current = null;
    });
    consentOperation.current = owner;
    return owner.promise;
  }

  async function performSetConsent(enabled: boolean): Promise<void> {
    const key = setupKey;
    const reconnectRevoke =
      pendingRevokeScope.current ??
      (reconnectsConsent ? pendingPresentation.current : null);
    if (!enabled && !access && reconnectRevoke) {
      const pending = reconnectRevoke;
      pendingRevokeScope.current = pending;
      pendingPresentation.current = null;
      setConsentError(false);
      setConsentErrorAction(undefined);
      setConsentErrorReason(undefined);
      setSaving(true);
      setResult({ key: "", state: { status: "consent_required" } });
      try {
        await aiSleepJobStorage.revoke(pending.storageScope);
        if (pendingRevokeScope.current === pending)
          pendingRevokeScope.current = null;
      } catch {
        if (mounted.current && keyRef.current === key) {
          setConsentError(true);
          setConsentErrorAction("revoke");
          setConsentErrorReason("storage");
        }
      } finally {
        if (mounted.current && keyRef.current === key) setSaving(false);
      }
      return;
    }
    if (
      !consentScope ||
      !access ||
      (enabled && !currentSetup.capability?.enabled)
    )
      return;
    const revision = ++consentRevision.current;
    setConsentError(false);
    const currentConsent = () =>
      mounted.current &&
      keyRef.current === key &&
      consentRevision.current === revision;
    setConsentErrorAction(undefined);
    setConsentErrorReason(undefined);
    setSaving(true);
    if (!enabled) {
      pendingRevokeScope.current = {
        identity: presentationIdentity(access),
        storageScope: consentScope,
      };
      pendingPresentation.current = null;
      coordinator.current?.dispose();
      coordinator.current = null;
      publication.current = null;
      setSetup((value) =>
        value.key === key
          ? { ...value, consented: false, generation: null }
          : value,
      );
      setResult({ key: "", state: { status: "consent_required" } });
    }
    try {
      let generation: string | null = null;
      if (enabled) {
        const pending = pendingRevokeScope.current;
        if (pending?.storageScope === consentScope) {
          await aiSleepJobStorage.revoke(consentScope);
          if (pendingRevokeScope.current === pending)
            pendingRevokeScope.current = null;
          if (!currentConsent()) return;
        }
        const stored = await aiSleepJobStorage.read(consentScope);
        if (!currentConsent()) return;
        if (stored.pendingRevocation) {
          await reconcileRevocation(
            access,
            consentScope,
            stored.pendingRevocation,
            key,
          );
          if (!currentConsent()) return;
        }
        generation = randomUUID();
        await aiSleepJobStorage.enable(consentScope, generation);
      } else {
        const pending = pendingRevokeScope.current;
        await aiSleepJobStorage.revoke(consentScope);
        if (pendingRevokeScope.current === pending)
          pendingRevokeScope.current = null;
        if (keyRef.current === key) resumeSetup.current?.();
      }
      if (
        !mounted.current ||
        keyRef.current !== key ||
        consentRevision.current !== revision
      )
        return;
      setSetup((value) =>
        value.key === key
          ? { ...value, consented: enabled, generation }
          : value,
      );
    } catch (error) {
      if (
        mounted.current &&
        keyRef.current === key &&
        consentRevision.current === revision
      ) {
        setConsentError(true);
        setConsentErrorAction(enabled ? "enable" : "revoke");
        setConsentErrorReason(
          error instanceof ConsentFailure ? error.reason : "storage",
        );
      }
    } finally {
      if (
        mounted.current &&
        keyRef.current === key &&
        consentRevision.current === revision
      )
        setSaving(false);
    }
  }

  const state =
    result.key === resultKey ? result.state : { status: "loading" as const };
  const status: AiSleepViewModel["status"] = !access
    ? reconnectsPending
      ? "loading"
      : reconnecting
        ? "reconnecting"
        : "signed_out"
    : currentSetup.loading || setup.key !== setupKey
      ? "loading"
      : currentSetup.error
        ? "error"
        : !currentSetup.capability?.enabled
          ? "disabled"
          : !currentSetup.consented
            ? "consent_required"
            : state.status === "sign_in_required"
              ? "signed_out"
              : state.status === "unavailable"
                ? "error"
                : state.status === "invalid_input"
                  ? state.invalidReason === "birth_date"
                    ? "invalid_birth_date"
                    : "invalid_input"
                  : state.status;
  if (access && currentSetup.consented && consentScope) {
    const dayEnd = new Date(requestNow());
    dayEnd.setHours(24, 0, 0, 0);
    pendingPresentation.current = {
      identity: presentationIdentity(access),
      storageScope: consentScope,
      expiresAt: dayEnd.getTime(),
      pending: status === "loading",
    };
  } else if (
    access &&
    !currentSetup.loading &&
    setup.key === setupKey &&
    !currentSetup.consented
  ) {
    pendingPresentation.current = null;
  }
  const response =
    (status === "ready" || status === "insufficient_data") &&
    result.key === resultKey
      ? state.response
      : undefined;
  return {
    status,
    periods: response?.periods ?? [],
    consented: currentSetup.consented || reconnectsConsent,
    providerLabel: "OpenAI",
    busy: saving || recovering || status === "loading",
    consentBusy: saving,
    recovering,
    failureReason:
      status === "error" &&
      result.key === resultKey &&
      state.status === "unavailable"
        ? (state.failureReason ?? aiSleepFailureReason(state.apiFailure))
        : undefined,
    consentError,
    consentErrorAction,
    consentErrorReason,
    generatedAt: response?.generatedAt,
    expiresAt: response?.expiresAt,
    enable: () => setConsent(true),
    revoke: () => setConsent(false),
    onSignIn,
    onReconnect:
      onReconnect && ((!access && reconnecting) || currentSetup.error)
        ? async () => {
            const key = setupKey;
            if (
              !mounted.current ||
              keyRef.current !== key ||
              (access &&
                (setupRef.current.key !== key ||
                  setupRef.current.loading ||
                  !setupRef.current.error)) ||
              recovering ||
              recovery.current?.key === key
            )
              return;
            const owner = { key };
            recovery.current = owner;
            setRecovering(true);
            try {
              // An existing access port can retry feature availability directly.
              // Only missing authority needs the broader family/session refresh;
              // capability success never replaces job-level authorization.
              if (!access) await onReconnect();
              if (mounted.current && keyRef.current === key)
                setSetupRetry((value) => value + 1);
            } catch {
              // Account/session recovery owns its error state. Never turn a
              // rejected refresh into an unhandled UI promise or enable AI.
            } finally {
              if (recovery.current === owner) recovery.current = null;
              if (mounted.current && keyRef.current === key)
                setRecovering(false);
            }
          }
        : undefined,
  };
}
