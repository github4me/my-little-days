import XCTest
@testable import LittleDaysWidgetModel

final class TodayWidgetSnapshotTests: XCTestCase {
  private var calendar: Calendar {
    var value = Calendar(identifier: .gregorian)
    value.timeZone = TimeZone(identifier: "Australia/Sydney")!
    return value
  }
  private func fixture(_ now: Date, milk: Double = 150, locale: String? = nil,
    formattingLocale: String? = nil, sleepMinutes: Double = 0, binding: String = "opaque",
    expiresIn: TimeInterval = 3600) -> TodayWidgetSnapshot {
    TodayWidgetSnapshot(schemaVersion: 1, binding: binding, day: TodayWidgetSnapshot.dayKey(now, calendar: calendar),
      timeZone: calendar.timeZone.identifier, language: "en", locale: locale,
      formattingLocale: formattingLocale, feedMl: milk, diaperCount: 0, sleepMinutes: sleepMinutes,
      updatedAt: now, expiresAt: now.addingTimeInterval(expiresIn))
  }
  func testZeroAndRoundTrip() throws {
    let now = ISO8601DateFormatter().date(from: "2026-09-18T00:00:00Z")!
    let data = try JSONEncoder().encode(fixture(now, milk: 0))
    let snapshot = try JSONDecoder().decode(TodayWidgetSnapshot.self, from: data)
    XCTAssertTrue(snapshot.isCurrent(at: now, calendar: calendar))
    XCTAssertEqual(snapshot.feedMl, 0)
  }
  func testExpiryAndClockRollbackHideData() {
    let now = Date()
    let snapshot = fixture(now)
    XCTAssertFalse(snapshot.isCurrent(at: now.addingTimeInterval(3600), calendar: calendar))
    XCTAssertFalse(snapshot.isCurrent(at: now.addingTimeInterval(-61), calendar: calendar))
  }
  func testMidnightAndTimeZoneChangeHideYesterday() {
    let now = ISO8601DateFormatter().date(from: "2026-09-18T13:59:00Z")!
    let snapshot = fixture(now)
    XCTAssertTrue(snapshot.isCurrent(at: now, calendar: calendar))
    XCTAssertFalse(snapshot.isCurrent(at: now.addingTimeInterval(60), calendar: calendar))
    var changed = calendar
    changed.timeZone = TimeZone(identifier: "UTC")!
    XCTAssertFalse(snapshot.isCurrent(at: now, calendar: changed))
  }
  func testDSTDayKeyAndCorruptTotals() {
    let now = ISO8601DateFormatter().date(from: "2026-10-03T16:30:00Z")!
    XCTAssertEqual(TodayWidgetSnapshot.dayKey(now, calendar: calendar), "2026-10-04")
    XCTAssertFalse(fixture(now, milk: -.infinity).isCurrent(at: now, calendar: calendar))
    XCTAssertFalse(fixture(now, milk: -1).isCurrent(at: now, calendar: calendar))
  }
  func testChangesInvalidateDeduplication() {
    let now = Date()
    XCTAssertTrue(fixture(now).hasSameContent(as: fixture(now.addingTimeInterval(1))))
    XCTAssertTrue(fixture(now).hasSameContent(as: fixture(now, locale: "en")),
      "Adding an equivalent canonical locale does not change rendered content")
    XCTAssertTrue(fixture(now).hasSameContent(as: fixture(now, locale: "en", formattingLocale: "en-AU")))
    XCTAssertFalse(fixture(now).hasSameContent(as: fixture(now, locale: "en", formattingLocale: "en-US")))
    XCTAssertFalse(fixture(now).hasSameContent(as: fixture(now, locale: "fr")))
    XCTAssertFalse(fixture(now).hasSameContent(as: fixture(now, milk: 90)))
  }

  func testLegacySnapshotDecodesAndCanonicalLocaleHandlesRegionAliases() throws {
    let now = Date()
    let data = try JSONEncoder().encode(fixture(now))
    let legacy = try JSONDecoder().decode(TodayWidgetSnapshot.self, from: data)
    XCTAssertNil(legacy.locale)
    XCTAssertNil(legacy.formattingLocale)
    XCTAssertNil(legacy.lastFeedAt)
    XCTAssertNil(legacy.lastSleepEndedAt)
    XCTAssertNil(legacy.sleepStartedAt)
    XCTAssertNil(legacy.sleepTotalAnchor)
    XCTAssertNil(legacy.elapsedSleepMinutes(at: now))
    XCTAssertFalse(legacy.isSleeping(at: now))
    XCTAssertNil(legacy.elapsedFeedMinutes(at: now))
    XCTAssertEqual(legacy.resolvedLocale, "en")
    XCTAssertEqual(legacy.resolvedFormattingLocale, "en-AU")
    XCTAssertEqual(TodayWidgetSnapshot.canonicalLocale("zh_TW"), "zh-Hant")
    XCTAssertEqual(TodayWidgetSnapshot.canonicalLocale("es-MX"), "es")
    XCTAssertNil(TodayWidgetSnapshot.canonicalLocale("ar"))
    XCTAssertEqual(TodayWidgetSnapshot.canonicalFormattingLocale("fr_CA", for: "fr"), "fr-CA")
    XCTAssertNil(TodayWidgetSnapshot.canonicalFormattingLocale("en-US", for: "fr"))
  }

  func testElapsedFeedUsesMinutesAcrossDaysAndChangesInvalidateReloadDeduplication() throws {
    let now = ISO8601DateFormatter().date(from: "2026-09-18T00:00:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-8_280)
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now), 138)
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now.addingTimeInterval(59)), 138)
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now.addingTimeInterval(60)), 139)
    XCTAssertFalse(snapshot.hasSameContent(as: fixture(now)))
    let decoded = try JSONDecoder().decode(TodayWidgetSnapshot.self, from: JSONEncoder().encode(snapshot))
    XCTAssertEqual(decoded.lastFeedAt, snapshot.lastFeedAt)
    snapshot.lastFeedAt = now.addingTimeInterval(-90_000)
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now), 1500)
    snapshot.lastFeedAt = now.addingTimeInterval(60)
    XCTAssertNil(snapshot.elapsedFeedMinutes(at: now), "Never show a negative interval after clock rollback")
    snapshot.lastFeedAt = now
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now), 0)
  }

  func testFallbackTimelineUsesFiveMinutesAndHidesExpiredOrPreviousDayData() {
    let now = ISO8601DateFormatter().date(from: "2026-09-18T00:00:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-120)
    let dates = snapshot.timelineDates(from: now, calendar: calendar)
    XCTAssertEqual(dates.first, now)
    XCTAssertEqual(dates[1], now.addingTimeInterval(300))
    XCTAssertEqual(dates[2].timeIntervalSince(dates[1]), 300)
    XCTAssertEqual(dates.count, 13)
    XCTAssertEqual(dates.last, snapshot.expiresAt)
    XCTAssertFalse(snapshot.isCurrent(at: dates.last!, calendar: calendar))
    XCTAssertEqual(snapshot.timelineDates(from: snapshot.expiresAt, calendar: calendar), [snapshot.expiresAt])
    XCTAssertEqual(fixture(now).timelineDates(from: now, calendar: calendar), [now, snapshot.expiresAt],
      "No feed timestamp must not waste elapsed-time updates")
    let midnight = ISO8601DateFormatter().date(from: "2026-09-18T13:59:00Z")!
    var late = fixture(midnight)
    late.lastFeedAt = midnight.addingTimeInterval(-7_200)
    let last = late.timelineDates(from: midnight, calendar: calendar).last!
    XCTAssertEqual(last, midnight.addingTimeInterval(60))
    XCTAssertFalse(late.isCurrent(at: last, calendar: calendar))
  }

  func testLockScreenShowsMinutesAwakeOrAsleepAndDetectsTimerChanges() throws {
    let now = ISO8601DateFormatter().date(from: "2026-10-25T22:41:00Z")!
    var awake = fixture(now)
    awake.lastFeedAt = now.addingTimeInterval(-8_280)
    awake.lastSleepEndedAt = now.addingTimeInterval(-3_960)
    XCTAssertEqual(awake.elapsedFeedMinutes(at: now), 138)
    XCTAssertEqual(awake.elapsedSleepMinutes(at: now), 66)
    XCTAssertFalse(awake.isSleeping(at: now))
    var asleep = awake
    asleep.sleepStartedAt = now.addingTimeInterval(-2_880)
    XCTAssertTrue(asleep.isSleeping(at: now))
    XCTAssertEqual(asleep.elapsedSleepMinutes(at: now), 48)
    XCTAssertEqual(asleep.elapsedSleepMinutes(at: now.addingTimeInterval(59)), 48)
    XCTAssertEqual(asleep.elapsedSleepMinutes(at: now.addingTimeInterval(60)), 49)
    XCTAssertFalse(asleep.hasSameContent(as: awake))
    let decoded = try JSONDecoder().decode(TodayWidgetSnapshot.self, from: JSONEncoder().encode(asleep))
    XCTAssertEqual(decoded.elapsedSleepMinutes(at: now), 48)
    XCTAssertTrue(decoded.isSleeping(at: now))
    var ended = asleep
    ended.sleepStartedAt = nil
    ended.lastSleepEndedAt = now
    XCTAssertFalse(ended.isSleeping(at: now))
    XCTAssertEqual(ended.elapsedSleepMinutes(at: now), 0)
    XCTAssertFalse(ended.hasSameContent(as: asleep))
    XCTAssertFalse(ended.hasSameContent(as: awake))
  }

  func testHomeSleepElapsedUpdatesWithoutFeedingAndStopsAtMidnight() {
    let now = ISO8601DateFormatter().date(from: "2026-10-26T08:38:00Z")!
    for sleeping in [false, true] {
      var snapshot = fixture(now)
      let anchor = now.addingTimeInterval(-3_960)
      if sleeping { snapshot.sleepStartedAt = anchor }
      else { snapshot.lastSleepEndedAt = anchor }
      let dates = snapshot.timelineDates(from: now, calendar: calendar)
      XCTAssertNil(snapshot.lastFeedAt)
      XCTAssertEqual(snapshot.isSleeping(at: now), sleeping)
      XCTAssertEqual(snapshot.elapsedSleepMinutes(at: now), 66)
      XCTAssertEqual(dates[1], now.addingTimeInterval(300))
      XCTAssertEqual(snapshot.elapsedSleepMinutes(at: dates[1]), 71)
      XCTAssertEqual(dates.last, snapshot.expiresAt)
    }

    let late = ISO8601DateFormatter().date(from: "2026-10-26T12:59:00Z")!
    var snapshot = fixture(late)
    snapshot.lastSleepEndedAt = late.addingTimeInterval(-3_960)
    let midnight = late.addingTimeInterval(60)
    XCTAssertEqual(snapshot.timelineDates(from: late, calendar: calendar), [late, midnight])
    XCTAssertFalse(snapshot.isCurrent(at: midnight, calendar: calendar))
  }

  func testHomeFeedAndSleepShareOneBoundedTimeline() {
    let now = ISO8601DateFormatter().date(from: "2026-10-26T08:38:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-120)
    snapshot.lastSleepEndedAt = now.addingTimeInterval(-180)
    let dates = snapshot.timelineDates(from: now, calendar: calendar)
    XCTAssertEqual(dates[1], now.addingTimeInterval(300))
    XCTAssertEqual(dates[2].timeIntervalSince(dates[1]), 300)
    XCTAssertEqual(dates.last, snapshot.expiresAt)
    XCTAssertEqual(Set(dates).count, dates.count)
    snapshot.lastSleepEndedAt = now.addingTimeInterval(1)
    XCTAssertEqual(snapshot.timelineDates(from: now, calendar: calendar)[1], now.addingTimeInterval(300))
    XCTAssertNil(snapshot.elapsedSleepMinutes(at: now))
  }

  func testLockScreenCrossesMidnightWithoutExtendingAccessOrShowingOldDailyTotals() {
    let now = ISO8601DateFormatter().date(from: "2026-10-25T12:59:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-7_200)
    snapshot.lastSleepEndedAt = now.addingTimeInterval(-3_600)
    let midnight = now.addingTimeInterval(60)
    XCTAssertTrue(snapshot.isCurrent(at: now, calendar: calendar))
    XCTAssertFalse(snapshot.isCurrent(at: midnight, calendar: calendar))
    XCTAssertTrue(snapshot.isAvailable(at: midnight, calendar: calendar))
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: now.addingTimeInterval(360)), 126)
    XCTAssertEqual(snapshot.elapsedSleepMinutes(at: now.addingTimeInterval(360)), 66)
    let dates = snapshot.elapsedTimelineDates(from: now, calendar: calendar)
    XCTAssertTrue(dates.contains { $0 > midnight && $0 < snapshot.expiresAt })
    XCTAssertEqual(dates.last, snapshot.expiresAt)
    XCTAssertFalse(snapshot.isAvailable(at: snapshot.expiresAt, calendar: calendar))
    XCTAssertEqual(snapshot.elapsedTimelineDates(from: snapshot.expiresAt, calendar: calendar), [snapshot.expiresAt])
    XCTAssertFalse(snapshot.isAvailable(at: now.addingTimeInterval(-61), calendar: calendar))
    var utc = calendar
    utc.timeZone = TimeZone(identifier: "UTC")!
    XCTAssertFalse(snapshot.isAvailable(at: now, calendar: utc))
  }

  func testLockScreenTimelineUpdatesBothCountersAndStaysBoundedAcrossDST() {
    let now = ISO8601DateFormatter().date(from: "2026-10-03T15:55:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-120)
    snapshot.sleepStartedAt = now.addingTimeInterval(-180)
    let dates = snapshot.elapsedTimelineDates(from: now, calendar: calendar)
    XCTAssertEqual(dates[1], now.addingTimeInterval(300))
    XCTAssertEqual(dates[2].timeIntervalSince(dates[1]), 300)
    XCTAssertEqual(snapshot.elapsedSleepMinutes(at: now.addingTimeInterval(600)), 13)
    XCTAssertTrue(snapshot.isAvailable(at: now.addingTimeInterval(600), calendar: calendar))
    XCTAssertEqual(fixture(now).elapsedTimelineDates(from: now, calendar: calendar), [now, snapshot.expiresAt])
    let long = TodayWidgetSnapshot(schemaVersion: 1, binding: "opaque", day: snapshot.day,
      timeZone: snapshot.timeZone, language: "en", feedMl: 0, diaperCount: 0,
      sleepMinutes: 0, updatedAt: now, expiresAt: now.addingTimeInterval(7 * 86_400),
      sleepStartedAt: now)
    let bounded = long.elapsedTimelineDates(from: now, calendar: calendar)
    XCTAssertEqual(bounded.last, now.addingTimeInterval(86_400))
    XCTAssertEqual(bounded.count, 289)
    XCTAssertEqual(Set(bounded).count, bounded.count)
  }

  func testInvalidSleepAnchorsDoNotProduceNegativeOrNonFiniteDurations() {
    let now = Date()
    var snapshot = fixture(now)
    snapshot.sleepStartedAt = now.addingTimeInterval(1)
    snapshot.lastSleepEndedAt = now.addingTimeInterval(1)
    XCTAssertFalse(snapshot.isSleeping(at: now))
    XCTAssertNil(snapshot.elapsedSleepMinutes(at: now))
    snapshot.sleepStartedAt = Date(timeIntervalSince1970: .infinity)
    snapshot.lastSleepEndedAt = Date(timeIntervalSince1970: .nan)
    XCTAssertNil(snapshot.elapsedSleepMinutes(at: now))
    snapshot.sleepStartedAt = nil
    snapshot.lastSleepEndedAt = now.addingTimeInterval(-90_000)
    XCTAssertEqual(snapshot.elapsedSleepMinutes(at: now), 1500)
  }

  @available(macOS 13.0, *)
  func testHourMinuteDuration() {
    for (minutes, expected) in [(61.0, "1小时1分钟"), (210.0, "3小时30分钟"),
      (618.0, "10小时18分钟"), (1505.0, "25小时5分钟")] {
      XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: minutes,
        locale: Locale(identifier: "zh-CN")), expected)
    }
    XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: 210,
      locale: Locale(identifier: "en-AU")), "3h 30m")
    XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: 210,
      locale: Locale(identifier: "en-AU"), wide: true), "3 hours, 30 minutes")
  }

  @available(macOS 13.0, *)
  func testMinutesOnlyDuration() {
    for (minutes, expected) in [(0.0, "0分钟"), (0.99, "0分钟"), (45.0, "45分钟"),
      (59.99, "59分钟")] {
      XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: minutes,
        locale: Locale(identifier: "zh-CN")), expected)
    }
    XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: 45,
      locale: Locale(identifier: "en-AU")), "45m")
  }

  @available(macOS 13.0, *)
  func testWholeHourBoundaryDoesNotRoundUpOrIncludeZeroMinutes() {
    for (minutes, expected) in [(59.99, "59分钟"), (60.0, "1小时"),
      (60.99, "1小时"), (61.0, "1小时1分钟")] {
      XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: minutes,
        locale: Locale(identifier: "zh-CN")), expected)
    }
  }

  func testLegacyStaticSleepTotalChangesInvalidatePublicationAtMinuteBoundary() {
    let now = Date()
    let snapshot = fixture(now, sleepMinutes: 59)
    XCTAssertEqual(snapshot.displaySleepMinutes, 59)
    XCTAssertTrue(snapshot.hasSameContent(as: fixture(now, sleepMinutes: 59.99)))
    XCTAssertFalse(snapshot.hasSameContent(as: fixture(now, sleepMinutes: 60)))
    XCTAssertFalse(fixture(now, sleepMinutes: 60).hasSameContent(as: fixture(now, sleepMinutes: 61)),
      "One-minute changes must publish even when both would round to 1.0 hours")
  }

  func testLiveElapsedTextNeedsOnlyStartAndExactExpiryAcrossMidnight() {
    let now = ISO8601DateFormatter().date(from: "2026-10-25T12:59:00Z")!
    var snapshot = fixture(now)
    snapshot.lastFeedAt = now.addingTimeInterval(-120)
    snapshot.lastSleepEndedAt = now.addingTimeInterval(-180)
    let midnight = now.addingTimeInterval(60)
    XCTAssertEqual(snapshot.elapsedTimelineDates(from: now, calendar: calendar, liveText: true),
      [now, snapshot.expiresAt])
    XCTAssertEqual(snapshot.timelineDates(from: now, calendar: calendar, liveText: true), [now, midnight])
    XCTAssertTrue(snapshot.isAvailable(at: midnight, calendar: calendar))
    XCTAssertFalse(snapshot.isCurrent(at: midnight, calendar: calendar))
    XCTAssertEqual(snapshot.elapsedFeedMinutes(at: midnight.addingTimeInterval(1)), 3)
    XCTAssertEqual(snapshot.elapsedSleepMinutes(at: midnight.addingTimeInterval(1)), 4)
    XCTAssertTrue(snapshot.isAvailable(at: snapshot.expiresAt.addingTimeInterval(-1), calendar: calendar))
    XCTAssertFalse(snapshot.isAvailable(at: snapshot.expiresAt, calendar: calendar))
    XCTAssertEqual(snapshot.elapsedTimelineDates(from: snapshot.expiresAt, calendar: calendar, liveText: true),
      [snapshot.expiresAt])
  }

  func testLiveAndFallbackSchedulesRespectExactShortLeaseBoundariesWithoutDuplicates() {
    let now = ISO8601DateFormatter().date(from: "2026-10-30T00:00:00Z")!
    for expiry in [299.0, 300.0, 301.0] {
      var snapshot = fixture(now, expiresIn: expiry)
      snapshot.lastFeedAt = now.addingTimeInterval(-121)
      let end = now.addingTimeInterval(expiry)
      let fallback = snapshot.elapsedTimelineDates(from: now, calendar: calendar)
      XCTAssertEqual(fallback, expiry > 300 ? [now, now.addingTimeInterval(300), end] : [now, end])
      XCTAssertEqual(Set(fallback).count, fallback.count)
      XCTAssertEqual(snapshot.elapsedTimelineDates(from: now, calendar: calendar, liveText: true), [now, end])
      XCTAssertEqual(snapshot.timelineDates(from: now, calendar: calendar, liveText: true), [now, end])
    }
  }

  func testOnlyRunningHomeDailyTotalNeedsFiveMinuteLayoutWithLiveElapsedText() {
    let now = ISO8601DateFormatter().date(from: "2026-10-30T00:00:00Z")!
    var snapshot = fixture(now, sleepMinutes: 120)
    snapshot.sleepStartedAt = now.addingTimeInterval(-600)
    snapshot.sleepTotalAnchor = now.addingTimeInterval(-7_200)
    let home = snapshot.timelineDates(from: now, calendar: calendar, liveText: true)
    XCTAssertEqual(home.count, 13)
    XCTAssertEqual(home[1], now.addingTimeInterval(300))
    XCTAssertEqual(snapshot.displaySleepMinutes(at: home[1], calendar: calendar), 125)
    XCTAssertEqual(snapshot.elapsedTimelineDates(from: now, calendar: calendar, liveText: true),
      [now, snapshot.expiresAt])
    snapshot.sleepStartedAt = nil
    snapshot.sleepTotalAnchor = nil
    snapshot.lastSleepEndedAt = now
    XCTAssertEqual(snapshot.timelineDates(from: now, calendar: calendar, liveText: true),
      [now, snapshot.expiresAt])
    XCTAssertEqual(snapshot.displaySleepMinutes(at: now.addingTimeInterval(300), calendar: calendar), 120)
  }

  func testOngoingTotalAdvancesWithoutPublicationAndRecordChangesStillInvalidateIt() throws {
    let now = ISO8601DateFormatter().date(from: "2026-10-30T00:00:00Z")!
    let origin = now.addingTimeInterval(-7_200)
    let sleepStart = now.addingTimeInterval(-600)
    var previous = fixture(now, sleepMinutes: 120)
    previous.sleepTotalAnchor = origin
    previous.sleepStartedAt = sleepStart
    var later = fixture(now.addingTimeInterval(60), sleepMinutes: 121)
    later.sleepTotalAnchor = origin
    later.sleepStartedAt = sleepStart
    XCTAssertEqual(previous.displaySleepMinutes(at: now.addingTimeInterval(59), calendar: calendar), 120)
    XCTAssertEqual(previous.displaySleepMinutes(at: now.addingTimeInterval(60), calendar: calendar), 121)
    XCTAssertEqual(previous.liveSleepTotalAnchor(at: now, calendar: calendar), origin)
    XCTAssertTrue(later.hasSameContent(as: previous))
    XCTAssertFalse(later.needsPublication(replacing: previous, at: now.addingTimeInterval(60), calendar: calendar))
    let decoded = try JSONDecoder().decode(TodayWidgetSnapshot.self, from: JSONEncoder().encode(later))
    XCTAssertEqual(decoded.displaySleepMinutes(at: now.addingTimeInterval(120), calendar: calendar), 122)
    later.sleepTotalAnchor = origin.addingTimeInterval(-60)
    XCTAssertFalse(later.hasSameContent(as: previous), "A corrected record changes the effective total origin")
    XCTAssertTrue(later.needsPublication(replacing: previous, at: now.addingTimeInterval(60), calendar: calendar))
    later.sleepTotalAnchor = origin
    later.sleepStartedAt = sleepStart.addingTimeInterval(60)
    XCTAssertFalse(later.hasSameContent(as: previous), "The current sleep start remains authoritative")
    later.sleepStartedAt = nil
    later.sleepTotalAnchor = nil
    later.lastSleepEndedAt = now.addingTimeInterval(60)
    XCTAssertTrue(later.needsPublication(replacing: previous, at: now.addingTimeInterval(60), calendar: calendar))
    XCTAssertEqual(later.displaySleepMinutes(at: now.addingTimeInterval(600), calendar: calendar), 121)
  }

  func testDailyTotalExcludesThePreviousDayPortionOfAnOngoingSleep() {
    let now = ISO8601DateFormatter().date(from: "2026-10-29T13:01:00Z")!
    var snapshot = fixture(now, sleepMinutes: 1)
    snapshot.sleepStartedAt = now.addingTimeInterval(-121 * 60)
    snapshot.sleepTotalAnchor = calendar.startOfDay(for: now)
    XCTAssertEqual(snapshot.elapsedSleepMinutes(at: now), 121)
    XCTAssertEqual(snapshot.displaySleepMinutes(at: now, calendar: calendar), 1)
    XCTAssertEqual(snapshot.displaySleepMinutes(at: now.addingTimeInterval(300), calendar: calendar), 6)
    XCTAssertNil(snapshot.liveSleepTotalAnchor(at: snapshot.expiresAt, calendar: calendar))
  }

  func testLiveTotalRejectsInvalidAnchorsAndPreservesLegacyStaticTotals() {
    let now = ISO8601DateFormatter().date(from: "2026-10-30T00:00:00Z")!
    var snapshot = fixture(now, sleepMinutes: 42.8)
    XCTAssertEqual(snapshot.displaySleepMinutes(at: now.addingTimeInterval(300), calendar: calendar), 42)
    XCTAssertNil(snapshot.liveSleepTotalAnchor(at: now, calendar: calendar))
    for invalid in [now.addingTimeInterval(1), Date(timeIntervalSince1970: .infinity),
      Date(timeIntervalSince1970: .nan)] {
      snapshot.sleepStartedAt = now.addingTimeInterval(-60)
      snapshot.sleepTotalAnchor = invalid
      XCTAssertFalse(snapshot.isAvailable(at: now, calendar: calendar))
      XCTAssertNil(snapshot.liveSleepTotalAnchor(at: now, calendar: calendar))
      XCTAssertEqual(snapshot.elapsedTimelineDates(from: now, calendar: calendar, liveText: true), [now])
    }
    snapshot.sleepTotalAnchor = now.addingTimeInterval(-60)
    snapshot.sleepStartedAt = nil
    XCTAssertFalse(snapshot.isAvailable(at: now, calendar: calendar), "An anchor cannot fabricate a running sleep")
  }

  func testPublicationIgnoresLeaseExtensionsButPreservesHeartbeatShorteningAndIdentityFences() {
    let now = ISO8601DateFormatter().date(from: "2026-10-30T00:00:00Z")!
    let previous = fixture(now)
    let extended = fixture(now.addingTimeInterval(60), expiresIn: 7_200)
    for offset in [0.0, 899.0] {
      XCTAssertFalse(extended.needsPublication(replacing: previous, at: now.addingTimeInterval(offset), calendar: calendar))
    }
    for offset in [900.0, 901.0, 3_600.0] {
      XCTAssertTrue(extended.needsPublication(replacing: previous, at: now.addingTimeInterval(offset), calendar: calendar))
    }
    XCTAssertTrue(extended.needsPublication(replacing: previous, at: now.addingTimeInterval(-1), calendar: calendar))
    XCTAssertTrue(fixture(now, expiresIn: 3_599).needsPublication(replacing: previous, at: now, calendar: calendar))
    XCTAssertTrue(fixture(now, binding: "different-account").needsPublication(replacing: previous, at: now, calendar: calendar))
    XCTAssertTrue(fixture(now, milk: 180).needsPublication(replacing: previous, at: now, calendar: calendar))
    XCTAssertTrue(fixture(now, locale: "zh-Hans").needsPublication(replacing: previous, at: now, calendar: calendar))
    var changedTimeZone = calendar
    changedTimeZone.timeZone = TimeZone(identifier: "UTC")!
    XCTAssertTrue(extended.needsPublication(replacing: previous, at: now, calendar: changedTimeZone))
  }

  func testLiveHomeMidnightBoundaryUsesLocalDayAcrossSpringAndFallDST() {
    for (iso, hours) in [("2026-10-03T14:00:00Z", 23.0), ("2026-04-04T13:00:00Z", 25.0)] {
      let now = ISO8601DateFormatter().date(from: iso)!
      var snapshot = fixture(now, expiresIn: 48 * 3_600)
      snapshot.lastFeedAt = now.addingTimeInterval(-120)
      let end = now.addingTimeInterval(hours * 3_600)
      let home = snapshot.timelineDates(from: now, calendar: calendar, liveText: true)
      XCTAssertEqual(home, hours == 25 ? [now, now.addingTimeInterval(86_400), end] : [now, end])
      XCTAssertEqual(Set(home).count, home.count)
      XCTAssertEqual(snapshot.elapsedTimelineDates(from: now, calendar: calendar, liveText: true),
        [now, now.addingTimeInterval(86_400)])
      XCTAssertTrue(snapshot.isCurrent(at: end.addingTimeInterval(-1), calendar: calendar))
      XCTAssertFalse(snapshot.isCurrent(at: end, calendar: calendar))
    }
  }

  @available(macOS 13.0, *)
  func testLiveDurationStyleFloorsSecondsAndNeverIntroducesSeconds() {
    let english = TodayWidgetSnapshot.durationStyle(locale: Locale(identifier: "en-AU"))
    let chinese = TodayWidgetSnapshot.durationStyle(locale: Locale(identifier: "zh-CN"))
    for (seconds, en, zh) in [(59.9, "0m", "0分钟"), (60.0, "1m", "1分钟"),
      (3_599.9, "59m", "59分钟"), (3_600.0, "1h", "1小时"),
      (3_660.0, "1h 1m", "1小时1分钟")] {
      XCTAssertEqual(Duration.seconds(seconds).formatted(english), en)
      XCTAssertEqual(Duration.seconds(seconds).formatted(chinese), zh)
    }
    XCTAssertEqual(Duration.seconds(3_660).formatted(TodayWidgetSnapshot.durationStyle(
      locale: Locale(identifier: "en-AU"), wide: true)), "1 hour, 1 minute")
  }

  @available(macOS 13.0, *)
  func testInvalidDurationDoesNotCrashFormatting() {
    for minutes in [-1, Double.infinity, Double.nan, Double.greatestFiniteMagnitude] {
      XCTAssertEqual(TodayWidgetSnapshot.formattedDuration(minutes: minutes,
        locale: Locale(identifier: "zh-CN")), "—")
    }
  }
}
