const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const xcode = require("xcode");
const plist = require("plist");
const widget = require("../with-today-widget");
const watch = require("../with-watch-companion");
const root = path.resolve(__dirname, "../..");
const config = JSON.parse(
  fs.readFileSync(path.join(root, "app.json"), "utf8"),
).expo;
const options = widget.widgetOptions(config);
function temporary(t) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "little-days-widget-tests-"),
  );
  t.after(() => {
    assert.equal(path.dirname(directory), os.tmpdir());
    assert.ok(path.basename(directory).startsWith("little-days-widget-tests-"));
    fs.rmSync(directory, { recursive: true, force: true });
  });
  return directory;
}
function findProject(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const found = findProject(full);
      if (found) return found;
    } else if (entry.name === "project.pbxproj") return full;
  }
}
test("sleep control uses the same system moon as every other sleep surface", () => {
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const control = read("widgets/SleepControl.swift");
  // One glyph family for sleep: plain moon while awake, moon with Zzz while
  // asleep. The system tints the on state; no custom artwork is bundled.
  assert.match(
    control,
    /Image\(systemName: sleeping \? "moon\.zzz\.fill" : "moon\.fill"\)/,
  );
  assert.doesNotMatch(control, /Image\("Baby/);
  assert.match(control, /\.tint\(\.blue\)/);
  assert.match(
    read("widgets/TodayWidget.swift"),
    /Image\(systemName: "moon\.fill"\)/,
  );
  assert.match(read("widgets/SleepActivityWidget.swift"), /"moon\.zzz\.fill"/);
  assert.match(
    read("watch/WatchApp/LittleDaysWatchApp.swift"),
    /systemImage: "moon\.fill"/,
  );
  assert.doesNotMatch(read("plugins/with-today-widget.js"), /cpSync/);
});
test("widget declares one extension, preserves Watch and adds the same phone App Group", () => {
  const current = structuredClone(config);
  current.ios.entitlements = { "aps-environment": "production" };
  watch.declareCredentials(current, watch.watchOptions(config));
  widget.declareWidget(current, options);
  widget.declareWidget(current, options);
  assert.equal(current.extra.eas.projectId, config.extra.eas.projectId);
  assert.equal(
    current.extra.eas.build.experimental.ios.appExtensions.length,
    2,
  );
  assert.deepEqual(
    current.ios.entitlements["com.apple.security.application-groups"],
    [options.appGroup],
  );
  assert.equal(current.ios.entitlements["aps-environment"], "production");
  assert.equal(
    current.ios.infoPlist.LittleDaysWidgetAppGroup,
    options.appGroup,
  );
  // Live Activities are local only: declared for the phone app, with no
  // additional entitlement or push configuration.
  assert.equal(current.ios.infoPlist.NSSupportsLiveActivities, true);
  assert.equal(current.ios.entitlements["aps-environment"], "production");
  assert.throws(
    () =>
      widget.declareWidget(current, { ...options, bundleIdentifier: "wrong" }),
    /conflict/,
  );
});
test("widget source, metadata and localized gallery copy are generated deterministically", (t) => {
  const directory = temporary(t);
  const destination = widget.copyWidgetFiles(root, directory, options);
  const info = plist.parse(
    fs.readFileSync(path.join(destination, "Info.plist"), "utf8"),
  );
  assert.equal(
    info.NSExtension.NSExtensionPointIdentifier,
    "com.apple.widgetkit-extension",
  );
  assert.equal(info.LittleDaysWidgetAppGroup, options.appGroup);
  assert.equal(info.CFBundleVersion, "$(CURRENT_PROJECT_VERSION)");
  assert.deepEqual(info.CFBundleLocalizations, widget.LOCALES);
  const widgetSource = fs.readFileSync(
    path.join(destination, "TodayWidget.swift"),
    "utf8",
  );
  assert.match(widgetSource, /private struct CareMetricIcon/);
  assert.match(widgetSource, /symbol: \.feed/);
  assert.match(widgetSource, /symbol: \.nappy/);
  assert.doesNotMatch(widgetSource, /symbol: "drop\.fill"/);
  assert.doesNotMatch(widgetSource, /symbol: "square\.stack"/);
  assert.deepEqual(
    plist.parse(
      fs.readFileSync(
        path.join(destination, "LittleDaysTodayWidget.entitlements"),
        "utf8",
      ),
    ),
    {
      "com.apple.security.application-groups": [options.appGroup],
    },
  );
  assert.equal(
    fs.readFileSync(
      path.join(destination, "TodayWidgetSnapshot.swift"),
      "utf8",
    ),
    fs.readFileSync(
      path.join(root, "modules/watch-bridge/ios/TodayWidgetSnapshot.swift"),
      "utf8",
    ),
  );
  for (const source of [
    "SleepControl.swift",
    "SleepControlStore.swift",
    "SleepControlProjection.swift",
    "WidgetLocalizer.swift",
    "SleepActivityWidget.swift",
    "SleepActivityModel.swift",
    "SleepActivityAttributes.swift",
    "SleepActivityIntent.swift",
    "SleepActivityIntentExtension.swift",
  ])
    assert.ok(fs.statSync(path.join(destination, source)).size > 0);
  assert.equal(
    fs.readdirSync(destination).filter((name) => name.endsWith(".swift"))
      .length,
    widget.WIDGET_SOURCES.length,
  );
  // The phone app gets its own copy of the Stop intent, byte for byte, and
  // the host that reaches the bridge. The widget never gets the phone host.
  const app = widget.copyAppFiles(root, directory, "HelloWorld");
  assert.equal(
    fs.readFileSync(
      path.join(app, "LittleDaysSleepActivityIntent.swift"),
      "utf8",
    ),
    fs.readFileSync(
      path.join(destination, "SleepActivityIntent.swift"),
      "utf8",
    ),
  );
  assert.match(
    fs.readFileSync(
      path.join(app, "LittleDaysSleepActivityHost.swift"),
      "utf8",
    ),
    /^internal import LittleDaysWatchBridge$/m,
  );
  assert.ok(
    !fs.existsSync(path.join(destination, "LittleDaysSleepActivityHost.swift")),
  );
  assert.doesNotMatch(
    fs.readFileSync(
      path.join(destination, "SleepActivityIntentExtension.swift"),
      "utf8",
    ),
    /import LittleDaysWatchBridge/,
  );
  assert.ok(
    !fs.existsSync(path.join(destination, "SleepControlAssets.xcassets")),
  );
  for (const locale of widget.LOCALES)
    assert.ok(
      fs.statSync(path.join(destination, `${locale}.lproj/Localizable.strings`))
        .size > 0,
    );
});
test("real Expo project embeds phone, Watch and widget once with independent source phases", (t) => {
  const directory = temporary(t);
  execFileSync("tar", [
    "-xzf",
    path.join(root, "node_modules/expo/template.tgz"),
    "-C",
    directory,
  ]);
  const filename = findProject(directory);
  const project = xcode.project(filename).parseSync();
  watch.ensureWatchTarget(project, watch.watchOptions(config));
  widget.ensureWidgetTarget(project, options);
  const first = project.writeSync();
  widget.ensureWidgetTarget(project, options);
  watch.ensureWatchTarget(project, watch.watchOptions(config));
  assert.equal(project.writeSync(), first, "Repeated generation is idempotent");
  fs.writeFileSync(filename, first);
  const objects = xcode.project(filename).parseSync().hash.project.objects;
  const targets = Object.entries(objects.PBXNativeTarget).filter(
    ([, value]) => value?.isa,
  );
  assert.equal(targets.length, 3);
  const [id, target] = targets.find(
    ([, value]) =>
      String(value.name).replaceAll('"', "") === "LittleDaysTodayWidget",
  );
  assert.equal(
    String(target.productType).replaceAll('"', ""),
    "com.apple.product-type.app-extension",
  );
  const sources =
    objects.PBXSourcesBuildPhase[
      target.buildPhases.find((p) => p.comment === "Sources").value
    ];
  assert.equal(sources.files.length, widget.WIDGET_SOURCES.length);
  assert.equal(widget.WIDGET_SOURCES.length, 11);
  // The phone target compiles the Stop intent and its host exactly once; the
  // widget and Watch targets never compile the phone host.
  const [phoneId, phone] = targets.find(
    ([, value]) =>
      String(value.productType).replaceAll('"', "") ===
        "com.apple.product-type.application" &&
      String(value.name).replaceAll('"', "") !== "LittleDaysWatch",
  );
  assert.notEqual(phoneId, id);
  const names = (native) =>
    objects.PBXSourcesBuildPhase[
      native.buildPhases.find((p) => p.comment === "Sources").value
    ].files.map((file) => file.comment);
  for (const [, name] of widget.APP_SOURCES) {
    assert.equal(
      names(phone).filter((comment) => comment === `${name} in Sources`).length,
      1,
    );
    for (const [, other] of targets.filter(([key]) => key !== phoneId))
      assert.ok(!names(other).includes(`${name} in Sources`));
    const refs = Object.values(objects.PBXFileReference).filter(
      (value) => value?.isa && String(value.name).replaceAll('"', "") === name,
    );
    assert.equal(refs.length, 1);
    assert.equal(
      String(refs[0].path).replaceAll('"', ""),
      `${String(phone.name).replaceAll('"', "")}/${name}`,
    );
  }
  assert.ok(!names(phone).includes("SleepActivityIntent.swift in Sources"));
  const resources =
    objects.PBXResourcesBuildPhase[
      target.buildPhases.find((p) => p.comment === "Resources").value
    ];
  assert.equal(resources.files.length, 1);
  assert.equal(
    objects.PBXVariantGroup[
      objects.PBXBuildFile[
        resources.files.find((file) =>
          file.comment.includes("Localizable.strings"),
        ).value
      ].fileRef
    ].children.length,
    widget.LOCALES.length,
  );
  const generated = xcode.project(filename).parseSync();
  for (const locale of widget.LOCALES)
    assert.ok(
      generated.getFirstProject().firstProject.knownRegions.includes(locale),
    );
  for (const ref of objects.XCConfigurationList[target.buildConfigurationList]
    .buildConfigurations) {
    const settings = objects.XCBuildConfiguration[ref.value].buildSettings;
    assert.equal(settings.IPHONEOS_DEPLOYMENT_TARGET, "16.4");
    assert.equal(settings.PRODUCT_BUNDLE_IDENTIFIER, options.bundleIdentifier);
    assert.equal(
      String(settings.CURRENT_PROJECT_VERSION),
      config.ios.buildNumber,
    );
    assert.equal(settings.APPLICATION_EXTENSION_API_ONLY, "YES");
  }
  assert.ok(
    Object.values(objects.PBXTargetDependency).some(
      (value) => value?.target === id,
    ),
  );
  const embeds = Object.values(objects.PBXCopyFilesBuildPhase).filter((value) =>
    value?.files?.some(
      (file) =>
        objects.PBXBuildFile[file.value]?.fileRef === target.productReference,
    ),
  );
  assert.equal(embeds.length, 1);
  assert.equal(embeds[0].dstSubfolderSpec, 13);
});
test("widget never reads network data, receives only aggregates and clears on the serialized access boundary", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const model = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/TodayWidgetSnapshot.swift"),
    "utf8",
  );
  const publisher = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/TodayWidgetPublisher.swift"),
    "utf8",
  );
  const bridge = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/LittleDaysWatchBridge.swift"),
    "utf8",
  );
  assert.doesNotMatch(
    view + model + publisher,
    /URLSession|accessToken|refreshToken|profile\[|entries\[/,
  );
  assert.match(view, /widgetURL\(URL\(string: "mylittledays:\/\/today"\)\)/);
  assert.match(publisher, /isExcludedFromBackup = true/);
  assert.match(publisher, /options: \[\.atomic, \.noFileProtection\]/);
  assert.match(
    bridge,
    /try save\(value\)\s+do \{ try SleepControlStore.shared\(\).suspend\(\) \}[\s\S]*?do \{ try TodayWidgetPublisher.clear\(\)/,
  );
  assert.match(
    bridge,
    /try save\(value\)\s+try SleepControlStore.shared\(\).publish\(widgetContext\)[\s\S]*?do \{ try TodayWidgetPublisher.publish\(widgetContext\)/,
  );
  assert.match(bridge, /let phone = context\.removeValue\(forKey: "phone"\)/);
  assert.match(bridge, /widgetContext = phone as\? \[String: Any\] \?\? \[:\]/);
  assert.match(model, /day == Self.dayKey/);
  assert.match(model, /date < expiresAt/);
  assert.match(model, /timeZone == calendar.timeZone.identifier/);
  assert.match(model, /var locale: String\?/);
  assert.match(model, /var formattingLocale: String\?/);
  assert.match(model, /resolvedLocale == other.resolvedLocale/);
  assert.match(
    model,
    /resolvedFormattingLocale == other.resolvedFormattingLocale/,
  );
  assert.match(publisher, /context\["locale"\]/);
  assert.match(publisher, /context\["formattingLocale"\]/);
  assert.match(publisher, /context\["widgetLastFeedAt"\]/);
  assert.match(bridge, /context\.removeValue\(forKey: "widgetLastFeedAt"\)/);
  for (const key of [
    "widgetLastSleepEndedAt",
    "widgetSleepStartedAt",
    "widgetSleepTotalAnchor",
  ]) {
    assert.ok(publisher.includes(`context["${key}"]`));
    assert.ok(bridge.includes(`context.removeValue(forKey: "${key}")`));
  }
  assert.match(
    view,
    /snapshot\?\.timelineDates\(from: now, liveText: liveText\)/,
  );
  assert.match(view, /elapsedFeedMinutes\(at: entry\.date\)/);
  assert.match(view, /LocalizedStringKey\("widget.gallery.name"\)/);
  assert.doesNotMatch(view, /\?\s*"今日"\s*:\s*"Today"/);
});

test("widget body keys are present in every locale while gallery metadata stays system-localized", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const keys = new Set(
    [...view.matchAll(/(?:text|LocalizedStringKey)\("(widget\.[a-z0-9_.]+)"/g)]
      .map((match) => match[1])
      .concat([
        "widget.awake",
        "widget.asleep",
        "widget.asleep_for",
        "widget.since_sleep",
        "widget.lock.awake",
        "widget.lock.asleep",
      ]),
  );
  for (const locale of widget.LOCALES) {
    const resource = fs.readFileSync(
      path.join(root, `widgets/${locale}.lproj/Localizable.strings`),
      "utf8",
    );
    assert.match(
      resource,
      /^"widget\.since_feed"\s*=\s*"[^"\n]*%@[^"\n]*";/m,
      `${locale} elapsed feed must interpolate the formatted duration`,
    );
    for (const key of ["since_sleep", "asleep_for"]) {
      assert.match(
        resource,
        new RegExp(`^"widget\\.${key}"\\s*=\\s*"[^"\\n]*%@[^"\\n]*";`, "m"),
        `${locale} elapsed sleep must interpolate the formatted duration`,
      );
    }
    for (const key of keys)
      assert.match(
        resource,
        new RegExp(`^"${key.replaceAll(".", "\\.")}"\\s*=`, "m"),
      );
  }
  assert.match(view, /\.environment\(\\.locale, entry.locale\)/);
  assert.match(view, /configurationDisplayName\(LocalizedStringKey/);
});

test("Home widget shows feed and sleep elapsed with Lock Screen icons", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const home = view.slice(
    view.indexOf("private var homeContent"),
    view.indexOf("struct LockScreenCareWidgetView"),
  );
  assert.match(home, /elapsedSummary\(snapshot\)/);
  assert.match(
    home,
    /private func lastSleep[\s\S]*?elapsedSleepMinutes\(at: entry.date\)/,
  );
  assert.match(home, /strings\.text\("widget.no_sleep"\)/);
  assert.match(
    home,
    /snapshot.isSleeping\(at: entry.date\)\s*\? "widget.asleep" : "widget.awake"/,
  );
  const footer = home.slice(
    home.indexOf("@ViewBuilder private func elapsedSummary"),
    home.indexOf("private func sleep("),
  );
  assert.match(footer, /family == \.systemMedium/);
  assert.match(footer, /ViewThatFits\(in: \.horizontal\)/);
  assert.match(
    footer,
    /WidgetElapsedValue\(symbol: \.feed, minutes: snapshot.elapsedFeedMinutes\(at: entry.date\),\s*anchor: snapshot.lastFeedAt, until: snapshot.expiresAt,\s*locale: entry.locale, accessibilityLabel: lastFeed\(snapshot\)\)/,
  );
  assert.match(
    footer,
    /WidgetElapsedValue\(symbol: \.sleep, minutes: snapshot.elapsedSleepMinutes\(at: entry.date\),\s*anchor: snapshot.isSleeping\(at: entry.date\) \? snapshot.sleepStartedAt : snapshot.lastSleepEndedAt,\s*until: snapshot.expiresAt, locale: entry.locale, accessibilityLabel: lastSleep\(snapshot\)\)/,
  );
  assert.match(
    footer,
    /HStack[\s\S]*?feed.fixedSize\(\)[\s\S]*?sleep.fixedSize\(\)/,
  );
  assert.match(footer, /VStack[\s\S]*?feed\s+sleep/);
  const elapsedValue = home.slice(
    home.indexOf("private struct WidgetElapsedValue"),
  );
  assert.match(elapsedValue, /CareMetricIcon\(kind: symbol\)/);
  assert.match(
    elapsedValue,
    /WidgetElapsedDuration\(anchor: anchor, minutes: minutes, until: until, locale: locale\)/,
  );
  assert.match(elapsedValue, /accessibilityLabel\(accessibilityLabel\)/);
  assert.match(
    elapsedValue,
    /accessibilityValue\(elapsedText\(anchor: anchor, minutes: minutes/,
  );
});

test("All widget families explicitly disable privacy redaction", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  assert.match(
    view,
    /supportedFamilies\(\[\.systemSmall, \.systemMedium, \.accessoryRectangular\]\)/,
  );
  assert.match(view, /family == \.accessoryRectangular/);
  const shared = view.slice(
    view.indexOf("struct TodayWidgetView"),
    view.indexOf("private var homeContent"),
  );
  assert.match(
    shared,
    /Group \{[\s\S]*LockScreenCareWidgetView\(entry: entry\)[\s\S]*homeContent/,
  );
  assert.match(shared, /\}\s*\.privacySensitive\(false\)\s*\.unredacted\(\)/);
  assert.doesNotMatch(view, /\.privacySensitive\((?:true)?\)/);
  assert.match(
    view,
    /snapshot\?\.elapsedTimelineDates\(from: now, liveText: liveText\)/,
  );
  const lock = view.slice(
    view.indexOf("struct LockScreenCareWidgetView"),
    view.indexOf("private struct WidgetSurface"),
  );
  assert.match(lock, /entry\.available/);
  assert.match(lock, /elapsedFeedMinutes\(at: entry.date\)/);
  assert.match(lock, /elapsedSleepMinutes\(at: entry.date\)/);
  assert.doesNotMatch(lock, /\.privacySensitive\(/);
  assert.doesNotMatch(lock, /\.unredacted\(/);
  const home = view.slice(
    view.indexOf("private var homeContent"),
    view.indexOf("struct LockScreenCareWidgetView"),
  );
  assert.doesNotMatch(home, /\.privacySensitive\(/);
  assert.doesNotMatch(home, /\.unredacted\(/);
  assert.match(lock, /valueSize: CGFloat = 28/);
  assert.match(lock, /labelSize: CGFloat = 16/);
  assert.match(lock, /unitSize: CGFloat = 16/);
  assert.match(lock, /weight: \.bold/);
  assert.match(lock, /compact: true/);
  assert.match(lock, /accessibilityLabel\(accessibilityTitle\)/);
  assert.match(lock, /locale: entry.locale, unitFont: \.caption, wide: true/);
  assert.match(lock, /widgetURL\(URL\(string: "mylittledays:\/\/today"\)\)/);
  assert.match(lock, /accessibilityValue/);
  assert.match(lock, /WidgetSurface\(accessory: true\)/);
});

test("Unredacted loading placeholders never display fabricated gallery totals", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const placeholder = view.slice(
    view.indexOf("func placeholder("),
    view.indexOf("func getSnapshot("),
  );
  assert.match(placeholder, /TodayEntry\(date: Date\(\), snapshot: nil\)/);
  assert.doesNotMatch(placeholder, /example\(|TodayWidgetSnapshot\(/);
  assert.match(view, /context\.isPreview \? example\(\) : TodayEntry/);
  assert.match(view, /if let snapshot = entry\.current/);
  assert.match(view, /if let snapshot = entry\.available/);
  assert.match(view, /strings\.text\("widget\.empty"\)/);
  assert.match(view, /strings\.text\("widget\.open_app"\)/);
});

test("Widget snapshot protection migrates existing files without changing protected Watch storage", () => {
  const publisher = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/TodayWidgetPublisher.swift"),
    "utf8",
  );
  const bridge = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/LittleDaysWatchBridge.swift"),
    "utf8",
  );
  assert.match(publisher, /private static var requiresStorageMigration = true/);
  assert.match(
    publisher,
    /if !requiresStorageMigration,\s*let previous = TodayWidgetSnapshot\.read\(\)/,
  );
  assert.match(publisher, /requiresStorageMigration = false\s*reload\(\)/);
  assert.match(
    publisher,
    /createDirectory[\s\S]*attributes: \[\.protectionKey: FileProtectionType\.none\]/,
  );
  assert.match(
    publisher,
    /setAttributes\(\[\.protectionKey: FileProtectionType\.none\],\s*ofItemAtPath: directory\.path\)/,
  );
  assert.match(publisher, /options: \[\.atomic, \.noFileProtection\]/);
  assert.doesNotMatch(
    publisher,
    /completeFileProtection|completeUntilFirstUserAuthentication/,
  );
  assert.match(publisher, /values\.isExcludedFromBackup = true/);
  assert.match(
    bridge,
    /options: \[\.atomic, \.completeFileProtectionUntilFirstUserAuthentication\]/,
  );
  assert.match(
    bridge,
    /try save\(value\)\s*do \{ try SleepControlStore.shared\(\).suspend\(\) \}[\s\S]*?do \{ try TodayWidgetPublisher\.clear\(\)/,
  );
});

test("Foreground repair is coalesced for fifteen minutes and backgrounding never reloads the widget", () => {
  const publisher = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/TodayWidgetPublisher.swift"),
    "utf8",
  );
  const bridge = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/LittleDaysWatchBridge.swift"),
    "utf8",
  );
  assert.ok(
    bridge.includes(
      "public func applicationDidBecomeActive(_ application: UIApplication) {\n    WatchBridgeTransport.shared.refreshWidgetAfterAppTransition()",
    ),
  );
  assert.doesNotMatch(bridge, /public func applicationDidEnterBackground/);
  assert.match(
    bridge,
    /queue\.async \{ TodayWidgetPublisher\.refreshAfterAppTransition\(\) \}/,
  );
  const refresh = publisher.slice(
    publisher.indexOf("static func refreshAfterAppTransition"),
    publisher.indexOf("static func clear"),
  );
  assert.match(refresh, /systemUptime/);
  assert.match(refresh, /uptime - lastReloadUptime < 900/);
  assert.match(
    refresh,
    /WidgetCenter\.shared\.reloadTimelines\(ofKind: TodayWidgetSnapshot\.kind\)/,
  );
  assert.doesNotMatch(
    refresh,
    /URLSession|publish\(|save\(|expiresAt|sendContext/,
  );
  const clear = publisher.slice(
    publisher.indexOf("static func clear"),
    publisher.indexOf("static func publish"),
  );
  assert.match(
    clear,
    /removeItem\(at: url\)\s*reload\(\)\s*\}\s*requiresStorageMigration = true/,
  );
  assert.doesNotMatch(clear, /lastReloadUptime|refreshAfterAppTransition/);
  const publish = publisher.slice(publisher.indexOf("static func publish"));
  assert.match(publish, /reload\(\)/);
  assert.doesNotMatch(publish, /lastReloadUptime|refreshAfterAppTransition/);
  assert.match(
    publish,
    /!snapshot.needsPublication\(replacing: previous, at: now\)/,
  );
});

test("Lock Screen rows use one font size", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const lock = view.slice(
    view.indexOf("struct LockScreenCareWidgetView"),
    view.indexOf("private struct WidgetSurface"),
  );
  const choices = lock.slice(0, lock.indexOf("private func elapsedRows"));
  const rows = lock.slice(
    lock.indexOf("private func elapsedRows"),
    lock.indexOf("private func elapsedRow("),
  );
  const row = lock.slice(lock.indexOf("private func elapsedRow("));
  assert.equal((lock.match(/ViewThatFits/g) || []).length, 1);
  assert.match(choices, /ViewThatFits \{/); // Both axes; AX text must fit height too.
  assert.equal(
    (choices.match(/elapsedRows\(snapshot, scale:/g) || []).length,
    6,
  );
  assert.equal(
    (rows.match(/scale: scale, fontWidth: fontWidth/g) || []).length,
    2,
  );
  for (const size of ["labelSize, 17", "unitSize, 17", "valueSize, 30"]) {
    assert.ok(
      row.includes(`min(${size}) * scale`),
      `${size} must use the shared scale`,
    );
  }
  assert.match(row, /max\(11, min\(labelSize, 17\) \* scale\)/);
  assert.match(row, /max\(11, min\(unitSize, 17\) \* scale\)/);
  assert.equal((row.match(/\.width\(fontWidth\)/g) || []).length, 3);
  assert.equal(
    (row.match(/fixedSize\(horizontal: true, vertical: true\)/g) || []).length,
    2,
  );
  assert.match(row, /alignment: \.trailing/);
  assert.doesNotMatch(lock, /minimumScaleFactor|layoutPriority|scaleEffect/);
  assert.match(row, /accessibilityLabel\(accessibilityTitle\)/);
  assert.match(row, /locale: entry.locale, unitFont: \.caption, wide: true/);
});

test("widget keeps milk, sleep and nappies in order with compact one-line values", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const smallStart = view.indexOf("if family == .systemSmall {");
  const mediumStart = view.indexOf("} else {", smallStart);
  const mediumEnd = view.indexOf("Spacer(minLength: 0)", mediumStart);
  assert.ok(
    smallStart >= 0 && mediumStart > smallStart && mediumEnd > mediumStart,
  );

  const small = view.slice(smallStart, mediumStart);
  const medium = view.slice(mediumStart, mediumEnd);
  for (const [source, call] of [
    [small, "compactMetric"],
    [medium, "metric"],
  ]) {
    const feed = source.indexOf(`${call}(strings.text("widget.milk")`);
    const sleep = source.indexOf(`${call}(strings.text("widget.sleep")`);
    const nappies = source.indexOf(`${call}(strings.text("widget.nappies")`);
    assert.ok(feed >= 0 && feed < sleep && sleep < nappies);
  }

  assert.doesNotMatch(view, /strings\.text\("widget\.recorded_sleep"\)/);
  assert.match(
    view,
    /HStack\(alignment: \.firstTextBaseline, spacing: 3\) \{[\s\S]*?durationText[\s\S]*?Text\(unit\)/,
  );
});

test("Home sleep totals use 时分 units", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const formatter = view.slice(
    view.indexOf("private func durationText("),
    view.indexOf("private struct CareMetricIcon"),
  );
  assert.match(formatter, /shortHours: Bool = false/);
  assert.match(
    formatter,
    /if shortHours, locale.language.languageCode\?\.identifier == "zh"/,
  );
  assert.match(formatter, /\$0.durationField == \.hours/);
  assert.match(formatter, /== "Hant" \? "時" : "时"/);
  assert.match(
    formatter,
    /AttributedString\(unit, attributes: hourUnit.attributes\)/,
  );
  assert.match(
    formatter,
    /AttributedString\("分", attributes: minuteUnit.attributes\)/,
  );
  const home = view.slice(
    view.indexOf("private func compactMetric("),
    view.indexOf("struct LockScreenCareWidgetView"),
  );
  assert.equal(
    (home.match(/compact: true, shortHours: true/g) || []).length,
    2,
  );
  assert.equal(
    (
      home.match(
        /accessibilityLabel\("\\\(title\), \\\(value\) \\\(unit\)"\)/g,
      ) || []
    ).length,
    2,
  );
  const lock = view.slice(view.indexOf("struct LockScreenCareWidgetView"));
  assert.doesNotMatch(lock, /shortHours: true/);
});

test("all widget durations use hours and minutes without a fixed hours suffix", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  assert.match(view, /TodayWidgetSnapshot.attributedDuration/);
  assert.match(view, /minutes: snapshot.displaySleepMinutes/g);
  assert.doesNotMatch(
    view,
    /elapsedFeedHours|elapsedSleepHours|displaySleepHours|widget.unit.hour_short|widget.elapsed_hours/,
  );
  for (const locale of widget.LOCALES) {
    const resource = fs.readFileSync(
      path.join(root, `widgets/${locale}.lproj/Localizable.strings`),
      "utf8",
    );
    assert.doesNotMatch(
      resource,
      /widget\.elapsed_hours|widget\.unit\.hour_short/,
    );
  }
});

test("modern widgets archive live minute precision while legacy systems use bounded five-minute layouts", () => {
  const view = fs.readFileSync(
    path.join(root, "widgets/TodayWidget.swift"),
    "utf8",
  );
  const model = fs.readFileSync(
    path.join(root, "modules/watch-bridge/ios/TodayWidgetSnapshot.swift"),
    "utf8",
  );
  const elapsed = view.slice(
    view.indexOf("private func elapsedText("),
    view.indexOf("private struct CareMetricIcon"),
  );
  assert.match(
    elapsed,
    /if #available\(iOSApplicationExtension 18\.0, \*\), let anchor/,
  );
  assert.match(
    elapsed,
    /Text\(TimeDataSource<Duration>\.durationOffset\(to: anchor\),\s*format: TodayWidgetSnapshot\.durationStyle\(locale: locale, wide: wide\)\)/,
  );
  assert.match(
    elapsed,
    /return durationText\(minutes, locale: locale, unitFont: unitFont, compact: compact\)/,
  );
  assert.match(elapsed, /until\.timeIntervalSince\(anchor\)/);
  assert.match(elapsed, /\.hidden\(\)\s*\.overlay\(alignment: alignment\)/);
  assert.match(
    elapsed,
    /GeometryReader \{ geometry in\s*elapsedText\([^\n]+\)\s*\.lineLimit\(1\)/,
  );
  assert.match(
    elapsed,
    /\.frame\(width: geometry\.size\.width, height: geometry\.size\.height, alignment: alignment\)/,
  );
  assert.doesNotMatch(elapsed, /\.fixedSize\(/);
  assert.match(model, /allowed: \[\.hours, \.minutes\]/);
  assert.match(model, /fractionalPart: \.hide\(rounded: \.down\)/);
  assert.doesNotMatch(
    view,
    /TimelineView|Timer\.publish|Timer\.scheduledTimer/,
  );
  const provider = view.slice(
    view.indexOf("struct TodayProvider"),
    view.indexOf("struct TodayWidgetView"),
  );
  assert.match(
    provider,
    /if #available\(iOSApplicationExtension 18\.0, \*\) \{ liveText = true \}/,
  );
  assert.match(
    provider,
    /elapsedTimelineDates\(from: now, liveText: liveText\)/,
  );
  assert.match(provider, /timelineDates\(from: now, liveText: liveText\)/);
  const home = view.slice(
    view.indexOf("private var homeContent"),
    view.indexOf("struct LockScreenCareWidgetView"),
  );
  assert.equal(
    (
      home.match(/minutes: snapshot\.displaySleepMinutes\(at: entry.date\)/g) ||
      []
    ).length,
    3,
  );
  assert.match(
    model,
    /liveText: liveText && liveSleepTotalAnchor\(at: now, calendar: calendar\) == nil/,
  );
  assert.match(model, /var next = now\.addingTimeInterval\(300\)/);
  assert.match(model, /next = next\.addingTimeInterval\(300\)/);
});
test("sleep Live Activity mirrors the stored control state and never grants or invents access", () => {
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const bridge = read("modules/watch-bridge/ios/LittleDaysWatchBridge.swift");
  const live = read("modules/watch-bridge/ios/SleepLiveActivity.swift");
  const model = read("modules/watch-bridge/ios/SleepActivityModel.swift");
  const attributes = read(
    "modules/watch-bridge/ios/SleepActivityAttributes.swift",
  );
  const view = read("widgets/SleepActivityWidget.swift");
  const intent = read("widgets/SleepActivityIntent.swift");
  const bundle = read("widgets/TodayWidget.swift");
  // Decided after the control store is updated, on the serialized queue.
  assert.match(
    bridge,
    /try SleepControlStore\.shared\(\)\.publish\(widgetContext\)[\s\S]{0,200}SleepLiveActivity\.reconcile\(grace: false\)/,
  );
  // Sign-out, removal and switching end it at once without consulting a store
  // that may have failed to update; an ordinary suspension waits briefly.
  assert.match(
    bridge,
    /if invalidate \{ SleepLiveActivity\.endNow\(\) \} else \{ SleepLiveActivity\.reconcile\(grace: true\) \}/,
  );
  assert.match(live, /func endNow\(\) async[\s\S]{0,200}endEverything\(\)/);
  assert.match(
    live,
    /private func endAll\(includingEnded: Bool\) async \{[\s\S]{0,300}dismissalPolicy: \.immediate/,
  );
  assert.match(
    live,
    /private func endEverything\(\) async \{[\s\S]{0,120}endAll\(includingEnded: true\)/,
  );
  // A background launch never erases "saved on this iPhone"; opening the app does.
  assert.match(
    live,
    /applicationState == \.active \}\s+await endAll\(includingEnded: active\)/,
  );
  // Only a suspended grant is retried, and the saved time stays the press time.
  assert.match(
    live,
    /let now = Date\(\)[\s\S]{0,500}for delay in Self\.retryDelays \{[\s\S]{0,300}catch SleepControlError\.unavailable \{\s+saved = nil\s+\} catch \{\s+saved = nil\s+break/,
  );
  // No server, token, database or push involvement, and no lease renewal.
  for (const source of [live, model, attributes, view, intent]) {
    assert.doesNotMatch(source, /URLSession|URLRequest|https?:\/\//);
    assert.doesNotMatch(source, /Keychain|SecItem|sqlite|accessToken/i);
  }
  assert.match(live, /pushType: nil/);
  assert.doesNotMatch(live, /pushTokenUpdates|pushToStartToken/);
  assert.match(model, /context\.enabled, context\.expiresAt > now/);
  assert.match(model, /staleAt: context\.expiresAt/);
  assert.match(
    model,
    /usualMinutes: daytime\(start\) \? context\.usualDayMinutes : context\.usualNightMinutes/,
  );
  // The card: a night-sky band, then the clock, the action and a sleep track
  // that the system fills by itself (no updates from the app).
  assert.match(view, /SleepActivityHeader\(model: model\)/);
  assert.match(
    view,
    /ProgressView\(timerInterval: start\.\.\.start\.addingTimeInterval/,
  );
  assert.match(view, /if model\.running, typeSize < \.xxLarge \{/);
  assert.match(view, /control\.sleep\.since/);
  assert.match(view, /control\.sleep\.usual/);
  // Only timing and an opaque record ID reach the Lock Screen. The usual
  // sleep length is a duration from this child's own records, nothing more.
  assert.deepEqual(
    [...attributes.matchAll(/^\s+var (\w+):/gm)].map((match) => match[1]),
    [
      "startedAt",
      "canStop",
      "endedAt",
      "needsApp",
      "confirmUntil",
      "usualMinutes",
      "recordId",
      "locale",
      "formattingLocale",
    ],
  );
  // Started only for a foreground app, once per sleep, never re-added after
  // the person dismisses it, and serialized against duplicates.
  assert.match(live, /applicationState != \.background/);
  assert.match(live, /areActivitiesEnabled/);
  assert.match(live, /activityState == \.dismissed/);
  assert.match(live, /private func serialized\(/);
  // Stop is saved in the existing durable inbox in one transaction. A saved
  // Stop is shown as saved on this iPhone, never as synced; a failed one asks
  // for the app instead of looking done.
  assert.match(live, /finishSleep\(recordId: recordId, now: now\)/);
  assert.match(
    live,
    /case \.none:[\s\S]{0,200}state\.needsApp = true[\s\S]{0,200}activity\.update\(/,
  );
  assert.match(
    live,
    /case \.some\(true\):[\s\S]{0,300}activity\.end\(ActivityContent\(state: state, staleDate: nil\)/,
  );
  assert.match(
    view,
    /if ended \{ return strings\.text\("control\.sleep\.pending"\) \}/,
  );
  assert.match(
    view,
    /var needsApp: Bool \{ !ended && \(state\.needsApp \|\| isStale\) \}/,
  );
  assert.match(
    view,
    /var canStop: Bool \{ !ended && !needsApp && state\.canStop \}/,
  );
  // A state this iPhone cannot vouch for shows neither "Sleeping" nor a clock.
  assert.match(
    view,
    /if needsApp \{ return strings\.text\("control\.sleep\.title"\) \}/,
  );
  assert.match(
    view,
    /\} else if model\.needsApp \{[\s\S]{0,400}model\.strings\.text\("control\.sleep\.review"\)[\s\S]{0,200}\} else \{\s+Text\(placeholder\)/,
  );
  // One action, at least 44 points tall, only where the system supports it.
  assert.equal(view.match(/Button\(intent:/g).length, 1);
  assert.match(
    view,
    /if #available\(iOSApplicationExtension 17\.0, \*\), model\.canStop \{\s+Button\(intent: EndBabySleepIntent\(recordId: model\.recordId\)\)/,
  );
  assert.match(view, /\.frame\(minHeight: 44\)/);
  // One press never ends a sleep: it only asks, in words as well as colour,
  // and an unanswered question expires. The second press is what stops.
  assert.match(
    live,
    /func stop\(recordId: String\) async \{\s+await serialized \{ await self\.press\(recordId: recordId\) \}/,
  );
  assert.match(
    live,
    /case \.stop:\s+await finish\(recordId: recordId\)\s+case \.ignore:\s+return\s+case \.ask\(let until\):[\s\S]{0,200}state\.confirmUntil = until[\s\S]{0,200}expireConfirmation\(recordId: recordId, until: until\)/,
  );
  assert.equal(live.match(/await finish\(recordId: recordId\)/g).length, 2);
  assert.match(
    live,
    /beginBackgroundTask[\s\S]{0,500}endBackgroundTask\(background\)/,
  );
  // The app's own publication must not cancel a question being answered.
  assert.match(
    live,
    /if next\.canStop, SleepActivityModel\.confirming\(activity\.content\.state\.confirmUntil, now: Date\(\)\)/,
  );
  assert.match(model, /static let confirmWindow: TimeInterval = 5/);
  // The time left is a system timer view: no app update is needed to move it.
  assert.match(
    view,
    /if let interval = model\.confirmInterval \{\s+ProgressView\(timerInterval: interval, countsDown: true\)/,
  );
  assert.match(
    view,
    /model\.confirming \? "control\.sleep\.confirm" : "control\.sleep\.wake"/,
  );
  assert.match(
    view,
    /\.tint\(model\.confirming \? Self\.confirmTint : \.blue\)/,
  );
  assert.match(view, /"control\.sleep\.confirm\.accessibility"/);
  for (const locale of fs
    .readdirSync(path.join(root, "widgets"))
    .filter((name) => name.endsWith(".lproj"))) {
    const strings = read(`widgets/${locale}/Localizable.strings`);
    assert.match(strings, /^"control\.sleep\.confirm" = ".+";$/m, locale);
    assert.match(
      strings,
      /^"control\.sleep\.confirm\.accessibility" = ".+";$/m,
      locale,
    );
  }
  // The system timer needs no app updates; every presentation opens Today.
  assert.match(
    view,
    /Text\(timerInterval: model\.state\.startedAt\.\.\.Date\.distantFuture, countsDown: false\)/,
  );
  assert.equal(view.match(/mylittledays:\/\/today/g).length, 2);
  for (const region of ["compactLeading", "compactTrailing", "minimal"])
    assert.match(view, new RegExp(`\\} ${region}: \\{`));
  // The system runs this intent in the phone app's process.
  assert.match(intent, /struct EndBabySleepIntent: LiveActivityIntent/);
  assert.match(intent, /static var isDiscoverable = false/);
  assert.match(intent, /@available\(iOS 17\.0, \*\)/);
  assert.match(bundle, /LittleDaysTodayWidget\(\)\s+SleepActivityWidget\(\)/);
  // Every string the activity shows already exists in all twelve catalogs.
  for (const locale of widget.LOCALES) {
    const strings = read(`widgets/${locale}.lproj/Localizable.strings`);
    for (const key of [
      ...view.matchAll(
        /strings\.text\((?:ended \? )?"([a-z._]+)"(?: : "([a-z._]+)")?\)/g,
      ),
    ].flatMap((match) => match.slice(1).filter(Boolean)))
      assert.ok(strings.includes(`"${key}" =`), `${locale} lacks ${key}`);
  }
});

test("single-counter Lock Screen widgets share one size and refresh with the combined widget", () => {
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const view = read("widgets/TodayWidget.swift");
  const model = read("modules/watch-bridge/ios/TodayWidgetSnapshot.swift");
  assert.match(
    model,
    /static let lockKinds = \["LittleDaysLockFeed", "LittleDaysLockSleep"\]/,
  );
  // The system fixes a Lock Screen slot at half the row. Two widgets fill it.
  const bundle = view.slice(view.indexOf("struct LittleDaysWidgetBundle"));
  assert.match(
    bundle,
    /SleepActivityWidget\(\)\s+LittleDaysLockFeedWidget\(\)\s+LittleDaysLockSleepWidget\(\)/,
  );
  for (const [name, index, metric, title, description] of [
    ["Feed", 0, "feed", "widget.lock.feed", "widget.gallery.feed.description"],
    ["Sleep", 1, "sleep", "widget.sleep", "widget.gallery.sleep.description"],
  ]) {
    const widgetSource = bundle.slice(
      bundle.indexOf(`struct LittleDaysLock${name}Widget`),
    );
    const body = widgetSource.slice(0, widgetSource.indexOf("\n}\n"));
    assert.ok(
      body.includes(
        `StaticConfiguration(kind: TodayWidgetSnapshot.lockKinds[${index}], provider: TodayProvider(lockTiers: true))`,
      ),
    );
    assert.ok(
      body.includes(
        `LockScreenMetricWidgetView(entry: entry, metric: .${metric})`,
      ),
    );
    assert.ok(body.includes(`LocalizedStringKey("${title}")`));
    assert.ok(body.includes(`LocalizedStringKey("${description}")`));
    assert.match(body, /supportedFamilies\(\[\.accessoryRectangular\]\)/);
    for (const locale of widget.LOCALES) {
      const strings = read(`widgets/${locale}.lproj/Localizable.strings`);
      for (const key of [title, description])
        assert.match(
          strings,
          new RegExp(
            `^"${key.replaceAll(".", "\\.")}" = "[^"\\n\u2014]+";$`,
            "m",
          ),
          `${locale} lacks ${key}`,
        );
    }
  }
  const metricView = view.slice(
    view.indexOf("struct LockScreenMetricWidgetView"),
    view.indexOf("struct LittleDaysWidgetBundle"),
  );
  // Same access checks, deep link, surface and unredacted timing as the combined widget.
  assert.match(metricView, /if let snapshot = entry\.available/);
  assert.match(
    metricView,
    /widgetURL\(URL\(string: "mylittledays:\/\/today"\)\)/,
  );
  assert.match(metricView, /WidgetSurface\(accessory: true\)/);
  assert.match(metricView, /\.privacySensitive\(false\)\s+\.unredacted\(\)/);
  // Both widgets decide the reserved width from both counters, so a long
  // value in one never leaves the other at a different font size.
  assert.match(
    metricView,
    /static func anchors[\s\S]*snapshot\.lastFeedAt, snapshot\.isSleeping\(at: date\) \? snapshot\.sleepStartedAt : snapshot\.lastSleepEndedAt/,
  );
  assert.match(
    metricView,
    /long: Self\.usesLongReservation\(snapshot, at: entry\.date\)/,
  );
  assert.match(metricView, /static let shortReservation: Double = 599/);
  assert.match(metricView, /static let longReservation: Double = 1439/);
  assert.match(metricView, /static let tierMinutes: Double = 598/);
  assert.match(
    metricView,
    /long \? max\(floor\(maximum \/ 60\) \* 60 \+ 59, Self\.longReservation\) : Self\.shortReservation/,
  );
  // The live text is drawn inside the reserved box; it is never a custom
  // formatter and never the Home Screen's short-hour style.
  assert.match(metricView, /\.hidden\(\)\s+\.overlay\(alignment: \.leading\)/);
  assert.match(metricView, /elapsedText\(anchor: anchor, minutes: minutes/);
  assert.doesNotMatch(metricView, /shortHours|Timer|DateFormatter/);
  // VoiceOver hears the full label and a complete duration.
  assert.match(metricView, /accessibilityElement\(children: \.ignore\)/);
  assert.match(metricView, /strings\.text\("widget\.no_record"\)/);
  assert.match(metricView, /wide: true/);
  // The timeline re-lays out just before ten hours, only for these widgets.
  const provider = view.slice(
    view.indexOf("struct TodayProvider"),
    view.indexOf("struct TodayWidgetView"),
  );
  assert.match(provider, /var lockTiers = false/);
  assert.match(
    provider,
    /lockTiers \? \(snapshot\.map \{ LockScreenMetricWidgetView\.tierDates\(\$0, at: now\) \} \?\? \[\]\)\s+\.filter \{ \$0 > now && \$0 < boundary \} : \[\]/,
  );
  assert.match(
    view,
    /StaticConfiguration\(kind: TodayWidgetSnapshot\.kind, provider: TodayProvider\(\)\)/,
  );
  // Every place that reloads the combined widget reloads these two as well.
  for (const file of [
    "modules/watch-bridge/ios/LittleDaysWatchBridge.swift",
    "modules/watch-bridge/ios/TodayWidgetPublisher.swift",
    "modules/watch-bridge/ios/SleepLiveActivity.swift",
    "widgets/SleepControl.swift",
    "widgets/SleepActivityIntentExtension.swift",
  ]) {
    const source = read(file);
    const combined = (
      source.match(
        /WidgetCenter\.shared\.reloadTimelines\(ofKind: TodayWidgetSnapshot\.kind\)/g,
      ) || []
    ).length;
    const single = (
      source.match(
        /WidgetCenter\.shared\.reloadTimelines\(ofKind: TodayWidgetSnapshot\.kind\)\s+TodayWidgetSnapshot\.lockKinds\.forEach \{ WidgetCenter\.shared\.reloadTimelines\(ofKind: \$0\) \}/g,
      ) || []
    ).length;
    assert.ok(combined > 0, file);
    assert.equal(single, combined, file);
  }
});
