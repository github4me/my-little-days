import XCTest
@testable import LittleDaysWidgetModel
import CryptoKit

final class SleepControlStoreTests: XCTestCase {
  let now = Date(timeIntervalSince1970: 1_800_000_000)
  let bridge = "11111111-1111-4111-8111-111111111111"
  func store() throws -> SleepControlStore {
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    addTeardownBlock { try? FileManager.default.removeItem(at: dir) }
    return SleepControlStore(directory: dir)
  }
  func context(workspace: String = "personal", generation: Int = 1, timer: [String: Any]? = nil) -> [String: Any] {
    ["workspaceKey": workspace, "generation": generation, "bridgeId": bridge,
     "status": "ready", "recordingEnabled": true, "locale": "zh-Hans",
     "expiresAt": SleepControlStore.timestamp(now.addingTimeInterval(86400)),
     "entries": timer.map { [$0] } ?? []]
  }
  func receipt(_ command: SleepControlCommand, _ status: String) -> [String: Any] {
    ["commandId": command.commandId, "workspaceKey": command.workspaceKey,
     "generation": command.generation, "bridgeId": command.bridgeId, "status": status]
  }
  func start(_ s: SleepControlStore) throws {
    try s.setSleeping(true, revision: s.read().revision, now: now)
  }

  func testStartAndStopSurviveProcessRestartAndPreserveExactTimes() throws {
    let s = try store(); try s.publish(context()); try start(s)
    let reopened = SleepControlStore(directory: s.directory)
    let first = try reopened.read().items[0].command
    XCTAssertEqual(first.kind, "create")
    XCTAssertEqual(first.entry?.start, SleepControlStore.timestamp(now))
    XCTAssertEqual(first.entry?.note, "")
    try reopened.setSleeping(false, revision: reopened.read().revision, now: now.addingTimeInterval(2500))
    let disk = try s.read(); XCTAssertNil(disk.timer); XCTAssertEqual(disk.items.count, 2)
    let finish = disk.items[1].command
    XCTAssertEqual(finish.dependsOn, first.commandId)
    XCTAssertEqual(finish.recordId, first.recordId)
    XCTAssertEqual(finish.stoppedAt, SleepControlStore.timestamp(now.addingTimeInterval(2500)))
    let json = try JSONSerialization.jsonObject(with: Data(first.json().utf8)) as! [String: Any]
    XCTAssertEqual(json["schemaVersion"] as? Int, 1)
    XCTAssertNil(json["scope"])
    XCTAssertEqual(try s.pendingCommands().count, 2)
  }

  func testRepeatedDesiredStateIsIdempotentAndStaleOppositeActionFails() throws {
    let s = try store(); try s.publish(context()); let old = try s.read().revision
    try start(s)
    try s.setSleeping(true, revision: old, now: now)
    XCTAssertEqual(try s.read().items.count, 1)
    XCTAssertThrowsError(try s.setSleeping(false, revision: old, now: now.addingTimeInterval(10)))
    XCTAssertNotNil(try s.read().timer)
  }

  func testConcurrentInstancesNeverAdmitDuplicateSleepStart() throws {
    let s = try store(); try s.publish(context()); let revision = try s.read().revision
    DispatchQueue.concurrentPerform(iterations: 20) { _ in
      try! SleepControlStore(directory: s.directory).setSleeping(true, revision: revision, now: now)
    }
    XCTAssertEqual(try s.read().items.count, 1)
  }

  func testReceiptRemovesOnlyImportedCommandAndRetainsOfflineFinish() throws {
    let s = try store(); try s.publish(context()); try start(s)
    let first = try s.read().items[0].command
    try s.setSleeping(false, revision: s.read().revision, now: now.addingTimeInterval(60))
    try s.publish(context(timer: ["id":first.recordId,"type":"sleep","start":first.createdAt,"canControl":true,"pendingOperationId":first.commandId]))
    XCTAssertTrue(try s.acknowledge(receipt(first, "pending")))
    XCTAssertNil(try s.read().timer)
    XCTAssertEqual(try s.pendingCommands().count, 1)
    XCTAssertTrue(try s.read().pending)
    XCTAssertTrue(try s.acknowledge(receipt(first, "shared")))
    XCTAssertEqual(try s.read().items.count, 1)
    let reopened = SleepControlStore(directory: s.directory)
    XCTAssertTrue(try reopened.acknowledge(receipt(first, "shared")))
    XCTAssertEqual(try reopened.read().items.count, 1)
  }

  func testChangedFamilyBlocksOldButtonAndNeverOverlaysAnotherWorkspace() throws {
    let s = try store(); try s.publish(context()); let old = try s.read().revision
    try start(s); try s.publish(context(workspace: "family-other", generation: 2))
    XCTAssertNil(try s.read().timer)
    XCTAssertFalse(try s.read().pending)
    XCTAssertThrowsError(try s.setSleeping(true, revision: old, now: now))
    // Deliver to the app to obtain an explicit membership_changed rejection.
    XCTAssertEqual(try s.pendingCommands().count, 1)
  }

  func testSiblingSwitchFencesOldButtonButPreservesItsAlreadySavedAction() throws {
    let s = try store()
    try s.publish(context(workspace: "child-a"))
    try start(s)
    let old = try s.read().revision
    let first = try s.read().items[0].command
    try s.publish(context(workspace: "child-b"))
    XCTAssertNil(try s.read().timer)
    XCTAssertFalse(try s.read().pending)
    XCTAssertThrowsError(try s.setSleeping(true, revision: old, now: now))
    let inbox = try s.pendingCommands()
    XCTAssertEqual(inbox.count, 1)
    let command = try JSONDecoder().decode(SleepControlCommand.self, from: Data(inbox[0].utf8))
    XCTAssertEqual(command.workspaceKey, "child-a")
    XCTAssertEqual(command.source, "sleep-control")
    XCTAssertTrue(try s.acknowledge(receipt(first, "saved")))
    XCTAssertFalse(try s.read().pending)
  }

  func testRejectedStartRetiresDependentStopWithoutInventingSuccess() throws {
    let s = try store(); try s.publish(context()); try start(s)
    let first = try s.read().items[0].command
    try s.setSleeping(false, revision: s.read().revision, now: now.addingTimeInterval(60))
    XCTAssertTrue(try s.acknowledge(receipt(first, "rejected")))
    XCTAssertTrue(try s.read().needsReview)
    XCTAssertTrue(try s.pendingCommands().isEmpty)
  }

  func testExpirySuspensionAndDisabledRecordingRejectWithoutEnqueueing() throws {
    let s = try store(); try s.publish(context())
    XCTAssertThrowsError(try s.setSleeping(true, revision: s.read().revision, now: now.addingTimeInterval(86400)))
    try s.suspend(); XCTAssertThrowsError(try start(s))
    var c = context(); c["recordingEnabled"] = false; try s.publish(c)
    XCTAssertThrowsError(try start(s)); XCTAssertTrue(try s.pendingCommands().isEmpty)
  }

  func testExistingSharedSleepCarriesVersionAndPermission() throws {
    let s = try store()
    var timer: [String:Any] = ["id":"existing","type":"sleep","start":SleepControlStore.timestamp(now.addingTimeInterval(-60)),"canControl":false,"version":"version-one"]
    try s.publish(context(timer: timer))
    XCTAssertThrowsError(try s.setSleeping(false, revision: s.read().revision, now: now))
    timer["canControl"] = true; try s.publish(context(timer: timer))
    try s.setSleeping(false, revision: s.read().revision, now: now)
    let c = try s.read().items[0].command
    XCTAssertEqual(c.baseVersion,"version-one"); XCTAssertEqual(c.expectedEntry?.id,"existing")
  }

  func testUnrelatedAndWrongScopeReceiptsCannotRemoveCommand() throws {
    let s = try store(); try s.publish(context()); try start(s)
    let c = try s.read().items[0].command
    XCTAssertFalse(try s.acknowledge(["commandId": UUID().uuidString]))
    var r = receipt(c,"saved"); r["generation"] = 7
    XCTAssertThrowsError(try s.acknowledge(r)); XCTAssertEqual(try s.read().items.count,1)
  }

  func testCorruptQueueFailsClosedInsteadOfResettingRecordedActions() throws {
    let s = try store(); try s.publish(context()); try start(s)
    let file = s.directory.appendingPathComponent("inbox-v1.json")
    try Data("bad data".utf8).write(to:file)
    XCTAssertThrowsError(try s.read()); XCTAssertThrowsError(try start(s))
    XCTAssertEqual(try String(contentsOf:file),"bad data")
  }

  func testOverlayStopsLiveAnchorWithoutBreakingSnapshotOrExtendingLease() throws {
    let s = try store()
    try s.publish(context(timer:["id":"existing","type":"sleep","start":SleepControlStore.timestamp(now.addingTimeInterval(-300)),"canControl":true]))
    let binding = SHA256.hash(data:Data("\(bridge)|1|personal".utf8)).map { String(format:"%02x",$0) }.joined()
    let snapshot = TodayWidgetSnapshot(schemaVersion:1,binding:binding,day:TodayWidgetSnapshot.dayKey(now),timeZone:TimeZone.current.identifier,language:"zh",feedMl:100,diaperCount:2,sleepMinutes:60,updatedAt:now,expiresAt:now.addingTimeInterval(1000),sleepStartedAt:now.addingTimeInterval(-300),sleepTotalAnchor:now.addingTimeInterval(-3600))
    try s.setSleeping(false,revision:s.read().revision,now:now.addingTimeInterval(60))
    let projected = SleepControlProjection.applying(try s.read(),to:snapshot)
    XCTAssertTrue(projected.isAvailable(at:now.addingTimeInterval(60)))
    XCTAssertFalse(projected.isSleeping(at:now.addingTimeInterval(60)))
    XCTAssertEqual(projected.lastSleepEndedAt,now.addingTimeInterval(60))
    XCTAssertEqual(projected.sleepMinutes, 61)
    XCTAssertEqual(projected.expiresAt,snapshot.expiresAt)
    XCTAssertTrue(projected.sleepControlPending == true)
  }
}
