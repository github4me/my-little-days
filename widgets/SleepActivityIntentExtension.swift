import WidgetKit

/// Widget extension side of the Live Activity's Stop button. The system runs a
/// LiveActivityIntent in the phone app's process, so this is not expected to
/// run. If it ever does, still save the end time durably; the extension cannot
/// update the activity, which the app corrects when it is next opened.
enum SleepActivityIntentHost {
  static func stop(recordId: String) async {
    _ = try? SleepControlStore.shared().finishSleep(recordId: recordId)
    WidgetCenter.shared.reloadTimelines(ofKind: TodayWidgetSnapshot.kind)
    TodayWidgetSnapshot.lockKinds.forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0) }
    if #available(iOSApplicationExtension 18.0, *) {
      ControlCenter.shared.reloadControls(ofKind: SleepControlStore.kind)
    }
  }
}
