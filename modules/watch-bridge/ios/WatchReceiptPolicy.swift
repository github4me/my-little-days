import Foundation

/// Routing/fingerprint checks belong to the durable bridge. This policy only
/// decides whether an already-scoped receipt has new information to deliver.
enum WatchReceiptPolicy {
  static func shouldReplace(_ old: [String: Any], with next: [String: Any]) -> Bool {
    let oldStatus = old["status"] as? String
    if ["saved", "shared"].contains(oldStatus ?? "") { return false }
    if oldStatus == "rejected" &&
        (next["status"] as? String != "rejected" || old["resolved"] as? Bool == true) { return false }
    var previous = old
    var incoming = next
    previous.removeValue(forKey: "contextSequence")
    incoming.removeValue(forKey: "contextSequence")
    return !NSDictionary(dictionary: previous).isEqual(to: incoming)
  }
}
