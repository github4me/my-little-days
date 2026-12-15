import ExpoModulesCore
import UIKit

// The icon sets are added by plugins/with-seasonal-icons.js. Anything else is
// refused here so a bad value can never reach UIKit.
private let bundledIcons: Set<String> = ["AppIconChristmas", "AppIconNewYear", "AppIconLunar"]

public final class SeasonalIconModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LittleDaysSeasonalIcon")

    AsyncFunction("current") { (promise: Promise) in
      DispatchQueue.main.async {
        promise.resolve(UIApplication.shared.alternateIconName)
      }
    }

    // Resolves true once the icon is the one asked for (nil is the normal icon).
    // iOS itself tells the person that the icon changed; that cannot be hidden.
    AsyncFunction("set") { (name: String?, promise: Promise) in
      if let name, !bundledIcons.contains(name) {
        promise.reject("ERR_SEASONAL_ICON_UNKNOWN", "This icon is not in the app.")
        return
      }
      DispatchQueue.main.async {
        let app = UIApplication.shared
        guard app.supportsAlternateIcons else { promise.resolve(false); return }
        if app.alternateIconName == name { promise.resolve(true); return }
        app.setAlternateIconName(name) { error in
          if let error {
            promise.reject("ERR_SEASONAL_ICON", error.localizedDescription)
          } else {
            promise.resolve(true)
          }
        }
      }
    }
  }
}
