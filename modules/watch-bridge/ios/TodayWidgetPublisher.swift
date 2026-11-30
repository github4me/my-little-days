import CryptoKit
import Foundation
import WidgetKit

/// Called only on the companion's serialized access queue, including clear.
enum TodayWidgetPublisher {
  private static var lastReloadUptime: TimeInterval?
  private static var requiresStorageMigration = true

  // Foregrounding the app must also repair a stale/placeholder timeline when
  // the authorized data is unchanged. Lifecycle-only reloads are coalesced;
  // publication and clearing must never be suppressed by this throttle.
  static func refreshAfterAppTransition() {
    let uptime = ProcessInfo.processInfo.systemUptime
    if let lastReloadUptime, uptime - lastReloadUptime < 900 { return }
    reload()
  }

  private static func reload() {
    lastReloadUptime = ProcessInfo.processInfo.systemUptime
    WidgetCenter.shared.reloadTimelines(ofKind: TodayWidgetSnapshot.kind)
    TodayWidgetSnapshot.lockKinds.forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0) }
  }

  static func clear() throws {
    guard let url = TodayWidgetSnapshot.fileURL() else { return }
    if FileManager.default.fileExists(atPath: url.path) {
      try FileManager.default.removeItem(at: url)
      reload()
    }
    requiresStorageMigration = true
  }

  static func publish(_ context: [String: Any]) throws {
    let now = Date()
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    guard let expires = context["expiresAt"] as? String,
          let expiry = formatter.date(from: expires), expiry > now,
          let day = context["totalsDate"] as? String,
          let workspace = context["workspaceKey"] as? String,
          let generation = context["generation"] as? Int,
          let bridge = context["bridgeId"] as? String,
          let totals = context["widgetTotals"] as? [String: Any],
          let milk = totals["feedMl"] as? Double,
          let nappy = totals["diaperCount"] as? Int,
          let sleep = totals["sleepMinutes"] as? Double else {
      try clear(); return
    }
    let binding = SHA256.hash(data: Data("\(bridge)|\(generation)|\(workspace)".utf8))
      .map { String(format: "%02x", $0) }.joined()
    let language = context["language"] as? String == "zh" ? "zh" : "en"
    let locale = TodayWidgetSnapshot.canonicalLocale(context["locale"] as? String) ??
      (language == "zh" ? "zh-Hans" : "en")
    let snapshot = TodayWidgetSnapshot(schemaVersion: 1, binding: binding,
      day: day, timeZone: TimeZone.current.identifier,
      language: language,
      locale: locale,
      formattingLocale: TodayWidgetSnapshot.canonicalFormattingLocale(
        context["formattingLocale"] as? String, for: locale) ??
        TodayWidgetSnapshot.defaultFormattingLocales[locale],
      feedMl: milk, diaperCount: nappy, sleepMinutes: sleep,
      updatedAt: now, expiresAt: expiry,
      lastFeedAt: (context["widgetLastFeedAt"] as? String).flatMap {
        formatter.date(from: $0) ?? ISO8601DateFormatter().date(from: $0)
      },
      lastSleepEndedAt: (context["widgetLastSleepEndedAt"] as? String).flatMap {
        formatter.date(from: $0) ?? ISO8601DateFormatter().date(from: $0)
      },
      sleepStartedAt: (context["widgetSleepStartedAt"] as? String).flatMap {
        formatter.date(from: $0) ?? ISO8601DateFormatter().date(from: $0)
      },
      sleepTotalAnchor: (context["widgetSleepTotalAnchor"] as? String).flatMap {
        formatter.date(from: $0) ?? ISO8601DateFormatter().date(from: $0)
      })
    guard snapshot.isCurrent(at: now), var url = TodayWidgetSnapshot.fileURL() else {
      try clear(); return
    }
    // The first successful publication in this process rewrites older protected
    // snapshots even when their content is identical. No repeated metadata reads
    // or writes are needed for subsequent unchanged heartbeats.
    if !requiresStorageMigration,
       let previous = TodayWidgetSnapshot.read(),
       !snapshot.needsPublication(replacing: previous, at: now) { return }
    do {
      // Exclude the directory before writing data, so atomic replacements also
      // inherit backup exclusion without an intermediate backup-visible window.
      var directory = url.deletingLastPathComponent()
      try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
        attributes: [.protectionKey: FileProtectionType.none])
      // createDirectory does not update protection on an existing directory.
      // Migrate old installations as well as new atomic snapshot writes.
      try FileManager.default.setAttributes([.protectionKey: FileProtectionType.none],
        ofItemAtPath: directory.path)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try directory.setResourceValues(values)
      guard try directory.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true else {
        throw NSError(domain: "LittleDaysWidget", code: 1)
      }
      try JSONEncoder().encode(snapshot).write(to: url,
        options: [.atomic, .noFileProtection])
      try url.setResourceValues(values)
      guard try url.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true else {
        throw NSError(domain: "LittleDaysWidget", code: 1)
      }
      requiresStorageMigration = false
      reload()
    } catch {
      try clear()
      throw error
    }
  }
}
