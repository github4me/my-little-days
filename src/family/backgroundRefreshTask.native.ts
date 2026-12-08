import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { AppState, Platform } from "react-native";
import { moveKeychainRecords as moveAuthRecords } from "./auth";
import { runBackgroundRefresh } from "./backgroundRefreshBridge";
import { moveKeychainRecords as moveReceiptRecord } from "./deletionReceipt";
import {
  familyRefreshRegistration,
  moveKeychainRecords as movePushRecord,
} from "./familyPush";
import {
  allowsFamilyRefreshPush,
  familyRefreshPayload,
} from "./familyPushCore";

// Defined at module scope and imported first by index.ts: iOS may start the app
// in the background only to run this task.
const task = "my-little-days.family-refresh";
const { NewData, NoData, Failed } =
  Notifications.BackgroundNotificationTaskResult;

TaskManager.defineTask<Notifications.NotificationTaskPayload>(
  task,
  async ({ data, error }) => {
    if (error || !data || "actionIdentifier" in data) return NoData;
    const payload = familyRefreshPayload(data.data ?? data);
    if (!payload) return NoData;
    if (!allowsFamilyRefreshPush(payload, await familyRefreshRegistration()))
      return NoData;
    const outcome = await runBackgroundRefresh();
    return outcome === "new" ? NewData : outcome === "failed" ? Failed : NoData;
  },
);

if (Platform.OS === "ios")
  void Notifications.registerTaskAsync(task).catch(() => {});

// Records saved by earlier versions are still "when unlocked". Move them while the
// app is open, so a later refresh can sign in with the phone locked. Repeated
// on each return to the app until every move has succeeded once.
let moved = false;
async function moveRecords() {
  if (moved || AppState.currentState !== "active") return;
  try {
    await moveAuthRecords();
    await movePushRecord();
    await moveReceiptRecord();
    moved = true;
  } catch {
    // Keychain not available yet; try again on the next foreground.
  }
}
if (Platform.OS === "ios") {
  void moveRecords();
  AppState.addEventListener("change", (state) => {
    if (state === "active") void moveRecords();
  });
}
