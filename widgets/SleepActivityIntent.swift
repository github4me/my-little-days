import AppIntents

/// The Live Activity's Stop button. This one file is compiled into the phone
/// app, where the system runs it, and into the widget extension, which only
/// needs the type to draw the button. Keep both copies identical.
@available(iOS 17.0, *)
struct EndBabySleepIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Woke up"
  // Not a Shortcuts action: the record ID is internal state of one activity.
  static var isDiscoverable = false
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }
  @Parameter(title: "Record") var recordId: String
  init() {}
  init(recordId: String) { self.recordId = recordId }
  func perform() async throws -> some IntentResult {
    // Failures are shown on the activity itself; rethrowing would only
    // produce a system error the person cannot act on.
    await SleepActivityIntentHost.stop(recordId: recordId)
    return .result()
  }
}
