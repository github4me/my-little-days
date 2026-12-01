import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import { familyConfig } from "./config";
import type { PilotIdentity } from "./identity";
import type { SharingOrigin } from "./pilotState";
import type { FamilyCacheGuard } from "./auth";
export type { FamilyCacheGuard } from "./auth";

type StoredTokens = {
  binding: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
};
const key = "my-little-days.family-pilot.tokens";
const identityKey = "my-little-days.family-pilot.identity";
const logoutKey = "my-little-days.family-pilot.signed-out";
const guardKey = "my-little-days.family-pilot.cache-guard";
// A device session is issued by the family service after one verified Microsoft
// sign-in. Microsoft limits an email-code sign-in to 24 hours; the device session
// is what keeps this phone signed in after that. See docs/FAMILY-API-CONTRACT.md.
const deviceKey = "my-little-days.family-pilot.device-session";
type StoredDeviceSession = {
  binding: string;
  credential: string;
  accessToken: string;
  accessExpiresAt: number;
  // Until when the service treats this session's email as recently verified.
  verifiedUntil: number;
};
type DeviceGrant = {
  credential: string;
  accessToken: string;
  accessExpiresIn: number;
  verifiedFor: number;
};
const binding = JSON.stringify(familyConfig);
const options = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
let refresh: Promise<string> | null = null;
let generation = 0;
let signedOut = false;
let reauthenticationUser: string | null = null;
// The service answered that it has no device sessions (an older API, or the
// feature is off). Asked again after the next launch.
let deviceUnsupported = false;
let deviceRetryAt = 0;
// An access token that must be exchanged before any further use: the service
// refused it, or a fresh answer from the service is needed.
let rejectedAccess: string | null = null;
// Order native mutations across refresh, login and logout. An obsolete write
// must finish before the replacement session is stored, never erase it later.
let mutations: Promise<void> = Promise.resolve();
function mutate<T>(work: () => Promise<T>): Promise<T> {
  const result = mutations.then(work);
  mutations = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
const config = () => {
  if (!familyConfig) throw new Error("not_configured");
  return familyConfig;
};
const nonempty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
function validOrigin(value: unknown): value is SharingOrigin {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const origin = value as Partial<SharingOrigin>;
  return [
    origin.userId,
    origin.familyId,
    origin.membershipId,
    origin.historyId,
  ].every(nonempty);
}
// Parsing is side-effect free: a delayed read from an old session must never
// restore its barrier after an explicit replacement login has cleared it.
async function readCacheGuard(
  userId?: string,
): Promise<FamilyCacheGuard | null> {
  const raw = await SecureStore.getItemAsync(guardKey, options);
  if (raw === null) return null;
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("local_data_invalid");
  }
  if (
    !value ||
    value.schema !== 1 ||
    value.binding !== binding ||
    !nonempty(value.userId) ||
    (userId !== undefined && value.userId !== userId) ||
    typeof value.reauthRequired !== "boolean" ||
    (value.origin !== null &&
      (!validOrigin(value.origin) || value.origin.userId !== value.userId))
  ) {
    throw new Error("local_data_invalid");
  }
  return {
    userId: value.userId,
    reauthRequired: value.reauthRequired,
    origin: value.origin,
  };
}
async function writeCacheGuard(guard: FamilyCacheGuard): Promise<void> {
  await SecureStore.setItemAsync(
    guardKey,
    JSON.stringify({ schema: 1, binding, ...guard }),
    options,
  );
}
// Used inside the mutation queue only. If one storage operation fails, another
// may still durably deny stale cache on restart. Never erase recovery identity.
async function invalidateStoredSession(): Promise<void> {
  try {
    await SecureStore.setItemAsync(logoutKey, binding, options);
    signedOut = true;
  } catch {
    try {
      await SecureStore.deleteItemAsync(key, options);
    } catch {
      /* Memory barrier still denies this process if all native writes fail. */
    }
  }
}
export async function loadCacheGuard(
  userId: string,
): Promise<FamilyCacheGuard | null> {
  if (!nonempty(userId)) throw new Error("local_data_invalid");
  const current = generation;
  return mutate(async () => {
    if (current !== generation || signedOut) throw new Error("session_changed");
    const guard = await readCacheGuard(userId);
    if (current !== generation || signedOut) throw new Error("session_changed");
    if (guard?.reauthRequired) reauthenticationUser = guard.userId;
    return guard;
  });
}
export async function markReauthenticationRequired(
  userId: string,
): Promise<void> {
  if (!nonempty(userId)) throw new Error("local_data_invalid");
  // Invalidate network responses before waiting for native storage. Identity is
  // retained so the account remains recognizable while explicit login is needed.
  reauthenticationUser = userId;
  generation++;
  refresh = null;
  await mutate(async () => {
    let origin: SharingOrigin | null = null;
    try {
      origin = (await readCacheGuard(userId))?.origin ?? null;
    } catch {
      /* A new deny marker repairs malformed guard data. */
    }
    try {
      await writeCacheGuard({ userId, reauthRequired: true, origin });
    } catch (error) {
      // Best-effort fallback: a failed guard write must not silently restore the
      // cached session next launch if another local invalidation can succeed.
      await invalidateStoredSession();
      throw error;
    }
  });
}
export async function saveCacheOrigin(origin: SharingOrigin): Promise<void> {
  if (!validOrigin(origin)) throw new Error("local_data_invalid");
  const current = generation;
  await mutate(async () => {
    if (current !== generation || signedOut) throw new Error("session_changed");
    const existing = await readCacheGuard(origin.userId);
    if (reauthenticationUser || existing?.reauthRequired)
      throw new Error("sign_in_required");
    if (current !== generation) throw new Error("session_changed");
    try {
      await writeCacheGuard({
        userId: origin.userId,
        reauthRequired: false,
        origin,
      });
    } catch (error) {
      // The previously stored history is no longer safe evidence of the newly
      // observed origin. Deny cached startup rather than reviving it on restart.
      reauthenticationUser = origin.userId;
      if (current === generation) generation++;
      refresh = null;
      await invalidateStoredSession();
      throw error;
    }
    if (current !== generation) throw new Error("session_changed");
  });
}
async function load(): Promise<StoredTokens | null> {
  await mutations;
  if (signedOut) return null;
  // A failed credential erase must not restore a signed-out session after process death.
  if ((await SecureStore.getItemAsync(logoutKey, options)) === binding) {
    signedOut = true;
    return null;
  }
  const raw = await SecureStore.getItemAsync(key, options);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as StoredTokens;
    return data.binding === binding &&
      typeof data.accessToken === "string" &&
      Number.isFinite(data.expiresAt)
      ? data
      : null;
  } catch {
    return null;
  }
}
async function store(
  token: AuthSession.TokenResponse,
  expectedGeneration: number,
  previousRefresh?: string,
  replaceIdentity = false,
) {
  return mutate(async () => {
    if (generation !== expectedGeneration) throw new Error("session_changed");
    if (!token.accessToken) throw new Error("sign_in_required");
    if (replaceIdentity) {
      await SecureStore.deleteItemAsync(identityKey, options);
      // An explicit login starts a new device session, also for the same account.
      await discardDeviceSession();
    }
    if (generation !== expectedGeneration) throw new Error("session_changed");
    await SecureStore.setItemAsync(
      key,
      JSON.stringify({
        binding,
        accessToken: token.accessToken,
        refreshToken: token.refreshToken ?? previousRefresh,
        expiresAt: (token.issuedAt + (token.expiresIn ?? 300)) * 1000,
      } satisfies StoredTokens),
      options,
    );
    if (generation !== expectedGeneration) {
      // Still inside the mutation queue: no newer session can be written yet.
      // A known-expiry barrier keeps the local session recognizable, but never
      // permits this refreshed token to be returned or used without new login.
      if (replaceIdentity || signedOut || !reauthenticationUser)
        await SecureStore.deleteItemAsync(key, options);
      throw new Error("session_changed");
    }
    if (replaceIdentity) {
      // Only a successful, explicit new login can remove the durable logout barrier.
      await SecureStore.deleteItemAsync(logoutKey, options);
      if (generation !== expectedGeneration) throw new Error("session_changed");
      await SecureStore.deleteItemAsync(guardKey, options);
      if (generation !== expectedGeneration) throw new Error("session_changed");
      reauthenticationUser = null;
      signedOut = false;
    }
  });
}
export async function hasSession(): Promise<boolean> {
  return !!(await load());
}
// The Microsoft-hosted email-code sign-in. Returns tokens; stores nothing.
async function authorize(
  c: NonNullable<typeof familyConfig>,
  emailHint?: string,
): Promise<AuthSession.TokenResponse> {
  const discovery = await AuthSession.fetchDiscoveryAsync(c.authority);
  const redirectUri = AuthSession.makeRedirectUri({
    native: "mylittledays://auth",
  });
  const request = new AuthSession.AuthRequest({
    clientId: c.clientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    scopes: ["openid", "profile", "offline_access", c.scope],
    prompt: AuthSession.Prompt.Login,
    ...(emailHint ? { extraParams: { login_hint: emailHint } } : {}),
  });
  const result = await request.promptAsync(discovery);
  if (result.type === "cancel" || result.type === "dismiss")
    throw new Error("sign_in_cancelled");
  if (result.type !== "success" || !result.params.code || !request.codeVerifier)
    throw new Error("sign_in_failed");
  return AuthSession.exchangeCodeAsync(
    {
      clientId: c.clientId,
      code: result.params.code,
      redirectUri,
      extraParams: { code_verifier: request.codeVerifier },
    },
    discovery,
  );
}
export async function signIn(emailHint?: string): Promise<void> {
  const c = config(),
    current = ++generation;
  refresh = null;
  const token = await authorize(c, emailHint);
  // A newly authenticated account must be server-identified before cached data is shown.
  await store(token, current, undefined, true);
}
export async function signOut(): Promise<void> {
  generation++;
  signedOut = true;
  refresh = null;
  await mutate(async () => {
    let markerFailed = false;
    try {
      await SecureStore.setItemAsync(logoutKey, binding, options);
    } catch {
      markerFailed = true;
    }
    const results = await Promise.allSettled([
      SecureStore.deleteItemAsync(key, options),
      SecureStore.deleteItemAsync(identityKey, options),
      discardDeviceSession(),
    ]);
    if (markerFailed || results.some((result) => result.status === "rejected"))
      throw new Error("sign_out_failed");
  });
  // A future login explicitly prompts again; we do not claim to revoke all
  // Entra browser/device sessions or log the user out of other applications.
}
export async function loadIdentity(): Promise<PilotIdentity | null> {
  const current = generation;
  if (!(await load())) return null;
  const raw = await SecureStore.getItemAsync(identityKey, options);
  if (current !== generation || signedOut) return null;
  try {
    const value = raw ? JSON.parse(raw) : null;
    return value?.binding === binding &&
      typeof value.identity?.user?.id === "string" &&
      Array.isArray(value.identity.families)
      ? value.identity
      : null;
  } catch {
    return null;
  }
}
export async function saveIdentity(identity: PilotIdentity): Promise<void> {
  const current = generation;
  await mutate(async () => {
    if (current !== generation || signedOut) throw new Error("session_changed");
    try {
      await SecureStore.setItemAsync(
        identityKey,
        JSON.stringify({ binding, identity }),
        options,
      );
    } catch (error) {
      // A fresh identity may revoke membership or narrow permissions. If it
      // cannot be stored, the older cached grants must not revive on restart.
      reauthenticationUser = identity.user.id;
      if (current === generation) generation++;
      refresh = null;
      await invalidateStoredSession();
      throw error;
    }
    if (current !== generation) {
      if (signedOut || reauthenticationUser !== identity.user.id)
        await SecureStore.deleteItemAsync(identityKey, options);
      throw new Error("session_changed");
    }
  });
}
// Expo's discovery/refresh helpers do not accept an AbortSignal. Bound each
// await against the same deadline so a hung SDK request cannot retain the
// shared refresh lock forever. Late results cannot advance to refresh/store.
async function tokenNetworkStep<T>(
  work: () => Promise<T>,
  deadline: number,
): Promise<T> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new Error("network_unavailable");
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("network_unavailable")),
        remaining,
      );
    });
    return await Promise.race([work(), timedOut]);
  } finally {
    clearTimeout(timer);
  }
}

function parseDeviceGrant(value: unknown): DeviceGrant | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const grant = value as Partial<DeviceGrant> & { schemaVersion?: unknown };
  return grant.schemaVersion === 1 &&
    typeof grant.credential === "string" &&
    /^ldc1\.[A-Za-z0-9._-]{100,160}$/.test(grant.credential) &&
    typeof grant.accessToken === "string" &&
    /^lda1\.[A-Za-z0-9._-]{60,100}$/.test(grant.accessToken) &&
    typeof grant.accessExpiresIn === "number" &&
    grant.accessExpiresIn >= 120 &&
    grant.accessExpiresIn <= 3600 &&
    typeof grant.verifiedFor === "number" &&
    grant.verifiedFor >= 0 &&
    grant.verifiedFor <= 3600
    ? {
        credential: grant.credential,
        accessToken: grant.accessToken,
        accessExpiresIn: grant.accessExpiresIn,
        verifiedFor: grant.verifiedFor,
      }
    : null;
}
// Unreadable or foreign data is treated as no device session; it is never erased
// here, so a Keychain that is locked for a moment cannot sign this phone out.
async function loadDeviceSession(): Promise<StoredDeviceSession | null> {
  await mutations;
  const raw = await SecureStore.getItemAsync(deviceKey, options);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as StoredDeviceSession;
    return data.binding === binding &&
      typeof data.credential === "string" &&
      typeof data.accessToken === "string" &&
      Number.isFinite(data.accessExpiresAt) &&
      Number.isFinite(data.verifiedUntil)
      ? data
      : null;
  } catch {
    return null;
  }
}
// Inside the mutation queue only.
async function discardDeviceSession(): Promise<void> {
  rejectedAccess = null;
  let credential: string | null = null;
  try {
    const raw = await SecureStore.getItemAsync(deviceKey, options);
    const data = raw ? (JSON.parse(raw) as StoredDeviceSession) : null;
    if (data?.binding === binding && typeof data.credential === "string")
      credential = data.credential;
  } catch {
    /* Deleting below is what matters locally. */
  }
  await SecureStore.deleteItemAsync(deviceKey, options);
  // Best effort and never awaited: signing out must work offline. An unreachable
  // service keeps a session this phone can no longer use until it expires.
  if (credential)
    void deviceRequest(
      "/v1/device-sessions/revoke",
      credential,
      undefined,
      Date.now() + 10_000,
    ).catch(() => {});
}
async function storeDeviceSession(
  grant: DeviceGrant,
  expectedGeneration: number,
): Promise<void> {
  await mutate(async () => {
    if (generation !== expectedGeneration || signedOut)
      throw new Error("session_changed");
    const now = Date.now();
    await SecureStore.setItemAsync(
      deviceKey,
      JSON.stringify({
        binding,
        credential: grant.credential,
        accessToken: grant.accessToken,
        accessExpiresAt: now + grant.accessExpiresIn * 1000,
        verifiedUntil: now + grant.verifiedFor * 1000,
      } satisfies StoredDeviceSession),
      options,
    );
    if (generation !== expectedGeneration || signedOut) {
      // Still inside the mutation queue: a session issued for a login that has
      // since ended must not outlive it.
      await SecureStore.deleteItemAsync(deviceKey, options);
      throw new Error("session_changed");
    }
  });
}
async function deviceRequest(
  path: string,
  bearer: string,
  body: unknown,
  deadline: number,
): Promise<{ status: number; value: unknown }> {
  const cancel = new AbortController();
  try {
    return await tokenNetworkStep(async () => {
      const response = await fetch(`${config().apiUrl}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearer}`,
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: cancel.signal,
        redirect: "error",
      });
      return {
        status: response.status,
        value: await response.json().catch(() => null),
      };
    }, deadline);
  } catch {
    cancel.abort();
    throw new Error("network_unavailable");
  }
}
// Exchanges the long-lived credential for a fresh access token when needed.
// Only the service's explicit refusal ends the session; anything else is a
// connection problem and leaves it in place.
async function deviceAccess(
  device: StoredDeviceSession,
  current: number,
  deadline: number,
): Promise<string> {
  if (
    device.accessExpiresAt > Date.now() + 60_000 &&
    device.accessToken !== rejectedAccess
  )
    return device.accessToken;
  const response = await deviceRequest(
    "/v1/device-sessions/token",
    device.credential,
    undefined,
    deadline,
  );
  if (reauthenticationUser) throw new Error("sign_in_required");
  if (current !== generation || signedOut) throw new Error("session_changed");
  if (response.status === 401) {
    // Signed out everywhere, unused for too long, or a copy of the credential
    // was used. This phone must verify its email again.
    await mutate(async () => {
      if (current !== generation || signedOut) return;
      await SecureStore.deleteItemAsync(deviceKey, options);
      // The refusal must hold: a Microsoft token that happens to be valid still
      // must not quietly start a new session. Keep the entry so this account
      // stays recognisable, but leave nothing in it that grants access.
      const raw = await SecureStore.getItemAsync(key, options);
      if (raw)
        await SecureStore.setItemAsync(
          key,
          JSON.stringify({
            binding,
            accessToken: "",
            expiresAt: 0,
          } satisfies StoredTokens),
          options,
        );
    });
    throw new Error("sign_in_required");
  }
  const grant =
    response.status === 200 ? parseDeviceGrant(response.value) : null;
  if (!grant) throw new Error("network_unavailable");
  await storeDeviceSession(grant, current);
  if (reauthenticationUser) throw new Error("sign_in_required");
  return grant.accessToken;
}
// Asks the service for a device session with a valid Microsoft token. Never
// fails the caller: without one, the Microsoft token is used as before.
async function startDeviceSession(
  microsoft: string,
  current: number,
  deadline: number,
): Promise<string | null> {
  if (deviceUnsupported || Date.now() < deviceRetryAt) return null;
  let response: { status: number; value: unknown };
  try {
    response = await deviceRequest(
      "/v1/device-sessions",
      microsoft,
      undefined,
      Math.min(deadline, Date.now() + 8000),
    );
  } catch {
    deviceRetryAt = Date.now() + 60_000;
    return null;
  }
  if (reauthenticationUser) throw new Error("sign_in_required");
  if (current !== generation || signedOut) throw new Error("session_changed");
  if (response.status === 404) {
    deviceUnsupported = true;
    return null;
  }
  const grant =
    response.status === 200 ? parseDeviceGrant(response.value) : null;
  if (!grant) {
    // A refusal here is reported, with its real reason, by the request the
    // caller is about to make with the Microsoft token.
    deviceRetryAt = Date.now() + 60_000;
    return null;
  }
  await storeDeviceSession(grant, current);
  if (reauthenticationUser) throw new Error("sign_in_required");
  return grant.accessToken;
}
/**
 * The family service refused this access token (401). Returns true when it is a
 * device access token: the next getAccessToken() exchanges the credential, so
 * the caller may repeat its request once. A Microsoft token returns false.
 */
export function rejectAccessToken(token: string): boolean {
  if (!token.startsWith("lda1.")) return false;
  rejectedAccess = token;
  return true;
}
/**
 * Whether an irreversible operation would be refused until the account's email
 * is verified again. The service is asked each time (one credential exchange),
 * so the answer does not depend on this phone's clock. False while this phone
 * still uses a Microsoft token, which is itself proof of a recent verification.
 * Throws when the service cannot be reached: nothing irreversible is started
 * on a guess.
 */
export async function verificationRequired(): Promise<boolean> {
  const device = await loadDeviceSession();
  if (!device) return false;
  rejectedAccess = device.accessToken;
  await getAccessToken();
  const current = await loadDeviceSession();
  // Two minutes must remain, so the operation that follows cannot outlast it.
  return !current || current.verifiedUntil <= Date.now() + 120_000;
}
/**
 * Verifies the signed-in account's email again without changing the session.
 * The service accepts the verification only for the same account.
 */
export async function verifyIdentity(emailHint?: string): Promise<void> {
  const c = config(),
    current = generation;
  if (!(await loadDeviceSession())) return;
  let token: AuthSession.TokenResponse;
  try {
    token = await authorize(c, emailHint);
  } catch (error) {
    throw new Error(
      (error as Error | null)?.message === "sign_in_cancelled"
        ? "verification_cancelled"
        : "verification_failed",
    );
  }
  if (current !== generation || signedOut) throw new Error("session_changed");
  const access = await getAccessToken();
  const response = await deviceRequest(
    "/v1/device-sessions/verification",
    token.accessToken,
    { accessToken: access },
    Date.now() + 15000,
  );
  if (current !== generation || signedOut) throw new Error("session_changed");
  const verifiedFor = (response.value as { verifiedFor?: unknown } | null)
    ?.verifiedFor;
  if (
    response.status === 200 &&
    typeof verifiedFor === "number" &&
    verifiedFor > 0 &&
    verifiedFor <= 3600
  ) {
    await mutate(async () => {
      if (current !== generation || signedOut)
        throw new Error("session_changed");
      const raw = await SecureStore.getItemAsync(deviceKey, options);
      if (!raw) throw new Error("session_changed");
      await SecureStore.setItemAsync(
        deviceKey,
        JSON.stringify({
          ...(JSON.parse(raw) as StoredDeviceSession),
          verifiedUntil: Date.now() + verifiedFor * 1000,
        }),
        options,
      );
    });
    return;
  }
  const code = (response.value as { code?: unknown } | null)?.code;
  // The code was entered for a different account than the one signed in here.
  if (response.status === 403 && code === "account_mismatch")
    throw new Error("verification_account_mismatch");
  if (
    response.status >= 400 &&
    response.status < 500 &&
    response.status !== 429
  )
    throw new Error("verification_failed");
  throw new Error("network_unavailable");
}

export async function getAccessToken(): Promise<string> {
  if (refresh) return refresh;
  const current = generation;
  const deadline = Date.now() + 15000;
  const work = async () => {
    const c = config(),
      token = await load();
    if (!token || current !== generation) throw new Error("sign_in_required");
    await mutations;
    const guard = await readCacheGuard();
    if (current !== generation || signedOut)
      throw new Error("sign_in_required");
    if (guard?.reauthRequired) reauthenticationUser = guard.userId;
    if (reauthenticationUser) throw new Error("sign_in_required");
    // Once this phone has a device session, that session is the sign-in. The
    // Microsoft token below is used only until one exists.
    const device = await loadDeviceSession();
    if (current !== generation || signedOut)
      throw new Error("sign_in_required");
    if (device) return deviceAccess(device, current, deadline);
    if (token.expiresAt > Date.now() + 60_000)
      return (
        (await startDeviceSession(token.accessToken, current, deadline)) ??
        token.accessToken
      );
    if (!token.refreshToken) throw new Error("sign_in_required");
    const discovery = await tokenNetworkStep(
      () => AuthSession.fetchDiscoveryAsync(c.authority),
      deadline,
    );
    if (reauthenticationUser || current !== generation || signedOut)
      throw new Error("sign_in_required");
    let microsoft: string;
    try {
      const updated = await tokenNetworkStep(
        () =>
          AuthSession.refreshAsync(
            {
              clientId: c.clientId,
              refreshToken: token.refreshToken,
              scopes: ["openid", "profile", "offline_access", c.scope],
            },
            discovery,
          ),
        deadline,
      );
      await store(updated, current, token.refreshToken);
      if (reauthenticationUser || current !== generation || signedOut)
        throw new Error("sign_in_required");
      microsoft = updated.accessToken;
    } catch (error) {
      if (reauthenticationUser) throw new Error("sign_in_required");
      if (current !== generation || signedOut)
        throw new Error("session_changed");
      // OAuth service outages use TokenError too. Keep the saved session
      // available for the controller's existing connection retry flow.
      if (
        error instanceof AuthSession.TokenError &&
        !["temporarily_unavailable", "server_error"].includes(error.code)
      )
        throw new Error("sign_in_required");
      throw new Error("network_unavailable");
    }
    return (
      (await startDeviceSession(microsoft, current, deadline)) ?? microsoft
    );
  };
  const pending = work();
  refresh = pending;
  try {
    return await pending;
  } finally {
    if (refresh === pending) refresh = null;
  }
}
