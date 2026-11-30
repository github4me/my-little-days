# Widget visibility and refresh — 30 October 2026

Scope: the owner's requested removal of privacy protection from every iOS widget
and recovery of unchanged/stale timelines when opening/leaving the app. This is
local implementation after App Review submission of 0.2.10(94), not a release.

Later same-day follow-up: [the battery fix](WIDGET-BATTERY-FIX-2026-10-30.md)
supersedes this report's five-second foreground/background reload strategy and
minute timelines. This report retains the earlier verification evidence; its
source hashes are historical, not the final combined candidate.

## Changes

- Shared small/medium/Lock Screen root explicitly uses `.privacySensitive(false)`
  and `.unredacted()`. An actual loading placeholder contains no sample values.
- Widget-only App Group directory and summary use no file protection, including
  a first-publication migration of older files. Backup exclusion is retained.
- Native foreground/background transitions request a serialized WidgetKit reload.
  Lifecycle duplicate requests coalesce for five seconds using system uptime;
  changed publications and clears are never throttled by that guard.
- Repeated already-empty contexts do not spam reloads. Existing authorization, expiry,
  account switching, main storage, Watch inbox protection and data sync remain.
- Fonts, icons, hours/minutes formatting and the existing minute timeline are
  unchanged. No network request, AI request or polling interval is added.

## Verification

Focused Node source-generation/link checks and Swift model tests exercise the
retained guards and new source wiring. Native synthetic checks use the real
SwiftUI view and publisher with three explicit test seams: injected family,
private test-app storage (no real App Group), and a reload counter instead of
calling WidgetCenter. Test data is synthetic and has no family/user identity.

The local simulator does **not** expose file `protectionKey` attributes; therefore
its filesystem cannot establish protection-class migration on a real iPhone.
The native test establishes that the first publication rewrites even identical
older content, retains backup exclusion and then deduplicates, while the source
guard and iPhone-target compiler check establish the requested protection options.
Do not claim that a simulator proved locked-device file accessibility.

Evidence directory: `work/widget-no-privacy-20261030/`. Final verification:

| Requirement | Evidence |
| --- | --- |
| “锁屏的widget不能及时更新” | `App lifecycle refreshes unchanged widget timelines without new network or Watch requests`; native `testTransitionReloadCoalescesWithoutSuppressingPublication` verifies reload/coalescing behavior. Actual locked-device display timing remains unverified. |
| “桌面的还是不能显示” | `Unredacted loading placeholders never display fabricated gallery totals`; native `testAllFamiliesRenderIdenticallyWithPrivacyAndPlaceholderRedaction` and `testEmptyPlaceholderRemainsReadableWithoutGalleryTotals` verify the view does not hide itself as grey blocks. Actual grey-state recovery still needs the affected phone. |
| “要将全部的都改为不用隐私保护” | `All widget families explicitly disable privacy redaction`; `Widget snapshot protection migrates existing files without changing protected Watch storage`; native `testPublisherRewritesExistingSnapshotOnFirstPublish` and `testNoProtectionDoesNotBypassExpiryOrClearing`. |
| Focused regression commands | `npm run test:widget`:16 passed; `swift test --package-path modules/watch-bridge`:21 passed; `node --test plugins/tests/watch-companion.test.cjs`:6 passed. All exit0. |
| Native compilation | Production widget/model/publisher iPhoneOS16.4 extension typecheck exit0; `xcodebuild -project ios/Pods/Pods.xcodeproj -target LittleDaysWatchBridge -configuration Debug -sdk iphoneos CODE_SIGNING_ALLOWED=NO build`: BUILD SUCCEEDED/exit0. |
| Native fixture execution | `node work/widget-no-privacy-20261030/native-check.cjs`, install/launch into the existing iOS26.5 simulator, then `native-results/results.txt`: all five named checks above PASS. Reload delivery is a spy, not actual WidgetKit scheduling. |

Chinese/English, Light/Dark, medium/small/Lock Screen fixture images were inspected.
Normal, `.privacy`, `.placeholder` and combined-redaction boards are byte-identical;
empty and empty-placeholder boards are also identical, and differ from data-filled
boards. Normal-size text is complete. The extra AX3 stress board preserves the
already-known small-widget clipping at extreme Dynamic Type; that unchanged font/
layout issue is not claimed fixed by this privacy/refresh change.

The only production code differences from frozen94 are the shared widget view,
widget publisher and native bridge lifecycle callback described above. No
TypeScript/backend/request logic changed. All unrelated dirty-checkout work is
retained. `git diff --check` and focused Prettier checks pass.

Final source SHA256:

- `widgets/TodayWidget.swift`: `5fec75426f3962d26f5fa68874a4c4cb3f22ab37bb55f9bbb79aeab0bcbdbea1`
- `modules/watch-bridge/ios/TodayWidgetPublisher.swift`: `4fbe29006a80922614dd6ef3c3d6cbf645615295c3364ada56af948e72fc72c9`
- `modules/watch-bridge/ios/LittleDaysWatchBridge.swift`: `be66e68232027878e15e900e41870aa8374bc28c2e34bef54d663e934b76f403`
- Native test readback: `9ebd57aba25ed3f19b6ce89d6ee28562a35a4df4e78d04eab420110d8700e5b7`

## Remaining acceptance

Both paired iPhones were unavailable at initial check, so native layout/rendering
uses a separate simulator-only `com.littledays.widgetprivacycheck` app. The
data-bearing phone app is neither replaced nor reset. This is not actual
Home/Lock Screen WidgetKit hosting, long locked-device refresh, or VoiceOver
interaction acceptance. Reproduce the owner's original grey state on the affected
phone after an authorized native release/install before calling it fully resolved.

Apple's [widget creation guidance](https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension)
distinguishes view redaction from file protection and system first-unlock
behavior. [Refresh scheduling](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date)
is still system-managed; a reload request is not a synchronous display guarantee.
