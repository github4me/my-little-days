import XCTest
@testable import LittleDaysWidgetModel

final class SleepActivityModelTests: XCTestCase {
  let now = Date(timeIntervalSince1970: 1_800_000_000)
  let bridge = "11111111-1111-4111-8111-111111111111"
  func store() throws -> SleepControlStore {
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    addTeardownBlock { try? FileManager.default.removeItem(at: dir) }
    return SleepControlStore(directory: dir)
  }
  func context(workspace: String = "personal", locale: String = "zh-Hans", timers: [[String: Any]] = []) -> [String: Any] {
    ["workspaceKey": workspace, "generation": 1, "bridgeId": bridge,
     "status": "ready", "recordingEnabled": true, "locale": locale,
     "expiresAt": SleepControlStore.timestamp(now.addingTimeInterval(86400)),
     "entries": timers]
  }
  func timer(_ id: String = "existing", ago: TimeInterval = 600, canControl: Bool = true) -> [String: Any] {
    ["id": id, "type": "sleep", "start": SleepControlStore.timestamp(now.addingTimeInterval(-ago)),
     "canControl": canControl, "version": "version-one"]
  }

  func testNoRunningSleepMeansNoActivity() throws {
    let s = try store()
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
    try s.publish(context())
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
  }

  func testRunningSleepCarriesOnlyTimingPermissionAndLocale() throws {
    let s = try store(); try s.publish(context(timers: [timer()]))
    let plan = try XCTUnwrap(SleepActivityModel.plan(for: try s.read(), now: now))
    XCTAssertEqual(plan.recordId, "existing")
    XCTAssertEqual(plan.startedAt, now.addingTimeInterval(-600))
    XCTAssertTrue(plan.canStop)
    XCTAssertEqual(plan.locale, "zh-Hans")
    XCTAssertEqual(plan.formattingLocale, "zh-CN")
    // The activity goes stale at the phone's existing lease; never later.
    XCTAssertEqual(plan.staleAt, now.addingTimeInterval(86400))
  }

  func testSleepThisMemberMayNotEndIsShownWithoutStop() throws {
    let s = try store(); try s.publish(context(timers: [timer(canControl: false)]))
    XCTAssertEqual(SleepActivityModel.plan(for: try s.read(), now: now)?.canStop, false)
  }

  func testSuspendedExpiredAndAmbiguousStatesShowNothing() throws {
    let s = try store(); try s.publish(context(timers: [timer()]))
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now.addingTimeInterval(86400)))
    try s.suspend()
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
    try s.publish(context(timers: [timer("one"), timer("two")]))
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
    var disabled = context(timers: [timer()]); disabled["recordingEnabled"] = false
    try s.publish(disabled)
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
  }

  func testSleepStartedFromLockScreenControlIsPlannedBeforeTheAppImportsIt() throws {
    let s = try store(); try s.publish(context(locale: "en"))
    try s.setSleeping(true, revision: s.read().revision, now: now.addingTimeInterval(-120))
    let disk = try s.read()
    let plan = try XCTUnwrap(SleepActivityModel.plan(for: disk, now: now))
    XCTAssertEqual(plan.recordId, disk.items[0].command.recordId)
    XCTAssertEqual(plan.startedAt, now.addingTimeInterval(-120))
    XCTAssertEqual(plan.formattingLocale, "en-AU")
  }

  func testFutureStartIsNeverShownAsARunningClock() throws {
    let s = try store(); try s.publish(context(timers: [timer(ago: -3600)]))
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now))
  }

  func testStopEndsExactlyTheDrawnSleepOnceAndKeepsItsVersion() throws {
    let s = try store(); try s.publish(context(timers: [timer()]))
    XCTAssertTrue(try s.finishSleep(recordId: "existing", now: now))
    let disk = try s.read()
    XCTAssertNil(disk.timer)
    XCTAssertNil(SleepActivityModel.plan(for: disk, now: now))
    XCTAssertEqual(disk.items.count, 1)
    let command = disk.items[0].command
    XCTAssertEqual(command.kind, "finish-sleep")
    XCTAssertEqual(command.recordId, "existing")
    XCTAssertEqual(command.stoppedAt, SleepControlStore.timestamp(now))
    XCTAssertEqual(command.baseVersion, "version-one")
    XCTAssertEqual(command.expectedEntry?.id, "existing")
    XCTAssertTrue(disk.pending)
    // A repeated press finds no such running sleep and saves nothing more.
    XCTAssertFalse(try s.finishSleep(recordId: "existing", now: now.addingTimeInterval(5)))
    XCTAssertEqual(try s.read().items.count, 1)
  }

  func testLateStopNeverEndsANewerSleep() throws {
    let s = try store(); try s.publish(context(timers: [timer("newer")]))
    XCTAssertFalse(try s.finishSleep(recordId: "older", now: now))
    XCTAssertEqual(try s.read().timer?.entry.id, "newer")
    XCTAssertTrue(try s.pendingCommands().isEmpty)
  }

  func testStopFailsClosedWithoutPermissionOrAccess() throws {
    let s = try store(); try s.publish(context(timers: [timer(canControl: false)]))
    XCTAssertThrowsError(try s.finishSleep(recordId: "existing", now: now))
    try s.publish(context(timers: [timer()]))
    XCTAssertThrowsError(try s.finishSleep(recordId: "existing", now: now.addingTimeInterval(86400)))
    try s.suspend()
    XCTAssertThrowsError(try s.finishSleep(recordId: "existing", now: now))
    XCTAssertTrue(try s.pendingCommands().isEmpty)
  }

  func testConcurrentStopsSaveOneFinish() throws {
    let s = try store(); try s.publish(context(timers: [timer()]))
    DispatchQueue.concurrentPerform(iterations: 20) { _ in
      _ = try! SleepControlStore(directory: s.directory).finishSleep(recordId: "existing", now: now)
    }
    XCTAssertEqual(try s.read().items.count, 1)
  }

  func testRecordedMinutesNeverRoundUp() {
    XCTAssertEqual(SleepActivityModel.minutes(from: now, to: now.addingTimeInterval(3_899)), 64)
    XCTAssertEqual(SleepActivityModel.minutes(from: now, to: now.addingTimeInterval(-10)), 0)
  }

  func testOnePressOnlyAsksAndASecondPressWithinTheWindowStops() {
    let window = SleepActivityModel.confirmWindow
    // First press: nothing is ended; the button asks until the deadline.
    XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: nil, now: now), .ask(until: now.addingTimeInterval(window)))
    let until = now.addingTimeInterval(window)
    XCTAssertTrue(SleepActivityModel.confirming(until, now: now))
    XCTAssertEqual(window, 5)
    XCTAssertEqual(SleepActivityModel.confirmInterval(until, now: now.addingTimeInterval(2)), now...until)
    XCTAssertNil(SleepActivityModel.confirmInterval(until, now: until))
    XCTAssertNil(SleepActivityModel.confirmInterval(nil, now: now))
    // The same instant is the same accident.
    XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: until, now: now.addingTimeInterval(0.1)), .ignore)
    // A deliberate second press stops, up to the deadline.
    XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: until, now: now.addingTimeInterval(0.5)), .stop)
    XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: until, now: until.addingTimeInterval(-0.01)), .stop)
  }

  func testAnUnansweredConfirmationExpiresAndThenAsksAgain() {
    let window = SleepActivityModel.confirmWindow
    let until = now.addingTimeInterval(window)
    for later in [until, until.addingTimeInterval(1), until.addingTimeInterval(3600)] {
      XCTAssertFalse(SleepActivityModel.confirming(until, now: later))
      XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: until, now: later), .ask(until: later.addingTimeInterval(window)))
    }
    // A deadline this code could not have set (clock change, bad data) never confirms.
    let far = now.addingTimeInterval(window + 60)
    XCTAssertFalse(SleepActivityModel.confirming(far, now: now))
    XCTAssertEqual(SleepActivityModel.stopPress(confirmUntil: far, now: now), .ask(until: now.addingTimeInterval(window)))
    XCTAssertFalse(SleepActivityModel.confirming(nil, now: now))
  }
}
