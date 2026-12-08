import { moveEarlierItem, readItem, removeItem, writeItem } from "./keychain";
import * as Notifications from "expo-notifications";
import { getRandomBytesAsync, randomUUID } from "expo-crypto";
import { Platform } from "react-native";
import appConfig from "../../app.json";
import { familyConfig } from "./config";
import { familyRequest, PilotApiError } from "./api";
import { loadIdentity } from "./auth";
import {
  acceptPushReply,
  pushRegistrationLocale,
  pushCategories,
  readPushRegistration,
  samePushScope,
  validCategories,
  validPushLocales,
  type PushCapabilities,
  type PushCategory,
  type PushLocale,
  type PushRegistration,
  type PushScope,
} from "./familyPushCore";
import { setFamilyPushPresentation } from "./familyPushPresentation";
import { FAMILY_ENTRY_PUSH_ENABLED } from "./familyPushFeature";
import type { FamilyPushView } from "./familyPush";

const key = "my-little-days.family-entry-push.v1";
const binding = JSON.stringify(familyConfig);
const projectId = appConfig.expo.extra.eas.projectId;
const familyChannelNames: Record<PushLocale, string> = {
  en: "Family records",
  "zh-Hans": "家庭记录",
  "zh-Hant": "家庭記錄",
  fr: "Dossiers familiaux",
  de: "Familienaufzeichnungen",
  hi: "परिवार के रिकॉर्ड",
  it: "Registri di famiglia",
  ja: "家族の記録",
  ko: "가족 기록",
  es: "Registros familiares",
  th: "บันทึกครอบครัว",
  vi: "Nhật ký gia đình",
};
let active: PushScope | null = null;
let cached: PushRegistration | null = null;
let generation = 0;
let network: AbortController | null = null;
let presentationSuspended = false;
let mutations: Promise<unknown> = Promise.resolve();
// Silent background refresh (iOS only for now). It needs no notification
// permission and shows nothing. Renewed at most daily while the app is used.
const refreshRenewMs = 6 * 24 * 3600000;
// After the service says refresh is off for this account, ask again later
// rather than on every foreground.
let refreshUnavailableUntil = 0;
function serial<T>(work: () => Promise<T>): Promise<T> {
  const result = mutations.then(work);
  mutations = result.catch(() => {});
  return result;
}
function present() {
  setFamilyPushPresentation(active, cached, presentationSuspended);
}
export function setFamilyPushContext(scope: PushScope | null) {
  if (samePushScope(active, scope) || (!active && !scope)) return;
  active = scope;
  generation++;
  network?.abort();
  present();
}
async function read() {
  cached = readPushRegistration(await readItem(key), binding);
  present();
  return cached;
}
async function save(s: PushRegistration) {
  // Persist before network or presentation. Never erase unknown registration state.
  await writeItem(key, JSON.stringify(s));
  cached = s;
  present();
  return s;
}
function view(s: PushRegistration | null): FamilyPushView {
  const same = samePushScope(active, s?.scope ?? null);
  return {
    supported: Platform.OS === "ios" || Platform.OS === "android",
    desiredEnabled: !!s && same && s.desiredEnabled,
    enabled:
      !!s &&
      same &&
      s.desiredEnabled &&
      s.enabled &&
      !s.pending &&
      Date.parse(s.expiresAt) > Date.now(),
    categories: same && s ? s.desiredCategories : ["feed", "diaper", "sleep"],
    pending:
      !!s &&
      (s.pending !== null ||
        (same &&
          (s.desiredEnabled !== s.enabled ||
            (s.desiredEnabled && Date.parse(s.expiresAt) <= Date.now())))),
  };
}
function current(e: number, scope: PushScope) {
  if (e !== generation || !samePushScope(active, scope))
    throw new Error("push_context_changed");
}
async function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) throw new Error("network_unavailable");
  let cancel = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    cancel = () => reject(new Error("network_unavailable"));
    signal.addEventListener("abort", cancel, { once: true });
  });
  try {
    return await Promise.race([work, interrupted]);
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
async function sendPending(s: PushRegistration, signal?: AbortSignal) {
  const pending = s.pending;
  if (!pending) return s;
  const identity = await loadIdentity();
  // Revocation-only requests may clean this installation after an account switch.
  // Never replay an old family's registration with the new account's credentials.
  if (
    !identity ||
    (pending.kind === "register" && identity.user.id !== s.scope.userId)
  )
    throw new Error("push_previous_account");
  const suffix = pending.kind === "unregister" ? "/unregister" : "";
  try {
    const reply = await familyRequest<unknown>(
      `/v2/push/installations/${s.installationId}${suffix}`,
      pending.body,
      signal,
      pending.kind === "register" ? "PUT" : undefined,
    );
    return save(acceptPushReply(s, reply));
  } catch (cause) {
    // Only an explicit missing, expired binding can be recreated. Never turn a
    // conflict, generic 404 or unknown HTTP result into another installation.
    // A new UUID/secret prevents old payloads matching a reset generation.
    if (
      !(cause instanceof PilotApiError) ||
      cause.status !== 404 ||
      cause.code !== "push_installation_unknown" ||
      s.generation === 0 ||
      Date.parse(s.expiresAt) > Date.now()
    )
      throw cause;
    const bytes = await getRandomBytesAsync(32);
    return save({
      ...s,
      installationId: randomUUID(),
      secret: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
        "",
      ),
      generation: 0,
      enabled: false,
      categories: [],
      token: null,
      locale: null,
      pending: null,
      expiresAt: new Date(0).toISOString(),
    });
  }
}
function isDefinitivelyUnappliedRegister(
  s: PushRegistration,
  cause: unknown,
  includeAccessRejection = false,
) {
  if (s.pending?.kind !== "register" || !(cause instanceof PilotApiError))
    return false;
  // A rolled-back API rejects a newer canonical locale before applying the
  // request. If it had already applied, its operation receipt would be returned
  // before request validation, so this exact response is safe to discard.
  if (cause.status === 422 && cause.code === "invalid_input") return true;
  return (
    includeAccessRejection &&
    [403, 409].includes(cause.status) &&
    ["membership_changed", "membership_revoked", "history_changed"].includes(
      cause.code,
    )
  );
}
async function disable(s: PushRegistration, signal?: AbortSignal) {
  s = await save({ ...s, desiredEnabled: false });
  // Resolve ambiguous preceding request before advancing the generation.
  if (s.pending) {
    try {
      s = await sendPending(s, signal);
    } catch (cause) {
      // These exact non-replay server denials prove this registration never
      // applied. Preserve the earlier binding proof so it can still be revoked.
      if (!isDefinitivelyUnappliedRegister(s, cause, true)) throw cause;
      s = await save({ ...s, pending: null });
    }
  }
  if (s.generation === 0 || !s.enabled) return s;
  s = await save({
    ...s,
    pending: {
      kind: "unregister",
      body: {
        operationId: randomUUID(),
        installationSecret: s.secret,
        expectedGeneration: s.generation,
      },
    },
  });
  return sendPending(s, signal);
}
async function capabilities(
  signal: AbortSignal,
  refresh = false,
): Promise<PushCapabilities> {
  let c: PushCapabilities;
  try {
    c = await familyRequest<PushCapabilities>(
      "/v2/push/capabilities",
      undefined,
      signal,
    );
  } catch (e) {
    if (e instanceof PilotApiError && e.status === 404)
      throw new Error("push_unavailable");
    throw e;
  }
  if (
    !c ||
    (refresh ? c.backgroundRefreshEnabled !== true : !c.registrationEnabled) ||
    c.projectId !== projectId ||
    !validCategories(c.categories) ||
    (c.supportedLocales !== undefined && !validPushLocales(c.supportedLocales))
  )
    throw new Error("push_unavailable");
  return c;
}
async function token(ask: boolean, locale: PushLocale, refresh = false) {
  // iOS issues a device token without notification permission; a silent push
  // needs no permission because nothing is shown.
  if (refresh)
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("family-entries", {
      name: familyChannelNames[locale],
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  let p = await Notifications.getPermissionsAsync();
  if (ask && !p.granted) p = await Notifications.requestPermissionsAsync();
  if (
    !p.granted &&
    p.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL
  )
    throw new Error("push_permission_denied");
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}
async function configure(
  enabled: boolean,
  categories: PushCategory[],
  locale: PushLocale,
  ask: boolean,
  refresh = false,
) {
  if (
    !validCategories(categories) ||
    (enabled && categories.length === 0 && !refresh)
  )
    throw new Error("push_category_required");
  categories = pushCategories.filter((c) => categories.includes(c));
  const scope = active;
  if (!scope) throw new Error("push_refresh_required");
  const e = generation;
  let s = await read();
  const abort = new AbortController();
  network = abort;
  // Includes OS token registration: Expo's token request is not abortable, but a
  // late result is barred by the epoch and cannot create a first-party request.
  const timer = setTimeout(() => abort.abort(), 20000);
  try {
    current(e, scope);
    if (!enabled) {
      if (s) s = await disable(s, abort.signal);
      current(e, scope);
      return view(s);
    }
    const available = await capabilities(abort.signal, refresh);
    const registrationLocale = pushRegistrationLocale(
      locale,
      available.supportedLocales,
    );
    current(e, scope);
    if (s && !samePushScope(s.scope, scope)) {
      s = await disable(s, abort.signal);
      current(e, scope);
      // Reuse ownership proof and generation after explicit revocation; no token
      // theft/rebinding fallback on 409 or cross-account pending registrations.
      s = await save({
        ...s,
        scope,
        desiredCategories: categories,
        desiredEnabled: false,
      });
    }
    if (!s) {
      const bytes = await getRandomBytesAsync(32);
      current(e, scope);
      s = await save({
        schema: 1,
        binding,
        scope,
        installationId: randomUUID(),
        secret: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
          "",
        ),
        generation: 0,
        enabled: false,
        desiredEnabled: false,
        categories: [],
        desiredCategories: categories,
        expiresAt: new Date(0).toISOString(),
        token: null,
        locale: null,
        pending: null,
      });
    }
    const expoPushToken = await abortable(
      token(ask, locale, refresh),
      abort.signal,
    );
    current(e, scope);
    if (abort.signal.aborted) throw new Error("network_unavailable");
    s = await save({
      ...s,
      desiredEnabled: true,
      desiredCategories: categories,
    });
    if (s.pending) {
      try {
        s = await sendPending(s, abort.signal);
      } catch (cause) {
        // Recover a durable canonical-locale request after an API rollback.
        // The current capability response determines the replacement locale
        // (legacy en/zh or a supported canonical locale).
        if (!isDefinitivelyUnappliedRegister(s, cause)) throw cause;
        s = await save({ ...s, pending: null });
      }
    }
    current(e, scope);
    const unchanged =
      s.enabled &&
      s.token === expoPushToken &&
      s.locale === registrationLocale &&
      (s.backgroundRefresh === true) === refresh &&
      JSON.stringify(s.categories) === JSON.stringify(categories);
    if (
      unchanged &&
      Date.parse(s.expiresAt) >
        Date.now() + (refresh ? refreshRenewMs : 12 * 3600000)
    ) {
      if (!refresh) presentationSuspended = false;
      present();
      return view(s);
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      s = await save({
        ...s,
        pending: {
          kind: "register",
          body: {
            operationId: randomUUID(),
            installationSecret: s.secret,
            expectedGeneration: s.generation,
            expoPushToken,
            projectId,
            platform: Platform.OS === "ios" ? "ios" : "android",
            locale: registrationLocale,
            enabled: true,
            categories,
            familyId: scope.familyId,
            membershipId: scope.membershipId,
            historyId: scope.historyId,
            ...(refresh ? { backgroundRefresh: true as const } : {}),
          },
        },
      });
      s = await sendPending(s, abort.signal);
      current(e, scope);
      if (s.generation !== 0) break;
    }
    current(e, scope);
    if (!refresh) presentationSuspended = false;
    present();
    return view(s);
  } finally {
    clearTimeout(timer);
    if (network === abort) network = null;
  }
}
// For the background task: the saved registration, read without waiting for a
// registration change in progress. Null when it cannot be read (for example
// while the Keychain is unavailable), which makes the task do nothing.
export async function familyRefreshRegistration(): Promise<PushRegistration | null> {
  try {
    return readPushRegistration(await readItem(key), binding);
  } catch {
    return null;
  }
}
export async function loadFamilyPush(): Promise<FamilyPushView> {
  return serial(async () => view(await read()));
}
export async function configureFamilyPush(
  enabled: boolean,
  categories: PushCategory[],
  locale: PushLocale,
) {
  if (enabled && !FAMILY_ENTRY_PUSH_ENABLED) throw new Error("push_disabled");
  // Stop in-process presentation immediately on opt-out; persistence/network are
  // serialized so a delayed enable response cannot silently undo the opt-out.
  if (!enabled) {
    presentationSuspended = true;
    setFamilyPushPresentation(null, null);
  }
  return serial(() => configure(enabled, categories, locale, enabled));
}
export async function reconcileFamilyPush(locale: PushLocale) {
  if (!FAMILY_ENTRY_PUSH_ENABLED) {
    presentationSuspended = true;
    setFamilyPushPresentation(null, null);
  }
  return serial(async () => {
    let s = await read();
    // With visible alerts retired, a signed-in family member's iPhone keeps a
    // silent refresh registration instead, when the service offers it.
    if (
      !FAMILY_ENTRY_PUSH_ENABLED &&
      Platform.OS === "ios" &&
      active &&
      Date.now() >= refreshUnavailableUntil
    ) {
      if (
        s &&
        samePushScope(s.scope, active) &&
        s.desiredEnabled &&
        s.enabled &&
        s.backgroundRefresh === true &&
        !s.pending &&
        Date.parse(s.expiresAt) > Date.now() + refreshRenewMs
      )
        return view(s);
      try {
        return await configure(true, [], locale, false, true);
      } catch (cause) {
        if (!(cause instanceof Error && cause.message === "push_unavailable"))
          throw cause;
        // Off for this account or this service: remove any earlier
        // registration below, and do not ask again on every foreground.
        refreshUnavailableUntil = Date.now() + 6 * 3600000;
      }
      s = await read();
    }
    if (!s) return view(s);
    if (
      !FAMILY_ENTRY_PUSH_ENABLED &&
      !s.desiredEnabled &&
      !s.enabled &&
      !s.pending
    )
      return view(s);
    if (FAMILY_ENTRY_PUSH_ENABLED && !active) return view(s);
    if (
      !FAMILY_ENTRY_PUSH_ENABLED ||
      !samePushScope(s.scope, active) ||
      !s.desiredEnabled
    ) {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 5000);
      try {
        return view(await disable(s, abort.signal));
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      return await configure(true, s.desiredCategories, locale, false);
    } catch (cause) {
      if (cause instanceof Error && cause.message === "push_permission_denied")
        await save({ ...((await read()) ?? s), desiredEnabled: false });
      throw cause;
    }
  });
}
export async function prepareFamilyPushLogout(): Promise<void> {
  presentationSuspended = true;
  setFamilyPushPresentation(null, null);
  network?.abort();
  await serial(async () => {
    let s = await read();
    if (!s) return;
    s = await save({ ...s, desiredEnabled: false });
    setFamilyPushPresentation(null, null);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 3000);
    try {
      await disable(s, abort.signal);
    } finally {
      clearTimeout(timer);
      setFamilyPushPresentation(null, null);
    }
  });
}

/** Moves this module's Keychain record to after-first-unlock (see keychain). */
export async function moveKeychainRecords(): Promise<void> {
  await moveEarlierItem(key);
}
