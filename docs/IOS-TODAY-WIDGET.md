# Today widget

## Plan and design

Add a read-only WidgetKit extension, not a web view or a background API client.
Reuse the phone's authorized local summary and existing companion lifecycle.
Offer small (three compact rows) and medium (three aligned columns) Home Screen
widgets, plus a rectangular Lock Screen widget with feeding/sleep elapsed time
shown as hours and minutes (minutes only below one hour).
The whole surface opens Today via `mylittledays://today`.

Statistics match Today: recorded milk in mL, nappy changes, and recorded sleep
duration. Zero means a known empty total; missing/expired/different-day snapshots
show an invitation to open the app, never yesterday's values labeled Today.
Home Screen sleep totals project ongoing sleep from a stable daily-total anchor,
with five-minute layout entries until midnight/expiry. On iOS18+, elapsed feed
and sleep values use system-managed live hours/minutes; older systems use a
five-minute timeline fallback.

### Direction contract

- **Thesis:** one glance answers how today is going; no forms, charts or controls.
- **Own-world:** inherit Little Days' quiet blue accent, system typography and
  semantic foreground/background; respect light, dark, tinted and StandBy modes.
- **Story:** read Today, scan three labeled quantities, tap anywhere for details.
- **First viewport:** Today and a date above the totals; a subdued elapsed-time
  line since the last feed below. Small uses rows; medium uses columns. Icons supplement words.
- **Form:** a precisely scoped native extension of the existing product; no
  visual-world redesign or generated raster assets.
- **Finish:** regression tests, native build/signing and TestFlight processing
  are separate gates. Simulator/device visual checks remain explicit until run.

## Data, privacy and refresh

- No network calls, SQL, tokens, record bodies, baby names/photos or member IDs
  in the widget. Only aggregates, the latest feed's start timestamp, latest completed
  sleep end and running sleep start, date/time, legacy language, optional canonical
  locale and an opaque scope digest enter the App Group snapshot. Old version 1
  files without the canonical locale still decode. The body mirrors the selected
  app locale; system-owned gallery name and description follow the system language.
- Reuse the companion's authorized workspace, expiry and invalidation boundary,
  even on an iPhone with no paired Watch. Startup suspends old content until
  local identity restoration; logout/removal/switching clears it on the same
  serialized native queue. Family access is never extended by widget refresh.
- All three widget families explicitly opt out of privacy and placeholder
  redaction, as requested on 30 October. Loading placeholders contain no sample
  totals; the existing open-app empty state stays readable. Gallery previews
  alone may use synthetic data. Store the minimal widget summary atomically
  with no file protection and keep it excluded from backups. The first valid
  publication migrates existing protected storage, including the directory.
  This changes widget presentation/storage only, not account/family access,
  expiry, Keychain, the main database or the protected Watch inbox.
- Reload on meaningful local changes; coalesce identical native publications
  and lease extensions for up to15minutes. Elapsed ongoing sleep alone does not
  rewrite/reload the snapshot. Shortened access and actual data/binding/day/locale
  changes still publish immediately. No unchanged30-second publication loop.
  Backgrounding cancels timers and never requests a lifecycle reload. A committed
  record can finish one bounded publication after locking, without consuming
  Watch commands or starting background polling. Foregrounding checks the latest
  state and requests a coalesced15-minute repair reload on the native serial queue.
  iOS18+ elapsed text updates through `TimeDataSource<Duration>` without minute
  timeline entries. Only ongoing Home daily totals and older-iOS fallbacks use
  five-minute entries; midnight/access-expiry entries remain exact boundaries.
  iOS still controls when entries are displayed. After a date/time-zone change,
  foreground reconciliation recomputes; never show yesterday's totals as today.
- The widget represents the phone's local projection, including saved changes
  awaiting sync, not a promise that all other devices have synchronized. Family
  changes appear after phone sync. iOS schedules refreshes; no real-time promise.
- Cold/warm widget links go to Today. Existing record-editor sheets are retained
  so a link cannot silently discard an unfinished record.

## Delivery and acceptance

1. Add the WidgetKit target and App Group through a reproducible Expo plugin.
2. Verify aggregation/change triggers, link routing, target embedding,
   credentials declarations and lifecycle clearing.
3. Push the reviewed revision using the GitHub plugin; run CI.
4. Configure Apple signing for the new extension and App Group (see runbook).
5. Build production iOS, inspect phone/Watch/widget versions and entitlements,
   submit that exact build, and verify Apple processing and tester availability.
6. On iPhone/iPad, test small/medium, all 12 locales, light/dark/tinted,
   Dynamic Type/VoiceOver, empty data, milk/nappy/sleep edits, midnight,
   offline use, logout/family switch and cold/warm taps. Never use destructive
   account tests on a real family. Windows cannot run the iOS Simulator.

References: [Apple widget HIG](https://developer.apple.com/design/human-interface-guidelines/widgets),
[WidgetKit extension](https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension),
[Widget refresh](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date),
[Expo extensions](https://docs.expo.dev/build-reference/app-extensions/).

### Full widget visibility and lifecycle refresh — 30 October 2026 (local)

**Follow-up:** the battery fix later on30October supersedes this section's
five-second/background reload strategy and minute timeline. The no-redaction
and minimal-summary storage changes remain. See
[battery verification](WIDGET-BATTERY-FIX-2026-10-30.md) for current behavior.

The owner reports slow Lock Screen updates and intermittent grey Home widgets,
and explicitly requests no widget privacy protection. Removing the previous
`.privacySensitive()` markers did not suppress `.placeholder` redaction. The
shared `TodayWidgetView` now applies `.privacySensitive(false)` and
`.unredacted()` to small, medium and rectangular Lock Screen variants. The
provider's real loading placeholder is empty, never the gallery's fabricated
450mL/4-nappy example. Existing fonts, icons, durations and layout are unchanged.
This supersedes the older policy in the chronological notes below that forbade
`.unredacted()` and retained widget file protection.

The minimized App Group summary and its own directory use `FileProtectionType.none`
and atomic `.noFileProtection` writes. Initial publication rewrites even an
otherwise identical cached summary to migrate older installations. The migration
flag is set only after a successful backup-excluded write and resets on clearing.
No repeated filesystem-protection queries are added to unchanged heartbeats.

An additional refresh gap was identified in code: an unchanged authorized summary
could bypass WidgetKit reloads for up to 15 minutes even after foregrounding.
Expo's native foreground/background delegate now requests a reload on the same
serialized queue as publication and clearing. A five-second monotonic-clock
guard coalesces lifecycle-only duplicates; real changed publications and deletion
of a snapshot always reload. Repeated already-empty contexts do not spam reloads.
There is no extra family API call or Watch command replay.

The SwiftUI skill informed keeping the shared modifier at one common boundary
and using native rendering checks instead of changing typography again. The
focused test-generation skill informed the visibility, truthful-placeholder,
migration and lifecycle regression checks.

Apple still controls actual WidgetKit scheduling, cached host snapshots and
system lock-screen access. Opting out cannot promise immediate remote-family
sync, bypass the system's first-unlock requirement after reboot, or cure every
extension crash. The existing per-minute elapsed timeline is unchanged; no
claim is made that its scheduling is now exact. New family records must first
reach the phone through the existing synchronization path.

Validation and physical acceptance are recorded in
[the scoped verification report](WIDGET-VISIBILITY-REFRESH-2026-10-30.md).
These changes are local, later than the already-submitted 0.2.10(94). No new
TestFlight upload, App Store review replacement, backend deployment or version
bump is included in this follow-up.

## Elapsed feed refinement — 30 September 2026

Both small and medium widgets retain milk/nappy/sleep totals and now show a
localized “Last feed: 2.3 h ago” line instead of the snapshot timestamp. It uses
the latest feed start across all dates (including an ongoing feed), not only
today's feeds. Malformed/future dates are ignored. Removing the latest feed
selects the next remaining one; no record yields an empty-feed label. The optional
timestamp preserves decoding of old v1 snapshots and participates in reload
deduplication even if totals are unchanged. Nothing is fetched directly from the
server or copied into the Watch context.

The existing midnight, time-zone, access-expiry and privacy protections remain.
Six-minute display changes are pre-rendered in a bounded timeline, not a
per-second refresh loop. iOS scheduling still controls rendering; no live-sync
guarantee is implied. Unit tests cover old snapshots, fractional hours, midnight,
expiry, next-feed deletion, future/invalid dates and stale-receipt ordering.
All 12 localized string catalogs include the new messages. Local Swift model
tests, resource-generation checks, iOS bundle export and Xcode 26.5's complete
unsigned iPhone/Watch/Widget Debug build passed. Physical widget placement/refresh
and small/medium layouts still need device acceptance; this work has not been
installed or uploaded to TestFlight.

## Implementation verification — 18 September 2026

- `npm run verify`: passed, including widget generation/link tests and family
  controller coverage for read access while Watch writes are disabled.
- `npm run export:web` and `npm run test:browser`: passed. Existing local/family
  flows, bilingual layouts and live sleep/Today totals retained.
- Independent review found and verified fixes for unstable per-render publication,
  unintended dependence on the Watch-write feature flag, and widget cleanup errors
  blocking Watch revocation. Rendering/deduplication now share sleep rounding.
- TypeScript excludes local `work/` release copies and generated exports; the
  previous broad scan exhausted memory by following duplicated staged sources.
- Windows cannot compile Swift or render WidgetKit. Swift model tests are wired to
  the macOS EAS post-install hook; native build and device visual acceptance remain
  separate, unverified gates until their release results are recorded.

## Lock Screen elapsed-hours widget — 26 October 2026

Approved after the interactive design preview. The existing widget now also
supports `.accessoryRectangular`: one row for hours since the last feed start,
and one for hours since the latest completed sleep ended. While an actual sleep
timer is running, the second row reads Asleep and counts from that timer's start.
Empty history shows a dash, not a fabricated zero. Malformed/future timestamps
are ignored; duplicate running timers use the latest valid start. A feed never
implies waking. All 12 existing locales are included.

The two optional sleep timestamps remain widget-only and are removed before
Watch transport. Old version-1 files still decode. Changes to either sleep
anchor invalidate the existing publisher deduplication, so corrections/deletions
and starting/ending sleep can request a new timeline.

Lock Screen elapsed counters use a bounded six-minute timeline (tenths of hours,
rounded down). Both counters update together; their exact decimal transition can
therefore lag by less than one interval, plus any iOS scheduling delay. They can
continue across midnight without relaunching the app, but never past the existing
access lease. Home Screen daily totals retain same-day checks. Time-zone changes,
clock rollback, logout/removal and account-switch protections remain unchanged.
New family records still require the phone to synchronize and publish; the widget
does not contact the backend or consume AI requests.

The accessory uses native monochrome styling, two labelled rows, grouped
VoiceOver values and bounded Dynamic Type sizing within its fixed 72-point
height. Native SwiftUI render checks cover English/Chinese, light/dark, XXXL and
AX3, German/Hindi/Thai and missing snapshots. These renders are synthetic host
checks, not proof of physical Lock Screen placement/refresh.

Release details and exact verification evidence: [build 81](LOCKSCREEN-WIDGET-TESTFLIGHT-2026-10-26.md).

### Lock Screen redaction fix (staged, not in build 81)

The physical-device screenshot showed privacy-redaction rectangles, not the
widget's missing-snapshot or missing-record state. The accessory's blanket
`.privacySensitive()` marked both row labels and counters private; reproducing
the `.privacy` environment in a native SwiftUI host produces the same pattern.
Remove that modifier only from `LockScreenCareWidgetView`; retain Home Screen
privacy modifiers, file protection, authorization/expiry checks and system
placeholder behavior. Do not add `.unredacted()` or disable system-wide privacy.

Increase default counter text from 17 to 22 points, labels from 12 to 14, and
icons from 13 to 16; allow long labels to wrap within the two-row layout. The
system still controls the accessory rectangle (160 × 72 points on iPhone 11).
It cannot be freely resized by dragging; Home Screen widget families are separate.
The native host is a layout/redaction check, not proof of physical Lock Screen
refresh after the fix. See [verification](ACCOUNT-RETENTION-AND-LOCKSCREEN-FIX-2026-10-26.md).

### Home Screen sleep interval (staged, 26 October 2026)

The medium Home Screen widget now adds a sleep interval to the bottom-right,
alongside the existing time since feeding. Awake: time since the latest completed
sleep ended (Chinese “距上次睡醒”). Sleeping: elapsed time since the active sleep
timer started (“已睡”). Missing sleep history says no sleep recorded; it never
invents a zero or a sleep event. The compact small widget is unchanged.

Reuse the existing optional sleep anchors and tenths-of-hours rounding, with no
extra record details or network access. Home Screen timelines now consider the
sleep anchor even if there is no feed, reusing the six-minute shared cadence.
Daily totals still stop at local midnight and the access lease remains unchanged.
Home Screen privacy redaction remains enabled for both elapsed values.

The footer uses native `ViewThatFits`: two columns when they fit, otherwise two
lines. All 12 catalogs include awake/asleep/missing-history messages. Medium
widget text scales through XXXL and is capped there for larger accessibility
settings to keep every value within the fixed-height card; full VoiceOver text
is retained. The native AX3 preview initially exposed overflow and was corrected
before handoff, not treated as passing.

Verification commands:

```sh
npm run typecheck
npm run test:widget
swift test --package-path modules/watch-bridge
xcrun --sdk iphoneos swiftc -typecheck -parse-as-library -application-extension -target arm64-apple-ios17.0 -sdk /Applications/Xcode.app/Contents/Developer/Platforms/iPhoneOS.platform/Developer/SDKs/iPhoneOS26.5.sdk widgets/TodayWidget.swift modules/watch-bridge/ios/TodayWidgetSnapshot.swift
```

Widget/link tests: 10 passed; Swift model/receipt tests: 16 passed, no failures.
New checks: `Home widget shows sleep elapsed beside the feed interval`,
`testHomeSleepElapsedUpdatesWithoutFeedingAndStopsAtMidnight` and
`testHomeFeedAndSleepShareOneBoundedTimeline`. They cover localized footer wiring,
awake/asleep time advancement without feeds, midnight expiry and the shared
bounded timeline. TypeScript and production iPhone-target Swift typechecks pass.

Physical iPhone 11 became available for this task. A separate development-signed
`com.littledays.widgetlayoutpreview` host renders the production SwiftUI body and
model using synthetic records. Only the host copy replaces WidgetKit's read-only
family environment with an injected family. This is an on-device layout check,
not real Home Screen timeline/placement acceptance. Existing development signing
was reused; no new portal registration, production app replacement or real-data
access. Preview/build/install receipts: `work/home-widget-sleep-20261026/`.
The new preview and fix are local; no TestFlight upload, backend deployment or
App Store change was performed.

### Larger Home Screen elapsed text (26 October 2026)

At the owner's request, the medium widget's two elapsed labels now use the
system `.subheadline` style (15pt at the default size), instead of `.caption2`
(11pt). Both labels keep system text scaling, the existing horizontal/two-line
adaptive layout, and privacy behavior. Daily totals, small widgets and the
Lock Screen accessory are unchanged by this typography-only edit.

Widget/link tests:10 passed. The production SwiftUI source typechecks for an
iPhone target. The separate synthetic preview host was built, installed and
launched on the connected iPhone11; rendered cases cover Chinese/English,
light/dark,321×148,XXXL/AX3, German and missing sleep history. Evidence:
`work/home-widget-larger-type-20261026/home-widget-layouts.png` and
`home-widget-sleep.png`. This checks native text layout, not actual Home Screen
refresh. The data-bearing app was not replaced. The earlier local81.1 artifact
predates this font edit and must be rebuilt before the next installation;
its App Store install-coordination blocker remains unresolved.

### Hours and minutes instead of decimal hours (27 October 2026, local)

All widget durations now use whole hours/minutes: for example `3小时30分钟`
or `3h 30m`, and `45分钟` / `45m` below one hour. Exact hours omit zero minutes;
less than a complete minute is `0分钟` / `0m`. This covers the Home Screen sleep
total, feed/sleep elapsed footer and both Lock Screen rows. Missing history
continues to show the existing empty state, not zero. Milk amount is unchanged.

Use Foundation's localized Duration units and attributed unit runs to retain
smaller unit text beside larger numbers, with full-unit accessibility values on
the Lock Screen. All 12 catalogs now interpolate a complete duration without
appending an unconditional hours suffix. SwiftUI skill guidance informed
locale-aware formatting, unit sizing and preserving the existing adaptive layout.

Elapsed counters derive complete minutes directly from their timestamps, rather
than converting previously rounded decimal hours. Rendering and publication
deduplication use the same complete-minute precision. Both counters share a
bounded one-minute timeline of up to 24 hours, with midnight/access-expiry checks
unchanged. Scheduled entries can lag by less than one minute because their
anchors can have different seconds, plus any iOS scheduling delay. No network,
AI, background timer, authorization or retention behavior is changed.

Focused regression evidence:

| Requirement | Test |
| --- | --- |
| Hours/minutes, not decimal hours | `testHourMinuteDuration` |
| Minutes only below one hour | `testMinutesOnlyDuration` |
| Before/at/after one hour, without rounding into the future | `testWholeHourBoundaryDoesNotRoundUpOrIncludeZeroMinutes` |
| Sleep totals republish at minute boundaries | `testSleepTotalReloadsAtMinuteBoundary` |
| Malformed or overflowing durations cannot crash the formatter | `testInvalidDurationDoesNotCrashFormatting` |

Validation: `swift test --package-path modules/watch-bridge` passed 21 tests;
`npm run test:widget` passed 11 tests, with no failures or skipped cases.
The full `npm run verify` exits 0, including TypeScript and project regressions.
An iPhoneOS 16.4 extension typecheck also passes. Native signing/build
of the separate `com.littledays.widgetlayoutpreview` synthetic host also succeeds.
Its installed app is separate from the data-bearing production app. Physical
preview launch is currently blocked by the connected iPhone's lock screen;
actual Home/Lock Screen rendering, VoiceOver and timeline refresh are not yet
verified for this change. No production app replacement, TestFlight upload,
App Store submission, backend deployment or GitHub publication is included.
Preview receipts: `work/widget-hours-minutes-20261027/`.

### Larger Lock Screen hour/minute text (27 October 2026, local)

The accessory now uses 28-point bold duration numbers (previously 22),
16-point semibold units (previously 12), and 16-point semibold labels
(previously 14). Scaled system fonts are bounded within WidgetKit's fixed
accessory height. Icons grow from 16 to 18 points. Compact, separately localized
labels leave more space for the duration: Chinese uses `喂奶`, `醒后` and `已睡`.
Only the Lock Screen abbreviates the Chinese minute unit to `分`; full hour/minute
formatting and descriptive labels remain available to VoiceOver. Home Screen
content, elapsed anchors, timeline scheduling and privacy behavior are unchanged.

Validation: the iPhoneOS 16.4 extension typecheck passes; `npm run test:widget`
passes all 11 cases, including the updated Lock Screen font/localization checks;
`swift test --package-path modules/watch-bridge` passes all 21 cases, and the full
`npm run verify` exits 0. The separate,
synthetic `com.littledays.widgetlayoutpreview` host builds, signs and installs.
The connected iPhone is locked, so launch is denied and the new layout has not
yet been visually verified on the device. No preview from an older build is used
as evidence. Actual WidgetKit hosting, accessibility and refresh acceptance
remain pending. This is a local change, not a TestFlight or App Store release.
Preview/build receipts: `work/lock-widget-larger-type-20261027/`.

### TestFlight distribution of hour/minute formatting and larger Lock Screen text

The two 27 October local changes above are now distributed together as
**0.2.7(83)**. Apple readback at06:59:35UTC /17:59:35Melbourne confirms delivery
COMPLETE and VALID/IN_BETA_TESTING in both existing internal groups. This
supersedes their local-only release status, not the outstanding real WidgetKit
layout/accessibility/background-refresh acceptance. Update through TestFlight
and open the app once. Public0.2.6(82) remains unchanged; no App Store review or
backend deployment was part of this release. See
[the build83 evidence](WIDGET-READABILITY-TESTFLIGHT-2026-10-27.md).

### Lock Screen label truncation after build83 (27 October 2026, local)

The user's build83 screenshot shows `喂奶` reduced to `…` beside `3小时14分`,
while `醒后 56分` remains visible. This is layout compression, not missing
snapshot data: the duration's higher layout priority consumed the available
width before the label. The prior release's tests did not prove native text fit.

The row now uses SwiftUI `ViewThatFits`: keep the existing large numbers and
right-aligned value when the complete label and duration fit; otherwise fit one
styled line containing both, using the system condensed font width and bounded
scaling. The fallback has an explicit base font so a large Dynamic Type setting
does not enlarge the interpolated separator and shrink the other text
unnecessarily. Merely reserving the label was insufficient, because it clipped
longer English/Spanish durations instead. Full VoiceOver labels and values,
elapsed calculations, timeline, privacy, deep link and Home Screen UI are
unchanged. Only `LockScreenCareWidgetView.elapsedRow` changes from frozen83.
The SwiftUI skill informed using native proposed-width adaptation rather than
a device-specific width or a rasterized production label. Apple's
[widget typography/layout guidance](https://developer.apple.com/design/human-interface-guidelines/widgets)
was rechecked.

Validation:

- iPhoneOS 16.4 extension typecheck passes; `npm run test:widget` passes all11
  existing checks; `swift test --package-path modules/watch-bridge` passes all21.
  These automated checks do not establish visual fit.
- A fresh iOS 26.5 simulator native `ImageRenderer` board was visually inspected:
  20 cases across all12 catalogs, including the exact `3小时14分 / 56分`
  report, 160×72 and153×68 bounds, under-one-hour values, `25小时59分`,
  English/Spanish long durations, Light/Dark and selected AX3/AX5 cases.
  Labels, hour/minute numbers and units are complete in these cases.
- The connected iPhone11 was attempted first but denied launch because it was
  locked. The already-running simulator was used only for a separate synthetic
  `com.littledays.widgetlayoutpreview` host, not the production application.
  No real records or App Group access are involved. The final physical preview
  host also builds/signs; actual WidgetKit hosting, VoiceOver interaction and
  locked-device refresh remain unverified until the phone is available.

Receipts and fresh PNGs: `work/lock-widget-label-fit-20261027/`.
Production Swift source SHA256:
`1bcdcc58dda49e427db5e5ef219651aeeeae896401a64452ec6ee0ac708226f2`.
The board is a native layout preview, not a screenshot of an installed
Lock Screen widget. This correction has not been uploaded to TestFlight or
submitted to App Store review. Build83 remains the distributed beta; no backend
deployment, version bump, production-app installation or GitHub publication was
made in this task.

### TestFlight distribution of the complete-label correction

The local build83 label-truncation correction above is now distributed as
**0.2.7(84)**. Apple readback at07:55:36UTC /18:55:36Melbourne on27 October
confirms delivery COMPLETE and VALID/IN_BETA_TESTING in both existing internal
groups. Frozen release verification passed1,193 app tests,21 widget/bridge
Swift tests and35 Watch Swift tests; archived/generated source, signatures,
runtime/production configuration and signed-bundle guards were checked.
This supersedes the local-only upload status, not the real WidgetKit acceptance
gap. Public0.2.6(82) and the backend are unchanged. Update via TestFlight and
open the app once. See [build84 release evidence](WIDGET-LABEL-FIT-TESTFLIGHT-2026-10-27.md).

### Shared Lock Screen typography after build84 (27 October 2026, local)

The user's build84 screenshot shows `54分` larger than `1小时50分`. Each row
previously selected its own `ViewThatFits` branch, so one used the large
right-aligned value and the other used a smaller combined line. Preventing
truncation per row did not preserve a consistent hierarchy across both rows.

One native `ViewThatFits` now selects the complete two-row block. Both rows
share label, unit and numeral sizes and font width, with the existing maximum
sizes retained. Candidates prefer the standard font, then condensed width,
then shared smaller sizes. Both available width and height participate. Text
retains its ideal size so a candidate cannot silently compress one row, and
individual minimum-scale/layout-priority fallbacks have been removed. Values
stay right-aligned. Attributed units also receive the chosen width explicitly.
The SwiftUI skill informed using proposed-size native layout rather than screen
measurements or per-row shrink state. Apple's [widget guidance](https://developer.apple.com/design/human-interface-guidelines/widgets),
[typography guidance](https://developer.apple.com/design/human-interface-guidelines/typography)
and `ViewThatFits` ideal-size behavior were rechecked. No changes to time
calculation, snapshot access, privacy, URL, VoiceOver values or Home Screen UI.

Validation for this local correction:

- iPhoneOS16.4 widget-extension typecheck passes. Separate native preview host
  compiles/signs for both iPhone and iOS26.5 simulator.
- `npm run test:widget`:12 passed, including the new source-generation guard
  `Lock Screen rows use one font size`. It checks one shared selection boundary,
  both rows receiving the same parameters, all three text roles using them,
  no per-row shrinking, and retained right alignment/accessibility values.
  This guards the implementation structure; it is not a visual fit test.
- Full `npm run verify`:1,194 passed, zero failures, exit0. Log:
  `work/lock-widget-unified-type-20261027/verify.log`, SHA256
  `d0edb92632399ca2d6f4220ccfdc2e9dbe795562391377c62f2653fdd59dfb7f`.
- Fresh native ImageRenderer previews visually inspected:28 mixed cases,
  including `54分 / 1小时50分`, reversed values, the prior `3小时14分 / 56分`,
  under-one-hour, exact hours, missing feed/sleep data, Light/Dark,153×68 and
  160×72 bounds, selected AX3/AX5, plus24 long-duration cases covering all12
  locales at153×68/AX5/25h59 in awake and asleep states. Matching numeral sizes,
  complete text and right alignment are visible in these cases.
- Independent read-only source review found no concrete scoped regression.
- Physical iPhone11 is connected but locked. The separate synthetic preview
  host installed, but launch was denied by iOS because the device was locked.
  Simulator rendering was the fallback. Real WidgetKit hosting, VoiceOver
  interaction and locked-device timeline refresh remain unverified. No real
  app, records or App Group data were reset.

Receipts and preview images: `work/lock-widget-unified-type-20261027/`.
Widget source SHA256:
`b087d46bb1768398654c9f4001f48ef1a80ca1841af9c21dbf99a1cf7899c17a`.
Hero preview SHA256:
`5451d56d771174f18baba581374656a0e68db967e664e62bfcaab0acf1f2d2f4`.
This follow-up is local only: no version bump, TestFlight upload, App Store
submission, backend deployment or GitHub publication. Build84 remains the
distributed beta until a separately authorized release.

**Authorized distribution, 27 October 2026:** this shared-typography correction
is now available as **0.2.7(85)**. At08:50:11UTC /19:50:11Melbourne Apple
readback confirms VALID/IN_BETA_TESTING in both existing internal groups,
delivery COMPLETE with no errors/warnings. Frozen release verification passes
1,194 app checks,21 widget/bridge Swift tests and35 Watch tests; all three
native targets and the actual signed payload were inspected. This supersedes
the local-only release status above, not the physical WidgetKit acceptance gap.
Public0.2.6(82) and backend are unchanged. See
[build85 release evidence](WIDGET-UNIFIED-TYPE-TESTFLIGHT-2026-10-27.md).

### Short Chinese Home Screen sleep totals (27 October 2026, local)

After build85, the medium Home widget screenshot showed the sleep total as
`10小时42…`. The three equal flexible metric columns, one-line value and bounded
per-value scaling truncate the longer localized unit text. The screenshot does
not establish a wrong total or elapsed-time anchor. The owner then explicitly
requested `10时36分`. Follow that narrower formatting change instead of the
initial content-aware-column layout idea: preserve the existing layout, fonts,
Lock Screen rows, elapsed summaries, calculations, model and snapshots.

`durationText` now has an opt-in short-hours flag for Home sleep totals only.
For Chinese, the existing attributed hour unit becomes `时` (`時` for Hant),
and the existing compact minute unit becomes `分`. Digits and real duration
remain unchanged; the formatter continues to omit hours below 60 minutes and
minutes for exact hours. Both small and medium Home sleep totals opt in.
All other locales and the full localized accessibility label remain unchanged.

Validation: iPhoneOS16.4 extension typecheck and native preview compilation pass;
`npm run test:widget` passes13 tests, including the focused structural guard
`Home sleep totals use 时分 units`. Native SwiftUI previews show complete Chinese
`10时36分`, screenshot `10时42分`,42-minute, exact-hour and23h59 values in Light/
Dark and narrow/wide medium sizes, including the existing capped large-type
behavior. Previews: `work/home-widget-duration-20261027/`. The connected iPhone
was locked; rendering used the isolated synthetic simulator host. Real WidgetKit
hosting remains unverified. No real app/history/App Group data were reset.

The broader12-locale stress board still shows pre-existing long-milk and some
non-Chinese duration truncation at maximum text size, plus tight vertical
spacing at329×155. Those unchanged cases are not claimed fixed by this narrow
Chinese-unit request. No new TestFlight upload, version bump, backend deployment
or App Store submission has been made for this follow-up.

Final full `npm run verify` also completed successfully (exit0). Only
`widgets/TodayWidget.swift`, its focused regression test and this local evidence
are changed for this follow-up relative to frozen85; the discarded layout
experiment is not included. The preview follows SwiftUI native attributed-text
formatting and preserves the system's localized numeric components.

Distribution follow-up27 October21:35:44Melbourne: **0.2.7(86)** is now
VALID/IN_BETA_TESTING in both existing internal groups, Apple delivery COMPLETE
with no errors/warnings. This supersedes the local-only status above, not the
physical WidgetKit acceptance gap. Exact frozen source passed1,195 app checks,
21 widget/bridge Swift tests and35 Watch tests; signatures, generated widget
source, signed payload and native symbols were checked. Public0.2.6(82) and
backend remain unchanged. See [build86 release evidence](WIDGET-SHORT-TIME-TESTFLIGHT-2026-10-27.md).

### Smaller Home Screen elapsed labels (29 October 2026, local)

The owner requested smaller previously enlarged text after another all-grey
Home widget screenshot on86. The medium Home footer's feed/sleep interval font
is reduced from system subheadline (15pt at default text size) to caption (12pt).
The metric values, shortChinese时/分 units, small widget and Lock Screen text
are unchanged. This is a requested typography adjustment; it is not evidence
that font size caused or resolves the intermittent system placeholder.

Existing widget checks pass13/13, and the iPhoneOS16.4 extension typechecks.
Native SwiftUI synthetic previews in Chinese/English and Light/Dark show complete
footer durations at329×155. Preview files are in
`work/home-widget-smaller-type-20261029/`. The paired physical phone is locked,
so rendering uses the separate synthetic simulator app. Actual WidgetKit
hosting and disappearance/recovery remain unverified. No real records or
data-bearing app were modified; no new build or upload was made for this change.

The364×155 normal-size board also shows complete footer values. AX5 at329×155
uses the existing xxxLarge cap and two-row fallback; values remain visible but
the unchanged header/metrics have tight spacing. This narrow font change does
not claim to resolve that existing extreme-size layout or the all-grey state.

Distribution follow-up29October07:32:58Melbourne: **0.2.8(87)** is available
in both existing internal TestFlight groups, Apple delivery COMPLETE with no
errors/warnings. This supersedes the local-only status above. Frozen1,195 app
checks,21 widget/bridge and35 Watch tests passed, and signed-artifact inspection
confirms the caption footer. Public0.2.7(86) and backend remain unchanged; real
WidgetKit placeholder behavior is still unverified. See
[build87 release evidence](WIDGET-SMALLER-TEXT-TESTFLIGHT-2026-10-29.md).

### Widget content without privacy-sensitive markers (29 October 2026, local)

At the owner's explicit request, remove the three Home Screen
`.privacySensitive()` markers from small/medium totals and elapsed summaries.
The Lock Screen already has none. This supersedes the earlier Home Screen
visual privacy policy only. Fonts, layout, snapshot validity/expiry/access
checks, App Group file protection and AI consent are unchanged. Do not use
`.unredacted()` to suppress normal WidgetKit loading placeholders.

Validation: existing widget checks pass13/13, Prettier passes, and the extension
typechecks against the iPhoneOS SDK with the iOS16.4 deployment target. A separate
synthetic preview host ran on the connected iPhone14ProMax, using the actual
widget view, model and catalogs but no App Group or real records. Small/medium,
Chinese/English and Light/Dark previews render identically with no redaction
and with `.privacy` redaction; the rendered PNGs are byte-identical. The
`.placeholder` rendering still shows loading shapes and differs from normal.
Evidence: `work/widget-visible-content-20261029/`, including device install/
launch/copy receipts and `device-renderings/{normal,privacy,loading}.png`.
Widget source SHA256:
`f9d7df39bb5e1964a052d76a0a0c1ea9a98671658bbad67fb4de905f7fc8b91f`.

This validates the requested visual privacy change, not actual WidgetKit
timeline hosting or resolution of the intermittent all-grey state. Apple
distinguishes [privacy-sensitive content](https://developer.apple.com/documentation/swiftui/view/privacysensitive(_:))
from [loading placeholders](https://developer.apple.com/design/human-interface-guidelines/widgets#Previews-and-placeholders).
No production app installation, version bump, TestFlight upload, backend
deployment or App Store submission was made for this local change. Build87's
existing review submission is unchanged.

### Home Screen elapsed icons (29 October 2026, local)

Replace the Home footer's visible last-feed/last-woke/asleep phrases with the
same `CareMetricIcon` bottle and moon used by the Lock Screen, followed by the
existing localized hours/minutes duration. Medium still shows both intervals
with its horizontal/two-row fallback; small still shows the feed interval only.
Missing anchors show an icon and dash. Complete localized descriptive phrases
remain in the accessibility labels, including the awake/asleep distinction.
The elapsed calculation, timeline, metric headings/values, caption fonts and
Lock Screen are unchanged. The preceding removal of privacy markers is retained.

The elapsed row owns its scaled icon size inside the Home widget's existing
Dynamic Type environment, so icons respect the medium widget's xxxLarge cap
rather than growing from the uncapped outer environment. Existing widget
checks pass13/13, Prettier passes and the iPhoneOS16.4 extension typechecks.
Native synthetic previews cover Chinese/English, Light/Dark, small/medium,
awake/asleep, missing anchors and AX5. Normal-size content is complete; the
medium AX5 preview keeps both elapsed values visible. The small widget retains
its existing fixed-height extreme-Dynamic-Type clipping; it is not claimed fixed.

The separate synthetic host installed on the connected iPhone14ProMax, but
launch was refused because the phone had locked. Rendering therefore used the
existing isolated iOS simulator host, not the data-bearing app. Actual WidgetKit
hosting and VoiceOver interaction remain unverified. Evidence and preview
images: `work/widget-elapsed-icons-20261029/`. Widget source SHA256:
`d3dee14bda3b0c7fe8cfd27344020a2fc4edaa1f8e26672a0d255fb98b446259`.
No production app/data reset, backend deployment, version bump, TestFlight
upload or App Store review replacement was performed for this local change.

**Distribution follow-up29October10:32:06Melbourne:** both this elapsed-icon
change and the preceding no-privacy-marker change are now available as
**0.2.8(88)** in the two existing internal TestFlight groups, VALID/IN_BETA_TESTING,
delivery COMPLETE without errors/warnings. Frozen1,195 app checks,21 widget/
bridge Swift tests and35 Watch tests passed; actual signed source/configuration/
signatures/Hermes/native symbols were inspected. This supersedes the local-only
distribution status above, not the native WidgetKit/grey-state acceptance gap.
Public0.2.7(86), review0.2.8(87) and backend are unchanged. See
[build88 evidence](WIDGET-ICONS-TESTFLIGHT-2026-10-29.md).

### TestFlight distribution of the widget fixes (26 October 2026)

The Lock Screen redaction/text fix, medium Home Screen sleep interval and final
larger elapsed font are now distributed together as **0.2.6(82)**. Apple readback
at10:08:43UTC confirms VALID/IN_BETA_TESTING in both existing internal groups.
This replaces the earlier local-only status for these widget changes, but not
the outstanding real WidgetKit acceptance checks. No backend/account-retention
or public App Store release was changed. Install through TestFlight and open the
app once to refresh its snapshot. See the [build82 release evidence](WIDGET-FIXES-TESTFLIGHT-2026-10-26.md).

### Lock Screen sleep recording (18 November 2026)

Added an iOS 18+ `BabySleepControl` to the existing widget extension. Add
**Sleep recording / 睡眠记录** through Lock Screen customization or Control
Center. The closed-eye baby with Zzz records sleep start; the smiling baby
records waking. The control uses a desired Boolean state, rather than blindly
inverting the stored state. An obsolete control cannot end a different timer.
Both custom symbols are outlined vector symbol assets, checked with actool and
native UIImage symbol rendering. Existing Today widget families remain available
on iOS 16.4+.

An intent atomically saves a bounded command in a separate App Group inbox,
with its original timestamp, durable UUID, workspace, generation and bridge
identity. The short cross-process file lock has a 500 ms acquisition bound;
no network or JS work occurs while holding it. Files are excluded from backup
and available after the first device unlock. No access token, child name, notes
or full record history is copied into this inbox. Only the current sleep timer
and its version/dependency are shared for completion. Expired/suspended access,
disabled recording or an uncontrollable timer refuses the action and asks the
user to open the app. The intent explicitly permits locked execution; actual
Lock Screen system hosting still needs physical-device acceptance.

A local overlay immediately updates elapsed sleep/wake time and same-day totals;
a sync marker distinguishes queued work. It does not extend the original access
lease or move yesterday's totals into today. Opening the app imports commands
through the existing personal/Watch ledger and family outbox. Server version,
permission, first-delete and idempotency checks remain authoritative. Family
sync occurs when the app opens, not directly from the extension. Replayed
terminal receipts remain owned by this inbox and do not become Watch receipts.
A failed start retires its dependent stop and exposes a review indication.
There is no added network polling or periodic background task.

Validation before packaging: 1,387 mobile checks, 41 Swift model tests (11 new
sleep-control tests), iOS 16.4 extension typecheck, actool symbol compilation,
and an additional native midnight/republication projection check passed.
A separate synthetic iPhone app installed on the connected iPhone 14 Pro Max,
but iOS denied launch because it was locked. The existing simulator was used as
a fallback, without real records or the production App Group. Its persisted
start/stop/replay checks and both light/dark symbol renderings passed. This is
not proof of locked-device App Intent execution or two-phone family syncing.
Receipts: `work/lockscreen-sleep-testflight-20261118/`.

### Control symbol scale correction after build 101

The user reported a tiny inactive icon and an empty selected circle on the
physical Lock Screen. A native UIImage configuration probe reproduced a concrete
asset defect: the M-only custom symbols loaded at medium scale but returned nil
at small and large scales. Compilation and the earlier default-size preview had
not caught this. This is consistent with disappearing symbols when a system host
selects another scale; the exact selected Lock Screen rendering remains to be
verified on-device.

Both assets now include S/M/L designs at the Ultralight/Regular/Black interpolation
masters. Cap-height alignment enlarges the glyph by about 31% relative to the
previous asset. The control explicitly requests template, monochrome rendering
and no automatic symbol variant; foreground contrast remains system-owned.
The asset-completeness regression and existing widget checks pass (18 tests).
The compiled native catalog loads all 54 baby-symbol scale/weight combinations;
27 system-camera combinations provide a reference. A native preview checks both
states on light/dark surfaces and reduced opacity, not actual Always-On hosting.

Evidence: `work/lockscreen-icon-fix-20261118/`. The connected iPhone refused to
launch the isolated preview while locked, so the already-running simulator was
used as fallback. Real records were not touched. The correction was published
to TestFlight as 0.2.14 (102) on 18 November 2026 at 12:42:53 UTC, verified
`VALID` / `IN_BETA_TESTING` for Team (Expo) and Early Birds. The signed catalog
contains all 18 size/weight masters. Actual Lock Screen selected/unselected
rendering on the user's physical phone remains to be confirmed after updating.

### Larger control artwork after build 102

The user's build-102 screenshots show both symbols and sleep/wake transitions,
but the baby faces remain visually too small. Increase the artwork relative to
the symbol cap-height (64 to 44 design units), and increase regular outline
width from 3.6 to 4.4 units while retaining all nine size/weight masters per icon.
No control, persistence or synchronization behavior changes.

Native medium/regular at 24 points now measures 33.7 × 36.3 points (awake) and
43 × 39 points including Zzz (sleeping), versus 24 × 25.7 and 30 × 27.7 in
build 102: about 40–43% larger. The face width now visually matches the camera
reference in a 50-point comparison circle. All 54 new symbol size/weight loads,
54 previous-icon references and 27 system-camera references succeeded. All
18 widget checks passed. Evidence and the light/dark native comparison are in
`work/lockscreen-icon-size-20261118/`.

The independent preview app installed on the connected iPhone, but launch was
denied because the device had locked again. The already-running simulator was
used for rendering and metrics. This is not actual Lock Screen hosting evidence.
The enlarged assets shipped in TestFlight 0.2.14 (103), verified `VALID` /
`IN_BETA_TESTING` for Team (Expo) and Early Birds at 13:16:55 UTC on 18 November
(00:16 AEDT on 19 November). The signed package preserves all 18 symbol masters.
Actual build-103 Lock Screen visual acceptance remains outstanding.

### Control icon centering follow-up — 19 November 2026 (local, unreleased)

`SleepControl.swift` now selects `BabyAwakeCentered` / `BabySleepingCentered`.
The generator `scripts/generate-sleep-control-symbols.swift` preserves the baby
face and closed-eye/smiling states, moves Zzz inside the forehead, centers the
outlined face/hair bounds vertically in the cap-height band, and supplies
explicit template-v3 margins for all nine masters per state. The two states
share the same bounds; selected-state template coloring is unchanged.

This is a presentation-only change: no new network calls, timers, persistence,
permissions, or family synchronization behavior. Build 103 remains the uploaded
TestFlight version. The reporting physical iPhone was confirmed on 103 and was
locked during this follow-up; final physical Lock Screen acceptance is pending.
Local evidence is in `work/lockscreen-control-alignment-20261119/`.

Local verification: production widget/control sources passed native Swift type
checking. A synthetic, no-op control extension was installed on the existing
simulator (physical phone remained locked). In the **actual system Controls
gallery**, the 103 icon, centered sleep/wake icons, and system camera were
rendered together; `system-gallery.png` shows the larger, centered face in both
new states. The cap-height reference changes 44 → 36 (about 22% enlargement at
a given symbol scale), in addition to removing the outlying Zzz footprint.
The `.imageScale(.large)` experiment produced no useful additional difference
in the gallery, so production keeps the system's default scale. This is
system-gallery evidence, not physical locked-screen acceptance. No real sleep
operation was invoked.

Release follow-through: **0.2.14 (104)** is now VALID / IN_BETA_TESTING in the
existing Team (Expo) and Early Birds groups (verified 19 November 2026,
05:08 AEDT). The signed catalog contains all 18 new masters, template v3 and
matching state baselines. English and Chinese test notes are published.
1,388 mobile checks, 35 Watch tests and 41 Widget tests passed on frozen source
`aa6d3f7014bedd1cebfac5e1bd562f60871f5161`; final physical Lock Screen
acceptance is still outstanding. See the build-104 runbook checkpoint.

### Sleep Live Activity (29 November 2026, local, unreleased)

Tester feedback on 28 November 2026: most people will not know that the widget
has to be added by hand, and a comparable app shows its timer on the Lock Screen
automatically. Apple does not let any app add a widget for the user. The
automatic timer in the screenshot is a Live Activity, which this change adds for
the running sleep. The widgets and the Lock Screen control are unchanged.

What the person sees, with no setup:

- **Start.** When a sleep is running and My Little Days is in the foreground,
  the Lock Screen and the Dynamic Island show "Sleeping" with a system timer
  counting up from the recorded start. This covers a sleep started in the app,
  a sleep started by another family member once this phone has synced it, and a
  sleep started from the Lock Screen control once the app is next opened.
- **Woke up.** On iOS 17 and later the activity has one button, "Woke up". It
  records the end time at the moment of the press in the same App Group inbox as
  the Lock Screen control (`SleepControlStore.finishSleep`). The activity then
  shows "Recorded sleep", the duration, and "Saved on this iPhone · open app to
  sync". The record enters the app's database and reaches the family only when
  the app is next opened, exactly as for the control. It is never shown as synced.
- **End.** Ending the sleep in the app, switching child, signing out or losing
  family access removes the activity. Opening the app removes the saved message.
- **Cannot save.** If the end time cannot be saved (access suspended or expired,
  or the stored state is out of date) the activity shows "Sleep recording" and
  "Open app to check", with no "Sleeping" label and no running clock. It never
  looks stopped when it is not.
- **Who can end it.** Any active family member, not only the member who started
  the sleep or the admin. The production API has allowed this since 19 September
  2026 (`crossMemberTimerCompletionEnabled`, see the family API contract), and
  the activity uses the same `canControl` value as the Lock Screen control. The
  button is absent only while this phone has not yet had the sleep's start
  confirmed by the server, or recording is switched off for this phone.

Limits, which are Apple's and are stated to testers:

- The system starts a Live Activity only for a foreground app, so a sleep that
  another member starts appears here only after this phone opens the app. Push
  start is not implemented and would need server and APNs work.
- The system ends a Live Activity after eight hours and removes it from the
  Lock Screen at most four hours later. A longer sleep keeps running in the app.
- iOS 16 shows the timer without the button; tapping it opens Today.
- Apple's documentation says buttons on a locked device stay inactive until the
  person authenticates. Whether Face ID alone is enough in practice is not yet
  checked on a device.
- The person can turn Live Activities off for the app in Settings, or swipe
  this one away. A dismissed activity is not put back for the same sleep.

Design, against the Human Interface Guidelines for Live Activities (rechecked
29 November 2026): a task with a defined start and end; one essential action;
timing only, so nothing sensitive on the Lock Screen (no name, note or photo);
large heavier text; system background and semantic colours in both appearances;
the compact, minimal and expanded presentations keep the icon leading and the
time trailing; every presentation opens Today; it is ended immediately when the
sleep ends, and the saved message is dismissed after at most 30 minutes. Text
size is capped at xxxLarge because the surface has a fixed system height.

Implementation:

- `modules/watch-bridge/ios/SleepActivityModel.swift` decides from the stored
  control state whether an activity may exist. Suspended, expired, disabled or
  ambiguous (two running sleeps) states show nothing.
- `modules/watch-bridge/ios/SleepLiveActivity.swift` starts, updates and ends
  the activity. It is called after each publication, receipt, suspension and
  foreground return. It reads the App Group store only: no API call, token,
  database access, push token or lease renewal. Invalidation ends the activity
  without consulting the store. An ordinary suspension waits 20 seconds for the
  publication that normally follows, so the activity does not flicker at launch.
- `widgets/SleepActivityWidget.swift` draws the Lock Screen and Dynamic Island
  presentations with the existing twelve-locale strings; no new strings.
  `WidgetLocalizer` moved from `TodayWidget.swift` to its own file so both use it.
- `widgets/SleepActivityIntent.swift` is the Stop intent. The system runs a
  `LiveActivityIntent` in the phone app's process, launching it in the
  background without opening it, so the plugin compiles this file into the phone
  target (as `LittleDaysSleepActivityIntent.swift`, with
  `LittleDaysSleepActivityHost.swift`) as well as the widget extension.
- `plugins/with-today-widget.js` adds `NSSupportsLiveActivities` to the phone
  app's Info.plist and the new sources to both targets.

Manual setup: none. Local Live Activities need no new capability, entitlement,
App ID change, provisioning profile change, Azure setting or App Store Connect
field. No backend or schema change, so released app versions are unaffected. It
is a native change: it needs a new build and cannot be delivered over the air.

Physical acceptance, not yet done (use a test sleep you intend to record):

1. Start a sleep in the app and lock the phone. Expect the timer on the Lock
   Screen within a second or two, and in the Dynamic Island on a phone that has
   one, in light and dark appearance.
2. Press "Woke up" on the locked phone. Note whether Face ID or the passcode is
   requested. Expect "Recorded sleep" with the duration and the saved message.
3. Open the app. Expect the sleep to be ended at the time of the press, the
   saved message to disappear, and a second family member to receive the end.
4. Start a sleep, force-quit the app, then press "Woke up". Expect the same
   result as step 2, after a delay of at most a few seconds.
5. Start a sleep and end it in the app. Expect the activity to disappear.
6. With a running sleep, switch child and sign out. Expect it to disappear.
7. Check Chinese and English, the largest text size, and VoiceOver.

Verification on 29 November 2026 (local working tree, nothing committed, pushed,
signed, installed or uploaded):

- **Tested.** `npm run verify`: TypeScript and 1,434 tests, 0 failed, 0 skipped.
  Swift model tests: 53 passed, including 11 new cases for the activity plan and
  for Stop (exact sleep only, once, never a newer sleep, fails closed without
  permission or access, 20 concurrent presses save one end). The plugin tests
  cover both targets' source lists, the Info.plist key and the policy above.
- **Compiled.** A clean Expo prebuild of a copy of the working tree, `pod
  install`, and an unsigned Debug build for the iOS Simulator with Xcode 26.5
  succeeded for the phone app, the widget extension and the Watch app. The
  first build failed: the phone target must import the bridge module as
  `internal import`, to agree with Expo's generated modules provider. That is
  fixed and pinned by a test. The built phone app has `NSSupportsLiveActivities`
  and App Intents metadata for `EndBabySleepIntent` (not discoverable); the
  widget extension links ActivityKit and has both intents.
- **Previewed.** The production Lock Screen view was drawn in a preview host on
  the iPhone 17 Pro simulator in Chinese and English, light and dark, for its
  states. The backdrop and the Dynamic Island capsule in those images are
  approximations, not the system Lock Screen. The first preview showed the
  could-not-save state as "Sleeping" with a bare start time that read like a
  duration; it now shows "Sleep recording" and "Open app to check".
- **Not verified.** No real Live Activity has been started: not on a simulator
  Lock Screen and not on a phone. Starting, the Dynamic Island, Stop on a locked
  device, the background launch for Stop, removal on switching or sign-out, the
  eight-hour limit, VoiceOver and the largest text size all need the physical
  acceptance steps above. Family sync of a Stop is unchanged code but untested
  with this entry point.

Evidence: `work/sleep-live-activity-20261129/` (preview images and host source,
build scripts, the first build's error, the final build log tail, the verify log).

### Lock Screen control symbol redesign (29 November 2026, local, unreleased)

Owner feedback on 29 November 2026, with a Lock Screen photo: the baby-face
control icon is ugly; redesign it and keep it consistent. Every other sleep
surface already uses a filled crescent moon: the app's care icon, the Watch
actions, the Home and Lock Screen widgets, and the new Live Activity. The
control now uses the same system symbols and no custom artwork:

- awake (off): `moon.fill`;
- asleep (on): `moon.zzz.fill`, which the system tints blue as the on state.

This follows the Human Interface Guidelines for controls (rechecked 29 November
2026): a descriptive symbol, one for each of the on and off states, and the
app's tint applied in the on state. The symbol now shows the current state, as
system toggles such as the torch do. The earlier artwork showed the action
instead (a sleeping face while awake). The titles, the "Fell asleep" and "Woke
up" value text, the intent, the store and the saving behaviour are unchanged.

The plugin no longer copies `widgets/Assets.xcassets` into the widget target and
removes a previously generated `SleepControlAssets.xcassets`. The four custom
symbol sets and `scripts/generate-sleep-control-symbols.swift` remain in the
working tree, unused, because they exist only on this Mac and in earlier source
archives. A release procedure that inspects the IPA must stop expecting the
custom symbol catalog in the widget extension.

Verified on 29 November 2026: `npm run verify` 1,434 tests, 0 failed; Swift model
tests 53 passed; a clean unsigned Debug simulator build of the phone app, widget
extension and Watch app succeeded, and the built widget extension contains
`moon.zzz.fill`, no reference to the old artwork and no compiled asset catalog.

Not verified: the real control on a Lock Screen, in the Controls gallery or in
Control Center. The preview image shows the two symbols in drawn circles only.

### Single-counter Lock Screen widgets (29 November 2026, local, unreleased)

Owner feedback on 29 November 2026, with a Lock Screen photo from the iPhone 11:
the Lock Screen widget is too small and should span the whole row.

- **What the system allows.** Apple's
  [widget guidance](https://developer.apple.com/design/human-interface-guidelines/widgets)
  was rechecked on 29 November 2026. An iPhone Lock Screen offers three widget
  styles only: inline text above the clock, and circular and rectangular shapes
  below it. The rectangular slot is 160 x 72 points on the iPhone 11
  (414 x 896), which is half the row. An app cannot make one widget wider, and
  cannot resize the round Lock Screen control either.
- **Why the existing widget looked small.** On iOS 18 and later the counters are
  system live text. In Simplified Chinese the system writes "2小时15分钟" at one
  font size, and the combined widget must fit a label and the longest reachable
  value on each of two rows, so it falls to its smallest candidate (about
  17 point numbers and 11 point labels). Half of the slot's height stays empty.
- **Change.** Two new Lock Screen widgets, **Feed** and **Sleep**
  (`LittleDaysLockFeed`, `LittleDaysLockSleep`, rectangular only). Each shows
  one counter: icon and label on the first line, the duration on its own line
  using the slot's whole width. Side by side they fill the row. The combined
  **Today's care** widget is unchanged and stays available.
- **Size.** Both widgets reserve the same width, so they always pick the same
  font. Under ten hours they reserve "9 h 59 min"; from two minutes before
  either counter reaches ten hours, both reserve at least "23 h 59 min" and
  step down together. One extra timeline entry per counter triggers that
  re-layout; there are still no per-minute entries. In the simulator preview
  Simplified Chinese numbers are about 24 points (about 22 past ten hours) with
  16 point labels. Languages with short units (English, German, Japanese,
  Traditional Chinese) reach 30 to 34 points. Simplified Chinese cannot go
  larger while the system format includes "小时" and "分钟"; a digital "2:15"
  format would, and was not chosen because it reads like a clock time.
- **Unchanged.** Same snapshot file, access and expiry checks, deep link,
  unredacted timing, pending and review markers, and VoiceOver wording as the
  combined widget. Every place that reloads the combined widget now reloads the
  two new kinds as well. No JS, backend, schema, entitlement or App Group
  change. Two gallery descriptions were added in all twelve catalogs.
- **Manual step for the person.** Touch and hold the Lock Screen, Customise,
  remove the old widget, then add **Feed** and **Sleep** from My Little Days.
- **Verified.** `npm run verify`: 1,435 tests, 0 failed, 0 skipped. Widget test
  file: 18 passed, including the new source guard. Widget extension type check
  for iOS 16.4 passes. The production views were drawn in a throwaway simulator
  host (iPhone 17 Pro, 160 x 72 and 153 x 68 slots, Simplified and Traditional
  Chinese, Japanese, German, Spanish, English; under one hour, hours, past ten
  hours, no record, pending marker, expired). No text was clipped.
- **Not verified.** Not built into the app, not installed on a phone, not on
  TestFlight. Real Lock Screen hosting, vibrant rendering, the widget gallery
  entries, the ten-hour re-layout on a device, VoiceOver and pre-iOS 18 layout
  are all outstanding. The preview host is not the system Lock Screen.

Preview images and host: `work/lock-metric-widgets-20261129/`.

**Release status, 29 November 2026:** the sleep Live Activity, the control
symbol redesign and the single-counter widgets above were uploaded as
TestFlight 0.2.17 (109) and submitted to App Review at 09:42 UTC with automatic
release. Real Lock Screen acceptance is still outstanding. See the
[runbook entry](AZURE-MANUAL-SETUP-RUNBOOK.md#testflight-0217-109-and-app-review-submission-29-november-2026).
