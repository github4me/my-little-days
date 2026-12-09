import Foundation
#if canImport(Darwin)
import Darwin
#else
import Glibc
#endif

struct SleepControlEntry: Codable, Equatable {
  var id: String
  var type = "sleep"
  var start: String
  var note = ""
}

struct SleepControlTimer: Codable, Equatable {
  var entry: SleepControlEntry
  var version: String?
  var dependency: String?
  var canControl: Bool
}

struct SleepControlScope: Codable, Equatable {
  var workspaceKey: String
  var generation: Int
  var bridgeId: String
}

struct SleepControlContext: Codable, Equatable {
  var scope: SleepControlScope
  var enabled: Bool
  var expiresAt: Date
  var locale: String
  var timer: SleepControlTimer?
  /// This child's median recorded sleep, in minutes, for sleeps that start in
  /// the day and at night. Display only: never a target, never an access input.
  var usualDayMinutes: Double? = nil
  var usualNightMinutes: Double? = nil
}

struct SleepControlCommand: Codable {
  var schemaVersion = 1
  var commandId: String
  var recordId: String
  var workspaceKey: String
  var generation: Int
  var bridgeId: String
  var createdAt: String
  var kind: String
  var entry: SleepControlEntry?
  var stoppedAt: String?
  var expectedEntry: SleepControlEntry?
  var baseVersion: String?
  var dependsOn: String?
  var source: String? = nil
  var scope: SleepControlScope {
    SleepControlScope(workspaceKey: workspaceKey, generation: generation, bridgeId: bridgeId)
  }
  func json() throws -> String {
    var envelope = self
    envelope.source = "sleep-control"
    return String(decoding: try JSONEncoder().encode(envelope), as: UTF8.self)
  }
}

struct SleepControlItem: Codable {
  var command: SleepControlCommand
  // nil: still in the extension's durable inbox; pending: imported into the
  // phone's existing family outbox but not yet acknowledged by the server.
  var receipt: String?
}

struct SleepControlDisk: Codable {
  var context: SleepControlContext?
  var revision: String = UUID().uuidString
  var items: [SleepControlItem] = []
  var needsReview = false
  var completed: [String: SleepControlScope] = [:]

  var activeItems: [SleepControlItem] {
    items.filter { $0.command.scope == context?.scope }
  }
  var timer: SleepControlTimer? {
    var result = context?.timer
    for item in activeItems where item.receipt == nil {
      let c = item.command
      if let entry = c.entry, c.kind == "create" {
        result = SleepControlTimer(entry: entry, dependency: c.commandId, canControl: true)
      } else if c.kind == "finish-sleep", result?.entry.id == c.recordId {
        result = nil
      }
    }
    return result
  }
  var pending: Bool { !activeItems.isEmpty }
}

enum SleepControlError: Error, LocalizedError {
  case unavailable, changed, full, storage
  var errorDescription: String? {
    let chinese = Locale.current.identifier.hasPrefix("zh")
    switch self {
    case .unavailable: return chinese ? "请先打开 My Little Days 更新睡眠状态。" : "Open My Little Days to update the sleep status first."
    case .changed: return chinese ? "睡眠状态已改变，请重试。" : "Sleep status changed. Please try again."
    case .full: return chinese ? "请打开 My Little Days 同步已保存的记录。" : "Open My Little Days to sync your saved records."
    case .storage: return chinese ? "未能保存，请重试。" : "Could not save. Please try again."
    }
  }
}

/// A separate App Group inbox. Every read-modify-write re-reads under flock;
/// the widget process must never share the Watch transport's in-memory cache.
final class SleepControlStore {
  static let kind = "LittleDaysSleepControl"
  let directory: URL
  init(directory: URL) { self.directory = directory }

  static func shared() throws -> SleepControlStore {
    #if os(iOS)
    guard let group = Bundle.main.object(forInfoDictionaryKey: "LittleDaysWidgetAppGroup") as? String,
      let root = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else {
      throw SleepControlError.storage
    }
    return SleepControlStore(directory: root.appendingPathComponent("SleepControl", isDirectory: true))
    #else
    throw SleepControlError.storage
    #endif
  }

  private func transaction<T>(write: Bool = true, _ body: (inout SleepControlDisk) throws -> T) throws -> T {
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    #if os(iOS)
    try FileManager.default.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: directory.path)
    #endif
    var root = directory
    var attributes = URLResourceValues(); attributes.isExcludedFromBackup = true
    try root.setResourceValues(attributes)
    let fd = open(directory.appendingPathComponent("store.lock").path, O_CREAT | O_RDWR, S_IRUSR | S_IWUSR)
    guard fd >= 0 else { throw SleepControlError.storage }
    defer { close(fd) }
    // No network, JS or WidgetKit calls while this short cross-process lock is held.
    var acquired = false
    for _ in 0..<100 {
      if flock(fd, LOCK_EX | LOCK_NB) == 0 { acquired = true; break }
      guard errno == EWOULDBLOCK || errno == EAGAIN else { throw SleepControlError.storage }
      usleep(5_000)
    }
    guard acquired else { throw SleepControlError.storage }
    defer { flock(fd, LOCK_UN) }
    let file = directory.appendingPathComponent("inbox-v1.json")
    var disk: SleepControlDisk
    if FileManager.default.fileExists(atPath: file.path) {
      let data = try Data(contentsOf: file)
      guard data.count <= 2_000_000 else { throw SleepControlError.storage }
      disk = try JSONDecoder().decode(SleepControlDisk.self, from: data)
    } else { disk = SleepControlDisk() }
    let encoder = JSONEncoder(); encoder.outputFormatting = [.sortedKeys]
    let original = try encoder.encode(disk)
    let result = try body(&disk)
    let encoded = try encoder.encode(disk)
    if write && encoded != original {
      #if os(iOS)
      let options: Data.WritingOptions = [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
      #else
      let options: Data.WritingOptions = [.atomic]
      #endif
      try encoded.write(to: file, options: options)
    }
    return result
  }

  func read() throws -> SleepControlDisk { try transaction(write: false) { $0 } }

  /// Native bridge has already validated and assigned its generation/bridge ID.
  func publish(_ json: [String: Any]) throws {
    guard let workspace = json["workspaceKey"] as? String,
      let generation = json["generation"] as? Int,
      let bridge = json["bridgeId"] as? String,
      let expires = (json["expiresAt"] as? String).flatMap(Self.date) else {
      try suspend(); return
    }
    let entries = (json["entries"] as? [[String: Any]] ?? []).filter {
      $0["type"] as? String == "sleep" && $0["end"] == nil
    }
    var timer: SleepControlTimer?
    if let entry = entries.first, let id = entry["id"] as? String, let start = entry["start"] as? String {
      timer = SleepControlTimer(entry: SleepControlEntry(id: id, start: start),
        version: entry["version"] as? String, dependency: entry["pendingOperationId"] as? String,
        canControl: entry["canControl"] as? Bool == true)
    }
    let next = SleepControlContext(scope: SleepControlScope(workspaceKey: workspace, generation: generation, bridgeId: bridge),
      enabled: json["status"] as? String == "ready" && json["recordingEnabled"] as? Bool == true && entries.count <= 1,
      expiresAt: expires, locale: json["locale"] as? String ?? "en", timer: timer,
      usualDayMinutes: Self.usualMinutes(json["widgetUsualDaySleepMinutes"]),
      usualNightMinutes: Self.usualMinutes(json["widgetUsualNightSleepMinutes"]))
    try transaction { disk in
      // Expiry renewal alone must not invalidate the displayed button or wake it.
      if disk.context?.scope != next.scope || disk.context?.enabled != next.enabled || disk.context?.timer != next.timer {
        disk.revision = UUID().uuidString
      }
      if disk.context?.scope != next.scope { disk.needsReview = false }
      disk.context = next
    }
  }

  /// A whole number of minutes between 5 and 16 hours, or nothing.
  static func usualMinutes(_ value: Any?) -> Double? {
    guard let number = value as? NSNumber, !(number is Bool) else { return nil }
    let minutes = number.doubleValue
    guard minutes.isFinite, minutes >= 5, minutes <= 16 * 60 else { return nil }
    return minutes.rounded()
  }

  func suspend() throws {
    try transaction { disk in
      disk.context?.enabled = false
      disk.revision = UUID().uuidString
    }
  }

  func setSleeping(_ sleeping: Bool, revision: String, now: Date = Date()) throws {
    try transaction { disk in
      guard let context = disk.context, context.enabled, context.expiresAt > now else { throw SleepControlError.unavailable }
      let current = disk.timer
      // Repeated delivery of the same desired state is an idempotent no-op.
      if (current != nil) == sleeping { return }
      guard disk.revision == revision else { throw SleepControlError.changed }
      try Self.append(sleeping: sleeping, to: &disk, context: context, current: current, now: now)
    }
  }

  /// The Live Activity's Stop action. It ends only the sleep it was drawn for,
  /// in one transaction, and returns false when that sleep is no longer the
  /// running one, so a late or repeated press never ends a newer sleep.
  func finishSleep(recordId: String, now: Date = Date()) throws -> Bool {
    try transaction { disk in
      guard let context = disk.context, context.enabled, context.expiresAt > now else { throw SleepControlError.unavailable }
      guard let current = disk.timer, current.entry.id == recordId else { return false }
      try Self.append(sleeping: false, to: &disk, context: context, current: current, now: now)
      return true
    }
  }

  private static func append(sleeping: Bool, to disk: inout SleepControlDisk, context: SleepControlContext,
    current: SleepControlTimer?, now: Date) throws {
    guard disk.items.count < 500, disk.completed.count + disk.items.count < 10000 else { throw SleepControlError.full }
    let id = UUID().uuidString.lowercased()
    let time = Self.timestamp(now)
    var command = SleepControlCommand(commandId: id, recordId: UUID().uuidString.lowercased(),
      workspaceKey: context.scope.workspaceKey, generation: context.scope.generation,
      bridgeId: context.scope.bridgeId, createdAt: time, kind: sleeping ? "create" : "finish-sleep")
    if sleeping {
      command.entry = SleepControlEntry(id: command.recordId, start: time)
    } else {
      guard let timer = current, timer.canControl,
        let start = Self.date(timer.entry.start), now > start else { throw SleepControlError.unavailable }
      command.recordId = timer.entry.id
      command.expectedEntry = timer.entry
      command.stoppedAt = time
      command.baseVersion = timer.version
      command.dependsOn = timer.dependency
    }
    disk.items.append(SleepControlItem(command: command))
    disk.needsReview = false
    disk.revision = UUID().uuidString
  }

  func pendingCommands() throws -> [String] {
    try read().items.filter { $0.receipt == nil }.map { try $0.command.json() }
  }

  /// Return false for Watch receipts, which remain on the existing transport.
  func acknowledge(_ receipt: [String: Any]) throws -> Bool {
    try transaction { disk in
      guard let id = receipt["commandId"] as? String else { return false }
      if let completed = disk.completed[id] {
        guard completed.workspaceKey == receipt["workspaceKey"] as? String,
          completed.bridgeId == receipt["bridgeId"] as? String,
          completed.generation == receipt["generation"] as? Int else { throw SleepControlError.changed }
        return true
      }
      guard let index = disk.items.firstIndex(where: { $0.command.commandId == id }) else { return false }
      let command = disk.items[index].command
      guard command.workspaceKey == receipt["workspaceKey"] as? String,
        command.bridgeId == receipt["bridgeId"] as? String,
        command.generation == receipt["generation"] as? Int,
        let status = receipt["status"] as? String,
        ["saved", "pending", "shared", "rejected"].contains(status) else { throw SleepControlError.changed }
      if status == "pending" { disk.items[index].receipt = status }
      else {
        disk.completed[id] = command.scope
        disk.items.remove(at: index)
        if status == "rejected" {
          for item in disk.items where item.command.dependsOn == id {
            disk.completed[item.command.commandId] = item.command.scope
          }
          disk.items.removeAll { $0.command.dependsOn == id }
          if command.scope == disk.context?.scope { disk.needsReview = true }
        }
      }
      disk.revision = UUID().uuidString
      return true
    }
  }

  static func date(_ text: String) -> Date? {
    let formatter = ISO8601DateFormatter(); formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter.date(from: text) ?? ISO8601DateFormatter().date(from: text)
  }
  static func timestamp(_ date: Date) -> String {
    let formatter = ISO8601DateFormatter(); formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter.string(from: date)
  }
}
