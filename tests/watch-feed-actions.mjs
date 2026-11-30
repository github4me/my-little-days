import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

// Source-wiring checks supplement the executable Swift command tests and native
// UI acceptance. They do not prove tap handling, layout or VoiceOver behavior.
const view = fs.readFileSync("watch/WatchApp/LittleDaysWatchApp.swift", "utf8");
const section = (start, end) => {
  const first = view.indexOf(start);
  const last = view.indexOf(end, first + start.length);
  assert.ok(first >= 0 && last > first, `Missing source section: ${start}`);
  return view.slice(first, last);
};

test("Watch home wires finish directly to save at tap time and keeps amount adjustment separate", () => {
  const home = section(
    "private struct WatchHome:",
    "private struct ActiveMilkActions:",
  );
  assert.match(
    home,
    /ActiveMilkActions\(feed: feed, context: store\.disk\.context/,
  );
  const actions = section(
    "private struct ActiveMilkActions:",
    "private struct FeedDiscardButton:",
  );
  const primary = actions.slice(
    0,
    actions.indexOf('accessibilityIdentifier("watch-feed-finish")'),
  );
  assert.match(primary, /Button\s*\{/);
  assert.match(primary, /store\.finishFeed\(feed, stoppedAt: Date\(\)/);
  assert.match(primary, /store\.disk\.initialMilkAmount\(for: feed\)/);
  assert.match(primary, /expectedContext: context/);
  assert.doesNotMatch(primary, /foregroundStyle\(\.secondary\)/);
  assert.doesNotMatch(
    primary,
    /NavigationLink|\.alert\(|\.confirmationDialog\(/,
  );
  assert.match(actions, /NavigationLink\(value: WatchRoute\.finishMilk\)/);
  assert.match(actions, /milk\.adjust_amount/);
  assert.match(actions, /FeedDiscardButton\(feed: feed, context: context\)/);
});

test("Watch discard confirmation captures its target and cancellation has no record mutation", () => {
  const discard = section(
    "private struct FeedDiscardButton:",
    "private struct PhoneUpdateLabel:",
  );
  assert.match(discard, /if store\.canDiscardFeed\(feed\)/);
  assert.match(discard, /target = Target\(feed: feed, context: context\)/);
  assert.match(discard, /presenting: target\) \{ selected in/);
  assert.match(
    discard,
    /store\.discardFeed\(selected\.feed, expectedContext: selected\.context\)/,
  );
  assert.match(
    discard,
    /Button\(store\.text\("action\.cancel"\), role: \.cancel\) \{\s*\}/,
  );
  assert.match(discard, /else \{ saving = false \}/);
  assert.match(discard, /minHeight: 44/);
  assert.doesNotMatch(discard, /lineLimit\(1\)/);
});
