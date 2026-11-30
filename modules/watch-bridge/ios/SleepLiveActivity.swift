#if canImport(ActivityKit) && os(iOS)
import ActivityKit
import Foundation
import UIKit
import WidgetKit

/// The running sleep on the Lock Screen and Dynamic Island. It mirrors the
/// phone's App Group sleep-control state and adds no access of its own: it
/// never renews a lease, reads the record database, or contacts the API.
@available(iOS 16.2, *)
actor SleepActivityCoordinator {
  static let shared = SleepActivityCoordinator()
  /// A suspension is often followed within seconds by a fresh publication
  /// (app launch, child selection). Wait before removing a visible activity.
  static let grace: UInt64 = 20_000_000_000
  /// After Stop, keep "saved on this iPhone" visible until the app next opens,
  /// but no longer than Apple's suggested 15 to 30 minutes.
  static let endedDismissal: TimeInterval = 30 * 60
  private static let requestedKey = "LittleDaysSleepActivityRequested"
  private static let retryDelays: [UInt64] = [0, 1_000_000_000, 2_000_000_000, 4_000_000_000]
  private var pendingEnd: Task<Void, Never>?
  private var tail: Task<Void, Never>?

  /// Actors are reentrant across awaits. Run one operation at a time so two
  /// publications can never both find no activity and start a duplicate.
  private func serialized(_ work: @escaping @Sendable () async -> Void) async {
    let previous = tail
    let task = Task {
      await previous?.value
      await work()
    }
    tail = task
    await task.value
  }

  private func plan(now: Date) -> SleepActivityPlan? {
    guard let disk = try? SleepControlStore.shared().read(),
      var plan = SleepActivityModel.plan(for: disk, now: now) else { return nil }
    if let snapshot = TodayWidgetSnapshot.read(), snapshot.resolvedLocale == plan.locale {
      plan.formattingLocale = snapshot.resolvedFormattingLocale
    }
    return plan
  }

  /// Always decides from the latest stored state, so calls may arrive in any order.
  func reconcile(grace: Bool) async {
    await serialized { await self.apply(grace: grace) }
  }

  private func apply(grace: Bool) async {
    pendingEnd?.cancel()
    pendingEnd = nil
    if let plan = plan(now: Date()) {
      await show(plan)
    } else if grace, Activity<SleepActivityAttributes>.activities.contains(where: { $0.activityState == .active }) {
      pendingEnd = Task { [weak self] in
        try? await Task.sleep(nanoseconds: Self.grace)
        guard !Task.isCancelled else { return }
        await self?.graceElapsed()
      }
    } else {
      // "Saved on this iPhone, open app to sync" stays until the person opens
      // the app. A background launch (the Stop button itself starts one) must
      // not erase it a moment after it appears.
      let active = await MainActor.run { UIApplication.shared.applicationState == .active }
      await endAll(includingEnded: active)
    }
  }

  /// The access boundary changed. Do not consult the store, which may have
  /// failed to update; nothing from the old scope stays on the Lock Screen.
  func endNow() async {
    await serialized { await self.endEverything() }
  }

  private func endEverything() async {
    pendingEnd?.cancel()
    pendingEnd = nil
    await endAll(includingEnded: true)
  }

  private func graceElapsed() async {
    pendingEnd = nil
    await reconcile(grace: false)
  }

  private func endAll(includingEnded: Bool) async {
    for activity in Activity<SleepActivityAttributes>.activities {
      if !includingEnded, activity.activityState == .ended || activity.activityState == .dismissed { continue }
      await activity.end(nil, dismissalPolicy: .immediate)
    }
    UserDefaults.standard.removeObject(forKey: Self.requestedKey)
  }

  private func show(_ plan: SleepActivityPlan) async {
    let state = SleepActivityAttributes.ContentState(startedAt: plan.startedAt,
      canStop: plan.canStop, endedAt: nil, needsApp: false)
    var kept = false
    var dismissedByPerson = false
    for activity in Activity<SleepActivityAttributes>.activities {
      let same = activity.attributes.recordId == plan.recordId
      if same, !kept, activity.activityState == .active || activity.activityState == .stale {
        kept = true
        let stale = activity.content.staleDate
        if activity.content.state != state || stale == nil
          || abs(stale!.timeIntervalSince(plan.staleAt)) > 60 {
          await activity.update(ActivityContent(state: state, staleDate: plan.staleAt))
        }
      } else if same, activity.activityState == .dismissed {
        dismissedByPerson = true
      } else {
        await activity.end(nil, dismissalPolicy: .immediate)
        if same { UserDefaults.standard.removeObject(forKey: Self.requestedKey) }
      }
    }
    if kept { return }
    // Request once per sleep. If the person swiped it away, or the system
    // removed it, do not put it back every time the app publishes.
    if dismissedByPerson || UserDefaults.standard.string(forKey: Self.requestedKey) == plan.recordId { return }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    let attributes = SleepActivityAttributes(recordId: plan.recordId, locale: plan.locale,
      formattingLocale: plan.formattingLocale)
    let content = ActivityContent(state: state, staleDate: plan.staleAt)
    let started = await MainActor.run { () -> Bool in
      // The system starts a Live Activity only for a foreground app. A refusal
      // is not an error for the record; the next foreground pass tries again.
      guard UIApplication.shared.applicationState != .background else { return false }
      do {
        _ = try Activity<SleepActivityAttributes>.request(attributes: attributes, content: content, pushType: nil)
        return true
      } catch {
        NSLog("LittleDays: sleep Live Activity was not started")
        return false
      }
    }
    if started { UserDefaults.standard.set(plan.recordId, forKey: Self.requestedKey) }
  }

  /// Runs in the app's process for the Live Activity's Stop button. The sleep is
  /// ended in the same durable inbox as the Lock Screen control; the app imports
  /// it and syncs with the family when it is next opened.
  func stop(recordId: String) async {
    await serialized { await self.finish(recordId: recordId) }
  }

  private func finish(recordId: String) async {
    let now = Date()
    var saved: Bool?
    // The button can launch the app, whose startup briefly suspends the stored
    // grant until the signed-in identity is restored. Wait for that rather than
    // report a failure; the saved end time is always the moment of the press.
    for delay in Self.retryDelays {
      if delay > 0 { try? await Task.sleep(nanoseconds: delay) }
      do {
        saved = try SleepControlStore.shared().finishSleep(recordId: recordId, now: now)
        break
      } catch SleepControlError.unavailable {
        saved = nil
      } catch {
        saved = nil
        break
      }
    }
    for activity in Activity<SleepActivityAttributes>.activities where activity.attributes.recordId == recordId {
      var state = activity.content.state
      switch saved {
      case .some(true):
        state.endedAt = now
        state.canStop = false
        state.needsApp = false
        await activity.end(ActivityContent(state: state, staleDate: nil),
          dismissalPolicy: .after(now.addingTimeInterval(Self.endedDismissal)))
      case .some(false):
        // Already ended elsewhere, or a newer sleep is running. Nothing to save.
        await activity.end(nil, dismissalPolicy: .immediate)
      case .none:
        // Never show an unsaved Stop as done.
        state.canStop = false
        state.needsApp = true
        await activity.update(ActivityContent(state: state, staleDate: activity.content.staleDate))
      }
    }
    if saved != nil { UserDefaults.standard.removeObject(forKey: Self.requestedKey) }
    WidgetCenter.shared.reloadTimelines(ofKind: TodayWidgetSnapshot.kind)
    TodayWidgetSnapshot.lockKinds.forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0) }
    if #available(iOS 18.0, *) { ControlCenter.shared.reloadControls(ofKind: SleepControlStore.kind) }
  }
}
#endif

/// Entry points that are safe to call on any supported iOS version.
enum SleepLiveActivity {
  static func reconcile(grace: Bool) {
    #if canImport(ActivityKit) && os(iOS)
    if #available(iOS 16.2, *) {
      Task { await SleepActivityCoordinator.shared.reconcile(grace: grace) }
    }
    #endif
  }

  static func endNow() {
    #if canImport(ActivityKit) && os(iOS)
    if #available(iOS 16.2, *) {
      Task { await SleepActivityCoordinator.shared.endNow() }
    }
    #endif
  }
}

/// Public only so the app target's Live Activity intent can reach the bridge.
public enum LittleDaysSleepActivity {
  public static func stop(recordId: String) async {
    #if canImport(ActivityKit) && os(iOS)
    if #available(iOS 16.2, *) {
      await SleepActivityCoordinator.shared.stop(recordId: recordId)
      await MainActor.run { LittleDaysSleepActivityEvents.stopped?() }
    }
    #endif
  }
}

/// Set by the bridge so a foreground app imports the saved Stop straight away.
enum LittleDaysSleepActivityEvents {
  static var stopped: (() -> Void)?
}
