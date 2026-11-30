// Expo's generated modules provider imports this module as internal in the same
// target, and Swift requires every import of one module to agree.
internal import LittleDaysWatchBridge

/// Phone app side of the Live Activity's Stop button. The system launches the
/// app process without opening the app; the bridge saves the end time in the
/// App Group inbox and ends the activity. Nothing here contacts the API.
enum SleepActivityIntentHost {
  static func stop(recordId: String) async {
    await LittleDaysSleepActivity.stop(recordId: recordId)
  }
}
