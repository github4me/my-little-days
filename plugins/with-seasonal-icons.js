// Bundles the seasonal app icons as alternate icons. Apple only lets an app
// switch to icons that ship inside it, so each one needs a release; the server
// setting Appearance__SeasonalIcon then chooses between them without one.
const fs = require("node:fs");
const path = require("node:path");
const { withDangerousMod, withXcodeProject } = require("expo/config-plugins");

// [icon set name in Xcode, source image]. Names must match seasonalIcon.ts and
// SeasonalIconModule.swift.
const ICONS = [
  ["AppIconChristmas", "assets/seasonal/icon-christmas.png"],
  ["AppIconNewYear", "assets/seasonal/icon-newyear.png"],
  ["AppIconLunar", "assets/seasonal/icon-lunar.png"],
];
const FILE = "App-Icon-1024x1024@1x.png";

function iconSetContents() {
  return {
    images: [{ filename: FILE, idiom: "universal", platform: "ios", size: "1024x1024" }],
    info: { version: 1, author: "expo" },
  };
}

function withIconSets(config) {
  return withDangerousMod(config, [
    "ios",
    (next) => {
      const { projectRoot, platformProjectRoot, projectName } = next.modRequest;
      const catalog = path.join(platformProjectRoot, projectName, "Images.xcassets");
      for (const [name, source] of ICONS) {
        const dir = path.join(catalog, `${name}.appiconset`);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(path.join(projectRoot, source), path.join(dir, FILE));
        fs.writeFileSync(path.join(dir, "Contents.json"), JSON.stringify(iconSetContents(), null, 2) + "\n");
      }
      return next;
    },
  ]);
}

// Only the phone app target: the watch app also uses an icon set named AppIcon,
// but its catalog has no seasonal sets.
function isPhoneApp(settings, projectName) {
  const plistFile = String(settings.INFOPLIST_FILE ?? "").replace(/"/g, "");
  return plistFile === `${projectName}/Info.plist`;
}

function withAlternateIconNames(config) {
  return withXcodeProject(config, (next) => {
    const { projectName } = next.modRequest;
    const configurations = next.modResults.pbxXCBuildConfigurationSection();
    for (const entry of Object.values(configurations)) {
      const settings = entry && entry.buildSettings;
      if (!settings || !isPhoneApp(settings, projectName)) continue;
      settings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = `"${ICONS.map(([name]) => name).join(" ")}"`;
    }
    return next;
  });
}

module.exports = function withSeasonalIcons(config) {
  return withAlternateIconNames(withIconSets(config));
};
module.exports.ICONS = ICONS;
module.exports.isPhoneApp = isPhoneApp;
