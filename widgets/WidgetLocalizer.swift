import Foundation

// Shared with the sleep Live Activity, which follows the same app language.
struct WidgetLocalizer {
  let locale: Locale
  private let selected: Bundle
  private let english: Bundle?

  init(identifier: String, container: Bundle = .main) {
    let identifier = TodayWidgetSnapshot.canonicalLocale(identifier) ?? "en"
    locale = Locale(identifier: identifier)
    english = container.path(forResource: "en", ofType: "lproj").flatMap(Bundle.init(path:))
    selected = container.path(forResource: identifier, ofType: "lproj")
      .flatMap(Bundle.init(path:)) ?? english ?? container
  }

  func text(_ key: String, _ arguments: CVarArg...) -> String {
    let fallback = english?.localizedString(forKey: key, value: key, table: nil) ?? key
    let format = selected.localizedString(forKey: key, value: fallback, table: nil)
    return arguments.isEmpty ? format : String(format: format, locale: locale, arguments: arguments)
  }
}
