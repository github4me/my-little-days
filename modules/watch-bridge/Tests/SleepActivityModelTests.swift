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

  func testUsualSleepFollowsTheStartTimeAndIsOptional() throws {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "Australia/Melbourne")!
    let s = try store()
    try s.publish(context(timers: [timer()]))
    XCTAssertNil(SleepActivityModel.plan(for: try s.read(), now: now)?.usualMinutes)
    var c = context(timers: [timer()])
    c["widgetUsualDaySleepMinutes"] = 130
    c["widgetUsualNightSleepMinutes"] = 600
    try s.publish(c)
    let disk = try s.read()
    XCTAssertEqual(disk.context?.usualDayMinutes, 130)
    XCTAssertEqual(disk.context?.usualNightMinutes, 600)
    let plan = try XCTUnwrap(SleepActivityModel.plan(for: disk, now: now))
    XCTAssertEqual(plan.usualMinutes,
      SleepActivityModel.daytime(plan.startedAt) ? 130 : 600)
    // Malformed values are dropped, never shown.
    for bad: Any in ["130", true, -5, 0, 2, 17 * 60, Double.nan] {
      XCTAssertNil(SleepControlStore.usualMinutes(bad), "\(bad)")
    }
    XCTAssertEqual(SleepControlStore.usualMinutes(129.6), 130)
    // 06:59 is night, 07:00 and 18:59 are day, 19:00 is night.
    func at(_ hour: Int, _ minute: Int) -> Date {
      calendar.date(from: DateComponents(year: 2026, month: 12, day: 9, hour: hour, minute: minute))!
    }
    XCTAssertFalse(SleepActivityModel.daytime(at(6, 59), calendar: calendar))
    XCTAssertTrue(SleepActivityModel.daytime(at(7, 0), calendar: calendar))
    XCTAssertTrue(SleepActivityModel.daytime(at(18, 59), calendar: calendar))
    XCTAssertFalse(SleepActivityModel.daytime(at(19, 0), calendar: calendar))
  }

  func testTrackLengthCoversTheUsualSleepWithinThreeToTwelveHours() {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "Australia/Melbourne")!
    let noon = calendar.date(from: DateComponents(year: 2026, month: 12, day: 9, hour: 12))!
    let night = calendar.date(from: DateComponents(year: 2026, month: 12, day: 9, hour: 20))!
    let hours = { (usual: Double?, start: Date) in
      SleepActivityModel.trackHours(usualMinutes: usual, startedAt: start, calendar: calendar)
    }
    XCTAssertEqual(hours(nil, noon), 3)
    XCTAssertEqual(hours(nil, night), 12)
    XCTAssertEqual(hours(45, noon), 3)
    XCTAssertEqual(hours(130, noon), 3)
    XCTAssertEqual(hours(150, noon), 4)
    XCTAssertEqual(hours(600, night), 12)
    XCTAssertEqual(hours(16 * 60, night), 12)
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
