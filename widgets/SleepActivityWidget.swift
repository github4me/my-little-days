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
  /// The first press was made a moment ago: the button now asks "Confirm?".
  var confirming: Bool { confirmInterval != nil }
  /// How long the question stays, for the system-drawn countdown bar.
  var confirmInterval: ClosedRange<Date>? {
    canStop ? SleepActivityModel.confirmInterval(state.confirmUntil, now: Date()) : nil
  }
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
  /// Running with a clock to show: neither ended nor waiting for the app.
  var running: Bool { !ended && !needsApp }
  /// "12:11 入睡" in the band while the sleep runs.
  var since: String? {
    guard running else { return nil }
    let time = state.startedAt.formatted(Date.FormatStyle(date: .omitted, time: .shortened, locale: locale))
    return strings.text("control.sleep.since", time)
  }
  var trackHours: Int {
    SleepActivityModel.trackHours(usualMinutes: state.usualMinutes, startedAt: state.startedAt)
  }
  /// Where the usual-sleep mark sits on the track, or nil to leave it out.
  var usualShare: Double? {
    guard let usual = state.usualMinutes, usual.isFinite, usual > 0 else { return nil }
    return min(1, usual / Double(trackHours * 60))
  }
  var usualText: String? {
    state.usualMinutes.map { strings.text("control.sleep.usual",
      TodayWidgetSnapshot.formattedDuration(minutes: $0, locale: locale)) }
  }
  var usualAccessibilityText: String? {
    state.usualMinutes.map { strings.text("control.sleep.usual",
      TodayWidgetSnapshot.formattedDuration(minutes: $0, locale: locale, wide: true)) }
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

/// One button, two presses. A Live Activity allows no slide or hold gesture,
/// and a single tap is easy to make by accident on the Lock Screen. The first
/// press turns the button amber and asks "Confirm?"; only a second press within
/// a few seconds ends the sleep. The words change as well as the colour, and a
/// thin bar drains to show the time left. Apple caps Live Activity animations
/// at two seconds, so the bar is a system timer view, which the system keeps
/// moving without any update from the app.
struct SleepActivityStopButton: View {
  let model: SleepActivityViewModel
  /// Fixed rather than the system yellow, whose Increase Contrast variant is
  /// too dark for black text. Black on this amber is about 12:1.
  static let confirmTint = Color(red: 1.0, green: 0.75, blue: 0.0)

  var body: some View {
    if #available(iOSApplicationExtension 17.0, *), model.canStop {
      Button(intent: EndBabySleepIntent(recordId: model.recordId)) {
        Label(model.strings.text(model.confirming ? "control.sleep.confirm" : "control.sleep.wake"),
          systemImage: "stop.fill")
          .font(.subheadline.weight(.semibold))
          .foregroundStyle(model.confirming ? Color.black : Color.white)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
          // Room for the bar, which takes the label's width, not the row's.
          .padding(.bottom, model.confirming ? 8 : 0)
          .overlay(alignment: .bottom) {
            if let interval = model.confirmInterval {
              ProgressView(timerInterval: interval, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                .progressViewStyle(.linear)
                .tint(Color.black.opacity(0.75))
                .accessibilityHidden(true)
            }
          }
          .frame(minHeight: 44)
          .padding(.horizontal, 6)
      }
      .buttonStyle(.borderedProminent)
      .buttonBorderShape(.capsule)
      .tint(model.confirming ? Self.confirmTint : .blue)
      .accessibilityLabel(model.strings.text(model.confirming
        ? "control.sleep.confirm.accessibility" : "control.sleep.wake"))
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

/// The Lock Screen card. A night-sky band names the state and when the sleep
/// began; below it the running time, the one action and a sleep track. Apple
/// caps this card at 160 points, so larger text sizes drop the track's caption
/// and then the track before anything else is clipped.
struct SleepActivityLockScreenView: View {
  let model: SleepActivityViewModel
  @Environment(\.dynamicTypeSize) private var typeSize

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      SleepActivityHeader(model: model)
      VStack(alignment: .leading, spacing: 10) {
        HStack(alignment: .center, spacing: 12) {
          SleepActivityElapsed(model: model, placeholder: "0:00:00", alignment: .leading)
            .font(model.needsApp ? .title3.weight(.semibold)
              : .system(.largeTitle, design: .rounded).weight(.semibold))
          Spacer(minLength: 8)
          SleepActivityStopButton(model: model)
        }
        if let detail = model.detail {
          Text(detail)
            .font(.footnote)
            .foregroundStyle(.secondary)
            .lineLimit(2)
            .fixedSize(horizontal: false, vertical: true)
        }
        if model.running, typeSize < .xxLarge {
          SleepActivityTrack(model: model, caption: typeSize < .xLarge)
        }
      }
      // The Lock Screen surface adds no margin of its own; Apple's standard is 14.
      .padding(.horizontal, 16)
      .padding(.top, 6)
      .padding(.bottom, 12)
    }
    .tint(.blue)
    .environment(\.locale, model.locale)
    // A system-height surface: larger sizes would clip the one action.
    .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
  }
}

enum SleepActivityStyle {
  static let nightTop = Color(red: 0.11, green: 0.13, blue: 0.33)
  static let nightBottom = Color(red: 0.20, green: 0.25, blue: 0.56)
  /// The usual-sleep mark and the moon. On the indigo band and on black it is
  /// drawn as is; light text uses a darker amber for contrast.
  static let amber = SleepActivityStopButton.confirmTint
  static let amberText = Color(red: 0.55, green: 0.36, blue: 0.0)
}

/// The band's lower edge is a row of small hanging clouds.
struct SleepActivityCloudEdge: Shape {
  var bump: CGFloat = 8
  func path(in rect: CGRect) -> Path {
    var path = Path()
    let base = rect.maxY - bump
    path.move(to: CGPoint(x: rect.minX, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX, y: base))
    let count = max(1, Int((rect.width / (bump * 2.6)).rounded()))
    let width = rect.width / CGFloat(count)
    for index in 0..<count {
      let right = rect.maxX - CGFloat(index) * width
      let left = right - width
      let depth = index % 2 == 0 ? bump : bump * 0.6
      path.addQuadCurve(to: CGPoint(x: left, y: base),
        control: CGPoint(x: (left + right) / 2, y: base + depth * 2))
    }
    path.closeSubpath()
    return path
  }
}

struct SleepActivityHeader: View {
  let model: SleepActivityViewModel
  private let edge: CGFloat = 8

  var body: some View {
    HStack(spacing: 6) {
      Image(systemName: model.symbol)
        .font(.subheadline.weight(.semibold))
        .foregroundStyle(SleepActivityStyle.amber)
        .accessibilityHidden(true)
      Text(model.title)
        .font(.subheadline.weight(.bold))
        .foregroundStyle(.white)
      if let since = model.since {
        Text("·").foregroundStyle(.white.opacity(0.6)).accessibilityHidden(true)
        Text(since)
          .font(.subheadline.weight(.semibold))
          .foregroundStyle(.white.opacity(0.88))
      }
      Spacer(minLength: 0)
    }
    .lineLimit(1)
    .minimumScaleFactor(0.75)
    .padding(.leading, 16)
    .padding(.trailing, 64)
    .padding(.top, 10)
    .padding(.bottom, 10 + edge)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(alignment: .trailing) { SleepActivityStars().padding(.bottom, edge) }
    .background(SleepActivityCloudEdge(bump: edge).fill(LinearGradient(
      colors: [SleepActivityStyle.nightTop, SleepActivityStyle.nightBottom],
      startPoint: .leading, endPoint: .trailing)))
    .accessibilityElement(children: .combine)
  }
}

/// Decoration only: a few sparkles at the band's trailing end.
struct SleepActivityStars: View {
  var body: some View {
    ZStack(alignment: .topLeading) {
      ForEach(Array([(0, 4, 7.0), (14, 16, 5.0), (26, 0, 10.0), (40, 13, 6.0), (50, 2, 5.0)].enumerated()),
        id: \.offset) { _, star in
        Image(systemName: "sparkle")
          .font(.system(size: star.2, weight: .bold))
          .foregroundStyle(.white.opacity(0.75))
          .offset(x: CGFloat(star.0), y: CGFloat(star.1))
      }
    }
    .frame(width: 60, height: 24, alignment: .topLeading)
    .padding(.trailing, 10)
    .accessibilityHidden(true)
  }
}

/// A bar that fills by itself from when the child fell asleep, one tick per
/// hour, with an amber mark at their usual length for a comparable sleep. The
/// system keeps the bar moving; the app sends no updates for it.
struct SleepActivityTrack: View {
  let model: SleepActivityViewModel
  let caption: Bool
  @Environment(\.colorScheme) private var colorScheme

  var body: some View {
    let hours = model.trackHours
    let start = model.state.startedAt
    VStack(alignment: .leading, spacing: 6) {
      ProgressView(timerInterval: start...start.addingTimeInterval(Double(hours) * 3600),
        countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .progressViewStyle(.linear)
        .tint(.blue)
        // The system bar is 4 points; draw it at 8 like the rest of the card.
        .scaleEffect(x: 1, y: 2)
        .overlay {
          GeometryReader { proxy in
            ForEach(1..<hours, id: \.self) { hour in
              Rectangle()
                .fill(Color(uiColor: .systemBackground))
                .frame(width: 2, height: 10)
                .position(x: proxy.size.width * CGFloat(hour) / CGFloat(hours), y: proxy.size.height / 2)
            }
            if let share = model.usualShare {
              Capsule()
                .fill(SleepActivityStyle.amber)
                .frame(width: 4, height: 14)
                .position(x: proxy.size.width * share, y: proxy.size.height / 2)
            }
          }
        }
      if caption, let usual = model.usualText {
        HStack(spacing: 6) {
          Spacer(minLength: 0)
          Capsule().fill(SleepActivityStyle.amber).frame(width: 4, height: 11)
          Text(usual)
            .font(.caption.weight(.semibold))
            .foregroundStyle(colorScheme == .dark ? SleepActivityStyle.amber : SleepActivityStyle.amberText)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
        }
      }
    }
    .padding(.top, 4)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(model.usualAccessibilityText ?? "")
    .accessibilityHidden(model.usualAccessibilityText == nil)
  }
}
