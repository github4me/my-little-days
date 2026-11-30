import * as SQLite from "expo-sqlite";
import {
  randomUUID,
  digestStringAsync,
  CryptoDigestAlgorithm,
} from "expo-crypto";
import { protectFamilyStorage } from "./family/storageProtection";
import {
  applyPersonalWatchCommand,
  validateWatchLedger,
  watchDiscardSource,
  type WatchCommand,
} from "./watchProtocol";
import {
  personalWrite,
  personalMaintenance,
  setPersonalStorageBlocked,
  drainReminderWrites,
} from "./personalWrites";
export {
  setPersonalStorageBlocked,
  drainPersonalStorageWrites,
} from "./personalWrites";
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
let database: ReturnType<typeof SQLite.openDatabaseAsync> | undefined;
async function db() {
  if (!database)
    database = (async () => {
      const d = await SQLite.openDatabaseAsync("little-days.db");
      await d.execAsync(
        "PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS app_data (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);",
      );
      return d;
    })();
  return database;
}
async function primaryChildArchived(
  database: Pick<SQLite.SQLiteDatabase, "getFirstAsync">,
) {
  return !!(await database.getFirstAsync(
    "SELECT 1 FROM app_data WHERE key = ?",
    primaryArchiveKey,
  ));
}
async function primaryChildRemoved(
  database: Pick<SQLite.SQLiteDatabase, "getFirstAsync">,
) {
  return !!(await database.getFirstAsync(
    "SELECT 1 FROM app_data WHERE key = ?",
    primaryRemovalKey,
  ));
}
async function primaryChildUnavailable(
  database: Pick<SQLite.SQLiteDatabase, "getFirstAsync">,
) {
  return (
    (await primaryChildArchived(database)) ||
    (await primaryChildRemoved(database))
  );
}
export async function listPersonalChildren(): Promise<PersonalChild[]> {
  const d = await db();
  const rows = await d.getAllAsync<{
    key: string;
    name: string | null;
    birthDate: string | null;
    sex: string | null;
    archived: number | null;
  }>(
    `SELECT key, CASE WHEN json_valid(value) THEN
                         COALESCE(json_extract(value, '$.state.profile.name'),
                                  json_extract(value, '$.profile.name')) END AS name,
                CASE WHEN json_valid(value) THEN
                         COALESCE(json_extract(value, '$.state.profile.birthDate'),
                                  json_extract(value, '$.profile.birthDate')) END AS birthDate,
                CASE WHEN json_valid(value) THEN
                         COALESCE(json_extract(value, '$.state.profile.sex'),
                                  json_extract(value, '$.profile.sex')) END AS sex,
                CASE WHEN json_valid(value) THEN json_extract(value, '$.archived') END AS archived
       FROM app_data WHERE key IN ('state', ?, ?) OR key GLOB 'child:*:state' ORDER BY key`,
    primaryArchiveKey,
    primaryRemovalKey,
  );
  const primary = rows.find((row) => row.key === "state");
  const primaryRemoved = rows.some((row) => row.key === primaryRemovalKey);
  return [
    ...(primaryRemoved
      ? []
      : [
          {
            id: primaryChildId,
            name: primary?.name ?? initialState.profile.name,
            birthDate: primary?.birthDate ?? "",
            sex:
              primary?.sex === "male" || primary?.sex === "female"
                ? primary.sex
                : "unspecified",
            archived: rows.some((row) => row.key === primaryArchiveKey),
          } satisfies PersonalChild,
        ]),
    ...rows
      .filter((row) => row.key.startsWith(personalChildPrefix))
      .map((row): PersonalChild => ({
        id: row.key.slice(personalChildPrefix.length, -":state".length),
        name: typeof row.name === "string" ? row.name : "",
        birthDate: typeof row.birthDate === "string" ? row.birthDate : "",
        sex:
          row.sex === "male" || row.sex === "female" ? row.sex : "unspecified",
        archived: row.archived === 1,
      })),
  ];
}

// Joining a family replaces this device's personal data without uploading it.
// That is only allowed while at most the original profile exists here: several
// profiles would be discarded together, and a hidden one could be overlooked.
// A device whose only profile was permanently removed has nothing left to
// lose, so the removal marker alone never blocks joining.
export async function ensureLegacyFamilyActivationSupported() {
  const d = await db();
  assertSinglePersonalChild(
    !!(await d.getFirstAsync(
      "SELECT 1 FROM app_data WHERE key GLOB 'child:*:state' LIMIT 1",
    )),
  );
  if ((await primaryChildArchived(d)) && !(await primaryChildRemoved(d)))
    throw new Error("personal_child_archived");
}

export async function loadSelectedPersonalChild() {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = 'selected-child'",
  );
  return row?.value ?? primaryChildId;
}

export async function selectPersonalChild(childId: string) {
  await personalWrite(async () => {
    await loadState(childId);
    await (
      await db()
    ).runAsync(
      "INSERT OR REPLACE INTO app_data (key,value) VALUES ('selected-child',?)",
      childId,
    );
  });
}

export async function createPersonalChild(profile: State["profile"]) {
  const child = newPersonalChild(profile);
  const id = randomUUID();
  await personalWrite(async () => {
    await (
      await db()
    ).runAsync(
      "INSERT INTO app_data (key,value) VALUES (?,?)",
      childStorageKey("state", id),
      JSON.stringify(child),
    );
  });
  return id;
}

export async function setPersonalChildArchived(
  childId: string,
  archived: boolean,
) {
  const key = childStorageKey("state", childId);
  await personalWrite(async () => {
    const d = await db();
    if (childId === primaryChildId) {
      await d.withExclusiveTransactionAsync(async (tx) => {
        if (await primaryChildRemoved(tx)) throw new Error("child_unavailable");
        if (archived === (await primaryChildArchived(tx))) return;
        if (archived) {
          const previous = await tx.getFirstAsync<{ value: string }>(
            "SELECT value FROM app_data WHERE key = 'state'",
          );
          updatePersonalChildArchive(
            {
              state: previous
                ? validateState(JSON.parse(previous.value))
                : initialState,
              archived: false,
            },
            true,
          );
          await tx.runAsync(
            "INSERT INTO app_data (key,value) VALUES (?, 'true')",
            primaryArchiveKey,
          );
          await tx.runAsync(
            "DELETE FROM app_data WHERE key = 'watch-workspace'",
          );
        } else
          await tx.runAsync(
            "DELETE FROM app_data WHERE key = ?",
            primaryArchiveKey,
          );
      });
      return;
    }
    await d.withExclusiveTransactionAsync(async (tx) => {
      const row = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = ?",
        key,
      );
      const current = readPersonalChild(row?.value ?? null);
      if (current.archived === archived) return;
      const child = updatePersonalChildArchive(current, archived);
      await tx.runAsync(
        "UPDATE app_data SET value = ? WHERE key = ?",
        JSON.stringify(child),
        key,
      );
      await tx.runAsync(
        "DELETE FROM app_data WHERE key = ?",
        childStorageKey("watch-workspace", childId),
      );
    });
  });
}

async function assertPersonalChildRemovableInTransaction(
  database: Pick<SQLite.SQLiteDatabase, "getFirstAsync">,
  childId: string,
) {
  // A hidden child stays removable: the Hidden children list offers Remove, and
  // nobody should have to show a profile again just to erase it. Only a child
  // that is already gone, or one with a running timer, is rejected.
  if (childId === primaryChildId) {
    if (await primaryChildRemoved(database))
      throw new Error("child_unavailable");
    const row = await database.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_data WHERE key = 'state'",
    );
    updatePersonalChildArchive(
      {
        state: row ? validateState(JSON.parse(row.value)) : initialState,
        archived: false,
      },
      true,
    );
    return;
  }
  const row = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("state", childId),
  );
  updatePersonalChildArchive(readPersonalChild(row?.value ?? null), true);
}

// Reminder cancellation is managed by reminders.ts. This preflight lets it fail
// before canceling any scheduled notification when a timer is still running.
export async function assertPersonalChildRemovable(childId: string) {
  return personalWrite(async () => {
    const d = await db();
    await d.withExclusiveTransactionAsync((tx) =>
      assertPersonalChildRemovableInTransaction(tx, childId),
    );
  });
}

export async function removePersonalChildData(childId: string) {
  let avatar: string | null = null;
  await personalWrite(async () => {
    const d = await db();
    await d.withExclusiveTransactionAsync(async (tx) => {
      await assertPersonalChildRemovableInTransaction(tx, childId);
      const avatarRow = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = ?",
        childStorageKey("avatar-uri", childId),
      );
      avatar = avatarRow?.value ?? null;
      const selected = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = 'selected-child'",
      );
      if (selected?.value === childId)
        await tx.runAsync("DELETE FROM app_data WHERE key = 'selected-child'");
      if (childId === primaryChildId) {
        await tx.runAsync(
          "DELETE FROM app_data WHERE key IN (?,?,?,?,?,?,?,?) OR key GLOB 'play-checkins-*'",
          "state",
          primaryArchiveKey,
          "watch-workspace",
          "watch-ledger",
          "recovery",
          "play-selection",
          "play-favorites",
          "reminder-settings",
        );
        await tx.runAsync(
          "DELETE FROM app_data WHERE key IN (?,?)",
          "auto-feed-reminder",
          "avatar-uri",
        );
        await tx.runAsync(
          "INSERT OR REPLACE INTO app_data (key,value) VALUES (?, 'true')",
          primaryRemovalKey,
        );
      } else {
        await tx.runAsync(
          "DELETE FROM app_data WHERE key GLOB ?",
          `${personalChildPrefix}${childId}:*`,
        );
      }
    });
  });
  const { deleteAvatarFile } = await import("./avatar");
  await deleteAvatarFile(avatar);
}

export async function loadState(childId = primaryChildId): Promise<State> {
  const d = await db();
  if (childId === primaryChildId && (await primaryChildUnavailable(d)))
    throw new Error("child_unavailable");
  const row = await d.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("state", childId),
  );
  if (childId !== primaryChildId) {
    const child = readPersonalChild(row?.value ?? null);
    if (child.archived) throw new Error("child_unavailable");
    return child.state;
  }
  return row
    ? validateState(JSON.parse(row.value))
    : { ...initialState, profile: { ...initialState.profile }, entries: [] };
}
// Family creation reviews and uploads every child on this device, including a
// hidden one. This read never unhides a profile or makes it writable.
export async function loadPersonalChildForSeed(
  childId = primaryChildId,
): Promise<{ state: State; archived: boolean }> {
  const d = await db();
  const row = await d.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("state", childId),
  );
  if (childId !== primaryChildId) return readPersonalChild(row?.value ?? null);
  if (await primaryChildRemoved(d)) throw new Error("child_unavailable");
  return {
    state: row
      ? validateState(JSON.parse(row.value))
      : { ...initialState, profile: { ...initialState.profile }, entries: [] },
    archived: await primaryChildArchived(d),
  };
}
export async function loadBottleCapacity(): Promise<number> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    "bottle-capacity",
  );
  return parseBottleCapacity(row?.value);
}
export async function saveBottleCapacity(value: number): Promise<void> {
  if (!isBottleCapacity(value)) throw new Error("bottle_capacity_invalid");
  await (
    await db()
  ).runAsync(
    "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
    "bottle-capacity",
    String(value),
  );
}
export async function loadRecordView(): Promise<RecordView> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    "record-view",
  );
  return parseRecordView(row?.value);
}
export async function saveRecordView(value: RecordView): Promise<void> {
  await (
    await db()
  ).runAsync(
    "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
    "record-view",
    parseRecordView(value),
  );
}
export async function loadRecordExpansionDefaults(): Promise<RecordExpansionDefaults> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    "record-expansion-defaults",
  );
  return parseRecordExpansionDefaults(row?.value);
}
export async function saveRecordExpansionDefaults(
  value: RecordExpansionDefaults,
): Promise<void> {
  await (
    await db()
  ).runAsync(
    "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
    "record-expansion-defaults",
    JSON.stringify(parseRecordExpansionDefaults(value)),
  );
}
export async function saveState(
  state: State,
  recovery = false,
  childId = primaryChildId,
): Promise<void> {
  const checked = validateState(state);
  const key = childStorageKey("state", childId);
  return personalWrite(async () => {
    const d = await db();
    await d.withExclusiveTransactionAsync(async (tx) => {
      if (childId !== primaryChildId) {
        const row = await tx.getFirstAsync<{ value: string }>(
          "SELECT value FROM app_data WHERE key = ?",
          key,
        );
        const child = readPersonalChild(row?.value ?? null);
        if (child.archived) throw new Error("child_unavailable");
        if (recovery) {
          await tx.runAsync(
            "DELETE FROM app_data WHERE key IN (?,?)",
            childStorageKey("watch-workspace", childId),
            childStorageKey("watch-ledger", childId),
          );
          await tx.runAsync(
            "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
            childStorageKey("recovery", childId),
            JSON.stringify(child.state),
          );
        }
        await tx.runAsync(
          "UPDATE app_data SET value = ? WHERE key = ?",
          JSON.stringify({ ...child, state: checked }),
          key,
        );
        return;
      }
      if (await primaryChildUnavailable(tx))
        throw new Error("child_unavailable");
      if (recovery) {
        await tx.runAsync(
          "DELETE FROM app_data WHERE key IN (?,?)",
          "watch-workspace",
          "watch-ledger",
        );
        const previous = await tx.getFirstAsync<{ value: string }>(
          "SELECT value FROM app_data WHERE key = ?",
          "state",
        );
        await tx.runAsync(
          "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
          "recovery",
          previous?.value ?? JSON.stringify(initialState),
        );
      }
      await tx.runAsync(
        "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
        "state",
        JSON.stringify(checked),
      );
    });
  });
}

// Personal commands and their deduplication receipt commit together. Never copy
// this ledger into exports or a family seed; it belongs to this local workspace.
export async function loadWatchWorkspace(
  childId = primaryChildId,
): Promise<string> {
  return personalWrite(async () => {
    await protectFamilyStorage();
    const d = await db();
    const key = childStorageKey("watch-workspace", childId);
    let id = "";
    await d.withExclusiveTransactionAsync(async (tx) => {
      if (childId === primaryChildId) {
        if (await primaryChildUnavailable(tx))
          throw new Error("child_unavailable");
      } else {
        const child = await tx.getFirstAsync<{ value: string }>(
          "SELECT value FROM app_data WHERE key = ?",
          childStorageKey("state", childId),
        );
        if (readPersonalChild(child?.value ?? null).archived)
          throw new Error("child_unavailable");
      }
      const row = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = ?",
        key,
      );
      id = row?.value ?? randomUUID();
      if (!row)
        await tx.runAsync(
          "INSERT INTO app_data (key,value) VALUES (?,?)",
          key,
          id,
        );
    });
    return `personal:${id}`;
  });
}
export async function savePersonalWatchCommand(command: WatchCommand) {
  return personalWrite(async () => {
    await protectFamilyStorage();
    const d = await db();
    let result: ReturnType<typeof applyPersonalWatchCommand> | undefined;
    let childId = primaryChildId;
    await d.withExclusiveTransactionAsync(async (tx) => {
      if (!command.workspaceKey.startsWith("personal:"))
        throw new Error("membership_changed");
      const workspace = await tx.getFirstAsync<{ key: string }>(
        "SELECT key FROM app_data WHERE value = ? AND (key = 'watch-workspace' OR key GLOB 'child:*:watch-workspace')",
        command.workspaceKey.slice("personal:".length),
      );
      if (!workspace) throw new Error("membership_changed");
      if (workspace.key !== "watch-workspace") {
        if (command.source !== "sleep-control")
          throw new Error("membership_changed");
        childId = workspace.key.slice(
          personalChildPrefix.length,
          -":watch-workspace".length,
        );
      }
      if (childId === primaryChildId && (await primaryChildUnavailable(tx)))
        throw new Error("membership_changed");
      const stateKey = childStorageKey("state", childId);
      const ledgerKey = childStorageKey("watch-ledger", childId);
      const row = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = ?",
        stateKey,
      );
      const receiptRow = await tx.getFirstAsync<{ value: string }>(
        "SELECT value FROM app_data WHERE key = ?",
        ledgerKey,
      );
      const child =
        childId === primaryChildId
          ? null
          : readPersonalChild(row?.value ?? null);
      if (child?.archived) throw new Error("membership_changed");
      const current = child
        ? child.state
        : row
          ? validateState(JSON.parse(row.value))
          : initialState;
      const ledger = receiptRow
        ? validateWatchLedger(JSON.parse(receiptRow.value))
        : {};
      const discarded =
        command.kind === "discard-feed"
          ? current.entries.find((entry) => entry.id === command.recordId)
          : undefined;
      const discardVersion = discarded
        ? `sha256:${await digestStringAsync(CryptoDigestAlgorithm.SHA256, watchDiscardSource(discarded))}`
        : undefined;
      result = applyPersonalWatchCommand(
        current,
        ledger,
        command,
        Date.now(),
        discardVersion,
      );
      await tx.runAsync(
        "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
        stateKey,
        JSON.stringify(
          child ? { ...child, state: result.state } : result.state,
        ),
      );
      await tx.runAsync(
        "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
        ledgerKey,
        JSON.stringify(result.ledger),
      );
    });
    return { ...result!, childId };
  });
}
export async function loadRecovery(
  childId = primaryChildId,
): Promise<State | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("recovery", childId),
  );
  return row ? validateState(JSON.parse(row.value)) : null;
}

// Called only after explicit create/join consent AND a verified full server snapshot
// has been durably installed behind the family activation journal. Retry is safe.
// Never store family content in this personal database or leave a recovery copy.
//
// `created` is true only for a family this device just created. Its reviewed
// seed already covered every child profile here, so all of them are cleared.
// Joining keeps the single-profile guard: it uploads nothing, and silently
// discarding several children's histories needs its own reviewed consent.
export async function clearPersonalForFamilyActivation(
  created = false,
): Promise<void> {
  setPersonalStorageBlocked(true);
  await drainReminderWrites();
  return personalMaintenance(async () => {
    if (!created) await ensureLegacyFamilyActivationSupported();
    const d = await db();
    // Every child's photo file, not only the original child's.
    const avatars = await d.getAllAsync<{ value: string }>(
      "SELECT value FROM app_data WHERE key = 'avatar-uri' OR key GLOB 'child:*:avatar-uri'",
    );
    const notifications = await import("expo-notifications");
    await notifications.cancelAllScheduledNotificationsAsync();
    await notifications.dismissAllNotificationsAsync();
    const { deleteAvatarFile } = await import("./avatar");
    for (const { value } of avatars)
      await deleteAvatarFile(value.length <= 2048 ? value : null);
    await d.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(
        "DELETE FROM app_data WHERE key NOT IN (?,?,?,?,?)",
        "dark",
        "language",
        "record-view",
        "record-expansion-defaults",
        "bottle-capacity",
      );
      await tx.runAsync(
        "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
        "state",
        JSON.stringify(initialState),
      );
    });
  });
}

async function writePersonalValue(
  key: string,
  value: string | null,
): Promise<void> {
  return personalWrite(async () => {
    const d = await db();
    if (value === null)
      await d.runAsync("DELETE FROM app_data WHERE key = ?", key);
    else
      await d.runAsync(
        "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
        key,
        value,
      );
  });
}
export async function loadTheme(): Promise<boolean | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    "dark",
  );
  return row?.value === "true" ? true : row?.value === "false" ? false : null;
}
export async function loadPlaySelection(
  childId = primaryChildId,
): Promise<PlaySelection> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("play-selection", childId),
  );
  return row
    ? parsePlaySelection(row.value)
    : { included: await loadPlayFavorites(childId), excluded: [] };
}
export async function savePlaySelection(
  value: PlaySelection,
  childId = primaryChildId,
): Promise<void> {
  await writePersonalValue(
    childStorageKey("play-selection", childId),
    JSON.stringify(parsePlaySelection(JSON.stringify(value))),
  );
}
export async function loadPlayFavorites(
  childId = primaryChildId,
): Promise<string[]> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("play-favorites", childId),
  );
  return parsePlayFavorites(row?.value ?? null);
}
export async function loadPlayCheckins(
  day: string,
  childId = primaryChildId,
): Promise<string[]> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey(playCheckinKey(day), childId),
  );
  return parsePlayFavorites(row?.value ?? null);
}
export async function loadAllPlayCheckins(
  childId = primaryChildId,
): Promise<{ day: string; ids: string[] }[]> {
  // The prefix holds only letters, hyphens, colons and a validated child ID, so
  // it contains no LIKE wildcard. The original child's keys have no prefix and
  // never match another child's "child:<id>:" keys.
  const prefix = childStorageKey("play-checkins-", childId);
  const rows = await (
    await db()
  ).getAllAsync<{ key: string; value: string }>(
    "SELECT key, value FROM app_data WHERE key LIKE ? ORDER BY key",
    prefix + "%",
  );
  return rows.map((row) => {
    const day = row.key.slice(prefix.length);
    playCheckinKey(day);
    const ids: unknown = JSON.parse(row.value);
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
    childStorageKey(playCheckinKey(day), childId),
    JSON.stringify(parsePlayFavorites(JSON.stringify(ids))),
  );
}
export async function savePlayFavorites(ids: string[]): Promise<void> {
  const value = JSON.stringify(parsePlayFavorites(JSON.stringify(ids)));
  await writePersonalValue("play-favorites", value);
}
export async function saveTheme(dark: boolean | null) {
  await (
    await db()
  ).runAsync(
    "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
    "dark",
    String(dark),
  );
}
export async function loadLanguage(): Promise<LanguagePreference | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    "language",
  );
  return normalizeLanguagePreference(row?.value);
}
export async function saveLanguage(language: LanguagePreference) {
  await (
    await db()
  ).runAsync(
    "INSERT OR REPLACE INTO app_data (key,value) VALUES (?,?)",
    "language",
    language,
  );
}
export async function loadReminderSettings(
  childId = primaryChildId,
): Promise<ReminderSettings | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("reminder-settings", childId),
  );
  try {
    return row ? parseReminderSettings(JSON.parse(row.value)) : null;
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
    childStorageKey("reminder-settings", childId),
    JSON.stringify(checked),
  );
}
export async function loadAutoFeedReminder(
  childId = primaryChildId,
): Promise<ReminderSettings | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("auto-feed-reminder", childId),
  );
  try {
    const settings = row ? parseReminderSettings(JSON.parse(row.value)) : null;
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
    childStorageKey("auto-feed-reminder", childId),
    JSON.stringify(checked),
  );
}
export async function clearAutoFeedReminder(childId = primaryChildId) {
  await writePersonalValue(
    childStorageKey("auto-feed-reminder", childId),
    null,
  );
}
export async function loadAvatarUri(
  childId = primaryChildId,
): Promise<string | null> {
  const row = await (
    await db()
  ).getFirstAsync<{ value: string }>(
    "SELECT value FROM app_data WHERE key = ?",
    childStorageKey("avatar-uri", childId),
  );
  return row && row.value.length <= 2048 ? row.value : null;
}
export async function saveAvatarUri(
  uri: string | null,
  childId = primaryChildId,
) {
  if (uri !== null && (!uri || uri.length > 2048))
    throw new Error("头像地址无效");
  await writePersonalValue(childStorageKey("avatar-uri", childId), uri);
}
