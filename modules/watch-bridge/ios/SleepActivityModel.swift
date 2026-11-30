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
      staleAt: context.expiresAt)
  }

  /// Whole minutes actually slept, never rounded up to a minute not yet passed.
  static func minutes(from start: Date, to end: Date) -> Double {
    max(0, floor(end.timeIntervalSince(start) / 60))
  }
}
