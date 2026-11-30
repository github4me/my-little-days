import XCTest
@testable import LittleDaysWatchProtocol

final class WatchFeedActionTests: XCTestCase {
  private let started = "2026-10-11T10:00:00Z"
  private var now: Date { WatchClock.date("2026-10-11T10:23:45.678Z")! }
  private var utc: Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(secondsFromGMT: 0)!
    return calendar
  }
  private func feed(_ kind: String = "formula", amount: Double = 0) -> WatchEntry {
    WatchEntry(id: "feed-a", type: "feed", start: started, feedRunning: true,
      amount: ["formula", "expressed"].contains(kind) ? amount : nil, feedKind: kind,
      version: "sha256:" + String(repeating: "a", count: 64), canControl: true, canDiscard: true)
  }
  private func context(entries: [WatchEntry] = [], sequence: Int = 8, workspace: String = "personal-a",
    bridge: String = "bridge-a", generation: Int = 3, enabled: Bool? = true) -> WatchContext {
    WatchContext(schemaVersion: 1, workspaceKey: workspace, bridgeId: bridge, generation: generation,
      sequence: sequence, status: "ready", mode: "personal", expiresAt: "2026-10-12T10:00:00Z",
      publishedAt: started, profile: .init(name: "Fixture", birthDate: "2026-01-01"),
      entries: entries, language: "en", totals: .init(feedMl: 250 + entries.reduce(0) { $0 + ($1.amount ?? 0) },
        feedCount: 2 + entries.count, diaperCount: 4, sleepMinutes: 0),
      totalsDate: "2026-10-11", sleepRanges: [], feedDiscardEnabled: enabled)
  }
  private func create(_ entry: WatchEntry, context: WatchContext) -> WatchCommand {
    WatchCommand(schemaVersion: 1, commandId: "start-a", recordId: entry.id,
      workspaceKey: context.workspaceKey, bridgeId: context.bridgeId, generation: context.generation,
      snapshotSequence: context.sequence, createdAt: started, kind: "create", entry: entry.commandEntry)
  }
  private func receipt(_ command: WatchCommand, status: String = "saved", sequence: Int = 9) -> WatchReceipt {
    WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: command.recordId,
      workspaceKey: command.workspaceKey, bridgeId: command.bridgeId, generation: command.generation,
      status: status, error: status == "rejected" ? "record_changed" : nil, contextSequence: sequence)
  }

  func testDiscardCapabilityAndPermissionFailClosedWhilePendingOwnStartKeepsImmutableDependency() throws {
    let entry = feed()
    for capability: Bool? in [nil, false] {
      let context = context(entries: [entry], enabled: capability)
      let disk = WatchDisk(context: context)
      XCTAssertFalse(disk.canDiscardFeed(entry, at: now))
      XCTAssertNil(disk.feedCommand("discard-feed", entry: entry, expectedContext: context, at: now))
      var pending = WatchDisk(context: self.context(enabled: capability))
      pending.append(create(entry, context: pending.context!))
      XCTAssertFalse(pending.canDiscardFeed(entry.commandEntry, at: now), "An own start does not enable an old phone")
      let decoded = try JSONDecoder().decode(WatchContext.self, from: JSONEncoder().encode(context))
      XCTAssertEqual(decoded.feedDiscardEnabled, capability)
    }
    var denied = entry
    denied.canDiscard = false
    var disk = WatchDisk(context: context(entries: [denied]))
    XCTAssertFalse(disk.canDiscardFeed(denied, at: now), "Finish permission does not grant deletion")
    XCTAssertNotNil(disk.feedCommand("finish-feed", entry: denied, expectedContext: disk.context,
      at: now, stoppedAt: now, amount: 120))

    let local = entry.commandEntry
    disk = WatchDisk(context: context())
    let original = create(local, context: disk.context!)
    let originalJSON = try original.json()
    disk.append(original)
    disk.rememberMilkAmount(145, for: local)
    let discard = try XCTUnwrap(disk.feedCommand("discard-feed", entry: local,
      expectedContext: disk.context, at: now))
    XCTAssertEqual(discard.dependsOn, original.id)
    XCTAssertNil(discard.baseVersion)
    XCTAssertNil(discard.stoppedAt)
    XCTAssertNil(discard.amount)
    XCTAssertEqual(discard.expectedEntry, local)
    XCTAssertEqual(disk.milkAmountDraft?.amount, 145, "Preparing an intent does not clear durable draft")
    var candidate = disk
    candidate.append(discard)
    XCTAssertTrue(candidate.visibleEntries().isEmpty)
    XCTAssertNil(candidate.milkAmountDraft)
    XCTAssertEqual(try candidate.outbox[0].command.json(), originalJSON)
    XCTAssertEqual(disk.visibleEntries(), [local], "Uncommitted copy cannot project a failed disk write")
    XCTAssertEqual(disk.milkAmountDraft?.amount, 145)
    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(candidate))
    XCTAssertTrue(restored.visibleEntries().isEmpty)
    XCTAssertEqual(restored.outbox[1].command.dependsOn, original.id)
    XCTAssertEqual(try restored.outbox[0].command.json(), originalJSON)
  }

  func testFeedDependencyNeverCrossesWorkspaceBridgeOrGenerationAndMissingPhoneGuardIsDenied() throws {
    let entry = feed()
    let current = context(entries: [entry])
    for foreign in [context(workspace: "other"), context(bridge: "other"), context(generation: 4)] {
      let disk = WatchDisk(context: current, outbox: [.init(command: create(entry, context: foreign))])
      let command = try XCTUnwrap(disk.feedCommand("discard-feed", entry: entry,
        expectedContext: current, at: now))
      XCTAssertNil(command.dependsOn)
      XCTAssertEqual(command.baseVersion, entry.version)
      let plain = entry.commandEntry
      let unguarded = WatchDisk(context: context(entries: [plain]),
        outbox: [.init(command: create(plain, context: foreign))])
      XCTAssertFalse(unguarded.canDiscardFeed(plain, at: now))
    }
    var missing = entry
    missing.version = nil
    let unguarded = WatchDisk(context: context(entries: [missing]))
    XCTAssertFalse(unguarded.canDiscardFeed(missing, at: now))
    missing.pendingOperationId = "phone-start"
    let pending = WatchDisk(context: context(entries: [missing]))
    let command = try XCTUnwrap(pending.feedCommand("discard-feed", entry: missing,
      expectedContext: pending.context, at: now))
    XCTAssertEqual(command.dependsOn, "phone-start")
    XCTAssertNil(command.baseVersion)
    XCTAssertNil(command.expectedEntry?.pendingOperationId)
  }

  func testDiscardCarriesPhoneGuardAndStripsTransportMetadataWithoutRequiringFinishPermission() throws {
    var entry = feed(amount: 135)
    entry.canControl = false
    let context = context(entries: [entry])
    let disk = WatchDisk(context: context)
    XCTAssertTrue(disk.canDiscardFeed(entry, at: now))
    let command = try XCTUnwrap(disk.feedCommand("discard-feed", entry: entry,
      expectedContext: context, at: now))
    XCTAssertEqual(command.baseVersion, entry.version)
    XCTAssertNil(command.dependsOn)
    XCTAssertEqual(command.expectedEntry?.amount, 135)
    XCTAssertNil(command.expectedEntry?.canDiscard)
    XCTAssertNil(command.expectedEntry?.canControl)
    XCTAssertNil(command.expectedEntry?.version)
    let json = try command.json()
    let restored = try JSONDecoder().decode(WatchCommand.self, from: Data(json.utf8))
    XCTAssertEqual(restored.kind, "discard-feed")
    XCTAssertEqual(restored.baseVersion, entry.version)
    XCTAssertNil(disk.feedCommand("finish-feed", entry: entry, expectedContext: context,
      at: now, stoppedAt: now, amount: 135))
  }

  func testFeedActionsRejectStaleContextsEntriesExpiryAndDuplicateFinishOrDiscard() throws {
    let entry = feed()
    let original = context(entries: [entry])
    for kind in ["finish-feed", "discard-feed"] {
      let disk = WatchDisk(context: original)
      XCTAssertNil(disk.feedCommand(kind, entry: entry, expectedContext: nil, at: now,
        stoppedAt: now, amount: 120))
      for other in [context(entries: [entry], workspace: "other"),
                    context(entries: [entry], bridge: "other"),
                    context(entries: [entry], generation: 4)] {
        XCTAssertNil(disk.feedCommand(kind, entry: entry, expectedContext: other, at: now,
          stoppedAt: now, amount: 120))
      }
      XCTAssertNil(disk.feedCommand(kind, entry: entry, expectedContext: original,
        at: WatchClock.date("2026-10-12T10:00:00Z")!, stoppedAt: now, amount: 120))
      var paused = original
      paused.recordingEnabled = false
      XCTAssertNil(WatchDisk(context: paused).feedCommand(kind, entry: entry,
        expectedContext: paused, at: now, stoppedAt: now, amount: 120))
      var changed = entry
      changed.version = "changed"
      XCTAssertNil(disk.feedCommand(kind, entry: changed, expectedContext: original,
        at: now, stoppedAt: now, amount: 120))
      changed = entry
      changed.feedRunning = false
      XCTAssertNil(disk.feedCommand(kind, entry: changed, expectedContext: original,
        at: now, stoppedAt: now, amount: 120))
      var pending = disk
      pending.append(try XCTUnwrap(disk.feedCommand(kind, entry: entry, expectedContext: original,
        at: now, stoppedAt: now, amount: 120)))
      for next in ["finish-feed", "discard-feed"] {
        XCTAssertNil(pending.feedCommand(next, entry: entry, expectedContext: original,
          at: now, stoppedAt: now, amount: 120), "No second finish/discard after durable projection")
      }
      XCTAssertEqual(pending.outbox.count, 1)
    }
  }

  func testDirectFinishUsesSelectedDraftAndTapTimestampWithBottleBoundsAndBreastWithoutAmount() throws {
    for kind in ["formula", "expressed", "breast-left", "breast-right", "breast-both"] {
      let entry = feed(kind)
      var disk = WatchDisk(context: context(entries: [entry]))
      disk.rememberMilkAmount(145, for: entry)
      let selected = entry.isBottle ? Double(disk.initialMilkAmount(for: entry)) : nil
      let finish = try XCTUnwrap(disk.feedCommand("finish-feed", entry: entry,
        expectedContext: disk.context, at: now, stoppedAt: now, amount: selected))
      XCTAssertEqual(finish.stoppedAt, WatchClock.string(now))
      XCTAssertEqual(finish.amount, entry.isBottle ? 145 : nil)
      XCTAssertEqual(finish.expectedEntry?.amount, entry.isBottle ? 0 : nil)
      disk.append(finish)
      XCTAssertNil(disk.milkAmountDraft)
      XCTAssertTrue(disk.visibleEntries().isEmpty)
      XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedMl, entry.isBottle ? 395 : 250)
      XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 3)
    }
    let entry = feed()
    let disk = WatchDisk(context: context(entries: [entry]))
    for amount: Double? in [nil, -1, 2_001, .nan, .infinity] {
      XCTAssertNil(disk.feedCommand("finish-feed", entry: entry, expectedContext: disk.context,
        at: now, stoppedAt: now, amount: amount))
    }
    for amount in [0.0, 137.5, 2_000] {
      XCTAssertEqual(disk.feedCommand("finish-feed", entry: entry, expectedContext: disk.context,
        at: now, stoppedAt: now, amount: amount)?.amount, amount)
    }
    XCTAssertNil(disk.feedCommand("finish-feed", entry: entry, expectedContext: disk.context,
      at: now, stoppedAt: entry.startedAt.addingTimeInterval(-1), amount: 120))
    XCTAssertNotNil(disk.feedCommand("finish-feed", entry: entry, expectedContext: disk.context,
      at: now, stoppedAt: entry.startedAt, amount: 120))
  }

  func testDiscardProjectionRemovesLocalContributionOrPhoneBaselineExactlyOnceInBothReceiptOrders() throws {
    for phoneStarted in [false, true] {
      for snapshotFirst in [false, true] {
        let entry = phoneStarted ? feed(amount: 135) : feed().commandEntry
        var disk = WatchDisk(context: context(entries: phoneStarted ? [entry] : []))
        if !phoneStarted { disk.append(create(entry, context: disk.context!)) }
        let discard = try XCTUnwrap(disk.feedCommand("discard-feed", entry: entry,
          expectedContext: disk.context, at: now))
        disk.append(discard)
        XCTAssertTrue(disk.visibleEntries().isEmpty)
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedMl, 250)
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 2)
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.diaperCount, 4)
        let snapshot = context(sequence: 10)
        if snapshotFirst { disk.acceptContext(snapshot) }
        let commands = disk.outbox.map(\.command)
        for command in commands {
          XCTAssertTrue(disk.acceptReceipt(receipt(command, sequence: command.kind == "create" ? 9 : 10)))
        }
        disk.reconcileProjection()
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedMl, 250)
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 2)
        if !snapshotFirst { disk.acceptContext(snapshot) }
        XCTAssertNil(disk.summaryBase)
        XCTAssertTrue(disk.visibleEntries().isEmpty)
        XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 2)
        XCTAssertFalse(disk.acceptReceipt(receipt(discard, status: "pending", sequence: 11)))
        disk.acceptContext(context(entries: [entry], sequence: 8))
        XCTAssertTrue(disk.visibleEntries().isEmpty, "A stale phone snapshot cannot resurrect a discarded timer")
      }
    }
  }

  func testRejectedDiscardRestoresTimerAndTotalsButRejectedStartDoesNotProjectDependentDiscard() throws {
    let entry = feed(amount: 135)
    var disk = WatchDisk(context: context(entries: [entry]))
    let discard = try XCTUnwrap(disk.feedCommand("discard-feed", entry: entry,
      expectedContext: disk.context, at: now))
    disk.append(discard)
    XCTAssertTrue(disk.acceptReceipt(receipt(discard, status: "rejected")))
    disk.reconcileProjection()
    XCTAssertEqual(disk.visibleEntries(), [entry])
    XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedMl, 385)
    XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 3)
    XCTAssertTrue(disk.outbox[0].needsReview)

    let local = entry.commandEntry
    disk = WatchDisk(context: context())
    let start = create(local, context: disk.context!)
    disk.append(start)
    let dependent = try XCTUnwrap(disk.feedCommand("discard-feed", entry: local,
      expectedContext: disk.context, at: now))
    disk.append(dependent)
    XCTAssertTrue(disk.acceptReceipt(receipt(start, status: "rejected")))
    disk.reconcileProjection()
    XCTAssertTrue(disk.visibleEntries().isEmpty)
    XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedMl, 250)
    XCTAssertEqual(disk.summary(at: now, calendar: utc)?.totals.feedCount, 2)
    XCTAssertEqual(disk.outbox.count, 2, "Rejected and dependent durable intents remain available for reconciliation")
    disk.acceptContext(context(sequence: 9, workspace: "other", generation: 4, enabled: true))
    XCTAssertNil(disk.summaryBase)
    XCTAssertEqual(disk.outbox.count, 2)
    XCTAssertTrue(disk.visibleEntries().isEmpty)
  }
}
