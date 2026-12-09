#if canImport(ActivityKit) && os(iOS)
import ActivityKit
import Foundation

/// Compiled into the phone bridge (which starts, updates and ends the
/// activity) and the widget extension (which draws it). Keep both in step.
/// It carries timing and an opaque record ID only: no name, note or photo.
struct SleepActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var startedAt: Date
    /// False when this iPhone may not end the sleep; the Stop button is hidden.
    var canStop: Bool
    /// Set once Stop is durably saved on this iPhone. Not a server confirmation.
    var endedAt: Date?
    /// Stop could not be saved here. Ask for the app; never imply it worked.
    var needsApp: Bool
    /// Set by the first press of Stop: until this moment the button asks
    /// "Confirm?" and a second press ends the sleep. One press never does.
    var confirmUntil: Date? = nil
    /// This child's usual length for a comparable sleep, in minutes, from their
    /// own records. Drawn as a mark on the sleep track; nil hides the mark.
    var usualMinutes: Double? = nil
  }

  var recordId: String
  var locale: String
  var formattingLocale: String
}
#endif
