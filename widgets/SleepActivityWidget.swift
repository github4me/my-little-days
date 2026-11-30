import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

/// The running sleep on the Lock Screen and in the Dynamic Island. It shows
/// timing only (no name, note or photo) and offers one action: Woke up.
struct SleepActivityWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: SleepActivityAttributes.self) { context in
      SleepActivityLockScreenView(model: SleepActivityViewModel(context: context))
        .widgetURL(URL(string: "mylittledays://today"))
    } dynamicIsland: { context in
      let model = SleepActivityViewModel(context: context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Label {
            Text(model.title).font(.subheadline.weight(.semibold))
          } icon: {
            Image(systemName: model.symbol)
          }
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        }
        DynamicIslandExpandedRegion(.trailing) {
          SleepActivityElapsed(model: model, placeholder: "0:00:00")
            .font(.title3.weight(.semibold))
        }
        DynamicIslandExpandedRegion(.bottom) {
          SleepActivityFooter(model: model)
        }
      } compactLeading: {
        Image(systemName: model.symbol)
          .accessibilityLabel(model.title)
      } compactTrailing: {
        SleepActivityElapsed(model: model, placeholder: "0:00:00", compact: true)
          .font(.caption.weight(.semibold))
      } minimal: {
        Image(systemName: model.symbol)
          .accessibilityLabel(model.title)
      }
      .widgetURL(URL(string: "mylittledays://today"))
    }
  }
}

struct SleepActivityViewModel {
  let recordId: String
  let state: SleepActivityAttributes.ContentState
  let isStale: Bool
  let strings: WidgetLocalizer
  let locale: Locale

  init(context: ActivityViewContext<SleepActivityAttributes>) {
    self.init(attributes: context.attributes, state: context.state, isStale: context.isStale)
  }

  init(attributes: SleepActivityAttributes, state: SleepActivityAttributes.ContentState, isStale: Bool) {
    recordId = attributes.recordId
    self.state = state
    self.isStale = isStale
    strings = WidgetLocalizer(identifier: attributes.locale)
    locale = Locale(identifier: attributes.formattingLocale)
  }

  var ended: Bool { state.endedAt != nil }
  /// Out of date, or a Stop that could not be saved: ask for the app.
  var needsApp: Bool { !ended && (state.needsApp || isStale) }
  var canStop: Bool { !ended && !needsApp && state.canStop }
  var symbol: String {
    ended ? "checkmark.circle.fill" : needsApp ? "exclamationmark.circle" : "moon.zzz.fill"
  }
  var title: String {
    // Not "Sleeping": this iPhone can no longer vouch for that.
    if needsApp { return strings.text("control.sleep.title") }
    return strings.text(ended ? "widget.recorded_sleep" : "control.sleep.state")
  }
  /// Saved on this iPhone is not the same as synced with the family.
  var detail: String? {
    if ended { return strings.text("control.sleep.pending") }
    return nil
  }
  var recordedMinutes: Double? {
    state.endedAt.map { SleepActivityModel.minutes(from: state.startedAt, to: $0) }
  }
}

/// A system timer needs no updates from the app. Its natural width is the
/// whole row, so reserve the widest expected value and draw the timer inside.
struct SleepActivityElapsed: View {
  let model: SleepActivityViewModel
  let placeholder: String
  var alignment: Alignment = .trailing
  /// The compact Dynamic Island has room for a symbol, not a sentence.
  var compact = false

  var body: some View {
    if let minutes = model.recordedMinutes {
      Text(TodayWidgetSnapshot.formattedDuration(minutes: minutes, locale: model.locale))
        .monospacedDigit()
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .accessibilityLabel(TodayWidgetSnapshot.formattedDuration(minutes: minutes,
          locale: model.locale, wide: true))
    } else if model.needsApp {
      // No running clock, and no bare time that could be read as a duration.
      if compact {
        Image(systemName: "arrow.up.forward.app")
          .accessibilityLabel(model.strings.text("control.sleep.review"))
      } else {
        Text(model.strings.text("control.sleep.review"))
          .lineLimit(2)
          .minimumScaleFactor(0.7)
      }
    } else {
      Text(placeholder)
        .monospacedDigit()
        .hidden()
        .overlay(alignment: alignment) {
          Text(timerInterval: model.state.startedAt...Date.distantFuture, countsDown: false)
            .monospacedDigit()
            .multilineTextAlignment(alignment == .leading ? .leading : .trailing)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
        }
    }
  }
}

struct SleepActivityStopButton: View {
  let model: SleepActivityViewModel

  var body: some View {
    if #available(iOSApplicationExtension 17.0, *), model.canStop {
      Button(intent: EndBabySleepIntent(recordId: model.recordId)) {
        Label(model.strings.text("control.sleep.wake"), systemImage: "stop.fill")
          .font(.subheadline.weight(.semibold))
          .lineLimit(1)
          .minimumScaleFactor(0.8)
          .frame(minHeight: 44)
          .padding(.horizontal, 6)
      }
      .buttonStyle(.borderedProminent)
      .buttonBorderShape(.capsule)
      .tint(.blue)
    }
  }
}

/// Expanded Dynamic Island: the status line when there is one, else the action.
struct SleepActivityFooter: View {
  let model: SleepActivityViewModel

  var body: some View {
    if let detail = model.detail {
      Text(detail)
        .font(.footnote)
        .foregroundStyle(.secondary)
        .lineLimit(2)
        .frame(maxWidth: .infinity, alignment: .leading)
    } else {
      SleepActivityStopButton(model: model)
        .frame(maxWidth: .infinity, alignment: .trailing)
    }
  }
}

struct SleepActivityLockScreenView: View {
  let model: SleepActivityViewModel

  var body: some View {
    HStack(alignment: .center, spacing: 12) {
      Image(systemName: model.symbol)
        .font(.title2)
        .foregroundStyle(.tint)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(model.title)
          .font(.subheadline.weight(.semibold))
          .foregroundStyle(.secondary)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        SleepActivityElapsed(model: model, placeholder: "0:00:00", alignment: .leading)
          .font(model.needsApp ? .title3.weight(.semibold)
            : .system(.title, design: .rounded).weight(.semibold))
        if let detail = model.detail {
          Text(detail)
            .font(.footnote)
            .foregroundStyle(.secondary)
            .lineLimit(2)
            .fixedSize(horizontal: false, vertical: true)
        }
      }
      Spacer(minLength: 8)
      SleepActivityStopButton(model: model)
    }
    // The Lock Screen surface adds no margin of its own; Apple's standard is 14.
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
    .tint(.blue)
    .environment(\.locale, model.locale)
    // A system-height surface: larger sizes would clip the one action.
    .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
  }
}
