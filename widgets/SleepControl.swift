import AppIntents
import SwiftUI
import WidgetKit

@available(iOS 18.0, *)
struct SleepControlValue {
  var sleeping = false
  var revision = ""
  var pending = false
  var needsReview = false
}

@available(iOS 18.0, *)
struct SleepControlProvider: ControlValueProvider {
  var previewValue: SleepControlValue { SleepControlValue() }
  func currentValue() async throws -> SleepControlValue {
    let disk = try SleepControlStore.shared().read()
    guard let context = disk.context, context.enabled, context.expiresAt > Date() else {
      throw SleepControlError.unavailable
    }
    return SleepControlValue(sleeping: disk.timer != nil, revision: disk.revision,
      pending: disk.pending, needsReview: disk.needsReview)
  }
}

@available(iOS 18.0, *)
struct SetBabySleepingIntent: SetValueIntent {
  static var title: LocalizedStringResource = "control.sleep.title"
  static var openAppWhenRun = false
  static var isDiscoverable = false
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }
  @Parameter(title: "control.sleep.state") var value: Bool
  @Parameter(title: "Revision") var revision: String
  init() {}
  init(revision: String) { self.revision = revision }
  func perform() async throws -> some IntentResult {
    try SleepControlStore.shared().setSleeping(value, revision: revision)
    WidgetCenter.shared.reloadTimelines(ofKind: TodayWidgetSnapshot.kind)
    TodayWidgetSnapshot.lockKinds.forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0) }
    ControlCenter.shared.reloadControls(ofKind: SleepControlStore.kind)
    return .result()
  }
}

@available(iOS 18.0, *)
struct BabySleepControl: ControlWidget {
  var body: some ControlWidgetConfiguration {
    StaticControlConfiguration(kind: SleepControlStore.kind, provider: SleepControlProvider()) { state in
      ControlWidgetToggle("control.sleep.title", isOn: state.sleeping,
        action: SetBabySleepingIntent(revision: state.revision)) { sleeping in
          Label {
            Text(state.needsReview ? "control.sleep.review" : state.pending ? "control.sleep.pending" : sleeping ? "control.sleep.wake" : "control.sleep.start")
          } icon: {
            // The same filled moon as the app, Watch, widgets and the sleep
            // Live Activity. It shows the current state, as system toggles do:
            // a plain moon while awake, moon with Zzz (tinted) while asleep.
            Image(systemName: sleeping ? "moon.zzz.fill" : "moon.fill")
          }
        }
        .tint(.blue)
        .privacySensitive(false)
    }
    .displayName("control.sleep.title")
    .description("control.sleep.description")
  }
}
