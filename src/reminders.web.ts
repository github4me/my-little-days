import type { Entry } from "./domain";
import type { SupportedLocale } from "./locales";
import type { ReminderSettings } from "./reminderSettings";
import { t } from "./i18n";
import type { FamilyExtraRecord } from "./family/extras";
import type { ReminderKind } from "./reminderSettings";
import {
  assertPersonalChildRemovable,
  loadAutoFeedReminder,
  removePersonalChildData,
  setPersonalChildArchived,
} from "./storage";
import { captureScheduledReminderRecords } from "./family/familyReminderPlan";

export async function captureReminderRecords(
  childId?: string,
): Promise<FamilyExtraRecord[]> {
  return captureScheduledReminderRecords(
    [],
    await loadAutoFeedReminder(childId),
  );
}

export type Reminder = {
  id: string;
  title: string;
  detail: string;
  settings?: ReminderSettings;
};

export async function listReminders(_childId?: string): Promise<Reminder[]> {
  return [];
}

export async function cancelReminder(_id: string, _childId?: string) {}

export async function updateReminderSilent(
  _id: string,
  _silent: boolean,
  _childId?: string,
) {}

export async function addReminder(
  _title: string,
  _minutes: number,
  _dailyTime?: string,
  _silent = true,
  _kind?: ReminderKind,
  _childId?: string,
) {
  throw new Error(
    t("本地提醒需要在 iPhone 或 Android 真机中设置，网页预览不支持。"),
  );
}

export async function addAutoFeedReminder(
  _title: string,
  _minutes: number,
  _silent: boolean,
  _entries: Entry[],
  _childId?: string,
) {
  throw new Error(
    t("本地提醒需要在 iPhone 或 Android 真机中设置，网页预览不支持。"),
  );
}

export async function rescheduleAutoFeedReminders(
  _entries: Entry[],
  _locale?: SupportedLocale,
  _formattingLocale?: string,
  _shouldContinue?: () => boolean,
  _childId?: string,
) {}

export async function archivePersonalChild(childId: string) {
  await setPersonalChildArchived(childId, true);
}

export async function removePersonalChild(childId: string) {
  await assertPersonalChildRemovable(childId);
  await removePersonalChildData(childId);
}
