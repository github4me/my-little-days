import SwiftUI

@main
struct LittleDaysWatchApp: App {
  @StateObject private var store = WatchStore()
  @Environment(\.scenePhase) private var scenePhase
  var body: some Scene {
    WindowGroup {
      WatchHome().environmentObject(store)
        .environment(\.locale, store.locale)
        .onChange(of: scenePhase) { phase in if phase == .active { store.reconnect() } }
    }
  }
}

private enum WatchRoute: Hashable { case milk, nappy, finishMilk, status, notifications }

private enum WatchCareSymbol: Equatable { case feed, nappy }

private struct WatchCareIcon: View {
  let kind: WatchCareSymbol

  var body: some View {
    GeometryReader { proxy in
      let width = proxy.size.width
      let height = proxy.size.height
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
      .stroke(style: StrokeStyle(lineWidth: 1.7, lineCap: .round, lineJoin: .round))
    }
    .accessibilityHidden(true)
  }
}

private struct WatchCareLabel: View {
  let title: String
  let kind: WatchCareSymbol

  var body: some View {
    Label {
      Text(title)
    } icon: {
      WatchCareIcon(kind: kind).frame(width: 15, height: 15)
    }
  }
}

private struct WatchHome: View {
  @EnvironmentObject private var store: WatchStore
  var body: some View {
    NavigationStack {
      TimelineView(.periodic(from: .now, by: 30)) { timeline in
        List {
          if let context = store.disk.context, context.isValid(at: timeline.date), context.profile != nil {
            Section {
              if let summary = store.disk.summary(at: timeline.date) {
                VStack(alignment: .leading, spacing: 8) {
                  HStack {
                    Text(store.text("summary.today")).font(.headline)
                    if summary.includesLocalChanges || summary.needsPhoneUpdate {
                      Image(systemName: "clock")
                        .foregroundStyle(.secondary)
                        .accessibilityLabel(store.text("sync.status"))
                    }
                  }
                  WatchCareLabel(title: store.text("summary.milk", Int64(summary.totals.feedMl)), kind: .feed)
                  WatchCareLabel(title: store.text("summary.nappies", Int64(summary.totals.diaperCount)), kind: .nappy)
                  Label(store.text("summary.sleep", WatchDuration.text(minutes: summary.totals.sleepMinutes, locale: store.locale)), systemImage: "moon.fill")
                }.font(.caption).fixedSize(horizontal: false, vertical: true)
              }
            }
            Section {
              if let feed = store.activeFeed {
                ActiveMilkActions(feed: feed, context: store.disk.context, now: timeline.date)
                  .id("\(store.disk.context?.bridgeId ?? ""):\(store.disk.context?.workspaceKey ?? ""):\(store.disk.context?.generation ?? 0):\(feed.id)")
              } else {
                NavigationLink(value: WatchRoute.milk) { WatchCareLabel(title: store.text("action.milk"), kind: .feed) }
              }
              NavigationLink(value: WatchRoute.nappy) { WatchCareLabel(title: store.text("action.nappy"), kind: .nappy) }
              Button {
                store.toggleSleep()
              } label: {
                VStack(alignment: .leading) {
                  Label(store.activeSleep == nil ? store.text("action.asleep") : store.text("action.awake"), systemImage: "moon.fill")
                  if let sleep = store.activeSleep { elapsed(sleep, now: timeline.date) }
                }
              }.disabled(store.activeSleep?.canControl == false)
              if store.activeFeed?.canControl == false || store.activeSleep?.canControl == false {
                Text(store.text("timer.manage_on_iphone"))
                  .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
              }
              if !store.recordingEnabled {
                Text(store.text("sync.recording_paused"))
                  .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
              }
            }.disabled(!store.ready || !store.recordingEnabled)
          } else {
            Section {
              Label(store.text("setup.open_iphone.title"), systemImage: "iphone")
              Text(store.text("setup.open_iphone.body"))
                .font(.caption).foregroundStyle(.secondary)
              Button(store.text("action.try_again")) { store.reconnect() }
            }
          }
          if let notice = store.notice {
            Section {
              Text(notice).font(.caption).fixedSize(horizontal: false, vertical: true)
              Button(store.text("action.dismiss")) { store.notice = nil }
            }
          }
          Section {
            NavigationLink(value: WatchRoute.status) {
              Label(store.pendingCount > 0 ? store.text("sync.pending.short", Int64(store.pendingCount)) : store.text("sync.status"), systemImage: "arrow.triangle.2.circlepath")
            }
            NavigationLink(value: WatchRoute.notifications) {
              Label(store.text("notifications.title"), systemImage: "bell")
            }
          }
        }
      }
      .navigationTitle(store.text("app.name"))
      .navigationDestination(for: WatchRoute.self) { route in
        switch route {
        case .milk: MilkEntryView()
        case .nappy: NappyEntryView()
        case .finishMilk: FinishMilkView()
        case .status: SyncStatusView()
        case .notifications: NotificationsView()
        }
      }
    }
  }
  private func elapsed(_ entry: WatchEntry, now: Date) -> some View {
    Text(WatchDuration.text(minutes: now.timeIntervalSince(entry.startedAt) / 60, locale: store.locale))
      .font(.caption).foregroundStyle(.secondary)
  }
}

private struct ActiveMilkActions: View {
  @EnvironmentObject private var store: WatchStore
  let feed: WatchEntry
  let context: WatchContext?
  let now: Date
  @State private var saving = false

  var body: some View {
    Button {
      guard !saving else { return }
      saving = true
      if !store.finishFeed(feed, stoppedAt: Date(),
                           amount: feed.isBottle ? Double(store.disk.initialMilkAmount(for: feed)) : nil,
                           expectedContext: context) {
        saving = false
      }
    } label: {
      VStack(spacing: 4) {
        WatchCareLabel(title: store.text("milk.finish_save"), kind: .feed)
        Text(WatchDuration.text(minutes: now.timeIntervalSince(feed.startedAt) / 60, locale: store.locale))
          .font(.caption)
        if feed.isBottle {
          Text("\(store.disk.initialMilkAmount(for: feed).formatted(.number.locale(store.locale))) mL")
            .font(.caption).monospacedDigit()
        }
      }
      .frame(maxWidth: .infinity, minHeight: 44)
      .multilineTextAlignment(.center)
      .fixedSize(horizontal: false, vertical: true)
    }
    .buttonStyle(.borderedProminent)
    .accessibilityIdentifier("watch-feed-finish")
    .disabled(!store.ready || feed.canControl == false || saving)
    if feed.isBottle {
      NavigationLink(value: WatchRoute.finishMilk) {
        Text(store.text("milk.adjust_amount"))
          .frame(minHeight: 44).fixedSize(horizontal: false, vertical: true)
      }.disabled(feed.canControl == false || saving)
    }
    FeedDiscardButton(feed: feed, context: context)
      .disabled(saving)
  }
}

private struct FeedDiscardButton: View {
  private struct Target {
    let feed: WatchEntry
    let context: WatchContext?
  }
  @EnvironmentObject private var store: WatchStore
  @Environment(\.dismiss) private var dismiss
  let feed: WatchEntry
  let context: WatchContext?
  @State private var target: Target?
  @State private var saving = false

  var body: some View {
    if store.canDiscardFeed(feed) {
      Button(role: .destructive) { target = Target(feed: feed, context: context) } label: {
        Text(store.text("milk.discard"))
          .frame(maxWidth: .infinity, minHeight: 44)
          .multilineTextAlignment(.center)
          .fixedSize(horizontal: false, vertical: true)
      }
      .accessibilityIdentifier("watch-feed-discard")
      .disabled(!store.ready || !store.recordingEnabled || saving)
      .alert(store.text("milk.discard_title"), isPresented: Binding(
        get: { target != nil }, set: { if !$0 { target = nil } }
      ), presenting: target) { selected in
        Button(store.text("milk.discard"), role: .destructive) {
          guard !saving else { return }
          saving = true
          if store.discardFeed(selected.feed, expectedContext: selected.context) { dismiss() }
          else { saving = false }
        }
        Button(store.text("action.cancel"), role: .cancel) { }
      } message: { _ in
        Text(store.text("milk.discard_message"))
      }
    }
  }
}

private struct PhoneUpdateLabel: View {
  @EnvironmentObject private var store: WatchStore
  let date: Date
  var body: some View {
    // A fixed wall-clock time, not SwiftUI's live relative counter. Phone
    // heartbeats may refresh the snapshot but cannot reset a seconds timer.
    Text(store.text("summary.phone_updated", date.formatted(
      .dateTime.locale(store.locale).month(.twoDigits).day(.twoDigits).hour().minute())))
      .font(.caption).foregroundStyle(.secondary)
      .fixedSize(horizontal: false, vertical: true)
  }
}

private struct MilkEntryView: View {
  @EnvironmentObject private var store: WatchStore
  @Environment(\.dismiss) private var dismiss
  @State private var kind = "formula"
  @State private var amount = 120
  @State private var saving = false
  private var bottle: Bool { ["formula", "expressed"].contains(kind) }
  var body: some View {
    List {
      Picker(store.text("milk.type"), selection: $kind) {
        Text(store.text("milk.formula")).tag("formula")
        Text(store.text("milk.expressed")).tag("expressed")
        Text(store.text("milk.breast_left")).tag("breast-left")
        Text(store.text("milk.breast_right")).tag("breast-right")
        Text(store.text("milk.breast_both")).tag("breast-both")
      }
      if bottle {
        MilkAmountPicker(amount: $amount, title: store.text("milk.amount"))
        milkAction("milk.save", running: false)
        milkAction("milk.start_timer", running: true)
      } else {
        milkAction("milk.start_timer", running: true)
      }
      if let notice = store.notice { Text(notice).font(.caption) }
    }
    .disabled(!store.ready || saving)
    .navigationTitle(store.text("action.milk"))
  }

  private func milkAction(_ key: String, running: Bool) -> some View {
    Button {
      save(running: running)
    } label: {
      Text(store.text(key))
        .frame(maxWidth: .infinity)
        .multilineTextAlignment(.center)
        .fixedSize(horizontal: false, vertical: true)
    }
    .buttonStyle(.borderedProminent)
  }

  private func save(running: Bool) {
    guard !saving else { return }
    saving = true
    if store.recordFeed(kind: kind, amount: bottle ? Double(amount) : nil, running: running) { dismiss() }
    else { saving = false }
  }
}

private struct MilkAmountPicker: View {
  @EnvironmentObject private var store: WatchStore
  @Binding var amount: Int
  let title: String
  @State private var crownTick = 0
  @FocusState private var amountFocused: Bool

  private var crownBinding: Binding<Int> {
    Binding(
      get: { crownTick },
      set: { nextTick in
        let requestedSteps = nextTick - crownTick
        guard requestedSteps != 0 else { return }
        let nextAmount = WatchMilkAmountChoices.adjusted(amount, bySteps: requestedSteps)
        // Keep the Crown at the endpoint when the value is clamped, so turning
        // back changes the amount immediately rather than crossing dead ticks.
        let appliedSteps = (abs(nextAmount - amount) + 4) / 5
        crownTick += requestedSteps.signum() * appliedSteps
        amount = nextAmount
      }
    )
  }

  var body: some View {
    Section {
      HStack(spacing: 4) {
        amountButton(increasing: false, symbol: "minus", label: store.text("milk.decrease"))
        Text(amount.formatted(.number.locale(store.locale)))
          .font(.title3.weight(.semibold)).monospacedDigit()
          .frame(maxWidth: .infinity, minHeight: 44)
          .lineLimit(1).minimumScaleFactor(0.75)
          .accessibilityLabel(title)
          .accessibilityValue("\(amount) mL")
          .accessibilityHint(store.text("crown.hint"))
          .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: adjust(increasing: true)
            case .decrement: adjust(increasing: false)
            @unknown default: break
            }
          }
          .focusable()
          .focused($amountFocused)
          .digitalCrownRotation(detent: crownBinding, from: -4_000, through: 4_000, by: 1,
                                sensitivity: .medium, isContinuous: false)
        amountButton(increasing: true, symbol: "plus", label: store.text("milk.increase"))
      }
      .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0))
      .defaultFocus($amountFocused, true)
    } header: {
      Text(title)
    }
  }

  private func adjust(increasing: Bool) {
    amount = WatchMilkAmountChoices.adjusted(amount, increasing: increasing)
  }

  private func amountButton(increasing: Bool, symbol: String, label: String) -> some View {
    Button {
      adjust(increasing: increasing)
      amountFocused = true
    } label: {
      Image(systemName: symbol)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
    }
    .buttonStyle(.bordered)
    .frame(width: 44, height: 44)
    .disabled(increasing ? amount >= 2_000 : amount <= 0)
    .accessibilityLabel(label)
  }
}

private struct FinishMilkView: View {
  @EnvironmentObject private var store: WatchStore
  var body: some View {
    Group {
      if let feed = store.activeFeed {
        FinishMilkForm(feed: feed, context: store.disk.context, initialAmount: store.disk.initialMilkAmount(for: feed))
          .id("\(store.disk.context?.bridgeId ?? ""):\(store.disk.context?.workspaceKey ?? ""):\(store.disk.context?.generation ?? 0):\(feed.id)")
      } else {
        Text(store.text("milk.none_running"))
      }
    }.navigationTitle(store.text("action.finish_milk"))
  }
}

private struct FinishMilkForm: View {
  @EnvironmentObject private var store: WatchStore
  @Environment(\.dismiss) private var dismiss
  let feed: WatchEntry
  let context: WatchContext?
  @State private var amount: Int
  @State private var saving = false

  init(feed: WatchEntry, context: WatchContext?, initialAmount: Int) {
    self.feed = feed
    self.context = context
    // Intentionally seed this editing draft once; new workspace/timer gets a new view identity.
    _amount = State(initialValue: initialAmount)
  }

  var body: some View {
    List {
      if feed.isBottle {
        MilkAmountPicker(amount: $amount, title: store.text("milk.consumed"))
      }
      Button(store.text("milk.finish_save")) {
        guard !saving else { return }
        saving = true
        if store.finishFeed(feed, stoppedAt: Date(), amount: feed.isBottle ? Double(amount) : nil, expectedContext: context) { dismiss() }
        else { saving = false }
      }.buttonStyle(.borderedProminent).disabled(!store.ready || feed.canControl == false || saving)
      Text(store.text("milk.end_time_note"))
        .font(.caption).foregroundStyle(.secondary)
      FeedDiscardButton(feed: feed, context: context).disabled(saving)
      if let notice = store.notice { Text(notice).font(.caption) }
    }
  }
}

private struct NappyEntryView: View {
  @EnvironmentObject private var store: WatchStore
  @Environment(\.dismiss) private var dismiss
  @State private var saving = false
  var body: some View {
    List {
      nappy("wet", "nappy.wet", "drop")
      nappy("dirty", "nappy.dirty", "circle.fill")
      nappy("mixed", "nappy.mixed", "drop.circle")
      if let notice = store.notice { Text(notice).font(.caption) }
    }.navigationTitle(store.text("action.nappy")).disabled(!store.ready || saving)
  }
  private func nappy(_ kind: String, _ key: String, _ symbol: String) -> some View {
    Button {
      guard !saving else { return }
      saving = true
      if store.recordNappy(kind) { dismiss() } else { saving = false }
    } label: { Label(store.text(key), systemImage: symbol).frame(minHeight: 44) }
  }
}

private struct SyncStatusView: View {
  @EnvironmentObject private var store: WatchStore
  var body: some View {
    List {
      if let context = store.disk.context, let publishedAt = context.publishedAt,
         let updated = WatchClock.date(publishedAt) {
        Section { PhoneUpdateLabel(date: updated) }
      }
      Section {
        Text(store.plural("sync.records_waiting", count: store.pendingCount))
        if let summary = store.disk.summary(at: Date()) {
          if summary.includesLocalChanges {
            Text(store.text("summary.includes_watch_pending"))
              .font(.caption).foregroundStyle(.secondary)
          }
          if summary.needsPhoneUpdate {
            Text(store.text("summary.iphone_pending"))
              .font(.caption).foregroundStyle(.secondary)
          }
        }
        if store.pendingCount > 0 {
          Text(store.text("sync.pending.detail"))
            .font(.caption).foregroundStyle(.secondary)
        }
        if store.rejectedCount > 0 {
          Text(store.text("sync.attention"))
        }
        Button(store.text("sync.retry")) { store.reconnect() }
      }
      if !store.rejectedItems.isEmpty {
        Section(store.text("sync.not_applied")) {
          ForEach(store.rejectedItems) { item in
            if item.receipt?.conflict != nil {
              WatchConflictView(item: item)
            } else {
              VStack(alignment: .leading) {
                if let date = WatchClock.date(item.command.createdAt) { Text(date, style: .time).font(.caption) }
                Text(store.rejectionMessage(item.receipt?.error)).font(.caption)
                Button(store.text("action.dismiss")) { store.dismissNotice(item) }
                  .buttonStyle(.bordered).frame(minHeight: 44)
              }.fixedSize(horizontal: false, vertical: true)
            }
          }
        }
      }
    }.navigationTitle(store.text("sync.status"))
  }
}

private struct WatchConflictView: View {
  @EnvironmentObject private var store: WatchStore
  let item: WatchOutboxItem

  var body: some View {
    if let conflict = item.receipt?.conflict {
      let pending = store.conflictResolutionPending(item)
      VStack(alignment: .leading, spacing: 8) {
        Text(store.text("sync.conflict.title"))
          .font(.headline).accessibilityAddTraits(.isHeader)
        Text(store.text("sync.conflict.changed_by", conflict.currentEditedBy))
          .font(.caption).foregroundStyle(.secondary)
        version(store.text("sync.conflict.current"), entry: conflict.currentEntry)
        version(store.text("sync.conflict.mine"), entry: conflict.proposedEntry)
        if pending {
          HStack {
            ProgressView()
            Text(store.text("sync.conflict.pending")).font(.caption)
          }
        }
        Button(store.text("sync.conflict.keep")) {
          store.resolveConflict(item, replace: false)
        }
        .buttonStyle(.bordered)
        .frame(minHeight: 44)
        .disabled(pending)
        if conflict.canReplace {
          Button(role: .destructive) {
            store.resolveConflict(item, replace: true)
          } label: {
            Text(store.text("sync.conflict.replace"))
              .multilineTextAlignment(.center)
          }
          .buttonStyle(.borderedProminent)
          .frame(minHeight: 44)
          .disabled(pending)
        }
      }
      .fixedSize(horizontal: false, vertical: true)
    }
  }

  private func version(_ title: String, entry: WatchEntry) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(title).font(.caption).fontWeight(.semibold)
      Text(store.conflictSummary(entry))
        .font(.caption2).foregroundStyle(.secondary)
    }
    .accessibilityElement(children: .combine)
  }
}

private struct NotificationsView: View {
  @EnvironmentObject private var store: WatchStore
  var body: some View {
    List {
      Section(store.text("notifications.care.title")) {
        Text(store.text("notifications.care.body"))
          .font(.caption).fixedSize(horizontal: false, vertical: true)
      }
      Section(store.text("notifications.delivery.title")) {
        Text(store.text("notifications.delivery.body"))
          .font(.caption).fixedSize(horizontal: false, vertical: true)
      }
    }.navigationTitle(store.text("notifications.title"))
  }
}
