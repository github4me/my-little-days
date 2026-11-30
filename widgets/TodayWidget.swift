import SwiftUI
import WidgetKit

struct TodayEntry: TimelineEntry {
  let date: Date
  let snapshot: TodayWidgetSnapshot?
  var current: TodayWidgetSnapshot? {
    guard let snapshot, snapshot.isCurrent(at: date) else { return nil }
    return snapshot
  }
  var available: TodayWidgetSnapshot? {
    guard let snapshot, snapshot.isAvailable(at: date) else { return nil }
    return snapshot
  }
  var localeIdentifier: String {
    snapshot?.resolvedLocale ?? TodayWidgetSnapshot.canonicalLocale(Locale.current.identifier) ?? "en"
  }
  var formattingLocaleIdentifier: String {
    if let snapshot { return snapshot.resolvedFormattingLocale }
    return TodayWidgetSnapshot.canonicalFormattingLocale(Locale.current.identifier,
      for: localeIdentifier) ?? TodayWidgetSnapshot.defaultFormattingLocales[localeIdentifier] ?? "en-AU"
  }
  var locale: Locale { Locale(identifier: formattingLocaleIdentifier) }
}

private enum CareMetricSymbol { case feed, nappy, sleep }

// Keep hour/minute units smaller than their numbers, as the previous single
// hour unit was, so complete durations fit the existing widget columns.
private func durationText(_ minutes: Double, locale: Locale, unitFont: Font, compact: Bool = false, shortHours: Bool = false) -> Text {
  var value = TodayWidgetSnapshot.attributedDuration(minutes: minutes, locale: locale)
  // Home Screen totals use “10时36分”; keep the full localized value for VoiceOver.
  if shortHours, locale.language.languageCode?.identifier == "zh",
     let hourUnit = value.runs.first(where: { $0.measurement == .unit && $0.durationField == .hours }) {
    let unit = locale.language.script?.identifier == "Hant" ? "時" : "时"
    value.replaceSubrange(hourUnit.range, with: AttributedString(unit, attributes: hourUnit.attributes))
  }
  // The Lock Screen has a fixed width. Chinese “分” keeps the full hour/minute
  // value readable without shrinking both numbers to fit an extra unit glyph.
  if compact, locale.language.languageCode?.identifier == "zh",
     let minuteUnit = value.runs.first(where: { $0.measurement == .unit && $0.durationField == .minutes }) {
    value.replaceSubrange(minuteUnit.range, with: AttributedString("分", attributes: minuteUnit.attributes))
  }
  for run in value.runs where run.measurement == .unit {
    value[run.range].font = unitFont
  }
  return Text(value)
}

// Use the system's archived, minute-precision text, not a timer or a custom
// formatter closure (which WidgetKit cannot execute after archiving the view).
private func elapsedText(anchor: Date?, minutes: Double?, locale: Locale,
  unitFont: Font, compact: Bool = false, wide: Bool = false) -> Text {
  guard let minutes else { return Text("—") }
  if #available(iOSApplicationExtension 18.0, *), let anchor {
    return Text(TimeDataSource<Duration>.durationOffset(to: anchor),
      format: TodayWidgetSnapshot.durationStyle(locale: locale, wide: wide))
  }
  return durationText(minutes, locale: locale, unitFont: unitFont, compact: compact)
}

private struct WidgetElapsedDuration: View {
  let anchor: Date?
  let minutes: Double?
  let until: Date
  let locale: Locale
  var unitFont: Font = .caption
  var compact = false
  var alignment: Alignment = .leading

  var body: some View {
    if #available(iOSApplicationExtension 18.0, *), let anchor, minutes != nil {
      // Live text is horizontally flexible in an archived widget. Reserve its
      // largest hour/minute width up to the access boundary, including 59→60 min,
      // so later values neither clip nor change one row's font independently.
      let maximum = max(0, until.timeIntervalSince(anchor) / 60)
      let reservation = floor(maximum / 60) * 60 + 59
      Text(TodayWidgetSnapshot.formattedDuration(minutes: reservation, locale: locale))
        .hidden()
        .overlay(alignment: alignment) {
          // Archived live text has no useful unconstrained intrinsic size.
          // Keep it inside the ordinary text's measured box; asking the live
          // text for fixedSize can expand the row beyond the Lock Screen host.
          GeometryReader { geometry in
            elapsedText(anchor: anchor, minutes: minutes, locale: locale, unitFont: unitFont)
              .lineLimit(1)
              .multilineTextAlignment(alignment == .trailing ? .trailing : .leading)
              .frame(width: geometry.size.width, height: geometry.size.height, alignment: alignment)
          }
        }
    } else {
      elapsedText(anchor: anchor, minutes: minutes, locale: locale, unitFont: unitFont, compact: compact)
    }
  }
}

private struct CareMetricIcon: View {
  let kind: CareMetricSymbol

  var body: some View {
    GeometryReader { proxy in
      let width = proxy.size.width
      let height = proxy.size.height
      if kind == .sleep {
        Image(systemName: "moon.fill")
          .resizable()
          .scaledToFit()
      } else {
        Path { path in
          func point(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
            CGPoint(x: x * width, y: y * height)
          }
          if kind == .feed {
            path.move(to: point(0.42, 0.08))
            path.addLine(to: point(0.58, 0.08))
            path.addLine(to: point(0.62, 0.24))
            path.addLine(to: point(0.70, 0.30))
            path.addLine(to: point(0.70, 0.42))
            path.addLine(to: point(0.76, 0.52))
            path.addLine(to: point(0.76, 0.84))
            path.addQuadCurve(to: point(0.66, 0.94), control: point(0.76, 0.94))
            path.addLine(to: point(0.34, 0.94))
            path.addQuadCurve(to: point(0.24, 0.84), control: point(0.24, 0.94))
            path.addLine(to: point(0.24, 0.52))
            path.addLine(to: point(0.30, 0.42))
            path.addLine(to: point(0.30, 0.30))
            path.addLine(to: point(0.38, 0.24))
            path.closeSubpath()
            path.move(to: point(0.30, 0.42))
            path.addLine(to: point(0.70, 0.42))
            path.move(to: point(0.55, 0.62))
            path.addLine(to: point(0.70, 0.62))
            path.move(to: point(0.55, 0.76))
            path.addLine(to: point(0.70, 0.76))
          } else {
            path.move(to: point(0.16, 0.22))
            path.addQuadCurve(to: point(0.50, 0.30), control: point(0.33, 0.28))
            path.addQuadCurve(to: point(0.84, 0.22), control: point(0.67, 0.28))
            path.addLine(to: point(0.80, 0.58))
            path.addQuadCurve(to: point(0.50, 0.88), control: point(0.72, 0.84))
            path.addQuadCurve(to: point(0.20, 0.58), control: point(0.28, 0.84))
            path.closeSubpath()
            path.move(to: point(0.19, 0.40))
            path.addQuadCurve(to: point(0.50, 0.48), control: point(0.34, 0.46))
            path.addQuadCurve(to: point(0.81, 0.40), control: point(0.66, 0.46))
          }
        }
        .stroke(style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round))
      }
    }
    .accessibilityHidden(true)
  }
}

struct TodayProvider: TimelineProvider {
  /// Single-counter Lock Screen widgets re-lay out once when a counter nears
  /// ten hours, so shorter values can use a larger font until then.
  var lockTiers = false

  // The widget is deliberately unredacted. Never expose the gallery's sample
  // totals as a real family's data while WidgetKit is loading.
  func placeholder(in context: Context) -> TodayEntry {
    TodayEntry(date: Date(), snapshot: nil)
  }

  func getSnapshot(in context: Context, completion: @escaping (TodayEntry) -> Void) {
    completion(context.isPreview ? example() : TodayEntry(date: Date(), snapshot: SleepControlProjection.read()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) {
    let now = Date()
    let snapshot = SleepControlProjection.read()
    let accessory = context.family == .accessoryRectangular
    let liveText: Bool
    if #available(iOSApplicationExtension 18.0, *) { liveText = true }
    else { liveText = false }
    let dates = (accessory ? snapshot?.elapsedTimelineDates(from: now, liveText: liveText)
      : snapshot?.timelineDates(from: now, liveText: liveText)) ?? [now]
    let boundary = dates.last ?? now
    let tiers = lockTiers ? (snapshot.map { LockScreenMetricWidgetView.tierDates($0, at: now) } ?? [])
      .filter { $0 > now && $0 < boundary } : []
    let entries = (dates + tiers).sorted().map { TodayEntry(date: $0, snapshot: snapshot) }
    completion(Timeline(entries: entries, policy: .after(max(now, boundary)
      .addingTimeInterval(accessory && boundary > now ? 0 : 900))))
  }

  private func example() -> TodayEntry {
    let now = Date()
    let locale = TodayWidgetSnapshot.canonicalLocale(Locale.current.identifier) ?? "en"
    return TodayEntry(date: now, snapshot: TodayWidgetSnapshot(schemaVersion: 1,
      binding: "gallery-example", day: TodayWidgetSnapshot.dayKey(now),
      timeZone: TimeZone.current.identifier,
      language: locale.hasPrefix("zh") ? "zh" : "en", locale: locale,
      formattingLocale: TodayWidgetSnapshot.canonicalFormattingLocale(
        Locale.current.identifier, for: locale) ?? TodayWidgetSnapshot.defaultFormattingLocales[locale],
      feedMl: 450, diaperCount: 4, sleepMinutes: 180, updatedAt: now,
      expiresAt: now.addingTimeInterval(86400), lastFeedAt: now.addingTimeInterval(-8_280),
      lastSleepEndedAt: now.addingTimeInterval(-3_960)))
  }
}

struct TodayWidgetView: View {
  let entry: TodayEntry
  @Environment(\.widgetFamily) private var family
  private var strings: WidgetLocalizer { WidgetLocalizer(identifier: entry.localeIdentifier) }

  var body: some View {
    Group {
      if family == .accessoryRectangular {
        LockScreenCareWidgetView(entry: entry)
      } else {
        homeContent
      }
    }
    .privacySensitive(false)
    .unredacted()
  }

  private var homeContent: some View {
    VStack(alignment: .leading, spacing: family == .systemSmall ? 6 : 10) {
      HStack(alignment: .firstTextBaseline) {
        Text(strings.text("widget.today")).font(.headline).widgetAccentable()
        if entry.snapshot?.sleepControlPending == true || entry.snapshot?.sleepControlNeedsReview == true {
          Image(systemName: entry.snapshot?.sleepControlNeedsReview == true ? "exclamationmark.circle" : "arrow.triangle.2.circlepath")
            .font(.caption)
            .accessibilityLabel(strings.text("control.sleep.pending"))
        }
        Spacer(minLength: 4)
        if family == .systemMedium {
          Text(entry.date, format: .dateTime.month(.abbreviated).day())
            .font(.caption).foregroundStyle(.secondary)
        }
      }
      if let snapshot = entry.current {
        if family == .systemSmall {
          VStack(spacing: 5) {
            compactMetric(strings.text("widget.milk"), symbol: .feed, value: milk(snapshot), unit: strings.text("widget.unit.ml"))
            compactMetric(strings.text("widget.sleep"), symbol: .sleep, value: sleep(snapshot), unit: "", minutes: snapshot.displaySleepMinutes(at: entry.date))
            compactMetric(strings.text("widget.nappies"), symbol: .nappy, value: nappyCount(snapshot), unit: "")
          }
        } else {
          HStack(alignment: .top, spacing: 8) {
            metric(strings.text("widget.milk"), symbol: .feed, value: milk(snapshot), unit: strings.text("widget.unit.ml"))
            metric(strings.text("widget.sleep"), symbol: .sleep, value: sleep(snapshot), unit: "", minutes: snapshot.displaySleepMinutes(at: entry.date))
            metric(strings.text("widget.nappies"), symbol: .nappy, value: nappyCount(snapshot), unit: "")
          }
        }
        Spacer(minLength: 0)
        elapsedSummary(snapshot)
          .font(family == .systemMedium ? .caption : .caption2)
          .foregroundStyle(.secondary)
          .fixedSize(horizontal: false, vertical: true)
      } else {
        Spacer(minLength: 0)
        Text(strings.text("widget.empty"))
          .font(.subheadline).foregroundStyle(.secondary)
        Spacer(minLength: 0)
      }
    }
    .widgetURL(URL(string: "mylittledays://today"))
    .modifier(WidgetSurface())
    .environment(\.locale, entry.locale)
    // The medium widget has a fixed system height. Keep its two elapsed values
    // visible at accessibility sizes; VoiceOver still reads the complete text.
    .dynamicTypeSize(...(family == .systemMedium ? .xxxLarge : .accessibility5))
  }

  private func milk(_ snapshot: TodayWidgetSnapshot) -> String {
    snapshot.feedMl.formatted(.number.locale(entry.locale).precision(.fractionLength(0...1)))
  }
  private func lastFeed(_ snapshot: TodayWidgetSnapshot) -> String {
    guard snapshot.elapsedFeedMinutes(at: entry.date) != nil else {
      return strings.text("widget.no_feed")
    }
    return strings.text("widget.last_feed")
  }
  private func lastSleep(_ snapshot: TodayWidgetSnapshot) -> String {
    guard snapshot.elapsedSleepMinutes(at: entry.date) != nil else {
      return strings.text("widget.no_sleep")
    }
    return strings.text(snapshot.isSleeping(at: entry.date)
      ? "widget.asleep" : "widget.awake")
  }

  @ViewBuilder private func elapsedSummary(_ snapshot: TodayWidgetSnapshot) -> some View {
    let feed = WidgetElapsedValue(symbol: .feed, minutes: snapshot.elapsedFeedMinutes(at: entry.date),
      anchor: snapshot.lastFeedAt, until: snapshot.expiresAt,
      locale: entry.locale, accessibilityLabel: lastFeed(snapshot))
    let sleep = WidgetElapsedValue(symbol: .sleep, minutes: snapshot.elapsedSleepMinutes(at: entry.date),
      anchor: snapshot.isSleeping(at: entry.date) ? snapshot.sleepStartedAt : snapshot.lastSleepEndedAt,
      until: snapshot.expiresAt, locale: entry.locale, accessibilityLabel: lastSleep(snapshot))
    if family == .systemMedium {
      ViewThatFits(in: .horizontal) {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
          feed.fixedSize()
          Spacer(minLength: 0)
          sleep.fixedSize()
        }
        VStack(alignment: .leading, spacing: 2) {
          feed
          sleep
        }
      }
    } else {
      feed
    }
  }

  private func sleep(_ snapshot: TodayWidgetSnapshot) -> String {
    TodayWidgetSnapshot.formattedDuration(minutes: snapshot.displaySleepMinutes(at: entry.date), locale: entry.locale)
  }
  private func nappyCount(_ snapshot: TodayWidgetSnapshot) -> String {
    snapshot.diaperCount.formatted(.number.locale(entry.locale))
  }

  private func compactMetric(_ title: String, symbol: CareMetricSymbol, value: String, unit: String, minutes: Double? = nil) -> some View {
    HStack(spacing: 4) {
      CareMetricIcon(kind: symbol).frame(width: 14, height: 14)
      Text(title).font(.caption).foregroundStyle(.secondary)
      Spacer(minLength: 2)
      (minutes.map { durationText($0, locale: entry.locale, unitFont: .caption2, compact: true, shortHours: true) } ?? Text(value))
        .font(.headline).monospacedDigit().minimumScaleFactor(0.8)
      if !unit.isEmpty { Text(unit).font(.caption2).foregroundStyle(.secondary) }
    }
    .lineLimit(1)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(title), \(value) \(unit)")
  }

  private func metric(_ title: String, symbol: CareMetricSymbol, value: String, unit: String, minutes: Double? = nil) -> some View {
    VStack(alignment: .leading, spacing: 5) {
      Label {
        Text(title).lineLimit(1).minimumScaleFactor(0.8)
      } icon: {
        CareMetricIcon(kind: symbol).frame(width: 14, height: 14)
      }
      .font(.caption).foregroundStyle(.secondary)
      HStack(alignment: .firstTextBaseline, spacing: 3) {
        (minutes.map { durationText($0, locale: entry.locale, unitFont: .caption, compact: true, shortHours: true) } ?? Text(value))
          .font(.title2.weight(.semibold)).monospacedDigit()
          .lineLimit(1).minimumScaleFactor(0.75)
        if !unit.isEmpty {
          Text(unit).font(.caption).foregroundStyle(.secondary)
            .fixedSize(horizontal: true, vertical: false)
        }
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(title), \(value) \(unit)")
  }
}

private struct WidgetElapsedValue: View {
  let symbol: CareMetricSymbol
  let minutes: Double?
  let anchor: Date?
  let until: Date
  let locale: Locale
  let accessibilityLabel: String
  @ScaledMetric(relativeTo: .caption) private var iconSize: CGFloat = 14

  var body: some View {
    HStack(spacing: 4) {
      CareMetricIcon(kind: symbol).frame(width: iconSize, height: iconSize)
      WidgetElapsedDuration(anchor: anchor, minutes: minutes, until: until, locale: locale)
        .monospacedDigit()
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(accessibilityLabel)
    .accessibilityValue(elapsedText(anchor: anchor, minutes: minutes, locale: locale, unitFont: .caption, wide: true))
  }
}

struct LockScreenCareWidgetView: View {
  let entry: TodayEntry
  @ScaledMetric(relativeTo: .subheadline) private var labelSize: CGFloat = 16
  @ScaledMetric(relativeTo: .title) private var valueSize: CGFloat = 28
  @ScaledMetric(relativeTo: .subheadline) private var unitSize: CGFloat = 16
  private var strings: WidgetLocalizer { WidgetLocalizer(identifier: entry.localeIdentifier) }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if let snapshot = entry.available {
        // Select typography for both rows together. A longer duration must not
        // shrink independently of the other row. Check height as well as width.
        ViewThatFits {
          elapsedRows(snapshot, scale: 1, fontWidth: .standard)
          elapsedRows(snapshot, scale: 1, fontWidth: .condensed)
          elapsedRows(snapshot, scale: 0.9, fontWidth: .condensed)
          elapsedRows(snapshot, scale: 0.8, fontWidth: .condensed)
          elapsedRows(snapshot, scale: 0.7, fontWidth: .condensed)
          elapsedRows(snapshot, scale: 0.6, fontWidth: .condensed)
        }
      } else {
        Text(strings.text("widget.gallery.name")).font(.headline)
        Text(strings.text("widget.open_app")).font(.caption)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    // The shared TodayWidgetView opts every supported family out of redaction.
    .widgetURL(URL(string: "mylittledays://today"))
    .modifier(WidgetSurface(accessory: true))
    .environment(\.locale, entry.locale)
  }

  private func elapsedRows(_ snapshot: TodayWidgetSnapshot, scale: CGFloat, fontWidth: Font.Width) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      elapsedRow(strings.text("widget.lock.feed"), accessibilityTitle: strings.text("widget.last_feed"), symbol: .feed,
        minutes: snapshot.elapsedFeedMinutes(at: entry.date), anchor: snapshot.lastFeedAt,
        until: snapshot.expiresAt, scale: scale, fontWidth: fontWidth)
      elapsedRow((snapshot.sleepControlPending == true ? "↻ " : snapshot.sleepControlNeedsReview == true ? "! " : "") + strings.text(snapshot.elapsedSleepMinutes(at: entry.date) == nil
        ? "widget.sleep" : (snapshot.isSleeping(at: entry.date) ? "widget.lock.asleep" : "widget.lock.awake")),
        accessibilityTitle: strings.text(snapshot.elapsedSleepMinutes(at: entry.date) == nil
          ? "widget.sleep" : (snapshot.isSleeping(at: entry.date) ? "widget.asleep" : "widget.awake"))
          + (snapshot.sleepControlPending == true ? ". " + strings.text("control.sleep.pending") : ""), symbol: .sleep,
        minutes: snapshot.elapsedSleepMinutes(at: entry.date),
        anchor: snapshot.isSleeping(at: entry.date) ? snapshot.sleepStartedAt : snapshot.lastSleepEndedAt,
        until: snapshot.expiresAt, scale: scale, fontWidth: fontWidth)
    }
  }

  private func elapsedRow(_ title: String, accessibilityTitle: String, symbol: CareMetricSymbol, minutes: Double?,
    anchor: Date?, until: Date, scale: CGFloat, fontWidth: Font.Width) -> some View {
    let label = Text(title).font(.system(size: max(11, min(labelSize, 17) * scale), weight: .semibold).width(fontWidth))
    let value = WidgetElapsedDuration(anchor: anchor, minutes: minutes, until: until, locale: entry.locale,
      unitFont: .system(size: max(11, min(unitSize, 17) * scale), weight: .semibold).width(fontWidth), compact: true, alignment: .trailing)
      .font(.system(size: min(valueSize, 30) * scale, weight: .bold).width(fontWidth)).monospacedDigit()
    return HStack(alignment: .firstTextBaseline, spacing: 3) {
      CareMetricIcon(kind: symbol).frame(width: 18, height: 18)
        .alignmentGuide(.firstTextBaseline) { $0[.bottom] - 2 }
      label.fixedSize(horizontal: true, vertical: true)
      value.fixedSize(horizontal: true, vertical: true)
        .frame(maxWidth: .infinity, alignment: .trailing)
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(accessibilityTitle)
    .accessibilityValue(minutes == nil ? Text(strings.text("widget.no_record"))
      : elapsedText(anchor: anchor, minutes: minutes, locale: entry.locale, unitFont: .caption, wide: true))
  }
}

private struct WidgetSurface: ViewModifier {
  var accessory = false
  func body(content: Content) -> some View {
    if #available(iOSApplicationExtension 17.0, *) {
      content.containerBackground(for: .widget) {
        if accessory { Color.clear } else { Color(uiColor: .systemBackground) }
      }
    } else if accessory {
      content
    } else {
      content.padding().background(Color(uiColor: .systemBackground))
    }
  }
}

enum LockMetric { case feed, sleep }

/// One elapsed counter in a rectangular Lock Screen slot, so the duration can
/// use the slot's whole width. The system fixes the slot at half the row; the
/// feed and sleep widgets side by side fill it.
struct LockScreenMetricWidgetView: View {
  let entry: TodayEntry
  let metric: LockMetric
  @ScaledMetric(relativeTo: .subheadline) private var labelSize: CGFloat = 16
  /// Largest first. Both widgets reserve the same width, so both pick the same size.
  static let valueSizes: [CGFloat] = [34, 32, 30, 28, 27, 26, 25, 24, 23, 22, 21, 20, 18, 16, 14]
  /// Under ten hours both widgets reserve "9 h 59 min"; from just before ten
  /// hours on either counter, both reserve at least "23 h 59 min". The two
  /// widgets decide from the same snapshot, so they always share one size.
  static let shortReservation: Double = 599
  static let longReservation: Double = 1439
  /// Switch two minutes early so a late timeline entry cannot clip "10 h".
  static let tierMinutes: Double = 598

  static func anchors(_ snapshot: TodayWidgetSnapshot, at date: Date) -> [Date] {
    [snapshot.lastFeedAt, snapshot.isSleeping(at: date) ? snapshot.sleepStartedAt : snapshot.lastSleepEndedAt]
      .compactMap { $0 }
  }

  static func tierDates(_ snapshot: TodayWidgetSnapshot, at date: Date) -> [Date] {
    anchors(snapshot, at: date).map { $0.addingTimeInterval(tierMinutes * 60) }
  }

  static func usesLongReservation(_ snapshot: TodayWidgetSnapshot, at date: Date) -> Bool {
    anchors(snapshot, at: date).contains { date.timeIntervalSince($0) >= tierMinutes * 60 }
  }
  private var strings: WidgetLocalizer { WidgetLocalizer(identifier: entry.localeIdentifier) }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if let snapshot = entry.available {
        counter(snapshot)
      } else {
        header(strings.text(metric == .feed ? "widget.lock.feed" : "widget.sleep"))
        Text(strings.text("widget.open_app")).font(.caption)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .widgetURL(URL(string: "mylittledays://today"))
    .modifier(WidgetSurface(accessory: true))
    .environment(\.locale, entry.locale)
    // Same as the combined widget: timing only, never shown as redacted bars.
    .privacySensitive(false)
    .unredacted()
  }

  private func header(_ title: String) -> some View {
    HStack(spacing: 4) {
      CareMetricIcon(kind: metric == .feed ? .feed : .sleep).frame(width: 16, height: 16)
      Text(title).font(.system(size: min(labelSize, 18), weight: .semibold))
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }
  }

  @ViewBuilder private func counter(_ snapshot: TodayWidgetSnapshot) -> some View {
    let sleeping = snapshot.isSleeping(at: entry.date)
    let minutes = metric == .feed ? snapshot.elapsedFeedMinutes(at: entry.date)
      : snapshot.elapsedSleepMinutes(at: entry.date)
    let anchor = metric == .feed ? snapshot.lastFeedAt
      : (sleeping ? snapshot.sleepStartedAt : snapshot.lastSleepEndedAt)
    // Saved on this iPhone but not yet synced, or needing a check in the app.
    let marker = metric == .sleep
      ? (snapshot.sleepControlPending == true ? "↻ " : snapshot.sleepControlNeedsReview == true ? "! " : "") : ""
    let title = metric == .feed ? strings.text("widget.lock.feed")
      : strings.text(minutes == nil ? "widget.sleep" : (sleeping ? "widget.lock.asleep" : "widget.lock.awake"))
    let accessibilityTitle = metric == .feed ? strings.text("widget.last_feed")
      : strings.text(minutes == nil ? "widget.sleep" : (sleeping ? "widget.asleep" : "widget.awake"))
        + (snapshot.sleepControlPending == true ? ". " + strings.text("control.sleep.pending") : "")
    VStack(alignment: .leading, spacing: 0) {
      header(marker + title)
      ViewThatFits(in: .horizontal) {
        ForEach(Self.valueSizes, id: \.self) { size in
          value(anchor: anchor, minutes: minutes, until: snapshot.expiresAt,
            long: Self.usesLongReservation(snapshot, at: entry.date), size: size)
        }
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(accessibilityTitle)
    .accessibilityValue(minutes == nil ? Text(strings.text("widget.no_record"))
      : elapsedText(anchor: anchor, minutes: minutes, locale: entry.locale, unitFont: .caption, wide: true))
  }

  /// Live text is drawn inside the width of the longest value it can reach, so
  /// a later hour or minute never clips and never changes the font.
  private func value(anchor: Date?, minutes: Double?, until: Date, long: Bool, size: CGFloat) -> some View {
    let maximum = anchor.map { max(0, until.timeIntervalSince($0) / 60) } ?? 0
    let reservation = long ? max(floor(maximum / 60) * 60 + 59, Self.longReservation) : Self.shortReservation
    let font = Font.system(size: size, weight: .bold)
    return Text(TodayWidgetSnapshot.formattedDuration(minutes: reservation, locale: entry.locale))
      .font(font).monospacedDigit()
      .lineLimit(1)
      .fixedSize(horizontal: true, vertical: true)
      .hidden()
      .overlay(alignment: .leading) {
        GeometryReader { geometry in
          elapsedText(anchor: anchor, minutes: minutes, locale: entry.locale,
            unitFont: .system(size: size * 0.6, weight: .semibold), compact: true)
            .font(font).monospacedDigit()
            .lineLimit(1)
            // Safety net only: the reserved width already fits every value.
            .minimumScaleFactor(0.85)
            .frame(width: geometry.size.width, height: geometry.size.height, alignment: .leading)
        }
      }
  }
}

@main
struct LittleDaysWidgetBundle: WidgetBundle {
  var body: some Widget {
    LittleDaysTodayWidget()
    SleepActivityWidget()
    LittleDaysLockFeedWidget()
    LittleDaysLockSleepWidget()
    if #available(iOSApplicationExtension 18.0, *) { BabySleepControl() }
  }
}

/// Lock Screen only. Add both to fill the widget row with large durations.
struct LittleDaysLockFeedWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: TodayWidgetSnapshot.lockKinds[0], provider: TodayProvider(lockTiers: true)) { entry in
      LockScreenMetricWidgetView(entry: entry, metric: .feed)
    }
    .configurationDisplayName(LocalizedStringKey("widget.lock.feed"))
    .description(LocalizedStringKey("widget.gallery.feed.description"))
    .supportedFamilies([.accessoryRectangular])
  }
}

struct LittleDaysLockSleepWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: TodayWidgetSnapshot.lockKinds[1], provider: TodayProvider(lockTiers: true)) { entry in
      LockScreenMetricWidgetView(entry: entry, metric: .sleep)
    }
    .configurationDisplayName(LocalizedStringKey("widget.sleep"))
    .description(LocalizedStringKey("widget.gallery.sleep.description"))
    .supportedFamilies([.accessoryRectangular])
  }
}

struct LittleDaysTodayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: TodayWidgetSnapshot.kind, provider: TodayProvider()) { entry in
      TodayWidgetView(entry: entry)
    }
    .configurationDisplayName(LocalizedStringKey("widget.gallery.name"))
    .description(LocalizedStringKey("widget.gallery.description"))
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
  }
}

struct TodayWidgetPreviews: PreviewProvider {
  static var previews: some View {
    TodayWidgetView(entry: TodayEntry(date: Date(), snapshot: nil))
      .previewContext(WidgetPreviewContext(family: .systemSmall))
  }
}
