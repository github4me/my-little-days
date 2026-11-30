# Widget battery fix — 30 October 2026

Scope: owner requested **“fix it”** after the iPhone battery page reported more
background activity and frequent widget updates. These are local changes after
0.2.10(94), not a deployment, TestFlight upload or App Review replacement.

Subsequent authorized release: these fixes were delivered as TestFlight0.2.10(95)
at18:01Melbourne on30October. See [release verification](WIDGET-BATTERY-TESTFLIGHT-2026-10-30.md).
The implementation checkpoint below remains distinct from physical battery testing.

## Changed behavior

- Remove the unconditional30-second companion publication loop. Real state/record
  events reconcile immediately; unchanged foreground content is renewed at most
  every15minutes. Native commands remain event-driven. Transient failures retry
  after30seconds only while foregrounded.
- Pause the app's one-second display clock and companion timers in background.
  A committed record may finish one publication if the phone is immediately
  locked. No background command execution, acknowledgements, retry or recurring
  heartbeat is started. Newer revisions/account epochs fence late results.
- Coalesce duplicate native writes/transfers as well as WidgetKit reloads. Natural
  ongoing-sleep growth uses a stable daily-total anchor; it is not a data edit.
  Changed records, shorter access, invalidation, local-day and timezone changes
  remain observable. Account/family authorization and sync semantics are unchanged.
- Native foreground-only repair reloads coalesce for15minutes. Backgrounding
  alone never reloads. Actual publication/clearing bypass this lifecycle throttle.
- iOS18+ elapsed feed/sleep values use system-managed `TimeDataSource<Duration>`
  with whole hours/minutes, rounded down. This replaces minute-by-minute whole
  widget entries. Localized units are system-rendered; both Lock Screen rows share
  a font selection. Reserve width through the access boundary and fix the live
  text's intrinsic size to avoid truncated French/Japanese/Traditional Chinese.
  Lock labels and legacy unit text do not shrink below11points.
- Compact Home daily sleep totals retain Chinese `10时36分`. Only a running Home
  total needs five-minute layout entries. Older iOS elapsed clocks also use a
  five-minute fallback, which can visibly lag by up to one interval plus OS delay.
  Midnight/expiry entries and legacy snapshot decoding remain.
- Preserve all-family no-redaction and minimal widget-summary no-file-protection
  changes from the preceding task. Main storage, credentials and protected Watch
  inbox are unaffected. No backend/AI request or new background capability.

The SwiftUI skill informed system-managed time rendering and limited view
invalidation. The testing skill supplied deterministic lifecycle/epoch/timer
tests; two genuine late-acknowledgement races were reproduced and fixed.

## Verification

| Requirement | Evidence |
| --- | --- |
| “fix it” — reduce idle work | `unchanged records do not publish every 30 seconds and renew only at the foreground lease heartbeat` |
| “fix it” — preserve saved changes when locking | `a committed background record change publishes once without draining or retrying durable commands` |
| “fix it” — keep stale/account work fenced | `an account epoch change during command execution cannot publish or acknowledge the old command`; `a timezone change on foreground republishes unchanged data before the idle heartbeat` |
| “fix it” — reduce timeline entries | `testLiveElapsedTextNeedsOnlyStartAndExactExpiryAcrossMidnight`; `testFallbackTimelineUsesFiveMinutesAndHidesExpiredOrPreviousDayData` |
| “fix it” — correct ongoing total | `testOngoingTotalAdvancesWithoutPublicationAndRecordChangesStillInvalidateIt`; `testDailyTotalExcludesThePreviousDayPortionOfAnOngoingSleep` |
| Native write/reload behavior | `testOngoingSleepMinutesDoNotWriteOrReload`, `testChangedRecordsPublishImmediately`, `testShortenedLeasePublishesImmediately`, `testForegroundRepairFifteenMinuteBoundary` |

Focused commands: `node --import tsx --test src/useWatchCompanion.test.ts`24passed;
`npm run test:widget`17passed; `swift test --package-path modules/watch-bridge`30passed.
Final `npm run verify` passes typechecking and1,320checks across14test runs,
zero failures/skips (exit0). Focused Prettier and `git diff --check` pass.
Production widget/model/publisher pass the iPhoneOS16.4 extension typecheck with
Xcode26.5. `xcodebuild -project ios/Pods/Pods.xcodeproj -target LittleDaysWatchBridge
-configuration Debug -sdk iphoneos CODE_SIGNING_ALLOWED=NO build` succeeds.

Native evidence: `work/widget-battery-20261030/native-results/`. The isolated
`com.littledays.widgetbatterycheck` host uses production views/model/publisher,
synthetic records and its own storage. Test seams inject family, storage location,
reload counting and monotonic uptime. All9 named native checks pass. This counts
actual publisher writes/reload requests, not WidgetKit's eventual display work.
Chinese/English Light/Dark normal layouts and24 long-duration Lock Screen cases
across12locales at153×68/AX3 were inspected. Normal/privacy/placeholder images are
identical; truthful empty states remain readable. The pre-existing small Home
widget clipping at extreme Dynamic Type remains outside this battery fix.

Source/test pairing automation could not run because `tree-sitter-language-pack`
is missing; it was attempted once without installing dependencies or claiming
coverage. Direct behavioral suites and source-wiring checks did execute.

## Release and measurement limits

Both paired physical iPhones were unavailable. No data-bearing app, real family
records, App Group, Apple submission or live backend was changed. Native render
checks use a separate synthetic simulator app. Real WidgetKit archival/display,
locked-device scheduling, VoiceOver interaction and energy measurements still
require the affected iPhone. Do not claim the screenshot's35extra background
minutes or all its24% usage is proved attributable to these paths, or promise a
measured percentage improvement without an Energy Log/device comparison.

[Apple refresh guidance](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date)
supports spacing timeline entries and using system-managed dynamic text;
[TimeDataSource](https://developer.apple.com/documentation/swiftui/timedatasource)
provides live time values. Timeline entries are not equivalent to API requests
or reload calls. Existing remote family changes must still sync to the phone.
