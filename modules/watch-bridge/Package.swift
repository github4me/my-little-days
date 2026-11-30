// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "LittleDaysWidgetModel",
  platforms: [.macOS(.v13)],
  products: [.library(name: "LittleDaysWidgetModel", targets: ["LittleDaysWidgetModel"])],
  targets: [
    .target(name: "LittleDaysWidgetModel", path: "ios",
      exclude: ["LittleDaysWatchBridge.swift", "TodayWidgetPublisher.swift", "LittleDaysWatchBridge.podspec",
        "SleepLiveActivity.swift", "SleepActivityAttributes.swift"],
      sources: ["TodayWidgetSnapshot.swift", "WatchReceiptPolicy.swift", "SleepControlStore.swift", "SleepControlProjection.swift",
        "SleepActivityModel.swift"]),
    .testTarget(name: "LittleDaysWidgetModelTests", dependencies: ["LittleDaysWidgetModel"], path: "Tests")
  ]
)
