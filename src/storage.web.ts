import { initialState, State, validateState } from "./domain";
import {
  assertSinglePersonalChild,
  childStorageKey,
  newPersonalChild,
  personalChildPrefix,
  primaryArchiveKey,
  primaryChildId,
  primaryRemovalKey,
  readPersonalChild,
  updatePersonalChildArchive,
  type PersonalChild,
} from "./personalChildren";
import type { WatchCommand } from "./watchProtocol";
export async function loadWatchWorkspace(_childId?: string): Promise<string> {
  throw new Error("native_required");
}
export async function savePersonalWatchCommand(
  _command: WatchCommand,
): Promise<never> {
  throw new Error("native_required");
}
import { personalWrite, personalMaintenance } from "./personalWrites";
export {
  setPersonalStorageBlocked,
  drainPersonalStorageWrites,
} from "./personalWrites";
import {
  parseReminderSettings,
  type ReminderSettings,
} from "./reminderSettings";
import {
  normalizeLanguagePreference,
  type LanguagePreference,
} from "./locales";
import { parseRecordView, type RecordView } from "./recordCalendar";
import { isBottleCapacity, parseBottleCapacity } from "./bottleCapacity";
import {
  parseRecordExpansionDefaults,
  type RecordExpansionDefaults,
} from "./recordPreferences";
import {
  parsePlayFavorites,
  playCheckinKey,
  parsePlaySelection,
  type PlaySelection,
} from "./learning";
const KEY = "little-days-v1";
async function writePersonalValue(
  key: string,
  value: string | null,
): Promise<void> {
  return personalWrite(async () => {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  });
}
export async function loadBottleCapacity(): Promise<number> {
  return parseBottleCapacity(localStorage.getItem(KEY + "-bottle-capacity"));
}
export async function saveBottleCapacity(value: number): Promise<void> {
  if (!isBottleCapacity(value)) throw new Error("bottle_capacity_invalid");
  localStorage.setItem(KEY + "-bottle-capacity", String(value));
}
export async function loadRecordView(): Promise<RecordView> {
  return parseRecordView(localStorage.getItem(KEY + "-record-view"));
}
export async function saveRecordView(value: RecordView): Promise<void> {
  localStorage.setItem(KEY + "-record-view", parseRecordView(value));
}
export async function loadRecordExpansionDefaults(): Promise<RecordExpansionDefaults> {
  return parseRecordExpansionDefaults(
    localStorage.getItem(KEY + "-record-expansion-defaults"),
  );
}
export async function saveRecordExpansionDefaults(
  value: RecordExpansionDefaults,
): Promise<void> {
  localStorage.setItem(
    KEY + "-record-expansion-defaults",
    JSON.stringify(parseRecordExpansionDefaults(value)),
  );
}
export async function loadPlaySelection(
  childId = primaryChildId,
): Promise<PlaySelection> {
  const raw = localStorage.getItem(personalKey("play-selection", childId));
  return raw === null
    ? { included: await loadPlayFavorites(childId), excluded: [] }
    : parsePlaySelection(raw);
}
export async function savePlaySelection(
  value: PlaySelection,
  childId = primaryChildId,
): Promise<void> {
  await writePersonalValue(
    personalKey("play-selection", childId),
    JSON.stringify(parsePlaySelection(JSON.stringify(value))),
  );
}
export async function loadPlayCheckins(
  day: string,
  childId = primaryChildId,
): Promise<string[]> {
  return parsePlayFavorites(
    localStorage.getItem(personalKey(playCheckinKey(day), childId)),
  );
}
export async function loadAllPlayCheckins(
  childId = primaryChildId,
): Promise<{ day: string; ids: string[] }[]> {
  const prefix = personalKey("play-checkins-", childId);
  const keys = Array.from({ length: localStorage.length }, (_, index) =>
    localStorage.key(index),
  )
    .filter((key): key is string => key !== null && key.startsWith(prefix))
    .sort();
  return keys.map((key) => {
    const day = key.slice(prefix.length);
    playCheckinKey(day);
    const ids: unknown = JSON.parse(localStorage.getItem(key)!);
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))
      throw new Error("Invalid play check-ins");
    return { day, ids: [...new Set(ids as string[])].sort() };
  });
}
export async function savePlayCheckins(
  day: string,
  ids: string[],
  childId = primaryChildId,
): Promise<void> {
  await writePersonalValue(
    personalKey(playCheckinKey(day), childId),
    JSON.stringify(parsePlayFavorites(JSON.stringify(ids))),
  );
}
export async function loadPlayFavorites(
  childId = primaryChildId,
): Promise<string[]> {
  return parsePlayFavorites(
    localStorage.getItem(personalKey("play-favorites", childId)),
  );
}
export async function savePlayFavorites(ids: string[]): Promise<void> {
  await writePersonalValue(
    KEY + "-play-favorites",
    JSON.stringify(parsePlayFavorites(JSON.stringify(ids))),
  );
}
const personalKey = (key: string, childId = primaryChildId) =>
  KEY +
  (key === "state" && childId === primaryChildId
    ? ""
    : "-" + childStorageKey(key, childId));

function additionalChildKeys() {
  return Array.from({ length: localStorage.length }, (_, index) =>
    localStorage.key(index),
  )
    .filter(
      (key): key is string =>
        key !== null &&
        key.startsWith(KEY + "-" + personalChildPrefix) &&
        key.endsWith(":state"),
    )
    .sort();
}

export async function listPersonalChildren(): Promise<PersonalChild[]> {
  function summary(id: string, raw: string | null): PersonalChild {
    const primary = id === primaryChildId;
    let value;
    try {
      value = raw === null ? null : JSON.parse(raw);
    } catch {
      // The selected state's own read reports corruption, without blocking the roster.
    }
    const profile = (primary ? value : value?.state)?.profile;
    return {
      id,
      name: typeof profile?.name === "string" ? profile.name : "",
      birthDate:
        typeof profile?.birthDate === "string" ? profile.birthDate : "",
      sex:
        profile?.sex === "male" || profile?.sex === "female"
          ? profile.sex
          : "unspecified",
      archived: primary ? primaryChildArchived() : value?.archived === true,
    };
  }
  const primary = localStorage.getItem(KEY);
  const primaryRemoved = primaryChildRemoved();
  return [
    ...(primaryRemoved
      ? []
      : [
          primary === null
            ? {
                id: primaryChildId,
                name: initialState.profile.name,
                birthDate: "",
                sex: initialState.profile.sex,
                archived: primaryChildArchived(),
              }
            : summary(primaryChildId, primary),
        ]),
    ...additionalChildKeys().map((key) =>
      summary(
        key.slice((KEY + "-" + personalChildPrefix).length, -":state".length),
        localStorage.getItem(key),
      ),
    ),
  ];
}

function primaryChildArchived() {
  return localStorage.getItem(personalKey(primaryArchiveKey)) !== null;
}
function primaryChildRemoved() {
  return localStorage.getItem(personalKey(primaryRemovalKey)) !== null;
}
function primaryChildUnavailable() {
  return primaryChildArchived() || primaryChildRemoved();
}

// See storage.ts: joining needs at most the original profile, and a device
// whose only profile was permanently removed has nothing left to lose.
export async function ensureLegacyFamilyActivationSupported() {
  assertSinglePersonalChild(additionalChildKeys().length > 0);
  if (primaryChildArchived() && !primaryChildRemoved())
    throw new Error("personal_child_archived");
}

export async function loadSelectedPersonalChild() {
  return localStorage.getItem(personalKey("selected-child")) ?? primaryChildId;
}

export async function selectPersonalChild(childId: string) {
  return personalWrite(async () => {
    await loadState(childId);
    localStorage.setItem(personalKey("selected-child"), childId);
  });
}

export async function createPersonalChild(profile: State["profile"]) {
  const child = newPersonalChild(profile);
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const id = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
  await personalWrite(async () => {
    localStorage.setItem(personalKey("state", id), JSON.stringify(child));
  });
  return id;
}

export async function setPersonalChildArchived(
  childId: string,
  archived: boolean,
) {
  const key = personalKey("state", childId);
  await personalWrite(async () => {
    if (childId === primaryChildId) {
      if (primaryChildRemoved()) throw new Error("child_unavailable");
      if (archived === primaryChildArchived()) return;
      const marker = personalKey(primaryArchiveKey);
      if (archived) {
        updatePersonalChildArchive(
          { state: await loadState(), archived: false },
          true,
        );
        localStorage.setItem(marker, "true");
      } else localStorage.removeItem(marker);
      return;
    }
    const child = updatePersonalChildArchive(
      readPersonalChild(localStorage.getItem(key)),
      archived,
    );
    localStorage.setItem(key, JSON.stringify(child));
  });
}

function assertPersonalChildRemovableNow(childId: string) {
  // A hidden child stays removable; see the matching guard in storage.ts.
  if (childId === primaryChildId) {
    if (primaryChildRemoved()) throw new Error("child_unavailable");
    updatePersonalChildArchive(
      {
        state: (() => {
          const raw = localStorage.getItem(KEY);
          return raw ? validateState(JSON.parse(raw)) : initialState;
        })(),
        archived: false,
      },
      true,
    );
    return;
  }
  updatePersonalChildArchive(
    readPersonalChild(localStorage.getItem(personalKey("state", childId))),
    true,
  );
}

export async function assertPersonalChildRemovable(childId: string) {
  return personalWrite(async () => assertPersonalChildRemovableNow(childId));
}

export async function removePersonalChildData(childId: string) {
  return personalWrite(async () => {
    assertPersonalChildRemovableNow(childId);
    const selected = localStorage.getItem(personalKey("selected-child"));
    if (selected === childId)
      localStorage.removeItem(personalKey("selected-child"));
    if (childId === primaryChildId) {
      const scoped = new Set([
        KEY,
        personalKey(primaryArchiveKey),
        personalKey("watch-workspace"),
        personalKey("watch-ledger"),
        personalKey("recovery"),
        personalKey("play-selection"),
        personalKey("play-favorites"),
        personalKey("reminder-settings"),
        personalKey("auto-feed-reminder"),
        personalKey("avatar-uri"),
      ]);
      for (const key of Array.from(
        { length: localStorage.length },
        (_, index) => localStorage.key(index),
      ))
        if (key && (scoped.has(key) || key.startsWith(KEY + "-play-checkins-")))
          localStorage.removeItem(key);
      localStorage.setItem(personalKey(primaryRemovalKey), "true");
      return;
    }
    const prefix = KEY + "-" + personalChildPrefix + childId + ":";
    for (const key of Array.from({ length: localStorage.length }, (_, index) =>
      localStorage.key(index),
    ))
      if (key?.startsWith(prefix)) localStorage.removeItem(key);
  });
}

export async function loadState(childId = primaryChildId): Promise<State> {
  if (childId === primaryChildId && primaryChildUnavailable())
    throw new Error("child_unavailable");
  const raw = localStorage.getItem(personalKey("state", childId));
  if (childId !== primaryChildId) {
    const child = readPersonalChild(raw);
    if (child.archived) throw new Error("child_unavailable");
    return child.state;
  }
  return raw ? validateState(JSON.parse(raw)) : structuredClone(initialState);
}

// Family creation reviews and uploads every child on this device, including a
// hidden one. This read never unhides a profile or makes it writable.
export async function loadPersonalChildForSeed(
  childId = primaryChildId,
): Promise<{ state: State; archived: boolean }> {
  const raw = localStorage.getItem(personalKey("state", childId));
  if (childId !== primaryChildId) return readPersonalChild(raw);
  if (primaryChildRemoved()) throw new Error("child_unavailable");
  return {
    state: raw ? validateState(JSON.parse(raw)) : structuredClone(initialState),
    archived: primaryChildArchived(),
  };
}

export async function saveState(
  state: State,
  recovery = false,
  childId = primaryChildId,
) {
  const checked = validateState(state);
  const key = personalKey("state", childId);
  return personalWrite(async () => {
    const old = localStorage.getItem(key);
    const child = childId === primaryChildId ? null : readPersonalChild(old);
    if (
      child?.archived ||
      (childId === primaryChildId && primaryChildUnavailable())
    )
      throw new Error("child_unavailable");
    if (recovery)
      localStorage.setItem(
        personalKey("recovery", childId),
        child
          ? JSON.stringify(child.state)
          : (old ?? JSON.stringify(initialState)),
      );
    localStorage.setItem(
      key,
      JSON.stringify(child ? { ...child, state: checked } : checked),
    );
  });
}

export async function loadRecovery(
  childId = primaryChildId,
): Promise<State | null> {
  const raw = localStorage.getItem(personalKey("recovery", childId));
  return raw ? validateState(JSON.parse(raw)) : null;
}

// The family activation journal remains pending until every removal succeeds.
// localStorage has no multi-key transaction; repeating this cleanup is idempotent.
export async function clearPersonalForFamilyActivation(
  created = false,
): Promise<void> {
  return personalMaintenance(async () => {
    // See storage.ts: only a family created on this device, whose seed covered
    // every child here, may clear more than one personal profile.
    if (!created) await ensureLegacyFamilyActivationSupported();
    const keep = new Set([
      KEY + "-dark",
      KEY + "-language",
      KEY + "-record-view",
      KEY + "-record-expansion-defaults",
      KEY + "-bottle-capacity",
    ]);
    const keys = Array.from({ length: localStorage.length }, (_, i) =>
      localStorage.key(i),
    );
    for (const key of keys) {
      if (key && (key === KEY || key.startsWith(KEY + "-")) && !keep.has(key))
        localStorage.removeItem(key);
    }
    localStorage.setItem(KEY, JSON.stringify(initialState));
  });
}
export async function loadTheme(): Promise<boolean | null> {
  const v = localStorage.getItem(KEY + "-dark");
  return v === "true" ? true : v === "false" ? false : null;
}
export async function saveTheme(dark: boolean | null) {
  localStorage.setItem(KEY + "-dark", String(dark));
}
export async function loadLanguage(): Promise<LanguagePreference | null> {
  const value = localStorage.getItem(KEY + "-language");
  return normalizeLanguagePreference(value);
}
export async function saveLanguage(language: LanguagePreference) {
  localStorage.setItem(KEY + "-language", language);
}
export async function loadReminderSettings(
  childId = primaryChildId,
): Promise<ReminderSettings | null> {
  try {
    const raw = localStorage.getItem(personalKey("reminder-settings", childId));
    return raw ? parseReminderSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
export async function saveReminderSettings(
  settings: ReminderSettings,
  childId = primaryChildId,
) {
  const checked = parseReminderSettings(settings);
  if (!checked) throw new Error("提醒设置无效");
  await writePersonalValue(
    personalKey("reminder-settings", childId),
    JSON.stringify(checked),
  );
}
export async function loadAutoFeedReminder(
  childId = primaryChildId,
): Promise<ReminderSettings | null> {
  try {
    const raw = localStorage.getItem(
      personalKey("auto-feed-reminder", childId),
    );
    const settings = raw ? parseReminderSettings(JSON.parse(raw)) : null;
    return settings?.kind === "feed" && settings.mode === "after-feed"
      ? settings
      : null;
  } catch {
    return null;
  }
}
export async function saveAutoFeedReminder(
  settings: ReminderSettings,
  childId = primaryChildId,
) {
  const checked = parseReminderSettings(settings);
  if (checked?.kind !== "feed" || checked.mode !== "after-feed")
    throw new Error("跟随喂养设置无效");
  await writePersonalValue(
    personalKey("auto-feed-reminder", childId),
    JSON.stringify(checked),
  );
}
export async function clearAutoFeedReminder(childId = primaryChildId) {
  await writePersonalValue(personalKey("auto-feed-reminder", childId), null);
}
export async function loadAvatarUri(
  childId = primaryChildId,
): Promise<string | null> {
  const uri = localStorage.getItem(personalKey("avatar-uri", childId));
  return uri && uri.length <= 2048 ? uri : null;
}
export async function saveAvatarUri(
  uri: string | null,
  childId = primaryChildId,
) {
  if (uri === null) {
    await writePersonalValue(personalKey("avatar-uri", childId), null);
    return;
  }
  if (!uri || uri.length > 2048) throw new Error("头像地址无效");
  await writePersonalValue(personalKey("avatar-uri", childId), uri);
}
