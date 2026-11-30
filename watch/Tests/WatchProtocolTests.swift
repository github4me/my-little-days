import XCTest
@testable import LittleDaysWatchProtocol

final class WatchProtocolTests: XCTestCase {
  func testCompactMilkAdjustmentUsesFiveMillilitresAndPreservesLegacyValues() {
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(120, increasing: true), 125)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(120, increasing: false), 115)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(137, increasing: true), 142)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(137, increasing: false), 132)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(0, increasing: false), 0)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(2_000, increasing: true), 2_000)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(1_999, increasing: true), 2_000)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(137, bySteps: 3), 152)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(137, bySteps: -3), 122)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(1_999, bySteps: 3), 2_000)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(2, bySteps: -3), 0)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(120, bySteps: Int.max), 2_000)
    XCTAssertEqual(WatchMilkAmountChoices.adjusted(120, bySteps: Int.min), 0)
  }

  func testSleepUsesHoursAndMinutesWithSafeBoundaries() {
    for (minutes, hours, remainder) in [(199.0, 3, 19), (59, 0, 59), (60, 1, 0), (0, 0, 0), (1440, 24, 0), (60.9, 1, 0)] {
      let value = WatchDuration.components(minutes: minutes)
      XCTAssertEqual(value.hour, hours)
      XCTAssertEqual(value.minute, remainder)
    }
    for minutes in [-1.0, .nan, .infinity] {
      XCTAssertEqual(WatchDuration.components(minutes: minutes), DateComponents(hour: 0, minute: 0))
    }
  }

  func testAmendedRejectionClearsOnlyResolvedNoticeAndCannotRegressAcrossDeliveryOrder() throws {
    let entry = WatchEntry(id: "record", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: "command", recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: entry.start, kind: "create", entry: entry)
    var disk = WatchDisk(context: context())
    disk.append(command)
    let rejected = WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: entry.id,
      workspaceKey: command.workspaceKey, bridgeId: command.bridgeId, generation: command.generation,
      status: "rejected", error: "record_changed", contextSequence: 9)
    XCTAssertTrue(disk.acceptReceipt(rejected))
    XCTAssertTrue(disk.outbox[0].needsReview)
    var detailed = rejected
    detailed.conflict = WatchConflict(currentVersion: "v2", currentEditedBy: "Fixture",
      currentEntry: entry, proposedEntry: entry, canReplace: true)
    XCTAssertTrue(disk.acceptReceipt(detailed))
    XCTAssertNotNil(disk.outbox[0].receipt?.conflict, "Fresh conflict detail must not freeze at first rejection")
    disk.dismissNotice(command.id)
    XCTAssertTrue(disk.outbox[0].needsReview, "Actionable conflicts require a real resolution")
    var resolved = rejected
    resolved.resolved = true
    XCTAssertTrue(disk.acceptReceipt(resolved))
    disk.reconcileProjection()
    XCTAssertFalse(disk.outbox[0].needsReview)
    XCTAssertEqual(disk.outbox[0].receipt?.status, "rejected", "Resolution is not success")
    XCTAssertFalse(disk.acceptReceipt(detailed), "Late rejection cannot resurrect a resolved item")
    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(disk))
    XCTAssertFalse(restored.outbox[0].needsReview)
    XCTAssertNil(restored.summaryBase)
  }

  func testDismissalPreservesPendingIntentAndReceiptUpdatesAreScopedAndOrdered() throws {
    let entry = WatchEntry(id: "record", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: "command", recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: entry.start, kind: "create", entry: entry)
    var disk = WatchDisk(context: context(), outbox: [.init(command: command)])
    disk.dismissNotice(command.id)
    XCTAssertNil(disk.outbox[0].noticeDismissed)
    XCTAssertFalse(disk.outbox[0].terminal)
    func receipt(_ status: String, sequence: Int = 10, workspace: String = "family-a", bridge: String = "bridge-a", generation: Int = 3) -> WatchReceipt {
      WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: entry.id, workspaceKey: workspace,
        bridgeId: bridge, generation: generation, status: status, error: nil, contextSequence: sequence)
    }
    XCTAssertFalse(disk.acceptReceipt(receipt("rejected", workspace: "other")))
    XCTAssertFalse(disk.acceptReceipt(receipt("rejected", bridge: "other")))
    XCTAssertFalse(disk.acceptReceipt(receipt("rejected", generation: 4)))
    XCTAssertTrue(disk.acceptReceipt(receipt("rejected")))
    XCTAssertFalse(disk.acceptReceipt(receipt("rejected", sequence: 9)))
    XCTAssertFalse(disk.acceptReceipt(receipt("pending", sequence: 11)))
    XCTAssertFalse(disk.acceptReceipt(receipt("shared", sequence: 11)))
    disk.dismissNotice(command.id)
    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(disk))
    XCTAssertFalse(restored.outbox[0].needsReview)
    XCTAssertEqual(restored.outbox[0].command.id, command.id)
    XCTAssertEqual(restored.outbox[0].receipt?.status, "rejected")
  }

  private func context(_ generation: Int = 3, sequence: Int = 8, workspace: String = "family-a", entries: [WatchEntry] = []) -> WatchContext {
    WatchContext(schemaVersion: 1, workspaceKey: workspace, bridgeId: "bridge-a", generation: generation, sequence: sequence,
      status: "ready", mode: "family", expiresAt: "2026-09-19T12:00:00Z", publishedAt: "2026-09-18T12:00:00Z",
      profile: .init(name: "Fixture", birthDate: "2026-01-01"), entries: entries, language: "en",
      totals: .init(feedMl: 0, feedCount: 0, diaperCount: 0, sleepMinutes: 0))
  }

  func testCanonicalLocalePrefersNewFieldAndKeepsLegacyFallbacks() throws {
    XCTAssertEqual(WatchLocale.supported.count, 12)
    XCTAssertEqual(WatchLocale.canonical("zh_TW"), "zh-Hant")
    XCTAssertEqual(WatchLocale.canonical("fr-CA"), "fr")
    XCTAssertEqual(WatchLocale.resolve(locale: "ja", language: "en"), "ja")
    XCTAssertEqual(WatchLocale.resolve(locale: nil, language: "zh"), "zh-Hans")
    XCTAssertEqual(WatchLocale.resolve(locale: "unsupported", language: "en"), "en")
    XCTAssertEqual(WatchLocale.resolveFormatting(locale: "fr", language: "en",
      formattingLocale: "fr-CA"), "fr-CA")
    XCTAssertEqual(WatchLocale.resolveFormatting(locale: "fr", language: "en",
      formattingLocale: "en-US"), "fr-FR", "A mismatched region cannot override the catalog language")
    XCTAssertEqual(WatchLocale.resolveFormatting(locale: nil, language: nil,
      formattingLocale: nil, system: Locale(identifier: "en-GB")), "en-GB")
    XCTAssertEqual(WatchLocale.resolveFormatting(locale: "en", language: "en",
      formattingLocale: nil, system: Locale(identifier: "en-US")), "en-AU",
      "Old phone contexts retain the app's established English default")

    let encoded = try JSONEncoder().encode(context())
    let decoded = try JSONDecoder().decode(WatchContext.self, from: encoded)
    XCTAssertNil(decoded.locale, "Version 1 contexts without locale must still decode")
    XCTAssertNil(decoded.formattingLocale)
    XCTAssertNil(decoded.recordingEnabled)

    var paused = context()
    paused.recordingEnabled = false
    let restoredPaused = try JSONDecoder().decode(WatchContext.self,
      from: JSONEncoder().encode(paused))
    XCTAssertEqual(restoredPaused.recordingEnabled, false)
    XCTAssertTrue(restoredPaused.isValid(at: WatchClock.date("2026-09-19T11:59:59Z")!),
      "Pausing new records must not hide an already-issued conflict context")
  }

  func testContextExpiresAndOldSnapshotsCannotCrossInvalidation() {
    let current = context()
    XCTAssertTrue(current.isValid(at: WatchClock.date("2026-09-19T11:59:59Z")!))
    XCTAssertFalse(current.isValid(at: WatchClock.date("2026-09-19T12:00:00Z")!))
    XCTAssertFalse(current.isValid(at: WatchClock.date("2026-09-17T12:00:00Z")!))
    XCTAssertFalse(context(2, sequence: 999).supersedes(current))
    XCTAssertFalse(context(3, sequence: 9, workspace: "family-b").supersedes(current))
    XCTAssertTrue(context(4, sequence: 9, workspace: "family-b").supersedes(current))
  }

  func testUnacknowledgedStopOverlaysOlderRunningSnapshot() {
    let entry = WatchEntry(id: "record-1", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8, createdAt: "2026-09-18T12:05:00Z",
      kind: "finish-sleep", stoppedAt: "2026-09-18T12:05:00Z", expectedEntry: entry)
    var disk = WatchDisk(context: context(entries: [entry]), outbox: [.init(command: command)])
    disk.acceptContext(context(sequence: 9, entries: [entry]))
    XCTAssertTrue(disk.visibleEntries().isEmpty)
  }

  func testOldWorkspaceCommandIsNotProjectedIntoNewWorkspace() {
    let entry = WatchEntry(id: "record-1", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8, createdAt: entry.start, kind: "create", entry: entry)
    var disk = WatchDisk(context: context(), outbox: [.init(command: command)])
    XCTAssertEqual(disk.visibleEntries().count, 1)
    disk.acceptContext(context(4, sequence: 9, workspace: "family-b"))
    XCTAssertTrue(disk.visibleEntries().isEmpty)
    XCTAssertEqual(disk.outbox.count, 1, "Keep original-context intent, never silently replay into the new family")
  }

  func testTransportMetadataDoesNotBecomeRecordPayload() {
    let entry = WatchEntry(id: "record", type: "feed", start: "2026-09-18T12:00:00Z", feedRunning: true,
      feedKind: "formula", version: "base-version", canControl: true, pendingOperationId: "pending")
    XCTAssertNil(entry.commandEntry.version)
    XCTAssertNil(entry.commandEntry.canControl)
    XCTAssertNil(entry.commandEntry.pendingOperationId)
  }

  func testReceiptArrivingAfterSnapshotDoesNotLeaveStaleLocalStartOverlay() {
    let entry = WatchEntry(id: "record-1", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: entry.start, kind: "create", entry: entry)
    var disk = WatchDisk(context: context(sequence: 10, entries: [entry]), outbox: [.init(command: command)])
    disk.outbox[0].receipt = WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, status: "shared", error: nil, contextSequence: 10)
    disk.reconcileProjection()
    XCTAssertTrue(disk.outbox[0].projectionReconciled)
    disk.acceptContext(context(sequence: 11))
    XCTAssertTrue(disk.visibleEntries().isEmpty, "A later phone stop must not be replaced by the local start")
  }

  func testRejectedIntentIsNotPrunedWithCompletedReceiptHistory() {
    let entry = WatchEntry(id: "record-1", type: "sleep", start: "2026-09-18T12:00:00Z")
    let command = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: entry.start, kind: "create", entry: entry)
    let receipt = WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: entry.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, status: "rejected", error: "invalid_record_time", contextSequence: 8)
    var disk = WatchDisk(context: context(), outbox: Array(repeating: .init(command: command, receipt: receipt), count: 150))
    disk.acceptContext(context(sequence: 9))
    XCTAssertEqual(disk.outbox.count, 150)
  }

  func testTerminalConflictResolutionRemovesReviewedReceiptAndKeepsResolutionHistory() throws {
    let current = WatchEntry(id: "record-1", type: "sleep", start: "2026-09-18T12:00:00Z",
      end: "2026-09-18T12:05:00Z")
    let proposed = WatchEntry(id: current.id, type: "sleep", start: current.start,
      end: "2026-09-18T12:06:00Z")
    let original = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: current.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: proposed.end!, kind: "finish-sleep", stoppedAt: proposed.end)
    let conflict = WatchConflict(currentVersion: "current-version", currentEditedBy: "Other Parent",
      currentEntry: current, proposedEntry: proposed, canReplace: true)
    let rejected = WatchReceipt(schemaVersion: 1, commandId: original.id, recordId: original.recordId,
      workspaceKey: original.workspaceKey, bridgeId: original.bridgeId, generation: original.generation,
      status: "rejected", error: "record_changed", contextSequence: 8, conflict: conflict)
    let resolution = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: current.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: "2026-09-18T12:07:00Z", kind: "resolve-conflict", baseVersion: "current-version",
      resolution: "replace", conflictOperationId: original.id)
    var disk = WatchDisk(context: context(entries: [current]),
      outbox: [.init(command: original, receipt: rejected), .init(command: resolution)])
    disk.outbox[1].receipt = WatchReceipt(schemaVersion: 1, commandId: resolution.id,
      recordId: resolution.recordId, workspaceKey: resolution.workspaceKey, bridgeId: resolution.bridgeId,
      generation: resolution.generation, status: "shared", error: nil, contextSequence: 8)
    disk.reconcileProjection()
    XCTAssertFalse(disk.outbox.contains { $0.id == original.id })
    XCTAssertEqual(disk.outbox.first { $0.id == resolution.id }?.projectionReconciled, true)

    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(disk))
    XCTAssertEqual(restored.outbox.first?.command.resolution, "replace")
    XCTAssertEqual(restored.outbox.first?.command.conflictOperationId, original.id)
  }

  func testSharedFixturesDecodeAndReencodeTheDomainNoteAndBottlePlaceholder() throws {
    let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("Fixtures")
    for file in ["command-v1.json", "feed-start-v1.json"] {
      let command = try JSONDecoder().decode(WatchCommand.self, from: Data(contentsOf: fixtures.appendingPathComponent(file)))
      XCTAssertEqual(command.entry?.note, "")
      let roundTrip = try JSONDecoder().decode(WatchCommand.self, from: Data(command.json().utf8))
      XCTAssertEqual(roundTrip.entry, command.entry)
      if command.entry?.type == "feed" {
        XCTAssertEqual(command.entry?.amount, 0)
        XCTAssertEqual(command.entry?.feedRunning, true)
      }
    }
  }

  private func bottle(_ id: String = "record-1", amount: Double = 0) -> WatchEntry {
    WatchEntry(id: id, type: "feed", start: "2026-09-18T12:00:00Z", feedRunning: true,
      amount: amount, feedKind: "formula")
  }

  func testSelectedBottleAmountSurvivesPhoneEchoAndWatchRestartWithoutChangingRecord() throws {
    let feed = bottle()
    var disk = WatchDisk(context: context(entries: [feed]))
    disk.rememberMilkAmount(150, for: feed)
    disk.acceptContext(context(sequence: 9, entries: [feed]))
    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(disk))
    XCTAssertEqual(restored.initialMilkAmount(for: feed), 150)
    XCTAssertEqual(restored.visibleEntries().first?.amount, 0, "Prepared milk is not consumed milk")
    XCTAssertEqual(restored.visibleEntries().first?.commandEntry.amount, 0)
    XCTAssertEqual(restored.initialMilkAmount(for: bottle("other-feed")), 120)
  }

  func testAmountDraftSurvivesPendingStartBeforePhoneSnapshot() {
    let feed = bottle()
    let command = WatchCommand(schemaVersion: 1, commandId: UUID().uuidString, recordId: feed.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, snapshotSequence: 8,
      createdAt: feed.start, kind: "create", entry: feed)
    var disk = WatchDisk(context: context(), outbox: [.init(command: command)])
    disk.rememberMilkAmount(150, for: feed)
    disk.acceptContext(context(sequence: 9))
    XCTAssertEqual(disk.initialMilkAmount(for: feed), 150)
    disk.outbox[0].receipt = WatchReceipt(schemaVersion: 1, commandId: command.id, recordId: feed.id,
      workspaceKey: "family-a", bridgeId: "bridge-a", generation: 3, status: "rejected", error: "running_feed", contextSequence: 9)
    disk.reconcileProjection()
    XCTAssertNil(disk.milkAmountDraft)
  }

  func testAmountDraftNeverCrossesFamilyOrGenerationAndClearsWhenFeedEnds() {
    let feed = bottle()
    var disk = WatchDisk(context: context(entries: [feed]))
    disk.rememberMilkAmount(150, for: feed)
    var switched = disk
    switched.acceptContext(context(4, sequence: 9, workspace: "family-b", entries: [feed]))
    XCTAssertNil(switched.milkAmountDraft)
    XCTAssertEqual(switched.initialMilkAmount(for: feed), 120)
    switched = disk
    switched.acceptContext(context(4, sequence: 9, entries: [feed]))
    XCTAssertNil(switched.milkAmountDraft)
    disk.acceptContext(context(sequence: 9))
    XCTAssertNil(disk.milkAmountDraft)
  }

  func testMilkAmountBoundsAndOldDiskCompatibility() throws {
    let feed = bottle()
    var disk = try JSONDecoder().decode(WatchDisk.self, from: Data("{\"outbox\":[],\"retiredBridgeIds\":[]}".utf8))
    XCTAssertNil(disk.milkAmountDraft)
    XCTAssertEqual(disk.initialMilkAmount(for: feed), 120, "Unfinished zero placeholder is not the selected amount")
    XCTAssertEqual(disk.initialMilkAmount(for: bottle(amount: 150)), 150)
    XCTAssertEqual(disk.initialMilkAmount(for: bottle(amount: .infinity)), 120)
    XCTAssertEqual(disk.initialMilkAmount(for: bottle(amount: 2_001)), 120)
    disk.acceptContext(context(entries: [feed]))
    for amount in [0, 150, 2_000] {
      disk.rememberMilkAmount(amount, for: feed)
      XCTAssertEqual(disk.initialMilkAmount(for: feed), amount)
    }
    for invalid in [-1, 2_001] {
      disk.rememberMilkAmount(invalid, for: feed)
      XCTAssertEqual(disk.initialMilkAmount(for: feed), 2_000)
    }
    let breast = WatchEntry(id: "breast", type: "feed", start: feed.start, feedRunning: true, feedKind: "breast-left")
    disk.rememberMilkAmount(90, for: breast)
    XCTAssertEqual(disk.milkAmountDraft?.recordId, feed.id)
  }

  func testMilkAmountChoicesUseFiveMillilitreStepsIncludingBoundsAndDefault() {
    let choices = WatchMilkAmountChoices.values()
    XCTAssertEqual(choices.count, 401)
    XCTAssertEqual(choices.first, 0)
    XCTAssertEqual(choices.last, 2_000)
    XCTAssertTrue(choices.contains(120))
    XCTAssertEqual(Set(choices).count, choices.count)
    for (previous, next) in zip(choices, choices.dropFirst()) {
      XCTAssertEqual(next - previous, 5)
    }
    for amount in [0, 120, 2_000, -1, 2_001] {
      XCTAssertEqual(WatchMilkAmountChoices.values(preserving: amount), choices)
    }
  }

  func testMilkAmountChoicesPreserveExactLegacyAmountsWithoutChangingRecords() throws {
    for amount in [1, 137, 1_999] {
      let choices = WatchMilkAmountChoices.values(preserving: amount)
      XCTAssertEqual(choices.count, 402)
      XCTAssertEqual(choices.filter { $0 % 5 != 0 }, [amount])
      XCTAssertEqual(choices.filter { $0 % 5 == 0 }, WatchMilkAmountChoices.standard)
      XCTAssertEqual(choices, choices.sorted())
      XCTAssertEqual(Set(choices).count, choices.count)
    }

    let feed = bottle(amount: 137)
    var disk = WatchDisk(context: context(entries: [feed]))
    XCTAssertEqual(disk.initialMilkAmount(for: feed), 137)
    disk.rememberMilkAmount(143, for: feed)
    let restored = try JSONDecoder().decode(WatchDisk.self, from: JSONEncoder().encode(disk))
    let initialAmount = restored.initialMilkAmount(for: feed)
    XCTAssertEqual(initialAmount, 143)
    XCTAssertTrue(WatchMilkAmountChoices.values(preserving: initialAmount).contains(143))
    XCTAssertEqual(restored.visibleEntries().first?.amount, 137)
    XCTAssertEqual(restored.visibleEntries().first?.commandEntry.amount, 137)
  }
}
