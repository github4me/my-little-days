import Foundation
#if canImport(CryptoKit)
import CryptoKit
#endif

/// A local overlay of durably queued actions; never renews a permission lease.
enum SleepControlProjection {
  #if os(iOS)
  static func read() -> TodayWidgetSnapshot? {
    guard let snapshot = TodayWidgetSnapshot.read() else { return nil }
    guard let disk = try? SleepControlStore.shared().read() else { return snapshot }
    return applying(disk, to: snapshot)
  }

  #endif

  static func applying(_ disk: SleepControlDisk, to snapshot: TodayWidgetSnapshot) -> TodayWidgetSnapshot {
    guard let context = disk.context, context.enabled else { return snapshot }
    #if canImport(CryptoKit)
    let scope = context.scope
    let binding = SHA256.hash(data: Data("\(scope.bridgeId)|\(scope.generation)|\(scope.workspaceKey)".utf8))
      .map { String(format: "%02x", $0) }.joined()
    guard snapshot.binding == binding else { return snapshot }
    #endif
    var result = snapshot
    var total = snapshot.sleepMinutes
    var cursor = snapshot.updatedAt
    var sleeping = snapshot.sleepStartedAt != nil
    let calendar = TodayWidgetSnapshot.localCalendar
    let dayEnd = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: snapshot.updatedAt))!
    var hasLocalAction = false
    for item in disk.activeItems where item.receipt == nil {
      let command = item.command
      guard let event = SleepControlStore.date(command.createdAt) else { continue }
      hasLocalAction = true
      // A phone publication may already include this action before its receipt
      // reaches the extension. Never add that observed interval a second time.
      if event > cursor {
        if sleeping { total += max(0, min(event, dayEnd).timeIntervalSince(min(cursor, dayEnd))) / 60 }
        cursor = event
      }
      if let entry = command.entry, command.kind == "create",
        let date = SleepControlStore.date(entry.start) {
        result.sleepStartedAt = date
        sleeping = true
      } else if let end = command.stoppedAt.flatMap(SleepControlStore.date), command.kind == "finish-sleep" {
        result.sleepStartedAt = nil
        result.lastSleepEndedAt = end
        sleeping = false
      }
    }
    if hasLocalAction {
      result.sleepMinutes = total
      if TodayWidgetSnapshot.dayKey(cursor) == snapshot.day {
        result.updatedAt = cursor
        result.sleepTotalAnchor = sleeping ? cursor.addingTimeInterval(-total * 60) : nil
      } else {
        // Yesterday's totals must not become today's totals. The Lock Screen
        // elapsed anchors still work across midnight until the original expiry.
        result.sleepTotalAnchor = nil
      }
    }
    result.sleepControlPending = disk.pending
    result.sleepControlNeedsReview = disk.needsReview
    return result
  }
}
