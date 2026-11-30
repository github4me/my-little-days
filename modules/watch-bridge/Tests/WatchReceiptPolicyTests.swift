import XCTest
@testable import LittleDaysWidgetModel

final class WatchReceiptPolicyTests: XCTestCase {
  func testRejectionDetailsAndResolutionReachWatchWithoutRewritingOutcome() {
    let rejected: [String: Any] = ["status": "rejected", "error": "record_changed", "contextSequence": 8]
    var detailed = rejected
    detailed["conflict"] = ["currentVersion": "v2", "currentEditedBy": "Fixture"]
    XCTAssertTrue(WatchReceiptPolicy.shouldReplace(rejected, with: detailed))
    XCTAssertTrue(WatchReceiptPolicy.shouldReplace(detailed, with: rejected), "Stale conflict details can be cleared")
    var resolved = rejected
    resolved["resolved"] = true
    XCTAssertTrue(WatchReceiptPolicy.shouldReplace(detailed, with: resolved))
    XCTAssertFalse(WatchReceiptPolicy.shouldReplace(resolved, with: detailed), "Cannot resurrect resolved review")
    for status in ["saved", "shared", "pending"] {
      XCTAssertFalse(WatchReceiptPolicy.shouldReplace(rejected, with: ["status": status]))
    }
  }

  func testDuplicatesAndFinalSuccessCannotRegress() {
    let pending: [String: Any] = ["status": "pending", "contextSequence": 8]
    XCTAssertFalse(WatchReceiptPolicy.shouldReplace(pending, with: ["status": "pending", "contextSequence": 9]))
    for status in ["saved", "shared", "rejected"] {
      XCTAssertTrue(WatchReceiptPolicy.shouldReplace(pending, with: ["status": status]))
    }
    for status in ["saved", "shared"] {
      XCTAssertFalse(WatchReceiptPolicy.shouldReplace(["status": status], with: pending))
      XCTAssertFalse(WatchReceiptPolicy.shouldReplace(["status": status], with: ["status": "rejected"]))
    }
  }
}
