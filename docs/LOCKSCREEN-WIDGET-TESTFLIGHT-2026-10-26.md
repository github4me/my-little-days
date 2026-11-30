# Lock Screen elapsed-hours widget — TestFlight 0.2.6 (81)

## Scope and frozen source

The user approved the preview and requested implementation plus TestFlight.
No App Store review/release change or backend deployment is part of this task.
The existing Home Screen widget and all build-80 app behavior are retained.

- Base: prior TestFlight-80 source tree `5fb1cea544c5eca7a47f2203116b491fcd0ba86a`.
- Frozen candidate: `00e8186fd0174e4b1fd5b2ac3d66b2501902651d` (541 files).
- Exactly 25 scoped file changes: the widget/view/model/bridge, TS timing anchors,
  focused tests, 12 catalogs and staging-only version/build metadata.
- Source archive SHA256: `d0d8e5d017b7bbcdf5ad2dc4896337fc3e2d3c6d6212968b070a20e9410cdec0`.
- The initial pre-signing candidate was superseded to correct large-text
  truncation; it was not signed/uploaded. All source archives are retained.
- The second candidate `d1c4161139e056a2bc12b3f58b6937fee762e37e` signed as
  0.2.5 (81) passed local checks, but Apple validation rejected its already-public
  release train (90062/90186). It was not uploaded. The final candidate changes
  only four version values in `app.json`, `package.json` and `package-lock.json`
  from that candidate; all feature code is byte-identical. All candidates remain.
- Local checkout/index and unrelated dirty work are preserved. Build from an
  isolated source, never the entire mutable workspace.

## Design and data contract

The rectangular Lock Screen widget shows Last feed in hours and Awake in hours
since the most recent sleep ended. A running sleep timer switches the second row
to Asleep and hours since its start. Missing data is a dash. Only three timestamps
and existing summary metadata reach the App Group; no record bodies, AI payloads,
names, dates of birth, notes, tokens or photos are added.

Elapsed counters continue across midnight within the existing access expiry.
Today totals still require the current local date. Publication, invalidation,
file protection, backup exclusion, privacy-sensitive rendering and no-network
behavior are preserved. Each counter is floored to tenths of an hour; both are
rendered together on a six-minute timeline under iOS scheduling control.

## Verification

| Requirement | Evidence |
| --- | --- |
| Lock Screen widget | `Lock Screen rectangular widget preserves Home Screen families and protected elapsed data`; native extension typecheck at iOS 16.4 |
| Hours since feeding, waking, or sleep start | `testLockScreenShowsHoursAwakeOrAsleepAndDetectsTimerChanges`; `Lock Screen sleep timing switches from awake to asleep and back after ending a timer` |
| Corrections/deletion and missing records | `Lock Screen sleep anchors respect edits and deletions across midnight without inferring sleep`; legacy snapshot decode test |
| Midnight/access and DST | `testLockScreenCrossesMidnightWithoutExtendingAccessOrShowingOldDailyTotals`; `testLockScreenTimelineUpdatesBothCountersAndStaysBoundedAcrossDST` |
| Invalid/future input | `Lock Screen ignores malformed or future sleep and picks the latest valid running timer`; `testInvalidSleepAnchorsDoNotProduceNegativeOrNonFiniteDurations` |
| Native appearance | Synthetic SwiftUI renderer at 160 × 72 points: English/Chinese light/dark, XXXL/AX3; German, Hindi, Thai and unavailable snapshot |

First scoped run passed 6 TS summary tests, 9 widget generation/link tests and
12 Swift snapshot tests. The final 0.2.6 frozen-source `npm run verify` completed
successfully with 1,191 passing tests and zero failures. The full bridge Swift
suite passed 14 tests (including the 12 snapshot tests); the Watch suite passed
35 tests. Verification receipts are retained in
`work/lockscreen-widget-release-20261026-r3/` (completed 07:59:50 UTC).
The identical widget code's native layout images are retained separately in
`work/lockscreen-widget-release-20261026-r2/native-layouts.png`.

Connected iPhone 11 was unavailable at preflight. Native layout checks used a
separate synthetic simulator host (`com.littledays.widgetlayoutpreview`), without
uninstalling or changing the data-bearing app. Physical placement, tap-to-open,
VoiceOver and actual background timeline acceptance remain unverified.

## Apple preflight and release boundary

26 October 2026 07:40 UTC: fresh Apple readback shows build80 VALID and
IN_BETA_TESTING in the existing Team (Expo) and Early Birds internal groups.
Next unused build is81. Public0.2.5 build78 is READY_FOR_SALE; its version ID,
build relationship, listing and release policy must remain unchanged.

Expo production configuration was freshly read back: existing project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner `expo4chao`, correct HTTPS API,
Entra IDs/scope and demo `0`. Local-only EAS/Xcode build, existing App Store
Phone/Watch/widget signing, final runtime0.2.6 and OTA disabled. No paid cloud build,
certificate replacement, Azure setting, migration or production-data mutation.

Build, signature inspection, upload, processing and tester availability are
separate checkpoints; completion evidence will be appended only after readback.

## Signed artifact and Apple validation

- Local archive completed 26 October 2026 08:07:56 UTC.
- IPA: `artifacts/MyLittleDays-0.2.6-81.ipa`.
- Exact IPA SHA256: `dfacdb37f8b6c3966ba09eb638f8bf2629914cf106fc2d491f01237d593c2e5e`.
- Phone, Watch and Widget are all App Store-signed 0.2.6(81), using the existing
  team/profiles, with the expected App Group and all 12 widget localizations.
- Frozen-source/generated-source parity, actual bundled JS/Hermes parity,
  widget timing anchors, existing collaboration/AI guards, production values,
  runtime0.2.6, OTA disabled and all three dSYM UUID checks passed.
- Temporary build keychain/profiles and the three operation-owned P12 files
  were removed; managed signing credentials are unchanged.
- Apple `altool` validation returned `VERIFY SUCCEEDED with no errors` at
  08:11:43 UTC. Upload and tester availability are separate from this validation.
- Direct upload returned `UPLOAD SUCCEEDED with no errors` at 08:15:05 UTC,
  delivery `934181af-7884-4291-81fd-5dbdbf168fb5`, matching the inspected IPA hash.
- At 08:16:40 UTC the delivery was PROCESSING with no errors or warnings.
  Public0.2.5 build78 was still READY_FOR_SALE with its relationship unchanged.

## TestFlight availability

Confirmed 26 October 2026 **08:28:54 UTC / 19:28:54 Melbourne**:

- Build `934181af-7884-4291-81fd-5dbdbf168fb5`, version **0.2.6(81)**.
- Processing `VALID`; internal status `IN_BETA_TESTING`.
- Existing internal groups: Team (Expo)
  (`9c537271-fd52-413a-887d-fe95079a0086`) and Early Birds
  (`5110f712-26d2-4151-b516-797adc018528`), verified on the build itself.
- Both groups advertise access to all builds, but the initial processed-build
  relationship was empty. The existing groups were explicitly attached and
  their final relationship/status read back; no new group or tester was created.
- Public0.2.5 build78, its listing, review/release settings and backend remain
  unchanged. External beta review and App Store review were not requested.

Install 0.2.6(81) from TestFlight and open the app once. Long-press the iPhone
Lock Screen → Customize → Lock Screen → Add Widgets → My Little Days → the
rectangular care widget. Verify last-feed hours and Awake/Asleep against normal
records. The native SwiftUI layout and automated tests passed; physical Lock
Screen placement, VoiceOver, tap-to-open and background refresh remain pending
because the connected iPhone was unavailable. Do not equate distribution with
device acceptance.
