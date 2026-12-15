const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { ICONS, isPhoneApp } = require("../with-seasonal-icons");

const root = path.join(__dirname, "..", "..");

test("every seasonal icon is an opaque 1024 PNG", () => {
  for (const [, source] of ICONS) {
    const png = fs.readFileSync(path.join(root, source));
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.equal(png.readUInt32BE(16), 1024);
    assert.equal(png.readUInt32BE(20), 1024);
    // Colour type 2 is RGB with no alpha; the App Store refuses icons with alpha.
    assert.equal(png[25], 2, source);
  }
});

test("names match the app and the native module", () => {
  const ts = fs.readFileSync(path.join(root, "src/seasonalIcon.ts"), "utf8");
  const swift = fs.readFileSync(path.join(root, "modules/seasonal-icon/ios/SeasonalIconModule.swift"), "utf8");
  for (const [name] of ICONS) {
    assert.ok(ts.includes(`"${name}"`), name);
    assert.ok(swift.includes(`"${name}"`), name);
  }
});

test("only the phone app target gets the alternate icons", () => {
  assert.equal(isPhoneApp({ INFOPLIST_FILE: "MyLittleDays/Info.plist" }, "MyLittleDays"), true);
  assert.equal(isPhoneApp({ INFOPLIST_FILE: '"MyLittleDays/Info.plist"' }, "MyLittleDays"), true);
  assert.equal(isPhoneApp({ INFOPLIST_FILE: "LittleDaysWatch/Info.plist" }, "MyLittleDays"), false);
  assert.equal(isPhoneApp({ INFOPLIST_FILE: "LittleDaysTodayWidget/Info.plist" }, "MyLittleDays"), false);
});
