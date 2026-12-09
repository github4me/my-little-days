import Foundation

/// What the Lock Screen may show for the running sleep: when it started and
/// whether this iPhone may end it. No name, note, photo or member identity.
struct SleepActivityPlan: Equatable {
  var recordId: String
  var startedAt: Date
  var canStop: Bool
  var locale: String
  var formattingLocale: String
  /// The phone's existing access lease. A Live Activity never extends it.
  var staleAt: Date
  /// How long this child's comparable sleeps usually last, when known.
  var usualMinutes: Double? = nil
}

enum SleepActivityModel {
  /// Nil means no Live Activity may be shown: no running sleep, a suspended or
  /// expired grant, or more than one running sleep (the store disables control).
  static func plan(for disk: SleepControlDisk, now: Date) -> SleepActivityPlan? {
    guard let context = disk.context, context.enabled, context.expiresAt > now,
      let timer = disk.timer, let start = SleepControlStore.date(timer.entry.start),
      start.timeIntervalSince1970.isFinite, start <= now.addingTimeInterval(60) else { return nil }
    let locale = TodayWidgetSnapshot.canonicalLocale(context.locale) ?? "en"
    return SleepActivityPlan(recordId: timer.entry.id, startedAt: start, canStop: timer.canControl,
      locale: locale,
      // The control context carries the app language only. The bridge prefers
      // the widget snapshot's formatting region when it is the same language.
      formattingLocale: TodayWidgetSnapshot.defaultFormattingLocales[locale] ?? "en-AU",
      staleAt: context.expiresAt,
      usualMinutes: daytime(start) ? context.usualDayMinutes : context.usualNightMinutes)
  }

  /// The app's day for sleep: starts from 07:00 until 19:00 local time.
  static let daytimeHours = 7..<19
  static func daytime(_ start: Date, calendar: Calendar = .current) -> Bool {
    daytimeHours.contains(calendar.component(.hour, from: start))
  }

  /// The sleep track's length in whole hours: three for a day sleep, twelve at
  /// night, longer than the usual sleep when that is known, at most twelve.
  static func trackHours(usualMinutes: Double?, startedAt: Date, calendar: Calendar = .current) -> Int {
    guard let usual = usualMinutes, usual.isFinite, usual > 0 else {
      return daytime(startedAt, calendar: calendar) ? 3 : 12
    }
    return min(12, max(3, Int((usual * 1.25 / 60).rounded(.up))))
  }

  /// A Lock Screen button is easy to touch by accident (a pocket, a child), and
  /// a Live Activity allows no slide or hold gesture. So the first press only
  /// asks for confirmation for a few seconds; the second press ends the sleep.
  static let confirmWindow: TimeInterval = 5
  /// Two touches in the same instant are one accident, not a confirmation.
  static let confirmMinimumGap: TimeInterval = 0.5

  enum StopPress: Equatable {
    /// Ask for confirmation until this moment. Nothing is saved.
    case ask(until: Date)
    /// Too soon after the first press to be deliberate. Keep asking.
    case ignore
    /// Confirmed: end the sleep.
    case stop
  }

  static func stopPress(confirmUntil: Date?, now: Date) -> StopPress {
    guard let until = confirmUntil, until > now,
      // A deadline further away than one window is not one this code set.
      until <= now.addingTimeInterval(confirmWindow) else {
      return .ask(until: now.addingTimeInterval(confirmWindow))
    }
    let asked = until.addingTimeInterval(-confirmWindow)
    return now.timeIntervalSince(asked) < confirmMinimumGap ? .ignore : .stop
  }

  static func confirming(_ confirmUntil: Date?, now: Date) -> Bool {
    guard let until = confirmUntil else { return false }
    return until > now && until <= now.addingTimeInterval(confirmWindow)
  }

  /// From the first press to the deadline, for the button's draining bar.
  static func confirmInterval(_ confirmUntil: Date?, now: Date) -> ClosedRange<Date>? {
    guard let until = confirmUntil, confirming(until, now: now) else { return nil }
    return until.addingTimeInterval(-confirmWindow)...until
  }

  /// Whole minutes actually slept, never rounded up to a minute not yet passed.
  static func minutes(from start: Date, to end: Date) -> Double {
    max(0, floor(end.timeIntervalSince(start) / 60))
  }
}
