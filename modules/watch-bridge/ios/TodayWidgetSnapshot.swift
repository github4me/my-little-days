import Foundation

/// Deliberately excludes record bodies, personal details and credentials.
struct TodayWidgetSnapshot: Codable, Equatable {
  let schemaVersion: Int
  let binding: String
  let day: String
  let timeZone: String
  let language: String
  /// Canonical app-selected locale. Optional so version 1 snapshots written by
  /// earlier builds continue to decode.
  var locale: String?
  /// Regional formatting locale. Optional for version 1 snapshot compatibility.
  var formattingLocale: String?
  let feedMl: Double
  let diaperCount: Int
  var sleepMinutes: Double
  /// Optional for existing v1 snapshots. No record body or identity is stored.
  var lastFeedAt: Date?
  var lastSleepEndedAt: Date?
  var sleepStartedAt: Date?
  /// Effective origin for today's accumulated sleep while a timer is running.
  /// It stays fixed as the clock advances; older v1 snapshots omit it.
  var sleepTotalAnchor: Date?
  var sleepControlPending: Bool?
  var sleepControlNeedsReview: Bool?
  var updatedAt: Date
  let expiresAt: Date

  static let kind = "LittleDaysToday"
  /// Single-counter Lock Screen widgets (feed, sleep). They read the same snapshot.
  static let lockKinds = ["LittleDaysLockFeed", "LittleDaysLockSleep"]
  static let filename = "today-v1.json"
  static let supportedLocales = [
    "en", "zh-Hans", "zh-Hant", "fr", "de", "hi",
    "it", "ja", "ko", "es", "th", "vi",
  ]
  static let defaultFormattingLocales = [
    "en": "en-AU", "zh-Hans": "zh-CN", "zh-Hant": "zh-TW",
    "fr": "fr-FR", "de": "de-DE", "hi": "hi-IN", "it": "it-IT",
    "ja": "ja-JP", "ko": "ko-KR", "es": "es-ES", "th": "th-TH",
    "vi": "vi-VN",
  ]

  init(schemaVersion: Int, binding: String, day: String, timeZone: String,
    language: String, locale: String? = nil, formattingLocale: String? = nil,
    feedMl: Double, diaperCount: Int, sleepMinutes: Double, updatedAt: Date,
    expiresAt: Date, lastFeedAt: Date? = nil, lastSleepEndedAt: Date? = nil,
    sleepStartedAt: Date? = nil, sleepTotalAnchor: Date? = nil) {
    self.schemaVersion = schemaVersion
    self.binding = binding
    self.day = day
    self.timeZone = timeZone
    self.language = language
    self.locale = locale
    self.formattingLocale = formattingLocale
    self.feedMl = feedMl
    self.diaperCount = diaperCount
    self.sleepMinutes = sleepMinutes
    self.lastFeedAt = lastFeedAt
    self.lastSleepEndedAt = lastSleepEndedAt
    self.sleepStartedAt = sleepStartedAt
    self.sleepTotalAnchor = sleepTotalAnchor
    self.updatedAt = updatedAt
    self.expiresAt = expiresAt
  }

  static func canonicalLocale(_ value: String?) -> String? {
    guard let value else { return nil }
    let normalized = value.replacingOccurrences(of: "_", with: "-").lowercased()
    if normalized.hasPrefix("zh-") || normalized == "zh" {
      return normalized.contains("hant") || normalized.contains("-tw") ||
        normalized.contains("-hk") || normalized.contains("-mo") ? "zh-Hant" : "zh-Hans"
    }
    let language = normalized.split(separator: "-").first.map(String.init) ?? normalized
    return supportedLocales.first { $0.lowercased() == language }
  }

  static func canonicalFormattingLocale(_ value: String?, for catalog: String) -> String? {
    guard let value else { return nil }
    let normalized = value.trimmingCharacters(in: .whitespacesAndNewlines)
      .replacingOccurrences(of: "_", with: "-")
    guard !normalized.isEmpty, normalized.count <= 64,
          canonicalLocale(normalized) == catalog else { return nil }
    return normalized
  }

  var resolvedLocale: String {
    Self.canonicalLocale(locale) ?? (language == "zh" ? "zh-Hans" : "en")
  }

  var resolvedFormattingLocale: String {
    Self.canonicalFormattingLocale(formattingLocale, for: resolvedLocale)
      ?? Self.defaultFormattingLocales[resolvedLocale] ?? "en-AU"
  }

  static var localCalendar: Calendar { Calendar(identifier: .gregorian) }

  static func dayKey(_ date: Date, calendar: Calendar = localCalendar) -> String {
    let parts = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
  }

  func isCurrent(at date: Date, calendar: Calendar = localCalendar) -> Bool {
    isAvailable(at: date, calendar: calendar) && day == Self.dayKey(date, calendar: calendar)
  }

  // Elapsed clocks can cross midnight, but must never extend the phone's access
  // lease. Home Screen totals still use isCurrent and stop at the day boundary.
  func isAvailable(at date: Date, calendar: Calendar = localCalendar) -> Bool {
    schemaVersion == 1 && date < expiresAt && updatedAt <= date.addingTimeInterval(60)
      && day == Self.dayKey(updatedAt, calendar: calendar)
      && timeZone == calendar.timeZone.identifier
      && feedMl.isFinite && feedMl >= 0 && diaperCount >= 0
      && sleepMinutes.isFinite && sleepMinutes >= 0
      && (sleepTotalAnchor == nil || (sleepStartedAt != nil
        && sleepTotalAnchor!.timeIntervalSince1970.isFinite && sleepTotalAnchor! <= updatedAt))
  }

  func hasSameContent(as other: Self) -> Bool {
    binding == other.binding && day == other.day && timeZone == other.timeZone
      && language == other.language && resolvedLocale == other.resolvedLocale
      && resolvedFormattingLocale == other.resolvedFormattingLocale && feedMl == other.feedMl
      && diaperCount == other.diaperCount
      && sleepTotalAnchor == other.sleepTotalAnchor
      && (sleepTotalAnchor != nil || displaySleepMinutes == other.displaySleepMinutes)
      && lastFeedAt == other.lastFeedAt
      && lastSleepEndedAt == other.lastSleepEndedAt && sleepStartedAt == other.sleepStartedAt
  }

  func elapsedFeedMinutes(at date: Date) -> Double? {
    elapsedMinutes(since: lastFeedAt, at: date)
  }

  func isSleeping(at date: Date) -> Bool {
    elapsedMinutes(since: sleepStartedAt, at: date) != nil
  }

  func elapsedSleepMinutes(at date: Date) -> Double? {
    elapsedMinutes(since: isSleeping(at: date) ? sleepStartedAt : lastSleepEndedAt, at: date)
  }

  private func elapsedMinutes(since anchor: Date?, at date: Date) -> Double? {
    guard let anchor, anchor.timeIntervalSince1970.isFinite,
          date.timeIntervalSince1970.isFinite, anchor <= date else { return nil }
    // Never round up an elapsed counter to a minute that has not passed.
    return floor(date.timeIntervalSince(anchor) / 60)
  }

  func elapsedTimelineDates(from now: Date, calendar: Calendar = localCalendar,
    liveText: Bool = false) -> [Date] {
    guard isAvailable(at: now, calendar: calendar) else { return [now] }
    let boundary = min(expiresAt, now.addingTimeInterval(86_400))
    var dates = [now]
    if !liveText && (elapsedFeedMinutes(at: now) != nil || elapsedSleepMinutes(at: now) != nil) {
      // Older systems cannot archive the live units formatter. Keep their
      // fallback at five minutes, not 1,440 whole-widget entries per day.
      var next = now.addingTimeInterval(300)
      while next < boundary {
        dates.append(next)
        next = next.addingTimeInterval(300)
      }
    }
    dates.append(boundary)
    return dates
  }

  func timelineDates(from now: Date, calendar: Calendar = localCalendar,
    liveText: Bool = false) -> [Date] {
    let tomorrow = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? expiresAt
    let boundary = min(tomorrow, expiresAt)
    guard boundary > now else { return [now] }
    var dates = [now]
    if isCurrent(at: now, calendar: calendar) {
      // Localized compact daily totals keep their existing typography. Only a
      // running total needs periodic layout; live elapsed text needs no entries.
      dates += elapsedTimelineDates(from: now, calendar: calendar,
        liveText: liveText && liveSleepTotalAnchor(at: now, calendar: calendar) == nil)
        .filter { $0 > now && $0 < boundary }
    }
    dates.append(boundary)
    return dates
  }

  // Rendering and reload deduplication use the same complete-minute precision.
  var displaySleepMinutes: Double { floor(sleepMinutes) }

  func liveSleepTotalAnchor(at date: Date, calendar: Calendar = localCalendar) -> Date? {
    guard isCurrent(at: date, calendar: calendar), isSleeping(at: date),
          let sleepTotalAnchor, sleepTotalAnchor <= date else { return nil }
    return sleepTotalAnchor
  }

  func displaySleepMinutes(at date: Date, calendar: Calendar = localCalendar) -> Double {
    guard let anchor = liveSleepTotalAnchor(at: date, calendar: calendar) else { return displaySleepMinutes }
    return floor(date.timeIntervalSince(anchor) / 60)
  }

  // Shortening access takes effect immediately. Repeated extensions alone can
  // wait for the existing 15-minute heartbeat; never extend a server lease here.
  func needsPublication(replacing previous: Self, at now: Date,
    calendar: Calendar = localCalendar) -> Bool {
    !hasSameContent(as: previous) || !previous.isCurrent(at: now, calendar: calendar)
      || now < previous.updatedAt || now.timeIntervalSince(previous.updatedAt) >= 900
      || expiresAt < previous.expiresAt
  }

  @available(iOS 16.0, macOS 13.0, *)
  static func durationStyle(locale: Locale, wide: Bool = false) -> Duration.UnitsFormatStyle {
    .units(allowed: [.hours, .minutes], width: wide ? .wide : .narrow,
      zeroValueUnits: .hide, fractionalPart: .hide(rounded: .down)).locale(locale)
  }

  @available(iOS 16.0, macOS 13.0, *)
  static func formattedDuration(minutes: Double, locale: Locale, wide: Bool = false) -> String {
    String(attributedDuration(minutes: minutes, locale: locale, wide: wide).characters)
  }

  @available(iOS 16.0, macOS 13.0, *)
  static func attributedDuration(minutes: Double, locale: Locale, wide: Bool = false) -> AttributedString {
    guard minutes.isFinite, minutes >= 0, minutes < Double(Int64.max) / 60 else {
      return AttributedString("—")
    }
    return Duration.seconds(floor(minutes) * 60).formatted(durationStyle(locale: locale, wide: wide).attributed)
  }

  #if os(iOS)
  static func fileURL() -> URL? {
    guard let group = Bundle.main.object(forInfoDictionaryKey: "LittleDaysWidgetAppGroup") as? String,
          let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)
    else { return nil }
    return container.appendingPathComponent("LittleDaysWidget", isDirectory: true).appendingPathComponent(filename)
  }

  static func read() -> Self? {
    guard let url = fileURL(), let data = try? Data(contentsOf: url), data.count <= 4096 else { return nil }
    return try? JSONDecoder().decode(Self.self, from: data)
  }
  #endif
}
