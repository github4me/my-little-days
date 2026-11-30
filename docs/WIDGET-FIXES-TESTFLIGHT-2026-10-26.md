# Widget fixes — TestFlight 0.2.6 (82)

## Scope

The owner requested TestFlight distribution of the recent widget changes:

- Lock Screen elapsed counters no longer receive blanket privacy redaction;
  labels, values and icons are larger. Snapshot authorization/expiry and file
  protection are unchanged, and Home Screen content remains privacy-sensitive.
- The medium Home Screen widget shows elapsed hours since the last sleep ended,
  or elapsed current sleep, beside elapsed feeding time. The existing feed/sleep
  timestamps are reused; no additional personal data is published.
- Both medium-widget elapsed labels use the larger native subheadline font.
  Narrow layouts use two lines rather than clipping either value. Small-widget
  typography and the three daily totals are unchanged.

This is a native widget-only release. No Azure deployment, account-retention
activation, App Store review/release, new tester, or external beta review is
requested. Pending account-retention confirmation copy is excluded until its
server behavior is deployed.

## Frozen source and preflight

- Base: TestFlight81 tree `00e8186fd0174e4b1fd5b2ac3d66b2501902651d`.
- Candidate: `6a8229132782989c075c7ac4a4495a50c848663b`, 541 files.
- Difference: exactly 16 widget/model/catalog/test files plus staged `app.json`.
- Source: `artifacts/MyLittleDays-0.2.6-82-source.tgz`.
- Source SHA256: `3a19052972abb30e3f4042ba949fbea36d70c0edd530309461132c004facb8cd`.
- Version/runtime0.2.6; staged build81 is incremented to82 by the existing local
  production build profile. OTA remains disabled.
- Fresh Apple preflight on26October2026:81 is the latest valid internal beta;
  82 is unused. Public0.2.5 build78 is READY_FOR_SALE and must remain unchanged.
- Expo production values match the existing project, API, Entra tenant/client/
  scope and demo0. Only local EAS/Xcode building and direct Apple upload are used.

Execution helpers and restricted evidence: `work/widget-fixes-release-20261026/`.
The mutable checkout, unrelated changes, Git index and previous artifacts are
preserved. Build/inspection/upload/processing/tester access are distinct gates.

## Native acceptance boundary

The latest typography was rendered and inspected using a separate synthetic
SwiftUI host on the connected physical iPhone11: Chinese/English light/dark,
large text, German and missing sleep data. See
`work/home-widget-larger-type-20261026/`. This verifies layout, not actual
WidgetKit placement, privacy transitions, VoiceOver or background refresh.

An earlier development-device app build81.1 predates the final font change and
could not install because an App Store-owned installation coordination was in
progress. The data-bearing app was not removed or reset. Do not use that earlier
artifact as evidence of build82 installation. Actual Home/Lock Screen widget
acceptance remains pending a normal TestFlight update and opening the app once.

## Execution results

Frozen-source verification completed26October2026 09:44:28UTC: 1,192 application
tests, 16 widget/bridge Swift tests and 35 Watch Swift tests passed, zero failures.
The verification receipt binds the source tree and test-log SHA256. Local
archive is starting; signing, upload and availability are not yet confirmed.

The build's Expo Doctor reports19/21 checks passed: the existing legacy `splash`
config field and12 available Expo patch upgrades remain flagged. The same two
findings are present in build81's retained log; the locked dependency/config
baseline was not changed to expand this widget-only release. EAS continues to
the native Release archive; these warnings are not represented as passed checks.

Local archive completed09:52:16UTC. IPA:
`artifacts/MyLittleDays-0.2.6-82.ipa`, SHA256
`ea11a0e61ecc682011958a315749d115af84524f6fb1359a2dbb10a9f7717f87`.
Inspection09:53:21–09:53:35UTC confirmed all three targets App Store-signed
0.2.6(82), the unchanged team/profiles/App Group, production values, runtime0.2.6
and OTA disabled. Frozen/generated-source parity, actual signed Hermes parity,
existing AI/collaboration guards, native larger elapsed typography, home sleep
interval, Lock Screen redaction fix and all12 packaged localization keys passed.
All three native symbol UUID sets match the archive and signed payload; dSYMs
are retained with hash. Temporary build keychain/profiles and three owned P12
copies were removed; existing managed signing credentials remain unchanged.

Apple validation passed09:56:00UTC: `VERIFY SUCCEEDED with no errors`, for the
exact inspected IPA hash. Direct Apple upload has started. Upload completion
and TestFlight availability remain separate checkpoints.

Direct upload passed09:58:46UTC: `UPLOAD SUCCEEDED with no errors`, delivery
`20c8de00-bf27-4149-961a-85ab8f3ee58a`, matching the inspected IPA hash.
Apple processing and internal tester access are being checked; a successful
upload alone is not TestFlight availability.

09:59:09UTC readback: delivery PROCESSING, no errors or warnings; the beta build
has not yet appeared. Public0.2.5 build78 remains READY_FOR_SALE with the same
build relationship and release policy. Do not re-upload while Apple processes
this successful delivery.

## Tester acceptance after availability

Update normally through TestFlight, then open the app once to publish the current
snapshot. Keep the existing app data and widget placements. Compare the medium
widget's feeding/sleep elapsed hours with normal records, including an existing
running sleep timer; check both light/dark appearances and larger system text.
Check the rectangular accessory while locked and after unlock, its tap-to-open
link, VoiceOver and later background timeline updates. These physical WidgetKit
checks are not yet demonstrated by the synthetic layout preview or distribution.

## TestFlight availability confirmed

26October2026 **10:08:43UTC / 21:08:43Melbourne**:

- Delivery COMPLETE, no errors or warnings.
- Build `20c8de00-bf27-4149-961a-85ab8f3ee58a`, **0.2.6(82)**,
  processing VALID and internal IN_BETA_TESTING.
- Both existing internal groups are present: Team(Expo)
  (`9c537271-fd52-413a-887d-fe95079a0086`) and Early Birds
  (`5110f712-26d2-4151-b516-797adc018528`). They were already attached when
  processing completed; the guarded access check did not need a relationship
  write. No new group or tester was created.
- Public0.2.5 build78 remains READY_FOR_SALE with its listing/release relationship
  unchanged. Backend and account-retention behavior are unchanged.
- Final evidence: `internal-testflight.json`, timestamped Apple status receipts,
  `apple-validation.json`, `apple-upload.json`, signed-artifact inspection,
  feature and symbol reports under the scoped work/artifact paths above.

Distribution is complete. Physical WidgetKit placement/refresh/VoiceOver and
post-lock behavior are still an explicit acceptance gap, not implied by VALID.
